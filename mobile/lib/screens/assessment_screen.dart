import '../src/local_assessment.dart';

import 'package:flutter/material.dart';

import '../src/api.dart';
import '../widgets/common.dart';

const kindLabel = {
  'diagnostic': 'Diagnóstico',
  'weekly': 'Semanal',
  'monthly': 'Mensual',
  'semester': 'Semestral',
  'annual': 'Anual',
};

/// Evaluaciones obligatorias: el servidor decide cuál toca; el alumno no elige ni marca ayuda.
class AssessmentScreen extends StatefulWidget {
  const AssessmentScreen({super.key});
  @override
  State<AssessmentScreen> createState() => _Ev();
}

class _Ev extends State<AssessmentScreen> {
  List<Map<String, dynamic>> due = [];
  bool loading = true, busy = false;
  String? error;
  Map<String, dynamic>? active;
  List<TextEditingController> answers = [];
  List<bool> adult = [];
  Map<int, String> hints = {};
  Map<String, dynamic>? done;
  @override
  void initState() {
    super.initState();
    load();
  }

  Future<void> load() async {
    setState(() {
      loading = true;
      error = null;
    });
    try {
      due = ((await mobileCall('due')) as List).cast();
    } catch (e) {
      error = friendly(e);
    }
    if (mounted) setState(() => loading = false);
  }

  Future<void> start(Map d) async {
    setState(() {
      busy = true;
      error = null;
      done = null;
    });
    try {
      final r = (await mobileCall('start', {
        'studentId': d['studentId'],
        'subjectKey': d['subjectKey'],
      }) as Map).cast<String, dynamic>();
      final qs = (r['instrument']['questions'] as List);
      setState(() {
        active = {
          ...r,
          'studentId': d['studentId'],
          'subjectKey': d['subjectKey'],
          'questions': qs,
        };
        answers = [for (final _ in qs) TextEditingController()];
        adult = List.filled(qs.length, false);
        hints = {};
      });
    } catch (e) {
      setState(() => error = friendly(e));
    } finally {
      if (mounted) setState(() => busy = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final a = active;
    if (a != null) {
      final qs = a['questions'] as List;
      final sid = a['studentId'] as String;
      return ListView(
        padding: const EdgeInsets.all(16),
        children: [
          Text(
            'Evaluación ${kindLabel[a['kind']] ?? ''}',
            style: Theme.of(context).textTheme.titleLarge
                ?.copyWith(fontWeight: FontWeight.w800),
          ),
          const Text(
            'Puedes pedir una pista: orienta sin dar la respuesta, y esa pregunta cuenta la mitad.',
          ),
          for (var i = 0; i < qs.length; i++)
            Section(
              title: 'Pregunta ${i + 1}',
              trailing: SpeakButton(studentId: sid, text: qs[i]['prompt']),
              children: [
                Text(qs[i]['prompt']),
                TextField(
                  controller: answers[i],
                  minLines: 2,
                  maxLines: 6,
                  decoration: InputDecoration(
                    labelText: 'Tu respuesta',
                    suffixIcon: MicButton(
                      studentId: sid,
                      onText: (t) => setState(
                        () => answers[i].text = '${answers[i].text} $t'.trim(),
                      ),
                    ),
                  ),
                ),
                if (hints[i] != null)
                  Padding(
                    padding: const EdgeInsets.only(top: 8),
                    child: Text(
                      'Pista: ${hints[i]}',
                      style: const TextStyle(fontStyle: FontStyle.italic),
                    ),
                  ),
                Row(
                  children: [
                    TextButton.icon(
                      icon: const Icon(Icons.lightbulb_outline),
                      label: const Text('Pedir pista'),
                      onPressed: busy
                          ? null
                          : () async {
                              try {
                                final r = await mobileCall('hint', {
                                  'assessmentId': a['id'],
                                  'index': i,
                                  'partial': answers[i].text,
                                });
                                setState(() => hints[i] = r['hint']);
                              } catch (e) {
                                if (context.mounted)
                                  toast(context, friendly(e));
                              }
                            },
                    ),
                    if (a['adultCanMark'] == true)
                      Expanded(
                        child: CheckboxListTile(
                          contentPadding: EdgeInsets.zero,
                          value: adult[i],
                          onChanged: (v) => setState(() => adult[i] = v!),
                          title: const Text(
                            'Ayudé como adulto',
                            style: TextStyle(fontSize: 13),
                          ),
                        ),
                      ),
                  ],
                ),
              ],
            ),
          if (error != null)
            Text(
              error!,
              style: TextStyle(color: Theme.of(context).colorScheme.error),
            ),
          GradientButton(
            label: busy ? 'Corrigiendo…' : 'Entregar',
            onPressed: busy
                ? null
                : () async {
                    setState(() => busy = true);
                    try {
                      final r = await deliverAssessment(
                        a,
                        answers.map((c) => c.text).toList(),
                        adult,
                        await assessmentPassword(context),
                      );
                      setState(() {
                        done = r.cast();
                        active = null;
                      });
                      await load();
                    } catch (e) {
                      setState(() => error = friendly(e));
                    } finally {
                      if (mounted) setState(() => busy = false);
                    }
                  },
          ),
        ],
      );
    }
    return RefreshIndicator(
      onRefresh: load,
      child: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          if (done != null)
            Section(
              title: 'Resultado',
              icon: Icons.verified,
              children: [
                Text(
                  done!['grade'] != null ? 'Nota ${done!['grade']} / 10' : 'Evidencia insuficiente: todavía no hay nota concluyente.',
                  style: Theme.of(context).textTheme.titleMedium,
                ),
                if ((done!['recovery'] as List? ?? []).isNotEmpty)
                  Text(
                    'Repaso puntual: ${(done!['recovery'] as List).join(', ')}',
                  ),
              ],
            ),
          Section(
            title: 'Evaluaciones obligatorias pendientes',
            icon: Icons.assignment,
            children: [
              if (loading) const LinearProgressIndicator(),
              if (error != null) Text(error!),
              if (!loading && due.isEmpty)
                const Text('No hay evaluaciones pendientes.'),
              for (final d in due)
                ListTile(
                  contentPadding: EdgeInsets.zero,
                  title: Text('${kindLabel[d['kind']]} · ${d['subjectKey']}'),
                  subtitle: Text(
                    '${d['studentName']}${d['openId'] != null ? ' · en curso' : ''}',
                  ),
                  trailing: FilledButton(
                    onPressed: busy ? null : () => start(d),
                    child: Text(d['openId'] != null ? 'Continuar' : 'Comenzar'),
                  ),
                ),
              const Text(
                'Mientras haya una evaluación pendiente, el aula de esa materia queda en espera.',
                style: TextStyle(fontSize: 12),
              ),
            ],
          ),
        ],
      ),
    );
  }
}
