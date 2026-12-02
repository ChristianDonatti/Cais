// Sincronização pelo GitHub: os dados ficam num gist secreto, criptografados com AES-256-GCM.
// O celular não faz login: ele recebe o acesso e a chave pelo código de pareamento (QR) de um PC.
import 'dart:convert';
import 'dart:io';
import 'dart:math';
import 'package:cryptography/cryptography.dart';
import 'package:http/http.dart' as http;
import 'package:path_provider/path_provider.dart';

const _api = 'https://api.github.com';
const _marker = 'cais-sync.json';

class GhError implements Exception {
  final int status;
  final String message;
  GhError(this.status, this.message);
  @override
  String toString() => 'GhError($status): $message';
}

class PairInfo {
  final String token, gistId, key, user;
  PairInfo(this.token, this.gistId, this.key, this.user);
}

PairInfo? parsePairCode(String code) {
  final m = RegExp(r'CAIS1:([A-Za-z0-9_-]+)').firstMatch(code.replaceAll(RegExp(r'\s+'), ''));
  if (m == null) return null;
  try {
    final j = jsonDecode(utf8.decode(base64Url.decode(base64Url.normalize(m.group(1)!)))) as Map;
    final t = (j['t'] ?? '').toString(), g = (j['g'] ?? '').toString(), k = (j['k'] ?? '').toString();
    if (t.isEmpty || g.isEmpty || k.isEmpty) return null;
    return PairInfo(t, g, k, (j['u'] ?? '').toString());
  } catch (_) {
    return null;
  }
}

final _aes = AesGcm.with256bits();

Future<String> encryptText(String keyB64, String text) async {
  final rnd = Random.secure();
  final iv = List<int>.generate(12, (_) => rnd.nextInt(256));
  final box = await _aes.encrypt(utf8.encode(text), secretKey: SecretKey(base64.decode(keyB64)), nonce: iv);
  return 'c1.${base64.encode(iv)}.${base64.encode([...box.cipherText, ...box.mac.bytes])}';
}

Future<String> decryptText(String keyB64, String s) async {
  final p = s.trim().split('.');
  if (p.length != 3 || p[0] != 'c1') throw const FormatException('formato');
  final iv = base64.decode(p[1]);
  final all = base64.decode(p[2]);
  final box = SecretBox(all.sublist(0, all.length - 16), nonce: iv, mac: Mac(all.sublist(all.length - 16)));
  return utf8.decode(await _aes.decrypt(box, secretKey: SecretKey(base64.decode(keyB64))));
}

class GhSync {
  String token = '', gistId = '', key = '', user = '', etag = '';
  File? _file;

  bool get connected => gistId.isNotEmpty && token.isNotEmpty && key.isNotEmpty;

  Future<void> load() async {
    final dir = await getApplicationDocumentsDirectory();
    _file = File('${dir.path}/sync.json');
    try {
      final j = jsonDecode(await _file!.readAsString()) as Map;
      token = (j['token'] ?? '').toString();
      gistId = (j['gistId'] ?? '').toString();
      key = (j['key'] ?? '').toString();
      user = (j['user'] ?? '').toString();
    } catch (_) {}
  }

  Future<void> _save() async {
    final f = _file;
    if (f == null) return;
    await f.writeAsString(jsonEncode({'token': token, 'gistId': gistId, 'key': key, 'user': user}));
  }

  Map<String, String> _headers([Map<String, String>? extra]) => {
        'Accept': 'application/vnd.github+json',
        'User-Agent': 'Cais',
        'X-GitHub-Api-Version': '2022-11-28',
        'Authorization': 'Bearer $token',
        ...?extra,
      };

  Future<http.Response> _req(String method, String path, {Object? body, Map<String, String>? extra, String? tok}) async {
    final h = _headers(extra);
    if (tok != null) h['Authorization'] = 'Bearer $tok';
    if (body != null) h['Content-Type'] = 'application/json';
    final req = http.Request(method, Uri.parse(path.startsWith('http') ? path : '$_api$path'))..headers.addAll(h);
    if (body != null) req.body = jsonEncode(body);
    final res = await http.Response.fromStream(await req.send().timeout(const Duration(seconds: 25)));
    if (res.statusCode >= 400) {
      String msg = 'HTTP ${res.statusCode}';
      try {
        msg = (jsonDecode(res.body) as Map)['message']?.toString() ?? msg;
      } catch (_) {}
      throw GhError(res.statusCode, msg);
    }
    return res;
  }

  Future<String> _fileText(Map f, String tok) async {
    if (f['truncated'] != true && f['content'] is String) return f['content'] as String;
    final r = await _req('GET', f['raw_url'].toString(), tok: tok);
    return utf8.decode(r.bodyBytes);
  }

  /// Confere o código e guarda o acesso. Devolve null se deu certo, ou o motivo.
  Future<String?> connect(String code) async {
    final p = parsePairCode(code);
    if (p == null) return 'Esse código não é do Cais. Gere de novo no PC.';
    try {
      final r = await _req('GET', '/gists/${p.gistId}', tok: p.token);
      final files = (jsonDecode(r.body) as Map)['files'] as Map;
      final marker = jsonDecode(await _fileText(files[_marker] as Map, p.token)) as Map;
      if (await decryptText(p.key, marker['check'].toString()) != 'cais-ok') return 'O código não confere. Gere outro no PC.';
    } on GhError catch (e) {
      return e.status == 401 ? 'Esse código não vale mais. Gere outro no PC.' : 'Não consegui conectar (${e.message}).';
    } on SocketException {
      return 'Sem internet. Tente de novo.';
    } catch (_) {
      return 'Não consegui conectar com esse código.';
    }
    token = p.token;
    gistId = p.gistId;
    key = p.key;
    user = p.user;
    etag = '';
    await _save();
    return null;
  }

  Future<void> disconnect() async {
    token = gistId = key = user = etag = '';
    await _save();
  }

  /// Arquivos dos aparelhos já decifrados, ou null se nada mudou desde a última leitura.
  Future<Map<String, String>?> readAll({bool force = false}) async {
    http.Response r;
    try {
      r = await _req('GET', '/gists/$gistId', extra: (!force && etag.isNotEmpty) ? {'If-None-Match': etag} : null);
    } on GhError catch (e) {
      if (e.status == 304) return null;
      rethrow;
    }
    if (r.statusCode == 304) return null;
    etag = r.headers['etag'] ?? '';
    final files = (jsonDecode(r.body) as Map)['files'] as Map;
    if (!files.containsKey(_marker)) throw GhError(404, 'gist');
    final out = <String, String>{};
    for (final e in files.entries) {
      final name = e.key.toString();
      if (!RegExp(r'^dev-.+\.cais$').hasMatch(name)) continue;
      out[name] = await _fileText(e.value as Map, token);
    }
    return out;
  }

  Future<void> writeFile(String name, String content) async {
    await _req('PATCH', '/gists/$gistId', body: {
      'files': {name: {'content': content}}
    });
  }
}
