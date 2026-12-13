# Elegir el próximo paso

Empezá por intención y permiso efectivo, incluso al invocar el harness manualmente. «Evaluá» permite diagnosticar. Cumplí las lecturas y verificaciones obligatorias del proyecto.

| Si el usuario… | Entrá por… | Devolvé… |
| --- | --- | --- |
| pregunta por un hecho concreto | la fuente mínima que lo demuestra | respuesta y evidencia. Terminá ahí, sin entrevista ni ediciones |
| quiere guardar una idea | la necesidad y su origen | una nota revisable, sin crear un proyecto por defecto |
| explora una necesidad ambigua | descubrimiento | una pregunta que cambie la decisión |
| quiere consolidar acuerdos | [continuidad](continuity.md) | bloque Markdown revisable o diferencias propuestas por archivo |
| retoma o cambia de herramienta | [continuidad](continuity.md) | acuerdo vigente, realidad observada y próximo paso |
| informa un fallo | [corrección](checks.md) | reproducción o dato que falta para distinguir causas |
| define una interfaz o pide construir | [estándares](standards.md) y [controles](checks.md) | contrato verificable y, dentro del permiso, cambio probado |
| evalúa una operación sensible | [controles](checks.md) antes de actuar | condiciones, brechas y recuperación |

Si coinciden varias señales, protegé primero la acción de mayor consecuencia. Recalculá la ruta cuando aparezca evidencia. La duración estimada por sí sola no mide el riesgo.

## Mapa por iniciativa

Una iniciativa agrupa trabajo con objetivo propio. Puede tener entregas verticales independientes. Una tarea puntual puede quedarse en el proyecto. Elegí la etapa donde una respuesta reduciría más incertidumbre o riesgo, explicá brevemente por qué y señalá qué prueba permitiría seguir. Son criterios de trabajo experimentales, sujetos a los controles locales.

| Etapa | Evidencia útil para avanzar | Cuándo volver |
| --- | --- | --- |
| 0 Encuadre | objetivo, alcance, permisos, fuentes y base reproducible para la acción | cambió el entorno o falta acceso |
| 1 Descubrimiento | destinatario, resultado, ejemplo y exclusiones reconocidos | dos interpretaciones producirían conductas distintas |
| 2 Diseño | límite, contrato, contraejemplo y consecuencias. Si hay dudas de viabilidad, proponé una prueba aislada con umbral y pedí permiso si excede el encargo | el experimento contradice el supuesto |
| 3 Entrega | porción demostrable de extremo a extremo, [aceptación observable](continuity.md), dependencias y comando de verificación | depende de otra entrega sin resolver |
| 4 Ejecución autorizada | diferencia mínima y evidencia sobre el comportamiento, build y suite del proyecto | falla una prueba o falta una regla |
| 5 Revisión | comparación con el pedido e invariantes, luego diseño y calidad de pruebas. Sin bloqueos abiertos para cerrar | aparece una regresión |
| 6 [Cierre](checks.md) | [estado, decisiones y retorno](continuity.md) con versión, resultados y pendientes | la siguiente revisión invalida evidencia |

Al retomar sin objetivo explícito, resumí las iniciativas, último avance, dependencias y bloqueos. Recomendá una por su impacto y preparación, dejando la elección al usuario. Si ya eligió, centrate en ella.

## Resolver o consultar

Consultá primero las fuentes disponibles. Respetá instrucciones superiores y permisos efectivos. El usuario fija objetivos y autorizaciones, el proyecto sus contratos e invariantes y el harness el método. De las especialidades opcionales aprovechá lo compatible y sustituí lo incompatible por un procedimiento permitido.

Distinguí acuerdo aprobado, preferencia explícita, permiso, propuesta pendiente y evidencia según su ámbito y vigencia. Ni el diseño aprobado ni una prueba previa autorizan ejecutar. Si identificás una decisión autorizada, vigente y aplicable con sus condiciones y excepciones, sin evidencia posterior en contra, usala también para responder consultas auxiliares del mismo alcance.

Reabrí solo por pedido, evidencia nueva, incompatibilidad comprobada, contradicción vigente, cambio de contexto o requisitos, o consecuencia relevante omitida. Explicá el cambio, impacto y recomendación. No basta preferir otra técnica.

Resolvé detalles locales reversibles, reutilización, pruebas y correcciones dentro del encargo. Consultá si hay que cambiar conducta aprobada, arquitectura de forma relevante, alcance, costos, compromisos externos o garantías, o superar el riesgo autorizado. Elegí la decisión que destraba otras. Hacé **una sola pregunta por turno**, con recomendación y motivo. Esperá para esa rama, conservá condiciones, reevaluá lo abierto y avanzá en lo independiente.

Ejemplo ante «Quiero agregar notificaciones» sin más contexto. «¿Qué situación debería poder resolver quien recibe el aviso? Recomiendo partir de un caso real porque determina tanto el destinatario como la urgencia». Esperá antes de diseñar el canal.

El usuario elige agente, modelo y esfuerzo. Usá un encargo genérico por defecto. Solo a pedido, durante la planificación o preparación, compará las opciones conocidas por complejidad, incertidumbre, riesgo y costo. Indicá dónde falta evidencia. Una guía específica es opcional y requiere una diferencia demostrable. Nunca selecciones automáticamente.
