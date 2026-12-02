// Lê a página de um link: título, descrição e site. Para repositórios do GitHub, usa a API pública.
import 'dart:convert';
import 'package:http/http.dart' as http;
import 'util.dart';

class PageInfo {
  final String title, description, site, language;
  PageInfo({this.title = '', this.description = '', this.site = '', this.language = ''});
  bool get isEmpty => title.isEmpty && description.isEmpty;
}

String _decodeEntities(String s) {
  return s
      .replaceAllMapped(RegExp(r'&#x([0-9a-fA-F]+);'), (m) => String.fromCharCode(int.parse(m[1]!, radix: 16)))
      .replaceAllMapped(RegExp(r'&#(\d+);'), (m) => String.fromCharCode(int.parse(m[1]!)))
      .replaceAll('&nbsp;', ' ')
      .replaceAll('&quot;', '"')
      .replaceAll('&apos;', "'")
      .replaceAll('&#39;', "'")
      .replaceAll('&lt;', '<')
      .replaceAll('&gt;', '>')
      .replaceAll('&amp;', '&');
}

String _clean(String s, int max) {
  s = _decodeEntities(s).replaceAll(RegExp(r'\s+'), ' ').trim();
  return s.length > max ? '${s.substring(0, max - 1).trim()}…' : s;
}

String _meta(String html, List<String> names) {
  for (final n in names) {
    final re1 = RegExp('<meta[^>]+(?:property|name)\\s*=\\s*["\']$n["\'][^>]*content\\s*=\\s*["\']([^"\']*)["\']', caseSensitive: false);
    final re2 = RegExp('<meta[^>]+content\\s*=\\s*["\']([^"\']*)["\'][^>]*(?:property|name)\\s*=\\s*["\']$n["\']', caseSensitive: false);
    final m = re1.firstMatch(html) ?? re2.firstMatch(html);
    if (m != null && m.group(1)!.trim().isNotEmpty) return m.group(1)!;
  }
  return '';
}

final Map<String, PageInfo?> _cache = {};

Future<PageInfo?> fetchPageInfo(String url) async {
  final n = normUrl(url);
  if (n == null) return null;
  if (_cache.containsKey(n)) return _cache[n];
  PageInfo? info;
  final repo = parseRepo(n);
  try {
    if (repo.isNotEmpty) {
      final r = await http.get(Uri.parse('https://api.github.com/repos/$repo'), headers: {'User-Agent': 'Cais', 'Accept': 'application/vnd.github+json'}).timeout(const Duration(seconds: 8));
      if (r.statusCode == 200) {
        final j = jsonDecode(utf8.decode(r.bodyBytes)) as Map<String, dynamic>;
        info = PageInfo(title: (j['name'] ?? repo.split('/')[1]).toString(), description: _clean((j['description'] ?? '').toString(), 300), site: 'GitHub', language: (j['language'] ?? '').toString());
      }
    }
    if (info == null) {
      final r = await http.get(Uri.parse(n), headers: {
        'User-Agent': 'Mozilla/5.0 (Linux; Android 15) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36',
        'Accept': 'text/html,application/xhtml+xml',
        'Accept-Language': 'pt-BR,pt;q=0.9,en;q=0.8',
      }).timeout(const Duration(seconds: 9));
      final ct = r.headers['content-type'] ?? '';
      if (r.statusCode == 200 && RegExp('html|xml', caseSensitive: false).hasMatch(ct)) {
        var bytes = r.bodyBytes;
        if (bytes.length > 1500000) bytes = bytes.sublist(0, 1500000);
        final latin = RegExp(r'charset=(iso-8859-1|latin1|windows-1252)', caseSensitive: false).hasMatch(ct);
        final html = latin ? latin1.decode(bytes, allowInvalid: true) : utf8.decode(bytes, allowMalformed: true);
        final head = html.length > 300000 ? html.substring(0, 300000) : html;
        final titleTag = RegExp(r'<title[^>]*>([\s\S]*?)</title>', caseSensitive: false).firstMatch(head)?.group(1) ?? '';
        info = PageInfo(
          title: _clean(_meta(head, ['og:title', 'twitter:title']).isNotEmpty ? _meta(head, ['og:title', 'twitter:title']) : titleTag, 140),
          description: _clean(_meta(head, ['og:description', 'description', 'twitter:description']), 300),
          site: _clean(_meta(head, ['og:site_name', 'application-name']), 60),
        );
      }
    }
  } catch (_) {
    info = null;
  }
  if (info != null && info.isEmpty) info = null;
  _cache[n] = info;
  return info;
}
