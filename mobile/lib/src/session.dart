import 'package:flutter/material.dart';
import 'api.dart';
/// Estado de la cuenta: perfil, roles, estudiantes y estudiante activo.
class Session extends ChangeNotifier {
  Map<String, dynamic>? profile; List<String> roles = []; List<Map<String, dynamic>> students = []; List<Map<String, dynamic>> guardians = []; Map<String, dynamic>? prefs;
  String? activeId; bool loading = true; String? error;
  Map<String, dynamic>? get student => students.where((s) => s['id'] == activeId).firstOrNull ?? students.firstOrNull;
  bool get isStaff => roles.contains('owner') || roles.contains('employee');
  bool get isGuardian => roles.contains('guardian') || profile?['account_type'] == 'guardian';
  Future<void> load() async {
    loading = true; error = null; notifyListeners();
    try {
      final uid = db.auth.currentUser!.id;
      final r = await Future.wait<dynamic>([
        db.from('profiles').select().eq('id', uid).maybeSingle(), db.from('user_roles').select('role'),
        db.from('student_profiles').select().order('created_at'), db.from('guardian_relationships').select(), db.from('notification_prefs').select().maybeSingle(),
      ]);
      profile = r[0] as Map<String, dynamic>?; roles = (r[1] as List).map((x) => x['role'].toString()).toList();
      students = (r[2] as List).cast<Map<String, dynamic>>(); guardians = (r[3] as List).cast<Map<String, dynamic>>(); prefs = r[4] as Map<String, dynamic>?;
      if (students.isNotEmpty && !students.any((s) => s['id'] == activeId)) activeId = students.first['id'];
    } catch (e) { error = friendly(e); }
    loading = false; notifyListeners();
  }
  void select(String id) { activeId = id; notifyListeners(); }
}
final session = Session();
