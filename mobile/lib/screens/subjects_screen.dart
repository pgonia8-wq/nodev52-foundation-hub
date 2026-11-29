import 'manual_payment.dart';
import 'package:flutter/material.dart';
import '../src/api.dart';
import '../src/catalog.dart';
import '../src/session.dart';
import '../widgets/common.dart';

/// Catálogo real publicado filtrado por nivel; en primaria/secundaria primero el año exacto.
class SubjectsScreen extends StatefulWidget { const SubjectsScreen({super.key}); @override State<SubjectsScreen> createState() => _Subj(); }
class _Subj extends State<SubjectsScreen> {
  List<Map<String, dynamic>> subjects = [], aliases = [], refs = []; Set<String> selected = {}; String q = ''; bool onlyMine = false, loading = true, superuser = false; String? error, loadedFor;
  @override void initState() { super.initState(); session.addListener(_maybe); load(); }
  @override void dispose() { session.removeListener(_maybe); super.dispose(); }
  void _maybe() { if (session.student?['id'] != loadedFor) load(); }
  Future<void> load() async {
    final s = session.student; loadedFor = s?['id']; if (s == null) { setState(() => loading = false); return; }
    setState(() { loading = true; error = null; });
    try {
      await loadLabels();
      final su = await db.from('superuser_access').select('user_id').maybeSingle();
      superuser = su != null;
      final r = await Future.wait([
        readAll((a, b) { var q = db.from('subjects').select('id,stable_key,name,level,version').eq('status', 'published'); if (!superuser) q = q.eq('level', s['level']); return q.order('stable_key').range(a, b); }),
        readAll((a, b) => db.from('subject_aliases').select('subject_stable_key,country,locale,alias').eq('country', s['country']).order('id').range(a, b)),
        readAll((a, b) => db.from('subject_enrollments').select('subject_stable_key').eq('student_id', s['id']).order('subject_stable_key').range(a, b)),
        readAll((a, b) => db.from('subject_source_references').select('subject_id,country,content_sources(title,url)').eq('country', s['country']).order('subject_id').range(a, b)),
      ]);
      setState(() { subjects = r[0]; aliases = r[1]; selected = r[2].map((e) => e['subject_stable_key'] as String).toSet(); refs = r[3]; });
    } catch (e) { setState(() => error = friendly(e)); }
    if (mounted) setState(() => loading = false);
  }
  Future<void> toggle(String key) async {
    final s = session.student!; final on = !selected.contains(key);
    try { await db.rpc('select_student_subject', params: {'_student': s['id'], '_subject': key, '_selected': on}); setState(() => on ? selected.add(key) : selected.remove(key)); } catch (e) { if (mounted) toast(context, friendly(e)); }
  }
  @override Widget build(BuildContext context) {
    final s = session.student;
    if (s == null) return const Empty('Registra un estudiante en Cuenta para ver sus materias.');
    final country = s['country'] as String; final pt = country == 'BR';
    // Agrupar por año canónico ANTES de localizar (el nombre traducido no cambia el grupo).
    final g = s['level'] == 'universidad' ? null : gradeNumber(s['declared_grade']);
    final items = subjects.map((x) => {...x, 'label': catalogName(x['stable_key'], x['name'], country, aliases), 'year': x['level'] == 'universidad' ? null : (RegExp(r'-(\d+)\$').firstMatch(x['stable_key'] as String) != null ? int.parse(RegExp(r'-(\d+)\$').firstMatch(x['stable_key'] as String)!.group(1)!) : gradeNumber(x['name'], fromName: true))})
      .where((x) => (!onlyMine || selected.contains(x['stable_key'])) && (q.isEmpty || matches(x['label'], q) || matches(x['name'], q))).toList()
      ..sort((a, b) => ((a['year'] as int?) ?? 99).compareTo((b['year'] as int?) ?? 99) == 0 ? (a['label'] as String).compareTo(b['label']) : ((a['year'] as int?) ?? 99).compareTo((b['year'] as int?) ?? 99));
    // Solo materias del nivel y año exacto del estudiante; acceso total ve además el resto del catálogo.
    final current = items.where((x) => x['level'] == s['level'] && (g == null || x['year'] == null || x['year'] == g)).toList();
    final rest = superuser ? items.where((x) => !current.contains(x)).toList() : <Map<String, dynamic>>[];
    Widget tile(Map<String, dynamic> x) { final on = selected.contains(x['stable_key']); final src = refs.where((r) => r['subject_id'] == x['id']).toList();
      return Card(elevation: 0, color: Colors.white, child: ExpansionTile(title: Text(x['label']), trailing: IconButton(tooltip: on ? (pt ? 'Remover' : 'Quitar') : (pt ? 'Selecionar' : 'Seleccionar'), icon: Icon(on ? Icons.check_circle : Icons.add_circle_outline, color: on ? brand : null), onPressed: () => toggle(x['stable_key'])), children: [
        Padding(padding: const EdgeInsets.fromLTRB(16, 0, 16, 12), child: Text(src.isEmpty ? (pt ? 'Sem fonte nacional registrada.' : 'Sin fuente nacional registrada.') : '${pt ? 'Fonte' : 'Fuente'}: ${src.map((r) => (r['content_sources'] as Map?)?['title'] ?? '').join(' · ')}', style: const TextStyle(fontSize: 13))),
      ])); }
    return RefreshIndicator(onRefresh: load, child: ListView(padding: const EdgeInsets.all(16), children: [
      const StudentPicker(),
      OutlinedButton(onPressed: loading ? null : () => Navigator.push(context, MaterialPageRoute(builder: (_) => ManualPayment(s["id"],country,selected.toList()))),child:const Text("Órdenes SPEI / efectivo")),
      TextField(decoration: InputDecoration(prefixIcon: const Icon(Icons.search), hintText: pt ? 'Buscar matéria' : 'Buscar materia', filled: true, fillColor: Colors.white, border: OutlineInputBorder(borderRadius: BorderRadius.circular(24), borderSide: BorderSide.none)), onChanged: (v) => setState(() => q = v)),
      const SizedBox(height: 8),
      Wrap(spacing: 8, children: [ChoiceChip(label: Text(pt ? 'Todas' : 'Todas'), selected: !onlyMine, onSelected: (_) => setState(() => onlyMine = false)), ChoiceChip(label: Text('${pt ? 'Minhas selecionadas' : 'Mis seleccionadas'} (${selected.length})'), selected: onlyMine, onSelected: (_) => setState(() => onlyMine = true))]),
      if (loading) const Padding(padding: EdgeInsets.all(24), child: Center(child: CircularProgressIndicator())),
      if (error != null) Empty(error!),
      if (!loading && current.isNotEmpty) ...[Padding(padding: const EdgeInsets.symmetric(vertical: 8), child: Text(s['level'] == 'universidad' ? (pt ? 'Matérias universitárias' : 'Materias de universidad') : (pt ? 'Seu ano' : 'Tu año'), style: Theme.of(context).textTheme.titleMedium)), ...current.map(tile)],
      if (!loading && rest.isNotEmpty) ...[Padding(padding: const EdgeInsets.symmetric(vertical: 8), child: Text(superuser ? 'Acceso total · otros años y niveles' : (superuser ? 'Acceso total · otros años y niveles' : ''), style: Theme.of(context).textTheme.titleMedium)), ...rest.map(tile)],
      if (!loading && items.isEmpty && error == null) Empty(pt ? 'Nenhuma matéria encontrada.' : 'No se encontraron materias.'),
    ]));
  }
}
