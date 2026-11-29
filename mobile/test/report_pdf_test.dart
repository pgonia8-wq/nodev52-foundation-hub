import 'dart:convert';
import 'package:flutter_test/flutter_test.dart';
import 'package:nodev52/src/report_pdf.dart';

void main() {
  test('creates a local PDF from synthetic report', () async {
    final bytes = await localReportPdf(
        'Matemática · Semanal\nEvidencia insuficiente: sin nota concluyente');
    expect(ascii.decode(bytes.take(5).toList()), '%PDF-');
    expect(bytes.length, greaterThan(500));
  });
}
