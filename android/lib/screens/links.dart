import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:url_launcher/url_launcher.dart';
import '../main.dart';
import '../state.dart';
import '../util.dart';
import 'common.dart';
import 'link_sheet.dart';

class LinksScreen extends StatefulWidget {
  const LinksScreen({super.key});
  @override
  State<LinksScreen> createState() => _LinksScreenState();
}

class _LinksScreenState extends State<LinksScreen> {
  final search = TextEditingController();
  String filter = 'all';

  @override
  void dispose() {
    search.dispose();
    super.dispose();
  }

  List<Map<String, dynamic>> _visible() {
    var ls = List<Map<String, dynamic>>.from(app.links);
    if (filter == 'fav') {
      ls = ls.where((l) => l['favorite'] == true).toList();
    } else if (filter == 'gh') {
      ls = ls.where((l) => (l['repo'] ?? '').toString().isNotEmpty).toList();
    } else if (filter.startsWith('cat:')) {
      final id = filter.substring(4);
      ls = ls.where((l) => l['categoryId'] == id).toList();
    }
    final q = fold(search.text.trim());
    if (q.isNotEmpty) {
      final terms = q.split(RegExp(r'\s+'));
      ls = ls.where((l) {
        final c = app.category(l['categoryId'] as String?);
        final hay = fold([l['title'], l['url'], l['description'], ((l['tags'] as List?) ?? []).join(' '), c?['name'] ?? '', l['repo'] ?? ''].join(' '));
        return terms.every(hay.contains);
      }).toList();
    }
    ls.sort((a, b) => (b['createdAt'] ?? '').toString().compareTo((a['createdAt'] ?? '').toString()));
    return ls;
  }

  Future<void> _open(Map<String, dynamic> l) async {
    final ok = await launchUrl(Uri.parse(l['url'].toString()), mode: LaunchMode.externalApplication);
    if (!ok && mounted) toast(context, 'Não consegui abrir o link');
  }

  void _actions(Map<String, dynamic> l) {
    showModalBottomSheet(
      context: context,
      showDragHandle: true,
      builder: (ctx) => SafeArea(
        child: Column(mainAxisSize: MainAxisSize.min, children: [
          ListTile(leading: LinkAvatar(link: l, size: 36), title: Text(l['title'].toString(), maxLines: 1, overflow: TextOverflow.ellipsis), subtitle: Text(l['url'].toString(), maxLines: 1, overflow: TextOverflow.ellipsis)),
          const Divider(height: 1),
          ListTile(leading: Icon(l['favorite'] == true ? Icons.star : Icons.star_outline), title: Text(l['favorite'] == true ? 'Tirar dos favoritos' : 'Favoritar'), onTap: () {
            Navigator.pop(ctx);
            app.toggleFav(l['id'] as String);
          }),
          ListTile(leading: const Icon(Icons.edit_outlined), title: const Text('Editar'), onTap: () {
            Navigator.pop(ctx);
            showLinkSheet(context, link: l);
          }),
          ListTile(leading: const Icon(Icons.copy), title: const Text('Copiar link'), onTap: () {
            Navigator.pop(ctx);
            Clipboard.setData(ClipboardData(text: l['url'].toString()));
            toast(context, 'Link copiado');
          }),
          if ((l['repo'] ?? '').toString().isNotEmpty)
            ListTile(leading: const Icon(Icons.new_releases_outlined), title: const Text('Ver lançamentos no GitHub'), onTap: () {
              Navigator.pop(ctx);
              launchUrl(Uri.parse('https://github.com/${l['repo']}/releases'), mode: LaunchMode.externalApplication);
            }),
          ListTile(leading: Icon(Icons.delete_outline, color: Theme.of(context).colorScheme.error), title: const Text('Apagar'), onTap: () {
            Navigator.pop(ctx);
            final removed = app.removeLink(l['id'] as String);
            if (removed != null) toast(context, '“${removed['title']}” apagado', action: SnackBarAction(label: 'Desfazer', onPressed: () => app.restoreLink(removed)));
          }),
        ]),
      ),
    );
  }

  Widget _chips() {
    final items = <List<String>>[
      ['all', 'Todos', ''],
      ['fav', 'Favoritos', ''],
      ['gh', 'GitHub', ''],
      ...app.categories.map((c) => ['cat:${c['id']}', c['name'].toString(), (c['color'] ?? '').toString()]),
    ];
    if (filter.startsWith('cat:') && app.category(filter.substring(4)) == null) filter = 'all';
    return SizedBox(
      height: 44,
      child: ListView.separated(
        scrollDirection: Axis.horizontal,
        padding: const EdgeInsets.symmetric(horizontal: 16),
        itemCount: items.length,
        separatorBuilder: (_, __) => const SizedBox(width: 8),
        itemBuilder: (_, i) {
          final it = items[i];
          return FilterChip(
            selected: filter == it[0],
            showCheckmark: false,
            avatar: it[2].isEmpty ? null : CircleAvatar(radius: 5, backgroundColor: hexColor(it[2])),
            label: Text(it[1]),
            onSelected: (_) => setState(() => filter = it[0]),
          );
        },
      ),
    );
  }

  Widget _tile(Map<String, dynamic> l) {
    final cs = Theme.of(context).colorScheme;
    final desc = (l['description'] ?? '').toString();
    final pendingAi = l['ai'] == 'pending';
    return ListTile(
      contentPadding: const EdgeInsets.fromLTRB(16, 4, 8, 4),
      leading: LinkAvatar(link: l),
      title: Text(l['title'].toString(), maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(fontWeight: FontWeight.w600)),
      subtitle: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Text((l['repo'] ?? '').toString().isNotEmpty ? l['repo'].toString() : hostOf(l['url'].toString()), maxLines: 1, overflow: TextOverflow.ellipsis, style: TextStyle(fontSize: 12, color: cs.onSurfaceVariant)),
        if (desc.isNotEmpty) Text(desc, maxLines: 2, overflow: TextOverflow.ellipsis, style: TextStyle(fontSize: 13, color: cs.onSurfaceVariant)),
        if (pendingAi) Text('Aguardando o PC organizar', style: TextStyle(fontSize: 12, color: cs.primary)),
      ]),
      trailing: IconButton(
        icon: Icon(l['favorite'] == true ? Icons.star : Icons.star_outline, color: l['favorite'] == true ? Colors.amber : cs.outline),
        onPressed: () => app.toggleFav(l['id'] as String),
      ),
      onTap: () => _open(l),
      onLongPress: () => _actions(l),
    );
  }

  @override
  Widget build(BuildContext context) {
    return ListenableBuilder(
      listenable: app,
      builder: (context, _) {
        final ls = _visible();
        final q = search.text.trim();
        final favs = app.links.where((l) => l['favorite'] == true).toList();
        final showDock = q.isEmpty && filter == 'all' && favs.isNotEmpty;
        final cs = Theme.of(context).colorScheme;
        return Scaffold(
          floatingActionButton: FloatingActionButton.extended(onPressed: () => showLinkSheet(context), icon: const Icon(Icons.add), label: const Text('Link')),
          body: RefreshIndicator(
            onRefresh: app.sync,
            child: CustomScrollView(slivers: [
              SliverToBoxAdapter(
                child: Padding(
                  padding: const EdgeInsets.fromLTRB(16, 4, 16, 10),
                  child: TextField(
                    controller: search,
                    onChanged: (_) => setState(() {}),
                    decoration: InputDecoration(
                      hintText: 'Buscar links',
                      prefixIcon: const Icon(Icons.search),
                      suffixIcon: q.isEmpty ? null : IconButton(icon: const Icon(Icons.close), onPressed: () => setState(() => search.clear())),
                    ),
                  ),
                ),
              ),
              if (!app.signedIn) SliverToBoxAdapter(child: _signInCard(context)),
              SliverToBoxAdapter(child: _chips()),
              if (showDock)
                SliverToBoxAdapter(
                  child: Padding(
                    padding: const EdgeInsets.fromLTRB(16, 14, 16, 0),
                    child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                      Text('FAVORITOS', style: TextStyle(fontSize: 11, letterSpacing: 1.2, fontWeight: FontWeight.w700, color: cs.onSurfaceVariant)),
                      const SizedBox(height: 8),
                      SizedBox(
                        height: 86,
                        child: ListView.separated(
                          scrollDirection: Axis.horizontal,
                          itemCount: favs.length,
                          separatorBuilder: (_, __) => const SizedBox(width: 6),
                          itemBuilder: (_, i) {
                            final l = favs[i];
                            return InkWell(
                              borderRadius: BorderRadius.circular(14),
                              onTap: () => _open(l),
                              onLongPress: () => _actions(l),
                              child: SizedBox(
                                width: 72,
                                child: Column(children: [
                                  const SizedBox(height: 4),
                                  LinkAvatar(link: l, size: 48),
                                  const SizedBox(height: 6),
                                  Text(l['title'].toString(), maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(fontSize: 12)),
                                ]),
                              ),
                            );
                          },
                        ),
                      ),
                    ]),
                  ),
                ),
              if (ls.isEmpty)
                SliverFillRemaining(
                  hasScrollBody: false,
                  child: EmptyState(
                    icon: Icons.link_off,
                    title: app.links.isEmpty ? 'Nenhum link ainda' : 'Nada encontrado',
                    text: app.links.isEmpty ? 'Entre com o Google para trazer os links do PC, ou compartilhe um link de qualquer app com o Cais.' : 'Tente outra palavra ou outra coleção.',
                  ),
                )
              else
                SliverPadding(
                  padding: const EdgeInsets.only(top: 8, bottom: 96),
                  sliver: SliverList.builder(itemCount: ls.length, itemBuilder: (_, i) => _tile(ls[i])),
                ),
            ]),
          ),
        );
      },
    );
  }

  Widget _signInCard(BuildContext context) {
    final cs = Theme.of(context).colorScheme;
    return Padding(
      padding: const EdgeInsets.fromLTRB(16, 0, 16, 12),
      child: Container(
        padding: const EdgeInsets.all(14),
        decoration: BoxDecoration(color: cs.primaryContainer, borderRadius: BorderRadius.circular(16)),
        child: Row(children: [
          Icon(Icons.cloud_sync_outlined, color: cs.onPrimaryContainer),
          const SizedBox(width: 12),
          Expanded(child: Text('Entre com a sua conta Google para sincronizar com os seus PCs.', style: TextStyle(color: cs.onPrimaryContainer))),
          const SizedBox(width: 8),
          FilledButton(
            onPressed: () async {
              final err = await app.signIn();
              if (err != null && context.mounted) toast(context, err);
            },
            child: const Text('Entrar'),
          ),
        ]),
      ),
    );
  }
}
