import 'package:flutter/material.dart';
import '../state.dart';
import '../util.dart';
import 'common.dart';
import 'scan.dart';
import '../update.dart';
import 'package:url_launcher/url_launcher.dart';

void showSettings(BuildContext context) {
  showModalBottomSheet(context: context, showDragHandle: true, isScrollControlled: true, useSafeArea: true, builder: (_) => const SettingsSheet());
}

class SettingsSheet extends StatelessWidget {
  const SettingsSheet({super.key});

  @override
  Widget build(BuildContext context) {
    final cs = Theme.of(context).colorScheme;
    return ListenableBuilder(
      listenable: app,
      builder: (context, _) {
        final last = app.lastSync;
        final devs = app.devices.values.toList()..sort((a, b) => (b['savedAt'] ?? '').compareTo(a['savedAt'] ?? ''));
        return Padding(
          padding: const EdgeInsets.fromLTRB(20, 0, 20, 24),
          child: SingleChildScrollView(
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Text('Sincronização', style: Theme.of(context).textTheme.titleLarge?.copyWith(fontWeight: FontWeight.w700)),
              const SizedBox(height: 6),
              Text('Mantém os mesmos links, notas, tarefas e copiados dos seus PCs. Os dados ficam no seu GitHub, criptografados.', style: TextStyle(color: cs.onSurfaceVariant)),
              const SizedBox(height: 16),
              if (!app.signedIn) ...[
                if (app.syncMsg.isNotEmpty) Padding(padding: const EdgeInsets.only(bottom: 10), child: Text(app.syncMsg, style: TextStyle(color: cs.error))),
                Text('No PC, abra Configurações > Sincronização > Conectar outro aparelho. Depois:', style: TextStyle(color: cs.onSurfaceVariant)),
                const SizedBox(height: 12),
                Wrap(spacing: 8, runSpacing: 8, children: [
                  FilledButton.icon(icon: const Icon(Icons.qr_code_scanner), label: const Text('Ler QR code do PC'), onPressed: () => scanPairCode(context)),
                  OutlinedButton.icon(icon: const Icon(Icons.content_paste), label: const Text('Colar código'), onPressed: () => pastePairCode(context)),
                ]),
              ] else ...[
                ListTile(
                  contentPadding: EdgeInsets.zero,
                  leading: const CircleAvatar(child: Icon(Icons.cloud_done_outlined)),
                  title: Text(app.gh.user.isEmpty ? 'GitHub' : 'GitHub: ${app.gh.user}'),
                  subtitle: Text(switch (app.status) {
                    SyncStatus.syncing => 'Sincronizando…',
                    SyncStatus.error => app.syncMsg,
                    SyncStatus.ok => last == null ? 'Pronto' : 'Última sincronização: ${agoText(last.toUtc().toIso8601String())}',
                    _ => 'Desligada',
                  }, style: TextStyle(color: app.status == SyncStatus.error ? cs.error : null)),
                ),
                Row(children: [
                  FilledButton.icon(onPressed: app.status == SyncStatus.syncing ? null : app.sync, icon: const Icon(Icons.sync), label: const Text('Sincronizar agora')),
                  const SizedBox(width: 8),
                  OutlinedButton(onPressed: app.signOut, child: const Text('Desconectar')),
                ]),
                if (devs.isNotEmpty) ...[
                  const SizedBox(height: 18),
                  Text('APARELHOS', style: TextStyle(fontSize: 11, letterSpacing: 1.2, fontWeight: FontWeight.w700, color: cs.onSurfaceVariant)),
                  ...devs.map((d) => ListTile(
                        contentPadding: EdgeInsets.zero,
                        dense: true,
                        leading: Icon(d['kind'] == 'celular' ? Icons.smartphone : Icons.computer),
                        title: Text(d['name'] ?? 'Aparelho'),
                        subtitle: Text(agoText(d['savedAt'])),
                      )),
                ],
              ],
              const SizedBox(height: 18),
              Text('Versão', style: Theme.of(context).textTheme.titleMedium?.copyWith(fontWeight: FontWeight.w700)),
              const SizedBox(height: 4),
              Row(children: [
                Expanded(child: Text('Cais $appVersion', style: TextStyle(color: cs.onSurfaceVariant))),
                TextButton.icon(
                  icon: const Icon(Icons.system_update_outlined),
                  label: const Text('Procurar atualização'),
                  onPressed: () async {
                    final u = await checkForUpdate();
                    if (!context.mounted) return;
                    if (u == null) { toast(context, 'Você está na versão mais nova.'); return; }
                    launchUrl(Uri.parse(u.url), mode: LaunchMode.externalApplication);
                  },
                ),
              ]),
              const SizedBox(height: 18),
              Text('Dica: em qualquer app, toque em Compartilhar e escolha Cais para salvar um link. Se você não escolher uma coleção, o PC lê o site e organiza com a IA.', style: TextStyle(color: cs.onSurfaceVariant, fontSize: 13)),
            ]),
          ),
        );
      },
    );
  }
}
