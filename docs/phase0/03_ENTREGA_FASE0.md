# Entrega Fase 0 — estado para revisión (puerta G0)
## Archivos creados/modificados
docs/foundation/*, docs/phase0/* (inspección, sistema visual, ADR-001..004), contracts/v1/*, mobile/*, backend/README.md, src/styles.css, src/routes/__root.tsx, src/routes/{index,materias,aula,clase,evaluacion,informe,sincronizacion,panel}.tsx, src/components/proto/AppShell.tsx, src/test/contracts.test.ts, roadmap.md, AGENTS.md.
## Pruebas
- Build web: OK. Vitest: 3/3 (incluye reglas "sin nota sin evidencia" y "sin sincronizado sin confirmación").
- 8 prototipos abren con 200 y sin errores en celular (390 px).
- Escaneo de secretos: sin hallazgos.
## Requisitos cubiertos
Tareas 1–6 de Fase 0 (prototipos, ADRs, contratos, estructura, sistema visual).
## Bloqueos / riesgos
- Ambientes dev/staging/prod aislados: Lovable Cloud da un entorno; decisión pendiente.
- Compilación Flutter no verificada aquí (sin SDK en este entorno).
- RMDR-061 (claves/titularidad) sigue PENDIENTE TÉCNICO.
- Anexos de currículo/seguridad/tutores no recibidos.
## Cambios de alcance: cero.
