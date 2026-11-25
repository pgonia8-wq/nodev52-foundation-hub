# Revisión de fuentes, búsqueda y registro — 25 noviembre 2026

## Reglas aplicadas
- La fuente nacional corresponde al país del estudiante; sin referencia específica documentada, no se muestra una fuente de otro país.
- El nombre buscado se filtra dentro del nivel educativo del estudiante y mantiene su año primero.
- Elegir estudiante/tutor por error no bloquea un registro sin estudiantes. Un menor no puede crear su propio perfil; cuentas con estudiantes/vínculos existentes no cambian de tipo.
- El propietario pidió no incorporar suscripciones si no pertenecen a Fase 02. El documento de Fase 02 no las incluye; no se añadieron precios, planes ni cobros.

## Superficies revisadas por lectura de código o ejecución
- `/materias`: catálogo real, búsqueda con lupa, fuentes desplegables filtradas por país y sin sustitución. Recorrido ejecutado con cuenta de prueba, nivel primaria, año 4 y Chile.
- `backend/curriculum/reference-library.ts`: contexto documental nacional; corregido el retorno de fuentes extranjeras/internacionales como nacionales. Los originales y la auditoría completa permanecen intactos.
- Preparadores documentales e importador histórico universitario: conservan procedencia documental, no son presentaciones nacionales ni asignan país a estudiantes. El puntero antiguo se marca como obsoleto y deja de determinar las fuentes mostradas.
- `/onboarding`: permite volver a corregir tipo antes del perfil de estudiante; ejecutados rechazo de edad menor y cambio a tutor.
- `/cuenta`: acceso para completar/corregir perfiles sin estudiante; ejecutados alta de menor desde tutor y lectura posterior.
- Registro email/Google (`/auth`), recuperación de contraseña y layout autenticado: revisados por lectura; no escriben el tipo de cuenta. No se modificaron proveedores, permisos ni configuración de autenticación.
- Funciones de registro: `complete_onboarding`, `lock_account_type`, ambas versiones de `create_self_student` y `create_minor_student`. La corrección se permite antes del alta; nuevas validaciones al insertar aseguran el tipo y finalizan el registro adulto después del alta, no antes.
- Tutores: `add_co_guardian`, `revoke_guardianship`, `enforce_max_guardians` y `is_active_guardian` revisadas; no cambian tipos de cuenta, fuentes ni búsqueda. Sin cambios en sus facultades.
- `sync_majority` y su trabajo programado: solo cambian el estado de minoría de edad; no asignan tipo ni fuente. Sin cambios.
- Suscripciones existentes: `/cuenta`, `getMyEntitlements`, `has_subject_entitlement`; solo se inspeccionó su estado. Sin cambios de vigencia, pagos, derechos o cobros.
- Inicio, aula, clase, evaluación, informe, sincronización y panel de Fase 0: leídos; siguen siendo ejemplos, no atribuyen fuentes nacionales ni registran cuentas. Se preservaron sus datos de ejemplo. El rótulo de ejemplo se desactiva únicamente en el catálogo real.
- Flutter: `main.dart` y `widgets/scope_notice.dart` leídos; solo base y aviso formativo, sin registro, búsqueda ni fuentes nacionales todavía. No se añadió funcionalidad móvil ajena al alcance.

## Datos y pruebas
- 459 materias siguen publicadas.
- Las 66 materias escolares conservan referencias explícitas para los seis países: 66 enlaces nacionales por país. Las referencias internacionales/multipaís siguen conservadas, sin inventar país nacional.
- Los enlaces únicos antiguos de las 163 nuevas materias se retiraron como atribución nacional; se conservan en la relación múltiple de procedencia. Ningún documento original se modificó.
- 29 pruebas pasan: búsqueda por nombre/acentos, nivel/año, país explícito, biblioteca documental, edades y dos pruebas con sesión real de cuenta desechable.
- Pruebas reales: rechazo de autorregistro menor, corrección a tutor, alta de menor, bloqueo de cambio tras el alta, permanencia del rol tutor y fuentes mexicanas sin sustitución argentina.
- Navegador: recorrido completo con otra cuenta desechable, fuentes chilenas sin Argentina, búsqueda sin acentos, sin resultados, limpiar, escritorio y 360×627; sin errores de ejecución y sin desbordamiento horizontal.
- Intento inicial de prueba SQL directa no pudo ejecutar funciones de registro por restricciones del usuario del sandbox; se reemplazó por pruebas de integración que usan la sesión autenticada y RPC reales. No se ampliaron permisos para probar.

No se modificaron cuentas reales terminadas, pagos, consentimientos históricos ni registros liquidados. No se publicó el sitio.