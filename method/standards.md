# Estándares para diseñar y revisar

Consultá las capas pertinentes además de las obligaciones locales. La capa indica el ámbito. Una **invariante** se cumple, una **heurística** orienta según evidencia y un **antipatrón** pide investigar. Si dos obligaciones chocan, exponé el conflicto y frená el paso afectado.

| Capa | Criterio de revisión | Señal para investigar |
| --- | --- | --- |
| Universal | Invariantes de alcance mínimo, seguridad y evidencia honesta. Protegé trabajo ajeno, excluí secretos, parametrizá consultas y comandos, informá errores con contexto seguro | excepciones silenciadas o éxito sin verificar |
| Diseño | Heurísticas de cohesión, DRY y YAGNI. Aislá reglas puras de UI e I/O, exponé interfaces chicas, parseá en la frontera y representá estados válidos con tipos cerrados | dos fragmentos similares. Comprobá si cambian por la misma regla antes de unificarlos |
| Tecnología | Consultá versiones fijadas, convenciones y herramientas del stack. Aplicá restricciones reales del runtime | depender del directorio de ejecución o asumir que dos sistemas tratan igual las rutas |
| Proyecto | Extraé invariantes, vocabulario y comandos de las instrucciones, decisiones y contratos locales | una dependencia atraviesa una frontera prohibida |
| Entrega | Contrastá cada cambio con el permiso, las exclusiones y la aceptación concreta | un diagnóstico que termina editando archivos |

Separá regla general, requisito literal, ilustración, caso de aceptación y caso límite. Respetá lo literal sin incorporar detalles accidentales ni necesidades hipotéticas. Cuando permita distinguir errores, variá un detalle irrelevante y comprobá que la conducta se conserva. Retirá la condición decisiva y comprobá que la regla deja de aplicarse.

Para una regla ambigua, buscá dos casos casi idénticos que deban dar resultados distintos. Acordá su significado antes de cambiar el dominio. Para una interfaz, identificá qué decisión puede ocultar el módulo y probá un consumidor real.

Probá comportamiento en la frontera pública. Observá un fallo atribuible a la conducta faltante, aplicá la corrección mínima y verificá el resultado y sus bordes. Comparar salidas mide fidelidad entre componentes. Para detectar un error compartido, derivá la expectativa funcional de una fuente independiente del mecanismo probado, como el contrato, los datos originales o un resultado conocido. Evitá aserciones tautológicas, esperas arbitrarias y dobles que solo repiten la implementación.

En la revisión propia, contrastá primero comportamiento, seguridad y alcance con la especificación. Después revisá mantenibilidad y capacidad real de las pruebas para detectar regresiones. Explicá en una o dos líneas el porqué de cada decisión importante. Aplicá los [controles de cierre](checks.md).
