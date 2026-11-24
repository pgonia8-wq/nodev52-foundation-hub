# ADR-004 — Autenticación, hosting, observabilidad y despliegue
Estado: PROPUESTO
- Autenticación: Lovable Cloud Auth (correo/contraseña + Google). Roles en tabla protegida `user_roles` (estudiante, tutor, empleado, propietario). Panel con MFA. Acceso tras un adaptador `AuthPort` para poder migrar.
- Hosting web y servidor: Lovable (publicación solo con autorización del propietario).
- Móvil: builds Flutter firmados; distribución en tiendas solo con autorización.
- Observabilidad: logs estructurados del servidor + tabla de auditoría (AuditEvent). Métricas de aprendizaje, no solo de uso.
- Despliegue: ramas por fase; `main` estable; nada a producción sin aprobación.
- Ambientes: Lovable Cloud ofrece un entorno de datos; separar staging/producción requiere decisión (proyecto Cloud adicional o nube externa). BLOQUEO registrado.
