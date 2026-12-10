import 'dart:async';
import 'package:flutter/material.dart';
import '../state.dart';
import 'common.dart';
import '../notefmt.dart';

Color _bg(String c) => Color((noteColors[c] ?? noteColors['amarelo']!)[0]);
Color _ink(String c) => Color((noteColors[c] ?? noteColors['amarelo']!)[1]);

class NotesScreen extends StatelessWidget {
  const NotesScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return ListenableBuilder(
      listenable: app,
      builder: (context, _) {
        final notes = app.notes;
        return Scaffold(
          floatingActionButton: FloatingActionButton.extended(
            onPressed: () => Navigator.of(context).push(MaterialPageRoute(builder: (_) => const NoteEditor())),
            icon: const Icon(Icons.add),
            label: const Text('Nota'),
          ),
          body: notes.isEmpty
              ? const EmptyState(icon: Icons.sticky_note_2_outlined, title: 'Nenhuma nota', text: 'As notas que você criar aqui aparecem no notch e na área de trabalho dos PCs.')
              : RefreshIndicator(
                  onRefresh: app.sync,
                  child: GridView.builder(
                    padding: const EdgeInsets.fromLTRB(16, 8, 16, 96),
                    gridDelegate: const SliverGridDelegateWithMaxCrossAxisExtent(maxCrossAxisExtent: 220, mainAxisSpacing: 12, crossAxisSpacing: 12, childAspectRatio: 0.95),
                    itemCount: notes.length,
                    itemBuilder: (_, i) {
                      final n = notes[i];
                      final color = (n['color'] ?? 'amarelo').toString();
                      final text = (n['text'] ?? '').toString();
                      return Material(
                        color: _bg(color),
                        borderRadius: BorderRadius.circular(16),
                        child: InkWell(
                          borderRadius: BorderRadius.circular(16),
                          onTap: () => Navigator.of(context).push(MaterialPageRoute(builder: (_) => NoteEditor(id: n['id'] as String))),
                          child: Padding(
                            padding: const EdgeInsets.all(14),
                            child: ClipRect(
                              child: text.isEmpty
                                  ? Text('Nota vazia', style: TextStyle(color: _ink(color).withValues(alpha: 0.5), height: 1.4))
                                  : NoteView(
                                      text: text,
                                      ink: _ink(color),
                                      fontSize: 14,
                                      maxLines: 8,
                                      onToggle: (line) => app.updateNote(n['id'] as String, text: toggleDone(text, line)),
                                    ),
                            ),
                          ),
                        ),
                      );
                    },
                  ),
                ),
        );
      },
    );
  }
}

class NoteEditor extends StatefulWidget {
  final String? id;
  const NoteEditor({super.key, this.id});
  @override
  State<NoteEditor> createState() => _NoteEditorState();
}

class _NoteEditorState extends State<NoteEditor> {
  late final NoteController text;
  String? id;
  String color = 'amarelo';
  bool editing = true;
  TextEditingValue _prev = TextEditingValue.empty;
  bool _busy = false;

  @override
  void initState() {
    super.initState();
    id = widget.id;
    final n = id == null ? null : app.notes.where((x) => x['id'] == id).firstOrNull;
    color = (n?['color'] ?? 'amarelo').toString();
    text = NoteController(text: n?['text']?.toString() ?? '', ink: _ink(color));
    // Nota que já existe abre para ler (com as caixinhas tocáveis); nota nova abre para escrever.
    editing = id == null || text.text.isEmpty;
    _prev = text.value;
    text.addListener(() {
      if (!_busy) {
        _busy = true;
        text.continueList(_prev);
        _busy = false;
      }
      _prev = text.value;
      _t?.cancel();
      _t = Timer(const Duration(milliseconds: 800), () {
        if (mounted) _persist();
      });
    });
  }

  Timer? _t;

  void _persist() {
    final t = text.text;
    if (id == null) {
      if (t.trim().isEmpty) return;
      id = app.addNote(t, color);
    } else {
      app.updateNote(id!, text: t, color: color);
    }
  }

  @override
  void dispose() {
    _t?.cancel();
    final t = text.text, c = color, cid = id;
    // Grava depois que a tela fechar (não dá para avisar a lista no meio do fechamento).
    Future.microtask(() {
      if (cid == null) {
        if (t.trim().isNotEmpty) app.addNote(t, c);
      } else {
        app.updateNote(cid, text: t, color: c);
      }
    });
    text.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final bg = _bg(color), ink = _ink(color);
    return Scaffold(
      backgroundColor: bg,
      appBar: AppBar(
        backgroundColor: bg,
        foregroundColor: ink,
        actions: [
          ...noteColors.keys.map((c) => GestureDetector(
                onTap: () {
                  setState(() {
                    color = c;
                    text.ink = _ink(c);
                  });
                  if (id != null) app.updateNote(id!, color: c);
                },
                child: Container(
                  width: 22,
                  height: 22,
                  margin: const EdgeInsets.symmetric(horizontal: 4),
                  decoration: BoxDecoration(color: _bg(c), shape: BoxShape.circle, border: Border.all(color: ink.withValues(alpha: c == color ? 1 : 0.25), width: c == color ? 2 : 1)),
                ),
              )),
          IconButton(
            icon: Icon(editing ? Icons.check : Icons.edit_outlined),
            tooltip: editing ? 'Pronto' : 'Editar',
            onPressed: () {
              if (editing) FocusScope.of(context).unfocus();
              setState(() => editing = !editing);
            },
          ),
          if (id != null)
            IconButton(
              icon: const Icon(Icons.delete_outline),
              tooltip: 'Apagar nota',
              onPressed: () {
                _t?.cancel();
                app.deleteNote(id!);
                id = null;
                text.clear();
                Navigator.pop(context);
              },
            ),
          const SizedBox(width: 4),
        ],
      ),
      body: editing ? _editor(ink) : _viewer(ink),
    );
  }

  Widget _viewer(Color ink) {
    return GestureDetector(
      behavior: HitTestBehavior.opaque,
      onTap: () => setState(() => editing = true),
      child: SingleChildScrollView(
        padding: const EdgeInsets.fromLTRB(20, 4, 20, 40),
        child: SizedBox(
          width: double.infinity,
          child: text.text.isEmpty
              ? Text('Toque para escrever', style: TextStyle(color: ink.withValues(alpha: 0.45), fontSize: 17))
              : NoteView(
                  text: text.text,
                  ink: ink,
                  fontSize: 17,
                  onToggle: (line) {
                    final t = toggleDone(text.text, line);
                    text.value = TextEditingValue(text: t);
                    setState(() {});
                  },
                ),
        ),
      ),
    );
  }

  Widget _editor(Color ink) {
    Widget tool(IconData icon, String tip, VoidCallback onTap) =>
        IconButton(icon: Icon(icon, color: ink), tooltip: tip, onPressed: onTap);
    return Column(children: [
      Expanded(
        child: Padding(
          padding: const EdgeInsets.fromLTRB(20, 0, 20, 8),
          child: TextField(
            controller: text,
            autofocus: true,
            maxLines: null,
            expands: true,
            keyboardType: TextInputType.multiline,
            textAlignVertical: TextAlignVertical.top,
            style: TextStyle(color: ink, fontSize: 17, height: 1.45),
            cursorColor: ink,
            decoration: InputDecoration(border: InputBorder.none, filled: false, hintText: 'Escreva aqui…', hintStyle: TextStyle(color: ink.withValues(alpha: 0.45))),
          ),
        ),
      ),
      Container(
        decoration: BoxDecoration(border: Border(top: BorderSide(color: ink.withValues(alpha: 0.12)))),
        padding: const EdgeInsets.symmetric(horizontal: 8),
        child: SafeArea(
          top: false,
          child: Row(children: [
            tool(Icons.format_bold, 'Negrito', text.bold),
            tool(Icons.checklist, 'Checklist', () => text.toggleList(LineType.todo)),
            tool(Icons.format_list_bulleted, 'Lista com bolinhas', () => text.toggleList(LineType.ul)),
            const Spacer(),
            TextButton(
              onPressed: () {
                FocusScope.of(context).unfocus();
                setState(() => editing = false);
              },
              child: Text('Ver', style: TextStyle(color: ink, fontWeight: FontWeight.w600)),
            ),
          ]),
        ),
      ),
    ]);
  }
}
