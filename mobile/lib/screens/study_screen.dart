import 'dart:async';
import 'dart:convert';
import 'dart:io';
import 'package:connectivity_plus/connectivity_plus.dart';
import 'package:file_picker/file_picker.dart';
import 'package:flutter/material.dart';
import 'package:path_provider/path_provider.dart';
import 'package:share_plus/share_plus.dart';
import '../src/api.dart';
import '../src/assessment_backup.dart';
import '../src/catalog.dart';
import '../src/pricing.dart';
import '../src/session.dart';
import '../src/sync.dart';
import '../src/vault.dart';
import '../widgets/common.dart';

/// Mi estudio: biblioteca personal, programas y precio, tareas/calendario/historial cifrados, sincronización, dispositivos, recuperación y copias.
class StudyScreen extends StatefulWidget { const StudyScreen({super.key}); @override State<StudyScreen> createState() => _Study(); }
class _Study extends State<StudyScreen> {
  bool online = true, loading = true; String? error, loadedFor; StreamSubscription? sub;
  List<Map<String, dynamic>> subjects = [], aliases = [], devices = []; Map<String, String> plans = {}; Map<String, Tariff> tariffs = {}; List<Map<String, dynamic>> contracts = [];
  OpenVault? vault; String sync = 'confirmado'; final pass = TextEditingController();
  String get scope => '${db.auth.currentUser!.id}:${session.student?['id']}';
  @override void initState() { super.initState(); session.addListener(_maybe);
    sub = Connectivity().onConnectivityChanged.listen((r) { final on = !r.contains(ConnectivityResult.none); setState(() => online = on); if (on && session.student != null) SyncService.retry(session.student!['id']).then((s) { if (mounted) setState(() => sync = s); }, onError: (_) {}); });
    load(); }
  @override void dispose() { session.removeListener(_maybe); sub?.cancel(); super.dispose(); }
  void _maybe() { if (session.student?['id'] != loadedFor) { vault = null; load(); } }
  Future<void> load() async {
    final s = session.student; loadedFor = s?['id']; if (s == null) { setState(() => loading = false); return; }
    setState(() { loading = true; error = null; });
    try {
      await loadLabels();
      final enr = await db.from('subject_enrollments').select('subject_stable_key').eq('student_id', s['id']);
      final keys = enr.map((e) => e['subject_stable_key'] as String).toList();
      final r = await Future.wait<dynamic>([
        keys.isEmpty ? Future.value(<Map<String, dynamic>>[]) : db.from('subjects').select('stable_key,name').eq('status', 'published').inFilter('stable_key', keys),
        db.from('subject_aliases').select('subject_stable_key,country,locale,alias').eq('country', s['country']),
        db.from('student_study_plans').select('subject_stable_key,choice').eq('student_id', s['id']),
        db.rpc('tariff_current', params: {'_country': s['country']}),
        db.from('subscription_contracts').select().eq('student_id', s['id']),
        db.from('sync_devices').select('device_id,label,revoked_at').eq('student_id', s['id']).order('created_at'),
      ]);
      await SyncService.registerDevice(s['id']).catchError((_) {});
      final st = await SyncService.status();
      setState(() { subjects = (r[0] as List).cast(); aliases = (r[1] as List).cast(); plans = {for (final x in r[2] as List) x['subject_stable_key'] as String: programCode(x['choice'] as Map)};
        tariffs = {for (final x in r[3] as List) x['program_code'] as String: Tariff.fromJson((x as Map).cast())}; contracts = (r[4] as List).cast(); devices = (r[5] as List).cast(); sync = st; });
    } catch (e) { setState(() => error = online ? friendly(e) : 'Sin conexión: tu expediente local sigue disponible.'); }
    if (mounted) setState(() => loading = false);
  }
  Future<void> persist() async { final env = await saveVault(scope, vault!); setState(() {}); final st = await SyncService.queueAndSync(session.student!['id'], scope, jsonEncode(env), online).catchError((_) => 'error'); if (mounted) setState(() => sync = st); }

  @override Widget build(BuildContext context) {
    final s = session.student;
    if (s == null) return const Empty('Registra un estudiante en Cuenta para empezar.');
    final country = s['country'] as String; int? total;
    try { final lines = plans.values.map((c) => tariffs[c]).whereType<Tariff>().toList(); total = lines.isEmpty ? null : monthlyTotal(country, lines); } catch (_) {}
    return RefreshIndicator(onRefresh: load, child: ListView(padding: const EdgeInsets.all(16), children: [
      const StudentPicker(),
      Text('${s['display_name']} · ${experienceLabels[experienceFor(s['level'], s['declared_grade'])]}', style: Theme.of(context).textTheme.titleLarge?.copyWith(fontWeight: FontWeight.w800)),
      const SizedBox(height: 12),
      if (!online) const Card(child: ListTile(leading: Icon(Icons.wifi_off), title: Text('Sin conexión'), subtitle: Text('Puedes trabajar tus tareas; se enviarán al volver la conexión. La IA requiere Internet.'))),
      if (error != null) Card(child: ListTile(leading: const Icon(Icons.error_outline), title: Text(error!))),
      if (loading) const LinearProgressIndicator(),
      Section(title: 'Mi biblioteca y programas', icon: Icons.menu_book, children: [
        if (subjects.isEmpty) const Text('Aún no seleccionaste materias. Elígelas en Materias.'),
        for (final x in subjects) Padding(padding: const EdgeInsets.only(bottom: 8), child: DropdownButtonFormField<String>(isExpanded: true, value: plans[x['stable_key']],
          decoration: InputDecoration(labelText: catalogName(x['stable_key'], x['name'], country, aliases)), hint: const Text('Elige programa'),
          items: [for (final e in programLabels.entries) DropdownMenuItem(value: e.key, child: Text('${e.value}${tariffs[e.key] != null && tariffs[e.key]!.available ? ' · ${money(country, tariffs[e.key]!.amountMinor)}' : ''}', overflow: TextOverflow.ellipsis))],
          onChanged: (v) async { if (v == null) return; try { await db.rpc('study_plan_save', params: {'_student': s['id'], '_subject': x['stable_key'], '_choice': programChoices[v]}); setState(() => plans[x['stable_key']] = v); } catch (e) { if (context.mounted) toast(context, friendly(e)); } })),
        if (total != null) ListTile(contentPadding: EdgeInsets.zero, title: const Text('Total mensual final'), subtitle: Text('${money(country, total)} · impuestos e IA incluidos')),
        Text(contracts.any((c) => c['status'] == 'active') ? 'Suscripción activa.' : 'Sin suscripción activa: el pago en línea aún no está habilitado.', style: const TextStyle(fontSize: 12)),
      ]),
      _vaultSection(context),
      Section(title: 'Copia cifrada de evaluaciones',icon: Icons.backup,children:[const Text('Conserva la contraseña de esta copia y las claves originales de las evaluaciones. Las tareas se respaldan por separado.'),TextButton(onPressed:()=>_evalCopy(false),child:const Text('Exportar evaluaciones')),TextButton(onPressed:()=>_evalCopy(true),child:const Text('Restaurar evaluaciones'))]),
      Section(title: 'Sincronización', icon: Icons.sync, trailing: Chip(label: Text({'confirmado': 'Confirmado', 'pendiente': 'Pendiente', 'error': 'Error'}[sync] ?? sync)), children: [
        Text({'confirmado': 'Todo enviado y confirmado.', 'pendiente': 'Pendiente de envío.', 'error': 'Error de envío: se reintentará automáticamente.'}[sync] ?? ''),
        const Text('El servidor solo guarda una huella para confirmar; nunca el contenido.', style: TextStyle(fontSize: 12)),
        const SizedBox(height: 8),
        FilledButton.icon(icon: const Icon(Icons.cloud_done), label: const Text('Finalizar sesión y sincronizar'), onPressed: vault == null ? null : () async { await persist(); final st = await SyncService.retry(s['id'], force: true).catchError((_) => 'error'); if (mounted) { setState(() => sync = st); toast(context, st == 'confirmado' ? 'Sesión guardada y confirmada' : 'Guardada en el dispositivo; pendiente de confirmación'); } }),
      ]),
      Section(title: 'Dispositivos', icon: Icons.devices, children: [
        for (final d in devices) ListTile(contentPadding: EdgeInsets.zero, title: Text(d['label'] ?? 'Dispositivo'), subtitle: Text(d['revoked_at'] != null ? 'Revocado' : 'Activo'),
          trailing: d['revoked_at'] != null ? null : TextButton(onPressed: () async { try { await db.rpc('sync_revoke_device', params: {'_student': s['id'], '_device': d['device_id']}); await load(); if (context.mounted) toast(context, 'Dispositivo revocado'); } catch (e) { if (context.mounted) toast(context, friendly(e)); } }, child: const Text('Revocar'))),
        if (devices.isEmpty) const Text('Sin dispositivos registrados.'),
      ]),
    ]));
  }

  Widget _vaultSection(BuildContext context) {
    final v = vault;
    if (v == null) return Section(title: 'Tareas, calendario e historial', icon: Icons.lock, children: [
      const Text('Se guardan cifrados solo en este dispositivo. Si olvidas la clave y el código, nadie puede recuperarlos.'),
      TextField(controller: pass, obscureText: true, decoration: const InputDecoration(labelText: 'Clave del expediente local (12+)')),
      const SizedBox(height: 8),
      GradientButton(label: 'Abrir expediente local', onPressed: () async { try { final o = await unlockVault(scope, pass.text); pass.clear(); setState(() => vault = o); } catch (e) { if (context.mounted) toast(context, friendly(e).contains('12') ? friendly(e) : 'Clave incorrecta o copia dañada'); } }),
      TextButton(onPressed: _recover, child: const Text('Olvidé mi clave (usar código de recuperación)')),
      TextButton(onPressed: () => _restore(null), child: const Text('Restaurar desde una copia (equipo nuevo)')),
    ]);
    final tasks = [...v.record.tasks]..sort((a, b) => a.due.compareTo(b.due));
    final name = {for (final x in subjects) x['stable_key'] as String: catalogName(x['stable_key'], x['name'], session.student!['country'], aliases)};
    return Column(children: [
      Section(title: 'Tareas y calendario', icon: Icons.event_note, trailing: IconButton(tooltip: 'Nueva tarea', icon: const Icon(Icons.add), onPressed: () => _newTask(name)), children: [
        if (tasks.isEmpty) const Text('Sin tareas.'),
        for (final t in tasks) CheckboxListTile(contentPadding: EdgeInsets.zero, value: t.done, title: Text(t.title, style: TextStyle(decoration: t.done ? TextDecoration.lineThrough : null)), subtitle: Text('${name[t.subjectKey] ?? t.subjectKey} · ${t.due}${t.note.isEmpty ? '' : '\n${t.note}'}'),
          onChanged: (_) async { v.record.toggle(t.id, DateTime.now().toUtc().toIso8601String()); await persist(); }),
      ]),
      Section(title: 'Historial', icon: Icons.history, children: [
        if (v.record.events.isEmpty) const Text('Sin actividad.'),
        for (final e in v.record.events.reversed.take(30)) ListTile(dense: true, contentPadding: EdgeInsets.zero, title: Text(e.title), subtitle: Text('${{'task_created': 'Creada', 'task_completed': 'Completada', 'task_reopened': 'Reabierta'}[e.kind]} · ${e.at.substring(0, 16).replaceFirst('T', ' ')}')),
      ]),
      Section(title: 'Copia de seguridad y recuperación', icon: Icons.backup, children: [
        const Text('Guarda una copia cifrada en tu Google Drive o en tu nube. Si eres tutor de un menor, puedes guardarla en tu nube: el expediente sigue siendo del alumno.'),
        const SizedBox(height: 8),
        FilledButton.icon(icon: const Icon(Icons.ios_share), label: const Text('Guardar copia'), onPressed: _backup),
        OutlinedButton.icon(icon: const Icon(Icons.restore), label: const Text('Restaurar copia'), onPressed: () => _restore(v)),
        OutlinedButton.icon(icon: const Icon(Icons.key), label: const Text('Crear código de recuperación'), onPressed: () async {
          final code = newRecoveryCode(); await Envelopes.write('recovery:$scope', await sealWithCode(v.record, code));
          if (!context.mounted) return;
          await showDialog(context: context, builder: (d) => AlertDialog(title: const Text('Código de recuperación'), content: SelectableText('$code\n\nAnótalo y guárdalo. NODEV52 no puede verlo ni recuperarlo.'), actions: [TextButton(onPressed: () => Navigator.pop(d), child: const Text('Lo guardé'))]));
        }),
      ]),
    ]);
  }

  Future<void> _newTask(Map<String, String> names) async {
    if (names.isEmpty) { toast(context, 'Primero selecciona una materia.'); return; }
    final title = TextEditingController(), note = TextEditingController(); String subject = names.keys.first; DateTime due = DateTime.now().add(const Duration(days: 1));
    final ok = await showDialog<bool>(context: context, builder: (d) => StatefulBuilder(builder: (d, set) => AlertDialog(title: const Text('Nueva tarea'), content: SingleChildScrollView(child: Column(mainAxisSize: MainAxisSize.min, children: [
      DropdownButtonFormField(isExpanded: true, value: subject, items: [for (final e in names.entries) DropdownMenuItem(value: e.key, child: Text(e.value, overflow: TextOverflow.ellipsis))], onChanged: (x) => set(() => subject = x!)),
      TextField(controller: title, decoration: const InputDecoration(labelText: 'Título')), TextField(controller: note, decoration: const InputDecoration(labelText: 'Nota')),
      ListTile(contentPadding: EdgeInsets.zero, title: const Text('Fecha'), subtitle: Text('${due.day}/${due.month}/${due.year}'), onTap: () async { final x = await showDatePicker(context: d, firstDate: DateTime.now().subtract(const Duration(days: 365)), lastDate: DateTime.now().add(const Duration(days: 730)), initialDate: due); if (x != null) set(() => due = x); }),
    ])), actions: [TextButton(onPressed: () => Navigator.pop(d, true), child: const Text('Guardar'))])));
    if (ok != true || title.text.trim().isEmpty) return;
    final now = DateTime.now().toUtc().toIso8601String(); final id = '${DateTime.now().microsecondsSinceEpoch}';
    vault!.record.tasks.add(LocalTask(id, subject, title.text.trim(), note.text.trim(), due.toIso8601String().substring(0, 10), false, now));
    vault!.record.events.add(LocalEvent('$id:$now', 'task_created', subject, title.text.trim(), now));
    await persist();
  }
  Future<void> _evalCopy(bool restore) async {
    final owner=scope;
    try {
      final password=await _ask('Contraseña de la copia de evaluaciones (12+)');
      if(password==null||!mounted||owner!=scope)return;
      final store=await AssessmentStore.open();
      if(restore){final pick=await FilePicker.platform.pickFiles();final path=pick?.files.single.path;if(path==null||!mounted||scope!=owner)return;await store.restore(owner,password,await File(path).readAsString());if(mounted&&scope==owner)toast(context,'Evaluaciones restauradas');}
      else {final text=await store.export(owner,password);if(!mounted||scope!=owner)return;final d=await (await getTemporaryDirectory()).createTemp('eval-');try{final f=await File('${d.path}/evaluaciones.nodev52-eval').writeAsString(text);await Share.shareXFiles([XFile(f.path)],subject:'Evaluaciones cifradas');}finally{await d.delete(recursive:true);}}
    }catch(e){if(mounted)toast(context,e is StateError?e.message:'Comprueba archivo, estudiante y contraseña.');}
  }
  Future<void> _backup() async {
    final env = await saveVault(scope, vault!); final rec = await Envelopes.read('recovery:$scope');
    final b = await buildBackup(scope, env, recovery: rec);
    final f = File('${(await getTemporaryDirectory()).path}/nodev52-copia-${(b['createdAt'] as String).substring(0, 10)}.nodev52'); await f.writeAsString(jsonEncode(b));
    await Share.shareXFiles([XFile(f.path, mimeType: 'application/json')], subject: 'Copia NODEV52');
  }
  Future<String?> _ask(String title, {bool secret = true}) async { final c = TextEditingController(); return showDialog<String>(context: context, builder: (d) => AlertDialog(title: Text(title), content: TextField(controller: c, obscureText: secret), actions: [TextButton(onPressed: () => Navigator.pop(d, c.text), child: const Text('Aceptar'))])); }
  Future<void> _restore(OpenVault? current) async {
    try {
      final pick = await FilePicker.platform.pickFiles(withData: true); final bytes = pick?.files.single.bytes; if (bytes == null) return;
      final b = await parseBackup(utf8.decode(bytes), expectedScope: scope);
      final secret = await _ask('Clave con la que se creó la copia, o tu código de recuperación'); if (secret == null || secret.isEmpty) return;
      LocalRecord rec;
      try { rec = LocalRecord.fromJson(await decryptJson((b['envelope'] as Map).cast(), await deriveVaultKey(secret, base64.decode(b['envelope']['salt'])))); }
      catch (_) { if (b['recovery'] == null) rethrow; rec = await openWithCode((b['recovery'] as Map).cast(), secret); }
      var v = current;
      if (v == null) { final np = await _ask('Nueva clave para este dispositivo (12+)'); if (np == null) return; final salt = base64.encode(randomBytes(16)); v = OpenVault(await deriveVaultKey(np, base64.decode(salt)), salt, rec); }
      else { v.record = rec; }
      setState(() => vault = v); await persist(); if (mounted) toast(context, 'Copia restaurada');
    } catch (e) { if (mounted) toast(context, friendly(e).contains('modificada') || friendly(e).contains('válido') ? friendly(e) : 'Clave o código incorrecto.'); }
  }
  Future<void> _recover() async {
    final env = await Envelopes.read('recovery:$scope'); if (env == null) { if (mounted) toast(context, 'No hay código creado en este dispositivo. Usa «Restaurar desde una copia».'); return; }
    final code = await _ask('Código de recuperación', secret: false); if (code == null) return;
    final np = await _ask('Nueva clave (12+)'); if (np == null) return;
    try { final rec = await openWithCode(env, code); final salt = base64.encode(randomBytes(16)); final o = OpenVault(await deriveVaultKey(np, base64.decode(salt)), salt, rec); setState(() => vault = o); await persist(); if (mounted) toast(context, 'Expediente recuperado'); }
    catch (e) { if (mounted) toast(context, friendly(e).contains('12') ? friendly(e) : 'Código incorrecto.'); }
  }
}
