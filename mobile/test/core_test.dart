import 'dart:convert';
import 'package:flutter_test/flutter_test.dart';
import 'package:nodev52/src/pricing.dart';
import 'package:nodev52/src/sync.dart';
import 'package:nodev52/src/vault.dart';
import 'package:nodev52/src/catalog.dart' as cat;

void main() {
  test('expediente cifrado: abre con la clave correcta y rechaza otra', () async {
    final salt = randomBytes(16); final key = await deriveVaultKey('clave-segura-123', salt);
    final r = LocalRecord.empty()..tasks.add(LocalTask('1', 'PRI-MAT-1', 'Sumas', '', '2026-12-01', false, 'x'));
    final env = await encryptJson(r.toJson(), key, base64.encode(salt));
    expect(LocalRecord.fromJson(await decryptJson(env, key)).tasks.single.title, 'Sumas');
    final bad = await deriveVaultKey('otra-clave-9999', salt);
    expect(() => decryptJson(env, bad), throwsA(anything));
  });
  test('clave menor a 12 caracteres se rechaza', () => expect(() => deriveVaultKey('corta', randomBytes(16)), throwsA(anything)));
  test('código de recuperación recupera el expediente', () async {
    final code = newRecoveryCode(); final env = await sealWithCode(LocalRecord.empty(), code);
    expect((await openWithCode(env, code.toLowerCase())).tasks, isEmpty);
  });
  test('copia modificada se rechaza', () async {
    final b = await buildBackup('s', {'version': 1, 'salt': 'a', 'iv': 'b', 'ciphertext': 'c'});
    expect((await parseBackup(jsonEncode(b)))['scope'], 's');
    await expectLater(parseBackup(jsonEncode(b), expectedScope: 'otro'), throwsA(anything));
    expect((await parseBackup(jsonEncode(b), expectedScope: 's'))['scope'], 's');
    b['envelope'] = {'version': 1, 'salt': 'a', 'iv': 'b', 'ciphertext': 'X'};
    expect(() => parseBackup(jsonEncode(b)), throwsA(anything));
  });
  test('sync: confirmado solo con ACK del mismo hash; error reintenta', () async {
    var q = await enqueue([], 'a', 'cifrado', 0);
    q = await flush(q, (i) async => 'otro', 0); expect(visibleStatus(q), 'error');
    q = await flush(q, (i) async => i.payloadHash, 10 * 60000); expect(visibleStatus(q), 'confirmado');
    expect((await enqueue(q, 'a', 'nuevo', 0)).last.seq, 2);
  });
  test('total mensual suma tarifas del país', () {
    expect(monthlyTotal('MX', const [Tariff('MX', 'MXN', 'basic', 1000, true), Tariff('MX', 'MXN', 'intensive_1', 2500, true)]), 3500);
    expect(() => monthlyTotal('MX', const [Tariff('AR', 'ARS', 'basic', 1, true)]), throwsA(anything));
  });
  test('año canónico desde el nombre', () { expect(cat.gradeNumber('Matemática — 3° Grado', fromName: true), 3); expect(cat.matches('Biología Celular', 'biologia'), true); });
}
