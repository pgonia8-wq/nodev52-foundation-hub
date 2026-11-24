# ADR-002 — Repositorio único con carpetas por plataforma

Estado: PROPUESTO (decisión del propietario 24-11-2026; pendiente firma)

```text
/            Web React (TanStack Start) — app del estudiante/tutor
/admin       Panel privado React (aplicación separada, mismo repo) — por definir ubicación exacta
/mobile      Flutter Android/iOS (+ Kotlin nativo en android/)
/backend     Dominio y adaptadores portables (ADR-001)
/contracts   Contratos API y eventos versionados (fuente compartida)
/docs        Fundación, fases, ADRs
```
Ramas: `main` estable; trabajo por fase. Versionado semántico por paquete.
