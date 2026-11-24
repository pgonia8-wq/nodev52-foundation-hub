# Módulo legal multipaís (infraestructura)

Fuente: `docs/foundation/ESPECIFICACION_LEGAL_MULTIPAIS.md`. No contiene textos jurídicos: el contenido llega tras la revisión jurídica de cada país.

## Modelo de datos
- `legal_documents`: país × tipo × idioma × versión, con tipo de aceptación (contrato, consentimiento de datos, autorización opcional, permiso de función, solo información), público (todos / adulto / tutor / menor), obligatorio, vigencia y estado (`draft` → `pending_legal_review` → `approved` → `retired`). La app solo lee los aprobados; nadie los edita desde la app.
- `legal_acceptances`: solo se agregan registros. Guarda la versión exacta, usuario, país, fecha y hora, finalidad, titular (propio o tutor por un menor) y si acepta o revoca. Revocar = nueva fila `accepted=false`, así el historial se conserva.
- `record_legal_decision(doc, aceptado, estudiante?)`: solo documentos aprobados y vigentes; por un menor, solo su tutor activo; audita cada decisión.
- `legal_readiness(país)`: lista los documentos obligatorios sin versión aprobada y vigente. Producción no se activa con ningún faltante.

## Reglas de presentación
- Cada documento se acepta por separado, nunca con una aceptación global.
- Un país nunca usa los documentos de otro (las consultas siempre filtran por país).
- Un menor no completa el flujo sin tutor (ya exigido en el alta, Fase 1).

## Matriz cargada
15 tipos × 6 países, versión `v0`, estado `pending_legal_review`, sin texto. Brasil en pt-BR.

## Pendiente de validación jurídica (por país)
- Todos los textos.
- Datos de la entidad responsable, domicilios, registros y autoridades.
- Plazos legales, derechos de los titulares, procedimiento de reclamaciones.
- Qué documentos aplican en cada país (por ejemplo, aviso de privacidad simplificado/integral) y cuáles son obligatorios.
- Edades de consentimiento propias del menor, si las hay.
- Reglas de conservación y transferencias internacionales.

## Deuda conocida
- El alta actual guarda una aceptación genérica de "términos v1"; se reemplaza por aceptaciones separadas cuando haya documentos aprobados.
