import 'package:flutter/material.dart';
import 'package:supabase_flutter/supabase_flutter.dart';
import '../src/api.dart';
import '../src/config.dart';
import '../widgets/common.dart';

class AuthScreen extends StatefulWidget { const AuthScreen({super.key}); @override State<AuthScreen> createState() => _AuthState(); }
class _AuthState extends State<AuthScreen> {
  final email = TextEditingController(), password = TextEditingController(); bool signup = false, busy = false; String? error, info;
  Future<void> run(Future<void> Function() f) async { setState(() { busy = true; error = null; info = null; }); try { await f(); } catch (e) { setState(() => error = e is AuthException && e.message.contains('Invalid login') ? 'Correo o contraseña incorrectos.' : friendly(e)); } finally { if (mounted) setState(() => busy = false); } }
  @override Widget build(BuildContext context) => Scaffold(body: SafeArea(child: ListView(padding: const EdgeInsets.all(24), children: [
    const SizedBox(height: 24),
    Container(width: 64, height: 64, alignment: Alignment.center, decoration: BoxDecoration(gradient: const LinearGradient(colors: [brand, brand2]), borderRadius: BorderRadius.circular(20)), child: const Text('N52', style: TextStyle(color: Colors.white, fontWeight: FontWeight.w800, fontSize: 20))),
    const SizedBox(height: 16),
    Semantics(header: true, child: Text(signup ? 'Crear cuenta' : 'Entrar a NODEV52', style: Theme.of(context).textTheme.headlineMedium?.copyWith(fontWeight: FontWeight.w800))),
    const SizedBox(height: 6), const Text('Apoyo educativo extracurricular con IA. No es una institución oficial ni otorga títulos. Los menores son registrados por su tutor.'),
    const SizedBox(height: 20),
    TextField(controller: email, keyboardType: TextInputType.emailAddress, autofillHints: const [AutofillHints.email], decoration: const InputDecoration(labelText: 'Correo')),
    const SizedBox(height: 12),
    TextField(controller: password, obscureText: true, autofillHints: [signup ? AutofillHints.newPassword : AutofillHints.password], decoration: InputDecoration(labelText: 'Contraseña', helperText: signup ? 'Mínimo 8 caracteres' : null)),
    if (error != null) Padding(padding: const EdgeInsets.only(top: 12), child: Text(error!, style: TextStyle(color: Theme.of(context).colorScheme.error))),
    if (info != null) Padding(padding: const EdgeInsets.only(top: 12), child: Text(info!)),
    const SizedBox(height: 20),
    GradientButton(label: busy ? 'Un momento…' : signup ? 'Crear cuenta' : 'Entrar', onPressed: busy ? null : () => run(() async {
      if (signup) { await db.auth.signUp(email: email.text.trim(), password: password.text, emailRedirectTo: authRedirect); setState(() => info = 'Te enviamos un correo para confirmar la cuenta.'); }
      else { await db.auth.signInWithPassword(email: email.text.trim(), password: password.text); }
    })),
    const SizedBox(height: 12),
    OutlinedButton.icon(icon: const Icon(Icons.g_mobiledata, size: 28), label: const Text('Continuar con Google'), onPressed: busy ? null : () => run(() async { await db.auth.signInWithOAuth(OAuthProvider.google, redirectTo: authRedirect); })),
    TextButton(onPressed: () => setState(() => signup = !signup), child: Text(signup ? 'Ya tengo cuenta' : 'Crear una cuenta nueva')),
    TextButton(onPressed: busy ? null : () => run(() async { if (email.text.trim().isEmpty) throw Exception('Escribe tu correo.'); await db.auth.resetPasswordForEmail(email.text.trim(), redirectTo: authRedirect); setState(() => info = 'Te enviamos un enlace para cambiar la contraseña.'); }), child: const Text('Olvidé mi contraseña')),
  ])));
}

/// Nueva contraseña tras el enlace de recuperación.
class NewPasswordScreen extends StatefulWidget { const NewPasswordScreen({super.key}); @override State<NewPasswordScreen> createState() => _NewPw(); }
class _NewPw extends State<NewPasswordScreen> { final c = TextEditingController(); bool busy = false;
  @override Widget build(BuildContext context) => Scaffold(appBar: AppBar(title: const Text('Nueva contraseña')), body: ListView(padding: const EdgeInsets.all(24), children: [
    TextField(controller: c, obscureText: true, decoration: const InputDecoration(labelText: 'Nueva contraseña (8+)')), const SizedBox(height: 16),
    GradientButton(label: 'Guardar', onPressed: busy ? null : () async { setState(() => busy = true); try { await db.auth.updateUser(UserAttributes(password: c.text)); if (context.mounted) { toast(context, 'Contraseña actualizada'); Navigator.pop(context); } } catch (e) { if (context.mounted) toast(context, friendly(e)); } finally { if (mounted) setState(() => busy = false); } }),
  ])); }
