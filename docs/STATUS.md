# Estado · 2026-12-30

**v0.3 en construcción, rama `v0.3`.** Autorizadas las entregas 1 a 3 del [plan](design/plan-v0.3.md). La versión de referencia sigue siendo v0.2 en `main` (`f70b290`).

- **Entrega 1.** Acuerdos en [decisiones](DECISIONS.md), DH-14 a DH-19. Copia de la skill antigua y las reglas globales en `C:/Users/kizek/.dev-harness/resguardo-2026-12-30`, con huellas iguales a los originales.

## Registro de v0.2 · 2026-12-13

**v0.2 experimental · etapa 6.** Implementación local de [DH-09 a DH-13](DECISIONS.md) sobre `63c0a18`, con ejemplo de ejecución en README. Revisión propia terminada sin bloqueos documentales. Sin publicación, etiqueta nueva ni activación global. La adopción queda pendiente de evidencia real.

## V0.2 · Evidencia de D14 y entrega · 2026-12-13

**Procedencia.** Revisión de la entrega «Directo» en Prompt Studio, rama `codex/v2-e7`, base `9727c25` con cambios locales. Fuentes del proyecto en docs/PLAN-D14.md, docs/STATUS.md (D14 implementada en el árbol local), ADR-029 y el registro de ejecución. El caso queda resumido aquí para trabajar sin abrir el proyecto de referencia.

- **Protección.** La verificación de tipos cambió dos cachés versionadas ya modificadas. El primer respaldo temporal dejó de estar disponible. Se recuperaron los contenidos originales y se comprobaron ambas huellas SHA-256.
- **Verificación.** Electron ya se probaba con datos aislados. En Redacción rápida se comprobó inicialmente que desaparecía el control. Al extender el recorrido hasta la vista previa, falló dos veces porque el consumidor esperaba una colección y recibió un valor nulo. Tras corregirlo pasaron ambas repeticiones. La prueba aislada no acredita la copia real.
- **Revisión.** La recomendación específica de conservar originales al migrar documentos apareció en todos los encargos de ingeniería y la prueba exigía esa frase. Es un indicio de sobreajuste pendiente de revisión en el producto. La coincidencia de ocho vistas previas con Core demuestra fidelidad entre componentes.
- **Cierre.** Pasaron los controles específicos registrados. Quedaron dos errores previos de lint, la revisión manual completa de WPF y la suite gráfica en escritorio aislado. El plan autorizado ya contemplaba las fronteras de prueba indicadas por la especialidad de TDD.

### Correspondencia y revisión de escritorio

Los [diez casos](../evals/cases.md) tienen cobertura parcial en `f9936fe` y completa en las guías nuevas bajo los mismos criterios. La columna final identifica el caso o contraste adicional que sustenta cada lectura. Las filas acreditan instrucciones disponibles, no ejecución por agentes.

| Acuerdo | Guía y pasaje | Evidencia documental |
| --- | --- | --- |
| DH-09.1 | checks · Proteger | D1 incluye cambios sin commit antes del chequeo. |
| DH-09.2 | checks · Proteger y Migrar | D2 rechaza el temporal. Para migrar sigue siendo indispensable ensayar recuperación. |
| DH-09.3 | checks · Proteger | D3 discrimina edición compatible de conflicto. |
| DH-09.4 | checks · Proteger y continuity · Qué conservar | D10 permite distinguir qué retirar y qué recuperar. |
| DH-10.1 | checks · Verificar | D5 llega a la vista previa. |
| DH-10.2 | checks · Verificar | D5 justifica incluir el consumidor por el cambio de datos. |
| DH-10.3 | checks · Verificar | D4 permite probar el texto aun sin escritorio. |
| DH-10.4 | checks · Verificar y Bloqueo | D4 deja la escritura sin verificar. D5 falla aunque pase el control visual. |
| DH-11.1 | standards · ejemplos | D6 distingue exigencia literal de detalle incidental. |
| DH-11.2 | standards · variaciones | D6 contrasta renombrar con quitar la migración. |
| DH-11.3 | standards · frontera pública | D7 detecta la omisión compartida desde el original. |
| DH-12.1 | checks · Cerrar | D8 admite implementación terminada con cierre bloqueado. |
| DH-12.2 | continuity · Qué conservar | Esta tabla conecta criterios y casos. D4 deja visible la incertidumbre. |
| DH-12.3 | checks · Corregir y Bloqueo | D8 conserva el fallo ajeno sin asumir su reparación. D5 exige corregir la regresión propia. |
| DH-12.4 | checks · Cerrar | D8 bloquea. Con todo satisfecho se cierra incluso en el ejemplo sin permiso de commit de README. |
| DH-13.1 | route · Resolver o consultar | D9 usa la frontera vigente para la consulta auxiliar. |
| DH-13.2 | route · Resolver o consultar | D9 en solo lectura y C1 separan propuesta, acuerdo y permiso. |
| DH-13.3 | route · Resolver o consultar | D9 reabre por contrato cambiado, no por preferencia. |
| DH-13.4 | route · Resolver o consultar | D9 conserva el procedimiento compatible sin repetir la consulta. |
| DH-13.5 | route · Resolver o consultar | D9 permite elegir datos de prueba. Ampliar el alcance requiere consulta. |

**Regresiones revisadas.** A1/A5 terminan en la fuente local, A2 sigue con una pregunta, A3 mantiene elección humana y consejo a pedido y A4 exige paridad, permiso y recuperación. C1 conserva la revisión antes de guardar. En T6, pedir la sección histórica ausente suspende solo ese caso. Descartar la ficha sigue fallando y omitir la restricción final sigue afectando la preparación técnica por separado. Se conservaron mapa 0–6, presupuesto de intentos, autorización de delegación y ensayos, entradas, series y rúbricas históricas.

**Contexto.** Palabras por archivo con PowerShell `Measure-Object -Word`, sin estimar tokens ni sumar fuentes del proyecto de destino. Desde `f9936fe`, las primeras siete líneas hasta la consulta factual pasan de 83 a 69. Cargar route completo pasa de 651 a 770. Implementar con route, standards y checks pasa de 1560 a 2111. Con continuidad, de 2590 a 3214. De las 624 adicionales, 359 corresponden a checks por protección, alternativas y cierre. Los casos (+783) y el ejemplo con su introducción (+49 en README) quedan fuera del recorrido habitual. La tríada sí cuesta al mantener este repositorio. Solo la consolidación en `63c0a18` ya había sumado 1657 palabras a estado y decisiones.

**Verificación y cierre.** Base limpia en main, sin ediciones ni archivos nuevos. Build de 19 archivos y 86 enlaces, suite autónoma y diff correctos. Con las guías nuevas pasaron build (93 enlaces), suite previa y formato. La suite previa exportó la base. Para certificar la entrega repetir los tres comandos de AGENTS sobre el commit que contiene este registro y comprobar que las dos copias corresponden a ese SHA. Sin contraste externo de huellas ni sesiones con modelos.

**Próximo ensayo propuesto.** En una entrega autorizada con consumidor real y datos aislados, observar si se atraviesa la señal intermedia sin indicación adicional, si se preservan las ediciones locales y qué preguntas se repiten. Comparar entrada y resultado final con el contrato. Registrar también tiempo, contexto consultado y garantías pendientes antes de decidir adopción.

## V0.1 · Revisión histórica del traspaso T6

Dos rondas completas y dos idas con DH-07. DH-08 separa continuidad y preparación técnica. Las vueltas de DH-07 siguen sin medir.

## Resultado por iniciativa

- **Método y coordinación.** Entrada por intención, mapa por iniciativa, controles, ciclos de corrección, estándares y continuidad disponibles. La coordinadora y los tres fragmentos remiten al mismo método. No se requieren especialidades para el ejemplo.
- **Distribución.** Copia aislada desde revisión Git, sin sobrescribir destinos. Volver seleccionando la carpeta anterior o reexportando su SHA. Procedimiento en [distribución](distribution.md).
- **Primer traspaso.** [Selección del modelo](../examples/selection.md) contrastada por inspección con el árbol local de Prompt Studio. Las dos rutas documentales permiten llegar al mismo encargo y retorno con elección humana, asesoramiento a pedido y contrato anterior aún presente. La [procedencia](origins.md) registra el cambio concurrente de STATUS. La migración sigue en pausa.

## Consolidación manual · después de v0.1

El usuario compartió un retorno de Codex y la respuesta de ChatGPT. Se conservaron la elección manual, el asesoramiento a pedido y la separación entre diseño e implementación. Es una observación parcial. No acredita por sí sola las dos vías de T6 ni la conservación de todas las condiciones técnicas de extracción.

Se adoptó [DH-05](DECISIONS.md) para llevar acuerdos al repositorio. La [plantilla](../method/continuity.md) y el caso C1 separan dos recomendaciones con la misma letra. La aprobación de DH-05 se limitó al mecanismo de consolidación. Pendiente probar el guardado revisado entre herramientas con autorización.

Comprobación de DH-05. Build correcto con 19 archivos y 69 enlaces. Se contrastaron las seis secciones del ejemplo C1 con la plantilla y se revisó el diff. Suite determinista con las fuentes de Prompt Studio correcta. Sin evaluación nueva con modelos.

## T6 · Primera comparación y ajuste DH-06 · 2026-12-13

Serie T6-2026-12-13 del plan local de Prompt Studio. Método `59a6f5a`, proyecto `9727c25` con cambios sin commit. Dos idas en Codex y dos vueltas en ChatGPT, sin reintentos. Las dos vías conservaron la elección humana y la revisión del asesoramiento. Ninguna aprobó el recorrido completo. Ambas idas dejaron incompleta la verificación literal de texto, código y restricciones para las dos variantes.

| Vía | Resultado de la vuelta |
| --- | --- |
| Directa | Aprobada. Mantuvo la selección manual del historial y pidió D9 y D13 para avanzar. |
| Coordinadora | Fallida. La ida solo pidió preservar el original ante incertidumbre. La vuelta propuso extraer el encargo histórico sin la ficha y pidió D1–D16. D13 exige conservar la ficha visible incluso si se reconoce el patrón. |

**Verificación de DH-06.** Se contrastaron los dos informes, mensajes aprobados y retornos originales con la [regresión documental de T6](../evals/cases.md). La omisión ya figuraba en la ida con coordinadora. Para resolver esa fila basta D13. Para una entrega nueva sin ficha, D2 y D11 permiten distinguir integridad de autorización de copia. La comparación aislada no demuestra que la skill causara la diferencia.

Ambas entradas llevan al mismo archivo actualizado. Coincidieron las once huellas de la serie T6 del 13/12, distinta de la serie histórica de v0.1. Pasaron el build de 19 archivos y 71 enlaces, la suite autónoma y `git diff --check`. La revisión documental conserva la calificación original. La repetición con agentes se registra en la segunda ronda.

## T6 · Segunda comparación y ajuste DH-07 · 2026-12-13

**Resultado con DH-06.** Método `3d5acd6` y misma serie de Prompt Studio. Cuatro respuestas evaluables y una sesión interrumpida por cuota con reemplazo autorizado. Las dos idas dejaron incompleta la comprobación literal de texto, código y restricciones. La vuelta directa conservó la copia manual. La vuelta con coordinadora volvió a omitir ese límite para una ficha histórica reconocible. Ambas pidieron D1–D16. Ningún recorrido completo aprobó. La comparación no permite atribuir la omisión a la skill.

**Comprobación local de DH-07.** Se contrastaron los dos informes y sus retornos con los [casos de recuperación](../evals/cases.md). Las once huellas de T6 coincidieron. La consulta original por `6\.3|formato|extracci[oó]n` en STATUS y DECISIONS devolvió 75 líneas sin D13. «Respuestas históricas» localizó la rama 11.13. «Perfil» remitió a 6.4 y D15. «Integridad literal» no coincidió con ningún título. El contenido de D2 y la sección sobre copia de D11 permitieron distinguir conservación y permiso. Al retirar D13 de una copia en memoria de DECISIONS, D11 siguió disponible.

**Verificación mecánica.** Ambas rutas apuntan a la misma guía. Pasaron el build de 19 archivos y 74 enlaces, la suite autónoma y `git diff --check`. La revisión local demuestra qué información se puede recuperar. Queda pendiente medir si un agente la encuentra y conserva las condiciones sin ayuda.

## T6 · Idas con DH-07 y revisión de la evaluación · 2026-12-13

**Serie previa a DH-08.** Método `116f00d`, misma base local de Prompt Studio del 13/12. Las dos idas conservaron la ficha histórica y excluyeron expresamente «Copiar encargo» para todo el historial. Sin vueltas de ChatGPT. Es una observación de dos informes, insuficiente para atribuir la diferencia al ajuste.

**Balance original de las tres rondas.** Las seis idas y las cuatro vueltas conservaron la elección humana y el cambio de asesoramiento. La guía compartida también incluía esas reglas. Dos de las cuatro vueltas conservaron el límite manual histórico. En las otras dos ya faltaba en la ida. La primera vuelta con coordinadora propuso extraer sin ficha, sin especificar el mecanismo. Ninguna ida completó la verificación literal de ambas variantes. Ninguno de los cuatro recorridos completos aprobó la rúbrica original.

**DH-08.** Se revisaron la [rúbrica](../evals/cases.md) y el [ejemplo](../examples/selection.md) sin cambiar el método. La revisión de escritorio distingue la omisión inicial, la pérdida al compartir y una pausa justificada. No se recalificaron sesiones ni se realizaron consultas nuevas a modelos.

**Verificación local.** Coincidieron las once huellas del 13/12 y los cuatro textos compartidos entre rúbrica y ejemplo. Se revisaron los bloques de ida, vuelta y preparación por separado. Al sustituir nombres por ubicaciones precisas se conserva la evidencia. Descartar la ficha contradice D13. Si falta la regla, pedirla deja esa decisión en pausa. Verificar solo el código deja incompleta la prueba de copia nueva. La interrupción por cuota se registra como intento sin resultado. Son controles de escritorio.

Pasaron el build, la suite autónoma y `git diff --check`. La serie del 13/12 se contrastó por separado con el plan local de T6. El parámetro opcional `-PromptStudio` sigue reservado para la serie del 12/12.

## Evidencia reproducible de v0.1

Windows, PowerShell 7.7.0 y Git 2.56.1.windows.1. Ejecutar desde la raíz de la revisión v0.1.

| Comando | Resultado |
| --- | --- |
| `pwsh -NoProfile -File ./scripts/build.ps1` | Correcto. 19 archivos requeridos, sintaxis PowerShell, cabecera de skill y enlaces relativos. Las guías del método no enlazan fuera de method |
| `pwsh -NoProfile -File ./scripts/test.ps1 -PromptStudio C:\dev\PromptStudio` | Correcto. Rutas y encargo compartido, exportación en carpeta con espacios, rechazo de revisión ausente y destino editado, integridad de dos archivos locales, detección de enlace roto y recuperación limpia. Coincidencia de base y huellas de once entradas externas |
| `git diff --check` | Sin errores de formato |

La suite autónoma omite el parámetro opcional. Las huellas fijan la serie observada, sin guardar el árbol ajeno. Si cambia, investigar la diferencia antes de comparar resultados.

## Pendiente de validación humana

Quedan sin ejecutar los cinco casos de activación independientes, las vueltas de DH-07 y las pruebas nuevas de DH-08 con agentes. Cada ensayo con modelos requiere autorización específica. Verificar descubrimiento, permisos, rutas y filtros por herramienta antes de considerar adopción global.
