// Confere no GitHub se saiu uma versão nova do Cais e indica o APK para baixar.
import 'dart:convert';
import 'package:http/http.dart' as http;

/// Versão deste APK. O GitHub Actions preenche com --dart-define=APP_VERSION=x.y.z.
const appVersion = String.fromEnvironment('APP_VERSION', defaultValue: 'dev');
const repo = 'ChristianDonatti/cais';
const releasesPage = 'https://github.com/$repo/releases/latest';

class UpdateInfo {
  final String version;
  final String url;
  UpdateInfo(this.version, this.url);
}

bool isNewer(String a, String b) {
  List<int> p(String v) => v.replaceFirst('v', '').split('.').map((e) => int.tryParse(e) ?? 0).toList();
  final pa = p(a), pb = p(b);
  for (var i = 0; i < 3; i++) {
    final x = i < pa.length ? pa[i] : 0, y = i < pb.length ? pb[i] : 0;
    if (x != y) return x > y;
  }
  return false;
}

/// Devolve a versão nova, ou null se este já é o mais recente (ou não deu para conferir).
Future<UpdateInfo?> checkForUpdate() async {
  if (appVersion == 'dev') return null;
  try {
    final r = await http.get(Uri.parse('https://api.github.com/repos/$repo/releases/latest'),
        headers: {'User-Agent': 'Cais', 'Accept': 'application/vnd.github+json'}).timeout(const Duration(seconds: 12));
    if (r.statusCode != 200) return null;
    final j = jsonDecode(r.body) as Map<String, dynamic>;
    final tag = (j['tag_name'] ?? '').toString().replaceFirst('v', '');
    if (tag.isEmpty || !isNewer(tag, appVersion)) return null;
    String url = releasesPage;
    for (final a in (j['assets'] as List? ?? [])) {
      final name = (a['name'] ?? '').toString();
      if (name.endsWith('.apk')) { url = (a['browser_download_url'] ?? url).toString(); break; }
    }
    return UpdateInfo(tag, url);
  } catch (_) {
    return null;
  }
}
