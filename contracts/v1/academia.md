# Academia — contrato v1

Dominio independiente del proveedor; adaptador actual: SQL estándar + cliente autenticado.

## Selección académica

`setSelection(studentId, subjectKey, selected): Promise<void>`

- Sujeto: titular del estudiante o tutor activo autenticado.
- Alta: materia publicada del mismo nivel, por identificador estable; idempotente.
- Baja: conserva historia de auditoría; no cancela pagos.
- No crea/edita entitlements, precios, planes ni sesiones IA.

## Editorial

Todas las escrituras verifican rol owner/employee y MFA aal2.

- `academic_transition(id,status,note)` mantiene transiciones y reemplazo atómico de versión publicada.
- `academic_new_version(id,name,note)` crea borrador incremental y copia dependencias; sirve también para recuperación de versión anterior.
- `academic_save_alias(subject,country,locale,label)` mantiene denominaciones separadas por país/idioma y revisión auditada.
- `academic_source_form(fields)` guarda fuente con título, enlace, organismo, licencia, país documentado, consulta y revisión; campos no definidos permanecen vacíos.
- `academic_reference_form(fields)` vincula/desvincula fuente y país explícito sin atribución extranjera.

Lecturas de catálogo y referencias paginadas; nombres publicados permanecen canónicos. Localización no cambia nivel, año, matrícula ni derechos. Sin endpoints HTTP nuevos ni cambios de contrato del profesor IA.