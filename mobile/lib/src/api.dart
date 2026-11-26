import 'dart:async';
import 'dart:convert';
import 'dart:typed_data';
import 'package:http/http.dart' as http;
import 'package:http_parser/http_parser.dart';
import 'package:supabase_flutter/supabase_flutter.dart';
import 'config.dart';

final db = Supabase.instance.client;
Map<String, String> _auth() {
  final t = db.auth.currentSession?.accessToken;
  if (t == null) throw Exception('Inicia sesión.');
  return {'Authorization': 'Bearer $t', 'Content-Type': 'application/json'};
}
String friendly(Object e) {
  final s = e is PostgrestException ? e.message : e is AuthException ? e.message : e.toString().replaceFirst('Exception: ', '');
  const map = {
    'sin_evaluacion_pendiente': 'No hay evaluaciones pendientes.', 'acceso_denegado': 'No tienes acceso a este estudiante.',
    'no_inscrito': 'La materia no está seleccionada.', 'evaluacion_cerrada': 'La evaluación ya fue entregada.',
    'materia_no_publicada': 'La materia no está publicada.', 'requiere_suscripcion': 'Esta materia requiere una suscripción activa.',
  };
  for (final k in map.keys) { if (s.contains(k)) return map[k]!; }
  return s.length > 200 ? 'No se pudo completar. Inténtalo de nuevo.' : s;
}

/// Llamada a la API móvil del servidor (evaluaciones, cierre del día, revisión de alertas).
Future<dynamic> mobileCall(String action, [Map<String, dynamic> body = const {}]) async {
  final r = await http.post(Uri.parse('$appUrl/api/public/mobile'), headers: _auth(), body: jsonEncode({'action': action, ...body}));
  final data = r.body.isEmpty ? null : jsonDecode(r.body);
  if (r.statusCode >= 400) throw Exception(data is Map ? data['message'] ?? 'Error' : 'Error ${r.statusCode}');
  return data;
}

/// Aula IA en streaming NDJSON; [onEvent] recibe status/partial/result/error.
Future<void> streamClassroom(Map<String, dynamic> body, void Function(Map<String, dynamic>) onEvent, {Completer<void>? cancel}) async {
  final client = http.Client();
  cancel?.future.then((_) => client.close());
  try {
    final req = http.Request('POST', Uri.parse('$appUrl/api/public/teacher'))..headers.addAll(_auth())..body = jsonEncode(body);
    final res = await client.send(req);
    if (res.statusCode >= 400) { final t = await res.stream.bytesToString(); throw Exception((jsonDecode(t) as Map)['message'] ?? 'Error'); }
    await for (final line in res.stream.transform(utf8.decoder).transform(const LineSplitter())) {
      if (line.trim().isEmpty) continue;
      onEvent(jsonDecode(line) as Map<String, dynamic>);
    }
  } finally { client.close(); }
}

Future<Uint8List> speakText(String studentId, String text) async {
  final r = await http.post(Uri.parse('$appUrl/api/public/voice-speak'), headers: _auth(), body: jsonEncode({'studentId': studentId, 'text': text}));
  if (r.statusCode >= 400) throw Exception((jsonDecode(r.body) as Map)['message'] ?? 'Error de voz');
  return r.bodyBytes;
}

Future<String> transcribeAudio(String studentId, Uint8List wav) async {
  final req = http.MultipartRequest('POST', Uri.parse('$appUrl/api/public/voice-transcribe'))
    ..headers['Authorization'] = _auth()['Authorization']!
    ..fields['studentId'] = studentId
    ..files.add(http.MultipartFile.fromBytes('file', wav, filename: 'voz.wav', contentType: MediaType('audio', 'wav')));
  final r = await http.Response.fromStream(await req.send());
  final data = jsonDecode(r.body) as Map;
  if (r.statusCode >= 400) throw Exception(data['message'] ?? 'Error de voz');
  return data['text'] as String? ?? '';
}

/// Lectura paginada (evita truncamiento silencioso del catálogo abierto).
Future<List<Map<String, dynamic>>> readAll(PostgrestTransformBuilder<List<Map<String, dynamic>>> Function(int from, int to) page) async {
  final out = <Map<String, dynamic>>[];
  for (var from = 0;; from += 500) { final rows = await page(from, from + 499); out.addAll(rows); if (rows.length < 500) break; }
  return out;
}
