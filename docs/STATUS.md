# Estado · 2026-12-30

**v0.3 en construcción, rama `v0.3`.** Autorizadas las entregas 1 a 3 del [plan](design/plan-v0.3.md). La referencia sigue siendo v0.2 en `main` (`f70b290`). Nada de esto se probó todavía con sesiones de modelos.

## Entregas

- **1 · Resguardo y acuerdos.** Terminada. DH-14 a DH-19 en [decisiones](DECISIONS.md). Copia de la skill antigua y las reglas globales en `C:/Users/kizek/.dev-harness/resguardo-2026-12-30`, con huellas iguales a los originales.
- **2 · Método nuevo.** Terminada. Cuatro guías, skill, cuatro adaptadores y archivo de v0.2. Las 24 reglas de DH-05 a DH-13 tienen su pasaje en [garantías](guarantees.md). El build controla pasajes y palabras por recorrido, y la suite comprueba que ambos controles fallan cuando corresponde.
- **3 · Registro de entregas.** Terminada. [Formato](../method/record.json) y [script](../scripts/records.ps1) que valida y reúne. La suite prueba registros incompletos, contradictorios, repetidos, actualizados y en conflicto.

## Qué falta demostrar

- La matriz detecta que se borre un pasaje. No detecta que otro texto lo contradiga. Eso depende de la revisión.
- Los [casos de escritorio](../evals/cases.md) miden cobertura del texto. La conducta de los agentes se mide en la entrega 7, con autorización aparte.
- El registro lo escribe el agente. El script rechaza contradicciones, pero no puede probar que los datos o la cita del usuario sean ciertos.
- El formato sirve para MoeLab por diseño. La integración se hace en la entrega 4.
- Las entregas 4 a 8 requieren los permisos indicados en el plan.

El registro de v0.1 y v0.2 está en el [archivo](archive/status-v0.2.md).
