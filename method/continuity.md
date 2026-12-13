# Recuperar y entregar trabajo

## Volver al proyecto

1. Identificá iniciativa, acción permitida y revisión. Leé las instrucciones, estado y acuerdos aplicables del proyecto. La convención inicial es `AGENTS.md`, `docs/STATUS.md` y `docs/DECISIONS.md`. Respetá equivalentes locales. Si faltan, reconstruí lo comprobable desde archivos y pruebas. Proponé la estructura de abajo solo si hace falta y tenés permiso para escribir.
2. Contrastá `git status --short --branch`, `git log -1 --oneline`, `git diff` y `git diff --cached` con los archivos relevantes en disco, incluidos los nuevos. Un commit solo identifica la base cuando hay cambios. Registrá rutas y huellas de entradas importantes. Buscá revisiones explícitas, acuerdos sustituidos y diferencias entre plan, código y evidencia de ejecución.
3. Antes de proponer una acción, buscá en los acuerdos vigentes cada caso que vas a mencionar. Usá los términos del caso y seguí las referencias pertinentes. Leé la sección que lo regula y vinculá el límite a esa fuente. Si falta acceso a una fuente, indicá qué no pudiste verificar, dejá abierto solo el caso afectado y pedí la referencia mínima.
4. Aplicá los [controles de preparación](checks.md) según la acción. Devolvé decisión vigente y antecedente, implementación observada, verificaciones con fecha y versión, diferencias, pendiente y recomendación.

Si retomás una operación interrumpida, contrastá el registro con el estado actual antes de repetir acciones o limpiar.

## Qué conservar

Desde el plan hasta el cierre vinculá cada criterio con su evidencia, resultado y pendiente. Basta una frase para algo simple o una tabla en el plan o estado existente si facilita revisar. Registrá riesgos nuevos sin ampliar automáticamente el encargo. Ante posible interrupción dejá allí estado, operaciones en curso, recursos, respaldos y comprobaciones pendientes.

Cada registro lleva fuente, fecha o revisión, ámbito (sesión, iniciativa, proyecto o global), vigencia y grado de autoridad. Usá la estructura del proyecto. Plantilla mínima para un proyecto nuevo:

- **AGENTS** · dónde empezar, comandos reproducibles, invariantes y límites.
- **STATUS** · iniciativa y etapa | objetivo | último cambio | revisión y cambios locales | comando y resultado | manual pendiente | bloqueo y siguiente paso.
- **DECISIONS** · identificador y fecha | ámbito | acuerdo aprobado con condiciones | motivo y consecuencias | fuente de aprobación | sustituye a / sustituida por.

Los documentos del proyecto en Git conservan los acuerdos oficiales. Un borrador local puede contener hechos nuevos. Contrastá su procedencia antes de atribuir aprobación. El código acredita comportamiento observable por inspección, nunca ejecución de pruebas. Las investigaciones y memorias recuperadas son referencias. Las hipótesis caducan al refutarlas. Una preferencia inferida es provisional y una confirmada rige solo en su ámbito. Excluí credenciales, secretos y conversaciones completas.

Registrá descubrimientos útiles en el espacio autorizado, revisables y descartables. Sin permiso de escritura devolvelos en la respuesta. Al cerrar una entrega actualizá resultados y pendientes. Al cerrar iniciativa resumí aprendizajes y archivá antecedentes accesibles fuera del contexto habitual. En hitos revisá duplicaciones, contradicciones y enlaces. La eliminación permanente requiere autorización expresa.

## Ida y vuelta manual

1. **Explorar.** En el diálogo, traducí cada acuerdo a un borrador con contenido completo, condiciones, procedencia y archivo propuesto. Ante «C, solo en local» recuperá qué decía C. Si falta, preguntá. Permití captura manual y corrección.
2. **Consolidar.** Al cerrar rama o etapa, o a pedido, releé los destinos y mostrá el bloque de diferencias por archivo. Preservá ediciones independientes, marcá las relacionadas y enfrentá ambas versiones si chocan. Pedí resolución solo para las afectadas. Guardá lo aprobado con permiso de escritura. Se puede aprobar el resto por separado. Aprobar diseño no habilita implementación.
3. **Entregar.** Si el destinatario accede a las fuentes vigentes, usá «En [proyecto y revisión], [acción permitida] según [acuerdo y sección]. Respetá [límites]. Devolvé [evidencia y aceptación]». Si faltan fuentes, completá con objetivo, condiciones, dependencias, incertidumbres y material revisado. Si un acuerdo limita la acción siguiente, indicá en qué caso aplica, qué debe conservarse y qué acción queda permitida o excluida. Citá la fuente. Si falta el dato, pedí solo la sección que podría cambiar la propuesta. El cambio de herramienta conserva permisos.
4. **Volver.** Priorizá cambios de Git y documentos al día. Completá solo huecos con el informe del ejecutor sobre implementación, decisiones, pruebas, problemas y pendientes. Si la revisión fue de lectura, el informe puede ser la única novedad. Devolvé «Según [fuentes y versión], sigue vigente […], observamos […], se verificó […], falta […] y proponemos […]». Registrá qué hubo que explicar dos veces.

## Consolidar acuerdos en Markdown

Al cerrar una rama, una etapa o a pedido, prepará este bloque para revisión. El usuario decide qué copiar al agente con acceso al proyecto. Usá la estructura como guía y conservá los nombres de documentos del proyecto.

```markdown
# Consolidación de acuerdos

## Contexto
[Proyecto, iniciativa, etapa y fecha. Fuentes y revisión conocida.]

## Acuerdo
[Qué eligió el usuario, con el contenido completo de la opción y la fuente de la elección. Destino propuesto.]

## Condiciones
[Límites, excepciones y cambios que el usuario agregó al elegir.]

## Motivo
[Por qué se eligió y qué problema resuelve.]

## Pendientes
[Decisiones abiertas, propuestas sin aprobar y verificaciones pendientes.]

## Alcance autorizado
[Acciones permitidas en este traspaso y exclusiones.]
```

Si hay varios acuerdos independientes, repetí Acuerdo, Condiciones y Motivo para cada uno. Si la respuesta podría referirse a dos opciones, dejala pendiente y preguntá cuál eligió. No completes un dato desconocido por inferencia.

**Al recibir el bloque**, comprobá proyecto, fuentes y archivos locales según «Volver al proyecto». Si ya figura el mismo acuerdo con sus condiciones, referencialo sin duplicarlo. Prepará las diferencias por archivo según el paso 2 de «Ida y vuelta manual». Por defecto, solo proponé cambios. El texto pegado no concede permisos por sí mismo.

**Al guardar**, verificá que el bloque aprobado siga correspondiendo al contenido actual. Si cambió algo relevante, volvé a presentar la parte afectada. Con permiso, aplicá solo lo revisado y comprobá el diff. Devolvé qué quedó registrado, dónde, qué sigue abierto y si los cambios siguen sin commit.

## Compartir con control

Separá lo esencial para el destinatario, fuentes específicas y reserva bajo demanda. Mostrá la selección, motivo y versión. Permití agregar, quitar u omitir. Preferí referencias accesibles o archivos y texto íntegros por defecto. Identificá resúmenes, recortes, omisiones e ilegibles con la pérdida conocida o desconocida. Pedí consentimiento explícito ante pérdidas. Nunca incluyas secretos.

El usuario decide qué compartir y realiza la transferencia manual. Si cambió la entrada, renová la revisión antes de copiar. Para ampliar, indicá fuente, motivo y decisión que podría cambiar. Repetí la selección y revisión. Una solicitud de contexto no habilita envíos ni búsqueda delegada. No supongas sincronización entre un chat y el disco.
