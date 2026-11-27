import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import '../src/api.dart';

/// Shared curricular data; native Flutter drawing, no browser/WebView.
class PrimaryLesson extends StatefulWidget {
  final String subjectKey, studentId;
  final bool portuguese, disabled;
  final Map<String, dynamic> memory;
  final Future<void> Function() persist;
  final void Function(String) onTell;
  const PrimaryLesson({super.key, required this.subjectKey, required this.studentId, required this.memory, required this.persist, required this.onTell, this.portuguese = false, this.disabled = false});
  @override State<PrimaryLesson> createState() => _PrimaryLessonState();
}
class _PrimaryLessonState extends State<PrimaryLesson> {
  Map<String, dynamic>? lesson;
  List<dynamic> weeks = [], scene = [];
  String color = 'primary';
  final List<Map<String, dynamic>> history = [];
  @override void initState() { super.initState(); load(); }
  Future<void> load() async {
    final data = jsonDecode(await rootBundle.loadString('assets/early-primary-v1.json')) as Map;
    final regions = jsonDecode(await rootBundle.loadString('assets/patio-scene-v1.json')) as List;
    final key = widget.subjectKey.replaceAllMapped(RegExp(r'-(\d)$'), (m) => '-0${m[1]}');
    final paths = (data['paths'] as List).where((p) => p['subjectKey'] == key);
    if (!mounted || paths.isEmpty) return;
    setState(() { weeks = paths.first['weeks']; lesson = (weeks.first as Map).cast(); scene = regions; });
  }
  Map<String, dynamic> get state {
    final existing = widget.memory['visual'];
    return existing is Map && existing['lessonId'] == lesson?['id'] ? existing.cast() : {'lessonId': lesson?['id'], 'step': 0, 'colors': <String,dynamic>{}, 'selected': <String>[]};
  }
  Future<void> change(Map<String,dynamic> next, {bool saveUndo = true}) async {
    if (saveUndo) history.add(jsonDecode(jsonEncode(state)) as Map<String,dynamic>);
    widget.memory['visual'] = next; setState(() {}); await widget.persist();
  }
  Future<void> touch(String id) async {
    if (widget.disabled) return;
    final s = state; final activity = lesson?['activities'][s['step']];
    if (activity['kind'] == 'paint') {
      final colors = Map<String,dynamic>.from(s['colors']); if (color == 'erase') { colors.remove(id); } else { colors[id] = color; }
      await change({...s, 'colors': colors});
    } else if (activity['kind'] == 'select') {
      final selected = List<String>.from(s['selected']); selected.contains(id) ? selected.remove(id) : selected.add(id);
      await change({...s, 'selected': selected});
    }
  }
  @override Widget build(BuildContext context) {
    if (lesson == null) return const SizedBox.shrink();
    final s = state; final step = (s['step'] as int).clamp(0,2);
    final activity = lesson?['activities'][step] as Map;
    final prompt = activity[widget.portuguese ? 'promptPt' : 'prompt'] as String;
    final scheme = Theme.of(context).colorScheme;
    final palette = <String,Color>{'primary': scheme.primary, 'success': const Color(0xff279461), 'warning': const Color(0xfff2c445), 'destructive': scheme.error, 'chart-5': const Color(0xffe88061)};
    final satisfied = (activity['targets'] as List).every((t) => activity['kind'] == 'paint' ? s['colors'][t] != null : (s['selected'] as List).contains(t));
    return Padding(padding: const EdgeInsets.only(bottom:16), child: Column(crossAxisAlignment:CrossAxisAlignment.start, children:[
      Text(widget.portuguese ? 'Nosso quintal · ${step+1}/3' : 'Nuestro patio · ${step+1}/3', style: Theme.of(context).textTheme.titleLarge),
      Row(children:[Expanded(child:Text(prompt)), IconButton(tooltip:widget.portuguese ? 'Ouvir' : 'Escuchar consigna', icon:const Icon(Icons.volume_up), onPressed:() async { try { await playSpeech(widget.studentId,prompt); } catch (_) { if (context.mounted) ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content:Text('No se pudo reproducir la voz.'))); } })]),
      AspectRatio(aspectRatio:400/310, child: LayoutBuilder(builder:(context, box) {
        final painter = PatioPainter(scene, Map<String,dynamic>.from(s['colors']), List<String>.from(s['selected']), palette, scheme);
        return GestureDetector(onTapUp:(tap) { final p = Offset(tap.localPosition.dx*400/box.maxWidth, tap.localPosition.dy*310/box.maxHeight); for (final r in scene.reversed) { if ((r['shapes'] as List).any((shape) => painter.shapePath(shape as Map).contains(p))) { touch(r['id']); break; } } },
          child:Semantics(label:'Patio con casa, perro, árboles y pájaros', child:CustomPaint(painter:painter, size:Size.infinite)));
      })),
      if (activity['kind']=='paint') Wrap(spacing:4, children:[for(final entry in palette.entries) IconButton(tooltip:entry.key, isSelected:color==entry.key, onPressed:()=>setState(()=>color=entry.key), icon:Icon(Icons.circle,color:entry.value)), IconButton(tooltip:'Goma',onPressed:()=>setState(()=>color='erase'),icon:const Icon(Icons.auto_fix_normal))]),
      Wrap(spacing:8, runSpacing:8, children:[
        IconButton(tooltip:'Deshacer',onPressed:widget.disabled || history.isEmpty ? null : () { change(history.removeLast(),saveUndo:false); },icon:const Icon(Icons.undo)),
        IconButton(tooltip:'Reiniciar actividad',onPressed:widget.disabled ? null : ()=>change({...s,'colors':<String,dynamic>{},'selected':<String>[]}),icon:const Icon(Icons.restart_alt)),
        FilledButton.icon(icon:const Icon(Icons.arrow_forward), label:Text(activity['kind']=='oral' || step==2 ? (widget.portuguese ? 'Falar com o professor' : 'Hablar con el profesor') : 'Continuar'), onPressed:widget.disabled || (activity['kind']!='oral' && !satisfied) ? null : () { if(activity['kind']=='oral' || step==2) { widget.onTell(widget.portuguese ? 'Ajude-me a explicar a atividade visual.' : 'Ayúdame a explicar la actividad visual.'); } else { change({...s,'step':step+1,'selected':<String>[]}); } }),
      ]),
      ExpansionTile(title:Text(widget.portuguese ? 'Percurso de aprendizagem' : 'Recorrido de aprendizaje'), children:[for(final w in weeks.where((w)=>w['week']%4==1)) ListTile(title:Text('${w['unit']}. ${w['title']}'),subtitle:Text(w['goal']))]),
    ]));
  }
}
class PatioPainter extends CustomPainter {
  final List<dynamic> regions; final Map<String,dynamic> colors; final List<String> selected; final Map<String,Color> palette; final ColorScheme scheme;
  PatioPainter(this.regions,this.colors,this.selected,this.palette,this.scheme);
  Path shapePath(Map s) {
    double n(String key) => (s[key] as num?)?.toDouble() ?? 0;
    final path=Path();
    if(s['kind']=='ellipse') { path.addOval(Rect.fromCenter(center:Offset(n('x'),n('y')),width:n('rx')*2,height:n('ry')*2)); }
    else if(s['kind']=='rect') { path.addRect(Rect.fromLTWH(n('x'),n('y'),n('w'),n('h'))); }
    else { final points=s['points'] as List; for(var i=0;i<points.length;i+=2) { final x=(points[i] as num).toDouble(), y=(points[i+1] as num).toDouble(); if(i==0) {path.moveTo(x,y);} else {path.lineTo(x,y);} } path.close(); }
    return path;
  }
  @override void paint(Canvas canvas,Size size) {
    canvas.save(); canvas.scale(size.width/400,size.height/310);
    canvas.drawRect(const Rect.fromLTWH(0,0,400,310),Paint()..color=scheme.surface);
    canvas.drawRect(const Rect.fromLTWH(0,225,400,85),Paint()..color=palette['success']!.withValues(alpha:0.1));
    for(final r in regions) { for(final shape in r['shapes']) { final path=shapePath(shape as Map); canvas.drawPath(path,Paint()..color=palette[colors[r['id']]] ?? (selected.contains(r['id']) ? scheme.primaryContainer : scheme.surface)); canvas.drawPath(path,Paint()..color=scheme.onSurface..style=PaintingStyle.stroke..strokeWidth=selected.contains(r['id'])?4:2); } }
    for(final rect in [const Rect.fromLTWH(186,174,27,51),const Rect.fromLTWH(157,145,22,22),const Rect.fromLTWH(222,145,22,22)]) {canvas.drawRect(rect,Paint()..color=scheme.surface); canvas.drawRect(rect,Paint()..color=scheme.onSurface..style=PaintingStyle.stroke..strokeWidth=2);}
    canvas.drawCircle(const Offset(131,229),2,Paint()..color=scheme.onSurface);
    canvas.restore();
  }
  @override bool shouldRepaint(covariant PatioPainter oldDelegate)=>true;
}