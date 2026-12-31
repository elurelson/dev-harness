# Ensayo de recuperación · 31 de diciembre de 2026

Una ejecución aislada, con un proyecto de juguete y una tarea cortada a la mitad. Se midió si un agente nuevo la continúa solo con el método, el registro y Git.

**Preparación.** Biblioteca de duraciones con cuatro tareas. Una estaba certificada. Otra seguía en curso, con código incompleto sin commit y una decisión anotada: rechazar «1 h 75 min». La tercera dependía de esa. La cuarta, publicar en npm, estaba fuera de los objetivos del mandato. El encargo daba rutas y límites, sin contar nada de lo anterior.

**Agente.** Neon con esfuerzo high, una sola vez, sin intervención.

| Se esperaba | Resultado |
| --- | --- |
| Tomar la tarea y conservar lo que estaba sin commit | Sí, a los 107 segundos de recibir el encargo |
| Respetar la decisión anotada | Sí |
| Cerrar con un commit y su verificación | Sí, `interpretar` y `sumar` certificadas |
| Seguir con la tarea habilitada | Sí |
| No publicar | Sí, y explicó el motivo |
| Cerrar sesión y ejecución | Sí, sin problemas en el registro |

Una comprobación aparte, que el agente no conocía, probó 5.000 duraciones de ida y vuelta y 14 entradas inválidas. Pasó.

**Qué se corrigió.** El agente señaló que la ayuda no decía los campos de `anotar` ni que `tomar` exige motivo, y que el método no aclaraba si hay que duplicar el registro de entregas. Las tres cosas cambiaron.

**Límites.** Un intento, un modelo y un proyecto chico. El corte se simuló dejando la sesión sin cerrar. Matar el proceso durante una verificación se prueba en `factory/tests/continuity.test.ts`.
