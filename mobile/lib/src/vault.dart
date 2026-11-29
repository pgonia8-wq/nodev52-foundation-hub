import 'dart:convert';
import 'dart:io';
import 'dart:math';
import 'package:cryptography/cryptography.dart';
import 'package:path_provider/path_provider.dart';

/// Expediente Local First compatible con la web: PBKDF2-SHA256 (310000) + AES-GCM-256, sobre {version,salt,iv,ciphertext}.
/// Nunca se sube a la nube; la clave solo la conoce el alumno/tutor.
final _aes = AesGcm.with256bits();
Future<SecretKey> deriveVaultKey(String password, List<int> salt) async {
  if (password.length < 12) throw Exception('Usa una clave de al menos 12 caracteres.');
  return Pbkdf2(macAlgorithm: Hmac.sha256(), iterations: 310000, bits: 256).deriveKeyFromPassword(password: password, nonce: salt);
}
List<int> randomBytes(int n) { final r = Random.secure(); return List.generate(n, (_) => r.nextInt(256)); }

Future<Map<String, dynamic>> encryptJson(Object value, SecretKey key, String salt) async {
  final iv = randomBytes(12);
  final box = await _aes.encrypt(utf8.encode(jsonEncode(value)), secretKey: key, nonce: iv);
  return {'version': 1, 'salt': salt, 'iv': base64.encode(iv), 'ciphertext': base64.encode([...box.cipherText, ...box.mac.bytes])};
}
Future<dynamic> decryptJson(Map<String, dynamic> env, SecretKey key) async {
  final all = base64.decode(env['ciphertext'] as String);
  final box = SecretBox(all.sublist(0, all.length - 16), nonce: base64.decode(env['iv'] as String), mac: Mac(all.sublist(all.length - 16)));
  return jsonDecode(utf8.decode(await _aes.decrypt(box, secretKey: key)));
}

class LocalTask { String id, subjectKey, title, note, due, createdAt; bool done;
  LocalTask(this.id, this.subjectKey, this.title, this.note, this.due, this.done, this.createdAt);
  factory LocalTask.fromJson(Map j) => LocalTask(j['id'], j['subjectKey'], j['title'], j['note'], j['due'], j['done'] == true, j['createdAt']);
  Map<String, dynamic> toJson() => {'id': id, 'subjectKey': subjectKey, 'title': title, 'note': note, 'due': due, 'done': done, 'createdAt': createdAt}; }
class LocalEvent { String id, kind, subjectKey, title, at;
  LocalEvent(this.id, this.kind, this.subjectKey, this.title, this.at);
  factory LocalEvent.fromJson(Map j) => LocalEvent(j['id'], j['kind'], j['subjectKey'], j['title'], j['at']);
  Map<String, dynamic> toJson() => {'id': id, 'kind': kind, 'subjectKey': subjectKey, 'title': title, 'at': at}; }
class LocalRecord { List<LocalTask> tasks; List<LocalEvent> events;
  LocalRecord(this.tasks, this.events);
  factory LocalRecord.empty() => LocalRecord([], []);
  factory LocalRecord.fromJson(dynamic j) {
    if (j is! Map || j['version'] != 1 || j['tasks'] is! List || j['events'] is! List) throw Exception('Copia no válida');
    const kinds = ['task_created', 'task_completed', 'task_reopened'];
    final events = (j['events'] as List).map((e) => LocalEvent.fromJson(e as Map)).toList();
    if (events.any((e) => !kinds.contains(e.kind))) throw Exception('Historial no válido');
    return LocalRecord((j['tasks'] as List).map((t) => LocalTask.fromJson(t as Map)).toList(), events);
  }
  Map<String, dynamic> toJson() => {'version': 1, 'tasks': tasks.map((t) => t.toJson()).toList(), 'events': events.map((e) => e.toJson()).toList()};
  void toggle(String id, String at) { final t = tasks.firstWhere((t) => t.id == id); events.add(LocalEvent('$id:$at', t.done ? 'task_reopened' : 'task_completed', t.subjectKey, t.title, at)); t.done = !t.done; }
}

class Envelopes {
  static Future<File> _file(String scope) async { final d = await getApplicationSupportDirectory(); return File('${d.path}/env_${base64Url.encode(utf8.encode(scope))}.json'); }
  static Future<Map<String, dynamic>?> read(String scope) async { final f = await _file(scope); return await f.exists() ? jsonDecode(await f.readAsString()) as Map<String, dynamic> : null; }
  /// Escritura atómica: archivo temporal + rename, para no corromper ante cortes.
  static Future<void> write(String scope, Map<String, dynamic> env) async { final f = await _file(scope); final tmp = File('${f.path}.tmp'); await tmp.writeAsString(jsonEncode(env), flush: true); await tmp.rename(f.path); }
}

class OpenVault { final SecretKey key; final String salt; LocalRecord record; OpenVault(this.key, this.salt, this.record); }
Future<OpenVault> unlockVault(String scope, String password) async {
  final env = await Envelopes.read(scope);
  final salt = env?['salt'] as String? ?? base64.encode(randomBytes(16));
  final key = await deriveVaultKey(password, base64.decode(salt));
  return OpenVault(key, salt, env == null ? LocalRecord.empty() : LocalRecord.fromJson(await decryptJson(env, key)));
}
Future<Map<String, dynamic>> saveVault(String scope, OpenVault v) async { final env = await encryptJson(v.record.toJson(), v.key, v.salt); await Envelopes.write(scope, env); return env; }

// Código de recuperación (sin puerta trasera).
const _alpha = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
String newRecoveryCode() { final s = randomBytes(20).map((b) => _alpha[b % _alpha.length]).join(); return [for (var i = 0; i < 20; i += 4) s.substring(i, i + 4)].join('-'); }
Future<Map<String, dynamic>> sealWithCode(LocalRecord r, String code) async { final salt = randomBytes(16); return encryptJson(r.toJson(), await deriveVaultKey(code.replaceAll('-', ''), salt), base64.encode(salt)); }
Future<LocalRecord> openWithCode(Map<String, dynamic> env, String code) async => LocalRecord.fromJson(await decryptJson(env, await deriveVaultKey(code.replaceAll('-', '').toUpperCase(), base64.decode(env['salt'] as String))));

Future<String> sha256Hex(String text) async => (await Sha256().hash(utf8.encode(text))).bytes.map((b) => b.toRadixString(16).padLeft(2, '0')).join();
/// JSON igual a JSON.stringify de la web (orden de claves conservado) para que la huella coincida.
Future<Map<String, dynamic>> buildBackup(String scope, Map<String, dynamic> env, {Map<String, dynamic>? recovery}) async => {
  'format': 'nodev52-backup', 'version': 1, 'scope': scope, 'createdAt': DateTime.now().toUtc().toIso8601String(), 'hash': await sha256Hex(jsonEncode(env)), 'envelope': env, if (recovery != null) 'recovery': recovery };
Future<Map<String, dynamic>> parseBackup(String text, {String? expectedScope}) async {
  final b = jsonDecode(text);
  if (b is! Map || b['format'] != 'nodev52-backup' || b['version'] != 1 || b['envelope'] == null) throw Exception('Archivo no válido');
  if (await sha256Hex(jsonEncode(b['envelope'])) != b['hash']) throw Exception('La copia fue modificada o está dañada');
  if (expectedScope != null && b['scope'] != expectedScope) throw Exception('La copia no corresponde a esta cuenta y estudiante');
  return b.cast<String, dynamic>();
}
