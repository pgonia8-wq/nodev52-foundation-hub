import 'package:flutter/material.dart';

/// Aviso desplegable de alcance (Android/iOS). Solo se muestra si la materia lo requiere.
/// Texto canónico: src/lib/academia/scope.ts (mantener idéntico).
class ScopeNotice extends StatelessWidget {
  const ScopeNotice({super.key, required this.requiresWarning, this.warningText});
  final bool requiresWarning;
  final String? warningText;

  static const title = 'Información importante sobre el alcance de esta formación';
  static const defaultText =
      'NODEV52 ofrece formación académica mediante explicaciones, ejercicios, análisis de casos, resolución de problemas y actividades prácticas de aprendizaje, según la naturaleza de cada materia.\n\n'
      'Algunas competencias profesionales requieren, además, prácticas presenciales, supervisión especializada o intervención en instituciones y entornos profesionales habilitados.\n\n'
      'Las actividades desarrolladas dentro de NODEV52 no sustituyen esas prácticas ni constituyen por sí mismas una habilitación, certificación profesional o acreditación de experiencia real.\n\n'
      'Cuando una competencia requiera reconocimiento profesional o validación de práctica real, deberá obtenerse mediante la institución o el entorno profesional habilitado que corresponda.';

  @override
  Widget build(BuildContext context) {
    if (!requiresWarning) return const SizedBox.shrink();
    final text = (warningText?.trim().isNotEmpty ?? false) ? warningText!.trim() : defaultText;
    return Card(
      child: ExpansionTile(
        leading: const Text('⚠️', style: TextStyle(fontSize: 18)),
        title: const Text(title),
        subtitle: const Text('Consultar información'),
        childrenPadding: const EdgeInsets.fromLTRB(16, 0, 16, 16),
        children: [Text(text)],
      ),
    );
  }
}
