# 010 · Evaluación e informes PDF Local First

## Backend (cambios locales en VM)
`backend/evaluation/review.ts`, `backend/evaluation/scoring.ts` y `src/lib/evaluation/engine.server.ts`: ambas lecturas usan una sola configuración resuelta; se consideran modelo o deployment efectivos. El resultado en el paquete local firmado incluye modalidad, destinos y acuerdo. No se modifica la rúbrica ni la fórmula. Una corrección incompleta, duplicada o inválida se rechaza sin convertir omisiones en ceros. Destinos distintos no certifican arquitecturas independientes. Históricos sin procedencia no se reconstruyen por inferencia.

## Clientes
`src/routes/_authenticated/informes.tsx`, `src/lib/evaluation/report-pdf.ts`, `mobile/lib/screens/reports_screen.dart`, `mobile/lib/src/report_pdf.dart`. PDF generado en dispositivo para un estudiante y materia por acción explícita; se advierte que el archivo compartido no está cifrado. Incluye nota o insuficiencia, período, rúbrica, evidencias por competencia, repaso, evolución disponible y modalidad de corrección. No incluye chats ni respuestas. La página conserva la consulta de metadatos autorizados y la compatibilidad histórica; no se promete navegación totalmente offline. Dependencias y locks: jsPDF 4.2.1, Dart pdf 3.12.0, image 4.8.0 fijada por incompatibilidad de 4.11.0 con archive 4.0.9.

## Supabase
Sin migraciones, nuevas escrituras de notas ni conexiones a la instancia remota.

## Lovable
Sin cambios remotos, push ni despliegue.

## Verificación local
`src/test/grading-report.test.ts`, `mobile/test/report_pdf_test.dart`. Node 22: tsc --noEmit, vite build y Vitest sin suites live: 127 pruebas/27 suites. Flutter 3.41.9: 10 pruebas con B1_EXCHANGE y fixture sintético existente; bundle debug linux-x64. No APK, dispositivos, llamadas de IA ni calibración humana. Pendientes: revisión visual de exportación y nombres con caracteres fuera del alfabeto latino, calibración ciega de rúbricas.

## Reversión
Restaurar conjuntamente los archivos indicados, pruebas, manifiestos y lockfiles desde una versión anterior al bloque y reinstalar con lockfiles. No se requiere rollback SQL. No borrar expedientes: el campo review es aditivo y opcional.
