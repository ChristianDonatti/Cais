// Estado do app: dados locais, alterações e sincronização com o Drive.
import 'dart:async';
import 'dart:convert';
import 'dart:io';
import 'package:flutter/foundation.dart';
import 'package:path_provider/path_provider.dart';
import 'drive.dart';
import 'sync.dart';
import 'util.dart';

const noteColors = {
  'amarelo': [0xFFFDE68A, 0xFF3B2F05],
  'rosa': [0xFFFBCFE8, 0xFF4A1230],
  'verde': [0xFFBBF7D0, 0xFF0F3B22],
  'azul': [0xFFBFDBFE, 0xFF0F2A4D],
  'roxo': [0xFFDDD6FE, 0xFF2A1A5E],
  'cinza': [0xFFE5E7EB, 0xFF1F2937],
};
const categoryColors = ['#2f45d6', '#0e8a6c', '#c2410c', '#a21caf', '#b7791f', '#0369a1', '#be123c', '#4d7c0f'];

enum SyncStatus { off, syncing, ok, error }

class AppState extends ChangeNotifier {
  final drive = DriveService();
  Map<String, dynamic> data = emptyData();
  String devId = '';
  String? folderId;
  String? ownFileId;
  Map<String, String> seen = {};
  Map<String, Map<String, String>> devices = {};
  SyncStatus status = SyncStatus.off;
  String syncMsg = '';
  DateTime? lastSync;
  bool signedIn = false;
  bool _dirty = false, _syncing = false, _again = false;
  Timer? _writeTimer, _saveTimer;
  File? _file;

  List<Map<String, dynamic>> list(String k) => (data[k] as List).cast<Map<String, dynamic>>();
  List<Map<String, dynamic>> get links => list('links');
  List<Map<String, dynamic>> get categories => list('categories');
  List<Map<String, dynamic>> get tasks => list('tasks');
  List<Map<String, dynamic>> get clips => list('clips');
  List<Map<String, dynamic>> get notes => list('notes');
  Map<String, Map<String, int>> get del => data['del'] as Map<String, Map<String, int>>;

  Map<String, dynamic>? category(String? id) {
    if (id == null || id.isEmpty) return null;
    for (final c in categories) {
      if (c['id'] == id) return c;
    }
    return null;
  }

  // ---------------- arquivo local ----------------
  Future<void> init() async {
    final dir = await getApplicationDocumentsDirectory();
    _file = File('${dir.path}/dados.json');
    if (await _file!.exists()) {
      try {
        final j = jsonDecode(await _file!.readAsString()) as Map<String, dynamic>;
        data = normalizeData(j['data']);
        devId = (j['devId'] ?? '').toString();
        folderId = j['folderId'] as String?;
        ownFileId = j['ownFileId'] as String?;
        seen = Map<String, String>.from((j['seen'] as Map?) ?? {});
        _dirty = j['dirty'] == true;
      } catch (_) {
        data = emptyData();
      }
    }
    if (devId.isEmpty) devId = newId('and').replaceAll(RegExp(r'[^a-z0-9-]'), '');
    notifyListeners();
    signedIn = await drive.signInSilently();
    notifyListeners();
    if (signedIn) sync();
  }

  void _saveLocal() {
    _saveTimer?.cancel();
    _saveTimer = Timer(const Duration(milliseconds: 300), () async {
      final f = _file;
      if (f == null) return;
      final tmp = File('${f.path}.tmp');
      await tmp.writeAsString(jsonEncode({'data': data, 'devId': devId, 'folderId': folderId, 'ownFileId': ownFileId, 'seen': seen, 'dirty': _dirty}));
      await tmp.rename(f.path);
    });
  }

  void _changed() {
    data['updatedAt'] = DateTime.now().toUtc().toIso8601String();
    _dirty = true;
    _saveLocal();
    notifyListeners();
    if (signedIn) {
      _writeTimer?.cancel();
      _writeTimer = Timer(const Duration(seconds: 3), sync);
    }
  }

  int get _now => DateTime.now().millisecondsSinceEpoch;

  // ---------------- links ----------------
  Map<String, dynamic>? findDuplicate(String url, [String? exceptId]) {
    final k = urlKey(url);
    for (final l in links) {
      if (urlKey(l['url'].toString()) == k && l['id'] != exceptId) return l;
    }
    return null;
  }

  String ensureCategory(String name) {
    final f = fold(name.trim());
    for (final c in categories) {
      if (fold(c['name'].toString()) == f) return c['id'] as String;
    }
    final used = categories.map((c) => c['color']).toSet();
    final color = categoryColors.firstWhere((c) => !used.contains(c), orElse: () => categoryColors[categories.length % categoryColors.length]);
    final c = {'id': newId('c'), 'name': name.trim(), 'color': color, 'u': _now};
    categories.add(c);
    return c['id'] as String;
  }

  /// Salva um link novo ou altera um existente. Sem coleção escolhida, o link vai marcado para o PC organizar com a IA.
  void saveLink({String? id, required String url, required String title, String description = '', String categoryId = '', List<String> tags = const [], bool favorite = false, String language = '', String version = ''}) {
    final n = normUrl(url);
    if (n == null) return;
    final repo = parseRepo(n);
    final base = {
      'url': n,
      'title': title.trim().isEmpty ? guessTitle(n) : title.trim(),
      'description': description.trim(),
      'categoryId': categoryId,
      'tags': tags,
      'favorite': favorite,
      'repo': repo,
      'language': repo.isNotEmpty ? language : '',
      'version': repo.isNotEmpty ? version : '',
      'u': _now,
    };
    if (id != null) {
      final i = links.indexWhere((l) => l['id'] == id);
      if (i >= 0) {
        final cur = Map<String, dynamic>.from(links[i])..addAll(base);
        if (categoryId.isNotEmpty) cur['ai'] = '';
        links[i] = cur;
      }
    } else {
      links.insert(0, {
        'id': newId('l'),
        'createdAt': DateTime.now().toUtc().toIso8601String(),
        ...base,
        'ai': categoryId.isEmpty ? 'pending' : '',
      });
    }
    _changed();
  }

  void toggleFav(String id) {
    final i = links.indexWhere((l) => l['id'] == id);
    if (i < 0) return;
    links[i] = Map<String, dynamic>.from(links[i])
      ..['favorite'] = links[i]['favorite'] != true
      ..['u'] = _now;
    _changed();
  }

  Map<String, dynamic>? removeLink(String id) {
    final i = links.indexWhere((l) => l['id'] == id);
    if (i < 0) return null;
    final l = links.removeAt(i);
    del['links']![id] = _now;
    _changed();
    return l;
  }

  void restoreLink(Map<String, dynamic> l) {
    del['links']!.remove(l['id']);
    links.insert(0, Map<String, dynamic>.from(l)..['u'] = _now);
    _changed();
  }

  // ---------------- notas ----------------
  String addNote(String text, String color) {
    final id = newId('n');
    notes.insert(0, {'id': id, 'text': text, 'color': noteColors.containsKey(color) ? color : 'amarelo', 'createdAt': DateTime.now().toUtc().toIso8601String(), 'u': _now});
    _changed();
    return id;
  }

  void updateNote(String id, {String? text, String? color}) {
    final i = notes.indexWhere((n) => n['id'] == id);
    if (i < 0) return;
    final n = Map<String, dynamic>.from(notes[i]);
    if (text != null) n['text'] = text;
    if (color != null && noteColors.containsKey(color)) n['color'] = color;
    if (jsonEncode(n) == jsonEncode(notes[i])) return;
    n['u'] = _now;
    notes[i] = n;
    _changed();
  }

  void deleteNote(String id) {
    notes.removeWhere((n) => n['id'] == id);
    del['notes']![id] = _now;
    _changed();
  }

  // ---------------- tarefas ----------------
  void addTask(String text, DateTime? due) {
    tasks.insert(0, {
      'id': newId('t'),
      'text': text.trim(),
      'done': false,
      'due': due?.toUtc().toIso8601String() ?? '',
      'notified': false,
      'createdAt': DateTime.now().toUtc().toIso8601String(),
      'u': _now,
    });
    _changed();
  }

  void toggleTask(String id) {
    final i = tasks.indexWhere((t) => t['id'] == id);
    if (i < 0) return;
    final t = Map<String, dynamic>.from(tasks[i]);
    t['done'] = t['done'] != true;
    t['doneAt'] = t['done'] == true ? DateTime.now().toUtc().toIso8601String() : '';
    t['u'] = _now;
    tasks[i] = t;
    _changed();
  }

  void deleteTask(String id) {
    tasks.removeWhere((t) => t['id'] == id);
    del['tasks']![id] = _now;
    _changed();
  }

  void clearDoneTasks() {
    for (final t in tasks.where((t) => t['done'] == true)) {
      del['tasks']![t['id'] as String] = _now;
    }
    tasks.removeWhere((t) => t['done'] == true);
    _changed();
  }

  // ---------------- copiados ----------------
  void deleteClip(String id) {
    clips.removeWhere((c) => c['id'] == id);
    del['clips']![id] = _now;
    _changed();
  }

  void togglePinClip(String id) {
    final i = clips.indexWhere((c) => c['id'] == id);
    if (i < 0) return;
    clips[i] = Map<String, dynamic>.from(clips[i])
      ..['pinned'] = clips[i]['pinned'] != true
      ..['u'] = _now;
    _changed();
  }

  // ---------------- conta e sincronização ----------------
  Future<String?> signIn() async {
    final err = await drive.signIn();
    signedIn = err == null;
    if (signedIn) {
      folderId = null;
      sync();
    }
    notifyListeners();
    return err;
  }

  Future<void> signOut() async {
    await drive.signOut();
    signedIn = false;
    status = SyncStatus.off;
    folderId = null;
    ownFileId = null;
    seen = {};
    _saveLocal();
    notifyListeners();
  }

  Future<void> sync() async {
    if (!signedIn) return;
    if (_syncing) {
      _again = true;
      return;
    }
    _syncing = true;
    _writeTimer?.cancel();
    status = SyncStatus.syncing;
    notifyListeners();
    try {
      final api = await drive.api();
      if (api == null) {
        signedIn = false;
        status = SyncStatus.off;
        syncMsg = 'Entre de novo com a sua conta Google.';
        return;
      }
      folderId ??= await drive.findOrCreateFolder(api);
      final ownName = 'dev-$devId.json';
      final files = await drive.listFiles(api, folderId!);
      var changed = false;
      for (final f in files) {
        if (!RegExp(r'^(dev|cel)-.+\.json$').hasMatch(f.name)) continue;
        if (f.name == ownName) {
          ownFileId ??= f.id;
          continue;
        }
        if (seen[f.id] == f.modified) continue;
        final doc = parseSyncDoc(await drive.download(api, f.id));
        seen[f.id] = f.modified;
        if (doc == null) continue;
        final dev = doc['device'];
        if (dev is Map && dev['id'] != null && dev['id'] != 'inicial') {
          devices[dev['id'].toString()] = {'name': (dev['name'] ?? 'Aparelho').toString(), 'kind': (dev['kind'] ?? 'pc').toString(), 'savedAt': (doc['savedAt'] ?? '').toString()};
        }
        final r = mergeSync(data, doc);
        if (r.changed) {
          for (final k in syncKeys) {
            data[k] = r.state[k];
          }
          data['del'] = r.state['del'];
          changed = true;
        }
      }
      if (_dirty || changed || ownFileId == null) {
        final doc = syncDoc(data, {'id': devId, 'name': 'Celular Android', 'kind': 'celular'});
        ownFileId = await drive.writeOwn(api, folderId!, ownFileId, ownName, jsonEncode(doc));
        _dirty = false;
      }
      lastSync = DateTime.now();
      status = SyncStatus.ok;
      syncMsg = '';
      if (changed) data['updatedAt'] = DateTime.now().toUtc().toIso8601String();
    } catch (e) {
      status = SyncStatus.error;
      final s = e.toString();
      syncMsg = s.contains('SocketException') || s.contains('ClientException')
          ? 'Sem internet. Tento de novo depois.'
          : (s.contains('401') || s.contains('invalid_token') ? 'A sessão do Google expirou. Toque em Sincronizar agora.' : 'Erro ao sincronizar: $s');
      if (s.contains('401') || s.contains('invalid_token')) drive.resetClient();
    } finally {
      _syncing = false;
      _saveLocal();
      notifyListeners();
      if (_again) {
        _again = false;
        sync();
      }
    }
  }
}

final app = AppState();
