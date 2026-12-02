import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import '../state.dart';
import '../util.dart';
import 'common.dart';
import 'link_sheet.dart';

class ClipsScreen extends StatelessWidget {
  const ClipsScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final cs = Theme.of(context).colorScheme;
    return ListenableBuilder(
      listenable: app,
      builder: (context, _) {
        final clips = [...app.clips.where((c) => c['pinned'] == true), ...app.clips.where((c) => c['pinned'] != true)];
        if (clips.isEmpty) {
          return const EmptyState(icon: Icons.content_paste_off, title: 'Nada copiado ainda', text: 'O que você copia nos PCs com o app aparece aqui. Toque num item para copiar no celular.');
        }
        return RefreshIndicator(
          onRefresh: app.sync,
          child: ListView.separated(
            padding: const EdgeInsets.fromLTRB(16, 4, 16, 24),
            itemCount: clips.length,
            separatorBuilder: (_, __) => const SizedBox(height: 8),
            itemBuilder: (_, i) {
              final c = clips[i];
              final id = c['id'] as String;
              final text = (c['text'] ?? '').toString();
              final url = (c['url'] ?? '').toString();
              final saved = url.isNotEmpty && app.findDuplicate(url) != null;
              return Dismissible(
                key: ValueKey(id),
                direction: DismissDirection.endToStart,
                background: Container(alignment: Alignment.centerRight, padding: const EdgeInsets.only(right: 24), decoration: BoxDecoration(color: cs.errorContainer, borderRadius: BorderRadius.circular(16)), child: Icon(Icons.delete_outline, color: cs.onErrorContainer)),
                onDismissed: (_) => app.deleteClip(id),
                child: Material(
                  color: cs.surfaceContainerLow,
                  borderRadius: BorderRadius.circular(16),
                  child: InkWell(
                    borderRadius: BorderRadius.circular(16),
                    onTap: () {
                      Clipboard.setData(ClipboardData(text: text));
                      toast(context, 'Copiado');
                    },
                    child: Padding(
                      padding: const EdgeInsets.fromLTRB(14, 12, 6, 6),
                      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                        Text(
                          text.length > 500 ? '${text.substring(0, 500)}…' : text,
                          maxLines: 6,
                          overflow: TextOverflow.ellipsis,
                          style: url.isNotEmpty ? TextStyle(color: cs.primary, fontFamily: 'monospace', fontSize: 13) : null,
                        ),
                        Row(children: [
                          Text('${agoText(c['at']?.toString())}${c['pinned'] == true ? ' · fixado' : ''}', style: TextStyle(fontSize: 12, color: cs.onSurfaceVariant)),
                          const Spacer(),
                          if (url.isNotEmpty)
                            saved
                                ? Padding(padding: const EdgeInsets.symmetric(horizontal: 8), child: Text('Salvo', style: TextStyle(fontSize: 12, color: Colors.green.shade600)))
                                : TextButton(onPressed: () => showLinkSheet(context, prefillUrl: url), child: const Text('Salvar link')),
                          IconButton(
                            icon: Icon(c['pinned'] == true ? Icons.push_pin : Icons.push_pin_outlined, size: 20),
                            tooltip: c['pinned'] == true ? 'Desafixar' : 'Fixar',
                            onPressed: () => app.togglePinClip(id),
                          ),
                        ]),
                      ]),
                    ),
                  ),
                ),
              );
            },
          ),
        );
      },
    );
  }
}
