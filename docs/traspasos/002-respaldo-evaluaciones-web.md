# Cambio 002 — Respaldo de evaluaciones Web (local VM)

En Mi estudio se añade un archivo separado `.nodev52-eval` para borradores, resultados y tickets guardados en assessment:v2. La copia de tareas v1 no cambia. Conserva tanto la contraseña del archivo como las claves originales de las evaluaciones. No hay recuperación por el servidor. La copia no incluye registros antiguos sin estudiante vinculado.

Formato nodev52-assessments-1: JSON con salt, iv, ciphertext en base64. PBKDF2-SHA256 (310000 iteraciones), AES-256-GCM, AAD UTF-8 formato:cuenta:estudiante. Contenido: mapa de claves v2 a sobres cifrados originales. Exportación limitada al prefijo del alumno. Importación IndexedDB en una transacción: insertar faltantes, aceptar idénticos, abortar ante diferencias. Sin reenvío automático al importar; el siguiente intento de entrega usa el ticket guardado.

Archivos: src/lib/clients/{vault,assessment-backup}.ts, src/routes/_authenticated/estudio.tsx, src/test/local-assessment-delivery.test.ts.

Validación: TypeScript sin emisión y Vitest sin live (25 suites, 123 pruebas). Se amplió un caso existente: pérdida de respuesta ACK, exportación, vaciado, rechazo de otro alumno/clave incorrecta, restauración individual y reintento sin nueva corrección. Criptografía real, almacenamiento y transporte simulados. No demuestra IndexedDB real, descarga en navegador, restauración física ni compatibilidad Flutter. No se generó APK.

Backend: sin cambios en código servidor ni protocolo. Supabase: ninguna migración ni operación remota. Lovable: sin cambios remotos ni despliegue. Solo fuentes web en la VM. Reversión: restaurar los tres archivos previos desde ~/nodev52-pre-002 y retirar src/lib/clients/assessment-backup.ts. Conservar copias de alumnos. Pendientes: paridad Flutter, pruebas de conflicto/rollback en IndexedDB y compatibilidad cruzada. Bloque 1 abierto.
