# Integraciones de agentes NODEV52

## Implementación
- MCP con SDK oficial, OAuth y verificación de `client_id`; endpoint `/api/public/mcp` y metadata `/api/public/.well-known/oauth-protected-resource` generados por el plugin.
- `get_my_account`: nombre, país, idioma, tipo y estado de registro de la cuenta verificada.
- `list_my_students`: perfiles creados por esa cuenta, paginados de 50 en 50; sin fecha de nacimiento, calificaciones, conversaciones ni tareas locales.
- Acceso con cliente de la cuenta y políticas vigentes, sin claves administrativas ni relajación de permisos.
- Consentimiento con scopes de identidad, destino del agente, aprobación/rechazo, estados de error y retorno conservado para contraseña, registro y Google mediante su integración existente.
- WebMCP en la consola: `read_admin_view` (métricas visibles y áreas permitidas), `open_admin_area` (navegación autorizada). Sin exportaciones, cambios de notas, pagos, borrados ni modificaciones de permisos.

## Servicios
Lovable Cloud y autenticación tradicional ya estaban presentes. Se activó el servidor OAuth y registro dinámico de clientes. La firma asimétrica ya estaba activa: no se rotaron claves. No se habilitó otro backend, proveedor de login ni servicio de datos. Visibilidad privada preservada; app no publicada.

## Verificación 26-nov-2026
- Catálogo MCP extraído: dos herramientas.
- 99 pruebas aprobadas; siete pruebas opt-in no ejecutadas.
- Compilación automática correcta.
- Metadata HTTP 200; MCP sin autenticación HTTP 401 y challenge con ruta metadata correcta.
- MCP rechaza una sesión ordinaria: HTTP 401; no sustituye el consentimiento OAuth.
- Redirección sin sesión conserva `authorization_id`; ausencia de ID y solicitud inválida presentan error legible.
- Identidad de cuenta de prueba confirmada por `getUser()` durante prueba de navegador.
- Registro dinámico y creación de una autorización reales funcionan (201 y 302).
- Consulta de consentimiento real desde localhost rechazada por el proveedor: `unauthorized request origin`. No se modificó la protección de origen ni se falsificó el origen. Debe verificarse desde el sitio canónico cuando se publique.

## Pendientes verificables
Aprobación/rechazo real, retorno ya autorizado, errores al decidir, intercambio del código y llamadas con token OAuth desde origen autorizado. Registro WebMCP con navegador compatible y sesión administrativa MFA (limitación previa G7). Inicio/registro/Google completos en entorno hospedado. No hay afirmación de conexión externa operativa hasta publicación y esas pruebas.

WebMCP Tools fue la guía empleada para las herramientas del navegador. El servidor MCP no puede leer almacenamiento local: no se movió contenido cifrado a Cloud para hacerlo accesible.