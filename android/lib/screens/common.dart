import 'package:flutter/material.dart';
import '../main.dart';
import '../state.dart';
import '../util.dart';

/// Ícone do site (ou foto do dono, no GitHub). Sem internet, mostra a inicial.
class LinkAvatar extends StatelessWidget {
  final Map<String, dynamic> link;
  final double size;
  const LinkAvatar({super.key, required this.link, this.size = 40});

  @override
  Widget build(BuildContext context) {
    final url = link['url'].toString();
    final repo = (link['repo'] ?? '').toString();
    final cat = app.category(link['categoryId'] as String?);
    final color = hexColor(cat?['color'] as String?);
    final name = (link['title'] ?? '').toString().trim();
    final host = hostOf(url);
    final letter = name.isNotEmpty ? name[0].toUpperCase() : (host.isNotEmpty ? host[0].toUpperCase() : '?');
    final fallback = Container(
      width: size,
      height: size,
      alignment: Alignment.center,
      decoration: BoxDecoration(color: color.withValues(alpha: 0.18), borderRadius: BorderRadius.circular(size * 0.28)),
      child: repo.isNotEmpty
          ? Icon(Icons.call_split, size: size * 0.5, color: color)
          : Text(letter, style: TextStyle(fontWeight: FontWeight.w800, fontSize: size * 0.45, color: color)),
    );
    final src = repo.isNotEmpty
        ? 'https://github.com/${repo.split('/').first}.png?size=96'
        : 'https://www.google.com/s2/favicons?domain=${Uri.encodeComponent(hostOf(url))}&sz=64';
    return ClipRRect(
      borderRadius: BorderRadius.circular(size * 0.28),
      child: Container(
        width: size,
        height: size,
        color: repo.isNotEmpty ? null : Colors.white,
        padding: repo.isNotEmpty ? null : EdgeInsets.all(size * 0.18),
        child: Image.network(
          src,
          fit: BoxFit.contain,
          errorBuilder: (_, __, ___) => fallback,
          loadingBuilder: (c, child, p) => p == null ? child : fallback,
        ),
      ),
    );
  }
}

void toast(BuildContext context, String msg, {SnackBarAction? action}) {
  ScaffoldMessenger.of(context)
    ..hideCurrentSnackBar()
    ..showSnackBar(SnackBar(content: Text(msg), action: action, behavior: SnackBarBehavior.floating));
}

class EmptyState extends StatelessWidget {
  final IconData icon;
  final String title, text;
  const EmptyState({super.key, required this.icon, required this.title, required this.text});
  @override
  Widget build(BuildContext context) {
    final cs = Theme.of(context).colorScheme;
    return Center(
      child: Padding(
        padding: const EdgeInsets.all(32),
        child: Column(mainAxisSize: MainAxisSize.min, children: [
          Icon(icon, size: 44, color: cs.outline),
          const SizedBox(height: 12),
          Text(title, style: Theme.of(context).textTheme.titleMedium?.copyWith(fontWeight: FontWeight.w700), textAlign: TextAlign.center),
          const SizedBox(height: 6),
          Text(text, style: TextStyle(color: cs.onSurfaceVariant), textAlign: TextAlign.center),
        ]),
      ),
    );
  }
}
