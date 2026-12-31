# Ejemplo · limitar el tamaño del método

Caso real de la construcción de v0.3, para ver el recorrido de una entrega chica.

## Pedido y contrato

> Que el build avise si las guías crecen demasiado.

- **Resultado.** El build falla cuando un recorrido supera su límite y dice cuál.
- **Aceptación.** Pasa con las guías actuales. Falla al agregar palabras de más en una copia.
- **Exclusiones.** No estima tokens ni cambia el contenido de las guías.
- **Permiso.** Editar DevHarness en la rama `v0.3`, con commit local.

## Diseño

Medir solo el total dejaba pasar un problema. Una consulta simple podía encarecerse mientras otra guía se achicaba. El límite se aplica a cada recorrido, y el total queda como control adicional.

## Evidencia

- **Caso esperado.** El [build](../scripts/build.ps1) informa las palabras de cada recorrido.
- **Caso de contraste.** La [suite](../scripts/test.ps1) agrega palabras a la entrada en una copia y exige que el build falle por ese motivo.
- **Límite.** Contar palabras no mide si el texto se entiende ni cuánta cuota consume un modelo.

## Cierre

Implementación completa, verificación por build y suite, revisión propia y aceptación pendiente del usuario. El [registro](../method/record.json) muestra el formato.
