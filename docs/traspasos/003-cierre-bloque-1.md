# 003 — Cierre técnico del bloque 1: respaldo de evaluaciones

Destino: /home/azureuser/nodev52. Complementa 001 y 002. Sin despliegue.

## Cambios locales
- mobile/lib/src/assessment_backup.dart: nuevo almacén y formato nodev52-assessments-1 compatible con la web. PBKDF2-SHA256 (310000), AES-GCM con cuenta y alumno autenticados. Conserva los sobres cifrados originales. Combina registros ausentes o idénticos, rechaza conflictos antes de un único rename por estudiante; operaciones serializadas en el isolate de la app.
- mobile/lib/src/local_assessment.dart: utiliza el mismo almacén para guardar y consultar. Lee sobres v2 anteriores; no asigna v1 a un alumno por suposición.
- mobile/lib/screens/study_screen.dart: exportación y restauración desde Mi estudio. La copia de tareas sigue separada. Se necesitan la contraseña de la copia y las claves originales de las evaluaciones. Importar no envía un ACK automáticamente.
- mobile/test/assessment_store_test.dart y tests/block1/browser.cjs: archivos reales en Flutter, IndexedDB real en Chromium y criptografía de ambos clientes.

## Backend, Supabase y Lovable
Backend: ningún archivo de servidor ni protocolo modificado. Supabase: ninguna operación remota; migración 0031 sin aplicar en esta entrega. Lovable: ningún despliegue, configuración ni publicación. Sin push. Solo datos sintéticos.

## Verificación y reproducción
Node 22.23.5: TypeScript sin emisión y Vitest sin live, 25 suites/123 pruebas. El reintento tras perder la respuesta ACK usa transporte simulado: mismo ticket sin recalificar. Flutter 3.41.9: pub get --enforce-lockfile, 9 pruebas aprobadas y bundle debug para linux-x64. SHA-256 del lock original sin cambios: 23b73dbe9dcd1e060aa420a601c81a1efe4a9c653bf6c596c7b1359de20e9238. Análisis con avisos; no es un APK ni una compilación iOS.

Desde la raíz con esos runtimes en PATH, exportar NODE_PATH=$HOME/block1-tools/node_modules, LD_LIBRARY_PATH=$HOME/block1-tools/libs/usr/lib/x86_64-linux-gnu y B1_EXCHANGE apuntando a un directorio temporal privado vacío. Ejecutar en orden:

1. `node tests/block1/browser.cjs`
2. `(cd mobile && flutter test --no-pub --reporter expanded)`
3. `node tests/block1/browser.cjs return`

Chromium probó rollback y exportó una copia. Flutter restauró, abrió la nota y el ticket, rechazó otro alumno y clave incorrecta, y exportó una evaluación propia que Chromium restauró y abrió. Repetición sin duplicados; conflicto sin sobrescritura parcial. Sin B1_EXCHANGE se omite el caso cruzado Flutter. Para el bundle añadir $HOME/block1-tools/libs/usr/lib/llvm-18/bin a PATH y ejecutar `flutter build bundle --no-pub --debug --target-platform linux-x64` desde mobile.

## Reversión y límites
Restaurar src/local_assessment.dart y screens/study_screen.dart desde ~/nodev52-pre-003/mobile/lib al directorio mobile/lib. Retirar assessment_backup.dart y las dos pruebas nuevas. Antes de revertir, exportar y conservar evaluaciones: el cliente anterior no lee el almacén consolidado. No borrar expedientes. Quedan para etapas posteriores las pruebas físicas, el selector/compartir del SO y la integración remota. No incluye respaldo automático en Drive/iCloud ni cierra toda la Fase 6.
