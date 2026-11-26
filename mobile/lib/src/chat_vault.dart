import 'package:cryptography/cryptography.dart';
import 'dart:convert';
import 'vault.dart';
/// Conversación del aula por materia, cifrada solo en el dispositivo (nunca en la nube).
class ChatRecord { String? sessionId; String? pending; List<Map<String, String>> turns; Map<String, dynamic> memory;
  ChatRecord(this.sessionId, this.pending, this.turns, this.memory);
  factory ChatRecord.empty() => ChatRecord(null, null, [], {'objective': '', 'lastTopic': '', 'completedActivities': 0, 'updatedAt': null});
  factory ChatRecord.fromJson(Map j) => ChatRecord(j['sessionId'], j['pending'], (j['turns'] as List? ?? []).map((t) => (t as Map).cast<String, String>()).toList(), (j['memory'] as Map?)?.cast<String, dynamic>() ?? ChatRecord.empty().memory);
  Map<String, dynamic> toJson() => {'version': 1, 'sessionId': sessionId, 'pending': pending, 'turns': turns, 'memory': memory}; }
class OpenChat { final SecretKey key; final String salt; ChatRecord record; OpenChat(this.key, this.salt, this.record); }
Future<OpenChat> openChat(String scope, String password) async {
  final env = await Envelopes.read('chat:$scope');
  final salt = env?['salt'] as String? ?? base64.encode(randomBytes(16));
  final key = await deriveVaultKey(password, base64.decode(salt));
  return OpenChat(key, salt, env == null ? ChatRecord.empty() : ChatRecord.fromJson(await decryptJson(env, key) as Map));
}
Future<void> saveChat(String scope, OpenChat c) async => Envelopes.write('chat:$scope', await encryptJson(c.record.toJson(), c.key, c.salt));
