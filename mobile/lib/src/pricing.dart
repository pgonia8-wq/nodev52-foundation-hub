const currencies = {'AR': 'ARS', 'CL': 'CLP', 'BR': 'BRL', 'CO': 'COP', 'MX': 'MXN', 'SV': 'USD'};
const programLabels = {
  'basic': 'Básico / Refuerzo · 2 h semanales', 'intermediate_1': 'Intermedio · 3 × 1 h',
  'intermediate_2': 'Intermedio · 3 × 2 h', 'intensive_1': 'Intensivo · 1 h diaria',
  'intensive_2': 'Intensivo · 2 h diarias', 'intensive_3': 'Intensivo · 3 h diarias',
};
class Tariff { final String country, currency, program; final int amountMinor; final bool available;
  const Tariff(this.country, this.currency, this.program, this.amountMinor, this.available);
  factory Tariff.fromJson(Map<String, dynamic> j) => Tariff(j['country'], j['currency'], j['program_code'], (j['amount_minor'] as num).toInt(), j['available'] == true); }
int monthlyTotal(String country, List<Tariff> lines) {
  final currency = currencies[country]; if (currency == null) throw ArgumentError('País no admitido');
  var total = 0;
  for (final t in lines) { if (!t.available || t.country != country || t.currency != currency) throw StateError('Tarifa no disponible'); total += t.amountMinor; }
  return total;
}
String experienceFor(String level, String grade) {
  if (level == 'universidad') return 'university'; if (level == 'secundaria') return 'secondary';
  final n = int.tryParse(RegExp(r'\d{1,2}').firstMatch(grade)?.group(0) ?? ''); return n != null && n <= 3 ? 'primary_early' : 'primary_advanced';
}
