import 'dart:io';
import 'package:audioplayers/audioplayers.dart';
import 'package:flutter/material.dart';
import 'package:path_provider/path_provider.dart';
import 'package:record/record.dart';
import '../src/api.dart';
import '../src/session.dart';

const brand = Color(0xFF3B6FF0); const brand2 = Color(0xFF7B5CF5);
void toast(BuildContext c, String m) => ScaffoldMessenger.of(c).showSnackBar(SnackBar(content: Text(m)));

class GradientButton extends StatelessWidget {
  const GradientButton({super.key, required this.label, this.onPressed, this.icon});
  final String label; final VoidCallback? onPressed; final IconData? icon;
  @override Widget build(BuildContext context) => Opacity(opacity: onPressed == null ? .5 : 1, child: DecoratedBox(
    decoration: BoxDecoration(gradient: const LinearGradient(colors: [brand, brand2]), borderRadius: BorderRadius.circular(18), boxShadow: [BoxShadow(color: brand.withValues(alpha: .25), blurRadius: 16, offset: const Offset(0, 6))]),
    child: Material(type: MaterialType.transparency, child: InkWell(borderRadius: BorderRadius.circular(18), onTap: onPressed, child: SizedBox(height: 52, child: Center(child: Row(mainAxisSize: MainAxisSize.min, children: [
      if (icon != null) ...[Icon(icon, color: Colors.white), const SizedBox(width: 8)],
      Text(label, style: const TextStyle(color: Colors.white, fontWeight: FontWeight.w600, fontSize: 16))])))))));
}

class Section extends StatelessWidget {
  const Section({super.key, required this.title, required this.children, this.icon, this.trailing});
  final String title; final List<Widget> children; final IconData? icon; final Widget? trailing;
  @override Widget build(BuildContext context) => Card(elevation: 0, color: Colors.white, margin: const EdgeInsets.only(bottom: 14), child: Padding(padding: const EdgeInsets.all(16), child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
    Row(children: [if (icon != null) ...[Icon(icon, color: brand), const SizedBox(width: 8)], Expanded(child: Semantics(header: true, child: Text(title, style: Theme.of(context).textTheme.titleMedium?.copyWith(fontWeight: FontWeight.w700)))), if (trailing != null) trailing!]),
    const SizedBox(height: 8), ...children])));
}

/// Selector del estudiante activo (tutores con varios menores).
class StudentPicker extends StatelessWidget {
  const StudentPicker({super.key});
  @override Widget build(BuildContext context) => ListenableBuilder(listenable: session, builder: (_, __) {
    if (session.students.length < 2) return const SizedBox.shrink();
    return Padding(padding: const EdgeInsets.only(bottom: 12), child: DropdownButtonFormField<String>(value: session.student?['id'], decoration: const InputDecoration(labelText: 'Estudiante'),
      items: [for (final s in session.students) DropdownMenuItem(value: s['id'] as String, child: Text(s['display_name']))], onChanged: (v) { if (v != null) session.select(v); }));
  });
}

class Empty extends StatelessWidget { const Empty(this.text, {super.key}); final String text;
  @override Widget build(BuildContext context) => Padding(padding: const EdgeInsets.all(24), child: Text(text, textAlign: TextAlign.center, style: TextStyle(color: Colors.grey.shade700))); }

/// El profesor lee en voz alta con el acento del país del estudiante.
final _player = AudioPlayer();
Future<void> playSpeech(String studentId, String text) async {
  final bytes = await speakText(studentId, text);
  final f = File('${(await getTemporaryDirectory()).path}/voz_${DateTime.now().millisecondsSinceEpoch}.wav'); await f.writeAsBytes(bytes);
  await _player.stop(); await _player.play(DeviceFileSource(f.path));
}
class SpeakButton extends StatefulWidget { const SpeakButton({super.key, required this.studentId, required this.text}); final String studentId, text; @override State<SpeakButton> createState() => _Speak(); }
class _Speak extends State<SpeakButton> { bool busy = false;
  @override Widget build(BuildContext context) => IconButton(tooltip: 'Escuchar', icon: busy ? const SizedBox(width: 18, height: 18, child: CircularProgressIndicator(strokeWidth: 2)) : const Icon(Icons.volume_up),
    onPressed: busy ? null : () async { setState(() => busy = true); try { await playSpeech(widget.studentId, widget.text); } catch (e) { if (context.mounted) toast(context, friendly(e)); } finally { if (mounted) setState(() => busy = false); } }); }

/// Responder con voz (opción accesible): graba WAV y lo transcribe en el idioma del país.
class MicButton extends StatefulWidget { const MicButton({super.key, required this.studentId, required this.onText}); final String studentId; final ValueChanged<String> onText; @override State<MicButton> createState() => _Mic(); }
class _Mic extends State<MicButton> { final rec = AudioRecorder(); bool recording = false, busy = false;
  @override void dispose() { rec.dispose(); super.dispose(); }
  @override Widget build(BuildContext context) => IconButton(tooltip: recording ? 'Detener y transcribir' : 'Responder con voz', color: recording ? Colors.red : null,
    icon: busy ? const SizedBox(width: 18, height: 18, child: CircularProgressIndicator(strokeWidth: 2)) : Icon(recording ? Icons.stop_circle : Icons.mic),
    onPressed: busy ? null : () async {
      try {
        if (!recording) {
          if (!await rec.hasPermission()) { if (context.mounted) toast(context, 'Permite el micrófono para responder con voz.'); return; }
          final path = '${(await getTemporaryDirectory()).path}/rec.wav';
          await rec.start(const RecordConfig(encoder: AudioEncoder.wav, sampleRate: 16000, numChannels: 1), path: path); setState(() => recording = true);
        } else {
          setState(() { recording = false; busy = true; }); final path = await rec.stop();
          if (path != null) widget.onText(await transcribeAudio(widget.studentId, await File(path).readAsBytes()));
        }
      } catch (e) { if (context.mounted) toast(context, friendly(e)); } finally { if (mounted) setState(() => busy = false); }
    }); }

/// Aviso de alcance desplegable (no es etiqueta visible ni bloquea).
class ScopeNotice extends StatelessWidget { const ScopeNotice({super.key, required this.text}); final String text;
  @override Widget build(BuildContext context) => ExpansionTile(tilePadding: EdgeInsets.zero, leading: const Icon(Icons.info_outline), title: const Text('Alcance formativo'), children: [Padding(padding: const EdgeInsets.only(bottom: 8), child: Text(text))]); }
