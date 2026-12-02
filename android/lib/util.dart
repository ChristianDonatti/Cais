// Funções de links, iguais às do app do Windows.
const ghReserved = {
  'orgs', 'topics', 'features', 'marketplace', 'settings', 'explore', 'sponsors', 'collections', 'trending', 'about',
  'pricing', 'login', 'signup', 'notifications', 'search', 'enterprise', 'apps', 'users', 'site', 'security',
  'customer-stories', 'readme', 'events', 'new', 'organizations', 'codespaces', 'issues', 'pulls', 'dashboard',
  'stars', 'watching', 'account'
};

String? normUrl(String? raw) {
  var s = (raw ?? '').trim();
  if (s.isEmpty) return null;
  if (RegExp(r'^[A-Za-z0-9-]+/[A-Za-z0-9._-]+/?$').hasMatch(s)) {
    s = 'https://github.com/${s.replaceAll(RegExp(r'/$'), '')}';
  }
  if (!RegExp(r'^[a-z][a-z0-9+.-]*://', caseSensitive: false).hasMatch(s)) s = 'https://$s';
  final u = Uri.tryParse(s);
  if (u == null || (u.scheme != 'http' && u.scheme != 'https')) return null;
  if (!u.host.contains('.') && u.host != 'localhost') return null;
  var out = u.toString();
  if (u.path.isEmpty && !out.endsWith('/') && u.query.isEmpty && u.fragment.isEmpty) out = '$out/';
  return out;
}

/// Primeiro link que aparece num texto (por exemplo, o que vem pelo Compartilhar).
String? firstUrl(String text) {
  final m = RegExp(r'https?://[^\s<>"]+', caseSensitive: false).firstMatch(text);
  if (m != null) return normUrl(m.group(0)!.replaceAll(RegExp(r'[.,;:!?)\]]+$'), ''));
  final t = text.trim();
  if (!t.contains(' ') && t.contains('.')) return normUrl(t);
  return null;
}

String parseRepo(String? href) {
  final u = Uri.tryParse(href ?? '');
  if (u == null) return '';
  if (u.host.replaceFirst(RegExp(r'^www\.'), '').toLowerCase() != 'github.com') return '';
  final p = u.pathSegments.where((s) => s.isNotEmpty).toList();
  if (p.length < 2 || ghReserved.contains(p[0].toLowerCase())) return '';
  return '${p[0]}/${p[1].replaceAll(RegExp(r'\.git$'), '')}';
}

String hostOf(String? href) {
  final u = Uri.tryParse(href ?? '');
  if (u == null || u.host.isEmpty) return href ?? '';
  return u.host.replaceFirst(RegExp(r'^www\.'), '');
}

String urlKey(String href) {
  final u = Uri.tryParse(href);
  if (u == null) return href.toLowerCase();
  final path = u.path.replaceAll(RegExp(r'/+$'), '');
  return '${u.host.replaceFirst(RegExp(r'^www\.'), '')}$path${u.hasQuery ? '?${u.query}' : ''}'.toLowerCase();
}

String _cap(String w) => w.split('-').map((x) => x.isEmpty ? x : x[0].toUpperCase() + x.substring(1)).join(' ');

String guessTitle(String href) {
  final rp = parseRepo(href);
  if (rp.isNotEmpty) return rp.split('/')[1];
  final parts = hostOf(href).split('.');
  if (parts.length < 2) return parts.first;
  final main = (parts.length >= 3 && parts[parts.length - 2].length <= 3 && parts.last.length == 2)
      ? parts.sublist(0, parts.length - 2)
      : parts.sublist(0, parts.length - 1);
  final name = main.last;
  return [name, ...main.sublist(0, main.length - 1).reversed].map(_cap).join(' ');
}

List<String> parseTags(String s) {
  final out = <String>[];
  for (var t in s.split(',')) {
    t = t.trim().replaceFirst(RegExp(r'^#+'), '').toLowerCase().replaceAll(RegExp(r'\s+'), ' ');
    if (t.isNotEmpty && !out.contains(t)) out.add(t);
  }
  return out;
}

String fold(String s) {
  const from = 'áàâãäéèêëíìîïóòôõöúùûüçñ';
  const to = 'aaaaaeeeeiiiiooooouuuucn';
  final lower = s.toLowerCase();
  final b = StringBuffer();
  for (final ch in lower.split('')) {
    final i = from.indexOf(ch);
    b.write(i >= 0 ? to[i] : ch);
  }
  return b.toString();
}

String agoText(String? iso) {
  final d = DateTime.tryParse(iso ?? '');
  if (d == null) return '';
  final diff = DateTime.now().difference(d.toLocal());
  if (diff.inSeconds < 60) return 'agora';
  if (diff.inMinutes < 60) return 'há ${diff.inMinutes} min';
  if (diff.inHours < 24) return 'há ${diff.inHours} h';
  if (diff.inDays < 2) return 'ontem';
  const m = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
  final l = d.toLocal();
  return '${l.day} ${m[l.month - 1]}';
}

String shortTitle(String t, String site) {
  t = t.trim();
  final parts = t.split(RegExp(r'\s+[|–—·•]\s+|\s+-\s+')).map((x) => x.trim()).where((x) => x.isNotEmpty).toList();
  if (site.isNotEmpty && parts.any((p) => p.toLowerCase() == site.toLowerCase())) return site;
  var first = parts.isNotEmpty ? parts.first : t;
  if (first.length > 60 && first.contains(': ')) first = first.split(': ').first;
  return first.length > 80 ? first.substring(0, 80) : first;
}
