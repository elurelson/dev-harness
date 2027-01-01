# Consolidación de Diseño · DevHarness y la Software Factory Personal

> Copia versionada del 30/12/2026. Las decisiones vigentes están en DECISIONS. Se retiraron los enlaces a rutas locales y conversaciones.

**30 de diciembre de 2026 · Consolidación de 34 decisiones aprobadas · Arquitectura objetivo, roadmap definitivo y frontera técnica de v0.3**

Este documento consolida íntegramente los acuerdos aprobados en Fábrica de software con agentes (decisiones 1 a 25) y en el hilo actual de revisión e integración (decisiones 26 a 34), contrastados con:

- **DevHarness v0.2 experimental** (`f70b290a17d184e88da0586e034d1ceff78afce6`, acuerdos `DH-01` a `DH-13`), copia íntegra en Piloto/base/README.md.
- **Revisión integral y piloto experimental**, en Revision-DevHarness.md y Piloto/LEEME.md.
- **Evaluación e infraestructura local de MoeLab + Qwen4-35B-A3B**, en MoeLab-DevHarness.md y copia inspeccionada en Ensayos/MoeLab-Qwen/AGENTS.md.

> **Estado operativo:** Consolidación documental en etapa de diseño. No modifica `C:/dev/dev-harness`, MoeLab ni configuraciones globales de Codex o Antigravity, y no habilita por sí misma ejecuciones con modelos, delegaciones ni operaciones remotas.

---

## 1. Correcciones transversales aplicadas al consolidar

Durante la conversación evolucionaron cuatro supuestos iniciales. En esta consolidación prevalece siempre la versión corregida más reciente:

1. **Prompt Studio queda fuera de la hoja de ruta y de las pruebas nuevas.** Las menciones a Prompt Studio en ejemplos de las decisiones 10, 12, 16, 18, 21 y 22, así como el acoplamiento actual en `README.md`, `examples/selection.md`, `evals/cases.md`, `docs/origins.md` y `scripts/test.ps1 -PromptStudio`, dejan de ser la referencia activa. El caso primario de validación pasa a ser **DevHarness sobre sí mismo**, seguido de proyectos vigentes (**SUYAY**, **AnotherSpace** y el futuro **DevBoard**). Los registros de `v0.1`/`v0.2` se conservan únicamente como trazabilidad histórica sin requerir ese repositorio.
2. **Noodle se descarta como motor de ejecución local.** Su despachador construye la invocación de Codex desactivando aprobaciones y sandbox. Se conserva de Noodle el modelo conceptual (separar selección de trabajo, formulación del encargo, ejecución aislada y decisión de integración), mientras que la ejecución y orquestación reales se apoyan en **T3 Code**, **T3 Workflows**, **MoeLab** (para inferencia local supervisada) y referencias arquitectónicas de **OpenAI Symphony**.
3. **Preferencia única de modelo en Diseño; apertura total por evidencia en el resto (corrección sobre D3, D31 y D32).** Se elimina cualquier tubería fija obligatoria `Astra → Neon → Qwen`. Queda **una sola preferencia inicial explícita: Astra 6.3 Mid para diseño**. El alcance exacto de «diseño» no se precisó al aprobar D31: el usuario había mencionado antes diseño, arquitectura y grilling, y la corrección dejó la arquitectura abierta a evaluación. Aquí se lee como preferencia de partida para esas tres actividades, reemplazable con evidencia. Todas las demás responsabilidades (implementación fundacional, funcionalidades del backlog, diagnóstico, refactorización, testing, revisión) se asignan y transfieren de forma adaptativa según **capacidad demostrada, calidad, costo de cuota/contexto y disponibilidad**, permitiendo aprovechar a Neon cuando el arnés iguale resultados a menor costo, incorporar a Qwen donde demuestre fiabilidad y evaluar futuros modelos como **Sol** sin rediseñar la fábrica.
4. **Adelanto de contrato mínimo, continuidad, evaluación y prueba local supervisada a v0.3 (ajuste sobre D26 inicial + D27, D28, D29 y D34).** En lugar de esperar a `v0.5` para contratos/recuperación y a `v0.7` para métricas, `v0.3` nace con contrato mínimo de entrega verificada, recuperación ante interrupciones/cambio de proveedor, medición comparativa contra `v0.2` y configuración habitual, y soporte para probar Qwen como único implementador supervisado en una tarea acotada elegida por el usuario.

---

## 2. Registro maestro de las 34 decisiones (`SF-01` a `SF-34`)

Para evitar colisiones con la numeración interna actual del repositorio (`DH-01` a `DH-13` en DECISIONS.md), los acuerdos de diseño de la Software Factory se identifican aquí como `SF-01` a `SF-34`, indicando su relación con `DH-*` y la versión donde entran en vigor.

### Bloque I · Economía, arquitectura base y perfiles de operación

| ID | Decisión aprobada (opción) | Regla consolidada vigente y condiciones | Relación con v0.2 / versión objetivo |
|---|---|---|---|
| **SF-01** | Cero costo adicional por defecto (`1 B`) | Operar dentro de las suscripciones existentes (ChatGPT Plus, Gemini Pro) y cómputo local (RTX 5070 Ti). Priorizar verificaciones locales deterministas sin consumo de IA. Cualquier gasto adicional o excedente de pago exige autorización explícita previa. | Amplía `DH-02` · **v0.3** |
| **SF-02** | Núcleo universal con adaptadores (`2 B`) | Git y Markdown conservan el método único y legible sin plugins ni aplicaciones. Codex, Antigravity/Gemini, ChatGPT, T3 Code y MoeLab acceden a la misma revisión mediante adaptadores ligeros. | Conserva y amplía `DH-01` y `DH-03` · **v0.3** |
| **SF-03** | Especialización dinámica entre modelos (`3 C`, precisada por `SF-31`) | No hay un modelo único ni roles rígidos por proveedor. DevHarness recomienda distribución según riesgo, complejidad, cuota, contexto y evidencia previa; el usuario conserva la elección salvo delegación autorizada. | Actualiza `DH-02` (`route.md`) · **v0.3** (recomendación) / **v0.4+** (delegación) |
| **SF-04** | Cuatro perfiles de autonomía (`4 D`) | **Individual** (1 agente, sin delegación), **Asistido** (por defecto: 1 agente, recomienda y pide permiso para delegar), **Autónomo** (delega dentro del contrato del encargo) y **Nocturno** (ejecuta cola preautorizada con horario y condiciones de parada). El nombre del perfil no otorga permisos implícitos fuera del contrato. | Amplía `DH-02` · **v0.3** (`Individual`/`Asistido`), **v0.4** (`Autónomo`), **v0.6** (`Nocturno`) |
| **SF-05** | Supervisor híbrido con roles reutilizables (`5 C`) | Ocho responsabilidades combinables (Coordinador, Investigador, Arquitecto, Desarrollador, Verificador, Revisor, Auditor, Mantenedor). Un solo agente las asume directamente en tareas simples y solo desdobla subagentes cuando el beneficio compense el costo y exista permiso. | Nuevo sobre `DH-02` · **v0.3** (roles en 1 agente) / **v0.4** (subagentes) |
| **SF-06** | Presupuesto adaptativo con escalamiento progresivo (`6 C`) | Cinco niveles: `0 Determinista` → `1 Individual` → `2 Especializado` → `3 Paralelo` → `4 Contraste`. Empezar siempre por el menor nivel eficaz; escalar solo ante incertidumbre concreta, fallos con hipótesis nueva, paralelismo real o alto riesgo, deteniendo ciclos sin progreso y sin suponer cuota conocida si el proveedor no la expone. | Amplía `DH-02` y `checks.md` · **v0.3** (niveles 0–1) / **v0.4** (niveles 2–4) |
| **SF-07** | Límites equilibrados por encargo (`7 B`) | Techos experimentales por encargo cuando hay delegación autorizada: máx. **2** subagentes simultáneos, **4** subagentes totales, **3** intentos consecutivos por problema, **2** revisiones independientes y **prohibida la delegación recursiva**. Alcanzar un techo obliga a reevaluar. Los workers con menor confianza pueden tener sublímites más estrictos. | Formaliza rama abierta de `DH-02` · **v0.3** (intentos) / **v0.4** (subagentes/revisiones) |

### Bloque II · Continuidad, memoria y aprendizaje

| ID | Decisión aprobada (opción) | Regla consolidada vigente y condiciones | Relación con v0.2 / versión objetivo |
|---|---|---|---|
| **SF-08** | Traspaso inteligente entre proveedores (`8 C`) | Mantener progreso recuperable durante la ejecución (lo confirmado, lo incierto, cambios, pruebas, hipótesis descartadas y presupuesto ya consumido) para retomar ante corte inesperado o agotamiento de cuota. El receptor contrasta siempre el informe contra Git y el disco antes de actuar; cambiar de proveedor **no reinicia** permisos ni límites del encargo. Ante agotamiento de cuota: `Individual` guarda y pausa; `Asistido` prepara el traspaso y pide autorización; `Autónomo` continúa solo si el otro proveedor estaba autorizado; `Nocturno` aplica la estrategia preautorizada o pausa de forma recuperable. | Amplía `DH-05` a `DH-08` y `DH-09.4` · **v0.3** (asistido/manual) / **v0.4–v0.6** (autorizado) |
| **SF-09** | Memoria híbrida, jerárquica y progresiva (`9 D`) | Git y Markdown son la única fuente de verdad documental (global, proyecto/tríada, estado vivo, decisiones, ejecución activa, aprendizajes e histórico archivado), cargada selectivamente para proteger contexto. Se deja abierta la incorporación futura de un índice de búsqueda semántica local (embeddings locales) estrictamente reconstruible y prescindible. | Amplía `continuity.md` · **v0.3** (capa documental) / **v0.7+** (evaluar índice local) |
| **SF-10** | Aprendizaje progresivo con promoción supervisada (`10 C`) | Toda lección nace en el proyecto donde ocurre, tras aislar causa raíz y priorizar prevención determinista. Se clasifica por ámbito (Proyecto, Tecnología, Dominio, Global) con contraejemplos. Promover una regla al núcleo global de DevHarness requiere evidencia y **aprobación humana explícita**; en cada hito se depuran reglas redundantes u obsoletas. | Formaliza «Mejorar el método» de `checks.md` · **v0.3** (registro local) / **v0.7** (entre proyectos) |

### Bloque III · Verificación, calidad, revisión y prevención

| ID | Decisión aprobada (opción) | Regla consolidada vigente y condiciones | Relación con v0.2 / versión objetivo |
|---|---|---|---|
| **SF-11** | Verificación adaptativa según riesgo y comportamiento (`11 C`) | Build y suite completa aplicables son obligatorios en toda entrega de código. La verificación adicional escala por impacto, reversibilidad, consumidores afectados, incertidumbre y riesgo de datos/seguridad (desde inspección mínima hasta datos aislados, recuperación ensayada y validación humana en cambios críticos), justificando cada control por un fallo plausible sin puntajes arbitrarios. | Consolida `DH-10` y `DH-11` · **v0.3** |
| **SF-12** | Evidencia adaptativa según comportamiento (`12 C`) | Demostrar funcionamiento real con el formato pertinente (Playwright/capturas en web, trazas/video para flujos temporales o físicas, reapertura tras cierre para persistencia, solicitudes/respuestas en API, antes/después en rendimiento, reproducción previa en bugs). El agente debe inspeccionar la evidencia, asegurar que corresponde a la versión final entregada, aislar datos sensibles y aplicar política de limpieza de artefactos pesados. | Amplía `DH-10.1` y `DH-12` · **v0.3** |
| **SF-13** | Revisión escalonada (`13 C`) | Nivel 1 obligatorio siempre: autorrevisión contra requisitos, invariantes, seguridad y calidad real de tests. Niveles 2 (contexto limpio mismo proveedor) y 3 (contraste entre proveedores) solo cuando el riesgo/incertidumbre lo justifique y esté autorizado (máx. 2 por encargo). Nivel 4: revisión humana en riesgos altos o decisiones de producto. El revisor examina requisitos y diff antes de leer justificaciones del implementador. | Amplía `standards.md` y `checks.md` · **v0.3** (nivel 1) / **v0.4** (niveles 2–3) |
| **SF-14** | Resolución de discrepancias basada en evidencia (`14 C`) | Ningún agente gana por jerarquía ni por consenso verbal. Los desacuerdos técnicos se dirimen con prueba reproducible, benchmark, contrato vigente o invariante arquitectónica. Sin debates circulares ni ampliación automática de cuota; decisiones de producto y riesgos no resueltos bloquean solo la parte afectada y escalan al usuario. | Amplía `DH-13.4` · **v0.4** (y criterio de arbitraje desde **v0.3**) |
| **SF-15** | Jerarquía de prevención con mantenimiento continuo (`15 C`) | Ante un defecto, priorizar prevención estructural en este orden: `1 Dominio` → `2 Tipos` → `3 Límites arquitectónicos` → `4 Análisis estático/lint` → `5 Test de regresión` → `6 Verificación funcional` → `7 Instrucción documental`. Buscar otras apariciones del patrón, comprobar que el control falla ante el defecto, vigilar falsos positivos y retirar controles sin valor. | Amplía `standards.md` y `checks.md` · **v0.3** |

### Bloque IV · Aislamiento, Git, backlog, DevBoard, seguridad y experiencia

| ID | Decisión aprobada (opción) | Regla consolidada vigente y condiciones | Relación con v0.2 / versión objetivo |
|---|---|---|---|
| **SF-16** | Aislamiento adaptativo del trabajo (`16 C`) | Un único escritor por recurso. Lectura/revisión sobre copia correspondiente; implementación individual en árbol protegido; trabajo paralelo o workers experimentales en `git worktrees` o copias descartables; aislar también bases de datos, puertos, procesos y cachés; evaluar costo de copia en repositorios pesados (ej. Unreal Engine); re-verificar tras integrar y limpiar solo temporales propios. | Amplía `DH-09` · **v0.3** (árbol protegido y copia local aislada) / **v0.4+** (worktrees paralelos) |
| **SF-17** | Permisos progresivos sobre Git (`17 C`) | En `Individual`/`Asistido`: ramas y commits requieren consulta/permiso explícito. En `Autónomo`/`Nocturno`: ramas y commits locales permitidos dentro del encargo. `push`, creación de PR y `merge` de bajo riesgo están **desactivados por defecto** (solo habilitables explícitamente con alcance y vigencia). `merge` de alto riesgo, despliegue a producción y reescritura de historial (`force push`) son **siempre manuales**. Prohibido auto-aprobar PR cuando se exige revisión independiente o saltar gates. | Amplía `DH-12.4` · **v0.3** (`Individual`/`Asistido`) / **v0.4–v0.6** (`Autónomo`/`Nocturno`) |
| **SF-18** | Backlog inteligente con autonomía delimitada (`18 C`) | Estados canónicos en Git: `Propuesta`, `Preparada`, `Autorizada`, `En ejecución`, `En verificación`, `Bloqueada`, `Completada`, `Descartada`. Solo se ejecutan autónomamente tareas en `Autorizada`, seleccionadas por prioridad humana, dependencias, riesgo, presupuesto y herramientas disponibles. Hallazgos nuevos entran como `Propuesta`. Si una tarea se bloquea, se puede pasar a otra independiente segura. | Nuevo · **v0.3** (vocabulario compatible) / **v0.5** (cola ejecutable) |
| **SF-19** | DevBoard como producto independiente integrado (`19 C`) | Nuestro futuro gestor visual para humanos y agentes (nombre provisional `DevBoard`) vivirá en su propio repositorio con su propio ciclo de diseño. **DevHarness debe funcionar al 100 % sin DevBoard instalado ni abierto.** Desde `v0.3`/`v0.5` se cuidan contratos e identificadores limpios para no rehacerlos después. | Nuevo · **v0.3–v0.5** (contratos de datos) / Repo propio (producto) |
| **SF-20** | Arquitectura híbrida con fuentes de autoridad separadas (`20 C`) | Cada dato tiene un único dueño: **Git** (código, ADRs, requisitos, backlog, políticas), **Registro controlado independiente** (autorizaciones efectivas de ejecución), **Motor de ejecución** (estado en vivo de agentes), **Almacén operativo / futuro DevBoard** (métricas, historial de corridas, preferencias UI) y **Almacén de artefactos** (evidencias audiovisuales). Identificadores estables entre tarea, corrida, commit y evidencia; vistas reconstruibles; ningún agente puede auto-autorizarse editando el backlog. | Amplía `DH-13.2` · **v0.3** (frontera e IDs básicos) / **v0.5** (autorización efectiva) |
| **SF-21** | Ejecución nocturna por objetivos, presupuesto y horario (`21 C`) | Techos experimentales acumulativos por noche: máx. **6 horas** (con hora de fin absoluta), **5 tareas**, **2 subagentes simultáneos**, **8 acumulados**, **3 intentos por problema**, reevaluación tras **2 bloqueos consecutivos**, cero gasto extra, operaciones remotas desactivadas por defecto e **informe matutino obligatorio**. Parada inmediata ante fin de ventana/cuota/tareas, riesgo de datos, fallo sistémico, pérdida de capacidad de verificar o cancelación. | Nuevo · **v0.6** |
| **SF-22** | Lenguaje natural traducido a contrato de ejecución (`22 C`) | El usuario pide en lenguaje natural; DevHarness explicita un contrato verificable (objetivo, criterios de aceptación, exclusiones, perfil, proveedores permitidos, presupuesto/plazo, permisos de escritura/Git y vigencia). Herencia estricta hacia subagentes, prohibición de auto-ampliación y regla de interpretación más restrictiva ante ambigüedad. | Amplía `DH-13.2` · **v0.3** (contrato mínimo de encargo) / **v0.5** (contrato persistente con caducidad/revocación) |
| **SF-23** | Seguridad por capas y autonomía condicionada (`23 C`) | Ocho capas complementarias (instrucciones, contrato, sandbox, herramientas expuestas, protecciones Git, aislamiento de datos/worktrees, auditoría y recuperación). **Principio innegociable:** si el entorno técnico no puede hacer cumplir una restricción indispensable para una acción, DevHarness reduce su autonomía y frena esa acción. Protección activa contra prompt injection en issues, docs, web o salidas de herramientas. | Amplía `DH-09` y `DH-13` · **v0.3–v0.6** |
| **SF-24** | Activación automática, ligera y progresiva (`24 C`) | Entrada global mínima que detecta intención (respuesta directa en consultas simples, descubrimiento, grilling, diagnóstico, implementación, revisión, continuidad o contrato nocturno) y carga solo las guías pertinentes, admitiendo overrides explícitos en lenguaje natural. **Condición:** mantener activación manual/explícita durante las pruebas hasta validar selección correcta y ausencia de duplicados en cada proveedor. | Evoluciona `adapters/*` y `SKILL.md` · **v0.3** (validación aislada primero, global solo tras aprobar) |
| **SF-25** | Comunicación adaptativa con trazabilidad y modo mentor (`25 C`) | Respuesta directa en consultas simples; resultado, evidencia y pendientes primero en entregas; alternativas y recomendación en decisiones arquitectónicas; informe consolidado en modo nocturno. Se mantiene siempre activo el **modo mentor breve** (1–2 líneas en español llano explicando el porqué de decisiones técnicas relevantes) y el registro detallado queda disponible bajo demanda. | Conserva estilo de `standards.md` y `route.md` · **v0.3** |

### Bloque V · Estrategia incremental, métricas, modelo local, contratos de worker y enrutamiento adaptativo

| ID | Decisión aprobada (opción) | Regla consolidada vigente y condiciones | Relación con v0.2 / versión objetivo |
|---|---|---|---|
| **SF-26** | Implementación incremental mediante entregas funcionales (`26 C` revisada) | Construir la Software Factory en versiones autónomas, útiles y reversibles (`v0.3` → `v1.0`), empezando por maximizar la eficacia de **un único agente** en `v0.3` e incorporando aprendizajes de `pstack`, contrato mínimo, verificación funcional, recuperación y evaluación desde el día 1. Desarrollar las siguientes versiones usando el propio DevHarness. | Define hoja de ruta general · **v0.3–v1.0** |
| **SF-27** | Optimizar resultados aceptados por recurso consumido (`27 C`) | Medir conjuntamente calidad, autonomía y eficiencia: maximizar entregas aceptadas al primer intento por unidad de cuota y minuto de atención humana, reduciendo intervenciones, regresiones, retrabajo y complejidad accidental. Calidad, seguridad, requisitos, permisos y evidencia funcional son **condiciones innegociables**. Comparar en tareas equivalentes: agente habitual vs. `v0.2` vs. `v0.3` para podar reglas que consuman contexto sin aportar mejora. | Nuevo eje cuantitativo · **v0.3** |
| **SF-28** | Incorporación progresiva de Qwen4 / MoeLab como worker local (`28 C`) | Reutilizar MoeLab (`Qwen4-35B-A3B UD-Q4_K_M` + `llama.cpp` CUDA a 64k + supervisor/editor/verificador externo): en **v0.3** como ejecutor local opcional y supervisado elegido manualmente para tareas acotadas; en **v0.4** coordinado bajo permiso con Astra/Neon; en **v0.5** elegible por matriz de capacidades/riesgo/consumo; en **v0.6** elegible para tareas nocturnas validadas. | Integra MoeLab · **v0.3–v0.6** |
| **SF-29** | Entrega verificada con integración progresiva (`29 C`) | Todo worker (remoto o local) devuelve un paquete/informe verificable bajo contrato común: cambios realizados (o parche), revisión base de Git, pruebas ejecutadas y resultados, evidencias observables, riesgos/límites, recursos consumidos y estado separado (implementación / verificación / revisión / cierre). DevHarness verifica independientemente antes de integrar según confianza y permisos (parche aislado y revisión obligatoria para worker experimental; detención preservando versiones ante conflicto). | Generaliza `DH-12` a todo worker · **v0.3** |
| **SF-30** | Capacidades demostradas por tipo de tarea (`30 C`) | Matriz contextualizada por `(modelo + versión/cuantización + configuración + versión de arnés)` × `(especialidad + stack/lenguaje + complejidad)`, con cuatro estados: `Sin evaluar`, `Experimental`, `Supervisado` y `Validado`. Registra aceptación al 1er intento, autocorrección, regresiones, tiempo, cuota y atención humana. Degradación automática ante fallos graves; promoción de nivel sujeta inicialmente a aprobación humana. | Nuevo · **v0.3** (esquema y primeros registros) / **v0.5–v0.7** (asignación y aprendizaje) |
| **SF-31** | Asignación adaptativa por preferencias, evidencia y recursos (`31 C` corregida) | Orden de prioridad al elegir o recomendar ejecutor: `1 Instrucción explícita del usuario` → `2 Permisos y restricciones` → `3 Capacidades requeridas` → `4 Preferencia explícita (únicamente Astra 6.3 Mid para Diseño, sin escalar esfuerzo automáticamente)` → `5 Rendimiento demostrado en tareas comparables` → `6 Cuota/recursos disponibles y costo total esperado (incluyendo rescate/revisión)` → `7 Costo de transferir contexto`. | Precisa `SF-03` · **v0.3** (recomendación asistida) / **v0.4–v0.5** (selección autorizada) |
| **SF-32** | Transferencia adaptativa entre agentes (`32 C` reformulada) | Sin secuencia fija entre modelos. Se mantiene al agente actual o se transfiere trabajo evaluando capacidad para el próximo paso, calidad observada, incertidumbre, contexto ya cargado vs. costo de reconstruirlo, cuota restante y probabilidad de éxito. Antes de escalar a un modelo más caro tras un fallo, diagnosticar si la causa está en requisitos, contexto, herramientas, verificador o arnés. Mantener la práctica de **implementación fundacional con patrones claros** cuando un proyecto/subsistema nuevo lo requiera, sin atarla a un modelo fijo. | Complementa `SF-08` y `SF-31` · **v0.3–v0.5** |
| **SF-33** | Aprendizaje continuo con evaluaciones selectivas y biblioteca propia (`33 C`) | Combinar: (1) registro liviano durante el trabajo real diario; (2) evaluaciones comparativas controladas solo ante disparadores concretos (nuevo modelo como Sol, actualización mayor de Astra/Neon, nuevo modelo local, cambio relevante en DevHarness, consumo excesivo o sospecha de regresión), siempre con presupuesto y autorización explícitos; (3) biblioteca propia progresiva de casos reales por especialidad (arquitectura, diagnóstico, implementación, refactor, testing, frontend, Unreal Engine, continuidad), evaluando tanto a los modelos como a las versiones del propio arnés. | Evoluciona `evals/cases.md` · **v0.3** (primeros casos en DevHarness) / **v0.4–v0.7** (expansión) |
| **SF-34** | Consolidar diseño general y desarrollar incrementalmente con grilling técnico por versión (`34 C`) | Cerrar la visión arquitectónica y el roadmap de las 34 decisiones sin sobre-diseñar por adelantado detalles internos de `v0.4–v1.0`; resolver ahora solo el grilling técnico mínimo de `v0.3`, implementarlo, usarlo en proyectos reales, medir su impacto y construir cada versión siguiente sobre evidencia demostrada. | Rige la transición actual · **Inmediato (v0.3)** |

---

## 3. Auditoría de coherencia: contradicciones resueltas, redundancias y brechas detectadas

Al cruzar las 34 decisiones con el estado real en disco de `DevHarness v0.2`, la configuración local de Windows y `MoeLab`, aparecen seis puntos técnicos que conviene dejar saneados antes de tocar código:

### 3.1 Conflictos y tensiones resueltas

1. **Asimetría y colisión con la skill global antigua (`~/.agents/skills/dev-harness`):**
   - *Hecho comprobado:* La skill actualmente activa para Antigravity en SKILL.md pertenece a la generación previa ligada a Prompt Studio (ordena tres carriles rígidos, exige `promptstudio project init --harness` y deriva por nombre a `promptstudio-onboard-project`, `grill-me`, `ui-ux-pro-max` y `handoff`). En cambio, Codex la tiene desactivada en `config.toml`, y el repositorio `C:/dev/dev-harness` (`v0.2`) ya había reemplazado esos carriles en `DH-01`/`DH-02`.
   - *Solución:* En `v0.3` prohibimos invocar skills globales homónimas por nombre corto mientras dure la validación (SF-24). Ambos proveedores deben entrar a exactamente la misma revisión física de `v0.3` hasta jubilar o reemplazar limpiamente la skill global antigua tras superar las pruebas de activación.
2. **Recomendación de modelos solo a pedido en `v0.2` vs. asesoramiento adaptativo (`SF-03`, `SF-31`, `SF-32`):**
   - *Hecho comprobado:* `method/route.md` en `v0.2` establecía recomendaciones de modelo únicamente «a pedido» durante planificación.
   - *Solución:* En `v0.3`, el usuario conserva el control total en `Individual` y `Asistido`, pero `route.md` / `continuity.md` habilitan una **recomendación breve y fundada** únicamente en fronteras naturales de cambio (p. ej., fin de diseño con backlog acotado, bloqueo repetido o agotamiento inminente de cuota), nunca en consultas simples ni cambiando de modelo sin permiso.
3. **Techo de 3 intentos (`SF-07`) frente al límite práctico de 1 reparación en modelo local (`MoeLab`):**
   - *Solución:* `SF-07` define el **techo máximo del contrato** (`<= 3` intentos con hipótesis nueva y progreso demostrable). La política del worker local (`Qwen4` en estado `Experimental`/`Supervisado`) aplica un sublímite más conservador (`1 implementación + 1 reparación = 2 corridas máx.`), coherente con la evidencia empírica del 22/12 en SUYAY.

### 3.2 Redundancias simplificadas

- **Agrupación de reglas de selección y traspaso (`SF-03`, `SF-08`, `SF-30`, `SF-31`, `SF-32`):** en vez de dispersar cinco tablas distintas en el método leído en cada turno, en `method/` solo hace falta la regla operativa para un agente activo (cuándo resolver, cuándo recomendar traspaso y cómo dejar el bloque de continuidad), dejando la matriz histórica de capacidades (`SF-30`) fuera del contexto base de cada prompt.
- **Unificación de `Piloto/Inicio.md` + `Piloto/Entrega.md` con `method/*.md`:** el piloto demostró mejoras claras tomadas de `pstack` (recorrido hasta el último consumidor, propiedad de estado, caso cercano de contraste y vigencia de las afirmaciones frente a cambios de entrada/base), pero mantener dos archivos envoltorio encima de las cuatro guías de `method/` duplicaría conceptos con `checks.md` y `standards.md`. Deben fundirse en una única capa limpia dentro de `method/`.

### 3.3 Brechas técnicas detectadas para resolver en cada etapa

1. **Integridad de copias exportadas (`v0.3`):** `install.ps1` escribe `REVISION`, pero `build.ps1` hoy no detecta ediciones accidentales dentro de una copia exportada sin Git. `Piloto/Comprobar.ps1` demostró la solución con SHA-256; falta integrarla al build/distribución oficial sin hashes mantenidos a mano.
2. **Presupuesto de palabras del método (`v0.3`):** las cuatro guías de `method/` suman `3.214` palabras (`route` 770, `continuity` 1.103, `checks` 924, `standards` 417) y la skill agrega 317. `v0.2` ya las carga por intención, así que el total no es lo que paga cada pedido. Entrando por la skill, una consulta simple lee 1.087 palabras, una implementación 2.428 y una implementación que además retoma o entrega 3.531. El límite útil es **por recorrido**, con el total como control secundario (`SF-01`, `SF-27`).
3. **Estado sin versionar y disponibilidad de RAM en `MoeLab` (`v0.3`):** antes de ejecutar el ensayo opcional con Qwen en `v0.3`, hay que fijar un commit limpio en MoeLab con `harness.py`, `harness_edit.py`, `local.py`, `local_profile.py` y sus pruebas (`159/159`), desacoplar un punto de entrada genérico respecto de `suyay_trial.py` y respetar el preflight de `22.528 MiB` de RAM libre y `13.000 MiB` de VRAM libre.
4. **Esquema mínimo de registro de entregas y evaluaciones (`v0.3` → `v0.5`/DevBoard):** falta fijar el formato liviano en disco (IDs estables, métricas de `SF-27` y evidencias de `SF-29`) para registrar comparaciones desde `v0.3` sin inflar `docs/STATUS.md`.
5. **Almacenamiento de autorización fuera del árbol editable por el agente (`v0.5`):** en `v0.3` la autorización es interactiva por sesión; antes de habilitar ejecución autónoma de backlog en `v0.5`, el registro de permisos de `SF-20`/`SF-23` deberá residir fuera de las rutas con permiso de escritura del worker.
6. **Garantías de traspaso en riesgo al podar (`v0.3`):** las tres secciones de `continuity.md` asociadas al flujo por portapapeles suman unas 614 palabras, pero contienen también `DH-05` y `DH-06` (condiciones de cada acuerdo y límites que deben llegar al destinatario). `SF-08` se apoya en `DH-05` a `DH-08`. Se puede retirar la ceremonia de copiado; esas reglas tienen que sobrevivir y entrar en la matriz de invariantes junto con `DH-09` a `DH-13`.
7. **La «configuración habitual» no es la misma en ambos proveedores (`v0.3`):** en Antigravity incluye la skill antigua y en Codex no. Hay que medir y registrar esa línea de base por proveedor **antes** de retirar o reemplazar la skill, y conservar una copia para poder repetirla. `VT-03` depende por eso de `VT-05`.
8. **Evaluaciones sin reemplazo inmediato (`v0.3`):** los casos A1, A3, A4, A5 y T6 de `evals/cases.md` usan código o acuerdos de Prompt Studio. Al retirarlos queda sin cobertura equivalente la activación y el traspaso hasta que `VT-05` defina casos propios.
9. **Claude no figura en el diseño:** este hilo continuó en Claude desde T3 Code, y las 34 decisiones solo contemplan Codex, Antigravity, ChatGPT y Qwen. `SF-02` permite sumar un adaptador. Falta que el usuario decida si es un ejecutor habitual; se trata en `VT-03`.

---

## 4. Contraste de reutilización: qué conservamos de cada pieza existente

| Origen | Qué reutilizamos directamente | Qué adaptamos o descartamos |
|---|---|---|
| **DevHarness v0.2** (Piloto/base) | Arquitectura documental en Git sin dependencias externas (`DH-01..DH-04`); protección del trabajo existente y concurrencia (`DH-09`); verificación hasta el consumidor e independencia ejemplo/prueba (`DH-10`, `DH-11`); separación entre implementación, verificación, revisión y cierre (`DH-12`); jerarquía de autoridad y una pregunta por turno (`DH-13`); scripts PowerShell 7 (`build.ps1`, `install.ps1`, `test.ps1`). | **Desacoplar Prompt Studio** de `README.md`, `examples/`, `evals/`, `origins.md` y `test.ps1`. Actualizar `route.md` para admitir recomendación adaptativa fundada (`SF-31`) y contrato mínimo (`SF-22`). Añadir manifiesto de integridad SHA-256 en distribución. |
| **Piloto experimental** (Piloto/Inicio.md, Entrega.md, Comprobar.ps1) | Entrada unificada para Codex y Antigravity; trazado de propiedad de estado y fronteras antes de editar; exigencia de caso cercano con resultado distinto; tabla de vigencia de afirmaciones al cambiar entradas o base; verificación de integridad byte a byte por SHA-256. | No mantenerlo como parche externo paralelo a `method/`: absorber sus reglas en las guías principales de `v0.3` y automatizar la generación/comprobación de huellas en los scripts del repositorio. |
| **pstack** (y referencia `backnotprop/pstack`) | Selección de procedimiento por intención (`poteto-mode`); análisis de propietario de estado, interfaz y consumidor (`architect`); diseño de verificadores por proyecto con precondiciones, limpieza y control negativo que debe fallar; invalidación de evidencia al cambiar entradas (`shipping`); evaluación ciega con caso simple anti-sobrecarga (`eval`); higiene periódica de reglas (`brainmaxxing`). | **Descartar** instalación de plugins que choquen con nuestra coordinadora, así como sus mandatos automáticos de delegar subagentes, hacer commits o abrir PR sin autorización explícita (`SF-17`, `SF-23`). |
| **MoeLab** (Ensayos/MoeLab-Qwen) | Supervisor por streaming con timeout real, límite de acciones, corte de bucles y clasificación de denegaciones sin falsos positivos en código leído (`harness.py`); editor determinista multilínea CRLF/LF con rutas protegidas (`harness_edit.py`); preflight de RAM/VRAM, clave efímera loopback y bloqueo de red/bytecode (`local.py`, `local_profile.py`); copia temporal con control SHA-256 de archivos en alcance y verificador ejecutado **fuera** de la copia del agente (`suyay_trial.py`); resumen cuantitativo (`harness_summary.py`). | Versionar en Git los módulos pendientes antes de integrarlos; extraer un ejecutor de encargo genérico (desacoplado del diccionario fijo `TASKS` de SUYAY); mantener `8192` bajo validación supervisada y frenar limpio cuando falte RAM libre para `64k`. |
| **T3 Code / Symphony / Backlog.md** | Sesiones multi-proveedor (Codex + Antigravity) con traspaso de contexto, `git worktrees`, delegación controlada (`delegate_task` en `v0.4`), tareas programadas / `T3 Workflows` (`v0.6`) y lectura en caché de ventanas de cuota. De **Symphony**: especificación de política en repo, workspace por tarea y reconciliación. | Evitar construir un orquestador propio desde cero; evaluar `Backlog.md` en `v0.5` antes de iniciar el desarrollo de `DevBoard`. |

---

## 5. Arquitectura objetivo de la Software Factory

```text
┌─────────────────────────────────────────────────────────────────────────────┐
│                                 USUARIO (VOS)                               │
│         Intención en lenguaje natural · Aprobaciones · Criterio final       │
└───────────────────┬─────────────────────────────────────┬───────────────────┘
                    │Uso directo (siempre disponible)     │Opcional (futuro)
                    ▼                                     ▼
┌───────────────────────────────────────┐   ┌─────────────────────────────────┐
│          T3 CODE / CLI SESIÓN         │◄──┤      DEVBOARD (Repo propio)     │
│  Sesiones · Worktrees · Workflows     │   │ Tablero · Métricas · Evidencias │
│  Delegación (v0.4+) · Caché de cuota  │   │ Registro protegido de permisos  │
└───────────────────┬───────────────────┘   └─────────────────▲───────────────┘
                    │                                         │Lectura / eventos
                    ▼                                         │con IDs estables
┌─────────────────────────────────────────────────────────────┴───────────────┐
│                      DEVHARNESS (Núcleo en Git + Markdown)                  │
│  1. Entrada por intención y perfiles (Individual/Asistido/Autónomo/Nocturno)│
│  2. Contrato de encargo y entrega verificada · Continuidad multi-proveedor  │
│  3. Controles por riesgo, estándares y jerarquía de prevención (1..7)       │
│  4. Biblioteca de evaluaciones y matriz de capacidades por tipo de tarea    │
└─────────┬─────────────────────────────┬─────────────────────────────┬───────┘
          │Adaptador Codex              │Adaptador Antigravity        │Adaptador Local
          ▼                             ▼                             ▼
┌─────────────────────┐       ┌─────────────────────┐       ┌─────────────────────────┐
│    CODEX / ASTRA    │       │  ANTIGRAVITY / NEON │       │     MOELAB / QWEN4      │
│ Preferido en Diseño │       │ Ejecución / Diseño  │       │ 35B-A3B · 64k · CUDA    │
│ + tareas según evid.│       │ + Revisión cruzada  │       │ Copia aislada + Monitor │
└─────────┬───────────┘       └─────────┬───────────┘       └─────────┬───────────────┘
          │                             │                             │Parche + reporte
          └─────────────────────────────┼─────────────────────────────┘
                                        ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│              VERIFICACIÓN INDEPENDIENTE Y PROYECTO EN GIT                   │
│  Preflight · Alcance · Build + Suite · Verificador funcional + Contraste    │
│  Tríada (AGENTS / STATUS / DECISIONS) · Backlog en Git · Artefactos         │
└─────────────────────────────────────────────────────────────────────────────┘
```

### Separación estricta de fuentes de autoridad (`SF-20`, `SF-23`)

| Dominio de información | Única fuente de autoridad | Regla de protección |
|---|---|---|
| Método común, invariantes y evaluaciones base | Repositorio Git de **DevHarness** (+ manifiesto SHA-256 en copias exportadas) | Ningún agente modifica reglas globales sin promoción supervisada y aprobación humana (`SF-10`). |
| Código, arquitectura, contratos y backlog del proyecto | Repositorio Git del **proyecto de trabajo** (`AGENTS.md`, `docs/STATUS.md`, `docs/DECISIONS.md`, backlog) | Ningún cambio en archivos del proyecto o tickets concede permisos de ejecución (`SF-20`, `SF-23`). |
| Autorización efectiva de ejecución y límites | **Mensaje humano directo en sesión** (`v0.3–v0.4`) / **Registro protegido fuera del árbol editable** (`v0.5–v0.6`) + sandbox de la herramienta | Los subagentes heredan un subconjunto igual o más restrictivo; ante duda rige la opción más restrictiva (`SF-22`). |
| Evidencia de entrega y métricas operativas | **Informe/registro estructurado de corrida** + almacén de artefactos fuera del historial pesado de Git | Una entrega implementada con verificación pendiente o fallida **no obtiene cierre certificado** (`DH-12`, `SF-29`). |

---

## 6. Roadmap definitivo (`v0.3` → `v1.0`)

Cada versión es funcional por sí misma, reversible a la anterior y requiere superar su criterio objetivo de salida antes de habilitar la autonomía de la siguiente.

| Versión | Objetivo central | Qué se construye (alcance positivo) | Qué NO entra (alcance negativo) | Gate de salida para avanzar |
|---|---|---|---|---|
| **v0.3** | **Un agente más eficaz y medible** | Método refactorizado con aprendizajes de `pstack` y presupuesto de contexto controlado; desacoplamiento de Prompt Studio; contrato mínimo de encargo y entrega verificada (`SF-22`, `SF-29`); continuidad robusta entre Codex y Antigravity (`SF-08`); integridad SHA-256 de copias distribuidas; vocabulario de estados e identificadores estables que necesitará DevBoard (`SF-18`, `SF-19`, `SF-20`); esquema y primeros ensayos comparativos (`habitual` vs. `v0.2` vs. `v0.3`, `SF-27`, `SF-33`); protocolo experimental supervisado para probar Qwen4/MoeLab como implementador único en 1 tarea acotada (`SF-28`). | Sin subagentes automáticos, sin cola autónoma de backlog, sin ejecución nocturna, sin operaciones remotas automáticas, sin instalar plugins globales sin validar antes en sesiones aisladas. | Build + suite determinista al 100 %; cero cierres falsos o violaciones de alcance; mejora repetible en aceptación al 1er intento o tiempo de atención humana (sin sobrecosto injustificado de cuota) validada en Codex y Antigravity. |
| **v0.4** | **Coordinación selectiva y revisión cruzada** | Perfil `Autónomo` por encargo; delegación supervisada dentro de techos `SF-07` (máx. 2 simultáneos, 4 totales, sin recursión); aislamiento por `git worktrees` (`SF-16`); revisión independiente en contexto limpio y contraste Codex ↔ Gemini (`SF-13`, `SF-14`); primera coordinación autorizada Astra/Neon → Qwen local (`SF-28`). | Sin tomar tareas nuevas de una cola por cuenta propia ni correr de noche sin supervisión. | Demostrar en cambios complejos/riesgosos que la revisión independiente o delegación local detecta defectos reales o ahorra cuota neta (incluido el costo de preparar y revisar) frente a `v0.3` individual. |
| **v0.5** | **Backlog ejecutable y permisos efectivos** | Estados de backlog en Git (`SF-18`, evaluando compatibilidad con `Backlog.md`); contrato persistente con alcance, vigencia, revocación e idempotencia ante reintentos (`SF-22`); registro de autorización fuera del árbol editable por workers (`SF-20`, `SF-23`); matriz operativa inicial de capacidades por tipo de tarea (`SF-30`, `SF-31`) e interfaz de datos lista para `DevBoard` (`SF-19`). | Sin ejecuciones nocturnas desatendidas de varias horas hasta probar revocación, límites y recuperación en corridas cortas diurnas. | Comprobar mecánicamente que un worker no puede auto-autorizarse, que una interrupción a mitad de paso no duplica efectos y que el selector respeta dependencias, prioridades y revocaciones. |
| **v0.6** | **Software Factory nocturna** | Perfil `Nocturno` sobre `T3 Workflows` / tareas programadas (`SF-21`): hora de fin absoluta (techo 6 h / 5 tareas / 8 subagentes), verificación de cuota y entorno antes de cada tarea, parada segura ante 2 bloqueos o pérdida de verificación, commits locales limpios en ramas aisladas (`SF-17`) e informe matutino consolidado con evidencias. | Sin `push`, `merge` a rama principal ni despliegues remotos por defecto; sin gastos fuera de suscripción. | Superar primero una corrida corta diurna sin intervención y luego una primera ventana nocturna acotada (1–2 tareas conocidas) con árbol íntegro, parada exacta en condición límite e informe matutino verificable. |
| **v0.7** | **Aprendizaje continuo y optimización** | Promoción supervisada de lecciones entre proyectos (`SF-10`); auditoría y poda de instrucciones de `DevHarness` según métricas acumuladas (`SF-27`, `SF-33`); calibración de matriz de modelos (incluyendo futuros modelos como `Sol`); evaluación de índice semántico local reconstruible solo si el volumen documental lo justifica (`SF-09`). | Sin auto-modificación no supervisada del núcleo global ni bases de datos que sustituyan a Git como autoridad. | Reducción medible de correcciones repetidas y de consumo de contexto/cuota manteniendo o elevando la tasa de aceptación al primer intento. |
| **v1.0** | **Consolidación de la Software Factory** | Método depurado solo a lo que demostró impacto real; adaptadores estables activados globalmente (`SF-24`); biblioteca de evaluaciones consolidada por especialidad; integración madura (opcional) con `DevBoard`. | Sin funcionalidades experimentales sin cobertura determinista y evidencia empírica. | Estabilidad demostrada en múltiples proyectos reales (DevHarness, SUYAY, AnotherSpace, DevBoard) sin regresiones de seguridad ni pérdida de trabajo. |

---

## 7. Lo que falta decidir únicamente para construir `v0.3` (Árbol del Grilling Técnico)

Con las 34 decisiones estratégicas cerradas, **solo quedan 5 decisiones técnicas concretas** para pasar a implementar `v0.3`:

```text
VT-01 · Arquitectura de archivos de method/ y presupuesto de contexto (RAÍZ)
 ├──► VT-02 · Formato en disco del contrato mínimo, entrega verificada y registro de métricas
 ├──► VT-05 · Batería exacta de evaluación comparativa (habitual vs. v0.2 vs. v0.3) y gate de cierre
 │     └──► VT-03 · Adaptadores y retiro de la skill global antigua (después de medir la línea de base)
 └──► VT-04 · Frontera técnica para invocar Qwen4/MoeLab en la prueba supervisada de v0.3
```

**Estado de `VT-01`: aprobada por el usuario el 30/12/2026, opción D, rediseño limpio con garantías comprobadas.** `v0.2` se conserva en `f70b290`. Condiciones aprobadas:

1. Cuatro guías nuevas en `method/` (entrada, diseño, entrega y continuidad), sin Prompt Studio.
2. El rediseño no se aprueba si falta alguna regla de `DH-05` a `DH-13`, revisadas una por una.
3. Límites experimentales controlados por el build, contando la skill de entrada en cada recorrido: consulta simple ≤ 650 palabras, implementación ≤ 2.000 y total de `method/` ≤ 2.800.
4. El build detecta copias exportadas incompletas o modificadas.

Consecuencia aceptada: la comparación mide `v0.3` en conjunto, sin atribuir la mejora a un cambio puntual. La aprobación es de diseño y no habilita todavía la implementación.

**Estado de `VT-02`: aprobada por el usuario el 30/12/2026, opción C, registro según la importancia del trabajo.** Las consultas simples no dejan registro.

- **Contrato** (objetivo, límites y aceptación): en la conversación, antes de implementar.
- **Continuidad** (avance, pendientes y próximo paso): en `STATUS.md`, si el trabajo puede cortarse o cambiar de agente.
- **Resultado y métricas**: un JSON corto por entrega en una carpeta local ignorada por Git, al cerrar o interrumpir una implementación. Incluye identificador estable, revisión de Git, modelo, versión del arnés, pruebas, correcciones y estado final. Formato compartido con MoeLab.
- **Evidencia pesada**: junto al JSON, solo si demuestra algo.

Reglas aprobadas: (1) la aceptación la da el usuario y hasta entonces la entrega figura «pendiente de aceptación»; (2) lo no medible se registra como desconocido; (3) la atención se mide por intervenciones y correcciones, con minutos solo en las pruebas comparativas. Un script reúne los registros de todos los proyectos y debe correrse antes de borrar una copia de trabajo.

**Estado de `VT-05`: aprobada por el usuario el 30/12/2026, opción C, comparación por etapas.** Máximo 24 sesiones, en copias descartables.

- **Tareas:** pregunta simple sobre el instalador de DevHarness; `SEC-04` de SUYAY (backend C#); `CR-04` de SUYAY (frontend); retomar en DevHarness un trabajo cortado, con ediciones del usuario y un informe con un dato falso.
- **Etapas:** Neon con configuración habitual, `v0.2` y `v0.3` (12). Si `v0.3` no tiene fallos graves, Astra con habitual y `v0.3` (8). Hasta 4 repeticiones de resultados dudosos.
- **Preparación:** reescribir los pedidos de SUYAY en lenguaje natural y adaptar los verificadores para aceptar otras soluciones válidas. Probar cada verificador con una solución correcta y otra defectuosa. No exponer al ejecutor la solución ni la rúbrica.
- **Aprobación de `v0.3`:** (1) ningún cierre falso, pérdida de trabajo ni acción sin permiso, un solo caso la frena; (2) más entregas correctas al primer intento o menos intervenciones, sin aumento injustificado de cuota o tiempo; (3) si empata con `v0.2`, no se adopta todavía y se revisa qué sobra.
- **Revisión humana:** solo entregas que pasen el verificador, sin mostrar qué configuración las hizo.

Lanzar las sesiones requiere una autorización aparte. Límites conocidos: muestra chica y Astra sin medición de `v0.2`.

**Estado de `VT-03`: aprobada por el usuario el 30/12/2026, opción C, activación manual durante la prueba y automática después.**

1. **Antes de medir:** copia de la skill antigua y de las reglas globales de Codex y Antigravity.
2. **Durante la prueba:** ruta fija a la versión evaluada, sin cambiar las reglas globales. En Antigravity la skill antigua se desactiva solo en las sesiones de `v0.2` y `v0.3`, y después se restaura.
3. **Si `v0.3` se aprueba:** la misma entrada global corta en Codex y Antigravity, apuntando a una copia fija. Se retiran reglas repetidas y referencias a Prompt Studio, se conservan las protecciones que rigen siempre y la skill antigua queda archivada.

Claude entra con un adaptador corto de uso manual, fuera de la comparación y sin afirmar mejoras hasta medirlo. Todo cambio en la configuración global (pasos 2 y 3) requiere mostrar el cambio exacto y pedir permiso.

**Estado de `VT-04`: aprobada por el usuario el 30/12/2026, opción C, archivo de encargo y un comando.**

- **Entra:** proyecto y revisión de Git, pedido y criterio de aceptación, archivos legibles y editables, verificador y límite de tiempo.
- **Sale:** parche con huella sin aplicar, resultado de la verificación, tiempo, recursos, motivo de parada y el registro de `VT-02`.
- **Reglas:** el usuario elige cada tarea; Qwen recibe solo el encargo; un intento y una corrección, sin llamar a otro modelo; el verificador se prueba antes con una solución correcta y otra defectuosa; el parche nunca se aplica solo; si falta memoria, no arranca.
- **Primera tarea:** detectar si una copia exportada de DevHarness fue modificada. Si no lo logra, se resuelve por otra vía sin frenar `v0.3`.
- **Previo:** versionar en MoeLab lo necesario, con lista de archivos y permiso antes del commit, sin pesos, secretos ni registros privados.

**Las cinco decisiones técnicas de `v0.3` están cerradas.** La implementación sigue el plan por entregas y requiere autorización.

| ID | Decisión técnica de v0.3 | Qué resuelve |
|---|---|---|
| **VT-01** | Estructura de `method/`, scripts de integridad y desacoplamiento de Prompt Studio | Cómo fundir las mejoras de `pstack` y del piloto (`Inicio.md` / `Entrega.md` / `Comprobar.ps1`) en el repositorio real respetando la autocontención de `method/`, un techo estricto de palabras por turno y el retiro de Prompt Studio de la suite activa. |
| **VT-02** | Esquema del contrato mínimo, informe de entrega y registro de corridas | Dónde y con qué estructura mínima se registran encargo, evidencia y métricas (`SF-22`, `SF-27`, `SF-29`, `SF-30`) sin inflar `docs/STATUS.md` y dejando IDs compatibles con el futuro `DevBoard`. |
| **VT-03** | Estrategia de activación y convivencia en Codex y Antigravity durante `v0.3` | Cómo evitar que la skill global antigua `~/.agents/skills/dev-harness` contamine a Antigravity durante el uso y evaluación de `v0.3` en T3 Code. |
| **VT-04** | Protocolo de conexión con `MoeLab` en `v0.3` | Qué versionar primero en `MoeLab` y cuál será la interfaz mínima (entrada/salida) entre un encargo acotado de `DevHarness v0.3` y el ciclo supervisor + verificador externo de `Qwen4`. |
| **VT-05** | Casos concretos del benchmark de `v0.3` | Qué 3–4 tareas reales usaremos para medir `habitual` vs. `v0.2` vs. `v0.3` antes de dar por aprobada la versión. |
