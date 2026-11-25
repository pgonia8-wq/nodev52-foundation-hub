import 'package:flutter_test/flutter_test.dart';
import 'package:nodev52/src/pricing.dart';
void main() {
  test('México: 3 × 799 = 2397', () => expect(monthlyTotal('MX', List.filled(3, const Tariff('MX', 'MXN', 'intermediate_1', 79900, true))), 239700));
  test('rechaza moneda ajena', () => expect(() => monthlyTotal('MX', [const Tariff('MX', 'USD', 'basic', 1990, true)]), throwsStateError));
}
