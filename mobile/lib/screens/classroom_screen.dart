import 'dart:async';
import 'package:flutter/material.dart';
import 'package:flutter_timezone/flutter_timezone.dart';
import '../src/api.dart';
import '../src/catalog.dart';
import '../src/chat_vault.dart';
import '../src/session.dart';
import '../widgets/common.dart';
import '../widgets/primary_lesson.dart';

/// Aula IA: profesor limitado a la materia; conversación cifrada solo en el dispositivo; streaming, cancelación y voz.
class ClassroomScreen extends StatefulWidget { const ClassroomScreen({super.key}); @override State<ClassroomScreen> createState() => _Class(); }
class _Class extends State<ClassroomScreen> {
  List<Map<String, dynamic>> subjects = []; String? subject, partial, error, mode, loadedFor; OpenChat? chat; bool busy = false, autoVoice = false;
  final pass = TextEditingController(), text = TextEditingController(), scroll = ScrollController(); Completer<void>? cancel;
  @override void initState() { super.initState(); session.addListener(_maybe); load(); }
  @override void dispose() { session.removeListener(_maybe); super.dispose(); }
  void _maybe() { if (session.student?['id'] != loadedFor) { chat = null; subject = null; load(); } }
  Future<void> load() async {
    final s = session.student; loadedFor = s?['id']; if (s == null) return;
    try { await loadLabels();
      final enr = await db.from('subject_enrollments').select('subject_stable_key').eq('student_id', s['id']); final keys = enr.map((e) => e['subject_stable_key'] as String).toList();
      final subs = keys.isEmpty ? <Map<String, dynamic>>[] : await db.from('subjects').select('stable_key,name').eq('status', 'published').inFilter('stable_key', keys);
      final al = await db.from('subject_aliases').select('subject_stable_key,country,locale,alias').eq('country', s['country']);
      setState(() => subjects = subs.map((x) => {...x, 'label': catalogName(x['stable_key'], x['name'], s['country'], al)}).toList());
    } catch (e) { setState(() => error = friendly(e)); }
  }
  String get scope => '${db.auth.currentUser!.id}:${session.student!['id']}:$subject';
  Future<void> persist() async { await saveChat(scope, chat!); if (mounted) setState(() {}); }
  Future<void> send() async {
    final message = text.text.trim(); final c = chat; if (message.isEmpty || busy || c == null) return;
    setState(() { busy = true; error = null; partial = ''; }); cancel = Completer();
    try {
      c.record.pending = message; await persist(); Map<String, dynamic>? result;
      await streamClassroom({'studentId': session.student!['id'], 'subjectKey': subject, 'sessionId': c.record.sessionId, 'history': c.record.turns, 'message': message, 'memory': c.record.memory}, (ev) {
        if (ev['type'] == 'partial') setState(() => partial = ev['reply']); if (ev['type'] == 'result') result = (ev['result'] as Map).cast(); if (ev['type'] == 'error') setState(() => error = ev['message']);
      }, cancel: cancel);
      final r = result; if (r == null) return;
      if (r['ok'] != true) { setState(() => error = r['message']); return; }
      mode = r['accessMode']; c.record..sessionId = r['sessionId']..pending = null..turns = [...c.record.turns, {'role': 'student', 'text': message}, {'role': 'teacher', 'text': r['reply'] as String}];
      await persist(); text.clear();
      if (autoVoice) playSpeech(session.student!['id'], r['reply']).catchError((_) { if (mounted) toast(context, 'No se pudo reproducir la voz del profesor.'); });
      WidgetsBinding.instance.addPostFrameCallback((_) { if (scroll.hasClients) scroll.animateTo(scroll.position.maxScrollExtent, duration: const Duration(milliseconds: 300), curve: Curves.easeOut); });
    } catch (e) { setState(() => error = cancel?.isCompleted == true ? 'Actividad detenida. Tu pregunta se conserva; no se reenviará automáticamente.' : 'Sin conexión o error: tu trabajo se conserva.'); }
    finally { if (mounted) setState(() { busy = false; partial = null; }); cancel = null; }
  }
  @override Widget build(BuildContext context) {
    final s = session.student; if (s == null) return const Empty('Registra un estudiante para usar el aula.');
    if (chat == null) return ListView(padding: const EdgeInsets.all(16), children: [
      const StudentPicker(),
      Section(title: 'Aula con profesor IA', icon: Icons.smart_toy, children: [
        DropdownButtonFormField<String>(isExpanded: true, value: subject, hint: const Text('Elige una materia seleccionada'), items: [for (final x in subjects) DropdownMenuItem(value: x['stable_key'] as String, child: Text(x['label'], overflow: TextOverflow.ellipsis))], onChanged: (v) => setState(() => subject = v)),
        if (subjects.isEmpty) const Text('Selecciona materias en Materias para entrar al aula.'),
        const SizedBox(height: 8), const Text('La conversación se guarda cifrada solo en este dispositivo. NODEV52 no guarda el texto en la nube.'),
        TextField(controller: pass, obscureText: true, decoration: const InputDecoration(labelText: 'Clave del expediente local (12+)')), const SizedBox(height: 12),
        GradientButton(label: 'Abrir aula', onPressed: subject == null ? null : () async { try { final o = await openChat(scope, pass.text); pass.clear(); setState(() { chat = o; text.text = o.record.pending ?? ''; }); } catch (e) { if (context.mounted) toast(context, friendly(e).contains('12') ? friendly(e) : 'Clave incorrecta o copia dañada'); } }),
      ]),
    ]);
    final c = chat!; final m = c.record.memory;
    return Column(children: [
      Material(color: Colors.white, child: ExpansionTile(title: Text(subjects.firstWhere((x) => x['stable_key'] == subject, orElse: () => {'label': subject})['label'] ?? '', overflow: TextOverflow.ellipsis), subtitle: Text(mode == 'acceso_total' ? 'Acceso total de pruebas' : mode == 'prueba_personal' ? 'Modo prueba del equipo' : 'Memoria de esta materia'), children: [
        Padding(padding: const EdgeInsets.symmetric(horizontal: 16), child: Column(children: [
          TextFormField(initialValue: m['objective'], maxLength: 500, decoration: const InputDecoration(labelText: 'Objetivo de esta materia'), onChanged: (v) { m['objective'] = v; persist(); }),
          TextFormField(initialValue: m['lastTopic'], maxLength: 500, decoration: const InputDecoration(labelText: 'Tema actual'), onChanged: (v) { m['lastTopic'] = v; persist(); }),
          Row(children: [Expanded(child: Text('Actividades completadas: ${m['completedActivities']}')), TextButton(onPressed: () { m['completedActivities'] = (m['completedActivities'] as int) + 1; m['updatedAt'] = DateTime.now().toUtc().toIso8601String(); persist(); }, child: const Text('Completar actividad'))]),
          SwitchListTile(contentPadding: EdgeInsets.zero, title: const Text('El profesor habla en voz alta'), value: autoVoice, onChanged: (v) => setState(() => autoVoice = v)),
          Row(children: [
            TextButton.icon(icon: const Icon(Icons.nightlight), label: const Text('Finalizar día'), onPressed: () async { try { await mobileCall('close_workday', {'studentId': s['id'], 'timezone': await FlutterTimezone.getLocalTimezone()}); if (context.mounted) toast(context, 'Día cerrado: el informe se envía a los tutores hoy.'); } catch (e) { if (context.mounted) toast(context, friendly(e)); } }),
            TextButton(onPressed: () => setState(() => chat = null), child: const Text('Cambiar materia')),
          ]),
        ])),
      ])),
      Expanded(child: ListView(controller: scroll, padding: const EdgeInsets.all(12), children: [
        PrimaryLesson(key: ValueKey(subject), subjectKey: subject ?? '', studentId: s['id'], portuguese: s['country'] == 'BR', memory: m, persist: persist, disabled: busy, onTell: (v) => setState(() => text.text = v)),
        if (c.record.turns.isEmpty) const Empty('Escribe o di tu primera pregunta sobre esta materia.'),
        for (final t in c.record.turns) Align(alignment: t['role'] == 'student' ? Alignment.centerRight : Alignment.centerLeft, child: Container(margin: const EdgeInsets.symmetric(vertical: 4), padding: const EdgeInsets.all(12), constraints: const BoxConstraints(maxWidth: 320),
          decoration: BoxDecoration(color: t['role'] == 'student' ? brand : Colors.white, borderRadius: BorderRadius.circular(18)),
          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [Text(t['text'] ?? '', style: TextStyle(color: t['role'] == 'student' ? Colors.white : null)), if (t['role'] == 'teacher') SpeakButton(studentId: s['id'], text: t['text'] ?? '')]))),
        if (partial != null && partial!.isNotEmpty) Align(alignment: Alignment.centerLeft, child: Container(padding: const EdgeInsets.all(12), decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(18)), child: Text(partial!))),
        if (busy && (partial ?? '').isEmpty) const Padding(padding: EdgeInsets.all(8), child: Text('El profesor está preparando la respuesta…')),
        if (error != null) Padding(padding: const EdgeInsets.all(8), child: Text(error!, style: TextStyle(color: Theme.of(context).colorScheme.error))),
      ])),
      SafeArea(top: false, child: Padding(padding: const EdgeInsets.fromLTRB(8, 4, 8, 8), child: Row(children: [
        MicButton(studentId: s['id'], onText: (t) => setState(() => text.text = '${text.text} $t'.trim())),
        Expanded(child: TextField(controller: text, enabled: !busy, minLines: 1, maxLines: 4, decoration: InputDecoration(hintText: 'Tu pregunta', filled: true, fillColor: Colors.white, border: OutlineInputBorder(borderRadius: BorderRadius.circular(24), borderSide: BorderSide.none)))),
        busy ? IconButton(tooltip: 'Detener', icon: const Icon(Icons.stop), onPressed: () => cancel?.complete()) : IconButton(tooltip: 'Enviar', icon: const Icon(Icons.send, color: brand), onPressed: send),
      ]))),
    ]);
  }
}
