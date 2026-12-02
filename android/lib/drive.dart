// Acesso ao Google Drive: entrar com a conta Google e ler/gravar na pasta "Links Uteis Sync",
// a mesma que o app do Windows usa pelo Google Drive para computador.
import 'dart:async';
import 'dart:convert';
import 'package:extension_google_sign_in_as_googleapis_auth/extension_google_sign_in_as_googleapis_auth.dart';
import 'package:google_sign_in/google_sign_in.dart';
import 'package:googleapis/drive/v3.dart' as gd;

const syncFolderName = 'Links Uteis Sync';

class RemoteFile {
  final String id, name, modified;
  RemoteFile(this.id, this.name, this.modified);
}

class DriveService {
  final GoogleSignIn _gsi = GoogleSignIn(scopes: [gd.DriveApi.driveScope]);
  gd.DriveApi? _api;

  String? get email => _gsi.currentUser?.email;

  Future<bool> signInSilently() async {
    try {
      final acc = await _gsi.signInSilently();
      return acc != null;
    } catch (_) {
      return false;
    }
  }

  /// Abre a tela de login do Google. Devolve null se deu certo, ou uma mensagem de erro.
  Future<String?> signIn() async {
    try {
      final acc = await _gsi.signIn();
      if (acc == null) return 'Login cancelado.';
      final ok = await _gsi.requestScopes([gd.DriveApi.driveScope]);
      if (!ok) return 'Sem permissão para acessar o Google Drive.';
      _api = null;
      return null;
    } catch (e) {
      final s = e.toString();
      if (s.contains('ApiException: 10') || s.contains('DEVELOPER_ERROR')) {
        return 'Erro 10 do Google: o SHA-1 ou o nome do pacote não batem com o que está no Google Cloud. Veja o passo 3 do LEIA-ME.';
      }
      if (s.contains('ApiException: 12500') || s.contains('ApiException: 7')) {
        return 'Não consegui falar com o Google agora. Confira a internet e tente de novo.';
      }
      return 'Não deu para entrar: $s';
    }
  }

  Future<void> signOut() async {
    _api = null;
    try {
      await _gsi.disconnect();
    } catch (_) {
      await _gsi.signOut();
    }
  }

  Future<gd.DriveApi?> api() async {
    if (_api != null) return _api;
    if (_gsi.currentUser == null) {
      final ok = await signInSilently();
      if (!ok) return null;
    }
    final client = await _gsi.authenticatedClient();
    if (client == null) return null;
    _api = gd.DriveApi(client);
    return _api;
  }

  void resetClient() {
    _api = null;
  }

  Future<String> findOrCreateFolder(gd.DriveApi api) async {
    final r = await api.files.list(
      q: "name = '$syncFolderName' and mimeType = 'application/vnd.google-apps.folder' and trashed = false",
      spaces: 'drive',
      orderBy: 'createdTime',
      $fields: 'files(id,name,createdTime)',
    );
    final files = r.files ?? [];
    if (files.isNotEmpty && files.first.id != null) return files.first.id!;
    final f = await api.files.create(
      gd.File()
        ..name = syncFolderName
        ..mimeType = 'application/vnd.google-apps.folder'
        ..parents = ['root'],
      $fields: 'id',
    );
    return f.id!;
  }

  Future<List<RemoteFile>> listFiles(gd.DriveApi api, String folderId) async {
    final out = <RemoteFile>[];
    String? token;
    do {
      final r = await api.files.list(
        q: "'$folderId' in parents and trashed = false",
        spaces: 'drive',
        pageSize: 200,
        pageToken: token,
        $fields: 'nextPageToken,files(id,name,modifiedTime)',
      );
      for (final f in r.files ?? <gd.File>[]) {
        if (f.id == null || f.name == null) continue;
        out.add(RemoteFile(f.id!, f.name!, f.modifiedTime?.toUtc().toIso8601String() ?? ''));
      }
      token = r.nextPageToken;
    } while (token != null);
    return out;
  }

  Future<String> download(gd.DriveApi api, String fileId) async {
    final media = await api.files.get(fileId, downloadOptions: gd.DownloadOptions.fullMedia) as gd.Media;
    final bytes = <int>[];
    await for (final chunk in media.stream) {
      bytes.addAll(chunk);
    }
    return utf8.decode(bytes, allowMalformed: true);
  }

  /// Grava o arquivo deste celular. Devolve o id do arquivo.
  Future<String> writeOwn(gd.DriveApi api, String folderId, String? fileId, String name, String content) async {
    final bytes = utf8.encode(content);
    final media = gd.Media(Stream<List<int>>.value(bytes), bytes.length, contentType: 'application/json');
    if (fileId != null) {
      try {
        final f = await api.files.update(gd.File(), fileId, uploadMedia: media, $fields: 'id');
        return f.id ?? fileId;
      } catch (e) {
        // Se o arquivo sumiu (apagado no Drive), cria de novo abaixo.
        if (!e.toString().contains('404')) rethrow;
      }
    }
    final media2 = gd.Media(Stream<List<int>>.value(bytes), bytes.length, contentType: 'application/json');
    final f = await api.files.create(
      gd.File()
        ..name = name
        ..parents = [folderId]
        ..mimeType = 'application/json',
      uploadMedia: media2,
      $fields: 'id',
    );
    return f.id!;
  }
}
