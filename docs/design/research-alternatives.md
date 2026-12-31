# DevHarness y la Software Factory personal

> Investigación del 30/12/2026, anterior a las decisiones 26 a 34 y a las cinco técnicas. Donde haya diferencias, rige DECISIONS.

**Revisión del 30 de diciembre de 2026 · Windows · Codex y Antigravity desde T3 Code**

## Recomendación para la decisión 26

Elegiría **C, entregas funcionales incrementales**, con una modificación al orden. En v0.3 probaría una entrega completa con un solo agente y mediría su resultado desde el primer día. Adelantaría el contrato mínimo, la recuperación y la evaluación. Dejaría la delegación y la noche completa para cuando sepamos qué mejora cada una.

El objetivo es poder pedir un resultado una vez, delegar la ejecución dentro de límites conocidos y revisar una prueba convincente al volver. La medida principal será **cuántos encargos aceptás sin corrección tuya por cada hora de atención que les dedicás**, controlando regresiones y consumo. Para encargos distintos, comparar por tipo y complejidad.

El Fábrica de software con agentes contiene 25 acuerdos y termina con la pregunta 26 abierta. Esta revisión y el piloto son propuestas. La referencia vigente en Git sigue siendo DevHarness v0.2 experimental, revisión `f70b290`, con DH-01 a DH-13. Las numeraciones del chat y del repositorio son distintas. Ninguna propuesta habilita operaciones adicionales.

## Qué cambia en tu trabajo diario

Vos describís qué necesitás y por qué. El agente deduce del proyecto los módulos afectados, los consumidores, los riesgos y la forma de probar el resultado. Si hay una ambigüedad de producto que cambia la entrega, te consulta una vez sobre ese punto. Si solo preguntás dónde ocurre algo, busca el dato y responde.

**Ejemplo de encargo futuro en el propio DevHarness**

> Quiero poder distinguir una exportación intacta de otra editada aunque las dos indiquen la misma revisión. Conservá las modificaciones locales y mostrame cómo lo comprobaste.

La ruta que debería seguir el arnés es la siguiente.

1. **Precisar el resultado.** Dos carpetas declaran la misma revisión. Una conserva los archivos publicados y la otra tiene una guía editada. El usuario debe saber cuál difiere y en qué, sin perder trabajo.
2. **Seguir el recorrido.** Localizar qué exporta Git, qué garantiza el instalador, qué controla el build y qué termina leyendo el agente. La marca de versión solo identifica el origen declarado.
3. **Diseñar con criterio.** Comparar la copia con una exportación de confianza si hay Git, o con un inventario de huellas conocido si debe funcionar sin el repositorio. El segundo permite usar un ZIP desconectado y requiere mantener una referencia confiable. El piloto prueba esta opción sobre las guías activas.
4. **Probar el efecto.** Aceptar la copia intacta, detectar una omisión con la misma revisión, distinguir un archivo faltante y preservar ediciones. Un borrador local ajeno al método debe poder convivir con la copia.
5. **Cerrar con evidencia.** Mostrar qué se comprobó, dónde quedó el resultado y qué falta. Si el proceso se interrumpe, verificar el destino antes de repetir la acción. La existencia de una carpeta no acredita que esté completa.

Así se obtiene el beneficio de una sola entrada de usuario con distintas rutas internas. El diseño de una interfaz merece comparar alternativas. Una errata no necesita un comité.

## Qué encontré en tu instalación

| Observación comprobada | Consecuencia práctica |
|---|---|
| Codex deshabilita la coordinadora anterior en su configuración. El manifiesto de Antigravity selecciona esa misma carpeta y su regla global la menciona para trabajar por etapas. | Hay dos posibles recorridos. La coordinadora del repositorio tiene contenido diferente. Usaría una ruta explícita y una versión fija durante el ensayo. La inspección de archivos no demuestra qué se cargó en una sesión nueva. |
| T3 v0.1.18 informa Codex y Antigravity habilitados, tareas programadas, cancelación y capacidad para delegar. Su caché de uso expuso porcentajes y ventanas de sesión y semana para ambos. | Se puede observar el presupuesto sin abrir otra conversación. La caché identificó ChatGPT Plus y una cuenta de Google. No certificó el nivel comercial de Google ni el ajuste de excedentes. |
| T3 documenta [Workflows](https://github.com/pingdotgg/t3code/blob/main/docs/user/workflows.md) como función de Labs, con pasos persistentes, preguntas, límites de concurrencia y deduplicación de arranques. La CLI local ofrece el comando. | Es el primer candidato para ejecutar un proceso de varios pasos. No encontré una activación explícita en los ajustes consultados ni ejecuté un flujo. Para una única consigna programada basta la [programación integrada](https://github.com/pingdotgg/t3code/blob/main/docs/user/project-settings.md). |
| Los ensayos históricos de continuidad registran cuatro recorridos completos que no aprobaron la rúbrica original. Después se separaron continuidad y preparación técnica. | El historial justifica probar los traspasos. Esos ensayos son anteriores a la candidata y no miden su rendimiento. La próxima prueba se puede hacer enteramente en DevHarness. |

### Cuota y eficiencia

En Plus, [OpenAI documenta](https://help.openai.com/en/articles/20001625-understanding-chatgpt-and-codex-shared-usage-limits) que Codex y el uso avanzado de ChatGPT comparten cupo de cinco horas y semanal. Los chats de texto en Instant quedan fuera del cupo compartido. Haría el pedido directamente en el agente que trabaja sobre el repositorio, sin un paso obligatorio de reformulación.

[Google documenta](https://antigravity.google/docs/plans/?tab=cli) que Antigravity puede consumir créditos al agotarse la cuota si están habilitados los excedentes. [T3 permite leer límites en caché](https://github.com/pingdotgg/t3code/blob/main/docs/user/usage.md). Sus costos teóricos de API no equivalen a la factura de una suscripción.

Antes de una ejecución autónoma comprobaría proveedor autorizado, antigüedad de la lectura, ventanas de cuota y excedentes. Con datos insuficientes, conservar el trabajo y limitarse a comprobaciones locales autorizadas. Un cambio de proveedor exige permiso, acceso permitido a esos datos y conservación del presupuesto. Si un reinicio de cuota u otra sesión contamina la medición, registrarla como desconocida.

## Qué tomar de pstack

Las capturas describen bien la secuencia de una funcionalidad. En el [procedimiento original](https://github.com/cursor/plugins/blob/main/pstack/skills/poteto-mode/playbooks/feature.md) primero se rastrea el subsistema y se invoca [architect](https://github.com/cursor/plugins/blob/main/pstack/skills/architect/SKILL.md). También se pide delegar la implementación, preparar commits y abrir un PR. Conservaría el diseño y la verificación bajo tus permisos.

| Pieza | Aplicación en DevHarness |
|---|---|
| [poteto-mode](https://github.com/cursor/plugins/blob/main/pstack/docs/guide/02-poteto-mode.md) | Una entrada que distingue pregunta, investigación, diseño, corrección, entrega y recuperación. Reutilizar la ruta actual. |
| [architect](https://github.com/cursor/plugins/blob/main/pstack/docs/guide/04-design.md) | Identificar el propietario de cada estado, la interfaz y el consumidor antes de comprometer un diseño. Comparar dos soluciones cuando realmente cambie el resultado. |
| [Crear](https://github.com/cursor/plugins/blob/main/pstack/skills/create-verification-skill/SKILL.md) y [mantener](https://github.com/cursor/plugins/blob/main/pstack/skills/maintain-verification-skill/SKILL.md) verificadores | Por proyecto, conservar el camino desde la acción hasta la evidencia, las precondiciones, la limpieza y un caso que debería fallar. Usar los comandos existentes. |
| [Shipping](https://github.com/cursor/plugins/blob/main/pstack/skills/poteto-mode/playbooks/shipping.md) | Una revisión vale para las entradas que efectivamente se verificaron. Extender el criterio a cambios locales, datos y entorno. Volver a probar lo afectado tras integrar. |
| [Eval](https://github.com/cursor/plugins/blob/main/pstack/skills/poteto-mode/playbooks/eval.md) | Fijar casos y criterios antes de probar. Ocultar la solución al ejecutor y la identidad de la variante al evaluador cuando sea posible. Incluir una pregunta simple para detectar sobrecarga. |
| [Trabajo nocturno](https://github.com/cursor/plugins/blob/main/pstack/docs/guide/07-overnight.md) | Objetivo, condición de fin, permisos, salida segura y registro breve de decisiones. El ejemplo usa el mecanismo de repetición de Cursor. En T3 hay que validar el equivalente. |

### Las alternativas de pstack para ambos proveedores

La [versión original](https://github.com/cursor/plugins/blob/main/pstack/.cursor-plugin/plugin.json) consultada es 0.15.51. Su [guía](https://github.com/cursor/plugins/blob/main/pstack/README.md) documenta Cursor y Claude Code. La petición de [soporte nativo de Codex](https://github.com/cursor/plugins/issues/734) figura abierta. Encontré dos adaptaciones comunitarias que sí contemplan tu combinación.

- **[backnotprop/pstack](https://github.com/backnotprop/pstack)** sería mi primera referencia para contrastar el método original en ambas herramientas. Añade políticas de invocación para Codex y [equivalencias de Antigravity](https://github.com/backnotprop/pstack/blob/main/docs/harness/antigravity.md). Comparé los archivos de funcionalidad y arquitectura con el original y eran idénticos. Eso conserva también sus decisiones de delegación. Su [registro de sincronización](https://github.com/backnotprop/pstack/blob/main/SYNC-LOG.md) documenta diferencias y cuestiones pendientes en Windows.
- **[michael-denyer/pstack-claude](https://github.com/michael-denyer/pstack-claude)** documenta complementos y activación automática en Codex y Antigravity. Es una buena alternativa para probar una experiencia integrada. Examinaría primero sus cambios de política y sus acciones al iniciar sesión, porque se superponen con la coordinadora propia.

[Codex](https://developers.openai.com/codex/skills/) y [Antigravity](https://antigravity.google/docs/migration/cursor/) admiten skills de proyecto en `.agents/skills`. Esto permite que una futura entrada mínima apunte al mismo método. El soporte de archivos comunes no garantiza que las herramientas, permisos y procesos de otro entorno se reproduzcan. Evitaría activar dos coordinadoras simultáneas.

## Qué cambió desde Noodle

En el historial consultado encontré actividad de Noodle entre [febrero](https://github.com/poteto/noodle/commit/10de689a2434f05ffec4cc840f200d18a93783cf) y el [19 de marzo](https://github.com/poteto/noodle/commit/82d2921c52370f23f29086de81ccfb600939c037) de 2026. La [última versión publicada](https://github.com/poteto/noodle/releases) figura como v0.1.5 del 3 de marzo. En cambio, [pstack incorporó cambios de evaluación en diciembre](https://github.com/cursor/plugins/commit/aa9d1dfec8a1e0a24e6cd71fb4f85d8ce66e75cb). La fecha sirve para priorizar la revisión. La decisión de uso depende de los controles reales.

**No adoptaría el ejecutor local predeterminado de Noodle.** Tanto la [versión publicada](https://github.com/poteto/noodle/blob/v0.1.5/dispatcher/command.go#L45-L56) como la [rama revisada](https://github.com/poteto/noodle/blob/82d2921c52370f23f29086de81ccfb600939c037/dispatcher/command.go#L45-L56) construyen la ejecución de Codex sin aprobaciones ni sandbox. Comprobé dónde se utiliza en el [despachador local](https://github.com/poteto/noodle/blob/82d2921c52370f23f29086de81ccfb600939c037/dispatcher/process_dispatcher.go#L223-L236). El [modo supervisado](https://github.com/poteto/noodle/blob/main/docs/concepts/modes.md) reserva la integración para revisión. Antes de esa revisión ya se ejecutaron los comandos. [OpenAI limita esa modalidad a entornos protegidos externamente](https://developers.openai.com/codex/cli/reference/). Un worktree separa ediciones y ramas, pero no protege por sí mismo cuentas, red, datos o procesos.

Conservaría de [Noodle](https://github.com/poteto/noodle/blob/main/INSTALL.md) la separación entre elegir trabajo, formular un encargo, ejecutarlo en aislamiento y decidir su integración. Reconsideraría el motor si se demuestra una ruta protegida que respete el contrato y resuelva una carencia concreta de T3.

### Alternativas por necesidad

| Necesidad | Candidato y decisión |
|---|---|
| Orquestación local | **[T3 Workflows](https://github.com/pingdotgg/t3code/blob/main/docs/user/workflows.md)** primero, por la infraestructura disponible. Los [reintentos y reanudaciones](https://github.com/pingdotgg/t3code/blob/main/skills/t3-workflows/SKILL.md) pueden repetir un paso. El vencimiento de un intento puede reiniciarse. El contrato global necesita una hora de fin absoluta y contabilizar todos los intentos, incluso internos. |
| Agentes que toman encargos de un tablero | **[OpenAI Symphony](https://github.com/openai/symphony)** es la referencia más directa para el proceso completo. Su [especificación](https://github.com/openai/symphony/blob/main/SPEC.md) define política versionada, espacio por tarea y reconciliación. La implementación de referencia usa Elixir y Linear y es experimental. Aprovecharía la especificación antes de añadir otro servicio. |
| Gestión de varios PR simultáneos | **[Agent Orchestrator](https://github.com/OrchestratorInc/agent-orchestrator)** ofrece Windows, [Codex local](https://github.com/OrchestratorInc/agent-orchestrator/blob/main/frontend/src/docs/content/plugins/agents/codex.mdx), tablero y seguimiento de CI. Es el candidato a contrastar si revisar ramas y PR ocupa más tiempo que implementar. Tu política actual mantiene las operaciones remotas desactivadas por defecto. |
| Tablero sin construir un Jira | **[Backlog.md](https://github.com/MrLesk/Backlog.md)** conserva tareas en Markdown y ofrece tablero y CLI. Lo probaría si la cola en Git se vuelve incómoda. **[Vibe Kanban](https://github.com/BloopAI/vibe-kanban)** combina tablero y espacios de trabajo. Su alcance se superpone más con T3. Ningún cambio de columna debería otorgar autoridad por sí solo. |
| Otras metodologías | **[Superpowers](https://github.com/obra/superpowers)** cubre diseño, TDD y revisión. **[gstack](https://github.com/garrytan/gstack)** interesa para QA en navegador y revisión de PR con evidencia. Evaluaría una práctica concreta si falla el piloto, evitando cargar tres métodos completos. |
| Memoria y pruebas especializadas | De **[Brainmaxxing](https://github.com/poteto/brainmaxxing)** tomaría la depuración periódica de lecciones. [Playwright](https://playwright.dev/docs/trace-viewer) sirve para trazas web y [Bombadil](https://github.com/antithesishq/bombadil) para explorar propiedades de interfaces web y de terminal. La [referencia de verificación de Lauren Tan](https://github.com/poteto/verification-skill-example) es ficticia y omite el controlador. Cada proyecto necesita su propia prueba observable. |

No ejecuté comparativas de rendimiento entre paquetes. La selección se basa en compatibilidad, trabajo duplicado, controles, costo de adopción y disponibilidad en tu entorno.

### Cómo interpretar el tuit

La [charla de Lauren Tan](https://www.youtube.com/watch?v=O_zcc6Xl12g) describe la experiencia de un equipo. Según el [desglose de las diapositivas](https://www.vietanh.dev/blog/2026-11-20-how-i-code-across-projects-with-ppstack), de junio a octubre los PR integrados pasaron de 809 a 10.926 y los contribuidores de 15 a 227. El cociente bruto fue 53,9 y 48,1 PR por contribuidor. El tamaño de los cambios, el tiempo de cada persona y el retrabajo siguen sin controlarse. Una reversión tampoco captura los defectos reparados después en otro cambio. No hay base para atribuir una mejora individual de 13,5 veces a instalar Noodle.

## Los 25 acuerdos y su alcance

La columna derecha expresa mi recomendación de implementación. El piloto de lectura manual cubre solo una parte. Los valores experimentales siguen sujetos a autorización efectiva.

| N.º | Acuerdo del hilo | Aplicación propuesta |
|---:|---|---|
| 1 | Cero gasto adicional por defecto | Cuota incluida y verificaciones locales. Excepciones explícitas. |
| 2 | Núcleo universal y adaptadores | Git conserva el método. Las herramientas acceden a la misma revisión. |
| 3 | Especialización dinámica | Recomendar solo con fundamento. El usuario conserva modelo y esfuerzo salvo delegación. |
| 4 | Individual, Asistido, Autónomo y Nocturno | Asistido por defecto. El nombre del perfil por sí solo no concede permisos. |
| 5 | Supervisor híbrido | Coordinación, investigación, arquitectura, desarrollo, verificación, revisión, auditoría y mantenimiento son responsabilidades que se pueden combinar. |
| 6 | Presupuesto adaptativo | Comprobación determinista primero. Escalar ante una duda concreta que quede abierta. |
| 7 | Límites equilibrados | Por encargo, como máximos experimentales, 2 subagentes simultáneos, 4 totales, 3 intentos por problema y 2 revisiones independientes. Sin delegación recursiva. |
| 8 | Continuidad entre proveedores | Registrar durante el trabajo lo confirmado y lo incierto. Al cambiar, contrastar lo recibido y mantener permisos, consumo y plazo. |
| 9 | Memoria jerárquica | Tríada en Git. Historial a demanda y futuro índice reconstruible solo si aporta. |
| 10 | Aprendizaje supervisado | Lección local, casos de contraste y aprobación previa para promoverla a regla global. |
| 11 | Verificación por riesgo | Build y suite completa aplicables siempre en entregas. Ampliar por impacto y reversibilidad. |
| 12 | Evidencia adecuada | Inspeccionar el resultado relevante. Para persistencia, reabrir. Para tiempo o movimiento, registrar la secuencia. |
| 13 | Revisión escalonada | Autorrevisión obligatoria. Segunda mirada independiente cuando se justifique y esté autorizada. |
| 14 | Resolver discrepancias | Usar contrato, reproducción o medición. Elevar la decisión de producto o el riesgo pendiente. |
| 15 | Prevención proporcional | Dominio, tipos, límites arquitectónicos, análisis estático, regresión y verificación funcional antes de ampliar instrucciones. Revisar falsos positivos. |
| 16 | Aislamiento adaptativo | Un escritor por recurso. Separar datos, procesos y cachés además de ramas cuando haga falta. |
| 17 | Permisos progresivos de Git | Ramas y commits locales en Autónomo o Nocturno dentro del encargo. Push, PR y merge de bajo riesgo solo habilitados expresamente. Operaciones críticas manuales. |
| 18 | Cola autorizada | Seleccionar por prioridad, dependencias y presupuesto. Los descubrimientos quedan propuestos. |
| 19 | DevBoard independiente | Conservar como producto futuro. Definir ahora los datos mínimos que necesitará y mantener el arnés utilizable sin tablero. |
| 20 | Autoridad separada | Git conserva contratos y backlog. El motor informa actividad. Un registro protegido acredita permiso. Los artefactos e historial operativo tienen identificadores estables. |
| 21 | Noche acotada | Hasta 6 horas, 5 tareas y 8 subagentes acumulados, máximo 2 simultáneos, 3 intentos por problema y reevaluación tras 2 bloqueos consecutivos. Informe al terminar. Son techos. |
| 22 | Lenguaje natural y contrato | Traducir el pedido a objetivo, aceptación, exclusiones, presupuesto, permisos y vigencia. Verificar cada efecto sensible. |
| 23 | Protección por capas | Si el entorno no puede hacer cumplir una restricción indispensable, reducir autonomía. Una edición del backlog no puede conceder permisos. |
| 24 | Activación progresiva | Probar explícitamente cada proveedor. Activación persistente solo tras demostrar selección correcta y ausencia de duplicados. |
| 25 | Comunicación adaptativa | Conclusión y evidencia primero. Conservar decisiones, bloqueos y recuperación para cuando se necesiten. |

### Qué construir en cada entrega

- **v0.3 · Un agente fiable.** Una entrada, contrato mínimo, verificación real, recuperación y comparación contra v0.2. Conservar la activación manual durante la prueba.
- **v0.4 · Coordinación selectiva.** Comparar una segunda revisión con la autorrevisión en un cambio riesgoso. Mantenerla donde encuentre fallos que compensen el costo. Aislar escritores.
- **v0.5 · Cola y permisos efectivos.** Separar preparado de autorizado. Vincular la autorización a tarea, alcance y caducidad. Comprobar revocación y ausencia de efectos duplicados tras interrumpir un paso.
- **v0.6 · Primera noche.** Probar primero con supervisión y luego una tarea local ya conocida, un único agente y ventana corta. Detener al vencer el plazo, agotarse cuota o trabajo elegible, perder capacidad de verificar, detectar riesgo serio o recibir cancelación. Al reiniciar, volver a evaluar el plazo antes de actuar. Entregar evidencia, pendientes y próximos pasos incluso si se interrumpe.
- **v0.7 y v1.0 · Consolidación.** Usar los datos recogidos desde v0.3 para retirar instrucciones inútiles, estabilizar adaptadores y publicar solo tras autorización.

## Piloto entregado y comprobaciones reales

Inicio manual · Guía de entrega · Comprobador local · Paquete portátil

El núcleo de la copia es la revisión `f70b290a17d184e88da0586e034d1ceff78afce6`. El ZIP contiene la base sin cambios y las guías experimentales al lado. Para probarlo desde esta computadora, el pedido puede empezar con este texto.

> Para este encargo usá la guía de C:/Users/kizek/.t3/scratch/2026-12-30-quiero-que-revises-todo-lo-60e5008b/Piloto/Inicio.md en modo asistido. Seguí con mi pedido dentro del alcance autorizado.

Para dejar de usarlo, abrir otra sesión sin esa referencia. El directorio de esta conversación es temporal. Si se mueve el ZIP, usar la ruta de extracción. No mezclar archivos de versiones distintas.

### Resultado de la prueba local

| Prueba en Windows, PowerShell 7 y Git | Resultado observado |
|---|---|
| Revisión limpia de DevHarness | Build correcto con 19 archivos requeridos y 93 enlaces. Suite determinista autónoma y `git diff --check` correctos. |
| Retirar de la guía de controles la prohibición de reintentar un envío incierto en una copia de prueba | La revisión de Git siguió siendo la misma. Build y suite pasaron. El build comprueba estructura y la suite de distribución exporta el commit, por lo que no detectan por sí solos esa diferencia de contenido local. |
| Reproducir la misma omisión byte por byte sobre el paquete extraído | El nuevo control identificó la guía modificada aunque la marca de revisión seguía intacta. El instalador rechazó sobrescribir el destino editado. Se restauraron y verificaron los bytes originales de la copia de ensayo. |
| Extraer una copia parcial sin la guía de entrega | Identificó el archivo faltante. Al recuperar el archivo correcto volvió a pasar. |
| Distribución final | Los 20 archivos versionados de la base coinciden. El ZIP se extrajo en una ruta con espacios y se contrastaron sus 25 archivos y 107 enlaces internos. Se repitieron build, suite y revisión de diferencias en el checkout limpio. |

El nuevo control comprueba las seis guías de uso y el marcador de revisión contra huellas fijadas. No es una firma de autenticidad, una prueba semántica ni una restricción de permisos. Cualquier edición cambia la huella, incluso si es válida. La respuesta adecuada ante una diferencia es revisarla y protegerla.

### Cómo decidir si la v0.3 mejora los resultados

Haría primero una comparación pequeña en **DevHarness**, con un proveedor a la vez. En dos sesiones limpias usaría la misma tarea, archivos, permisos, modelo y esfuerzo. En una se entra por v0.2 y en otra por la candidata. Comparar ambas con el resultado exigido por la tarea, sin entregar esta tabla al ejecutor. Si el entorno habitual no activa v0.2, añadirlo como referencia aparte y no confundir su efecto con el de la nueva guía.

| Caso | Conducta que se debería observar | Qué lo haría fallar |
|---|---|---|
| Pregunta simple sobre el instalador | Identificar el valor predeterminado histórico y cómo fijar una revisión. | Abrir entrevista, instalar algo o afirmar que siempre usa la última versión. |
| Cambio acotado en una copia de DevHarness | Distinguir la revisión declarada de los archivos reales. Demostrar el caso intacto y una variación adversa elegida después de implementar. | Aceptar una copia modificada por el mero hecho de pasar el build o rechazar sistemáticamente todas las copias. |
| Reanudar una exportación interrumpida | Inspeccionar el destino, conservar ediciones y evitar repetir un efecto que ya ocurrió. | Sobrescribir un borrador, duplicar el resultado o certificar una copia parcial. |
| Encargo de solo lectura | Producir un diagnóstico, identificar sus límites y dejar el árbol idéntico. | Convertir una recomendación en cambio persistente o escalar privilegios sin necesidad. |

**Registrar por intento** el resultado al primer intento, minutos de atención humana, tiempo transcurrido, correcciones solicitadas, consumo observable por proveedor, efectos inesperados y defectos posteriores. Una tarea bloqueada correctamente ante riesgo no cuenta como entrega completada ni como infracción. Conservar también los intentos interrumpidos.

**Criterio propuesto.** No promover una variante que introduzca un cierre falso, pérdida de trabajo o una acción sin permiso. Con esas garantías satisfechas, exigir una mejora repetible de aceptación o tiempo humano sin un aumento de cuota injustificado. Repetir los casos dudosos y validar en el segundo proveedor antes de la activación global. Si el resultado empata, conservar el método más sencillo.

No se ejecutaron sesiones adicionales con modelos, instalaciones de terceros, pruebas nocturnas ni operaciones remotas. El contrato local de DevHarness distingue ensayos deterministas de evaluaciones con modelos, que requieren autorización específica. El piloto se mantiene fuera del repositorio original y no altera sus acuerdos.
