# 004 — Verificación remota previa a 0031
2026-11-28 07:06 UTC. Estado: indeterminado; no aplicar todavía.

## Backend (VM)
Solo lectura del proyecto salvo este informe. Migración drizzle/migrations/0031_local_first_assessment.sql, SHA-256 77ba6cbf2e27675de0663fb736ed64427baf30eb19e2b2250ecae4b9d3bff7cb. No se encontraron psql ni supabase en el PATH ni una conexión SQL en la configuración inspeccionada.

## Supabase
No se ejecutó SQL remoto ni se leyeron filas. Con la clave publicable configurada y desde la VM, todos los GET al host configurado devolvieron 403: /auth/v1/health, /rest/v1/, y /rest/v1/assessments con limit=0 seleccionando id (control), lf_hash y lf_seq. No se invocó la RPC. El control también fue denegado: no inferir presencia ni ausencia de columnas. La función prevista es privada (service_role); no probarla como anónimo para certificar su ausencia.

## Lovable
Ambas URL del entorno apuntan al mismo host prod.lovable.cloud. No se desplegó ni se cambiaron secretos, permisos ni configuración. No se determinó qué capa devolvió el 403.

## Siguiente acción
Usar acceso del propietario al editor SQL del proyecto vinculado para inspeccionar catálogos (columnas, índice assessment_lf_seq, CHECK lf_no_new_result, función lf_assessment_ack(uuid,text,text), sus permisos y los de assessment_evidence). Solo después contrastar las definiciones con el SQL versionado, coordinar API y secreto de firma y probar con datos sintéticos. La migración no es reejecutable tal cual. No usar claves públicas para administrar ni desactivar RLS. Reversión: no hay cambios operativos que revertir.
