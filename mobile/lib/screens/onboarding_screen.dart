import 'package:flutter/material.dart';
import '../src/api.dart';
import '../src/config.dart';
import '../src/session.dart';
import '../widgets/common.dart';
import 'student_form.dart';

class OnboardingScreen extends StatefulWidget { const OnboardingScreen({super.key}); @override State<OnboardingScreen> createState() => _OB(); }
class _OB extends State<OnboardingScreen> {
  String? type; String country = 'MX'; bool accepted = false, busy = false, studentStep = false; final name = TextEditingController();
  @override Widget build(BuildContext context) => Scaffold(appBar: AppBar(title: const Text('Configura tu cuenta'), actions: [IconButton(tooltip: 'Salir', onPressed: () => db.auth.signOut(), icon: const Icon(Icons.logout))]),
    body: ListView(padding: const EdgeInsets.all(20), children: studentStep ? [
      const Text('Ahora tus datos como estudiante.'), const SizedBox(height: 12),
      StudentForm(minor: false, onSubmit: (v) async { try { await db.rpc('create_self_student', params: v); await session.load(); } catch (e) { if (context.mounted) toast(context, friendly(e)); } }),
    ] : [
      const Text('¿Cómo usarás NODEV52?'), const SizedBox(height: 12),
      for (final t in const [('adult', 'Soy estudiante adulto (18+)', Icons.person), ('guardian', 'Soy padre, madre o tutor de un menor', Icons.group)])
        Card(color: type == t.$1 ? brand.withValues(alpha: .08) : Colors.white, child: RadioListTile<String>(value: t.$1, groupValue: type, onChanged: (v) => setState(() => type = v), title: Text(t.$2), secondary: Icon(t.$3))),
      TextField(controller: name, onChanged: (_) => setState(() {}), decoration: const InputDecoration(labelText: 'Tu nombre')),
      DropdownButtonFormField(value: country, decoration: const InputDecoration(labelText: 'País'), items: [for (final e in countries.entries) DropdownMenuItem(value: e.key, child: Text(e.value))], onChanged: (v) => setState(() => country = v!)),
      CheckboxListTile(contentPadding: EdgeInsets.zero, value: accepted, onChanged: (v) => setState(() => accepted = v!), title: const Text('Acepto los términos y la política de privacidad vigentes de mi país. NODEV52 es apoyo extracurricular, no una institución oficial.')),
      const SizedBox(height: 12),
      GradientButton(label: busy ? 'Guardando…' : 'Continuar', onPressed: busy || type == null || !accepted || name.text.trim().isEmpty ? null : () async {
        setState(() => busy = true);
        try {
          await db.rpc('complete_onboarding', params: {'_type': type, '_name': name.text.trim(), '_country': country, '_locale': localeFor(country)});
          if (type == 'adult') { setState(() => studentStep = true); } else { await session.load(); if (context.mounted && Navigator.canPop(context)) Navigator.pop(context); }
        } catch (e) { if (context.mounted) toast(context, friendly(e).contains('after student registration') ? 'Ya hay un estudiante registrado; no se puede cambiar el tipo de cuenta.' : friendly(e)); }
        finally { if (mounted) setState(() => busy = false); }
      }),
    ]));
}
