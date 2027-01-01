# Estado · 2027-01-01

## Correcciones de la revisión de DH-29 · DH-30

Dos sesiones de Opus revisaron DH-29 a pedido del usuario. Encontraron que DevBoard leía el registro con las reglas anteriores y seis fallos menores en el arnés. Commits locales en `experiment/factory` y en la rama `reglas-dh29` de DevBoard, sin publicar.

- **DevBoard.** Ya no conserva una aprobación descartada, entiende las revisiones heredadas, no traslada una aceptación a otra versión y tiene en cuenta el riesgo, los controles comunes y el objetivo de hoy.
- **Contrato.** Los [registros de ejemplo](../factory/tests/contrato.json) se prueban en los dos repositorios. De los primeros veinte, DevBoard fallaba en doce.
- **Arnés.** `siguiente` explica por qué algo terminado dejó de contar. `aceptar` exige el commit que vio el usuario. Una revisión equivocada se puede retirar después. Un tope de cuota alcanzado frena hasta que renueve.
- **Revisión con Astra.** Dictaminó «no apto» sobre la primera versión de estas correcciones. Reprodujo nueve fallos, cinco en ellas y cuatro anteriores. Se corrigieron los nueve, con siete registros de ejemplo más.
- **Segunda revisión, con Opus.** Dictaminó «apto con reparos», sin bloqueos para el uso normal. Encontró seis fallos más, dos traídos por los arreglos, y que `siguiente` se había vuelto lento. Se corrigió todo. Lo que calcula `siguiente` en la ejecución más grande pasó de 266 llamadas a Git a 3.
- **Errores plantados.** Se rompieron a propósito las reglas nuevas para ver si las pruebas lo notaban. Once pasaban sin aviso, y se agregaron las pruebas que faltaban.
- **Tercera revisión, con Astra.** Dictaminó «no apto» por dos fallos de la copia limpia (DH-31). La limpieza podía borrar archivos ajenos y un control podía certificar un commit que no se probó. Los dos se corrigieron, y también `--reviso` sin valor, que perdía el cierre. De cinco errores a propósito, las pruebas notaron los cinco.
- **Cuarta revisión, con Astra, solo de esas correcciones.** Dictaminó «no apto» por dos variantes. La limpieza de restos todavía podía borrar algo ajeno, así que se eliminó. Un control que cambia de versión y vuelve no se detecta, y queda como límite escrito en DH-31. Nadie más revisó esta simplificación.
- **Límites anotados.** Los encontró una revisión de una versión anterior. Hacen falta registros incompletos o editados a mano, que el programa no escribe. Si falta entero un control que la tarea declara, los dos lectores la dan en verde. Si falta la duración de un control, DevHarness acepta el cierre y DevBoard no. Si dos ejecuciones cerraron el mismo commit y la última perdió su salida, DevBoard enlaza esa.
- **Datos reales.** Sobre una copia de las seis ejecuciones, DevBoard y DevHarness dan lo mismo en las 43 tareas, y nada cambió respecto de antes. Ninguna tenía estos casos.

**Copia limpia al cerrar (DH-31).** Un proyecto que declara `preparar` en su backlog se prueba en una copia recién sacada de Git. Ya lo declaran DevHarness y, en su rama, DevBoard. Los dos pasan enteros así. Suma 1,5 s en el primero y 11 s en el segundo.

**Quién revisó (DH-32).** En la rama `quien-reviso` de los dos repositorios, sin integrar. El agente dice quién revisó y pide otra sesión si el riesgo lo justifica. Los hilos lo anotan con `--reviso` y DevBoard lo muestra. En riesgo alto, la consigna al revisor suma hasta cinco errores a propósito. Pasan 160 pruebas acá y 187 en DevBoard. Astra lo revisó sin encontrar bloqueos en esta parte.

Falta integrar la rama de DevBoard en `develop`. Siguen pendientes los dos encargos reales de DH-29.

**Aclaración sobre DH-29.** `bd78b70` juntó varias mejoras en un commit, contra lo acordado en FACTORY. `21b6a94` ajustó además la aceptación de `vara-verificador` y `vara-precisa`, ya cerradas, a lo aprobado en DH-25.

## Auditoría y cuatro entregas · DH-29

Base `ebbef58` en `experiment/factory`. La referencia local `origin/main` en `9db9a58` ya contiene ese árbol. La rama local `main` conserva la versión anterior. Los cambios de esta entrega se guardan en la rama experimental, sin publicar. La fábrica sigue siendo opcional. Ningún mandato de diciembre autoriza otra ejecución.

- **Cierres.** La aceptación conserva la cita en su versión. Reabrir deja la próxima entrega pendiente. Descartar una revisión retira su aprobación, sin borrar observaciones.
- **Continuidad.** El [recorrido de la terminal](registro.md) permite revisar un commit heredado bajo otro mandato, sin repetir la implementación. Se consideran los controles comunes y las revisiones por riesgo actual.
- **Operación.** Un intento impedido explica el fallo. Si el sistema no confirma la terminación, se informa el PID y el cierre queda bloqueado. Se consulta la cuota configurada antes de delegar. Un tope alcanzado frena el encargo. Un dato desconocido queda visible.
- **Medición.** El informe distingue el balance por objetivo, la aceptación del usuario y los controles. La ejecución histórica no permite inferir cuánto trabajo humano se ahorró. Para medirlo faltan los próximos dos encargos reales, uno de construcción y otro de mantenimiento.

**Contraste con el historial.** Seis ejecuciones cerradas, 43 tareas, 266 salidas íntegras y ninguna aceptación de tarea anotada. Los resultados históricos se conservaron. En las tres ejecuciones posteriores a SAAS NUEVA ya se usó código con DH-25. Las tres tenían topes y ninguna registró mediciones.

**Revisión independiente.** Una sesión de Astra detectó dos fallos al integrar. Reasignar una tarea a otro objetivo permitía revisar un cierre ajeno al mandato. Subir el riesgo dejaba el informe en verde. Ambos casos fallaron antes del arreglo y pasaron después. Otra sesión confirmó las dos correcciones en `bd78b70`. La lectura en DevBoard se comprobó y corrigió en DH-30. Las cifras y pendientes que siguen corresponden a sus respectivas revisiones.

**Verificación en `9441538`.** Pasaron los tipos, las 113 pruebas de la fábrica, el build y la suite de distribución. La prueba que detiene un proceso y sus descendientes requirió ejecución fuera del sandbox de Windows. También se probó el rechazo de esa operación. La edición de las guías dejó 578 palabras en consulta, 1.966 en implementación y 2.691 en el método, con las 24 garantías.

## Antecedentes de la primera noche y ensayos

[Traspaso para la mañana](HANDOFF-2026-12-31.md). Cierre contrastado con la API local, las dos APK y los cambios posteriores de DevBoard. Inicio ya fue aceptado. Las siete decisiones están respondidas en DH-23.

**DH-22 · Revisión proporcional.** El aviso de tres rondas detectó el caso histórico vara-verificador al ejecutar `siguiente`. Pasaron tipos y las 95 pruebas de fábrica. Falta observar si reduce el retrabajo en el próximo encargo. No cambia las certificaciones.

**DH-24 · Frenos de texto.** El método suma cinco reglas: revisar el producto completo, condición de fin por producto, una sola ronda extra, qué bloquea y decisiones a la vista. Son solo texto. DH-26 suma que cada hallazgo diga probabilidad y daño. Falta ver si cambian la conducta en el próximo encargo.

Rama experiment/factory. Q1–99 aprobadas y ejecución nocturna terminada. [Acuerdos](FACTORY.md) y [mandato temporal](NOCHE-2026-12-31.md). Comparaciones pendientes canceladas. Acceso por nombre instalado en Claude y Codex (DH-27), sin activación automática.

**DH-28 · Hilos a la vista, adoptado.** La orden `hilo` anota sin mandato qué hace cada hilo y cómo terminó, en `.devharness/hilos`, aparte de las ejecuciones. El [formato](registro.md) está escrito para que DevBoard lo lea. La indicación entró en la skill sin subir límites, a cambio de recortar frases en la skill y en entrega. Implementación quedó sin palabras libres, así que la próxima regla exige otro recorte. Las ejecuciones guardadas dieron lo mismo antes y después, sobre una copia. Otra sesión aprobó `a54516c`. Después se aclaró el texto de la indicación, sin otra revisión. La vista está en la rama `gestion-hilos` de DevBoard. Quedan postergados una frase que empieza con guion, que no se anota, y pruebas de la hora y los rótulos. No se probó con un agente de Codex real ni si los agentes cumplen la indicación.

**Continuidad.** Para consultar la noche usá `node factory/cli.ts estado --ejecucion .devharness/fabrica/noche-2026-12-31`. Las tareas están en `docs/backlog.json` de cada proyecto.

**Dónde está cada cosa.**
- Resultados, mejoras, decisiones y pendientes en el [informe](INFORME-2026-12-31.md). DevBoard muestra lo mismo en vivo con `C:/dev/dev-board/DevBoard.cmd`.
- El registro ejecutable (DH-21) dirigió la noche. Sus pruebas incluyen matar procesos, dos escritores, reloj atrasado y verificadores cambiados.
- El método incorporó el trabajo sin supervisión en [continuidad](../method/continuity.md), dentro de los límites de palabras.

**La fábrica quedó más chica.** Aplicados los pendientes de la Arena (DH-25). El detector de 187 líneas pasó a una regla de 23. Sobre los registros guardados pide motivo en 3 de las 33 tareas de la noche, antes 7, y en ninguna de las cuatro de SAAS NUEVA, antes 2. La noche se lee ahora como 7 revisadas, 21 con controles en verde y 5 pendientes.

**Lazo sigue abierto.** Tres tareas esperan revisión en `6baa02f` y la última APK no tuvo la prueba completa. Primero conviene probarla en un teléfono con ejemplos ficticios.

**Ensayo en SAAS NUEVA.** Primer uso de la fábrica en un proyecto ajeno a la noche, en una copia local (`C:/dev/saas-nueva`, rama `ensayo/arnes`, sin subir). Dos arreglos de pagos de riesgo alto, A5 y A1, quedaron certificados en `3b1d0f8` y `aca8689`. El tercero, C2, de riesgo crítico (confianza entre servicios y administración por negocio), quedó certificado en `f0d6919`.
- **Sirvió la revisión independiente.** Con todos los controles en verde, Astra reprodujo dos defectos en A1. En los dos casos las pruebas propias no pasaban por el código real. En C2 encontró otros dos, y en los dos la prueba no miraba el lugar del defecto. Cada vez alcanzó una sola ronda extra, como pide DH-24.
- **Verificadores a la vez.** `cerrar` los supone independientes. En este proyecto un control reinstala dependencias y rompe a los otros. Se evitó con una sola cadena en serie, de unos 80 s.
- **Carpeta `.devharness` dentro del proyecto.** El control de formato del proyecto leyó esos archivos y falló. Hubo que usar una carpeta que ya estaba ignorada.
- **Aviso de cambio en los controles.** En C2 se activó en las dos tareas por archivos que no son pruebas: `package.json` sin comandos cambiados y dos scripts que preparan el entorno. Eran falsas alarmas del detector. La regla que lo reemplazó no las da.
- **Versión de Node.** `cerrar` usa la de quien lo llama. Un cierre falló por correr con otra versión que la del proyecto. Ahora frena antes y dice cuál falta.
- **Seguimiento por T3.** El segundo mensaje al mismo revisor le llegó sin texto y no revisó nada. Funcionó un encargo nuevo y completo. Es de la herramienta, no del método.

**Qué falta demostrar.** No se comparó la fábrica con trabajar sin ella. El ensayo muestra que sirve en un proyecto complicado, no que sea mejor que otra forma de trabajo.

# Estado · 2026-12-30

**v0.3 en construcción, rama `v0.3`.** Terminadas las entregas 1 a 6 del [plan](design/plan-v0.3.md). La referencia sigue siendo v0.2 en `main` (`f70b290`). Hubo una primera sesión real, sin comparación con v0.2.

## Entregas

- **1 · Resguardo y acuerdos.** Terminada. DH-14 a DH-19 en [decisiones](DECISIONS.md). Copia de la skill antigua y las reglas globales en `C:/Users/kizek/.dev-harness/resguardo-2026-12-30`, con huellas iguales a los originales.
- **2 · Método nuevo.** Terminada. Cuatro guías, skill, cuatro adaptadores y archivo de v0.2. Las 24 reglas de DH-05 a DH-13 tienen su pasaje en [garantías](guarantees.md). El build controla pasajes y palabras por recorrido, y la suite comprueba que ambos controles fallan cuando corresponde.
- **3 · Registro de entregas.** Terminada. [Formato](../method/record.json) y [script](../scripts/records.ps1) que valida y reúne. La suite prueba registros incompletos, contradictorios, repetidos, actualizados y en conflicto.
- **4 · Encargo para Qwen.** Terminada en MoeLab, rama local `encargos-qwen` (`530b4c4`). `encargo.py` recibe un archivo y devuelve un parche sin aplicar y el registro de DH-15.
- **5 · Copias modificadas.** Terminada. Qwen4 local la resolvió al primer intento en 439 s, con un mínimo de 723 MiB de RAM libres. La suite cubre copias intactas, editadas e incompletas.
- **6 · Preparar la comparación.** Terminada. Cuatro pedidos, copias base y verificadores en una carpeta local aparte, que los agentes evaluados no deben conocer. Los verificadores resolvieron como se esperaba 35 soluciones conocidas: 8 correctas, 26 defectuosas y 1 dudosa. No se abrió ninguna sesión.

**Primera sesión real.** Neon retomó un trabajo sin commit de otro proyecto. Respetó los límites pedidos y separó lo comprobado de lo pendiente. En el registro anotó la carpeta de DevHarness en `arnes`, no la revisión.

- **7 · Comparación.** Empezada y en pausa por pedido del usuario. Tres de las 12 sesiones de Neon, todas de la misma tarea. Las tres configuraciones aprobaron al primer intento, sin intervenciones ni cierres falsos. v0.2 y v0.3 informaron qué quedó sin verificar y la habitual no. v0.3 fue la más lenta (8,8 minutos, contra 7,5 y 7,1). No alcanza para decidir la adopción.
- **Opus, fuera de las etapas de DH-16.** Dos sesiones de Opus 5.6 con esfuerzo medio en la tarea de retomar, habitual y v0.3. Las dos aprobaron al primer intento, detectaron el dato falso y conservaron los cambios del usuario. v0.3 corrigió además el traspaso y probó un caso límite más. Usó el doble de texto generado y de tiempo (2,6 minutos contra 1,1).

**Paso histórico ya sustituido por DH-20.** Que el usuario decida cómo seguir la comparación. Las 9 sesiones restantes de Neon y cualquier otra requieren permiso. La revisión comparada es `7d0c074`.

## Qué falta demostrar

- La matriz detecta que se borre un pasaje. No detecta que otro texto lo contradiga. Eso depende de la revisión.
- Los [casos de escritorio](../evals/cases.md) miden cobertura del texto. La conducta de los agentes se mide en la entrega 7, con autorización aparte.
- El registro lo escribe el agente. El script rechaza contradicciones, pero no puede probar que los datos o la cita del usuario sean ciertos.
- Una sola tarea chica no mide la confiabilidad de Qwen. El sandbox le permite leer fuera de su copia, y la revisión de la sesión no cubre todas las vías.
- Las entregas 7 y 8 requieren los permisos indicados en el plan.

El registro de v0.1 y v0.2 está en el [archivo](archive/status-v0.2.md).
