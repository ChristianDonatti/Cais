// Lê o QR code que o PC mostra em Configurações > Sincronização > Conectar outro aparelho.
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:mobile_scanner/mobile_scanner.dart';
import '../state.dart';
import 'common.dart';

/// Abre a câmera, conecta com o código lido e devolve true se deu certo.
Future<bool> scanPairCode(BuildContext context) async {
  final ok = await Navigator.of(context).push<bool>(MaterialPageRoute(builder: (_) => const ScanScreen()));
  return ok == true;
}

/// Pergunta o código colado (para quando não dá para usar a câmera).
Future<bool> pastePairCode(BuildContext context) async {
  final ctl = TextEditingController();
  final clip = await Clipboard.getData('text/plain');
  if ((clip?.text ?? '').contains('CAIS1:')) ctl.text = clip!.text!.trim();
  if (!context.mounted) return false;
  final code = await showDialog<String>(
    context: context,
    builder: (ctx) => AlertDialog(
      title: const Text('Colar código'),
      content: Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.start, children: [
        const Text('No PC, abra Configurações > Sincronização > Conectar outro aparelho e toque em Copiar código. Mande para o celular e cole aqui.'),
        const SizedBox(height: 12),
        TextField(controller: ctl, maxLines: 3, autofocus: ctl.text.isEmpty, decoration: const InputDecoration(hintText: 'CAIS1:...')),
      ]),
      actions: [
        TextButton(onPressed: () => Navigator.pop(ctx), child: const Text('Cancelar')),
        FilledButton(onPressed: () => Navigator.pop(ctx, ctl.text.trim()), child: const Text('Conectar')),
      ],
    ),
  );
  if (code == null || code.isEmpty) return false;
  final err = await app.connect(code);
  if (context.mounted) toast(context, err ?? 'Sincronização ligada');
  return err == null;
}

class ScanScreen extends StatefulWidget {
  const ScanScreen({super.key});
  @override
  State<ScanScreen> createState() => _ScanScreenState();
}

class _ScanScreenState extends State<ScanScreen> {
  final _ctl = MobileScannerController(formats: [BarcodeFormat.qrCode]);
  bool _busy = false;
  String _msg = 'Aponte para o QR code que aparece no PC.';

  Future<void> _onDetect(BarcodeCapture cap) async {
    if (_busy) return;
    String? code;
    for (final b in cap.barcodes) {
      final v = b.rawValue ?? '';
      if (v.contains('CAIS1:')) {
        code = v;
        break;
      }
    }
    if (code == null) {
      setState(() => _msg = 'Esse QR code não é do Cais.');
      return;
    }
    setState(() {
      _busy = true;
      _msg = 'Conectando…';
    });
    final err = await app.connect(code);
    if (!mounted) return;
    if (err == null) {
      toast(context, 'Sincronização ligada');
      Navigator.pop(context, true);
    } else {
      setState(() {
        _busy = false;
        _msg = err;
      });
    }
  }

  @override
  void dispose() {
    _ctl.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: Colors.black,
      appBar: AppBar(backgroundColor: Colors.black, foregroundColor: Colors.white, title: const Text('Ler QR code do PC')),
      body: Stack(children: [
        MobileScanner(controller: _ctl, onDetect: _onDetect),
        Center(
          child: Container(
            width: 250,
            height: 250,
            decoration: BoxDecoration(border: Border.all(color: Colors.white, width: 3), borderRadius: BorderRadius.circular(24)),
          ),
        ),
        Positioned(
          left: 20,
          right: 20,
          bottom: 40,
          child: Container(
            padding: const EdgeInsets.all(14),
            decoration: BoxDecoration(color: Colors.black.withValues(alpha: 0.7), borderRadius: BorderRadius.circular(14)),
            child: Row(children: [
              if (_busy) const Padding(padding: EdgeInsets.only(right: 12), child: SizedBox(width: 18, height: 18, child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white))),
              Expanded(child: Text(_msg, style: const TextStyle(color: Colors.white))),
            ]),
          ),
        ),
      ]),
    );
  }
}
