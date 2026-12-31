# Registro de la fábrica

Experimental, DH-21. Un programa de Node sin dependencias (`factory/cli.ts`) anota hechos y comprueba permisos, plazo y evidencia. Decide quien dirige. No llama a modelos, no hace commits y no usa la red. El [método](../method/route.md) se puede usar sin él.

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

`cerrar` exige commit nuevo y árbol limpio, y ejecuta a la vez los verificadores del proyecto y los de la tarea. Con riesgo alto o crítico la certificación queda pendiente hasta registrar la revisión independiente de ese mismo commit. Después de un corte, `retomar` contrasta el registro con Git y el disco, y `tomar` pasa la tarea a la sesión nueva.

## Formato de un evento

```json
{"v":1,"id":"uuid","n":1,"ts":"2026-12-31T01:10:00.000-03:00","ejecucion":"id","sesion":"opus-1","tipo":"tarea.empezada","arnes":"SHA","proyecto":"lazo","tarea":"archivo-local","commit":"SHA","datos":{}}
```

`n` crece de a uno por sesión y permite notar tramos perdidos. Los tipos y sus controles están en `factory/events.ts`. Para agregar un campo, sumalo en `datos`. Un cambio que rompa lectores exige otra `v`.

Los consumidores leen sin escribir. Deben ignorar una línea final truncada, descartar repetidos por `id`, informar los huecos y no dar por activa una sesión solo porque no figura terminada.

## Límites

- Detecta un mandato cambiado, pero no impide que un agente con permiso de escritura rehaga toda la carpeta. La autoridad sigue en el pedido del usuario.
- El filtro de secretos reconoce formatos comunes. No reemplaza el cuidado al escribir.
- Un verificador puede seguir corriendo si se mata a quien lo lanzó. Antes de repetir, mirá los procesos.
- La cuota sale de las cachés de T3. Con más de una hora de antigüedad figura como desconocida.
