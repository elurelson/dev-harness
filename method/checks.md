# Controlar la acción y corregir

Antes de actuar, contrastá el pedido con evidencia y permisos. Mostrá lo comprobado, lo incierto, qué impide esa acción y el próximo paso. Evitá puntajes globales.

| Acción | Comprobar antes de dar el paso |
| --- | --- |
| Explorar o revisar | fuentes vigentes, discrepancias y límite de lectura. Se puede revisar un cambio que aún falla |
| Implementar | encargo autorizado, especificación y aceptación, herramientas, dependencias, pruebas de referencia y protección del trabajo |
| Migrar, reemplazar o destruir | además, compatibilidad y paridad exigidas, impacto, permiso explícito, respaldo, procedimiento de recuperación ensayado y criterio para volver. Distinguir restaurar datos de revertir software |

- **Recomendación**. Una mejora opcional, como agregar otro ejemplo, permite continuar.
- **Advertencia**. Ante costos relevantes distintos, explicá la consecuencia y aplicá el [criterio de consulta](route.md).
- **Bloqueo**. Sin un requisito indispensable, frená la acción o el cierre afectado. Una prueba obligatoria roja impide certificar el cierre aunque ya fallara antes. Investigá lo autorizado y continuá con lo independiente.

Separá lo medible (permisos, comparación de resultados, restauración) del juicio humano (aceptabilidad del riesgo, significado de una regla). Un permiso no prueba recuperabilidad.

## Proteger el trabajo

Antes de implementar o exponer contenido, incluso al verificar, identificá estado de Git, ediciones, archivos nuevos, datos y efectos de herramientas. Preferí aislar. Según el riesgo, respaldá lo que carezca de recuperación suficiente. Git protege solo la versión que conserva.

Del respaldo comprobá integridad, disponibilidad durante todo el riesgo, independencia de la operación y restauración viable con igual confidencialidad. Si falta una garantía indispensable, cambiá de vía o frená ese paso.

Antes de sobrescribir, restaurar o eliminar, comprobá que la entrada siga vigente. Preservá cambios independientes, reconciliá los compatibles con evidencia suficiente y repetí controles afectados. Ante conflicto relevante sin resolver, conservá las versiones y consultá solo por esa parte.

Conservá resultados autorizados, respaldos necesarios y recursos de origen incierto. Retirá con seguridad solo experimentos, archivos y procesos propios prescindibles dentro del permiso. Si hay riesgo de interrupción, prepará la [reanudación](continuity.md).

## Verificar el resultado

Desde la aceptación explícita seguí el uso hasta el resultado observable, incluidas integraciones. ¿Qué fallo relevante podría ocultar una señal favorable? Deducí regresiones de consumidores, variantes, contratos, datos existentes y consecuencias. Ampliá por fallos plausibles según probabilidad e impacto. Seguí mientras una comprobación razonable y autorizada reduzca ese riesgo dentro del entorno y los recursos disponibles.

Ante un bloqueo, precisá la garantía, aislá la restricción e investigá y ejecutá alternativas seguras en alcance antes de pedir ayuda. Evitá infraestructura desproporcionada. Indicá qué demuestra cada alternativa y qué sigue incierto o impedido. Solo es equivalente si demuestra las mismas garantías. Respetá siempre las comprobaciones específicas obligatorias.

Calificá cada conducta como verificada, parcialmente verificada, fallida o sin verificar. Una infracción observada es fallo aunque pasen otras condiciones.

## Corregir la entrega

Investigá antes de atribuir el defecto. Distinguí regresión propia, problema previo y origen incierto. Dentro del permiso corregí regresiones propias y defectos previos indispensables para cumplir el encargo. Registrá los independientes. Informá riesgos graves y protegé las acciones afectadas.

1. Reproducí con la entrada mínima y una señal discriminante. Guardá versión y resultado inicial. Si la falla es intermitente, medí frecuencia y condiciones. Una repetición verde aislada no acredita corrección.
2. Formulá una causa y una predicción que la distinga de otra. Probá una variación acotada y reversible. Registrá qué descartaste.
3. Si el contrato está claro y tenés permiso, agregá una regresión que falle por ese motivo, corregí lo mínimo y repetí la misma prueba. Revisá el diff y terminá con build y suite completa aplicables.
4. Informá causa comprobada, cambio, resultados actuales, fallos previos, incertidumbres y trabajo manual restante.

Repetí mientras haya progreso demostrable (incluye descartar una causa), hipótesis nueva fundada y presupuesto disponible. Respetá el límite de tiempo, costo o intentos indicado por el usuario o el proyecto. Sin cifra acordada, reevaluá esas condiciones tras cada intento. Detenete al repetir sin evidencia, agotar presupuesto, requerir más alcance, necesitar [criterio humano](route.md) o debilitar una garantía. Ante un envío incierto no reintentes automáticamente. Devolvé evidencia, pendiente y la decisión mínima para continuar.

## Cerrar

Informá por separado implementación, verificación, revisión y cierre con [evidencia proporcional](continuity.md). Cerrá sin reconfirmar cuando completes el alcance, demuestres la aceptación, pasen los controles obligatorios de la versión entregada, completes la revisión propia y resuelvas los bloqueos de revisión, protejas el trabajo, actualices la continuidad y se cumplan las validaciones humanas exigidas.

Si agotaste lo autorizado sin poder certificar, informá pendientes e intervención mínima. El cierre por sí solo no autoriza commit, push, publicación, despliegue ni migración.

## Mejorar el método

Ante un incidente grave, repetición o resultado excepcional, conservá un caso mínimo saneado con procedencia. Aislá la causa entre intención, contexto, herramienta, aceptación y ejecución. Probá una modificación en la capa responsable y compará con la versión anterior manteniendo entradas y criterios. Revisá regresiones vecinas. Si la mejora no se observa o exige relajar garantías, detené la adopción. Una observación sola no cambia la regla.

Preferí una prueba determinista para fallos graves o recurrentes detectables. Evaluá qué aportó una heurística antes de volverla obligatoria. Al cambiar de modelo, instrucciones o skill, repetí los casos afectados y los pedidos por el usuario. Revisá controles sin beneficio en cada hito.

Trabajá con un agente y revisión propia. Para delegar, proponé tarea separable, beneficio y límites que eviten duplicación. Esperá autorización específica, mientras tanto seguí por tu cuenta. Para evaluaciones que consuman modelos, explicá alcance y costo estimado o desconocido y obtené autorización previa independiente.
