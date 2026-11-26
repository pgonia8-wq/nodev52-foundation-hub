import 'package:flutter/material.dart';
import '../src/config.dart';
import '../widgets/common.dart';
/// Datos del estudiante: la fecha de nacimiento permite detectar la mayoría de edad automáticamente.
class StudentForm extends StatefulWidget {
  const StudentForm({super.key, required this.onSubmit, required this.minor});
  final Future<void> Function(Map<String, dynamic>) onSubmit; final bool minor;
  @override State<StudentForm> createState() => _SF();
}
class _SF extends State<StudentForm> {
  final name = TextEditingController(), grade = TextEditingController(); String country = 'MX', level = 'primaria'; DateTime? birth; bool busy = false;
  int age(DateTime b) { final n = DateTime.now(); var a = n.year - b.year; if (n.month < b.month || (n.month == b.month && n.day < b.day)) a--; return a; }
  @override Widget build(BuildContext context) => Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
    TextField(controller: name, decoration: const InputDecoration(labelText: 'Nombre del estudiante')),
    DropdownButtonFormField(value: country, decoration: const InputDecoration(labelText: 'País'), items: [for (final e in countries.entries) DropdownMenuItem(value: e.key, child: Text(e.value))], onChanged: (v) => setState(() => country = v!)),
    ListTile(contentPadding: EdgeInsets.zero, title: const Text('Fecha de nacimiento'), subtitle: Text(birth == null ? 'Elegir' : '${birth!.day}/${birth!.month}/${birth!.year}'), trailing: const Icon(Icons.calendar_month),
      onTap: () async { final d = await showDatePicker(context: context, firstDate: DateTime(1925), lastDate: DateTime.now(), initialDate: DateTime(DateTime.now().year - (widget.minor ? 10 : 20))); if (d != null) setState(() => birth = d); }),
    DropdownButtonFormField(value: level, decoration: const InputDecoration(labelText: 'Nivel educativo'), items: const [DropdownMenuItem(value: 'primaria', child: Text('Primaria')), DropdownMenuItem(value: 'secundaria', child: Text('Secundaria')), DropdownMenuItem(value: 'universidad', child: Text('Universidad'))], onChanged: (v) => setState(() => level = v!)),
    TextField(controller: grade, decoration: const InputDecoration(labelText: 'Año o grado', hintText: 'Ej. 4.º')),
    const SizedBox(height: 16),
    GradientButton(label: busy ? 'Guardando…' : 'Registrar estudiante', onPressed: busy ? null : () async {
      final b = birth; if (name.text.trim().isEmpty || grade.text.trim().isEmpty || b == null) { toast(context, 'Completa todos los datos.'); return; }
      final a = age(b); if (a < 5) { toast(context, 'NODEV52 acompaña desde los 5 años.'); return; }
      if (widget.minor && a >= 18) { toast(context, 'Un estudiante de 18 años o más se registra con su propia cuenta.'); return; }
      if (!widget.minor && a < 18) { toast(context, 'Si eres menor, un padre, madre o tutor debe registrarte.'); return; }
      setState(() => busy = true);
      try { await widget.onSubmit({'_name': name.text.trim(), '_country': country, '_locale': localeFor(country), '_birth_date': '${b.year.toString().padLeft(4, '0')}-${b.month.toString().padLeft(2, '0')}-${b.day.toString().padLeft(2, '0')}', '_level': level, '_grade': grade.text.trim()}); }
      finally { if (mounted) setState(() => busy = false); }
    }),
  ]);
}
