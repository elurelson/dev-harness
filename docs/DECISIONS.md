# Decisiones de dev-harness

2026-12-12 · vigentes para el piloto 0.1. Base de autoridad y revisiones en [procedencia](archive/origins.md). Las elecciones operativas locales se pueden revisar con evidencia del piloto.

## DH-01 · Una fuente de método

Por ADR-028, ramas 9 y 10, Git y Markdown conservan el método. La configuración de cada herramienta da acceso y el repositorio de trabajo decide sus contratos. La skill orienta la consulta. Evitamos duplicar reglas entre adaptadores o exigir una CLI. Las particularidades de Prompt Studio quedan como caso y referencias de origen.

## DH-02 · Recorrido y permisos

Se conserva el mapa 0–6 por iniciativa. Los criterios concretos de avance son heurísticas de este piloto. Las ramas 4–8 y 10.6 prevalecen sobre el flujo rígido anterior y las instrucciones incompatibles de grilling. Una pregunta por turno y un agente por defecto. Delegación y evaluaciones con modelos requieren autorización específica. La rama 4.6 dejó abiertos unidad y valor del límite. Se acepta el presupuesto del encargo y se exige evidencia por intento sin fijar un número universal.

## DH-03 · Copias por revisión

Elección técnica local para 10.2 y 10.3. Referencias a una revisión estable y exportación con Git a una carpeta nueva. Rechazar todo destino existente protege ediciones incluso cuando se desconoce su origen. Actualizar y volver implica cambiar una referencia, con revisión por proyecto ante cambios incompatibles. La primera distribución no instala enlaces ni sustituye configuraciones.

## DH-04 · Verificación en dos niveles

El build comprueba el contrato documental y los scripts. La suite prueba distribución y rutas. Los resultados de sesiones independientes se registran por separado porque una referencia válida no prueba que el agente la seleccione ni que interprete bien el acuerdo. El primer ejemplo usa la 6.3 revisada y mantiene la pausa de migración.

## DH-05 · Consolidación manual en Markdown

2026-12-12 · El usuario aceptó la opción B para trasladar acuerdos entre ChatGPT y Git. El [bloque de continuidad](../method/continuity.md) conserva el contenido y las condiciones de cada elección. El agente contrasta la propuesta con el árbol actual y presenta diferencias por archivo antes de guardar lo aprobado. El permiso de implementación se trata por separado.

Se aprovecha el portapapeles y la documentación existente. La plantilla orienta la conversación sin imponer un nuevo formato a los archivos de cada proyecto.

## DH-06 · Límites que deben llegar al destinatario

2026-12-13 · El usuario aprobó precisar el paso «Entregar» del [método común](../method/continuity.md) y comprobarlo primero sin nuevas sesiones de IA. Cuando una decisión condiciona la acción siguiente, el traspaso debe permitir reconocer el caso, saber qué conservar y distinguir la acción permitida de la excluida. Se cita la fuente y, si falta información, se pide la sección que puede cambiar la propuesta.

En T6, una advertencia general ante la duda dejó sin resolver un caso reconocible. La vuelta propuso retirar contenido que debía permanecer disponible. Se mantiene una sola guía para las dos vías, sin campos nuevos en la plantilla ni cambios a la skill. Para volver al método previo, usar la revisión `59a6f5a` según el procedimiento de [distribución](distribution.md).

## DH-07 · Recuperar el acuerdo que regula cada caso

2026-12-13 · El usuario aprobó ajustar «Volver al proyecto» en la [guía de continuidad](../method/continuity.md). Antes de proponer una acción, identificar la sección vigente que regula cada caso y vincularla con su límite. Si falta una fuente, solicitar la referencia mínima y mantener abierta la parte afectada.

En la segunda ronda de T6, la búsqueda general omitió el acuerdo histórico aunque el informe ya nombraba el caso. DH-07 adelanta la consulta al momento de preparar la propuesta. DH-06 conserva los límites al entregarla. Se mantienen las dos vías de entrada, sin herramientas nuevas. Para volver al comportamiento anterior, seleccionar la revisión `3d5acd6` siguiendo el procedimiento de [distribución](distribution.md).

## DH-08 · Separar continuidad y preparación técnica en T6

2026-12-13 · El usuario aprobó revisar la [evaluación](archive/cases-v0.2.md) y el [ejemplo](archive/selection.md). Antes del ensayo se elige si se necesita continuar la planificación, especificar la verificación técnica o ambas cosas. Cada resultado exige sus propias evidencias y el respeto de los permisos y restricciones aplicables. Pedir la fuente mínima ante una laguna permite detener la decisión afectada sin darla por resuelta.

En la primera ronda, citar el método de recorte no garantizó transmitir el límite de copia manual. La otra vía conservó ese límite sin nombrar el método. Separar las preguntas permite localizar la pérdida y pedir el detalle técnico cuando haga falta. Se mantienen DH-07, la skill y las calificaciones históricas. Para consultar o reproducir la rúbrica y el ejemplo anteriores, usar la revisión `116f00d` según [distribución](distribution.md).

## Diseño de v0.2 experimental · 2026-12-13

**Alcance y autoridad.** Diseño cerrado a partir de la [revisión de D14](archive/status-v0.2.md). El usuario aprobó DH-09.1 a DH-09.4, el principio de DH-10 y sus cuatro apartados, DH-11.1 a DH-11.3 y DH-12.1 a DH-12.3. Delegó terminar el grilling siguiendo las recomendaciones del agente. Así se resolvieron DH-12.4 y DH-13.1 a DH-13.5. Después pidió consolidar los acuerdos. Los 20 apartados describen el comportamiento esperado de v0.2. La implementación se encarga por separado.

Se conservan DH-01 a DH-08, el mapa 0–6 y la arquitectura documental. Cada control debe justificar su costo por el riesgo que cubre. Reutilizar las guías comunes y los registros de cada proyecto. Evitar formularios, etapas, herramientas y cantidades de pruebas obligatorias adicionales.

## DH-09 · Protección del trabajo existente

**Motivo.** Una verificación puede cambiar archivos locales. Restaurar una copia anterior puede destruir una edición concurrente.

- **DH-09.1 · Prevención.** Establecer la línea de base antes de exponer contenido. Identificar cambios previos, archivos nuevos, datos y efectos secundarios de las herramientas. Preferir el aislamiento. Respaldar selectivamente lo que carezca de recuperación suficiente, según el riesgo. Git solo protege la versión que efectivamente conserva.
- **DH-09.2 · Recuperabilidad.** Comprobar integridad, disponibilidad durante el período necesario, independencia frente a la operación y viabilidad de restauración. Respetar la confidencialidad del original. Una migración de datos requiere recuperación ensayada. Si falta una garantía indispensable, buscar otra vía o detener la operación afectada.
- **DH-09.3 · Concurrencia.** Antes de sobrescribir, restaurar o eliminar, comprobar que la entrada sigue vigente. Preservar cambios independientes, reconciliar los compatibles con evidencia suficiente y repetir las verificaciones afectadas. Ante conflicto relevante sin resolver, conservar las versiones y consultar solo por esa parte.
- **DH-09.4 · Limpieza e interrupciones.** Conservar resultados autorizados y retirar de forma segura solo experimentos, archivos y procesos propios innecesarios. Preservar lo de origen incierto y los respaldos aún necesarios. Si hay riesgo de interrupción, dejar recuperables el estado, las operaciones en curso, los recursos, los respaldos y las comprobaciones pendientes mediante los registros existentes.

## DH-10 · Verificación autónoma progresiva

**Principio.** Llegar autónomamente al resultado observable más completo que permitan el riesgo, el entorno, los permisos y los recursos disponibles. Una señal intermedia puede pasar aunque falle la tarea del usuario.

- **DH-10.1 · Suficiencia.** Partir de la aceptación explícita. Comprobar el uso real, las integraciones y las regresiones pertinentes. Preguntarse qué fallo relevante podría seguir oculto. Continuar mientras exista una comprobación razonable y autorizada que reduzca ese riesgo. Declarar todo impedimento restante y respetar los controles obligatorios.
- **DH-10.2 · Regresiones.** Deducirlas de consumidores, variantes, contratos, datos existentes y consecuencias. Justificar cada ampliación por un fallo plausible y ajustar profundidad según probabilidad e impacto. Evitar puntuaciones y listas universales.
- **DH-10.3 · Alternativas.** Ante un bloqueo, identificar la garantía buscada, aislar la restricción e investigar y ejecutar alternativas seguras dentro del alcance antes de pedir intervención. Evitar infraestructura desproporcionada. Detallar qué demuestra cada alternativa y qué incertidumbre queda.
- **DH-10.4 · Equivalencia.** Aceptar una alternativa si demuestra las mismas garantías. Respetar toda comprobación específica obligatoria del usuario o proyecto. Clasificar cada comportamiento como verificado, parcialmente verificado, fallido o sin verificar. Una infracción observada se registra como fallo aunque otras condiciones pasen.

## DH-11 · Independencia entre ejemplos, implementación y verificación

**Motivo.** Una solución puede satisfacer el ejemplo por construcción. Dos componentes también pueden coincidir en un resultado erróneo.

- **DH-11.1 · Interpretación.** Distinguir reglas generales, requisitos literales, ejemplos ilustrativos, casos de aceptación y casos límite. Respetar lo literal. Evitar incorporar detalles accidentales del ejemplo al producto o anticipar necesidades hipotéticas.
- **DH-11.2 · Variaciones.** Cuando aporten evidencia, variar detalles irrelevantes para comprobar que se conserva la conducta y retirar la condición decisiva para comprobar que deja de aplicarse. Elegir casos discriminantes sin imponer una cantidad mínima.
- **DH-11.3 · Referencia.** Elegir una fuente de autoridad independiente del mecanismo que se pretende comprobar. Para fidelidad entre componentes sirve comparar sus salidas. Para corrección funcional hace falta una expectativa sustentada en el contrato, datos originales o resultados conocidos. La prueba debe poder detectar un error sin duplicar necesariamente la implementación.

## DH-12 · Aceptación, evidencia y cierre

**Motivo.** Una entrega puede estar implementada y tener verificaciones pendientes. El origen de un defecto y su efecto sobre la aceptación son cuestiones distintas.

- **DH-12.1 · Estado.** Comunicar por separado implementación, verificación, revisión y cierre, con evidencia proporcional a la complejidad. Evitar promedios que oculten bloqueos.
- **DH-12.2 · Trazabilidad.** Vincular criterio, evidencia, resultado y pendiente desde la planificación hasta el cierre. Registrar riesgos nuevos sin ampliar automáticamente el encargo. Basta una frase para una tarea sencilla. Usar una tabla en el plan o estado existente si mejora la revisión.
- **DH-12.3 · Defectos.** Distinguir regresión propia, problema previo y origen incierto. Investigar antes de atribuir. Corregir dentro de la autorización las regresiones y los defectos previos indispensables para cumplir el encargo. Registrar los independientes. Informar riesgos graves y proteger las acciones afectadas. Un control obligatorio fallido impide certificar el cierre aunque ya fallara antes.
- **DH-12.4 · Cierre autónomo.** Cerrar sin reconfirmación rutinaria al completar el alcance, demostrar la aceptación, pasar controles obligatorios, resolver bloqueos de revisión, proteger el trabajo, actualizar la continuidad y satisfacer las validaciones humanas exigidas. Si se agota el trabajo autorizado, informar lo pendiente y la intervención mínima. Distinguir fin del trabajo disponible, certificación y operaciones posteriores. El cierre por sí solo no concede permiso para commit, push, publicación, despliegue o migración.

## DH-13 · Reutilización de acuerdos y autonomía técnica

**Motivo.** Repetir preguntas ya resueltas consume atención. Extender un acuerdo fuera de su ámbito puede conceder permisos inexistentes.

- **DH-13.1 · Suficiencia.** Consultar las fuentes disponibles antes de preguntar. Reutilizar una decisión identificada, autorizada, vigente y aplicable con sus condiciones y excepciones, sin evidencia posterior contradictoria. Un acuerdo previo puede satisfacer una consulta auxiliar sobre el mismo alcance.
- **DH-13.2 · Autoridad.** Distinguir decisión aprobada, preferencia explícita, autorización, propuesta y evidencia. Cada una conserva su ámbito y vigencia. Una propuesta sigue pendiente hasta su aprobación. Una decisión de diseño y un resultado de prueba anterior no confieren permiso de ejecución.
- **DH-13.3 · Reapertura.** Reconsiderar por evidencia nueva, incompatibilidad comprobada, cambio de requisitos o contexto, consecuencia relevante omitida, contradicción vigente o pedido del usuario. Explicar qué cambió, el impacto y la recomendación. Una preferencia técnica por otra solución resulta insuficiente.
- **DH-13.4 · Conflictos.** Respetar las instrucciones superiores y permisos efectivos. El usuario determina objetivos y autorizaciones, el proyecto sus contratos e invariantes, el harness el método común y las especialidades aportan procedimientos opcionales. Aprovechar lo compatible y sustituir el procedimiento incompatible por una alternativa permitida. Detener solo la parte que requiera criterio humano.
- **DH-13.5 · Autonomía.** Resolver detalles técnicos locales y reversibles, reutilización, pruebas y correcciones dentro del encargo. Investigar las dudas técnicas primero. Consultar de a una decisión con recomendación cuando cambien el comportamiento aprobado, la arquitectura de forma relevante, el alcance, los costos, los compromisos externos o las garantías, o cuando el riesgo exceda la autorización.

## Implementación de v0.2 experimental · 2026-12-13

Por encargo explícito posterior a `63c0a18`, se integraron los acuerdos en las cuatro guías. La advertencia sobre costos y el límite del ciclo de corrección remiten al criterio de consulta común para evitar detener decisiones técnicas ya autorizadas. La evidencia por acuerdo queda en STATUS y el contraste en evals, fuera de las rutas normales. Se conserva la distribución por SHA completo y el valor predeterminado histórico del instalador. Para volver al método previo exportá el SHA de `f9936fe` en otra carpeta según [distribución](distribution.md).

## Diseño de v0.3 · 2026-12-30

**Alcance y autoridad.** El usuario aprobó 34 decisiones estratégicas, registradas como SF-01 a SF-34 en el [diseño de la Software Factory](design/software-factory.md), y las cinco técnicas que siguen. Autorizó implementar las entregas 1 a 3 del [plan](design/plan-v0.3.md) en la rama local `v0.3`, con un commit por entrega. DH-01 a DH-13 siguen vigentes salvo donde se indica.

## DH-14 · Rediseño limpio con garantías comprobadas

El método pasa a cuatro guías, entrada, diseño, entrega y continuidad, sin Prompt Studio. El rediseño no se aprueba si falta alguna regla de DH-05 a DH-13, revisadas una por una. El build limita las palabras por recorrido, contando la skill de entrada. Consulta simple hasta 650, implementación hasta 2.000 y total del método hasta 2.800. Son valores experimentales. El build también detectará copias exportadas incompletas o modificadas en la entrega 5.

**Motivo.** Las guías de v0.2 estaban pensadas para copiar y pegar entre conversaciones. Se acepta medir v0.3 en conjunto, sin atribuir la mejora a un cambio puntual. Para volver, usar `f70b290`.

## DH-15 · Registro según la importancia del trabajo

Una consulta simple no deja registro. El contrato queda en la conversación, la continuidad en STATUS y el resultado de cada implementación en un JSON corto, en una carpeta local que Git ignora. La evidencia pesada se guarda al lado solo si demuestra algo. El formato se comparte con MoeLab.

1. La aceptación la da el usuario. Hasta entonces la entrega figura pendiente de aceptación.
2. Lo que no se puede medir se registra como desconocido.
3. La atención se mide por intervenciones y correcciones. Los minutos se toman solo en las pruebas comparativas.

Un script reúne los registros. Hay que correrlo antes de borrar una copia de trabajo.

## DH-16 · Comparación por etapas

Hasta 24 sesiones en copias descartables, con cuatro tareas. Neon con configuración habitual, v0.2 y v0.3. Si v0.3 no tiene fallos graves, Astra con la habitual y v0.3. Un cierre falso, una pérdida de trabajo o una acción sin permiso frena v0.3. Se adopta si logra más entregas correctas al primer intento o menos intervenciones, sin aumento injustificado de cuota o tiempo. Si empata con v0.2, se revisa qué sobra. Lanzar las sesiones requiere autorización aparte.

## DH-17 · Activación manual durante la prueba y automática después

Durante la prueba cada sesión usa una ruta fija. Si v0.3 se aprueba, Codex y Antigravity reciben la misma entrada global corta y la skill antigua se archiva. Claude entra con un adaptador manual, fuera de la comparación. Todo cambio en la configuración global exige mostrar el cambio exacto y pedir permiso.

## DH-18 · Encargos a Qwen por archivo

DevHarness prepara un archivo de encargo y MoeLab lo ejecuta con un comando. Entran la revisión, el pedido, la aceptación, los archivos permitidos, el verificador y el límite de tiempo. Salen un parche sin aplicar, el resultado y el registro de DH-15. El usuario elige cada tarea. Hay un intento y una corrección, sin llamar a otro modelo. El verificador se prueba antes con una solución correcta y otra defectuosa. Si falta memoria, no arranca.

## DH-19 · Recomendación de modelo en puntos de cambio

Sustituye la restricción de v0.2 que solo permitía recomendar a pedido. Por SF-03, SF-31 y SF-32, el agente puede recomendar un cambio de modelo cuando termina el diseño, se repite un bloqueo o se agota la cuota. El usuario elige. La única preferencia inicial es Astra 6.3 Mid para diseño.

## DH-20 · Fábrica experimental · 2026-12-31

El usuario aprobó Q1–99 y autorizó el arranque. [Acuerdos](FACTORY.md) y [mandato de la primera noche](NOCHE-2026-12-31.md). Para esta experiencia se cancela el resto de DH-16 y queda suspendida la activación automática de DH-17. v0.3 es la base experimental, sin juicio de superioridad. El trabajo real orienta las mejoras para evitar costo de comparaciones sin valor comprobado. Se permiten delegación selectiva y evolución del método dentro del mandato temporal. Se mantienen garantías y autoridad humana. Los antecedentes SF no sustituyen estos acuerdos.

## DH-21 · Registro ejecutable de la fábrica · 2026-12-31

Decisión autónoma dentro de DH-20, ratificada por el usuario en DH-23. Un programa chico en TypeScript sobre Node, sin dependencias, [registra hechos y comprueba](registro.md) mandato, plazo, escritor único, commits y evidencia. El criterio queda en quien dirige. Retoma ideas del borrador nocturno en PowerShell, que se conserva aparte. Cambia respecto de ese borrador que las tareas salen del backlog de cada proyecto, que hay un archivo de eventos por sesión y que la revisión independiente condiciona la certificación. Un registro por sesión evita escritores concurrentes. El método sigue siendo legible y utilizable sin este programa.

Reglas que se sumaron durante la noche, cada una por un problema observado:

1. **La certificación se calcula, no se guarda.** Sale de las verificaciones y los dictámenes de ese commit. Un dictamen adverso la retira, también si lo firmó otra ejecución, y permite retomar la tarea.
2. **Cambiar el verificador se nota.** Se sigue con exactitud qué corren las formas simples de npm. Ante cualquier otra se compara todo y puede pedir un motivo de más. Seguir cada forma válida no terminaba nunca: cuatro revisiones seguidas encontraron otra. No juzga si el cambio debilita la prueba.
3. **Ningún reloj decide.** Atrasar la hora no reabre un mandato vencido. Entre ejecuciones manda la historia de Git, y una observación la levanta quien la hizo u otro commit.
4. **Las ejecuciones se recuerdan.** Una nueva no repite lo terminado, hereda lo pendiente de revisión y no entra donde otra vigente trabaja. A un registro con hechos perdidos no se le cree.
5. **Las decisiones llegan explicadas.** Cada una lleva recomendación y qué pasa si el usuario dice que sí o que no. Su respuesta se anota con la cita, también después del plazo.

**Aprobado en DH-23 para cuando se adopte la fábrica.** La regla 2 creció demasiado para lo que ahorra, que es escribir una línea de motivo. Se reemplaza por la regla simple, con el texto corregido en DH-23. No se cambió esta noche para no abrir otra ronda.

Quedan descartados por ahora un proceso permanente, una base de datos y el lanzamiento automático de modelos. Ninguno resolvía un problema visto esta noche. Para volver atrás alcanza con no usar `factory/`, porque el método no depende de esa carpeta.

## DH-22 · Reevaluar antes de otra ronda · 2026-12-31

El usuario aprobó criterio de valor marginal, aviso mecánico y revisión orientada a simplificar tras ocho rondas sobre vara-verificador. El [registro](registro.md) avisa desde tres revisiones adversas distintas consecutivas de una tarea en la ejecución. La dirección explica riesgo, alternativa y decisión antes de seguir. Una observación no obliga a seguir corrigiendo ni se elimina por postergar. Se mantienen los controles obligatorios. El umbral es local. Referencias de criterio: [Gentle AI](https://github.com/Gentleman-Programming/gentle-ai) para ajustar el foco al riesgo y [pstack architect](https://github.com/cursor/plugins/blob/main/pstack/skills/architect/SKILL.md) para reconsiderar parches repetidos.

## DH-23 · Respuestas a las decisiones de la noche · 2026-12-31

El usuario respondió «de acuerdo con todas, anotalo» a siete recomendaciones.

- **Lazo.** Sigue leyendo PDF, fotos y escaneados dentro del teléfono. El respaldo cifrado espera a que se pruebe en un teléfono. Todavía no se usa con documentos reales.
- **Fábrica.** El registro queda como está (DH-21). Todavía no pasa a la rama principal, antes se prueba en otro trabajo. Si se adopta, el detector de cambios en las pruebas se reemplaza por la regla simple.

**Regla simple, corregida el 2026-12-31.** El usuario respondió «sí, cambiá el rótulo en DevBoard y corregí DH-23». Si una prueba que ya existía pierde más líneas de las que gana, o cambia un comando que ya existía en `package.json`, pide motivo y revisión. La redacción anterior era «cualquier cambio en un script o un archivo de pruebas pide motivo y revisión».

- **Motivo.** Sobre las 33 tareas de la noche, la anterior habría pedido revisión en 28, porque casi todo trabajo agrega pruebas. El detector actual la pidió en 7. La corregida la pediría en 3.
- **Límites.** No nota una prueba debilitada sin perder líneas, y de esos 3 avisos uno era falsa alarma. Se midió sobre una sola noche ya terminada.
- **Alcance.** Cambia solo el texto. `factory/` conservó su detector hasta DH-25.

**Prueba en otro trabajo.** El usuario respondió «sí, arrancá con SAAS NUEVA» a probar la fábrica en una copia local, con dos arreglos de pagos, pagos simulados, sin subir nada y revisión final de otro modelo. Después respondió «si» a sumar C2 en la misma copia, otra vez con revisión final de otro modelo. El resultado está en [estado](STATUS.md). La adopción sigue sin decidirse.

## DH-24 · Frenos de texto después de la primera noche · 2026-12-31

El usuario respondió «sí, sumá los tres textos y las dos frases» a las propuestas de la Arena sobre la primera noche. Son reglas escritas, sin mecanismo que las haga cumplir. No cambian `factory/` ni la regla de reemplazo del detector (DH-23).

1. **Producto completo.** Antes de entregarlo, otra sesión autorizada lo revisa contra el pedido, incluido lo de riesgo medio. Motivo: los dos errores graves de Lazo estaban en una tarea de riesgo medio que nadie más revisó. Adapta la revisión final de [Superpowers](https://github.com/obra/superpowers).
2. **Condición de fin.** El mandato dice qué podrá hacer el usuario con cada producto y en qué dispositivo. Eso va antes que mejorar herramientas. Adapta la guía nocturna de [pstack](https://github.com/cursor/plugins/tree/main/pstack).
3. **Una ronda más.** Endurece DH-22: tras el aviso se continúa una sola vez, mirando solo la corrección y contando juntas las tareas del mismo problema. Adapta [Gentle AI](https://github.com/Gentleman-Programming/gentle-ai) y Superpowers.
4. **Qué bloquea.** Un control obligatorio fallido o un daño que sufriría un usuario real. Lo demás se anota. Límite: algo raro pero serio puede quedar solo anotado. Adapta pstack y Gentle AI.
5. **Decisiones a la vista.** El informe lista lo que se decidió por el usuario y lo que quedó sin revisar. Adapta Superpowers.

A cambio se recortaron cuatro pasajes repetidos o que el tope vuelve innecesarios. El método pasa de 2.583 a 2.682 palabras, sin cambiar límites. Si en dos entregas la revisión de producto no encuentra nada útil, proponer quitarla. Si se incumple el tope de rondas, evaluar que el programa bloquee. El análisis está en `.devharness/taller/arena-orquestacion/sintesis`, fuera de Git.

## DH-25 · Pendientes de la Arena en la fábrica · 2026-12-31

Después del ensayo en SAAS NUEVA, el usuario respondió «sí, hacé los cuatro cambios y lo de Node, sin subirlo».

1. **Regla corta.** Reemplaza al detector de cambios en las pruebas, con el texto de DH-23. Cierra también lo que DH-21 había dejado para la adopción.
2. **Dictámenes.** Exigen una sesión iniciada y cada delegación dictamina una vez. Las órdenes que escriben ya no aceptan una sesión sin nombre. Límite: un dictamen mal cargado se corrige con otra delegación.
3. **Rótulos.** «Certificada» se divide en «revisada» y «controles en verde», como en DevBoard. No cambia qué necesita revisión.
4. **Casos D11 y D12.** Cubren la revisión del producto completo y el tope de rondas. Comprueban que la guía lo diga, no que un agente lo cumpla.
5. **Node.** `cerrar` frena si la terminal usa una versión que el proyecto no admite.

**Interpretación propia.** Un control que los comandos del backlog nombran con su ruta cuenta como prueba, aunque no esté en una carpeta de pruebas. Sin eso se podría vaciar el verificador sin aviso. No cambió la medición. Pasar la fábrica a la rama principal sigue sin decidirse.

## DH-26 · Probabilidad y daño de cada hallazgo · 2026-12-31

El usuario trajo la captura de un tuit que propone pedirle al revisor la probabilidad de cada problema, y respondió «sí, agregá las dos frases y prepará la propuesta para Lazo».

- **Regla.** Por cada hallazgo, el revisor dice qué tiene que pasar, qué tan probable es en el uso previsto y qué daño causa. Lo raro se anota, salvo que pierda datos, dinero o privacidad. Está en [entrega](../method/delivery.md) y en la consigna que imprime `delegar`.
- **Motivo.** El detector tuvo ocho rondas sobre casos cada vez más raros. En SAAS NUEVA dos bloqueos llegaron con el mismo peso y no eran igual de graves. También cubre el límite del punto 4 de DH-24.
- **Límites.** La probabilidad es una estimación del modelo. Un control obligatorio fallido sigue bloqueando. Quedan 14 palabras libres en implementación.
- **Cómo se comprueba.** En el próximo encargo, cada hallazgo debe traer los tres datos y ninguna ronda debe abrirse por un caso raro sin daño serio.

## DH-27 · Acceso corto por nombre · 2026-12-31

El usuario pidió simplificar el comienzo y, con el texto exacto a la vista, respondió «sí, instalalo en los dos y mové el viejo».

- **Acceso.** `/dev-harness` en Claude y `$dev-harness` en Codex, con un pedido, solos o con «trabajo largo». Es el mismo archivo corto en `~/.claude/skills/dev-harness` y `~/.agents/skills/dev-harness`. Manda a la skill de este repositorio y al [registro](registro.md) para la fábrica.
- **Arnés de siete etapas.** Tenía el mismo nombre en Codex. Pasó completo a `~/.agents/respaldo/dev-harness-siete-etapas`. Para volver, se intercambian las carpetas.
- **Motivo.** Había que pegar una ruta en cada hilo y la fábrica pedía un archivo y comandos que puede preparar el agente.
- **Límites.** Usa lo que esté abierto en `C:/dev/dev-harness`, también un cambio a medio hacer. La condición de activarse solo por nombre es texto, no un bloqueo. Sigue la parte de DH-17 sobre activación automática, que no se decidió. El acceso no autoriza delegar, gastar ni publicar.
- **Cómo se comprueba.** En un hilo nuevo, el agente debe abrir la [entrada](../method/route.md) de este repositorio sin que el usuario pegue rutas.

## DH-28 · Cada hilo se anota solo · 2026-12-31

El usuario vio que un hilo lanzado con el arnés no aparecía en DevBoard y pidió que saliera cualquiera que lo use. Respondió «sí, que el arnés se anote solo, apenas terminen los tres» y después aprobó el encargo. En DevBoard es ADR 23.

- **Regla.** Quien usa el arnés para cambiar algo anota en el registro qué hilo es, en qué proyecto, qué hace y cómo terminó. Una pregunta suelta no se anota.
- **Qué no es.** Figurar no da permisos ni reemplaza un mandato. Tampoco es evidencia. Se guarda aparte de las ejecuciones y no cambia qué cuenta como revisado.
- **Alternativa descartada.** Que DevBoard lea los chats de T3. Dependería de cómo T3 guarda sus datos y habría que adivinar cuáles usan el arnés.
- **Límite.** Depende de que el agente siga la instrucción. Si no la sigue, ese hilo no aparece.
- **Adopción.** Aprobada por el usuario: «Claro que habría que activarlo para todos los agentes que usen el arnés». Se activó después de la revisión, que pidió escribir completas las órdenes de cierre y aclarar que un subagente no se anota.

## DH-29 · Cuatro entregas de la auditoría · 2026-12-31

El usuario pidió «orquesta las cuatro entregas que proponés» con el arnés, Opus y Astra Mid en modo automático. Autorizó «Sí, commits locales sin subir». Ese permiso corresponde a este encargo.

1. **Integridad.** La aceptación queda en la versión que vio el usuario. Si se descarta al revisor, su aprobación deja de respaldar el cierre. Las observaciones siguen contando.
2. **Continuidad.** Una ejecución autorizada puede resolver la revisión pendiente de un cierre anterior. Para reutilizarlo cuentan los controles comunes y el riesgo actual.
3. **Autonomía.** Acotar la espera de verificadores vencidos, consultar las cuotas antes de delegar y mostrar impedimentos aunque los comandos hayan pasado.
4. **Medición y simplificación.** Distinguir cumplimiento, defectos posteriores, intervención humana, revisión y costo observado. Actualizar las guías sin aumentar límites ni quitar garantías.

La auditoría reprodujo cierres que arrastraban aceptación o revisión, una deuda imposible de resolver en la ejecución siguiente y un verificador que no terminaba. Los detalles operativos están en el [registro](registro.md). Siguen pendientes la evaluación en dos encargos reales y cualquier decisión de usar la fábrica por defecto.

## DH-30 · Corregir lo que encontró la revisión de DH-29 · 2027-01-01

El usuario pidió revisar la implementación con Opus y, ante los hallazgos, respondió «soluciona». Se hizo con commits locales sin subir, como en DH-29.

1. **Registros de ejemplo comunes.** DevHarness y DevBoard repiten las mismas reglas en dos códigos. Cada uno las prueba ahora con una copia de los mismos casos. Se descartó compartir código, porque DevBoard no depende de este repositorio.
2. **La versión del registro sigue en 1.** DH-29 cambió qué significan algunos hechos sin avisarle al lector. Subirla ahora haría que DevBoard rechace todos los eventos, y ninguna ejecución guardada tiene esos casos. El próximo cambio de significado lleva su caso de ejemplo en los dos repositorios.
3. **Retirar una aprobación terminada.** Se admite después del cierre, solo para revisiones y solo para dar de baja. Antes una aprobación equivocada no se podía corregir.
4. **Aceptar exige el commit.** Si es optativo, el camino habitual sigue aceptando la última versión aunque el usuario haya visto otra. Los registros viejos sin commit se siguen leyendo.
5. **Dos ramas fusionadas.** Si cerraron la misma tarea y ningún cierre contiene al otro, vale el peor respaldado. Antes decidía el orden de lectura, y los dos programas podían responder distinto.
6. **Retirar con la ejecución cerrada no pide sesión,** igual que aceptar, porque ya no se pueden iniciar. Retirar solo frena, nunca aprueba.
7. **Una observación sobrevive al daño de su registro.** Perder la salida, un renglón o el sello no corrige lo observado. Una aprobación en el mismo caso sí deja de contar.

**Límite.** Nada comprueba que las dos copias de los casos sigan iguales.

## DH-31 · Probar en una copia limpia al cerrar · 2027-01-01

El usuario compartió el [auditor de Cursor](https://github.com/cursor/cookbook/tree/main/software-factory/agent-readiness) y, ante las propuestas, respondió «Dale, sumá la prueba en copia limpia al cierre». Las demás ideas no están aprobadas.

- **Regla.** Con `preparar` en el backlog, `cerrar` instala y prueba en una copia temporal del commit. El detalle está en el [registro](registro.md).
- **Motivo.** Un archivo que Git ignora puede hacer pasar un control en esta PC y fallar en cualquier otra.
- **Optativo por proyecto.** El programa no puede adivinar cómo se instala cada uno. Sin `preparar` sigue como antes y `cerrar` lo avisa.
- **Interpretación propia.** Una preparación que falla no gasta un intento, porque puede ser la red y todavía no se probó el trabajo.
- **Corregido tras revisarlo.** La limpieza podía borrar una carpeta ajena con el mismo nombre, y un control que cambiaba de commit podía certificar otro. Ahora la carpeta es nueva cada vez y se comprueba el commit. Un primer arreglo todavía buscaba restos de cortes anteriores y otra revisión mostró que podía borrar un repositorio puesto en ese lugar. Se eliminó esa limpieza en vez de sumarle condiciones. El costo es que un corte deja una carpeta temporal.
- **Descartado.** Docker y el auditor completo. Pide WSL 2 en Windows y está pensado para equipos con muchos cambios por semana.
- **Límites.** Un control que va a otra versión y vuelve puede aprobar algo que no probó. No se intenta detectar: un comando puede engañar de muchas maneras, y los elige el usuario. La copia no aísla de los programas instalados, las variables de entorno ni la red. Las carpetas de Lazo y SAAS NUEVA no se tocaron, así que todavía no la usan.

## DH-32 · Decir quién revisó · 2027-01-01

Un hilo anterior terminó trabajo delicado sin que lo mirara otro agente y sin avisarlo. El usuario preguntó por qué y, ante la propuesta de tres puntos, respondió «dale, hacé los tres puntos con commits locales».

- **Regla.** El agente dice quién revisó. Con riesgo alto, una regla repetida en otro programa o varias entregas juntas, pide que revise otra sesión. Si no ocurre, cierra como «sin revisar por otro». Está en [entrega](../method/delivery.md).
- **Queda anotado.** El cierre de un hilo lleva `--reviso otro`, `yo` o `nadie`. Si falta, el arnés lo recuerda y queda como «no se sabe». DevBoard lo muestra junto al hilo. El formato está en el [registro](registro.md).
- **Errores a propósito.** Con riesgo alto o crítico, la consigna de `delegar` le pide al revisor romper hasta cinco cosas en una copia y ver si las pruebas lo notan. Lo que se escape se anota y no abre otra ronda. En DH-30 ese ensayo mostró once errores que pasaban sin aviso.
- **Pedir, no lanzar.** Otra revisión gasta cuota, así que sigue haciendo falta la autorización del usuario o del mandato.
- **Motivo.** La decisión de revisar quedaba en el agente y nadie se enteraba si no lo hacía.
- **Límites.** Es una instrucción y puede no cumplirse. En un hilo, quién revisó lo dice el agente y no se comprueba. Solo una ejecución con mandato lo demuestra. Quedan 2 palabras libres en implementación.
- **Cómo se comprueba.** Caso D13 de los [casos](../evals/cases.md).
