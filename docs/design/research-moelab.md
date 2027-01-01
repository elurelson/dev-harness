# Qwen como implementador local de DevHarness

> Investigación del 30/12/2026, anterior a la aprobación de la decisión 28 y del encargo por archivo. Donde haya diferencias, rige DECISIONS.

**30 de diciembre de 2026 · Revisión de Codex Desktop, T3 Code y MoeLab**

En la revisión de DevHarness y el diseño original quedaron los antecedentes. En esta conversación se aprobaron la entrega incremental (26 C) y medir trabajo aceptado por cuota y tiempo de atención, manteniendo calidad y permisos (27 C). La propuesta 28 sigue abierta. Este informe está fuera de los repositorios y no habilita delegación, pruebas con modelos ni cambios de configuración.

**Recomiendo probar Qwen como único implementador elegido por vos para una tarea acotada en v0.3.** Dejaría la coordinación con Astra o Neon para v0.4, condicionada al resultado. El componente reutilizable de MoeLab es el ciclo que produce un parche comprobable. Su lanzador interactivo por sí solo no resuelve la asignación de trabajo.

## Qué venías construyendo

- **Codex Desktop, 18–23 de diciembre.** El trabajo pasó de evaluar inferencia y memoria a probar sesiones de programación, herramientas de edición, límites y corrección. El 22 planteaste explícitamente que Qwen implementara junto a Astra y Neon para cuidar la cuota. Pediste probarlo sobre SUYAY y estudiar el presupuesto de razonamiento. El historial también identifica un falso positivo al leer código C# que mencionaba una excepción de acceso.
- **T3 Code.** Qwen 4 MoE en llama.cpp y Integrar MoeLab, Qwen y Gentle Shell tratan el motor y las rutas de integración. Conectar Pi o un enrutador quedó en propuesta. Gasto de tokens en Gentle Shell aporta la pregunta económica que falta medir, cuánto cuesta volver a pasar contexto al delegar.
- **Evidencia de programación.** Continuar trabajo pendiente y Completar tarea iniciada reconstruyen las pruebas previas. 01a29b88-98f9-7481-b6d3-346a2bda3538 Terminé lo qu... cubre el arnés para TypeScript y C#. 01a29f27-4f40-7680-9c58-e4478aad35a8 Seguimos esa... cierra la comparación de presupuestos y corrige los controles. Investigar tres vías exploró DeepSeek. El estado local de MoeLab conserva Qwen4 como perfil activo.
- **Lo pendiente.** El ADR 064 deja abierta la posibilidad de ofrecer 8192 en el lanzador y comprobarlo bajo supervisión. Es una decisión separada de incorporar un ejecutor local a la fábrica.

## Qué dice la evidencia del 22 de diciembre

Recalculé los resultados de 28 informes individuales y comprobé que los 16 parches con huella registrada aún coincidían con ella. La batería inicial incluye 20 ejecuciones. De esas uso las 12 de SUYAY. Para Python uso las 8 de la repetición limpia. Así cada fila compara los mismos casos de su grupo. El presupuesto limita cada generación, no la sesión completa.

| Tareas | Presupuesto | Al primer intento | Tras una corrección adicional | Total que pasó | Tiempo de la tanda | Minutos por éxito |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Python, un archivo | 4096 | 4 | 0 | 4/4 | 11,1 min | 2,76 |
| Python, un archivo | 8192 | 4 | 0 | 4/4 | 11,6 min | 2,90 |
| SUYAY, TypeScript y C# | 4096 | 2 | 0 | 2/6 | 32,4 min | 16,18 |
| SUYAY, TypeScript y C# | 8192 | 2 | 2 | 4/6 | 53,0 min | 13,25 |

Los minutos por éxito incluyen los intentos fallidos. En SUYAY, 8192 consumió un 64 % más de tiempo total y cerca de un 18 % menos por solución que pasó las pruebas. Mejoró el resultado final de la tanda sin aumentar los aciertos iniciales. Hubo variación entre tareas. `cr01a` pasó con 4096 y quedó pendiente con 8192. En la tanda de 8192, `sec03a` y `sec04` pasaron después de corregir. No se probó cambiar de 4096 a 8192 a mitad de una tarea.

**Por qué descarto el 2/10 frente a 6/10 original.** Los archivos de caché de Python provocaron cinco falsos fallos de alcance. Al suprimir la generación de bytecode y mantener el control de archivos, ambos presupuestos resolvieron las cuatro tareas. En C#, el reloj de prueba podía bloquear el constructor. La revisión independiente confirmó el parche de `sec03a` y siguió detectando dos implementaciones defectuosas. Antes de atribuir un fallo al modelo hay que probar el verificador con una solución válida y otra defectuosa.

La muestra es chica y los ejercicios estaban preparados. Pasar el verificador produce un candidato para revisión. No hay evidencia de integración en producción, aceptación humana, ahorro neto frente a Astra o Neon ni ventaja en proyectos arbitrarios. Los partes registran cero llamadas a API de pago durante esas ejecuciones. Falta contar la cuota consumida al preparar la tarea, revisarla y rescatarla cuando falle.

## Qué quedó instalado y qué falta

- En Windows siguen presentes los dos fragmentos del modelo **Qwen4-35B-A3B UD-Q4_K_M** con los tamaños esperados. La inspección de llama.cpp b13368 detectó la RTX 5070 Ti y las opciones previstas. El lanzador permite 1024 por defecto y 4096 a pedido en 64k. 8192 está en el circuito experimental. El perfil aísla la configuración de Codex. No asumir aislamiento completo de red por ese solo hecho.
- El chequeo de recursos encontró **18 579 MiB de RAM libre de 22 528 requeridos** y 13 495 MiB de VRAM de 13 000 requeridos. Faltaban 3949 MiB de RAM en esa medición. Conservar el límite y posponer el trabajo si persiste. La guía local documenta Codex CLI 0.179.0. Está instalada la 0.180.0 y falta una prueba de extremo a extremo con esa combinación.
- En la copia de trabajo de MoeLab, rama `codex/jepa`, el commit `680831e` no incluye todo lo probado. El lanzador, el supervisor, el editor y el ensayo de SUYAY figuran entre los archivos pendientes de versionar. Antes de depender de ellos, fijar una versión reproducible con sus pruebas y los datos mínimos necesarios, excluyendo pesos, secretos y registros privados.
- **Verificación de hoy sin inferencia.** Compilación Python y comprobación de sintaxis de los scripts CommonJS en copia aislada. Esa copia carecía de datos históricos y del motor, por lo que cinco pruebas dieron error y dos se omitieron. Con los datos y el motor originales, 159 de 159 pruebas pasaron. También se verificó el motor en modo inspección. No se cargó Qwen, no se cambió el presupuesto ni se lanzó una evaluación con agentes.

## Cómo probarlo sin perder el hilo de DevHarness

1. **Asignación explícita.** En v0.3 elegís un solo ejecutor. El encargo fija revisión base, objetivo, archivos permitidos, exclusiones, prueba de aceptación, plazo y máximo de una corrección. Sin permisos de publicar, delegar, usar credenciales o cambiar de proveedor. Cualquier delegación posterior requiere autorización.
2. **Preparación.** Un proceso determinista verifica recursos, prepara una copia desechable, limita escrituras y comprueba que el caso defectuoso falla por el motivo esperado. El control posterior de cambios fuera de alcance que ya tiene MoeLab sirve para detectar desvíos. Debe complementarse con límites efectivos antes de habilitar escritura.
3. **Implementación.** Reutilizar el ciclo del ensayo de SUYAY para un caso nuevo. Hoy su catálogo está ligado a ejercicios concretos. El primer adaptador debería aceptar una tarea de DevHarness y devolver un parche con base, huella, tiempos, resultado y motivo de parada. El ejecutor no modifica el verificador ni el proyecto original.
4. **Comprobación.** Aplicar el parche en otra copia limpia con controles independientes. Revisar alcance, prueba de regresión, build y suite. Si falla una prueba funcional, admitir una sola corrección dentro del plazo. Si faltan recursos o permisos, se altera el alcance o el verificador es inválido, parar y conservar el diagnóstico. Un proceso interrumpido no obtiene estado de aprobado.
5. **Revisión.** Mostrar qué pasó, qué quedó pendiente y qué intervención hace falta. No incorporar el parche automáticamente. La solicitud de ayuda a un modelo remoto es una acción distinta y debe estar autorizada.

**Primer ensayo propuesto.** Tomar la comprobación de integridad de una exportación que aparece en el piloto. Entregar dos copias con la misma revisión declarada, una intacta y otra con una modificación local. Pedir únicamente la detección. El evaluador debe aceptar la intacta, identificar el archivo alterado, preservar los bytes del usuario y detectar un resultado falsamente positivo. Reservar al menos una variante inédita para el verificador. Este caso prueba transferencia a otro proyecto.

**Criterio para v0.4.** Mantener la comparación del mismo agente en su configuración habitual, con DevHarness v0.2 y con v0.3. En una segunda comparación mantener v0.3 fijo y variar el ejecutor. Usar tareas pareadas nuevas, alternar orden y registrar por separado aceptación al primer intento, minutos humanos, tiempo total, cuota remota incluida la revisión, rescates, regresiones y salidas de alcance. Si la cuota no es observable, declararla desconocida. Ampliar el rol local solo en familias donde se reduzcan cuota o atención sin degradar la aceptación ni trasladar el costo al usuario. Un falso cierre o una violación de permisos bloquea esa ampliación.

Si el piloto responde bien, v0.4 puede probar que Astra o Neon preparen o revisen un encargo local con autorización. La cola y los permisos de v0.5 y la ejecución nocturna de v0.6 conservan sus propios criterios. Prompt Studio queda fuera del circuito.
