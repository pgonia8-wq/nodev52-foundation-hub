import 'dart:convert';
import 'dart:io';
import 'package:cryptography/cryptography.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:path_provider/path_provider.dart';
/// Expediente Local First: AES-GCM con clave aleatoria en Keychain/Keystore; nunca se sube a Cloud.
class LocalRecordStore {
  final _secure = const FlutterSecureStorage(); final _aes = AesGcm.with256bits();
  Future<File> _file(String scope) async => File('${(await getApplicationSupportDirectory()).path}/record_${base64Url.encode(utf8.encode(scope))}.bin');
  Future<SecretKey> _key(String scope) async { final name = 'nodev52.$scope'; final saved = await _secure.read(key: name);
    if (saved != null) return SecretKey(base64.decode(saved)); final key = await _aes.newSecretKey(); await _secure.write(key: name, value: base64.encode(await key.extractBytes())); return key; }
  Future<List<Map<String, dynamic>>> read(String scope) async { final f = await _file(scope); if (!await f.exists()) return [];
    final box = SecretBox.fromConcatenation(await f.readAsBytes(), nonceLength: 12, macLength: 16);
    return (jsonDecode(utf8.decode(await _aes.decrypt(box, secretKey: await _key(scope)))) as List).cast<Map<String, dynamic>>(); }
  Future<void> write(String scope, List<Map<String, dynamic>> tasks) async { final box = await _aes.encrypt(utf8.encode(jsonEncode(tasks)), secretKey: await _key(scope)); final f = await _file(scope); final tmp = File('${f.path}.tmp'); await tmp.writeAsBytes(box.concatenation(), flush: true); await tmp.rename(f.path); }
}
