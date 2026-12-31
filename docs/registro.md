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

## Límites

- Detecta un mandato cambiado, pero no impide que un agente con permiso de escritura rehaga toda la carpeta. La autoridad sigue en el pedido del usuario.
- Los archivos ignorados por Git, como las dependencias instaladas, influyen en la verificación y no quedan identificados.
- El filtro de secretos reconoce formatos comunes. No reemplaza el cuidado al escribir.
- Un verificador puede seguir corriendo si se mata a quien lo lanzó. Antes de repetir, mirá los procesos. Los candados sí se liberan solos, porque son bloqueos del sistema.
- La cuota sale de las cachés de T3. Con más de una hora de antigüedad figura como desconocida.
