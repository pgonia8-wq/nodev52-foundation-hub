import 'dart:async';
import 'package:flutter/material.dart';
import 'package:flutter_localizations/flutter_localizations.dart';
import 'package:supabase_flutter/supabase_flutter.dart';
import 'screens/account_screen.dart';
import 'screens/assessment_screen.dart';
import 'screens/auth_screen.dart';
import 'screens/classroom_screen.dart';
import 'screens/onboarding_screen.dart';
import 'screens/reports_screen.dart';
import 'screens/staff_screens.dart';
import 'screens/study_screen.dart';
import 'screens/subjects_screen.dart';
import 'src/config.dart';
import 'src/session.dart';
import 'widgets/common.dart';

final navKey = GlobalKey<NavigatorState>();
Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  await Supabase.initialize(url: supabaseUrl, publishableKey: supabaseKey); // sesión persistida y recuperada tras reinicio
  runApp(const Nodev52App());
}

class Nodev52App extends StatelessWidget {
  const Nodev52App({super.key});
  @override Widget build(BuildContext context) => MaterialApp(
    navigatorKey: navKey, title: 'NODEV52', debugShowCheckedModeBanner: false,
    localizationsDelegates: GlobalMaterialLocalizations.delegates, supportedLocales: const [Locale('es'), Locale('pt', 'BR')],
    theme: ThemeData(useMaterial3: true, colorSchemeSeed: brand, scaffoldBackgroundColor: const Color(0xFFF5F7FB),
      appBarTheme: const AppBarTheme(backgroundColor: Color(0xFFF5F7FB), surfaceTintColor: Colors.transparent, centerTitle: false),
      cardTheme: const CardThemeData(shape: RoundedRectangleBorder(borderRadius: BorderRadius.all(Radius.circular(24)))),
      inputDecorationTheme: InputDecorationTheme(border: OutlineInputBorder(borderRadius: BorderRadius.circular(16)))),
    home: const AuthGate());
}

class AuthGate extends StatefulWidget { const AuthGate({super.key}); @override State<AuthGate> createState() => _Gate(); }
class _Gate extends State<AuthGate> {
  StreamSubscription<AuthState>? sub; String? loadedFor;
  @override void initState() { super.initState();
    sub = Supabase.instance.client.auth.onAuthStateChange.listen((s) {
      if (s.event == AuthChangeEvent.passwordRecovery) navKey.currentState?.push(MaterialPageRoute(builder: (_) => const NewPasswordScreen()));
      _sync(); setState(() {}); });
    _sync(); }
  void _sync() { final u = Supabase.instance.client.auth.currentUser?.id; if (u != null && u != loadedFor) { loadedFor = u; session.load(); } if (u == null) loadedFor = null; }
  @override void dispose() { sub?.cancel(); super.dispose(); }
  @override Widget build(BuildContext context) {
    if (Supabase.instance.client.auth.currentSession == null) return const AuthScreen();
    return ListenableBuilder(listenable: session, builder: (_, __) {
      if (session.loading && session.profile == null) return const Scaffold(body: Center(child: CircularProgressIndicator()));
      if (session.profile == null && session.error != null) return Scaffold(body: Empty('${session.error}\nDesliza o reintenta.'), floatingActionButton: FloatingActionButton(onPressed: session.load, child: const Icon(Icons.refresh)));
      if (session.profile?['onboarded'] != true) return const OnboardingScreen();
      if (session.profile?['account_type'] == 'adult' && session.students.isEmpty) return const OnboardingResume();
      return const HomeShell();
    });
  }
}

/// Registro incompleto (adulto sin ficha de estudiante): se puede retomar.
class OnboardingResume extends StatelessWidget { const OnboardingResume({super.key});
  @override Widget build(BuildContext context) => const OnboardingScreen(); }

class HomeShell extends StatefulWidget { const HomeShell({super.key}); @override State<HomeShell> createState() => _Home(); }
class _Home extends State<HomeShell> {
  int tab = 0;
  static const titles = ['Mi estudio', 'Materias', 'Aula', 'Evaluaciones', 'Cuenta'];
  @override Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(title: Text(titles[tab], style: const TextStyle(fontWeight: FontWeight.w800)), actions: [
      IconButton(tooltip: 'Avisos', icon: const Icon(Icons.notifications_none), onPressed: () => Navigator.push(context, MaterialPageRoute(builder: (_) => const NoticesScreen()))),
      IconButton(tooltip: 'Informes', icon: const Icon(Icons.insights), onPressed: () => Navigator.push(context, MaterialPageRoute(builder: (_) => const ReportsScreen()))),
      if (session.isStaff) PopupMenuButton<String>(tooltip: 'Panel del equipo', icon: const Icon(Icons.admin_panel_settings), onSelected: (v) => Navigator.push(context, MaterialPageRoute(builder: (_) => switch (v) {
        'alertas' => const MfaGate(title: 'Alertas de seguridad', child: AlertsScreen()), 'tarifas' => const MfaGate(title: 'Tarifas', child: TariffsScreen()), _ => const MfaGate(title: 'Academia', child: AcademyScreen()) })),
        itemBuilder: (_) => const [PopupMenuItem(value: 'alertas', child: Text('Alertas')), PopupMenuItem(value: 'tarifas', child: Text('Tarifas')), PopupMenuItem(value: 'academia', child: Text('Academia'))]),
    ]),
    body: IndexedStack(index: tab, children: const [StudyScreen(), SubjectsScreen(), ClassroomScreen(), AssessmentScreen(), AccountScreen()]),
    bottomNavigationBar: SafeArea(child: Padding(padding: const EdgeInsets.fromLTRB(12, 0, 12, 10), child: ClipRRect(borderRadius: BorderRadius.circular(32), child: NavigationBar(
      height: 64, backgroundColor: Colors.white, selectedIndex: tab, onDestinationSelected: (i) => setState(() => tab = i), labelBehavior: NavigationDestinationLabelBehavior.onlyShowSelected,
      destinations: const [NavigationDestination(icon: Icon(Icons.home_outlined), selectedIcon: Icon(Icons.home), label: 'Estudio'), NavigationDestination(icon: Icon(Icons.menu_book_outlined), selectedIcon: Icon(Icons.menu_book), label: 'Materias'),
        NavigationDestination(icon: Icon(Icons.smart_toy_outlined), selectedIcon: Icon(Icons.smart_toy), label: 'Aula'), NavigationDestination(icon: Icon(Icons.assignment_outlined), selectedIcon: Icon(Icons.assignment), label: 'Evaluar'),
        NavigationDestination(icon: Icon(Icons.person_outline), selectedIcon: Icon(Icons.person), label: 'Cuenta')])))),
  );
}
