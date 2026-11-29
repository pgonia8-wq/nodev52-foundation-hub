import 'dart:convert';
import 'dart:io';
import 'package:flutter_test/flutter_test.dart';
import 'package:nodev52/src/assessment_backup.dart';
import 'package:nodev52/src/vault.dart';

void main() {
  const scope = 'u:s',
      p = 'assessment:v2:u:s:',
      pass = 'test-only-secret',
      inner = 'test-inner-secret';
  final exchange = Platform.environment['B1_EXCHANGE'];
  test('Importación transaccional en archivos reales y sobres anteriores',
      () async {
    final dir = await Directory.systemTemp.createTemp();
    addTearDown(() => dir.delete(recursive: true));
    final store = AssessmentStore(dir);
    final salt = randomBytes(16);
    final key = await deriveVaultKey(inner, salt);
    final a = await encryptJson({'binding': '${p}a'}, key, base64.encode(salt));
    final b = await encryptJson({'binding': '${p}b'}, key, base64.encode(salt));
    await File('${dir.path}/env_${base64Url.encode(utf8.encode('${p}b'))}.json')
        .writeAsString(jsonEncode(b));
    await expectLater(
        store.merge(scope, {'${p}a': a, '${p}b': a}), throwsStateError);
    expect(await store.snapshot(scope), {'${p}b': b});
    await store.merge(scope, {'${p}b': b});
    expect((await store.snapshot(scope)).length, 1);
  });
  test('Web → Flutter; Flutter genera copia para Chromium', () async {
    final dir = await Directory.systemTemp.createTemp();
    addTearDown(() => dir.delete(recursive: true));
    final store = AssessmentStore(dir);
    final text = await File('$exchange/web.json').readAsString();
    for (final x in [
      [scope, 'wrong-test-secret'],
      ['u:sibling', pass]
    ]) {
      await expectLater(store.restore(x[0], x[1], text), throwsA(anything));
    }
    expect(await store.snapshot(scope), isEmpty);
    await store.restore(scope, pass, text);
    await store.restore(scope, pass, text);
    final rows = await store.snapshot(scope);
    expect(rows.keys, unorderedEquals(['${p}a', '${p}b']));
    final a = rows['${p}a'];
    final key = await deriveVaultKey(inner, base64.decode(a['salt']));
    final obj = await decryptJson(a, key);
    expect(obj['binding'], '${p}a');
    expect(obj['packet']['ticket']['id'], 'a');
    expect(jsonDecode(obj['packet']['body'])['result']['grade'], 8);
    final salt = randomBytes(16);
    await store.put(
        scope,
        '${p}mobile',
        await encryptJson({
          'binding': '${p}mobile',
          'packet': {
            'body': '{"result":{"grade":9}}',
            'ticket': {'id': 'mobile'}
          }
        }, await deriveVaultKey(inner, salt), base64.encode(salt)));
    await File('$exchange/flutter.json')
        .writeAsString(await store.export(scope, pass));
  }, skip: exchange == null);
}
