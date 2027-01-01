# Registro de la fábrica

Experimental, DH-21. Un programa de Node sin dependencias (`factory/cli.ts`) anota hechos y comprueba permisos, plazo y evidencia. Decide quien dirige. No llama a modelos, no hace commits y no usa la red. El [método](../method/route.md) se puede usar sin él.

## Cuándo volver a evaluar una tarea

Desde el tercer dictamen observado de delegaciones distintas para el mismo proyecto y tarea en una ejecución, `revision`, `siguiente` y `delegar --rol revisión` avisan que toca [reevaluar](../method/delivery.md). Una aprobación de esa tarea reinicia la cuenta. Cambiar de sesión o commit o revisar otra tarea no suma una ronda por sí solo. El aviso no bloquea, certifica ni sustituye revisiones.

Antes de lanzar al revisor, transmitile también la consigna que imprime `delegar`. Al recibir el aviso, registrá la decisión con `anotar --tipo hito --proyecto … --tarea … --texto …`. Por ejemplo, postergar una excepción rara y dejar el control observado, o continuar hasta demostrar que un corte no pierde originales.

## Qué guarda y dónde

| Pregunta | Fuente |
| --- | --- |
| Qué está autorizado y hasta cuándo | `mandato.json`, sellado al abrir. Si cambia, la ejecución se detiene |
| Qué trabajo existe | `docs/backlog.json` de cada proyecto, en Git |
| Qué pasó | `eventos/<sesión>.jsonl`, un archivo por sesión, solo se agregan líneas |
| Con qué evidencia | `salidas/*.log`, con su huella en el evento |

La ejecución vive en `.devharness/fabrica/<id>` de DevHarness, fuera de Git. El estado se calcula siempre desde los eventos.

## Recorrido

```powershell
$env:DEVHARNESS_SESION = 'opus-1'
node factory/cli.ts abrir --mandato C:\ruta\mandato.json
node factory/cli.ts sesion --modelo claude-opus-5-6 --esfuerzo high --rol dirección --herramienta t3
node factory/cli.ts siguiente
node factory/cli.ts empezar --proyecto lazo --tarea archivo-local
node factory/cli.ts cerrar --proyecto lazo --tarea archivo-local
node factory/cli.ts ayuda
```

`cerrar` exige commit nuevo y árbol limpio, y ejecuta a la vez los verificadores del proyecto y los de la tarea. Repite los controles de mandato, plazo, rama y commit antes y después. La certificación queda pendiente de una revisión independiente de ese mismo commit cuando el riesgo es alto o crítico, o cuando la aceptación o los controles cambiaron en el camino. Una tarea completada se puede retomar solo si dejó de valer, por una observación, evidencia perdida, un commit que ya no está, otro pedido o un registro incompleto. El dictamen lo firma una delegación con rol `revisión` de esa tarea y vale solo para el commit que miró. Cada delegación dictamina una vez y hace falta una sesión iniciada para anotarlo. Uno adverso retira la certificación, también si lo firmó otra ejecución. Entre ejecuciones no se comparan relojes: lo levanta la misma que observó u otro commit. La certificación no se guarda: cada lectura la deduce de la evidencia. Si una salida guardada falta o cambió, figura «sin evidencia». Una tarea admite un solo implementador delegado a la vez. Después de un corte, `retomar` contrasta el registro con Git y el disco, y `tomar` pasa la tarea a la sesión nueva.

**Qué respalda un cierre.** «Revisada» significa que otra sesión aprobó ese mismo commit. «Controles en verde», que pasaron sus verificadores y nadie más lo miró. Son los mismos rótulos de DevBoard.

**Cuándo pide motivo y revisión (DH-23).** Si cambian la aceptación, el riesgo o los comandos del backlog. Si una prueba que ya existía pierde más líneas de las que gana. Si cambia o desaparece un comando que ya existía en algún `package.json`. Cuenta como prueba lo que está en una carpeta de pruebas, termina en `.test` o `.spec`, o es un control que los comandos del backlog nombran con su ruta. No nota una prueba más débil del mismo largo ni un control al que se llega por otro script.

**Con qué Node corre.** Antes de verificar, `cerrar` compara el `node` de la terminal con `engines.node` de `package.json` o, si no está, con la versión mayor de `.nvmrc` o `.node-version`. Si no sirve, frena sin gastar un intento. Un rango que no reconoce no frena.

## Varias ejecuciones

Cada mandato abre una ejecución nueva y las anteriores quedan guardadas al lado, solo para leer. `siguiente` no ofrece lo que otra ya terminó, da por cumplidas esas dependencias y recuerda cómo quedó lo pausado, bloqueado u observado. También lista lo terminado sin revisar. Una tarea terminada cuenta solo si su commit sigue en la historia de la carpeta, nadie la observó, su evidencia está intacta, se sigue pidiendo lo mismo, y su registro está completo y coincide con el sellado. Si le faltan hechos se vuelve a ofrecer, con el aviso. Tampoco se le cree dentro de esa ejecución: sus cierres figuran «sin evidencia» y hay que seguir en una nueva. Una línea cortada a medio escribir no cuenta como hecho perdido. Los proyectos se reconocen por carpeta, no por nombre. No se puede empezar donde otra ejecución vigente tiene una tarea en curso o una delegación que implementa, aunque dos órdenes simultáneas de ejecuciones distintas podrían no verse.

## Usarlo en otro proyecto

1. Copiá [examples/backlog.json](../examples/backlog.json) como `docs/backlog.json` del proyecto, escribí las tareas y hacé el commit. `verificar` lleva los comandos que deben pasar siempre. Una tarea puede sumar los suyos.
2. Copiá [examples/mandato.json](../examples/mandato.json) fuera del proyecto. Completá la ruta completa del proyecto, la cita del usuario, la rama, los objetivos y el fin con zona horaria. `delegacion` vacía significa que no se puede delegar. En `cuotas` va el porcentaje de uso en que se deja de usar cada proveedor.
3. Corré `abrir`, `sesion` y `siguiente`. El mandato queda sellado, así que la copia ya no hace falta.

El riesgo `alto` o `critico` exige una revisión independiente. Una tarea cuyo objetivo no está en el mandato no se ofrece ni se puede empezar. DevBoard muestra la ejecución sin configurar nada más.

## Formato de un evento

```json
{"v":1,"id":"uuid","n":1,"ts":"2026-12-31T01:10:00.000-03:00","ejecucion":"id","sesion":"opus-1","tipo":"tarea.empezada","arnes":"SHA","proyecto":"lazo","tarea":"archivo-local","commit":"SHA","datos":{}}
```

Cada decisión lleva una clase: `autonoma`, `ratificar` o `estrategica`. Las dos últimas esperan al usuario y por eso piden recomendación y consecuencias de cada respuesta. `detallar` las completa en una ya anotada. `decidir` anota su respuesta con la cita (`ratificada`, `rechazada` o `postergada`, que es un «todavía no») y `aceptar` hace lo mismo con una tarea. Las dos se pueden usar después del plazo.

Un cierre sin verificación aprobada del mismo commit no vale, aunque la línea exista. `n` crece de a uno por sesión y permite notar tramos perdidos. Los tipos y sus controles están en `factory/events.ts`. Para agregar un campo, sumalo en `datos`. Un cambio que rompa lectores exige otra `v`.

Los consumidores leen sin escribir. Deben ignorar una línea final truncada o marcada con `#cortada`, tomar cualquier otra que no se lea como un hecho perdido, descartar repetidos por `id`, informar los huecos y no dar por activa una sesión solo porque no figura terminada.

## Hilos sin ejecución

La mayoría de los hilos no tiene mandato. Para que igual se vean, quien va a cambiar algo se anota (DH-28). Es un aviso: no da permisos, no es evidencia, no cambia ninguna certificación y las demás órdenes no lo leen.

```powershell
node C:/dev/dev-harness/factory/cli.ts hilo empezar "Corregir el total del carrito" --modelo claude-opus-5-6
node C:/dev/dev-harness/factory/cli.ts hilo avance "Falta probar en el teléfono"
node C:/dev/dev-harness/factory/cli.ts hilo terminado "Total corregido y probado"
```

El cierre puede ser `terminado`, `a-medias` o `abandonado`. La frase de `avance` es optativa. El id del hilo y la herramienta salen del entorno (T3, Codex o Claude), y la carpeta, el repositorio, la rama y los commits, de Git. Se pueden indicar con `--hilo`, `--herramienta`, `--ruta` y `--commit`. Sin id conocido, `empezar` inventa uno y lo muestra para sumarlo a las órdenes siguientes. Una frase de más de 300 caracteres se recorta y una que parece tener un secreto se rechaza.

Si algo falla, la orden dice «No se anotó», el motivo y termina con código 0. Con un Node anterior a 24 ni siquiera arranca. En los dos casos el trabajo sigue.

### Formato

Un archivo por hilo en `.devharness/hilos/*.jsonl` del repositorio principal de DevHarness, aunque la orden salga de otra copia de trabajo. El nombre del archivo no significa nada, el id está adentro. `candados/` no es parte del formato. Para ensayar sin tocar el registro real, `DEVHARNESS_HILOS` indica otra carpeta.

```json
{"v":1,"id":"uuid","n":1,"ts":"2026-12-31T18:36:31.491-03:00","hilo":"id de la herramienta","arnes":"SHA","tipo":"hilo.empezado","texto":"Corregir el total del carrito","carpeta":"C:/copias/tienda-7","repositorio":"C:/dev/tienda","proyecto":"tienda","herramienta":"t3","modelo":"claude-opus-5-6","base":"SHA","rama":"arreglo"}
{"v":1,"id":"uuid","n":2,"ts":"2026-12-31T18:50:02.120-03:00","hilo":"id de la herramienta","arnes":"SHA","tipo":"hilo.avance","texto":"Falta probar en el teléfono","rama":"arreglo"}
{"v":1,"id":"uuid","n":3,"ts":"2026-12-31T19:04:10.007-03:00","hilo":"id de la herramienta","arnes":"SHA","tipo":"hilo.terminado","texto":"Total corregido y probado","rama":"arreglo","resultado":"terminado","commit":"SHA"}
```

- **Siempre están** `v`, `id`, `n`, `ts`, `hilo`, `arnes` y `tipo`. En `hilo.empezado`, también `texto`, `carpeta`, `repositorio`, `proyecto` y `herramienta` (`t3`, `codex`, `claude`, `desconocida` u otra indicada). En `hilo.terminado`, también `texto` y `resultado`. El resto puede faltar.
- **`carpeta` y `repositorio`.** Difieren cuando el hilo usa una copia de trabajo aparte. Para agrupar por proyecto usá `repositorio`. `proyecto` es solo el nombre de esa carpeta, no el del mandato.
- **`commit`.** Es el de la carpeta al terminar y falta si es igual a `base`. Si otro hilo trabajó en la misma carpeta, puede ser suyo. No prueba nada.
- **`reloj`.** Aparece si la hora del equipo quedó atrasada, igual que en las ejecuciones.

### Cómo leerlo

Ordená por `n` dentro de cada archivo. Cada `hilo.empezado` abre un trabajo nuevo, que llega hasta el siguiente. Un hilo puede tener varios. Si uno empieza sin que el anterior terminara, el anterior quedó «sin cierre». Si hay más de un `hilo.terminado` en el mismo trabajo, vale el último.

Para el último trabajo de cada hilo:

| Qué hay | Qué decir |
| --- | --- |
| `hilo.terminado` | Su `resultado`, con la frase |
| Sin terminar y última señal de hace 30 minutos o menos | «En curso», con la hora de esa señal |
| Sin terminar y última señal más vieja, o con fecha futura | «Sin señal desde» esa hora |

Una señal es cualquier línea del trabajo. «Sin señal» no significa que falló ni que terminó: el agente pudo olvidarse, cortarse o seguir trabajando. Nunca digas «activo» sin una señal reciente ni deduzcas un cierre. Los 30 minutos son una elección del lector, no parte del formato.

Las líneas dañadas se tratan como en las ejecuciones: se ignora una final truncada o una marcada con `#cortada`, y cualquier otra ilegible, o un salto en `n`, es un hecho perdido que conviene mostrar. Ignorá los campos y tipos que no conozcas. Un cambio que rompa lectores exige otra `v`.

## Límites

- Detecta un mandato cambiado, pero no impide que un agente con permiso de escritura rehaga toda la carpeta. La autoridad sigue en el pedido del usuario.
- Los archivos ignorados por Git, como las dependencias instaladas, influyen en la verificación y no quedan identificados.
- El filtro de secretos reconoce formatos comunes. No reemplaza el cuidado al escribir.
- Un verificador puede seguir corriendo si se mata a quien lo lanzó. Antes de repetir, mirá los procesos. Los candados sí se liberan solos, porque son bloqueos del sistema.
- Los hilos dependen de que el agente cumpla la indicación. El que no se anota no aparece. Un agente lanzado desde la terminal de otro hilo puede heredar su id, salvo que use `--hilo`. Un entorno que no deja escribir fuera del proyecto tampoco permite anotarse.
- La cuota sale de las cachés de T3. Con más de una hora de antigüedad figura como desconocida.
