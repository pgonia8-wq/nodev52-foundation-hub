# ADR-003 — Bases de datos y cifrado
Estado: PROPUESTO
- Servidor: PostgreSQL (Lovable Cloud) solo para identidad, entitlements, catálogo, sesiones activas, auditoría. SQL estándar, migraciones versionadas (portabilidad ADR-001).
- Local móvil (Flutter): SQLite con cifrado (SQLCipher vía `sqflite_sqlcipher` o `drift` + SQLCipher). Clave en Keystore (Android) / Keychain (iOS).
- Local web: IndexedDB cifrado con WebCrypto (AES-GCM); clave no exportable.
- Drive appDataFolder: paquetes cifrados AES-256-GCM + firma/HMAC, versionados.
- PENDIENTE TÉCNICO: recuperación de claves sin puerta trasera, titularidad lógica del expediente (RMDR-061).
