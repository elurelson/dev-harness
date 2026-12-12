# Estado · 2026-12-12

**v0.1 experimental · etapa 6, cierre de la distribución local.** Disponible para uso directo en Git y Markdown. La validación de comportamiento con sesiones independientes sigue abierta. Sin publicación ni activación global.

## Resultado por iniciativa

- **Método y coordinación.** Entrada por intención, mapa por iniciativa, controles, ciclos de corrección, estándares y continuidad disponibles. La coordinadora y los tres fragmentos remiten al mismo método. No se requieren especialidades para el ejemplo.
- **Distribución.** Copia aislada desde revisión Git, sin sobrescribir destinos. Volver seleccionando la carpeta anterior o reexportando su SHA. Procedimiento en [distribución](distribution.md).
- **Primer traspaso.** [Selección del modelo](../examples/selection.md) contrastada por inspección con el árbol local de Prompt Studio. Las dos rutas documentales permiten llegar al mismo encargo y retorno con elección humana, asesoramiento a pedido y contrato anterior aún presente. La [procedencia](origins.md) registra el cambio concurrente de STATUS. La migración sigue en pausa.

## Evidencia reproducible

Windows, PowerShell 7.7.0 y Git 2.56.1.windows.1. Ejecutar desde la raíz de la revisión v0.1.

| Comando | Resultado |
| --- | --- |
| `pwsh -NoProfile -File ./scripts/build.ps1` | Correcto. 19 archivos requeridos, sintaxis PowerShell, cabecera de skill y enlaces relativos. Las guías del método no enlazan fuera de method |
| `pwsh -NoProfile -File ./scripts/test.ps1 -PromptStudio C:\dev\PromptStudio` | Correcto. Rutas y encargo compartido, exportación en carpeta con espacios, rechazo de revisión ausente y destino editado, integridad de dos archivos locales, detección de enlace roto y recuperación limpia. Coincidencia de base y huellas de once entradas externas |
| `git diff --check` | Sin errores de formato |

La suite autónoma omite el parámetro opcional. Las huellas fijan la serie observada, sin guardar el árbol ajeno. Si cambia, investigar la diferencia antes de comparar resultados.

## Pendiente de validación humana

Con autorización previa para el costo de modelos, probar los [cinco pedidos y el traspaso](../evals/cases.md) en sesiones limpias. Priorizar la ida y vuelta con y sin skill, observar si se repite información o se pierde una condición. Verificar descubrimiento, permisos, rutas y filtros por herramienta antes de considerar adopción global. No se ejecutaron sesiones comparativas ni pruebas de la aplicación. Sin delegación.
