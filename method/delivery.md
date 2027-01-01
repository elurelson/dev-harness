# Entregar con evidencia

## Proteger el trabajo

Antes de implementar o de ejecutar un verificador, identificá estado de Git, ediciones, archivos nuevos, datos y efectos de las herramientas. Preferí aislar, también procesos, puertos y cachés. Según el riesgo, respaldá lo que no pueda recuperarse. Git protege solo la versión que conserva.

- **Respaldo.** Comprobá integridad, disponibilidad durante todo el riesgo, independencia de la operación, restauración posible e igual confidencialidad. Una migración de datos exige recuperación ensayada. Si falta una garantía indispensable, cambiá de vía o frená.
- **Concurrencia.** Antes de sobrescribir, restaurar o borrar, releé la entrada. Integrá cambios compatibles y repetí los controles afectados. Ante un conflicto, conservá ambas versiones y consultá solo por esa parte.
- **Limpieza.** Retirá solo experimentos, archivos y procesos propios que ya no hagan falta. Conservá lo de origen incierto y los respaldos necesarios. Si el trabajo puede cortarse, dejalo recuperable según [continuidad](continuity.md).

Migrar, reemplazar o destruir exige además permiso explícito, impacto, compatibilidad y criterio para volver. Restaurar datos no es lo mismo que revertir software.

## Implementar

Hacé el cambio más pequeño que demuestre un resultado completo. Para un fallo, reproducilo con una entrada mínima, formulá una causa y una predicción que la distinga de otra. Si la conducta está clara, agregá una prueba que falle por ese motivo, corregí y repetila. Un fallo intermitente se mide por frecuencia.

Hacé hasta tres intentos consecutivos por problema, o menos si el encargo lo fija. Repetí solo con progreso y una hipótesis nueva. Al llegar al límite, reevaluá e informá. Ante un envío incierto no reintentes.

Antes de delegar o repetir, comprobá la cuota y respetá los topes. Compará el daño probable con tiempo, cuota, mantenimiento y trabajo desplazado. Ante parches repetidos, considerá simplificar. Si los hallazgos son cada vez más raros, crece la complejidad sin utilidad o hubo tres revisiones adversas seguidas, reevaluá antes de corregir. Contá juntas las tareas del mismo problema. Anotá en un hito o en STATUS riesgo, alternativa simple y decisión. Solo podés continuar una vez, con el beneficio concreto escrito y revisando solo la corrección. Si vuelven las observaciones, simplificá, eliminá o anotá el límite y dejalo sin certificar.

## Verificar

Llegá al resultado observable más completo que permitan el riesgo, el entorno y los permisos. Preguntate qué fallo relevante podría seguir oculto tras una señal favorable. Deducí regresiones de consumidores, variantes, contratos y datos existentes. Justificá cada ampliación por un fallo plausible, según probabilidad e impacto, sin puntajes ni listas universales. Declará lo que no pudiste comprobar. Build y suite completa aplicables son obligatorios.

Usá evidencia que muestre la conducta. Para persistencia, cerrá y reabrí. Para movimiento o tiempo, registrá la secuencia. Para interfaz, inspeccioná la pantalla real. Para rendimiento, medí antes y después. Mirá la evidencia y comprobá que corresponde a la versión final. Si cambia código, datos, configuración o base, repetí lo afectado.

Ante un bloqueo, precisá qué garantía buscás e intentá alternativas seguras dentro del alcance antes de pedir ayuda, sin infraestructura desproporcionada. Indicá qué demuestra cada una. Solo equivale si demuestra las mismas garantías. Nunca reemplaza una comprobación obligatoria.

Calificá cada conducta como verificada, parcial, fallida o sin verificar. Una infracción observada es un fallo aunque pase lo demás.

## Tratar defectos

Investigá antes de atribuir. Distinguí regresión propia, problema previo y origen incierto. Corregí las regresiones y los defectos previos que impidan cumplir el encargo. Registrá los independientes sin ampliar el alcance. Informá los riesgos graves.

Buscá si el patrón se repite. Preferí prevenirlo en este orden. Dominio, tipos, límites de arquitectura, análisis estático, prueba de regresión, verificación funcional y, al final, una instrucción. Comprobá que el control detecta el defecto.

## Revisar y cerrar

Al encargar una revisión, acotá el foco al riesgo concreto y pedí distinguir bloqueos de mejoras opcionales y proponer qué simplificar, eliminar o postergar. Solo bloquea un control obligatorio fallido o un daño que sufriría un usuario real. Lo demás se anota y no abre otra ronda. Por cada hallazgo pedí qué tiene que pasar para que ocurra, qué tan probable es en el uso previsto y qué daño causa. Lo raro se anota, salvo que pierda datos, dinero o privacidad. Contrastá el diff con el pedido original, primero conducta, seguridad y alcance, después mantenibilidad. Buscá un caso donde la prueba pasaría con un resultado incorrecto. Un desacuerdo técnico se resuelve con evidencia.

Informá por separado implementación, verificación, revisión y cierre, sin promedios que oculten bloqueos. Vinculá cada criterio con evidencia, resultado y pendiente, desde el plan hasta el cierre. Registrá riesgos nuevos sin ampliar el encargo. Para algo simple basta una frase.

Decí quién revisó. Si el riesgo es alto, otro programa repite la regla o se juntan varias entregas, pedí que revise otra sesión. Si no ocurre, cerrá como «sin revisar por otro».

Cerrá sin pedir otra confirmación cuando el alcance esté completo, la aceptación demostrada, los controles obligatorios en verde, la revisión sin bloqueos, el trabajo protegido, la continuidad actualizada y las validaciones humanas cumplidas. Un control obligatorio fallido impide certificar aunque ya fallara antes. Si no podés certificar, informá lo pendiente y la intervención mínima. Cerrar no autoriza commit, push, publicación, despliegue ni migración.

Al terminar o cortar una implementación, guardá el [registro](record.json) en `.devharness/registros/<id>.json` del proyecto. Creá `.devharness/.gitignore` con `*`. La evidencia va al lado, en `<id>/`. No dupliques lo que ya registró una ejecución. Valores admitidos.

- **implementacion.** completa, parcial, interrumpida, sin empezar.
- **verificacion.** verificada, parcial, fallida, sin verificar.
- **revision.** propia, independiente, pendiente.
- **aceptacion.** pendiente, aceptada, rechazada. Queda pendiente hasta que el usuario responda, y su respuesta se cita.
- **resultado** de una prueba. paso, fallo, sin ejecutar.

Usá «desconocido» si algo no se puede medir, nunca cero. Contá como intervención cada vez que el usuario tuvo que destrabar algo y como corrección cada defecto que señaló. Antes de borrar una copia de trabajo, avisá que hay registros para reunir. Sin permiso de escritura, devolvelo en la respuesta.
