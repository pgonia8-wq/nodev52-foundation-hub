import 'package:flutter/material.dart';
import 'package:share_plus/share_plus.dart';
import '../src/api.dart';
import '../widgets/common.dart';
import 'assessment_screen.dart';

/// Avisos (informes diarios e inmediatos) e informes de evaluación con evidencia.
class NoticesScreen extends StatelessWidget {
  const NoticesScreen({super.key});
  @override Widget build(BuildContext context) => Scaffold(appBar: AppBar(title: const Text('Avisos')), body: FutureBuilder(
    future: db.from('student_notices').select('*,student_workday_reports(work_date,session_count,subjects,closed_at)').order('created_at', ascending: false).limit(100),
    builder: (c, snap) { if (snap.hasError) return Empty(friendly(snap.error!)); if (!snap.hasData) return const Center(child: CircularProgressIndicator()); final list = snap.data!;
      if (list.isEmpty) return const Empty('Sin avisos.');
      return ListView(padding: const EdgeInsets.all(16), children: [for (final n in list) Card(elevation: 0, color: Colors.white, child: ListTile(
        leading: Icon(n['kind'] == 'emergency' ? Icons.warning_amber : Icons.description, color: n['kind'] == 'emergency' ? Colors.red : brand),
        title: Text(n['kind'] == 'emergency' ? 'Alerta preventiva inmediata' : 'Informe del día'),
        subtitle: Text([(n['created_at'] as String).substring(0, 16).replaceFirst('T', ' '),
          n['kind'] == 'emergency' ? 'Se detectó un posible peligro. No es un hecho confirmado ni un diagnóstico. Comprueba la seguridad del estudiante ahora; si existe peligro inmediato, contacta al servicio local de emergencias.'
            : '${n['student_workday_reports']?['work_date'] ?? ''} · ${n['student_workday_reports']?['session_count'] ?? 0} sesiones con actividad registrada. No constituye una evaluación ni incluye notas.',
          n['email_status'] == 'sent' ? 'Correo enviado' : 'Correo no enviado: configuración o entrega pendiente.'].join('\n'))))]);
    }));
}

class ReportsScreen extends StatelessWidget {
  const ReportsScreen({super.key});
  @override Widget build(BuildContext context) => Scaffold(appBar: AppBar(title: const Text('Informes de evaluación')), body: FutureBuilder(
    future: db.from('assessments').select('id,student_id,subject_stable_key,kind,rubric_version,result,scored_at,student_profiles(display_name)').eq('status', 'scored').order('scored_at').limit(500),
    builder: (c, snap) { if (snap.hasError) return Empty(friendly(snap.error!)); if (!snap.hasData) return const Center(child: CircularProgressIndicator());
      final groups = <String, List<Map<String, dynamic>>>{}; for (final a in snap.data!) { groups.putIfAbsent('${a['student_id']}|${a['subject_stable_key']}', () => []).add(a); }
      if (groups.isEmpty) return const Empty('Todavía no hay evaluaciones puntuadas.');
      String summary(List<Map<String, dynamic>> l) { final last = l.last; final r = last['result'] as Map?; return [
        '${last['student_profiles']?['display_name']} · ${last['subject_stable_key']}', '${kindLabel[last['kind']]} · regla ${last['rubric_version']}',
        r?['grade'] != null ? 'Nota ${r!['grade']} / 10' : 'Evidencia insuficiente: todavía no hay nota concluyente',
        for (final c in (r?['competencies'] as List? ?? [])) '${c['competency']}: ${c['score'] ?? 'sin evidencia suficiente'}${c['consolidated'] == true ? ' · consolidado' : ''}${c['needsRecovery'] == true ? ' · repasar' : ''} (${(c['evidenceIds'] as List).length} evidencias)',
        if ((r?['recovery'] as List? ?? []).isNotEmpty) 'Repaso puntual: ${(r!['recovery'] as List).join(', ')}',
        'Evolución: ${l.map((a) => (a['result'] as Map?)?['grade'] ?? '—').join(' → ')}'].join('\n'); }
      return ListView(padding: const EdgeInsets.all(16), children: [
        for (final l in groups.values) Section(title: '${l.last['student_profiles']?['display_name']} · ${l.last['subject_stable_key']}', trailing: IconButton(tooltip: 'Compartir', icon: const Icon(Icons.share), onPressed: () => Share.share('${summary(l)}\n\nApoyo educativo extracurricular. No es una calificación oficial.')), children: [Text(summary(l).split('\n').skip(1).join('\n'))]),
        const Text('Apoyo educativo extracurricular. No es una calificación oficial ni incluye conversaciones privadas.', style: TextStyle(fontSize: 12)),
      ]);
    }));
}
