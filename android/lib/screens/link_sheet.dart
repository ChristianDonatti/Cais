import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import '../main.dart';
import '../pageinfo.dart';
import '../state.dart';
import '../util.dart';
import 'common.dart';

/// Folha para adicionar ou editar um link. Ao colar um endereço, lê o site para preencher nome e descrição.
Future<void> showLinkSheet(BuildContext context, {Map<String, dynamic>? link, String? prefillUrl}) {
  return showModalBottomSheet(
    context: context,
    isScrollControlled: true,
    useSafeArea: true,
    showDragHandle: true,
    builder: (_) => LinkSheet(link: link, prefillUrl: prefillUrl),
  );
}

class LinkSheet extends StatefulWidget {
  final Map<String, dynamic>? link;
  final String? prefillUrl;
  const LinkSheet({super.key, this.link, this.prefillUrl});
  @override
  State<LinkSheet> createState() => _LinkSheetState();
}

class _LinkSheetState extends State<LinkSheet> {
  late final TextEditingController url, title, desc, tags, newCat;
  String category = '';
  bool favorite = false, creatingCat = false, titleTouched = false, descTouched = false;
  String pageMsg = '', lastGuess = '', fetchedFor = '', language = '';
  String? warn;

  bool get isEdit => widget.link != null;

  @override
  void initState() {
    super.initState();
    final l = widget.link;
    url = TextEditingController(text: l?['url']?.toString() ?? widget.prefillUrl ?? '');
    title = TextEditingController(text: l?['title']?.toString() ?? '');
    desc = TextEditingController(text: l?['description']?.toString() ?? '');
    tags = TextEditingController(text: ((l?['tags'] as List?) ?? []).join(', '));
    newCat = TextEditingController();
    category = (l?['categoryId'] ?? '').toString();
    if (app.category(category) == null) category = '';
    favorite = l?['favorite'] == true;
    language = (l?['language'] ?? '').toString();
    if (!isEdit && widget.prefillUrl != null) {
      WidgetsBinding.instance.addPostFrameCallback((_) {
        if (mounted) _onUrl(widget.prefillUrl!);
      });
    }
  }

  @override
  void dispose() {
    for (final c in [url, title, desc, tags, newCat]) {
      c.dispose();
    }
    super.dispose();
  }

  void _onUrl(String v) {
    final n = normUrl(v);
    setState(() {
      warn = null;
      if (n == null) return;
      final dup = app.findDuplicate(n, widget.link?['id'] as String?);
      if (dup != null) warn = 'Você já salvou este link como “${dup['title']}”.';
      if (!isEdit && !titleTouched && (title.text.isEmpty || title.text == lastGuess)) {
        lastGuess = guessTitle(n);
        title.text = lastGuess;
      }
    });
    if (n != null && !isEdit && n != fetchedFor) _fetch(n);
  }

  Future<void> _fetch(String n) async {
    fetchedFor = n;
    setState(() => pageMsg = 'Lendo o site…');
    final info = await fetchPageInfo(n);
    if (!mounted || normUrl(url.text) != n) return;
    setState(() {
      if (info == null) {
        pageMsg = 'Não consegui ler o site. Preencha à mão, se quiser.';
        return;
      }
      pageMsg = 'Nome e descrição lidos do site${info.site.isNotEmpty ? ' (${info.site})' : ''}.';
      if (info.title.isNotEmpty && !titleTouched && (title.text.isEmpty || title.text == lastGuess)) {
        lastGuess = parseRepo(n).isNotEmpty ? info.title : shortTitle(info.title, info.site);
        title.text = lastGuess;
      }
      if (info.description.isNotEmpty && !descTouched && desc.text.trim().isEmpty) {
        desc.text = info.description.length > 200 ? info.description.substring(0, 200) : info.description;
      }
      if (info.language.isNotEmpty && language.isEmpty) language = info.language;
    });
  }

  void _save() {
    final n = normUrl(url.text);
    if (n == null) {
      setState(() => warn = 'Esse endereço não parece um link. Exemplo: site.com');
      return;
    }
    var cat = category;
    if (creatingCat) {
      if (newCat.text.trim().isEmpty) return;
      cat = app.ensureCategory(newCat.text);
    }
    app.saveLink(
      id: widget.link?['id'] as String?,
      url: n,
      title: title.text,
      description: desc.text,
      categoryId: cat,
      tags: parseTags(tags.text),
      favorite: favorite,
      language: language,
      version: (widget.link?['version'] ?? '').toString(),
    );
    Navigator.pop(context);
    toast(navKey.currentContext ?? context, isEdit ? 'Alterações salvas' : (cat.isEmpty && app.signedIn ? 'Link salvo. O PC vai organizar com a IA' : 'Link salvo'));
  }

  @override
  Widget build(BuildContext context) {
    final cs = Theme.of(context).colorScheme;
    final bottom = MediaQuery.of(context).viewInsets.bottom;
    return Padding(
      padding: EdgeInsets.fromLTRB(20, 0, 20, 20 + bottom),
      child: SingleChildScrollView(
        child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
          Text(isEdit ? 'Editar link' : 'Novo link', style: Theme.of(context).textTheme.titleLarge?.copyWith(fontWeight: FontWeight.w700)),
          const SizedBox(height: 16),
          TextField(
            controller: url,
            keyboardType: TextInputType.url,
            autofocus: !isEdit && widget.prefillUrl == null,
            decoration: InputDecoration(
              labelText: 'Endereço',
              prefixIcon: const Icon(Icons.link),
              suffixIcon: isEdit
                  ? null
                  : IconButton(
                      icon: const Icon(Icons.content_paste),
                      tooltip: 'Colar',
                      onPressed: () async {
                        final d = await Clipboard.getData('text/plain');
                        final t = d?.text ?? '';
                        final u = firstUrl(t) ?? t;
                        url.text = u;
                        _onUrl(u);
                      },
                    ),
            ),
            onChanged: _onUrl,
          ),
          if (warn != null) Padding(padding: const EdgeInsets.only(top: 6, left: 4), child: Text(warn!, style: TextStyle(color: cs.error, fontSize: 13))),
          if (pageMsg.isNotEmpty) Padding(padding: const EdgeInsets.only(top: 6, left: 4), child: Text(pageMsg, style: TextStyle(color: cs.onSurfaceVariant, fontSize: 13))),
          const SizedBox(height: 12),
          TextField(controller: title, decoration: const InputDecoration(labelText: 'Nome'), onChanged: (_) => titleTouched = true),
          const SizedBox(height: 12),
          TextField(controller: desc, minLines: 2, maxLines: 4, decoration: const InputDecoration(labelText: 'Para que serve (opcional)'), onChanged: (_) => descTouched = true),
          const SizedBox(height: 12),
          DropdownButtonFormField<String>(
            value: creatingCat ? '__new' : category,
            isExpanded: true,
            decoration: const InputDecoration(labelText: 'Coleção'),
            items: [
              DropdownMenuItem(value: '', child: Text(isEdit ? 'Sem coleção' : 'Sem coleção (o PC organiza com a IA)')),
              ...app.categories.map((c) => DropdownMenuItem(
                    value: c['id'] as String,
                    child: Row(children: [
                      Container(width: 10, height: 10, decoration: BoxDecoration(color: hexColor(c['color'] as String?), borderRadius: BorderRadius.circular(3))),
                      const SizedBox(width: 10),
                      Flexible(child: Text(c['name'].toString(), overflow: TextOverflow.ellipsis)),
                    ]),
                  )),
              const DropdownMenuItem(value: '__new', child: Text('+ Nova coleção…')),
            ],
            onChanged: (v) => setState(() {
              creatingCat = v == '__new';
              if (!creatingCat) category = v ?? '';
            }),
          ),
          if (creatingCat) ...[
            const SizedBox(height: 12),
            TextField(controller: newCat, autofocus: true, decoration: const InputDecoration(labelText: 'Nome da nova coleção')),
          ],
          const SizedBox(height: 12),
          TextField(controller: tags, decoration: const InputDecoration(labelText: 'Tags (separe com vírgula)')),
          const SizedBox(height: 4),
          SwitchListTile(
            contentPadding: EdgeInsets.zero,
            value: favorite,
            onChanged: (v) => setState(() => favorite = v),
            title: const Text('Favorito'),
            secondary: Icon(favorite ? Icons.star : Icons.star_outline, color: favorite ? Colors.amber : null),
          ),
          const SizedBox(height: 8),
          FilledButton(onPressed: _save, child: Padding(padding: const EdgeInsets.symmetric(vertical: 12), child: Text(isEdit ? 'Salvar' : 'Adicionar'))),
        ]),
      ),
    );
  }
}
