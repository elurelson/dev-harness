# DevHarness · 0.3 en prueba

Un método en Git y Markdown para que un agente entienda el pedido, trabaje dentro de tus permisos y demuestre el resultado. Sirve con Codex, Antigravity, Claude o ChatGPT. Vos elegís la herramienta y aceptás cada entrega.

## Usarlo

Abrí el hilo en la carpeta del proyecto y escribí `/dev-harness` en Claude o `$dev-harness` en Codex.

- **Con un pedido** trabaja con el método.
- **Sin nada más** cuenta en qué quedó el proyecto y propone un próximo paso.
- **Con «trabajo largo» y el pedido** el agente prepara la [fábrica](docs/registro.md) y te muestra resultado, exclusiones, plazo y permisos antes de arrancar.

En otra herramienta, o si el acceso no aparece, pegá esto y seguí con tu pedido.

> Para este encargo usá C:\dev\dev-harness\skills\dev-harness\SKILL.md, leído como archivo.

Ejemplo.

> Agregá la exportación CSV acordada en el plan. Comprobá al reabrir el archivo que se conservan las columnas y los textos con comas. Sin commit.

Hay notas para [Codex](adapters/codex.md), [Antigravity](adapters/antigravity.md), [Claude](adapters/claude.md) y [ChatGPT](adapters/chatgpt.md). El acceso y la ruta de arriba siguen la rama que esté abierta. Para fijar una versión, [exportala](docs/distribution.md).

## Las guías

- [Entrada](method/route.md). Qué hacer según el pedido, permisos y cuándo preguntar.
- [Diseño](method/design.md). Entender el caso, seguir el recorrido y elegir la prueba.
- [Entrega](method/delivery.md). Proteger, implementar, verificar y cerrar.
- [Continuidad](method/continuity.md). Retomar, traspasar y conservar acuerdos.

Una consulta simple lee solo la primera. Mirá un [ejemplo completo](examples/delivery.md).

## Registro de entregas

Cada implementación deja un JSON corto en `.devharness/registros` del proyecto, fuera de Git. Para reunir los de varios proyectos en `.dev-harness/registros` de tu carpeta de usuario, corré esto.

```powershell
pwsh -NoProfile -File C:\dev\dev-harness\scripts\records.ps1 C:\ruta\proyecto1 C:\ruta\proyecto2
```

Hacelo antes de borrar una copia de trabajo. Si un registro tiene un problema, el script lo nombra y no lo da por reunido.

## Mantenerlo

[Reglas del repositorio](AGENTS.md) · [Estado](docs/STATUS.md) · [Decisiones](docs/DECISIONS.md) · [Garantías](docs/guarantees.md) · [Casos](evals/cases.md) · [Diseño de la fábrica](docs/design/software-factory.md)

Leer el método solo requiere los archivos. Los scripts usan Git y PowerShell 7.
