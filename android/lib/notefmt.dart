// Formatação das notas: negrito, checklist e lista com bolinhas.
// O texto é guardado no mesmo formato do PC:
//   **negrito**      - [ ] tarefa      - [x] tarefa feita      - item com bolinha
import 'package:flutter/material.dart';

enum LineType { p, ul, todo }

class NoteLine {
  final LineType type;
  final bool done;
  final String text;
  final int prefixLen;
  const NoteLine(this.type, this.done, this.text, this.prefixLen);
}

final _todoRe = RegExp(r'^\s*[-*•]\s\[( |x|X)\]\s?');
final _ulRe = RegExp(r'^\s*[-*•]\s');
final _boldRe = RegExp(r'\*\*([^*\n]+?)\*\*');

NoteLine parseLine(String line) {
  final t = _todoRe.firstMatch(line);
  if (t != null) return NoteLine(LineType.todo, t.group(1) != ' ', line.substring(t.end), t.end);
  final u = _ulRe.firstMatch(line);
  if (u != null) return NoteLine(LineType.ul, false, line.substring(u.end), u.end);
  return NoteLine(LineType.p, false, line, 0);
}

String prefixFor(LineType t) => t == LineType.todo ? '- [ ] ' : t == LineType.ul ? '- ' : '';

/// Texto com **negrito** virando spans.
List<InlineSpan> inlineSpans(String s, TextStyle base, {TextStyle? marker}) {
  final out = <InlineSpan>[];
  var i = 0;
  for (final m in _boldRe.allMatches(s)) {
    if (m.start > i) out.add(TextSpan(text: s.substring(i, m.start), style: base));
    if (marker != null) out.add(TextSpan(text: '**', style: marker));
    out.add(TextSpan(text: m.group(1), style: base.copyWith(fontWeight: FontWeight.w700)));
    if (marker != null) out.add(TextSpan(text: '**', style: marker));
    i = m.end;
  }
  if (i < s.length) out.add(TextSpan(text: s.substring(i), style: base));
  return out;
}

/// Liga ou desliga a marcação de uma linha (checklist ou bolinhas).
String toggleLineType(String text, int lineIndex, LineType t) {
  final lines = text.split('\n');
  if (lineIndex < 0 || lineIndex >= lines.length) return text;
  final l = parseLine(lines[lineIndex]);
  final content = lines[lineIndex].substring(l.prefixLen);
  lines[lineIndex] = (l.type == t ? '' : prefixFor(t)) + content;
  return lines.join('\n');
}

String toggleDone(String text, int lineIndex) {
  final lines = text.split('\n');
  if (lineIndex < 0 || lineIndex >= lines.length) return text;
  final l = parseLine(lines[lineIndex]);
  if (l.type != LineType.todo) return text;
  lines[lineIndex] = (l.done ? '- [ ] ' : '- [x] ') + l.text;
  return lines.join('\n');
}

/// Mostra a nota formatada. Com [onToggle], as caixinhas podem ser tocadas.
class NoteView extends StatelessWidget {
  final String text;
  final Color ink;
  final double fontSize;
  final int? maxLines;
  final void Function(int line)? onToggle;
  const NoteView({super.key, required this.text, required this.ink, this.fontSize = 15, this.maxLines, this.onToggle});

  @override
  Widget build(BuildContext context) {
    final base = TextStyle(color: ink, fontSize: fontSize, height: 1.4);
    var lines = text.split('\n');
    final total = lines.length;
    if (maxLines != null && lines.length > maxLines!) lines = lines.sublist(0, maxLines!);
    final rows = <Widget>[];
    for (var i = 0; i < lines.length; i++) {
      final l = parseLine(lines[i]);
      if (l.type == LineType.p) {
        rows.add(Text.rich(TextSpan(children: l.text.isEmpty ? [TextSpan(text: ' ', style: base)] : inlineSpans(l.text, base))));
        continue;
      }
      final style = l.done ? base.copyWith(color: ink.withValues(alpha: 0.55), decoration: TextDecoration.lineThrough, decorationColor: ink.withValues(alpha: 0.55)) : base;
      Widget lead;
      if (l.type == LineType.ul) {
        lead = SizedBox(
          width: 20,
          height: fontSize * 1.4,
          child: Center(child: Container(width: 5, height: 5, decoration: BoxDecoration(color: ink.withValues(alpha: 0.8), shape: BoxShape.circle))),
        );
      } else {
        final box = Container(
          width: fontSize + 1,
          height: fontSize + 1,
          decoration: BoxDecoration(
            color: l.done ? ink : Colors.transparent,
            borderRadius: BorderRadius.circular(4),
            border: Border.all(color: ink.withValues(alpha: l.done ? 1 : 0.6), width: 1.7),
          ),
          child: l.done ? Icon(Icons.check, size: fontSize - 2, color: Color.lerp(ink, Colors.white, 0.85)) : null,
        );
        final idx = i;
        lead = SizedBox(
          width: 28,
          height: fontSize * 1.4,
          child: onToggle == null
              ? Align(alignment: Alignment.centerLeft, child: box)
              : InkResponse(onTap: () => onToggle!(idx), radius: 18, child: Align(alignment: Alignment.centerLeft, child: box)),
        );
      }
      rows.add(Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
        lead,
        Expanded(child: Text.rich(TextSpan(children: l.text.isEmpty ? [TextSpan(text: ' ', style: style)] : inlineSpans(l.text, style)))),
      ]));
    }
    if (maxLines != null && total > maxLines!) rows.add(Text('…', style: base.copyWith(color: ink.withValues(alpha: 0.5))));
    return Column(crossAxisAlignment: CrossAxisAlignment.start, mainAxisSize: MainAxisSize.min, children: rows);
  }
}

/// Campo de edição que já mostra o negrito e deixa os símbolos de marcação mais apagados.
class NoteController extends TextEditingController {
  Color ink;
  NoteController({super.text, required this.ink});

  @override
  TextSpan buildTextSpan({required BuildContext context, TextStyle? style, required bool withComposing}) {
    final base = style ?? const TextStyle();
    final dim = base.copyWith(color: ink.withValues(alpha: 0.38));
    final children = <InlineSpan>[];
    final lines = text.split('\n');
    for (var i = 0; i < lines.length; i++) {
      final l = parseLine(lines[i]);
      var lineStyle = base;
      if (l.prefixLen > 0) {
        children.add(TextSpan(text: lines[i].substring(0, l.prefixLen), style: dim.copyWith(fontWeight: FontWeight.w700)));
        if (l.done) lineStyle = base.copyWith(color: ink.withValues(alpha: 0.55), decoration: TextDecoration.lineThrough);
      }
      children.addAll(inlineSpans(l.text, lineStyle, marker: dim));
      if (i < lines.length - 1) children.add(TextSpan(text: '\n', style: base));
    }
    return TextSpan(style: base, children: children);
  }

  int get _lineIndex {
    final pos = selection.isValid ? selection.baseOffset.clamp(0, text.length).toInt() : text.length;
    return '\n'.allMatches(text.substring(0, pos)).length;
  }

  /// Linha atual vira checklist ou bolinhas (ou volta ao normal). O cursor fica no mesmo ponto do texto.
  void toggleList(LineType t) {
    final idx = _lineIndex;
    final lines = text.split('\n');
    final before = parseLine(lines[idx]).prefixLen;
    final next = toggleLineType(text, idx, t);
    final after = parseLine(next.split('\n')[idx]).prefixLen;
    final pos = (selection.isValid ? selection.baseOffset : text.length) + (after - before);
    value = TextEditingValue(text: next, selection: TextSelection.collapsed(offset: pos.clamp(0, next.length).toInt()));
  }

  /// Põe **  ** em volta da seleção (ou no cursor, pronto para digitar).
  void bold() {
    final s = selection.isValid ? selection : TextSelection.collapsed(offset: text.length);
    final a = s.start, b = s.end;
    final sel = text.substring(a, b);
    if (sel.startsWith('**') && sel.endsWith('**') && sel.length >= 4) {
      final inner = sel.substring(2, sel.length - 2);
      value = TextEditingValue(text: text.replaceRange(a, b, inner), selection: TextSelection(baseOffset: a, extentOffset: a + inner.length));
      return;
    }
    final next = text.replaceRange(a, b, '**$sel**');
    value = TextEditingValue(
      text: next,
      selection: sel.isEmpty ? TextSelection.collapsed(offset: a + 2) : TextSelection(baseOffset: a + 2, extentOffset: a + 2 + sel.length),
    );
  }

  /// Enter numa lista continua a lista; Enter num item vazio sai da lista.
  /// Chamado a cada mudança, com o valor anterior.
  bool continueList(TextEditingValue old) {
    final n = value;
    if (n.text.length != old.text.length + 1 || !n.selection.isCollapsed) return false;
    final pos = n.selection.baseOffset;
    if (pos <= 0 || pos > n.text.length || n.text[pos - 1] != '\n') return false;
    if (old.text != n.text.replaceRange(pos - 1, pos, '')) return false;
    final lineStart = n.text.lastIndexOf('\n', pos - 2) + 1;
    final prev = n.text.substring(lineStart, pos - 1);
    final l = parseLine(prev);
    if (l.type == LineType.p) return false;
    if (l.text.trim().isEmpty) {
      // Item vazio: tira a marcação e não cria linha nova.
      final t = n.text.replaceRange(lineStart, pos, '');
      value = TextEditingValue(text: t, selection: TextSelection.collapsed(offset: lineStart));
      return true;
    }
    final pre = prefixFor(l.type);
    final t = n.text.replaceRange(pos, pos, pre);
    value = TextEditingValue(text: t, selection: TextSelection.collapsed(offset: pos + pre.length));
    return true;
  }
}
