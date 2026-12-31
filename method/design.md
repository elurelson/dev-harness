# Diseñar antes de cambiar

Ajustá la profundidad al riesgo. Una errata no necesita diseño. En una iniciativa grande avanzá por encuadre, descubrimiento, diseño, entregas verticales, ejecución, revisión y cierre. Volvé atrás cuando la evidencia contradiga un supuesto.

## Entender el pedido

Partí de una acción concreta del usuario y su consecuencia observable. Buscá un caso casi idéntico que deba dar otro resultado y la regla que los distingue.

Separá regla general, requisito literal, ejemplo ilustrativo, caso de aceptación y caso límite. Respetá lo literal. No conviertas detalles accidentales del ejemplo en producto ni anticipes necesidades hipotéticas.

Acordá en pocas líneas el **contrato del encargo** antes de implementar. Objetivo, aceptación observable, exclusiones, permisos y límite. Si el pedido ya lo define, no lo repreguntes. Ante ambigüedad de permisos, rige lo más restrictivo.

## Seguir el recorrido

Recorré desde la entrada hasta el último consumidor. Identificá quién posee cada estado, qué cruza cada frontera y cómo se recupera un fallo. Extraé invariantes, vocabulario y comandos del proyecto. Consultá las versiones reales del stack.

Si hay una decisión de diseño real, compará dos opciones por las mismas consecuencias. Elegí la más pequeña que cumpla el caso y las restricciones. Si dudás de la viabilidad, proponé una prueba aislada con un umbral.

## Criterios

- **Obligatorio.** Alcance mínimo, evidencia honesta, trabajo ajeno intacto, secretos afuera, consultas y comandos parametrizados, errores visibles con contexto seguro.
- **Preferible.** Reglas puras separadas de interfaz y E/S, módulos cohesivos con interfaces chicas, datos validados en la frontera y estados inválidos imposibles de representar.
- **Para investigar.** Antes de unificar código parecido, comprobá si cambia por la misma regla.

Si dos obligaciones chocan, mostrá el conflicto y frená solo esa parte.

## Elegir la prueba

Elegí una comprobación que detecte una solución equivocada aunque compile. Probá en la frontera pública.

- **Variá** un detalle irrelevante y comprobá que la conducta se conserva. Quitá la condición decisiva y comprobá que la regla deja de aplicarse. No hay cantidad mínima.
- **Usá una referencia independiente** del mecanismo probado, como el contrato, los datos originales o un resultado conocido. Que dos componentes coincidan demuestra fidelidad, no corrección.
- **Evitá** aserciones tautológicas, esperas arbitrarias y dobles que repiten la implementación.
