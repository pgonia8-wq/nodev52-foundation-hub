import 'package:flutter/material.dart';
import '../src/api.dart';
import '../src/pricing.dart';

class ManualPayment extends StatefulWidget {
  final String student, country;
  final List<String> subjects;
  const ManualPayment(this.student, this.country, this.subjects, {super.key});
  @override
  State<ManualPayment> createState() => _Manual();
}

class _Manual extends State<ManualPayment> {
  List<Map<String, dynamic>> methods = [], orders = [];
  String? method, err;
  String program = 'basic';
  bool busy = true;
  @override
  void initState() {
    super.initState();
    load();
  }

  Future<void> load() async {
    try {
      final ps =
          await db.rpc('payment_options', params: {'_country': widget.country});
      final os = await db
          .from('checkout_orders')
          .select(
              'id,status,total_minor,manual_instructions,provider_mode,provider_kind')
          .eq('student_id', widget.student)
          .not('manual_instructions', 'is', null)
          .order('created_at', ascending: false)
          .limit(30);
      if (!mounted) return;
      setState(() {
        orders = os;
        methods = List<Map<String, dynamic>>.from(ps)
            .where((p) =>
                p['kind'] == 'cash' ||
                (p['kind'] == 'spei' && widget.country == 'MX'))
            .toList();
        method = methods.any((p) => p['id'] == method)
            ? method
            : methods.firstOrNull?['id'];
      });
    } catch (e) {
      if (mounted) setState(() => err = friendly(e));
    } finally {
      if (mounted) setState(() => busy = false);
    }
  }

  Future<void> create() async {
    setState(() {
      busy = true;
      err = null;
    });
    try {
      await db.rpc('manual_order', params: {
        '_student': widget.student,
        '_provider': method,
        '_program': program,
        '_subjects': widget.subjects
      });
      await load();
    } catch (e) {
      if (mounted)
        setState(() {
          busy = false;
          err = friendly(e);
        });
    }
  }

  @override
  Widget build(BuildContext context) => Scaffold(
      appBar: AppBar(title: const Text('Transferencia o efectivo')),
      body: ListView(padding: const EdgeInsets.all(16), children: [
        Text('Materias seleccionadas: ${widget.subjects.join(', ')}'),
        DropdownButton<String>(
            isExpanded: true,
            value: program,
            items: programLabels.entries
                .map(
                    (e) => DropdownMenuItem(value: e.key, child: Text(e.value)))
                .toList(),
            onChanged: busy ? null : (v) => setState(() => program = v!)),
        DropdownButton<String>(
            isExpanded: true,
            value: method,
            hint: const Text('Sin método con confirmación automática'),
            items: methods
                .map((p) => DropdownMenuItem(
                    value: p['id'] as String,
                    child: Text('${p['name']} · ${p['mode']}')))
                .toList(),
            onChanged: busy ? null : (v) => setState(() => method = v)),
        ElevatedButton(
            onPressed: busy || method == null || widget.subjects.isEmpty
                ? null
                : create,
            child: const Text(
                'Obtener importe e instrucciones (no realiza un cargo)')),
        TextButton(
            onPressed: busy ? null : load,
            child: const Text('Actualizar órdenes')),
        if (err != null) Text(err!),
        for (final o in orders)
          Card(
              child: Padding(
                  padding: const EdgeInsets.all(12),
                  child: SelectableText(
                      '${o['provider_mode'] == 'test' ? 'PRUEBA: no pagues. ' : ''}${o['status']} · ${money(widget.country, o['total_minor'])}\nReferencia: ${o['id']}\n${o['manual_instructions']}')))
      ]));
}
