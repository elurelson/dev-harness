# Plan de implementación de DevHarness v0.3

> Copia versionada del 30/12/2026. El usuario autorizó ese día las entregas 1 a 3. Las demás conservan su permiso propio. El avance está en STATUS.

**30 de diciembre de 2026 · Propuesto, sin autorización para ejecutar**

Aplica las decisiones `VT-01` a `VT-05` de la consolidación. Base: `C:/dev/dev-harness`, rama `main`, revisión `f70b290`, sin cambios locales al 30/12/2026.

Cada entrega termina con build y suite completa en verde, revisión propia del diff y un commit local si está autorizado. Ninguna incluye push.

## Entregas

| N.º | Entrega | Terminada cuando | Permiso |
|---|---|---|---|
| 1 | **Resguardo y acuerdos.** Copia de la skill antigua y de las reglas globales fuera de Git. Rama `v0.3`. Diseño y decisiones incorporados al repositorio, porque hoy viven en una carpeta temporal. | Las copias coinciden por huella con los originales y `docs/DECISIONS.md` recoge los acuerdos sin alterar DH-01 a DH-13. | Bloque A |
| 2 | **Método nuevo.** Guías de entrada, diseño, entrega y continuidad. Skill de entrada y adaptadores de Codex, Antigravity, ChatGPT y Claude. Prompt Studio y antecedentes a `docs/archive/`. Límites de palabras por recorrido en el build. | Las 24 reglas de DH-05 a DH-13 tienen su pasaje en una matriz revisada una por una. El build pasa y falla a propósito al superar un límite. | Bloque A |
| 3 | **Registro de entregas.** Formato JSON y script que reúne los registros de todos los proyectos. | Acepta un registro válido, rechaza uno incompleto, conserva «desconocido» sin convertirlo en cero y no duplica al correr dos veces. | Bloque A |
| 4 | **Encargo para Qwen.** Versionar lo necesario en MoeLab y agregar el comando que recibe un archivo de encargo. | Las 159 pruebas siguen en verde. Un encargo sobre un proyecto distinto de SUYAY se valida sin cargar el modelo. | B, antes del commit en MoeLab |
| 5 | **Copias modificadas.** Verificador del encargo y primer intento con Qwen. Si no lo resuelve, se implementa por otra vía. | Acepta una copia intacta, detecta un archivo editado y uno faltante, y conserva las ediciones. | C, antes de cargar Qwen |
| 6 | **Preparar la comparación.** Los cuatro pedidos en lenguaje natural, sus copias base y sus verificadores. | Cada verificador acepta una solución correcta, incluso escrita de otra forma, y rechaza una defectuosa. | Se pide al llegar |
| 7 | **Comparación por etapas.** Hasta 24 sesiones. | Se aplican los tres criterios de `VT-05`. | D, antes de gastar cuota |
| 8 | **Activación.** Entrada global corta y retiro de la skill antigua, solo si v0.3 se aprueba. | Una sesión nueva en Codex y otra en Antigravity cargan la versión fija, sin coordinadoras duplicadas. | E, con los cambios exactos a la vista |

## Orden

Las entregas 1 a 3 solo escriben en DevHarness y en la carpeta de resguardo. La 5 depende de la 4. La 6 puede avanzar sin Qwen. La 7 necesita las entregas 2, 3, 5 y 6. Si la 4 se traba, la detección de copias modificadas se implementa sin Qwen y el resto continúa.

## Permiso del bloque A

- **Incluye:** crear la rama local `v0.3`, modificar archivos de DevHarness, hacer commits locales por entrega y copiar la skill antigua y las reglas globales a `C:/Users/kizek/.dev-harness/resguardo-2026-12-30`.
- **Excluye:** push, cambios en `main`, cambios en la configuración global, MoeLab, SUYAY, sesiones con otros modelos y delegación.

## Vuelta atrás

`main` queda en `f70b290` hasta que v0.3 se apruebe. Para abandonar, basta con volver a esa rama. Las copias de resguardo permiten restaurar la configuración global.
