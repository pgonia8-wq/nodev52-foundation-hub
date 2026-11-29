import 'dart:convert';
import 'dart:io';
import 'package:cryptography/cryptography.dart';
import 'package:path_provider/path_provider.dart';
import 'vault.dart';

typedef Rows = Map<String, dynamic>;
const _format = 'nodev52-assessments-1';
final _cipher = AesGcm.with256bits();
String _prefix(String scope) {
  if (!RegExp(r'^[\w-]+:[\w-]+$').hasMatch(scope))
    throw FormatException('Expediente no válido');
  return 'assessment:v2:$scope:';
}

void _validate(Rows rows, String scope) {
  final prefix = _prefix(scope);
  for (final item in rows.entries) {
    final e = item.value;
    if (!item.key.startsWith(prefix) ||
        !RegExp(r'^[\w-]+$').hasMatch(item.key.substring(prefix.length)) ||
        e is! Map ||
        e['version'] != 1 ||
        base64.decode(e['salt']).length != 16 ||
        base64.decode(e['iv']).length != 12 ||
        base64.decode(e['ciphertext']).length < 16)
      throw FormatException('Registro no válido');
  }
}

/// Los sobres anteriores siguen siendo legibles. Cada commit usa un rename local por alumno.
class AssessmentStore {
  final Directory dir;
  AssessmentStore(this.dir);
  static Future<AssessmentStore> open() async =>
      AssessmentStore(await getApplicationSupportDirectory());
  static Future<void> _tail = Future.value();
  Future<T> _serial<T>(Future<T> Function() action) {
    final result = _tail.then((_) => action());
    _tail = result.then<void>((_) {}, onError: (Object _, StackTrace __) {});
    return result;
  }

  File _file(String scope) =>
      File('${dir.path}/assess_${base64Url.encode(utf8.encode(scope))}.json');
  Future<Rows> _rows(String scope) async {
    final p = _prefix(scope);
    final rows = <String, dynamic>{};
    await for (final f in dir.list(followLinks: false)) {
      final n = f.uri.pathSegments.last;
      if (f is! File || !n.startsWith('env_') || !n.endsWith('.json')) continue;
      String k;
      try {
        k = utf8.decode(base64Url.decode(n.substring(4, n.length - 5)));
      } on FormatException {
        continue;
      }
      if (k.startsWith(p)) rows[k] = jsonDecode(await f.readAsString());
    }
    final file = _file(scope);
    if (await file.exists())
      rows.addAll(jsonDecode(await file.readAsString()) as Rows);
    _validate(rows, scope);
    return rows;
  }

  Future<Rows> snapshot(String scope) => _serial(() => _rows(scope));
  Future<void> _commit(String scope, Rows rows) async {
    final f = _file(scope), tmp = File('${_file(scope).path}.tmp');
    await tmp.writeAsString(jsonEncode(rows), flush: true);
    await tmp.rename(f.path);
  }

  Future<void> put(String scope, String key, Rows env) => _serial(() async {
        final rows = await _rows(scope);
        _validate({key: env}, scope);
        rows[key] = env;
        await _commit(scope, rows);
      });
  Future<void> merge(String scope, Rows incoming) => _serial(() async {
        _validate(incoming, scope);
        final rows = await _rows(scope);
        for (final e in incoming.entries) {
          final old = rows[e.key];
          if (old != null &&
              ['version', 'iv', 'salt', 'ciphertext']
                  .any((k) => old[k] != e.value[k]))
            throw StateError('Conflicto: no se importó ninguna evaluación.');
          rows[e.key] = e.value;
        }
        await _commit(scope, rows);
      });
  Future<String> export(String scope, String pass) async {
    final rows = await snapshot(scope);
    if (rows.isEmpty) throw StateError('No hay evaluaciones para copiar');
    final salt = randomBytes(16), iv = randomBytes(12);
    final box = await _cipher.encrypt(utf8.encode(jsonEncode(rows)),
        secretKey: await deriveVaultKey(pass, salt),
        nonce: iv,
        aad: utf8.encode('$_format:$scope'));
    return jsonEncode({
      'format': _format,
      'salt': base64.encode(salt),
      'iv': base64.encode(iv),
      'ciphertext': base64.encode([...box.cipherText, ...box.mac.bytes])
    });
  }

  Future<void> restore(String scope, String pass, String text) async {
    final f = jsonDecode(text);
    if (f is! Map || f['format'] != _format)
      throw FormatException('Formato incorrecto');
    final raw = base64.decode(f['ciphertext']),
        iv = base64.decode(f['iv']),
        salt = base64.decode(f['salt']);
    if (raw.length < 16 || iv.length != 12 || salt.length != 16)
      throw FormatException('Archivo dañado');
    final box = SecretBox(raw.sublist(0, raw.length - 16),
        nonce: iv, mac: Mac(raw.sublist(raw.length - 16)));
    final plain = await _cipher.decrypt(box,
        secretKey: await deriveVaultKey(pass, salt),
        aad: utf8.encode('$_format:$scope'));
    final rows = jsonDecode(utf8.decode(plain)) as Rows;
    if (rows.isEmpty) throw FormatException('Copia vacía');
    await merge(scope, rows);
  }
}
