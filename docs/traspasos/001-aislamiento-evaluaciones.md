# NODEV52 · Cambio 001 — Evaluaciones locales por estudiante

Destino: proyecto principal de la VM, no publicado. Para evitar mezclar expedientes de hermanos, Web y Flutter usan `assessment:v2:<cuenta>:<estudiante>:<evaluación>` para cada borrador y resultado. El identificador se incluye dentro del contenido cifrado AES-GCM y se verifica al abrirlo. Mover un sobre a otra clave no lo reasigna. Si solo existe v1, se bloquea hasta verificar su pertenencia. No se borran registros.

Archivos: `src/lib/evaluation/local-client.ts`, `src/routes/_authenticated/informes.tsx`, `mobile/lib/src/local_assessment.dart`, `mobile/lib/screens/reports_screen.dart`, `src/test/local-assessment-delivery.test.ts`. Cambio en entrega, consulta de historial e informes. Casos de prueba: expediente de hermano, sobre intercambiado y bloqueo de legado v1.

- Backend: sin cambios de servidor o del protocolo submit/ACK.
- Supabase: sin SQL, RLS ni cambios remotos. No se aplicó 0031.
- Lovable: sin despliegue ni configuración modificada.

Validación: Node 22.23.5; TypeScript y 25 suites Vitest sin live, 123 pruebas aprobadas. Almacenamiento y transporte simulados. Flutter sin compilar en esta entrega. Los cinco originales se conservan en `/home/azureuser/nodev52-cambio-001-bcfdtH/` por ruta relativa. Al revertir código conservar sobres v2: el cliente anterior no los lee.

Pendiente: exportación y restauración por alumno con comprobantes, prueba de reintento sin recalificar y validación Flutter con su lockfile. No constituye cierre de fase.
