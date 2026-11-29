import 'dart:typed_data';
import 'package:pdf/widgets.dart' as pw;

Future<Uint8List> localReportPdf(String summary) async {
  final doc = pw.Document();
  doc.addPage(pw.MultiPage(
      header: (_) =>
          pw.Header(level: 0, text: 'NODEV52 | Informe de evaluación'),
      footer: (_) => pw.Text(
          'Informe privado de apoyo extracurricular. Sin validez oficial.'),
      build: (_) => [
            for (final line in summary.split('\n'))
              pw.Paragraph(
                  text: line.replaceAll('→', ' / ').replaceAll('—', 'sin nota'))
          ]));
  return doc.save();
}
