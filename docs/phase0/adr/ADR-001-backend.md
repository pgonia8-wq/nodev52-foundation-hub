# ADR-001 — Backend central en Lovable Cloud, portable

Estado: APROBADO por el propietario (24-11-2026). Lovable Cloud activado. Requisito: preparado para migrar a otro servidor cuando el propietario decida.

## Decisión
Los servicios centrales (identidad, suscripciones/entitlements, orquestador IA, sesiones activas, contenidos comunes, auditoría) se alojan en Lovable Cloud, diseñados para migrar a otra nube sin reescritura.

## Reglas de portabilidad
- Lógica de negocio en módulos de dominio puros (TypeScript) sin dependencias del proveedor.
- Acceso a datos/auth/almacenamiento solo vía interfaces (repositorios/adaptadores); un adaptador por proveedor.
- Esquema SQL estándar PostgreSQL, migraciones versionadas; sin funciones propietarias en la lógica.
- Contratos API versionados (v1) independientes de la infraestructura.
- Proveedor IA detrás de adaptador compatible con interfaz OpenAI (RMDR-045/046).
- Exportación completa de datos centrales documentada.

## Límites (RMDR-050/060)
- Expediente pedagógico y chats NO se guardan de forma permanente en la nube: viven en el dispositivo (cifrado) y en Google Drive appDataFolder del titular.
- La nube solo guarda lo necesario para servicios centrales y sesiones activas.

## Consecuencias
Arranque rápido; costo de mantener la capa de adaptadores. Migración futura = nuevo adaptador + migración de datos centrales.
