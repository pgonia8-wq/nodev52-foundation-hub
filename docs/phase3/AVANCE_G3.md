# Fase 03 — Avance de construcción (25-nov-2026)

## Entregado
- Política comercial v1.0 conservada en `docs/foundation/12_POLITICA_COMERCIAL.md`; 36 tarifas finales (6 países × 6 intensidades) cargadas como publicadas, con historial inicial.
- Gestión de tarifas (`/tarifas`, desde `/panel`): solo personal con MFA; borradores, publicación, disponibilidad, vigencia programada, historial con precio anterior/nuevo, responsable y fecha. Tarifas publicadas inmutables: cada cambio es una nueva versión.
- Apps consultan `tariff_current` al backend; ningún precio comercial en código de cliente.
- Programa por estudiante y materia (`study_plan_save`), validado en servidor; total mensual = suma de materias, sin descuentos, IA incluida.
- `subscription_contracts`: precio aceptado inmutable, solo escribible por un futuro adaptador de pagos verificado.
- `/estudio`: biblioteca personal, programas, total, progreso sin notas ficticias, tareas/calendario/historial cifrados (AES-GCM, PBKDF2) solo en el dispositivo, avisos locales, estado sin conexión, cuatro experiencias por etapa.
- Flutter: inicio de sesión persistente, programas, precios del backend, tareas cifradas con clave en Keychain/Keystore, estado sin conexión; prueba unitaria de precios.

## Pruebas
- 57 Vitest aprobadas (7 nuevas: total MX 3×799=2.397, moneda, disponibilidad, USD SV, intensidades, etapas, cifrado).
- Playwright 360px: registro adulto MX → 2 materias → programa Intermedio → total 1598,00 MXN tras recarga → tarea cifrada persistente tras recarga; sin errores de página.

## Pendiente / bloqueado
- Cobros de prueba: el formulario del proveedor se canceló; sin contratación en línea ni acceso pagado.
- Flutter sin SDK en este entorno: no compilado ni probado en Android/iOS; faltan carpetas nativas generadas (`flutter create .`) y pruebas en dispositivos, rotación y reinstalación.
- Aulas, enseñanza IA, evaluación y sincronización con nube: fases G4–G6.
- Auditoría completa de accesibilidad con lectores de pantalla reales; subtítulos dependen de contenido multimedia de G4.
- Aprobación G3 del propietario.
