import 'package:flutter/material.dart';
import 'package:supabase_flutter/supabase_flutter.dart';
import '../src/api.dart';
import '../src/config.dart';
import '../src/pricing.dart';
import '../widgets/common.dart';

/// Verificación en dos pasos (TOTP, aal2) exigida por las acciones del personal.
class MfaGate extends StatefulWidget { const MfaGate({super.key, required this.child, required this.title}); final Widget child; final String title; @override State<MfaGate> createState() => _Mfa(); }
class _Mfa extends State<MfaGate> {
  bool ok = false, busy = false; String? qrSecret, factorId; final code = TextEditingController();
  @override void initState() { super.initState(); ok = db.auth.mfa.getAuthenticatorAssuranceLevel().currentLevel == AuthenticatorAssuranceLevels.aal2; }
  Future<void> verify() async { setState(() => busy = true);
    try {
      var id = factorId;
      if (id == null) { final f = await db.auth.mfa.listFactors(); final v = f.totp.where((x) => x.status == FactorStatus.verified).toList(); if (v.isEmpty) throw Exception('Primero configura la verificación.'); id = v.first.id; }
      final ch = await db.auth.mfa.challenge(factorId: id); await db.auth.mfa.verify(factorId: id, challengeId: ch.id, code: code.text.trim());
      setState(() => ok = true);
    } catch (e) { if (mounted) toast(context, friendly(e)); } finally { if (mounted) setState(() => busy = false); } }
  @override Widget build(BuildContext context) => Scaffold(appBar: AppBar(title: Text(widget.title)), body: ok ? widget.child : ListView(padding: const EdgeInsets.all(20), children: [
    const Text('Esta zona está reservada al personal autorizado y exige verificación en dos pasos.'),
    if (qrSecret != null) ...[const SizedBox(height: 12), const Text('Agrega esta clave en tu app autenticadora:'), SelectableText(qrSecret!, style: const TextStyle(fontWeight: FontWeight.bold))],
    TextField(controller: code, keyboardType: TextInputType.number, decoration: const InputDecoration(labelText: 'Código de 6 dígitos')),
    const SizedBox(height: 12), GradientButton(label: busy ? 'Verificando…' : 'Verificar', onPressed: busy ? null : verify),
    TextButton(onPressed: () async { try { final e = await db.auth.mfa.enroll(factorType: FactorType.totp); setState(() { factorId = e.id; qrSecret = e.totp?.secret; }); } catch (e) { if (context.mounted) toast(context, friendly(e)); } }, child: const Text('Configurar verificación por primera vez')),
  ]));
}

const stageLabel = {'sospecha': 'Sospecha (análisis IA)', 'senal': 'Señal', 'escalado': 'Caso escalado', 'confirmado': 'Hecho confirmado', 'descartado': 'Descartado'};
class AlertsScreen extends StatefulWidget { const AlertsScreen({super.key}); @override State<AlertsScreen> createState() => _Alerts(); }
class _Alerts extends State<AlertsScreen> { final notes = <String, TextEditingController>{}; late Future<List<Map<String, dynamic>>> f = _load();
  Future<List<Map<String, dynamic>>> _load() => db.from('safety_signals').select().order('created_at', ascending: false).limit(200);
  @override Widget build(BuildContext context) => FutureBuilder(future: f, builder: (c, s) { if (s.hasError) return const Empty('Acceso reservado al personal autorizado.'); if (!s.hasData) return const Center(child: CircularProgressIndicator());
    if (s.data!.isEmpty) return const Empty('Sin alertas.');
    return RefreshIndicator(onRefresh: () async => setState(() => f = _load()), child: ListView(padding: const EdgeInsets.all(16), children: [for (final x in s.data!) Section(title: '${x['kind'] == 'posible_peligro' ? 'Posible peligro' : 'Fuera de programa'} · ${stageLabel[x['stage']] ?? x['stage']}', children: [
      Text('Prioridad: ${x['priority']} · ${(x['created_at'] as String).substring(0, 16).replaceFirst('T', ' ')}'), Text(x['ai_analysis'] ?? ''), if (x['evidence_excerpt'] != null) Text('Extracto: ${x['evidence_excerpt']}', style: const TextStyle(fontStyle: FontStyle.italic)),
      if (!['confirmado', 'descartado'].contains(x['stage'])) ...[
        TextField(controller: notes.putIfAbsent(x['id'], () => TextEditingController()), decoration: const InputDecoration(labelText: 'Nota de revisión humana')),
        Wrap(spacing: 6, children: [for (final st in ['senal', 'escalado', 'confirmado', 'descartado']) ActionChip(label: Text(stageLabel[st]!), onPressed: () async { try { await mobileCall('safety_review', {'id': x['id'], 'stage': st, 'note': notes[x['id']]!.text}); setState(() => f = _load()); if (context.mounted) toast(context, 'Revisión guardada'); } catch (e) { if (context.mounted) toast(context, friendly(e)); } })]),
      ],
    ])]));
  });
}

class TariffsScreen extends StatefulWidget { const TariffsScreen({super.key}); @override State<TariffsScreen> createState() => _Tar(); }
class _Tar extends State<TariffsScreen> { String country = 'MX'; late Future<List<List<Map<String, dynamic>>>> f = _load();
  Future<List<List<Map<String, dynamic>>>> _load() => Future.wait([db.from('commercial_tariffs').select().eq('country', country).order('effective_at', ascending: false), db.from('tariff_changes').select().eq('country', country).order('recorded_at', ascending: false).limit(60)]);
  @override Widget build(BuildContext context) => ListView(padding: const EdgeInsets.all(16), children: [
    DropdownButtonFormField(value: country, decoration: const InputDecoration(labelText: 'País'), items: [for (final e in countries.entries) DropdownMenuItem(value: e.key, child: Text('${e.value} · ${currencies[e.key]}'))], onChanged: (v) => setState(() { country = v!; f = _load(); })),
    FutureBuilder(future: f, builder: (c, s) { if (s.hasError) return const Empty('Acceso reservado al personal autorizado.'); if (!s.hasData) return const LinearProgressIndicator();
      final rows = s.data![0]; final now = DateTime.now();
      return Column(children: [
        for (final code in programLabels.keys) Builder(builder: (_) { final r = rows.where((x) => x['program_code'] == code).toList();
          final cur = r.where((x) => x['status'] == 'published' && DateTime.parse(x['effective_at']).isBefore(now)).firstOrNull; final drafts = r.where((x) => x['status'] == 'draft' || DateTime.parse(x['effective_at']).isAfter(now)).toList();
          return Section(title: programLabels[code]!, children: [
            Text(cur == null ? 'Sin tarifa vigente' : 'Vigente: ${money(country, cur['amount_minor'])}${cur['available'] == true ? '' : ' · no disponible'}'),
            for (final d in drafts) ListTile(contentPadding: EdgeInsets.zero, title: Text('${d['status'] == 'draft' ? 'Borrador' : 'Programada'}: ${money(country, d['amount_minor'])}'), subtitle: Text('Desde ${(d['effective_at'] as String).substring(0, 16)}'),
              trailing: d['status'] == 'draft' ? TextButton(onPressed: () async { try { await db.rpc('tariff_publish', params: {'_id': d['id']}); setState(() => f = _load()); } catch (e) { if (context.mounted) toast(context, friendly(e)); } }, child: const Text('Publicar')) : null),
            TextButton.icon(icon: const Icon(Icons.edit), label: const Text('Nueva tarifa (borrador)'), onPressed: () async {
              final a = TextEditingController(); final amount = await showDialog<String>(context: context, builder: (d) => AlertDialog(title: Text('Importe final en ${currencies[country]}'), content: TextField(controller: a, keyboardType: const TextInputType.numberWithOptions(decimal: true)), actions: [TextButton(onPressed: () => Navigator.pop(d, a.text), child: const Text('Guardar'))]));
              final v = double.tryParse((amount ?? '').replaceAll(',', '.')); if (v == null) return;
              try { await db.rpc('tariff_save', params: {'_id': null, '_country': country, '_currency': currencies[country], '_program': code, '_amount': (v * (country == 'CL' ? 1 : 100)).round(), '_available': true, '_effective': DateTime.now().add(const Duration(minutes: 1)).toUtc().toIso8601String()}); setState(() => f = _load()); } catch (e) { if (context.mounted) toast(context, friendly(e)); }
            }),
          ]); }),
        Section(title: 'Historial', children: [for (final h in s.data![1]) Text('${(h['recorded_at'] as String).substring(0, 10)} · ${h['program_code']} · ${h['action']} · ${h['new_amount_minor'] ?? ''}', style: const TextStyle(fontSize: 12))]),
      ]); }),
  ]);
}

const statusLabels = {'draft': 'Borrador', 'in_review': 'En revisión', 'approved': 'Aprobada', 'published': 'Publicada', 'retired': 'Retirada'};
const transitions = {'draft': ['in_review', 'published', 'retired'], 'in_review': ['draft', 'approved', 'published'], 'approved': ['published', 'retired'], 'published': ['retired'], 'retired': <String>[]};
class AcademyScreen extends StatefulWidget { const AcademyScreen({super.key}); @override State<AcademyScreen> createState() => _Acad(); }
class _Acad extends State<AcademyScreen> { String q = '', status = 'all', level = 'all'; late Future<List<Map<String, dynamic>>> f = _load();
  Future<List<Map<String, dynamic>>> _load() => readAll((a, b) => db.from('subjects').select('id,stable_key,name,level,status,version').order('stable_key').order('version', ascending: false).range(a, b));
  @override Widget build(BuildContext context) => Column(children: [
    Padding(padding: const EdgeInsets.all(12), child: Column(children: [
      TextField(decoration: const InputDecoration(prefixIcon: Icon(Icons.search), hintText: 'Buscar materia o código'), onChanged: (v) => setState(() => q = v.toLowerCase())),
      Row(children: [
        Expanded(child: DropdownButton(isExpanded: true, value: level, items: const [DropdownMenuItem(value: 'all', child: Text('Todos los niveles')), DropdownMenuItem(value: 'primaria', child: Text('Primaria')), DropdownMenuItem(value: 'secundaria', child: Text('Secundaria')), DropdownMenuItem(value: 'universidad', child: Text('Universidad'))], onChanged: (v) => setState(() => level = v!))),
        const SizedBox(width: 8),
        Expanded(child: DropdownButton(isExpanded: true, value: status, items: [const DropdownMenuItem(value: 'all', child: Text('Todos los estados')), for (final e in statusLabels.entries) DropdownMenuItem(value: e.key, child: Text(e.value))], onChanged: (v) => setState(() => status = v!))),
      ]),
    ])),
    Expanded(child: FutureBuilder(future: f, builder: (c, s) { if (s.hasError) return const Empty('Acceso reservado al personal autorizado.'); if (!s.hasData) return const Center(child: CircularProgressIndicator());
      final list = s.data!.where((x) => (level == 'all' || x['level'] == level) && (status == 'all' || x['status'] == status) && (q.isEmpty || '${x['name']} ${x['stable_key']}'.toLowerCase().contains(q))).toList();
      return ListView.builder(itemCount: list.length, itemBuilder: (_, i) { final x = list[i]; return ExpansionTile(title: Text(x['name']), subtitle: Text('${x['stable_key']} · v${x['version']} · ${statusLabels[x['status']]}'), children: [
        Wrap(spacing: 6, children: [
          for (final st in transitions[x['status']]!) ActionChip(label: Text(st == 'retired' ? 'Retirar' : st == 'published' ? 'Publicar' : st == 'in_review' ? 'Enviar a revisión' : st == 'approved' ? 'Aprobar' : 'Volver a borrador'), onPressed: () => _act('academic_transition', {'_id': x['id'], '_status': st})),
          if (x['status'] == 'published') ActionChip(label: const Text('Nueva versión'), onPressed: () => _act('academic_new_version', {'_id': x['id'], '_name': x['name']})),
        ]), const SizedBox(height: 8),
      ]); });
    })),
  ]);
  Future<void> _act(String fn, Map<String, dynamic> p) async {
    final c = TextEditingController(); final note = await showDialog<String>(context: context, builder: (d) => AlertDialog(title: const Text('Motivo (obligatorio)'), content: TextField(controller: c), actions: [TextButton(onPressed: () => Navigator.pop(d, c.text.trim()), child: const Text('Confirmar'))]));
    if (note == null || note.length < 3) return;
    try { await db.rpc(fn, params: {...p, '_note': note}); setState(() => f = _load()); if (mounted) toast(context, 'Guardado y auditado'); } catch (e) { if (mounted) toast(context, friendly(e)); }
  }
}
