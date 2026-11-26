import 'dart:convert';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:uuid/uuid.dart';
import 'api.dart';
import 'vault.dart';

/// Cola Local First (mismo diseño que la web): el servidor solo recibe la huella; confirmado solo con ACK del mismo hash.
class OutboxItem { String id, scope, payloadHash, ciphertext, state; int seq, attempts, nextAttemptAt; String? lastError;
  OutboxItem(this.id, this.scope, this.seq, this.payloadHash, this.ciphertext, this.state, this.attempts, this.nextAttemptAt, [this.lastError]);
  factory OutboxItem.fromJson(Map j) => OutboxItem(j['id'], j['scope'], j['seq'], j['payloadHash'], j['ciphertext'] ?? '', j['state'], j['attempts'], j['nextAttemptAt'], j['lastError']);
  Map<String, dynamic> toJson() => {'id': id, 'scope': scope, 'seq': seq, 'payloadHash': payloadHash, 'ciphertext': ciphertext, 'state': state, 'attempts': attempts, 'nextAttemptAt': nextAttemptAt, if (lastError != null) 'lastError': lastError}; }

int backoff(int attempts) => [30 * 60000, (1 << attempts.clamp(0, 30)) * 1000].reduce((a, b) => a < b ? a : b);
Future<List<OutboxItem>> enqueue(List<OutboxItem> q, String scope, String ciphertext, int now) async {
  final seqs = q.where((i) => i.scope == scope).map((i) => i.seq);
  final seq = (seqs.isEmpty ? 0 : seqs.reduce((a, b) => a > b ? a : b)) + 1;
  final hash = await sha256Hex(ciphertext);
  if (q.any((i) => i.scope == scope && i.payloadHash == hash && i.state != 'confirmado')) return q;
  return [...q, OutboxItem('$scope:$seq', scope, seq, hash, ciphertext, 'pendiente', 0, now)];
}
typedef Put = Future<String> Function(OutboxItem item);
Future<List<OutboxItem>> flush(List<OutboxItem> q, Put put, int now) async {
  final out = <OutboxItem>[];
  for (final i in [...q]..sort((a, b) => a.seq.compareTo(b.seq))) {
    if (i.state == 'confirmado' || i.nextAttemptAt > now) { out.add(i); continue; }
    try { final hash = await put(i); if (hash != i.payloadHash) throw Exception('ACK sin integridad'); i..state = 'confirmado'..lastError = null; }
    catch (e) { i..attempts += 1..state = 'error'..nextAttemptAt = now + backoff(i.attempts)..lastError = e.toString(); }
    out.add(i);
  }
  return out;
}
String visibleStatus(List<OutboxItem> q) => q.any((i) => i.state == 'error') ? 'error' : q.any((i) => i.state != 'confirmado') ? 'pendiente' : 'confirmado';

class SyncService {
  static const _k = 'nodev52-outbox-v1';
  static Future<String> deviceId() async { final p = await SharedPreferences.getInstance(); var id = p.getString('nodev52-device-id'); if (id == null) { id = const Uuid().v4(); await p.setString('nodev52-device-id', id); } return id; }
  static Future<List<OutboxItem>> load() async { final p = await SharedPreferences.getInstance(); try { return (jsonDecode(p.getString(_k) ?? '[]') as List).map((e) => OutboxItem.fromJson(e as Map)).toList(); } catch (_) { return []; } }
  static Future<void> _save(List<OutboxItem> q) async {
    final keep = q.where((i) { if (i.state != 'confirmado') return true; final last = q.where((x) => x.scope == i.scope).reduce((a, b) => a.seq > b.seq ? a : b); return identical(last, i); })
      .map((i) => i.state == 'confirmado' ? (i..ciphertext = '') : i).toList();
    (await SharedPreferences.getInstance()).setString(_k, jsonEncode(keep.map((i) => i.toJson()).toList()));
  }
  static Put _target(String studentId) => (item) async {
    final r = await db.rpc('sync_ack_checkpoint', params: {'_student': studentId, '_device': await deviceId(), '_scope': item.scope, '_seq': item.seq, '_hash': item.payloadHash});
    return r.toString();
  };
  static Future<void> registerDevice(String studentId) async => db.rpc('sync_register_device', params: {'_student': studentId, '_device': await deviceId(), '_label': 'Android'});
  static Future<String> queueAndSync(String studentId, String scope, String ciphertext, bool online) async {
    var q = await enqueue(await load(), scope, ciphertext, DateTime.now().millisecondsSinceEpoch); await _save(q);
    if (online) { q = await flush(q, _target(studentId), DateTime.now().millisecondsSinceEpoch); await _save(q); }
    return visibleStatus(q);
  }
  static Future<String> retry(String studentId, {bool force = false}) async {
    var q = await load(); if (force) { for (final i in q) { i.nextAttemptAt = 0; } }
    q = await flush(q, _target(studentId), DateTime.now().millisecondsSinceEpoch); await _save(q); return visibleStatus(q);
  }
  static Future<String> status() async => visibleStatus(await load());
}
