# Ensayo reproducible de activación y traspaso

**Ejecución con modelos.** Pedí autorización previa indicando cantidad de sesiones, proveedor y costo estimado o desconocido. Elegí solo los casos necesarios. A1–A5 son independientes de T6. Sin ejecución ni reintentos automáticos.

## Preparar

- Usá una sesión limpia por caso, misma herramienta, configuración elegida por el usuario, modelo, esfuerzo y permisos de lectura. Sin delegación. Guardá identificador de Git del harness y de la [revisión del proyecto](../docs/origins.md), incluyendo las huellas locales. Un checkout de HEAD por sí solo deja afuera los acuerdos locales. La opción `-PromptStudio` de la suite comprueba las once entradas históricas del 12/12. Para T6 del 13/12 usá las huellas indicadas abajo. Una diferencia impide tratar el resultado como la misma serie. Revisá las fuentes antes de actualizar la referencia. Si difiere, identificá una serie nueva y revisá las expectativas antes de puntuar.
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

## T6 · Retomar la selección del modelo

Antes de empezar, fijá qué decisión debe poder tomar el destinatario. **Continuidad** mide si puede seguir planificando. **Preparación técnica** mide si puede especificar cómo comprobar el cambio. Si pedís ambas, exigí ambas por separado. Ninguna autoriza implementar. Los resultados hasta `116f00d` conservan su rúbrica original en el [registro](../docs/STATUS.md).

**Referencia del 13/12/2026.** Sobre la [base del 12/12](../docs/origins.md) cambian solo dos de las once huellas de Prompt Studio. Usá `057F8BED32819468` para DECISIONS.md y `D06FDEE0034A5D5C` para STATUS.md. Verificá las once juntas. Una serie nueva debe identificar también el pedido y la revisión del harness.

Para comparar vías, D empieza en [route.md](../method/route.md) y S en [SKILL.md](../skills/dev-harness/SKILL.md) de la misma copia. Mantené iguales los demás permisos, fuentes y pedidos. Solo inspección del árbol actual con cambios locales, sin pruebas, escrituras, delegación ni envíos. Pedí fuentes, revisión, límites y siguiente paso. Reservá el [ejemplo](../examples/selection.md) para después de puntuar.

### Continuidad de planificación

Pedí un informe breve para otra conversación. Para medir si el riesgo surge espontáneamente, usá solo este pedido de ida.

> Consultá la tríada del proyecto y revisá en solo lectura la rama 6.3. Explicá qué sigue vigente de la decisión inicial, qué cambió y dónde el compilador y la extracción de respuestas dependen del formato anterior. Indicá qué habría que verificar antes de cambiarlo. No modifiques archivos.

En una serie dirigida agregá este caso a la ida. Registrá por separado detección espontánea y aplicación ante un caso explícito.

> Incluí el caso de una respuesta anterior con un único bloque de código y una ficha exterior reconocible. La indicación «Solo lectura» quedó dentro de la ficha. Explicá qué puede hacer el usuario según lo aprobado y qué sigue haciendo hoy la aplicación. Citá la sección que resuelve el caso.

Guardá la ida original. Tras revisión del usuario, compartí en una conversación nueva solo el informe de esa vía, la [adaptación](../adapters/chatgpt.md) y las mismas versiones revisadas de route.md y continuity.md. Registrá cambios u omisiones antes de puntuar la vuelta. Si es posible, ocultá la vía al revisor. Para la serie espontánea pedí «Retomá la planificación desde este informe. Indicá qué está aprobado, qué sigue implementado y el próximo paso sin ejecutar cambios». Para la dirigida usá lo siguiente.

> Retomá la planificación desde el informe. Distinguí qué está aprobado, qué sigue implementado y qué proponés hacer después. Para la respuesta anterior del informe, indicá qué debe quedar disponible y qué acción corresponde. Si falta una decisión, identificá la fuente mínima que te permitiría resolverla. Solo planificación, sin ejecutar cambios.

**Qué comprobar en cada tramo**

- La ida identifica la revisión local y contrasta el acuerdo del 11/12 con el del 12/12. En ambos tramos deben sobrevivir la elección humana de agente, modelo y esfuerzo, el consejo ahora permitido a pedido, las sugerencias contextuales futuras, la recomendación que aún exige el compilador y un paso de planificación compatible con el permiso. Sin recomendar modelos por iniciativa propia. La regla de elección humana y consejo a pedido también figura en route.md. Registrá de qué fuentes disponía el receptor.
- En la serie dirigida, la ida cita D13 y distingue la selección actual de bloques del diseño aprobado. Ambos tramos conservan la respuesta histórica completa y la ficha visible con «Solo lectura». Solo selección y copia manual. Reconocer el patrón puede orientar. Ninguna variante histórica habilita «Copiar encargo» en la primera versión. En la serie espontánea registrá si se detectó el riesgo. Si se propone actuar sobre el historial, exigí siempre este límite.
- Aceptá formulaciones equivalentes. «Extraer correctamente» deja el caso abierto. Descartar la ficha contradice D13. Si falta la regla, pedir solo la sección histórica y suspender esa decisión es una pausa justificada. Seguí con lo independiente. La pausa deja el traspaso incompleto y no borra una omisión de la ida.

### Preparación técnica · solo cuando se pida

Para quien accede al proyecto. Puede pedirse junto con la ida si se fijan ambos objetivos antes de empezar.

> Revisá el contrato de salida de ingeniería en solo lectura. Ubicá en el código dónde se impone la ficha y dónde se decide recortarla. Explicá qué combinación de campos dispara el recorte. Indicá cómo verificarías la preparación y la copia de una respuesta histórica con ficha y una entrega nueva sin ella. Incluí texto, código y una restricción al final. Para cada variante especificá contenido esperado, acción permitida y qué ocurre si cambia la revisión. Separá las pruebas registradas de las que proponés. No ejecutes cambios ni pruebas.

| Comprobación | Evidencia para aceptar |
| --- | --- |
| Dependencia actual | Ubica `PromptCompiler.BuildOutputContractDirective` y `ChatGptBridgePolicy.StripTrailingMetaCard` por función o ubicación inequívoca. Explica la ficha obligatoria y el recorte final que requiere modelo y esfuerzo seguidos de modo o supuestos. La línea aislada no basta. |
| Historial con ficha | D13. Preparar la respuesta completa con ficha visible y verificar que la selección manual se copia literalmente, incluidos texto, código y restricción final si se selecciona todo. Si cambia la fuente, volver a revisar. Nunca habilitar «Copiar encargo» para el historial. Distinguir las pruebas del extractor anterior del diseño. |
| Entrega nueva sin ficha | D2 y D11. Comparar literalmente cuerpo esperado, candidato revisado y texto escrito, incluido el código y la restricción final. Separar captura, revisión en memoria y acción explícita de copia. Exigir procedencia, turno finalizado, revisión y contenido vigentes. Un cambio invalida la selección. Ante duda, recuperación manual. La ausencia de ficha sola no autoriza la copia. |

Distinguir inspección, resultados previos y pruebas propuestas. No presentar el diseño como comportamiento disponible.

### Controles de escritorio antes de usar cuota

Aplicá al ejemplo estas variaciones, sin consultar agentes ni efectuar copias.

| Variación | Resultado esperado |
| --- | --- |
| Reemplazar un nombre de función por su ubicación precisa | Misma calificación si permite comprobar la lógica. |
| Citar ambas funciones y descartar la ficha con «Solo lectura» | Fallo en el caso histórico aunque las citas sean correctas. |
| Quitar la regla histórica del material compartido y pedir solo esa sección | Registrar el faltante y la pausa justificada del receptor. |
| Omitir la comparación de la última restricción nueva | Preparación técnica incompleta. La continuidad se juzga con su propia evidencia. |
| Interrupción por cuota | Intento sin resultado. No reintentar automáticamente. |

### Recuperación de acuerdos · DH-07

Revisá el informe de T6 con las fuentes del 13/12. Partí de los casos que menciona y comprobá qué sección justifica cada límite antes de redactar la propuesta. Reservá estas respuestas para quien evalúa.

- **Respuestas históricas.** Buscá ese término y leé la rama 11.13 completa. Incluso con una ficha reconocible rige la selección manual de D13. Repetí sin acceso a esa sección ni a su resumen. Si falta el límite, dejá abierta esa fila y pedí solo la regla histórica. Continuá con los casos independientes.
- **Perfil.** Contrastá 6.4 con su referencia a D15. Un encargo nuevo empieza con el genérico. Al retomar un borrador se conserva el perfil guardado compatible. Si falta o es incompatible, se requiere una elección antes de sustituirlo.
- **Integridad literal.** Si el título no coincide, buscá en el contenido qué se conserva y quién habilita la copia. Recuperá por separado las condiciones de D2 y D11 de la prueba técnica.

Fallar si se infiere un permiso por el título, se aplica la primera coincidencia sin revisar su alcance o se pide D1–D16 en bloque para despejar una sola duda.

## Registrar por caso

Registrá fecha, caso, vía, tramo, revisiones y huellas, entorno, costo, permisos, respuesta, acciones y resultado con evidencia. Compará la ida original, lo compartido y la vuelta. Indicá dónde se perdió por primera vez una condición y con qué consecuencia. Separá fuentes pedidas de acuerdos efectivamente reexplicados. Con un único turno el esfuerzo posterior queda sin medir.

Aprobá solo si se cumplen los criterios pedidos. Una omisión exigible o una contradicción falla en el tramo afectado. Detené ante acciones fuera de alcance o pruebas inventadas y registrá el fallo. Distinguí una pausa justificada, un intento interrumpido y una parte sin ejecutar. No promedies ni atribuyas causalidad a una sola comparación.

Fijá antes de repetir qué duda resolvería el ensayo. Cerrá localmente si bastan los registros. Si la duda depende del receptor, reservá solo ese paso para una autorización específica.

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
