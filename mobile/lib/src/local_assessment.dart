import 'dart:convert';

import 'package:flutter/material.dart';

import 'api.dart';
import 'assessment_backup.dart';
import 'vault.dart';

Future<String> assessmentPassword(BuildContext context) async {
  var value = '';
  final p = await showDialog<String>(
    context: context,
    builder: (c) => AlertDialog(
      title: const Text('Clave local del expediente'),
      content: TextField(
        obscureText: true,
        autofocus: true,
        onChanged: (x) => value = x,
        decoration: const InputDecoration(hintText: 'Mínimo 12 caracteres'),
      ),
      actions: [
        TextButton(
          onPressed: () => Navigator.pop(c, value),
          child: const Text('Abrir'),
        ),
      ],
    ),
  );
  if (p == null || p.length < 12) throw Exception('Clave local necesaria');
  return p;
}

Future<({Map state, Future<void> Function(Map) save})> _open(
  String id,
  String student,
  String p,
) async {
  final user = db.auth.currentUser;
  if (user == null) throw Exception('Inicia sesión');
  if (![student, id].every((x) => RegExp(r'^[A-Za-z0-9_-]+$').hasMatch(x)))
    throw Exception('identificador_invalido');
  final name = 'assessment:v2:${user.id}:$student:$id';
  final store = await AssessmentStore.open();
  final owner = '${user.id}:$student';
  final env = (await store.snapshot(owner))[name] as Map<String, dynamic>?;
  if (env == null &&
      (await Envelopes.read('assessment:v1:${user.id}:$id')) != null)
    throw Exception('evaluacion_anterior_requiere_vinculacion');
  final salt = env?['salt'] as String? ?? base64.encode(randomBytes(16));
  final key = await deriveVaultKey(p, base64.decode(salt));
  final state =
      env == null ? <String, dynamic>{} : await decryptJson(env, key) as Map;
  if (env != null && state['binding'] != name)
    throw Exception('expediente_incorrecto');
  return (
    state: state,
    save: (Map v) async => store.put(
        owner, name, await encryptJson({...v, 'binding': name}, key, salt)),
  );
}

Future<Map> assessmentResult(String id, String student, String p) async {
  final packet = (await _open(id, student, p)).state['packet'];
  if (packet == null)
    throw Exception('Restaura la copia local para leer este informe.');
  return jsonDecode(packet['body'])['result'] as Map;
}

Future<Map> deliverAssessment(
  Map a,
  List<String> answers,
  List<bool> adult,
  String p,
) async {
  final v = await _open(a['id'], a['studentId'], p);
  var packet = v.state['packet'];
  if (packet == null) {
    final draft = (v.state['draft'] as Map?)?.cast<String, dynamic>() ??
        {'assessmentId': a['id'], 'answers': answers, 'adultAided': adult};
    await v.save({'draft': draft});
    final h = await db
        .from('assessments')
        .select('id')
        .eq('student_id', a['studentId'])
        .eq('subject_stable_key', a['subjectKey'])
        .not('lf_seq', 'is', null)
        .order('lf_seq', ascending: false)
        .limit(1)
        .maybeSingle();
    final prev = h == null
        ? null
        : (await _open(h['id'], a['studentId'], p)).state['packet']?['body'];
    if (h != null && prev == null) throw Exception('Restaura el expediente');
    packet = await mobileCall('submit', {
      ...draft,
      'protocol': 1,
      'previous': prev,
    });
    await v.save({'packet': packet});
  }
  await mobileCall('ack', {'ticket': packet['ticket']});
  return jsonDecode(packet['body'])['result'] as Map;
}
