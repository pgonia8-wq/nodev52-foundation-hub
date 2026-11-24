**NODEV52 — Paquete documental integral**

*Índice, reglas de uso y control de versiones \| Versión 1.0 \| 24 de
noviembre de 2026*

# Propósito

Este paquete consolida el diseño funcional disponible de NODEV52 y lo
convierte en documentación de referencia para diseño, arquitectura,
coordinación y construcción mediante agentes de Lovable. Se entrega como
conjunto de documentos independientes y relacionados. No depende de que
un agente tenga acceso a conversaciones anteriores.

# Contenido del paquete

1.  Registro Maestro de Decisiones y Requisitos (RMDR).

2.  Documento Maestro del producto.

3.  Dossier del producto.

4.  Handoff técnico y operativo.

05–14. Diez documentos independientes de construcción, uno por fase.

Cada documento incluye propósito, alcance, dependencias, entregables,
criterios de aceptación, pruebas y condiciones de salida.

# Reglas de autoridad

El Documento Maestro y el RMDR son las fuentes de verdad. El Dossier
comunica el producto; no puede contradecir los documentos normativos. El
Handoff traduce las decisiones a instrucciones operativas. Los
documentos de fase implementan únicamente el alcance asignado. Si hay
contradicción, detener el trabajo, registrar la discrepancia y solicitar
resolución; nunca improvisar una modificación de producto.

# Estados documentales

APROBADO: decisión expresamente confirmada por el propietario.

DISEÑO PROPUESTO: solución de diseño elaborada para completar el
producto; requiere validación si cambia una regla esencial.

PENDIENTE TÉCNICO: decisión de implementación que debe resolverse en
arquitectura antes de construir el componente afectado.

NO DEFINIDO: información no disponible en el contexto documental; no
inventar.

# Advertencia de integridad

Este paquete consolida las decisiones disponibles en el contexto de
trabajo. Algunos detalles que el propietario indicó que ya estaban
definidos —por ejemplo, el detalle íntegro del currículo, contenidos,
seguridad y reglas de tutores— no aparecen reproducidos palabra por
palabra en el resumen disponible. Se registran como decisiones
previamente aprobadas y se exige incorporarlas desde su fuente vigente
antes de que un agente implemente esos módulos. No se inventan ni se
reemplazan por propuestas genéricas.

# Reglas para agentes Lovable

No empezar código antes de aprobar arquitectura, contratos y diseño
visual. No cambiar stack ni alcance unilateralmente. No usar datos
ficticios como si fueran reales. No marcar una tarea como terminada sin
pruebas y evidencias. No introducir Firebase, Supabase ni almacenamiento
remoto de chats como sustitución del diseño Local First. No enviar
claves al cliente ni al modelo. No subir secretos al repositorio. No
publicar ni desplegar en producción sin autorización explícita.

# Control de versiones

Versión: 1.0.

Fecha: 24-11-2026.

Propietario del producto: creador/administrador de NODEV52.

Estado: consolidación documental inicial; requiere revisión técnica de
arquitectura y completar anexos curriculares oficiales antes de
producción.

Cambio futuro: incrementar versión, registrar motivo, documentos
afectados, migración y compatibilidad.

# Orden de lectura

5.  Leer este índice.

6.  Leer RMDR completo.

7.  Leer Documento Maestro.

8.  Leer Handoff.

9.  Consultar Dossier para visión de producto.

10. Ejecutar fases en orden; cada fase requiere aceptación formal antes
    de habilitar la siguiente.
