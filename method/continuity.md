# Retomar y traspasar

## Volver al proyecto

1. Identificá iniciativa, acción permitida y revisión. Leé las instrucciones, el estado y los acuerdos del proyecto, por lo común `AGENTS.md`, `docs/STATUS.md` y `docs/DECISIONS.md`. Si faltan, reconstruí lo comprobable y proponé crearlos solo si hacen falta.
2. Contrastá el informe recibido con Git y el disco, incluidos cambios sin confirmar y archivos nuevos. Un informe puede estar equivocado o viejo.
3. Antes de proponer una acción, buscá en los acuerdos vigentes cada caso que vas a mencionar, con sus propios términos y siguiendo las referencias. Leé la sección que lo regula, no solo el título, y vinculá el límite a esa fuente. Si falta la fuente, dejá abierto solo ese caso y pedí la referencia mínima.
4. Si hubo una operación interrumpida, inspeccioná el destino antes de repetir o limpiar. Si el efecto existe, validalo. Si está incompleto, protegé los cambios. Si no sabés si se envió, no reintentes.
5. Devolvé acuerdo vigente, realidad observada, verificaciones con su versión, diferencias y próximo paso.

Sin objetivo explícito, resumí las iniciativas abiertas y recomendá una. Elige el usuario.

## Dejarlo recuperable

Actualizá STATUS en los puntos significativos, porque la cuota puede cortarse sin aviso. Conservá objetivo, permisos, base y cambios locales, lo confirmado, lo incierto, hipótesis descartadas, operaciones en curso, recursos, respaldos, comprobaciones pendientes, presupuesto consumido y siguiente paso seguro.

- **STATUS** guarda estado, evidencia y pendientes. Si hay una lista de tareas, usá Propuesta, Preparada, Autorizada, En ejecución, En verificación, Bloqueada, Completada o Descartada, con identificadores estables. Editar un estado no concede permiso.
- **DECISIONS** guarda acuerdos con condiciones, motivo, fecha, fuente de aprobación y qué sustituyen.
- **AGENTS** guarda por dónde empezar, comandos, invariantes y límites.

Respetá los equivalentes del proyecto. Excluí secretos y conversaciones completas. Un descubrimiento sin aprobar se registra como propuesta. Archivá lo antiguo fuera de la lectura habitual. Borrarlo requiere autorización.

## Trabajar sin supervisión

Requiere un mandato del usuario con objetivos, permisos, hora límite y, por producto, qué podrá hacer el usuario al final y en qué dispositivo. Llegar a eso va antes que mejorar herramientas. Lo heredan todas las sesiones y agentes. Una tarea, un archivo o un commit no lo amplían.

1. Usá la ejecución abierta del mandato correspondiente. Identificala con `--ejecucion`. Consultá `retomar` para trabajo interrumpido y `siguiente` para tareas y revisiones pendientes. Sin el programa, anotá los mismos hechos en STATUS.
2. Empezá con el árbol limpio y una base anotada. Mantené un solo escritor por copia de trabajo.
3. Una tarea termina con un commit y la verificación de ese commit. Si el riesgo es alto o cambió el verificador, queda sin certificar hasta que otra sesión revise ese mismo commit. Ante observaciones, aplicá el criterio de [entrega](delivery.md).
4. Si algo se bloquea, anotalo y seguí con trabajo independiente dentro del mandato.
5. Reservá tiempo y cuota para consolidar. Antes de entregar un producto, otra sesión autorizada lo revisa completo contra el pedido, sin excluir lo de riesgo medio, y comprueba lo que afirma el informe. Corregí lo grave en una sola tanda, hacé revisar esa corrección e informá el resto. En el informe listá lo que decidiste por el usuario, sobre todo lo que quedó sin revisar, y qué pasa si te equivocaste. Vencido el plazo, solo cerrá, restaurá e informá.
6. Al cerrar, separá el resultado por objetivo de la aceptación humana de cada versión. Anotá intervenciones, defectos posteriores, revisiones y costo del arnés. Si falta una medida, dejala como desconocida.

## Traspasar

Si el destinatario puede leer las fuentes, alcanza con «En [proyecto y revisión], [acción permitida] según [acuerdo y sección]. Respetá [límites]. Devolvé [evidencia]». Si no puede, agregá objetivo, condiciones, dependencias e incertidumbres.

Si un acuerdo condiciona la acción siguiente, indicá en qué caso aplica, qué debe conservarse, qué acción queda permitida y cuál excluida. Citá la fuente. Una advertencia general no alcanza.

Aclarar si se puede seguir planificando y si se puede especificar la verificación técnica son preguntas distintas. Respondé cada una con su propia evidencia. Pedir la fuente que falta deja esa decisión en pausa, no resuelta.

Cambiar de herramienta conserva permisos, límites e intentos ya consumidos. Si se agota la cuota, en Individual guardá y pausá. En Asistido prepará el traspaso y pedí autorización.

Compartí solo lo necesario y autorizado, con su versión. Identificá recortes y omisiones. Pedí consentimiento ante pérdidas. Nunca incluyas secretos.

## Consolidar acuerdos

Al cerrar una etapa o a pedido, prepará un bloque Markdown revisable con contexto, acuerdo, condiciones, motivo, pendientes y alcance autorizado. Escribí el contenido completo de la opción elegida, no solo su letra. Si la respuesta podría referirse a dos opciones, preguntá cuál.

Antes de guardar, contrastá con el árbol actual y mostrá las diferencias por archivo. Preservá las ediciones independientes. Si algo relevante cambió después de la revisión, volvé a mostrar esa parte. Si el acuerdo ya figura, referencialo sin duplicarlo. Guardá solo lo aprobado y con permiso de escritura. Aprobar un diseño no autoriza implementarlo, y un texto pegado no concede permisos.

## Aprender

Una lección nace en el proyecto donde ocurrió, con su causa y un contraejemplo. Proponé llevarla al método común solo con evidencia de que sirve en otros casos. Compará con la versión anterior usando las mismas entradas y criterios, y revisá regresiones. Modificar reglas globales requiere aprobación. En cada hito proponé retirar reglas repetidas, obsoletas o sin beneficio.
