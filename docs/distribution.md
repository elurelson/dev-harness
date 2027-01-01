# Distribuir y volver a una revisión

La unidad es el árbol completo. Para uso directo abrí [entrada](../method/route.md) en una copia de la revisión elegida. En un checkout comprobá `git rev-parse HEAD` y `git status --short`. Si tiene cambios, identificá la diferencia o usá la exportación limpia. Para compartir preferí una revisión estable. Evitá exponer globalmente una rama de desarrollo.

## Exportación de respaldo

Desde la raíz Git de dev-harness, en Windows con PowerShell 7 y Git, elegí un directorio padre existente y un nombre nuevo. Ejemplo local sin activar ninguna herramienta:

```powershell
git rev-parse 'v0.1^{commit}'
pwsh -NoProfile -File ./scripts/install.ps1 -Revision v0.1 -Destination ./piloto-01
Get-Content ./piloto-01/REVISION
pwsh -NoProfile -File ./piloto-01/scripts/build.ps1
```

Compará el identificador completo con REVISION. La copia lleva documentos, adaptaciones y scripts, sin historial. Ejecutá instalación y suite siempre desde el repositorio Git original. El instalador admite una etiqueta de versión o SHA completo de confianza. Solo exporta contenido confirmado. Si el destino existe, falla sin escribir. Para repetir usá otra carpeta. Conservá las ediciones y compará con `git diff --no-index -- anterior/method nueva/method` (código 1 indica diferencias). Mantené las copias permanentes fuera del árbol de desarrollo.

Desde v0.3 la copia lleva `HASHES.json` y su build avisa qué archivos se editaron o faltan, sin cambiarlos. Acepta archivos agregados. Detecta cambios accidentales, no una alteración deliberada de la propia lista.

## Activar de forma explícita

Definí H como la raíz de la copia seleccionada. Registrá su revisión en las instrucciones de sesión o, si el proyecto necesita fijarla, en sus reglas con aprobación. Probá primero en sesión aislada.

- [Codex](../adapters/codex.md) y [Antigravity](../adapters/antigravity.md) pueden empezar por una referencia manual. Para adopción persistente revisá antes instrucciones, rutas, filtros, permisos y duplicados. Conservá el origen completo de la skill para resolver sus referencias. Si falla el descubrimiento, apuntá al Markdown.
- [Claude](../adapters/claude.md) usa la misma referencia manual.
- [ChatGPT](../adapters/chatgpt.md) recibe instrucciones y archivos seleccionados por el usuario. Revisá qué versión se compartió al cambiar de conversación.

En sesión nueva comprobá revisión, ubicación y acceso a un archivo del método. Si aparecen dos coordinadoras homónimas, usá solo la ruta explícita. Una copia en disco no acredita activación. No se escriben reglas globales automáticamente.

## Actualizar o retroceder

1. Registrá la referencia activa, copia anterior y ediciones. Compará commits con `git diff v0.1 HEAD -- method skills adapters` y revisá los [casos afectados](../evals/cases.md).
2. Un ejemplo opcional compatible puede compartirse cambiando la referencia estable tras verificarlo. Las copias exportadas y los adjuntos de ChatGPT requieren actualización manual. Un proyecto fijado conserva su propia ruta.
3. Si cambia un campo obligatorio, la estructura o el comportamiento, conservá la versión anterior hasta revisar impacto y adopción por proyecto. Exportá la nueva al lado, revisá diferencias e incorporá solo ediciones aprobadas.
4. Para volver, apuntá H a la copia previa o exportá su SHA en otra carpeta. En ChatGPT restablecé instrucciones y adjuntos previos. Comprobá la revisión y repetí el caso afectado. Para abandonar el primer piloto, dejá de usar el fragmento en la sesión siguiente. No hace falta borrar archivos ni revertir cambios del proyecto.
