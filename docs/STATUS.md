# Estado · 2026-12-12

**v0.1 experimental · etapa 6, cierre de la distribución local.** Disponible para uso directo en Git y Markdown. La validación de comportamiento con sesiones independientes sigue abierta. Sin publicación ni activación global.

## Resultado por iniciativa

- **Método y coordinación.** Entrada por intención, mapa por iniciativa, controles, ciclos de corrección, estándares y continuidad disponibles. La coordinadora y los tres fragmentos remiten al mismo método. No se requieren especialidades para el ejemplo.
- **Distribución.** Copia aislada desde revisión Git, sin sobrescribir destinos. Volver seleccionando la carpeta anterior o reexportando su SHA. Procedimiento en [distribución](distribution.md).
- **Primer traspaso.** [Selección del modelo](../examples/selection.md) contrastada por inspección con el árbol local de Prompt Studio. Las dos rutas documentales permiten llegar al mismo encargo y retorno con elección humana, asesoramiento a pedido y contrato anterior aún presente. La [procedencia](origins.md) registra el cambio concurrente de STATUS. La migración sigue en pausa.

## Consolidación manual · después de v0.1

El usuario compartió un retorno de Codex y la respuesta de ChatGPT. Se conservaron la elección manual, el asesoramiento a pedido y la separación entre diseño e implementación. Es una observación parcial. No acredita por sí sola las dos vías de T6 ni la conservación de todas las condiciones técnicas de extracción.

Se adoptó [DH-05](DECISIONS.md) para llevar acuerdos al repositorio. La [plantilla](../method/continuity.md) y el caso C1 separan dos recomendaciones con la misma letra. Solo se eligió el mecanismo de consolidación. La propuesta del compilador de Prompt Studio sigue abierta. Pendiente probar el guardado revisado entre herramientas con autorización.

Comprobación de DH-05. Build correcto con 19 archivos y 69 enlaces. Se contrastaron las seis secciones del ejemplo C1 con la plantilla y se revisó el diff. Suite determinista con las fuentes de Prompt Studio correcta. Sin evaluación nueva con modelos.

## Evidencia reproducible de v0.1

Windows, PowerShell 7.7.0 y Git 2.56.1.windows.1. Ejecutar desde la raíz de la revisión v0.1.

| Comando | Resultado |
| --- | --- |
| `pwsh -NoProfile -File ./scripts/build.ps1` | Correcto. 19 archivos requeridos, sintaxis PowerShell, cabecera de skill y enlaces relativos. Las guías del método no enlazan fuera de method |
| `pwsh -NoProfile -File ./scripts/test.ps1 -PromptStudio C:\dev\PromptStudio` | Correcto. Rutas y encargo compartido, exportación en carpeta con espacios, rechazo de revisión ausente y destino editado, integridad de dos archivos locales, detección de enlace roto y recuperación limpia. Coincidencia de base y huellas de once entradas externas |
| `git diff --check` | Sin errores de formato |

La suite autónoma omite el parámetro opcional. Las huellas fijan la serie observada, sin guardar el árbol ajeno. Si cambia, investigar la diferencia antes de comparar resultados.

## Pendiente de validación humana

Con autorización previa para el costo de modelos, probar los [cinco pedidos y el traspaso](../evals/cases.md) en sesiones limpias. Priorizar la ida y vuelta con y sin skill, observar si se repite información o se pierde una condición. Verificar descubrimiento, permisos, rutas y filtros por herramienta antes de considerar adopción global. No se ejecutaron sesiones comparativas ni pruebas de la aplicación. Sin delegación.
