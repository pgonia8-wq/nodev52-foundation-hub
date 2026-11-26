import 'package:flutter/material.dart';
import '../src/api.dart';
import '../src/config.dart';
import '../src/pricing.dart';
import '../src/session.dart';
import '../widgets/common.dart';
import 'student_form.dart';
import 'onboarding_screen.dart';

class AccountScreen extends StatelessWidget {
  const AccountScreen({super.key});
  @override Widget build(BuildContext context) => ListenableBuilder(listenable: session, builder: (context, _) {
    final p = session.profile; final uid = db.auth.currentUser?.id;
    return RefreshIndicator(onRefresh: session.load, child: ListView(padding: const EdgeInsets.all(16), children: [
      Section(title: p?['display_name'] ?? 'Mi cuenta', icon: Icons.account_circle, children: [
        Text(db.auth.currentUser?.email ?? ''), Text('País: ${countries[p?['country']] ?? '—'} · Cuenta: ${p?['account_type'] == 'guardian' ? 'Tutor' : 'Estudiante adulto'}'),
        if (session.isStaff) const Text('Rol: equipo NODEV52'),
        if (session.students.isEmpty) TextButton(onPressed: () => Navigator.push(context, MaterialPageRoute(builder: (_) => const OnboardingScreen())), child: const Text('Corregir tipo de cuenta')),
      ]),
      Section(title: 'Estudiantes', icon: Icons.school, children: [
        if (session.students.isEmpty) const Text('Sin estudiantes registrados.'),
        for (final s in session.students) _StudentTile(s: s),
        if (session.isGuardian) OutlinedButton.icon(icon: const Icon(Icons.person_add), label: const Text('Registrar menor'), onPressed: () => showModalBottomSheet(context: context, isScrollControlled: true, builder: (c) => Padding(padding: EdgeInsets.fromLTRB(20, 20, 20, MediaQuery.of(c).viewInsets.bottom + 20), child: SingleChildScrollView(child: StudentForm(minor: true, onSubmit: (v) async {
          try { await db.rpc('create_minor_student', params: {...v, '_consent_version': consentVersion}); await session.load(); if (c.mounted) { Navigator.pop(c); toast(context, 'Estudiante registrado'); } } catch (e) { if (c.mounted) toast(c, friendly(e)); }
        }))))),
      ]),
      Section(title: 'Notificaciones', icon: Icons.notifications, children: [
        for (final k in const [('transactional', 'Avisos de cuenta e informes'), ('product_updates', 'Novedades de NODEV52')])
          SwitchListTile(contentPadding: EdgeInsets.zero, title: Text(k.$2), value: session.prefs?[k.$1] == true, onChanged: (v) async { try { await db.from('notification_prefs').update({k.$1: v, 'updated_at': DateTime.now().toUtc().toIso8601String()}).eq('user_id', uid!); await session.load(); } catch (e) { if (context.mounted) toast(context, friendly(e)); } }),
        const Text('Los avisos de emergencia y los informes diarios a tutores siempre se envían.', style: TextStyle(fontSize: 12)),
      ]),
      OutlinedButton.icon(icon: const Icon(Icons.logout), label: const Text('Cerrar sesión'), onPressed: () => db.auth.signOut()),
    ]));
  });
}

class _StudentTile extends StatelessWidget {
  const _StudentTile({required this.s}); final Map<String, dynamic> s;
  @override Widget build(BuildContext context) {
    final mine = session.guardians.where((g) => g['student_id'] == s['id'] && g['revoked_at'] == null).toList();
    return ExpansionTile(tilePadding: EdgeInsets.zero, title: Text(s['display_name']), subtitle: Text('${countries[s['country']]} · ${s['level']} ${s['declared_grade']} · ${experienceLabels[experienceFor(s['level'], s['declared_grade'])]}${s['is_minor'] == true ? ' · menor' : ''}'), children: [
      if (session.isGuardian) ...[
        Text('Tutores activos: ${mine.length} de 2'),
        if (mine.length < 2) TextButton.icon(icon: const Icon(Icons.group_add), label: const Text('Agregar segundo tutor'), onPressed: () async {
          final c = TextEditingController(); final email = await showDialog<String>(context: context, builder: (d) => AlertDialog(title: const Text('Correo del segundo tutor'), content: TextField(controller: c, keyboardType: TextInputType.emailAddress), actions: [TextButton(onPressed: () => Navigator.pop(d, c.text.trim()), child: const Text('Agregar'))]));
          if (email == null || email.isEmpty) return;
          try { await db.rpc('add_co_guardian', params: {'_student': s['id'], '_email': email, '_consent_version': consentVersion}); await session.load(); if (context.mounted) toast(context, 'Segundo tutor agregado'); } catch (e) { if (context.mounted) toast(context, friendly(e)); }
        }),
        TextButton.icon(icon: const Icon(Icons.link_off), label: const Text('Renunciar a mi tutela'), onPressed: () async {
          final ok = await showDialog<bool>(context: context, builder: (d) => AlertDialog(title: const Text('¿Renunciar a la tutela?'), content: const Text('Solo tú, desde tu cuenta de tutor, puedes solicitarlo.'), actions: [TextButton(onPressed: () => Navigator.pop(d, false), child: const Text('Cancelar')), TextButton(onPressed: () => Navigator.pop(d, true), child: const Text('Confirmar'))]));
          if (ok != true) return;
          try { await db.rpc('revoke_guardianship', params: {'_student': s['id'], '_reason': 'self'}); await session.load(); } catch (e) { if (context.mounted) toast(context, friendly(e)); }
        }),
      ],
    ]);
  }
}
