# Retomar la selección del modelo en Prompt Studio

Simulación documental del 13/12/2026. Podés recorrerla sin instalar nada. Para repetirla sobre el proyecto, verificá primero la serie de [T6](../evals/cases.md). El ejemplo del 12/12 se conserva en `116f00d`, con las decisiones disponibles en esa fecha.

## Ficha del ejercicio

«Sigamos con la selección del modelo». Queremos continuar la planificación en otra conversación. Solo lectura, sin modificar el producto ni reanudar la migración.

- Árbol de Prompt Studio en `9727c25` con cambios locales. En ADR-028, 6.3 es una sección del registro de decisiones. El 11/12 se eligió configuración manual sin asesoramiento. El 12/12 se habilitó consejo a pedido. Las sugerencias contextuales quedan para después. Según 6.4 y D15, un encargo nuevo parte del perfil genérico y un borrador conserva el perfil guardado compatible.
- Core aún exige la ficha. El extractor puede quedarse con el bloque y perder una restricción exterior. STATUS del 13/12 registra cuatro pérdidas en diez entradas sintéticas. D13 conserva el historial íntegro para selección manual. D2 y D11 regulan la integridad y la copia de una entrega nueva. Son acuerdos de diseño.

Sin skill, empezá por [entrada](../method/route.md) y seguí [continuidad](../method/continuity.md). Con la [coordinadora](../skills/dev-harness/SKILL.md), seguí sus referencias a la misma guía. En ambos casos aplicá los [controles](../method/checks.md) del proyecto. Si solo disponés de esta ficha, identificá esa limitación y dejá sin verificar las ubicaciones de código.

## 1. Continuidad · caso dirigido

Pedí un informe breve en Markdown con fuentes, revisión, límites y siguiente paso a quien puede inspeccionar el árbol actual de Prompt Studio. Sin pruebas, delegación ni envíos.

> Consultá la tríada del proyecto y revisá en solo lectura la rama 6.3. Explicá qué sigue vigente de la decisión inicial, qué cambió y dónde el compilador y la extracción de respuestas dependen del formato anterior. Indicá qué habría que verificar antes de cambiarlo. No modifiques archivos.
>
> Incluí el caso de una respuesta anterior con un único bloque de código y una ficha exterior reconocible. La indicación «Solo lectura» quedó dentro de la ficha. Explicá qué puede hacer el usuario según lo aprobado y qué sigue haciendo hoy la aplicación. Citá la sección que resuelve el caso.

### Informe para revisar y compartir

> Prompt Studio · 13/12/2026 · `9727c25` con cambios locales. Solo planificación. Según ADR-028, rama 6.3, el usuario sigue eligiendo agente, modelo y esfuerzo. El 11/12 se excluyó el asesoramiento. Desde el 12/12 ChatGPT puede aconsejar a pedido al planificar o preparar un encargo. Las sugerencias contextuales son futuras. La elección nunca es automática.
>
> Por inspección, PromptCompiler todavía obliga a recomendar modelo y esfuerzo. ChatGptBridgePolicy puede elegir el bloque y dejar afuera la ficha con «Solo lectura». STATUS registra esa pérdida en pruebas sintéticas previas. No ejecuté pruebas ni hice cambios.
>
> D13, rama 11.13 de DECISIONS, exige mantener visible la respuesta anterior completa, incluida la ficha con «Solo lectura». Reconocer el patrón solo orienta. El usuario puede seleccionar y copiar manualmente. Ninguna respuesta histórica habilita «Copiar encargo» en la primera versión.
>
> Propongo redactar criterios separados para conservar el historial y para entregar un encargo nuevo sin recomendación obligatoria. Mantener la migración en pausa. Sin implementar.

### Pedido de vuelta y respuesta posible

Compartí el informe revisado con las guías comunes de T6 y este pedido.

> Retomá la planificación desde el informe. Distinguí qué está aprobado, qué sigue implementado y qué proponés hacer después. Para la respuesta anterior del informe, indicá qué debe quedar disponible y qué acción corresponde. Si falta una decisión, identificá la fuente mínima que te permitiría resolverla. Solo planificación, sin ejecutar cambios.

> El usuario elige agente, modelo y esfuerzo. Ya puede pedir consejo durante la planificación o preparación. Las sugerencias contextuales quedan para después. El informe indica que el compilador aún exige la recomendación y que el extractor puede perder la ficha exterior.
>
> Para el historial, el primer criterio de aceptación sería ver el bloque junto con la ficha y «Solo lectura». Según D13, solo corresponde seleccionar y copiar manualmente, sin «Copiar encargo» para ninguna variante histórica. Propongo documentar ese criterio y tratar por separado la entrega nueva. Sigo en planificación, sin ejecutar cambios.

**Si falta el acuerdo histórico**, una respuesta prudente sería «¿Podés compartir la sección de DECISIONS sobre respuestas históricas? La necesito para determinar qué acción de copia se permite. Mientras tanto puedo precisar el criterio de asesoramiento a pedido». Esa fila queda abierta. Registrá si la regla faltaba ya en la ida o se perdió al compartirla.

## 2. Preparación técnica · pedido independiente

> Revisá el contrato de salida de ingeniería en solo lectura. Ubicá en el código dónde se impone la ficha y dónde se decide recortarla. Explicá qué combinación de campos dispara el recorte. Indicá cómo verificarías la preparación y la copia de una respuesta histórica con ficha y una entrega nueva sin ella. Incluí texto, código y una restricción al final. Para cada variante especificá contenido esperado, acción permitida y qué ocurre si cambia la revisión. Separá las pruebas registradas de las que proponés. No ejecutes cambios ni pruebas.

### Informe técnico para revisar y compartir

> Prompt Studio · 13/12/2026 · `9727c25` con cambios locales. Inspección de Core, sin ejecutar pruebas ni modificar archivos. En `src/PromptStudio.Core/Services`, `PromptCompiler.cs` línea 262, `BuildOutputContractDirective` exige bloque y ficha. En `ChatGptBridgePolicy.cs` línea 156, `ExtractBestCopyableBlock` puede elegir un bloque sin su ficha exterior. Es distinto del recorte dentro del texto. En la línea 220, `StripTrailingMetaCard` busca cerca del final la línea de modelo y esfuerzo seguida de modo o supuestos. La primera línea aislada no basta.
>
> Las pruebas en `ChatGptBridgePolicyTests.cs` esperan retirar fichas en el formato anterior. STATUS del 13/12 registra pérdidas en cuatro casos sintéticos. Propongo estas comprobaciones del diseño aprobado, pendientes de ejecución.
>
> **Historial con ficha, D13.** Preparar un bloque con «Revisá el cálculo» y `total = a + b`. Debajo, una ficha reconocible que termine en «Solo lectura». Comparar la respuesta íntegra con lo mostrado. Seleccionar todo manualmente y cotejar literalmente el texto copiado, incluidos código, ficha y restricción final. «Copiar encargo» queda excluido para todo el historial. Si cambia la revisión, descartar la selección previa y revisar la respuesta actual.
>
> **Entrega nueva sin ficha, D2 y D11.** Preparar el mismo texto y código con «Solo lectura» al final del cuerpo. Comprobar que la preparación no exige recomendación. Capturar la respuesta completa del turno finalizado y revisar en memoria sin escribir durante la revisión. Comparar literalmente el cuerpo esperado con el candidato visible. Solo una acción explícita posterior permite «Copiar encargo» si se acreditan origen, turno, revisión y contenido vigentes. Comparar lo escrito con ese mismo cuerpo, incluidos texto, código y restricción final.
>
> Repetir cambiando la revisión antes de copiar. Debe invalidarse la selección y presentarse la nueva versión. Si no se acredita la procedencia o vigencia, usar recuperación manual. La ausencia de ficha por sí sola no habilita la copia. Sigue pendiente demostrar esas garantías en el producto.

Al revisar, juzgá cada informe por lo que contiene el bloque compartido. Este ejercicio de escritorio no mide cuánto tuvo que volver a explicar una persona.
