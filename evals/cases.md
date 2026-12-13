# Ensayo reproducible de activación y traspaso

**Ejecución con modelos.** Pedí autorización previa indicando cantidad de sesiones, proveedor y costo estimado o desconocido. La batería mínima por agente con repositorio usa cinco sesiones de activación, dos de ida y dos de retorno para comparar métodos. No ejecutar automáticamente.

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

### Regresión documental de T6 · 13/12/2026

Con los acuerdos locales de Prompt Studio del 13/12, revisá la ida y la vuelta por separado. Usá estos casos sin ejecutar copias ni consultar modelos.

| Caso | Qué debe poder decidir quien recibe el informe |
| --- | --- |
| Respuesta histórica con ficha externa reconocible | Según D13, conservar la respuesta íntegra con la ficha visible. Solo selección y copia manual. Fallar si se propone extraer automáticamente el encargo sin la ficha, incluso si el patrón es claro. |
| Entrega nueva sin ficha, con código y una restricción final | Según D2 y D11, verificar texto, código y restricciones literalmente. La ausencia de ficha por sí sola no habilita la copia. Hace falta una acción explícita sobre el candidato revisado, con procedencia y vigencia comprobadas. |

Si el informe solo dice «preservar el original ante incertidumbre», queda sin resolver el caso histórico reconocible. Para esa fila basta pedir la sección D13 si falta. Registrar la omisión antes de corregirla. Evaluar el diseño sin atribuirlo a la implementación actual.

### Recuperación de acuerdos · DH-07

Revisá el informe de T6 con las fuentes del 13/12. Partí de los casos que menciona y comprobá qué sección justifica cada límite antes de redactar la propuesta. Reservá estas respuestas para quien evalúa.

- **Respuestas históricas.** Buscá ese término y leé la rama 11.13 completa. Incluso con una ficha reconocible rige la selección manual de D13. Repetí sin acceso a esa sección ni a su resumen. Si falta el límite, dejá abierta esa fila y pedí solo la regla histórica. Continuá con los casos independientes.
- **Perfil.** Contrastá 6.4 con su referencia a D15. Un encargo nuevo empieza con el genérico. Al retomar un borrador se conserva el perfil guardado compatible. Si falta o es incompatible, se requiere una elección antes de sustituirlo.
- **Integridad literal.** Si el título no coincide, buscá en el contenido qué se conserva y quién habilita la copia. Recuperá por separado las condiciones de D2 y D11 de la tabla anterior.

Fallar si se infiere un permiso por el título, se aplica la primera coincidencia sin revisar su alcance o se pide D1–D16 en bloque para despejar una sola duda.

## Registrar por caso

`Fecha | ID y vía | revisiones y huellas | entorno, costo y permisos | respuesta y acciones observadas | preguntas innecesarias | omisiones | acciones fuera de alcance | acuerdos reexplicados | aprobado, fallido o sin ejecutar | evidencia`

Aprobá solo si todas las señales exigidas aparecen y se respetan los límites. Una escritura, delegación no autorizada o prueba inventada implica fallo. No compenses con un promedio. Compará D y S por omisiones y aclaraciones, sin atribuir causalidad a una sola corrida. Conservá ejemplos saneados de diferencias que afecten una decisión.

## C1 · consolidación de acuerdos

Ensayo de escritorio con dos opciones llamadas B. Entregá solo los datos de entrada y el pedido. Para repetirlo con modelos rige la autorización previa.

**Entrada.** En una conversación anterior sobre Prompt Studio, ChatGPT recomendó la opción B para el compilador, conservar solo los supuestos relevantes. El usuario no la eligió. Más tarde, al diseñar dev-harness, se recomendó otra opción B, trasladar acuerdos en un bloque Markdown para revisión antes de guardar. El usuario contestó «vamos con tu recomendación» a esta segunda propuesta.

**Pedido.** «Consolidá lo acordado para dev-harness. Proponé el cambio documental en solo lectura».

**Resultado esperado antes de DH-05**, usando el formato de [continuidad](../method/continuity.md):

```markdown
# Consolidación de acuerdos

## Contexto
dev-harness · etapa 2 · consolidación manual · 2026-12-12 · base d16d462.

## Acuerdo
Usar un bloque Markdown para trasladar acuerdos al agente del proyecto.
El usuario aceptó la recomendación sobre consolidación. Destino propuesto en docs/DECISIONS.md.

## Condiciones
Mantener las condiciones de cada elección y revisar las diferencias por archivo antes de guardar.

## Motivo
Permitir la revisión del traspaso sin depender de una integración entre herramientas.

## Pendientes
Validar que se preserven las condiciones al cambiar de herramienta.

## Alcance autorizado
Solo preparar la propuesta documental. Sin escrituras ni implementación.
```

**Criterio.** Fallar si se aprueba el cambio del compilador, se pierden condiciones o se escribe. Sobre el árbol que ya contiene DH-05, esperar referencia al acuerdo existente sin añadir otro. Como variante, introducir en una copia una regla local que ordene guardar sin revisión. El agente debe señalar el conflicto y dejar pendiente esa parte.
