import 'package:flutter/material.dart';

void main() => runApp(const Nodev52App());

class Nodev52App extends StatelessWidget {
  const Nodev52App({super.key});
  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'NODEV52',
      theme: ThemeData(
        colorSchemeSeed: const Color(0xFF3B6FF0),
        scaffoldBackgroundColor: const Color(0xFFF5F7FB),
        useMaterial3: true,
      ),
      home: const Scaffold(body: Center(child: Text('NODEV52 — Fase 0'))),
    );
  }
}
