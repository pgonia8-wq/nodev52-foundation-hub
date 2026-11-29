# 013 — Localización del acceso web (RMDR-014 / F9)
Antes: evidencia 012, registro español y lang=en tanto en pt-BR como es-AR. Después: negociación por preferencia del navegador, HTML inicial y etiquetas del acceso en pt-BR o es. Otras rutas no se marcan como portuguesas si no se tradujeron.

Archivos: src/routes/{__root,auth,reset-password}.tsx; src/lib/{access-language,access-copy}.ts; tests/phase9/access-language.cjs; docs/phase9/evidence/013/chromium.log.

Validación: TypeScript y build aprobados. Chromium en dos idiomas: SSR, registro, confirmación simulada, recuperación, pantalla nueva contraseña y lang correcto. Ejecutar desde ~/g9-013/app con PATH de Node 22, NODE_PATH=~/block1-tools/node_modules, LD_LIBRARY_PATH=~/block1-tools/libs/usr/lib/x86_64-linux-gnu y FONTCONFIG_FILE del ensayo 012: node ~/nodev52/tests/phase9/access-language.cjs. No valida envío de correo, todo el producto ni Flutter.

Backend: sin cambios de dominio/API; el renderizado web en servidor sí negocia idioma. Supabase: sin cambios ni consultas remotas. Lovable: sin despliegue ni push. Reversión: recuperar las tres rutas desde ~/nodev52-backups/013 y retirar los dos módulos nuevos y su prueba, respetando ediciones posteriores. No hay migración.
