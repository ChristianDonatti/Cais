import 'dart:async';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'state.dart';
import 'util.dart';
import 'screens/links.dart';
import 'screens/link_sheet.dart';
import 'screens/notes.dart';
import 'screens/tasks.dart';
import 'screens/clips.dart';
import 'screens/settings.dart';
import 'update.dart';
import 'package:url_launcher/url_launcher.dart';

const shareChannel = MethodChannel('cais/share');
final navKey = GlobalKey<NavigatorState>();

void main() {
  WidgetsFlutterBinding.ensureInitialized();
  runApp(const CaisApp());
  app.init();
}

Color hexColor(String? hex, [Color fallback = const Color(0xFF8D93A3)]) {
  final h = (hex ?? '').replaceAll('#', '');
  if (h.length != 6) return fallback;
  return Color(int.parse('FF$h', radix: 16));
}

class CaisApp extends StatelessWidget {
  const CaisApp({super.key});

  ThemeData _theme(Brightness b) {
    final scheme = ColorScheme.fromSeed(seedColor: const Color(0xFF2F45D6), brightness: b);
    return ThemeData(
      colorScheme: scheme,
      useMaterial3: true,
      appBarTheme: AppBarTheme(backgroundColor: scheme.surface, scrolledUnderElevation: 0, centerTitle: false),
      inputDecorationTheme: InputDecorationTheme(filled: true, border: OutlineInputBorder(borderRadius: BorderRadius.circular(14), borderSide: BorderSide.none)),
    );
  }

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'Cais',
      navigatorKey: navKey,
      debugShowCheckedModeBanner: false,
      theme: _theme(Brightness.light),
      darkTheme: _theme(Brightness.dark),
      home: const HomeShell(),
    );
  }
}

class HomeShell extends StatefulWidget {
  const HomeShell({super.key});
  @override
  State<HomeShell> createState() => _HomeShellState();
}

class _HomeShellState extends State<HomeShell> with WidgetsBindingObserver {
  int tab = 0;
  Timer? _poll;

  Future<void> _checkUpdate() async {
    final u = await checkForUpdate();
    if (u == null || !mounted) return;
    final m = ScaffoldMessenger.of(context);
    m.showMaterialBanner(MaterialBanner(
      leading: const Icon(Icons.system_update),
      content: Text('Saiu a versão ${u.version} do Cais.'),
      actions: [
        TextButton(onPressed: m.hideCurrentMaterialBanner, child: const Text('Depois')),
        FilledButton(
          onPressed: () {
            m.hideCurrentMaterialBanner();
            launchUrl(Uri.parse(u.url), mode: LaunchMode.externalApplication);
          },
          child: const Text('Baixar'),
        ),
      ],
    ));
  }

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
    shareChannel.setMethodCallHandler((call) async {
      if (call.method == 'onShare' && call.arguments is String) _handleShared(call.arguments as String);
    });
    WidgetsBinding.instance.addPostFrameCallback((_) async {
      try {
        final t = await shareChannel.invokeMethod<String>('getInitialShare');
        if (t != null) _handleShared(t);
      } catch (_) {}
    });
    Future.delayed(const Duration(seconds: 6), _checkUpdate);
    _poll = Timer.periodic(const Duration(seconds: 60), (_) => app.sync());
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    _poll?.cancel();
    super.dispose();
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState s) {
    if (s == AppLifecycleState.resumed) app.sync();
    if (s == AppLifecycleState.paused) app.sync();
  }

  void _handleShared(String text) {
    final url = firstUrl(text);
    final ctx = navKey.currentContext ?? context;
    if (url == null) {
      ScaffoldMessenger.of(ctx).showSnackBar(const SnackBar(content: Text('Não achei um link no que foi compartilhado.')));
      return;
    }
    setState(() => tab = 0);
    showLinkSheet(ctx, prefillUrl: url);
  }

  @override
  Widget build(BuildContext context) {
    final pages = [const LinksScreen(), const NotesScreen(), const TasksScreen(), const ClipsScreen()];
    return ListenableBuilder(
      listenable: app,
      builder: (context, _) {
        final pending = app.tasks.where((t) => t['done'] != true).length;
        return Scaffold(
          appBar: AppBar(
            title: const Text('Cais', style: TextStyle(fontWeight: FontWeight.w700)),
            actions: [SyncButton(onTap: () => showSettings(context)), const SizedBox(width: 6)],
          ),
          body: IndexedStack(index: tab, children: pages),
          bottomNavigationBar: NavigationBar(
            selectedIndex: tab,
            onDestinationSelected: (i) => setState(() => tab = i),
            destinations: [
              const NavigationDestination(icon: Icon(Icons.link_outlined), selectedIcon: Icon(Icons.link), label: 'Links'),
              const NavigationDestination(icon: Icon(Icons.sticky_note_2_outlined), selectedIcon: Icon(Icons.sticky_note_2), label: 'Notas'),
              NavigationDestination(
                icon: Badge(isLabelVisible: pending > 0, label: Text('$pending'), child: const Icon(Icons.check_circle_outline)),
                selectedIcon: const Icon(Icons.check_circle),
                label: 'Tarefas',
              ),
              const NavigationDestination(icon: Icon(Icons.content_paste_outlined), selectedIcon: Icon(Icons.content_paste), label: 'Copiados'),
            ],
          ),
        );
      },
    );
  }
}

class SyncButton extends StatelessWidget {
  final VoidCallback onTap;
  const SyncButton({super.key, required this.onTap});
  @override
  Widget build(BuildContext context) {
    IconData icon;
    String tip;
    Color? color;
    final cs = Theme.of(context).colorScheme;
    if (!app.signedIn) {
      icon = Icons.cloud_off_outlined;
      tip = 'Sincronização desligada';
      color = cs.outline;
    } else {
      switch (app.status) {
        case SyncStatus.syncing:
          icon = Icons.cloud_sync_outlined;
          tip = 'Sincronizando';
          break;
        case SyncStatus.error:
          icon = Icons.cloud_off;
          tip = 'Erro na sincronização';
          color = cs.error;
          break;
        default:
          icon = Icons.cloud_done_outlined;
          tip = 'Sincronizado';
          color = Colors.green;
      }
    }
    return IconButton(icon: Icon(icon, color: color), tooltip: tip, onPressed: onTap);
  }
}
