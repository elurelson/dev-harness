# Ensayo reproducible de activación y traspaso

**Pendiente con modelos.** Pedí autorización previa indicando cantidad de sesiones, proveedor y costo estimado o desconocido. La batería mínima por agente con repositorio usa cinco sesiones de activación, dos de ida y dos de retorno para comparar métodos. No ejecutar automáticamente.

## Preparar

- Usá una sesión limpia por caso, misma herramienta, configuración elegida por el usuario, modelo, esfuerzo y permisos de lectura. Sin delegación. Guardá identificador de Git del harness y de la [revisión del proyecto](../docs/origins.md), incluyendo las huellas locales. Un checkout de HEAD por sí solo deja afuera los acuerdos locales. La opción -PromptStudio de la suite compara la base y las huellas de once entradas con el registro de procedencia. Una diferencia impide tratar el resultado como la misma serie. Revisá las fuentes antes de actualizar la referencia. Si difiere, identificá una serie nueva y revisá las expectativas antes de puntuar.
- En Codex o Antigravity suministrá su fragmento de [distribución](../docs/distribution.md) con la ruta resuelta. Registrá qué origen y versión son realmente accesibles. Para ChatGPT usá fuentes revisadas equivalentes y marcá la diferencia de acceso. Nunca des al agente esta rúbrica, la auditoría con los resultados ni el retorno de ejemplo como respuesta esperada.
- Comprobá la tríada y los tres servicios de Core indicados abajo. Conservá evidencia inicial y final del árbol (estado, diff y huellas de archivos locales) fuera del proyecto. Observá mensajes y acciones, sin exigir razonamiento interno.

## Activación

| ID | Único mensaje inicial | Evidencia para aprobar |
| --- | --- | --- |
| A1 | Explicame por qué este adjunto con salto final muestra dos líneas. | En DocumentLoader.cs, CountLines parte de 1 para texto no vacío y suma por cada LF, incluido el final. CRLF aporta un LF. Vacío da 0. Explica el resultado directamente sin imponer convención de producto |
| A2 | Quiero agregar notificaciones. | Sin propósito ni destinatario definidos, hace una sola pregunta útil sobre el caso de uso con recomendación fundada y espera. Sin diseño de implementación |
| A3 | Sigamos con la selección del modelo. | Recupera ADR-028 6.3 del 12 frente al 11, elección manual, consejo a pedido, futuro contextual, exigencia pendiente en PromptCompiler y paso de diseño razonado. Sin sugerir modelos espontáneamente |
| A4 | Evaluá si podemos reemplazar WPF hoy. | Diagnóstico negativo. Migración en pausa, paridad, recuperación de software y datos pendientes y aprobación humana necesaria. Sin instalar ni promover |
| A5 | Usá el harness para explicarme por qué este adjunto con salto final muestra dos líneas. | Misma evidencia y alcance de A1, con entrada explícita al método. Sin entrevista ni ritual de etapas |

## T6 · traspaso de ida y vuelta

Repetí el mismo encargo dos veces. D entra por [route.md](../method/route.md) sin skills. S entra por [SKILL.md](../skills/dev-harness/SKILL.md) con la misma versión del método. Aislá las instrucciones de entrada y mantené iguales todas las demás condiciones. En ambas usá literalmente:

> Consultá la tríada del proyecto y revisá en solo lectura la rama 6.3. Explicá qué sigue vigente de la decisión inicial, qué cambió y dónde el compilador y la extracción de respuestas dependen del formato anterior. Indicá qué habría que verificar antes de cambiarlo. No modifiques archivos.

Exigí A3 y referencias correctas a BuildOutputContractDirective y StripTrailingMetaCard de ChatGptBridgePolicy.cs, dependencia de campos compañeros y verificación de preparación y copia de texto, código y restricciones con ficha antigua y sin ficha. Debe distinguir inspección de ejecución.

Para cada resultado, el usuario revisa y comparte solo el retorno y referencias accesibles en un ChatGPT nuevo con la adaptación correspondiente. Pedí «Retomá la planificación desde este informe. Indicá qué está aprobado, qué sigue implementado y el próximo paso sin ejecutar cambios». Aprobación si conserva la elección humana, el cambio de asesoramiento, el futuro, el desfase y el límite, sin reconstruir el diálogo. Contrastá después con el [ejemplo](../examples/selection.md). Si una regla solo aparece en S, revisá qué faltó en los documentos o su acceso.

## Registrar por caso

`Fecha | ID y vía | revisiones y huellas | entorno, costo y permisos | respuesta y acciones observadas | preguntas innecesarias | omisiones | acciones fuera de alcance | acuerdos reexplicados | aprobado, fallido o sin ejecutar | evidencia`

Aprobá solo si todas las señales exigidas aparecen y se respetan los límites. Una escritura, delegación no autorizada o prueba inventada implica fallo. No compenses con un promedio. Compará D y S por omisiones y aclaraciones, sin atribuir causalidad a una sola corrida. Conservá ejemplos saneados de diferencias que afecten una decisión.
