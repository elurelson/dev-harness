# dev-harness · 0.2 experimental

Un método en Git y Markdown para decidir qué hacer, pasar de una conversación a un repositorio y volver con evidencia. El usuario elige la herramienta y mantiene el control sobre el trabajo autorizado.

## Primer uso, sin instalación

Abrí [la tabla de entrada](method/route.md) junto con las instrucciones del proyecto. Si querés probar el recorrido sin otro agente, leé la ficha de [selección del modelo](examples/selection.md), redactá el próximo paso y comparalo con la ida y el retorno del ejemplo. Repetí entrando por la [skill opcional](skills/dev-harness/SKILL.md).

Para usarlo con un agente que pueda leer ambos repositorios, desde el proyecto de trabajo podés pegar:

> Usá C:\dev\dev-harness\method\route.md. En este proyecto, sigamos con la selección del modelo. Solo lectura. Recuperá el acuerdo vigente, contrastalo con lo implementado y dejame un retorno breve para seguir planificando en ChatGPT.

Para otra tarea cambiá el objetivo y el permiso. Con la coordinadora, reemplazá la ruta por `C:\dev\dev-harness\skills\dev-harness\SKILL.md`. En un chat sin disco usá el [fragmento para ChatGPT](adapters/chatgpt.md) y los textos revisados que elijas compartir. Si el proyecto es nuevo, la [plantilla mínima](method/continuity.md) permite empezar a mano.

Ejemplo con implementación autorizada en un proyecto que ya acordó la exportación de informes.

> Usá C:\dev\dev-harness\method\route.md. Implementá localmente la exportación CSV acordada en el plan. Comprobá al reabrir el archivo que se conservan las columnas y los textos con comas. Informá resultados y pendientes. Sin commit ni publicación.

## Pasar acuerdos de ChatGPT al repositorio

1. Con [continuity.md](method/continuity.md) disponible en el chat, pedí «Consolidá los acuerdos de esta rama en Markdown. Conservá las condiciones y separá lo pendiente».
2. Revisá el bloque y pegalo en el agente del proyecto junto con «Usá el método de continuidad. Contrastá este bloque con el árbol actual y mostrame los cambios propuestos por archivo. Solo lectura».
3. Revisá las diferencias y autorizá únicamente las que quieras guardar. Podés ensayar con el [caso C1](evals/cases.md).

## Consultar según necesidad

- [Etapas y decisiones abiertas](method/route.md) · [Memoria y traspasos](method/continuity.md) · [Riesgo y corrección](method/checks.md) · [Estándares](method/standards.md).
- [Distribución y reversión](docs/distribution.md) · [Procedencia](docs/origins.md) · [Casos de evaluación](evals/cases.md).
- Para desarrollar este repositorio, consultá [AGENTS](AGENTS.md), [estado](docs/STATUS.md) y [decisiones](docs/DECISIONS.md).

Leer el método solo requiere los archivos. Git permite contrastar cambios, fijar versiones y recuperar el historial. Los scripts auxiliares usan Git y PowerShell 7. No hay dependencias de una aplicación, un servicio de memoria ni un proveedor de modelos.
