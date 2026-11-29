import '../src/report_pdf.dart';
import '../src/local_assessment.dart';

import 'package:flutter/material.dart';
import 'package:share_plus/share_plus.dart';

import '../src/api.dart';
import '../widgets/common.dart';
import 'assessment_screen.dart';

/// Avisos (informes diarios e inmediatos) e informes de evaluación con evidencia.
class NoticesScreen extends StatelessWidget {
  const NoticesScreen({super.key});
  @override
  Widget build(BuildContext context) => Scaffold(
        appBar: AppBar(title: const Text('Avisos')),
        body: FutureBuilder(
          future: db
              .from('student_notices')
              .select(
                '*,student_workday_reports(work_date,session_count,subjects,closed_at)',
              )
              .order('created_at', ascending: false)
              .limit(100),
          builder: (c, snap) {
            if (snap.hasError) return Empty(friendly(snap.error!));
            if (!snap.hasData)
              return const Center(child: CircularProgressIndicator());
            final list = snap.data!;
            if (list.isEmpty) return const Empty('Sin avisos.');
            return ListView(
              padding: const EdgeInsets.all(16),
              children: [
                for (final n in list)
                  Card(
                    elevation: 0,
                    color: Colors.white,
                    child: ListTile(
                      leading: Icon(
                        n['kind'] == 'emergency'
                            ? Icons.warning_amber
                            : Icons.description,
                        color: n['kind'] == 'emergency' ? Colors.red : brand,
                      ),
                      title: Text(
                        n['kind'] == 'emergency'
                            ? 'Alerta preventiva inmediata'
                            : 'Informe del día',
                      ),
                      subtitle: Text(
                        [
                          (n['created_at'] as String)
                              .substring(0, 16)
                              .replaceFirst('T', ' '),
                          n['kind'] == 'emergency'
                              ? 'Se detectó un posible peligro. No es un hecho confirmado ni un diagnóstico. Comprueba la seguridad del estudiante ahora; si existe peligro inmediato, contacta al servicio local de emergencias.'
                              : '${n['student_workday_reports']?['work_date'] ?? ''} · ${n['student_workday_reports']?['session_count'] ?? 0} sesiones con actividad registrada. No constituye una evaluación ni incluye notas.',
                          n['email_status'] == 'sent'
                              ? 'Correo enviado'
                              : 'Correo no enviado: configuración o entrega pendiente.',
                        ].join('\n'),
                      ),
                    ),
                  ),
              ],
            );
          },
        ),
      );
}

class ReportsScreen extends StatefulWidget {
  const ReportsScreen({super.key});
  @override
  State<ReportsScreen> createState() => _Reports();
}

class _Reports extends State<ReportsScreen> {
  String? password;
  @override
  Widget build(BuildContext context) => password == null
      ? Scaffold(
          body: Center(
            child: FilledButton(
              child: const Text('Abrir informes locales'),
              onPressed: () async {
                try {
                  final p = await assessmentPassword(context);
                  if (mounted) setState(() => password = p);
                } catch (_) {}
              },
            ),
          ),
        )
      : Scaffold(
          appBar: AppBar(title: const Text('Informes de evaluación')),
          body: FutureBuilder(
            future: db
                .from('assessments')
                .select(
                  'id,student_id,subject_stable_key,kind,rubric_version,result,scored_at,student_profiles(display_name)',
                )
                .eq('status', 'scored')
                .order('scored_at')
                .limit(500)
                .then(
                  (rows) => Future.wait(
                    rows.map(
                      (r) async => {
                        ...r,
                        'result': r['result'] ??
                            await assessmentResult(
                                r['id'], r['student_id'], password!),
                      },
                    ),
                  ),
                ),
            builder: (c, snap) {
              if (snap.hasError) return Empty(friendly(snap.error!));
              if (!snap.hasData)
                return const Center(child: CircularProgressIndicator());
              final groups = <String, List<Map<String, dynamic>>>{};
              for (final a in snap.data!) {
                groups
                    .putIfAbsent(
                      '${a['student_id']}|${a['subject_stable_key']}',
                      () => [],
                    )
                    .add(a);
              }
              if (groups.isEmpty)
                return const Empty('Todavía no hay evaluaciones puntuadas.');
              String summary(List<Map<String, dynamic>> l) {
                final last = l.last;
                final r = last['result'] as Map?;
                return [
                  '${last['student_profiles']?['display_name']} · ${last['subject_stable_key']}',
                  '${kindLabel[last['kind']]} · regla ${last['rubric_version']}',
                  r?['grade'] != null
                      ? 'Nota ${r!['grade']} / 10'
                      : 'Evidencia insuficiente: todavía no hay nota concluyente',
                  for (final c in (r?['competencies'] as List? ?? []))
                    '${c['competency']}: ${c['score'] ?? 'sin evidencia suficiente'}${c['consolidated'] == true ? ' · consolidado' : ''}${c['needsRecovery'] == true ? ' · repasar' : ''} (${(c['evidenceIds'] as List).length} evidencias)',
                  if ((r?['recovery'] as List? ?? []).isNotEmpty)
                    'Repaso puntual: ${(r!['recovery'] as List).join(', ')}',
                  "Corrección: ${r?['review'] == null ? 'modalidad no registrada' : r!['review']['mode'] == 'repeat' ? 'dos lecturas del mismo destino' : 'dos destinos de modelo configurados distintos'}.${r?['review'] == null ? '' : ' Acuerdo: ${(r!['review']['agreement'] * 100).round()}%.'}",
                  "Fecha: ${(last['scored_at'] ?? '').toString().split('T').first}",
                  'Evolución: ${l.map((a) => (a['result'] as Map?)?['grade'] ?? '—').join(' → ')}',
                ].join('\n');
              }

              return ListView(
                padding: const EdgeInsets.all(16),
                children: [
                  for (final l in groups.values)
                    Section(
                      title:
                          '${l.last['student_profiles']?['display_name']} · ${l.last['subject_stable_key']}',
                      trailing: IconButton(
                        tooltip: 'Compartir PDF de esta materia',
                        icon: const Icon(Icons.picture_as_pdf),
                        onPressed: l.last['result'] == null
                            ? null
                            : () async {
                                final ok = await showDialog<bool>(
                                    context: context,
                                    builder: (ctx) => AlertDialog(
                                            title: const Text('PDF sin cifrar'),
                                            content: const Text(
                                                'Contiene notas del estudiante. ¿Compartir este informe?'),
                                            actions: [
                                              TextButton(
                                                  onPressed: () =>
                                                      Navigator.pop(ctx, false),
                                                  child:
                                                      const Text('Cancelar')),
                                              TextButton(
                                                  onPressed: () =>
                                                      Navigator.pop(ctx, true),
                                                  child:
                                                      const Text('Compartir'))
                                            ]));
                                if (ok != true) return;
                                final bytes = await localReportPdf(summary(l));
                                await Share.shareXFiles([
                                  XFile.fromData(bytes,
                                      mimeType: 'application/pdf')
                                ], fileNameOverrides: [
                                  'informe-nodev52.pdf'
                                ]);
                              },
                      ),
                      children: [
                        Text(summary(l).split('\n').skip(1).join('\n')),
                      ],
                    ),
                  const Text(
                    'Apoyo educativo extracurricular. No es una calificación oficial ni incluye conversaciones privadas.',
                    style: TextStyle(fontSize: 12),
                  ),
                ],
              );
            },
          ),
        );
}
