import 'dart:convert';
import 'package:flutter/services.dart';
/// Denominaciones portables pt-BR + alias por país (nunca equivalencias nacionales).
Map<String, String>? _pt;
Future<void> loadLabels() async { if (_pt != null) return; final list = jsonDecode(await rootBundle.loadString('assets/catalog-labels-v1.json')) as List; _pt = {for (final x in list) x['key'] as String: x['pt'] as String}; }
String catalogName(String key, String original, String country, List<Map<String, dynamic>> aliases) {
  final locale = country == 'BR' ? 'pt-BR' : 'es';
  for (final a in aliases) { if (a['subject_stable_key'] == key && a['country'] == country && a['locale'] == locale) return a['alias'] as String; }
  if (country == 'BR') return _pt?[key] ?? original;
  if (key.startsWith('PRI-MAT') || key.startsWith('SEC-MAT')) return original.replaceFirst(RegExp(r'^Matemática'), ['MX', 'CO', 'SV'].contains(country) ? 'Matemáticas' : 'Matemática');
  return original;
}
int? gradeNumber(String? text, {bool fromName = false}) {
  if (text == null) return null; final src = fromName ? text.split('—').last : text;
  final m = RegExp(r'(?:Año\s*)?(\d{1,2})', caseSensitive: false).firstMatch(src); return m == null ? null : int.parse(m.group(1)!);
}
String normalize(String s) { const from = 'áàäâãéèëêíìïîóòöôõúùüûñç'; const to = 'aaaaaeeeeiiiiooooouuuunc'; var o = s.toLowerCase(); for (var i = 0; i < from.length; i++) { o = o.replaceAll(from[i], to[i]); } return o; }
bool matches(String name, String q) => normalize(q).trim().split(RegExp(r'\s+')).where((t) => t.isNotEmpty).every((t) => normalize(name).contains(t));
