// Protocolo de sincronização, igual ao do app do Windows (src/shared.js).
// Cada item tem "u" (quando mudou, em ms). Exclusões ficam em "del" (id -> quando foi apagado).
// Juntar dois estados: fica a versão mais nova de cada item; um item apagado só volta se mudou depois.
import 'dart:convert';
import 'dart:math';

const syncKeys = ['categories', 'links', 'tasks', 'clips', 'notes'];

int toInt(dynamic v) {
  if (v is int) return v;
  if (v is num) return v.toInt();
  if (v is String) return int.tryParse(v) ?? 0;
  return 0;
}

Map<String, Map<String, int>> emptyDel() => {for (final k in syncKeys) k: <String, int>{}};

Map<String, Map<String, int>> normDel(dynamic d) {
  final out = emptyDel();
  if (d is Map) {
    for (final k in syncKeys) {
      final src = d[k];
      if (src is Map) {
        src.forEach((id, t) {
          final v = toInt(t);
          if (v > 0) out[k]![id.toString()] = v;
        });
      }
    }
  }
  return out;
}

List<Map<String, dynamic>> asList(dynamic v) {
  if (v is! List) return [];
  return v.whereType<Map>().map((m) => Map<String, dynamic>.from(m)).where((m) => m['id'] != null).toList();
}

Map<String, dynamic> emptyData() => {
      'version': 1,
      'updatedAt': null,
      'categories': <Map<String, dynamic>>[],
      'links': <Map<String, dynamic>>[],
      'tasks': <Map<String, dynamic>>[],
      'clips': <Map<String, dynamic>>[],
      'notes': <Map<String, dynamic>>[],
      'del': emptyDel(),
    };

Map<String, dynamic> normalizeData(dynamic raw) {
  final d = emptyData();
  if (raw is Map) {
    for (final k in syncKeys) {
      d[k] = asList(raw[k]);
    }
    d['del'] = normDel(raw['del']);
    d['updatedAt'] = raw['updatedAt'];
  }
  return d;
}

List<Map<String, dynamic>> _mergeList(List<Map<String, dynamic>> a, List<Map<String, dynamic>> b, Map<String, int> del) {
  final map = <String, Map<String, dynamic>>{};
  final order = <String>[];
  for (final x in a) {
    final id = x['id'].toString();
    if (!map.containsKey(id)) order.add(id);
    map[id] = Map<String, dynamic>.from(x);
  }
  for (final x in b) {
    final id = x['id'].toString();
    final cur = map[id];
    if (cur == null) {
      order.add(id);
      map[id] = Map<String, dynamic>.from(x);
    } else if (toInt(x['u']) > toInt(cur['u'])) {
      map[id] = Map<String, dynamic>.from(x);
    }
  }
  return order.map((id) => map[id]!).where((x) {
    final t = del[x['id'].toString()] ?? 0;
    return !(t > 0 && t >= toInt(x['u']));
  }).toList();
}

String _delSig(Map<String, Map<String, int>> d) {
  final parts = <String>[];
  for (final k in syncKeys) {
    final ids = d[k]!.keys.toList()..sort();
    parts.add('$k:${ids.map((i) => '$i=${d[k]![i]}').join(',')}');
  }
  return parts.join('|');
}

class MergeResult {
  final Map<String, dynamic> state;
  final bool changed;
  MergeResult(this.state, this.changed);
}

/// Junta o estado local com o documento de outro aparelho.
MergeResult mergeSync(Map<String, dynamic> local, Map<String, dynamic> remoteDoc) {
  final del = normDel(local['del']);
  final rdel = normDel(remoteDoc['del']);
  for (final k in syncKeys) {
    rdel[k]!.forEach((id, t) {
      if ((del[k]![id] ?? 0) < t) del[k]![id] = t;
    });
  }
  final rd = remoteDoc['data'] is Map ? remoteDoc['data'] as Map : {};
  final out = <String, dynamic>{};
  var changed = false;
  for (final k in syncKeys) {
    final l = asList(local[k]);
    final merged = _mergeList(l, asList(rd[k]), del[k]!);
    out[k] = merged;
    if (jsonEncode(l) != jsonEncode(merged)) changed = true;
  }
  out['del'] = del;
  if (_delSig(normDel(local['del'])) != _delSig(del)) changed = true;
  return MergeResult(out, changed);
}

Map<String, Map<String, int>> gcDel(Map<String, Map<String, int>> del, {int days = 90}) {
  final lim = DateTime.now().millisecondsSinceEpoch - days * 86400000;
  final out = emptyDel();
  for (final k in syncKeys) {
    del[k]?.forEach((id, t) {
      if (t >= lim) out[k]![id] = t;
    });
  }
  return out;
}

Map<String, dynamic> syncDoc(Map<String, dynamic> data, Map<String, String> device) => {
      'app': 'links-uteis',
      'v': 1,
      'device': device,
      'savedAt': DateTime.now().toUtc().toIso8601String(),
      'data': {for (final k in syncKeys) k: data[k] ?? []},
      'del': gcDel(normDel(data['del'])),
    };

Map<String, dynamic>? parseSyncDoc(String text) {
  try {
    final d = jsonDecode(text);
    if (d is! Map || d['app'] != 'links-uteis' || d['data'] is! Map) return null;
    return Map<String, dynamic>.from(d);
  } catch (_) {
    return null;
  }
}

final _rnd = Random();
String newId(String prefix) {
  final r = _rnd.nextInt(0x7fffffff).toRadixString(36);
  final t = DateTime.now().millisecondsSinceEpoch.toRadixString(36);
  return '$prefix-$r${t.substring(t.length - 4)}';
}
