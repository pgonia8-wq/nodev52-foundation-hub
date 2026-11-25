import 'dart:async';
import 'package:connectivity_plus/connectivity_plus.dart';
import 'package:flutter/material.dart';
import 'package:supabase_flutter/supabase_flutter.dart';
import 'src/local_record.dart';
import 'src/pricing.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  const url = String.fromEnvironment('SUPABASE_URL'); const key = String.fromEnvironment('SUPABASE_PUBLISHABLE_KEY');
  if (url.isNotEmpty && key.isNotEmpty) await Supabase.initialize(url: url, anonKey: key); // sesión persistida y recuperada por el SDK
  runApp(Nodev52App(configured: url.isNotEmpty && key.isNotEmpty));
}

class Nodev52App extends StatelessWidget {
  const Nodev52App({super.key, required this.configured});
  final bool configured;
  @override
  Widget build(BuildContext context) => MaterialApp(
    title: 'NODEV52', supportedLocales: const [Locale('es'), Locale('pt', 'BR')],
    theme: ThemeData(colorSchemeSeed: const Color(0xFF3B6FF0), scaffoldBackgroundColor: const Color(0xFFF5F7FB), useMaterial3: true,
      cardTheme: const CardThemeData(shape: RoundedRectangleBorder(borderRadius: BorderRadius.all(Radius.circular(24))))),
    home: configured ? const AuthGate() : const Scaffold(body: Center(child: Padding(padding: EdgeInsets.all(24), child: Text('Configura SUPABASE_URL y SUPABASE_PUBLISHABLE_KEY con --dart-define.')))),
  );
}

class AuthGate extends StatelessWidget {
  const AuthGate({super.key});
  @override
  Widget build(BuildContext context) => StreamBuilder<AuthState>(
    stream: Supabase.instance.client.auth.onAuthStateChange,
    builder: (_, __) => Supabase.instance.client.auth.currentSession == null ? const SignInScreen() : const StudyScreen());
}

class SignInScreen extends StatefulWidget { const SignInScreen({super.key}); @override State<SignInScreen> createState() => _SignInState(); }
class _SignInState extends State<SignInScreen> {
  final email = TextEditingController(), password = TextEditingController(); String? error; bool busy = false;
  @override
  Widget build(BuildContext context) => Scaffold(body: SafeArea(child: ListView(padding: const EdgeInsets.all(24), children: [
    Semantics(header: true, child: Text('Entrar a NODEV52', style: Theme.of(context).textTheme.headlineMedium)),
    const SizedBox(height: 8), const Text('Usa la cuenta creada en la web. Los menores son registrados por su tutor.'),
    TextField(controller: email, keyboardType: TextInputType.emailAddress, autofillHints: const [AutofillHints.email], decoration: const InputDecoration(labelText: 'Correo')),
    TextField(controller: password, obscureText: true, autofillHints: const [AutofillHints.password], decoration: const InputDecoration(labelText: 'Contraseña')),
    if (error != null) Text(error!, style: TextStyle(color: Theme.of(context).colorScheme.error)),
    const SizedBox(height: 16),
    FilledButton(onPressed: busy ? null : () async { setState(() { busy = true; error = null; }); try { await Supabase.instance.client.auth.signInWithPassword(email: email.text.trim(), password: password.text); } on AuthException { setState(() => error = 'Correo o contraseña incorrectos.'); } finally { if (mounted) setState(() => busy = false); } }, child: Text(busy ? 'Entrando…' : 'Entrar')),
  ])));
}

class StudyScreen extends StatefulWidget { const StudyScreen({super.key}); @override State<StudyScreen> createState() => _StudyState(); }
class _StudyState extends State<StudyScreen> {
  final db = Supabase.instance.client; final store = LocalRecordStore(); bool online = true; Map<String, dynamic>? student; List<Map<String, dynamic>> subjects = [], tasks = []; Map<String, Tariff> tariffs = {}; Map<String, String> plans = {}; String? error;
  StreamSubscription? sub;
  @override void initState() { super.initState(); sub = Connectivity().onConnectivityChanged.listen((r) => setState(() => online = !r.contains(ConnectivityResult.none))); load(); }
  @override void dispose() { sub?.cancel(); super.dispose(); }
  String code(Map c) => c['program'] == 'basico' ? 'basic' : c['program'] == 'intermedio' ? 'intermediate_${c['sessionHours']}' : 'intensive_${c['dailyHours']}';
  Future<void> load() async { try {
    final students = await db.from('student_profiles').select('id,display_name,country,level,declared_grade').order('created_at').limit(1);
    if (students.isEmpty) { setState(() => error = 'Registra un estudiante en la web.'); return; }
    final s = students.first; final enr = await db.from('subject_enrollments').select('subject_stable_key').eq('student_id', s['id']);
    final keys = enr.map((e) => e['subject_stable_key'] as String).toList();
    final subs = keys.isEmpty ? <Map<String, dynamic>>[] : await db.from('subjects').select('stable_key,name').eq('status', 'published').inFilter('stable_key', keys);
    final p = await db.from('student_study_plans').select('subject_stable_key,choice').eq('student_id', s['id']);
    final t = await db.rpc('tariff_current', params: {'_country': s['country']}) as List;
    final local = await store.read('${db.auth.currentUser!.id}:${s['id']}');
    setState(() { student = s; subjects = subs; tasks = local; plans = {for (final x in p) x['subject_stable_key'] as String: code(x['choice'] as Map)}; tariffs = {for (final x in t) x['program_code'] as String: Tariff.fromJson(x)}; });
  } catch (_) { setState(() => error = online ? 'No se pudo cargar. Inténtalo de nuevo.' : 'Sin conexión: tus tareas locales siguen disponibles.'); } }
  @override
  Widget build(BuildContext context) { final s = student; final lines = plans.values.map((c) => tariffs[c]).whereType<Tariff>().toList(); int? total; try { total = s == null || lines.isEmpty ? null : monthlyTotal(s['country'], lines); } catch (_) {}
    return Scaffold(appBar: AppBar(title: const Text('Mi estudio'), actions: [IconButton(tooltip: 'Salir', onPressed: () => db.auth.signOut(), icon: const Icon(Icons.logout))]),
      body: RefreshIndicator(onRefresh: load, child: ListView(padding: const EdgeInsets.all(16), children: [
        if (!online) const Card(child: ListTile(leading: Icon(Icons.wifi_off), title: Text('Sin conexión'), subtitle: Text('Consulta y trabaja tareas guardadas. La IA requiere Internet.'))),
        if (error != null) Card(child: ListTile(title: Text(error!))),
        if (s != null) Text('${s['display_name']} · ${experienceFor(s['level'], s['declared_grade'])}', style: Theme.of(context).textTheme.titleMedium),
        ...subjects.map((x) => Card(child: ListTile(title: Text(x['name']), subtitle: Text(programLabels[plans[x['stable_key']]] ?? 'Elige programa en la web')))),
        if (total != null) Card(child: ListTile(title: const Text('Total mensual final'), subtitle: Text('${(total / (s!['country'] == 'CL' ? 1 : 100)).toStringAsFixed(s['country'] == 'CL' ? 0 : 2)} ${currencies[s['country']]} · IA incluida'))),
        const Card(child: ListTile(title: Text('Progreso'), subtitle: Text('Sin evaluaciones con evidencia suficiente: no hay nota.'))),
        Card(child: Column(children: [const ListTile(title: Text('Tareas locales cifradas')), ...tasks.map((t) => CheckboxListTile(value: t['done'] == true, title: Text(t['title']), onChanged: (v) async { t['done'] = v; await store.write('${db.auth.currentUser!.id}:${s!['id']}', tasks); setState(() {}); }))])),
      ])),
      floatingActionButton: s == null ? null : FloatingActionButton.extended(onPressed: () async { final c = TextEditingController(); final title = await showDialog<String>(context: context, builder: (_) => AlertDialog(title: const Text('Nueva tarea'), content: TextField(controller: c, autofocus: true), actions: [TextButton(onPressed: () => Navigator.pop(context, c.text), child: const Text('Guardar'))]));
        if (title != null && title.trim().isNotEmpty) { tasks.add({'id': DateTime.now().microsecondsSinceEpoch.toString(), 'title': title.trim(), 'done': false}); await store.write('${db.auth.currentUser!.id}:${s['id']}', tasks); setState(() {}); } }, icon: const Icon(Icons.add), label: const Text('Tarea')));
  }
}
