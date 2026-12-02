import 'package:flutter/material.dart';
import '../state.dart';
import 'common.dart';

class TasksScreen extends StatefulWidget {
  const TasksScreen({super.key});
  @override
  State<TasksScreen> createState() => _TasksScreenState();
}

class _TasksScreenState extends State<TasksScreen> {
  final input = TextEditingController();
  TimeOfDay? due;

  @override
  void dispose() {
    input.dispose();
    super.dispose();
  }

  void _add() {
    final t = input.text.trim();
    if (t.isEmpty) return;
    DateTime? d;
    if (due != null) {
      final now = DateTime.now();
      d = DateTime(now.year, now.month, now.day, due!.hour, due!.minute);
      if (!d.isAfter(now)) d = d.add(const Duration(days: 1));
    }
    app.addTask(t, d);
    input.clear();
    setState(() => due = null);
  }

  String _dueText(String iso) {
    final d = DateTime.tryParse(iso)?.toLocal();
    if (d == null) return '';
    final now = DateTime.now();
    final hm = '${d.hour.toString().padLeft(2, '0')}:${d.minute.toString().padLeft(2, '0')}';
    final today = DateTime(now.year, now.month, now.day);
    final day = DateTime(d.year, d.month, d.day);
    final diff = day.difference(today).inDays;
    final when = diff == 0 ? 'hoje $hm' : diff == 1 ? 'amanhã $hm' : '${d.day}/${d.month} $hm';
    return d.isBefore(now) ? 'atrasada · $when' : when;
  }

  @override
  Widget build(BuildContext context) {
    final cs = Theme.of(context).colorScheme;
    return ListenableBuilder(
      listenable: app,
      builder: (context, _) {
        final pend = app.tasks.where((t) => t['done'] != true).toList()
          ..sort((a, b) {
            final da = (a['due'] ?? '').toString(), db = (b['due'] ?? '').toString();
            if (da.isNotEmpty && db.isNotEmpty) return da.compareTo(db);
            if (da.isNotEmpty) return -1;
            if (db.isNotEmpty) return 1;
            return (b['createdAt'] ?? '').toString().compareTo((a['createdAt'] ?? '').toString());
          });
        final done = app.tasks.where((t) => t['done'] == true).toList();
        Widget row(Map<String, dynamic> t) {
          final id = t['id'] as String;
          final d = (t['due'] ?? '').toString();
          final late = d.isNotEmpty && t['done'] != true && (DateTime.tryParse(d)?.isBefore(DateTime.now()) ?? false);
          return Dismissible(
            key: ValueKey(id),
            direction: DismissDirection.endToStart,
            background: Container(alignment: Alignment.centerRight, padding: const EdgeInsets.only(right: 24), color: cs.errorContainer, child: Icon(Icons.delete_outline, color: cs.onErrorContainer)),
            onDismissed: (_) => app.deleteTask(id),
            child: CheckboxListTile(
              value: t['done'] == true,
              onChanged: (_) => app.toggleTask(id),
              controlAffinity: ListTileControlAffinity.leading,
              title: Text(t['text'].toString(), style: t['done'] == true ? TextStyle(decoration: TextDecoration.lineThrough, color: cs.onSurfaceVariant) : null),
              subtitle: d.isEmpty ? null : Text(_dueText(d), style: TextStyle(color: late ? cs.error : cs.onSurfaceVariant, fontSize: 12)),
            ),
          );
        }

        return Column(children: [
          Padding(
            padding: const EdgeInsets.fromLTRB(16, 4, 16, 8),
            child: Row(children: [
              Expanded(
                child: TextField(
                  controller: input,
                  textInputAction: TextInputAction.done,
                  onSubmitted: (_) => _add(),
                  decoration: const InputDecoration(hintText: 'Nova tarefa', prefixIcon: Icon(Icons.add_task)),
                ),
              ),
              const SizedBox(width: 8),
              IconButton.filledTonal(
                tooltip: due == null ? 'Lembrete (horário)' : 'Lembrete às ${due!.format(context)}',
                icon: Icon(due == null ? Icons.alarm_add_outlined : Icons.alarm_on),
                onPressed: () async {
                  final t = await showTimePicker(context: context, initialTime: due ?? TimeOfDay.now());
                  setState(() => due = t);
                },
              ),
              const SizedBox(width: 4),
              IconButton.filled(icon: const Icon(Icons.arrow_upward), onPressed: _add, tooltip: 'Adicionar'),
            ]),
          ),
          if (due != null)
            Padding(
              padding: const EdgeInsets.only(left: 20, bottom: 6),
              child: Align(alignment: Alignment.centerLeft, child: Text('Lembrete às ${due!.format(context)}. O aviso toca nos seus PCs.', style: TextStyle(fontSize: 12, color: cs.onSurfaceVariant))),
            ),
          Expanded(
            child: app.tasks.isEmpty
                ? const EmptyState(icon: Icons.check_circle_outline, title: 'Nenhuma tarefa', text: 'Escreva uma acima. Arraste para o lado para apagar.')
                : RefreshIndicator(
                    onRefresh: app.sync,
                    child: ListView(padding: const EdgeInsets.only(bottom: 24), children: [
                      ...pend.map(row),
                      if (done.isNotEmpty)
                        Padding(
                          padding: const EdgeInsets.fromLTRB(20, 16, 8, 4),
                          child: Row(children: [
                            Text('CONCLUÍDAS', style: TextStyle(fontSize: 11, letterSpacing: 1.2, fontWeight: FontWeight.w700, color: cs.onSurfaceVariant)),
                            const Spacer(),
                            TextButton(onPressed: app.clearDoneTasks, child: const Text('Limpar')),
                          ]),
                        ),
                      ...done.map(row),
                    ]),
                  ),
          ),
        ]);
      },
    );
  }
}
