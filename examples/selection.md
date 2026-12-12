# Ejemplo completo · retomar la selección del modelo

Caso de Prompt Studio del 12 de diciembre de 2026. Esta es una simulación documental con inspección local del código. No acredita un intercambio real entre herramientas. Se puede recorrer sin instalar nada ni tener el proyecto, usando la ficha siguiente. Para verificar el caso vivo usá el árbol local y contrastá sus revisiones.

## Fuentes disponibles para el ejercicio

Resumen de la [base local](../docs/origins.md). La rama 6.3 es una sección de ADR-028, distinta de una rama Git o de un perfil de modelo.

- AGENTS.md exige separar Core de UI, respetar perfiles editados y distinguir pruebas de pendientes. STATUS.md registra rediseño primero, migración y V2-E8 en pausa, con WPF vigente. El 12 de diciembre sigue pendiente retirar la recomendación obligatoria y verificar la copia.
- DECISIONS.md, ADR-028 6.3. El 11 de diciembre se eligió configuración manual sin asesoramiento. La revisión aprobada del 12 conserva la elección humana de agente, modelo y esfuerzo. Permite consejo de ChatGPT a pedido al planificar o preparar el encargo. Las sugerencias contextuales fundamentadas son futuras. Se excluye la selección automática. 6.4 prevé perfil genérico por defecto y guías específicas opcionales.
- En `src/PromptStudio.Core/Services/PromptCompiler.cs`, línea 167, se agrega `BuildOutputContractDirective`. Desde la línea 262 exige un bloque Markdown y una ficha con modelo y esfuerzo recomendados, modo y supuestos.
- En ese mismo directorio, `ChatGptBridgePolicy.cs`, líneas 156–191, prioriza bloques de código sustanciales y tiene una ruta alternativa para el mensaje completo. `CleanExtractedCodeBlock` llama a `StripTrailingMetaCard`, línea 220. Busca cerca del final un encabezado de modelo y esfuerzo y requiere además modo o supuestos. Si no encuentra la combinación, conserva el texto recortando blancos exteriores.

Evidencia adicional de otra revisión local durante el trabajo. MODEL-GUIDANCE-AUDIT.md registra 12 de 12 solicitudes compiladas con la exigencia de recomendación. Las seis con «Sin grill» también conservaban instrucciones de entrevista. Esto respalda revisar la composición completa antes de reutilizar perfiles. Son resultados informados sobre texto generado por el compilador, sin medir respuestas de modelos. Las recomendaciones de esa auditoría siguen siendo propuestas.

## 1. Pedido y preparación

«Sigamos con la selección del modelo».

- Sin skill, abrí [entrada](../method/route.md), seguí [continuidad](../method/continuity.md) y consultá la fila de revisión de [controles](../method/checks.md).
- Con skill, empezá en [dev-harness](../skills/dev-harness/SKILL.md) y seguí su ruta para retomar. No hace falta otra especialidad.

El acuerdo y el código alcanzan para diagnosticar el desajuste. Sigue pendiente el formato de salida concreto. No hay permiso para modificar el producto. Propuesta al usuario:

> El usuario sigue eligiendo agente, modelo y esfuerzo. Ahora puede pedir asesoramiento. El compilador aún lo fuerza en cada encargo. Recomiendo comparar el texto que se prepara y el que se copia con y sin la ficha, porque cambiar solo el perfil deja la instrucción fija.

## 2. Ida al agente elegido

Con acceso a C:\dev\PromptStudio, copiar tras revisión:

> Consultá la tríada del proyecto y revisá en solo lectura la rama 6.3. Explicá qué sigue vigente de la decisión inicial, qué cambió y dónde el compilador y la extracción de respuestas dependen del formato anterior. Indicá qué habría que verificar antes de cambiarlo. No modifiques archivos.

Sin acceso, adjuntá el resumen identificado del ejercicio tras aceptar sus límites, cambiá «Consultá la tríada del proyecto» por «Usá solo el resumen compartido y marcá lo que no podés verificar». Excluí el resto del ejemplo. El receptor debe atribuir los hallazgos al resumen.

## 3. Retorno listo para revisar y copiar a ChatGPT

> Sigamos planificando la selección del modelo en Prompt Studio. Fuente de este resumen de solo lectura: ADR-028 6.3 revisada el 12/12, 6.4, STATUS y Core en 9727c25 con cambios locales. La elección de agente, modelo y esfuerzo sigue en manos del usuario. El acuerdo inicial del 11 excluía asesoramiento. Ahora ChatGPT puede aconsejar a pedido al planificar o preparar el encargo. Las sugerencias contextuales quedan para después y no se automatiza la elección. Se acordó un perfil genérico por defecto con guías opcionales.
>
> Falta implementar la retirada de la recomendación obligatoria. PromptCompiler.BuildOutputContractDirective todavía pide bloque y ficha. ChatGptBridgePolicy.StripTrailingMetaCard reconoce modelo y esfuerzo junto con modo o supuestos. Si solo quitamos la primera línea, en texto sin bloque podrían quedar campos añadidos en la copia. Es una hipótesis por inspección. No se ejecutaron pruebas del producto ni se editaron archivos.
>
> Propongo acordar el formato mínimo y comparar preparación y copia de respuestas nuevas y antiguas. Mantener la migración en pausa. No implementar.

## 4. Continuar sin historial

ChatGPT puede responder «¿Querés que el nuevo formato por defecto entregue solo el bloque copiable? Recomiendo empezar así porque reduce el riesgo de mezclar metadatos con el encargo». Es una propuesta abierta.

Si el usuario responde «Sí, siempre que pueda copiar respuestas antiguas», el borrador para DECISIONS incluye tanto el bloque único como la compatibilidad. Presentarlo para revisión en bloque. Sigue sin autorizar código. En el ejercicio no se escribe en el proyecto.

Para una futura verificación, preparar un prompt que incluya código y la restricción «no modificar archivos». Comparar el contenido copiado con el esperado en bloque nuevo sin ficha y antiguo con ficha. Repetir con texto plano, varios bloques, una etiqueta de modelo legítima sin campos compañeros y una ficha parcial. Acordar primero la expectativa de los casos ambiguos. Comprobar que se preservan texto, código y restricciones sin arrastrar metadatos ni truncar prosa. Distinguir pruebas de Core de copia real en interfaz.

Registrar si el receptor necesitó volver a explicar el acuerdo o la condición. En este recorrido de escritorio ese dato sigue sin medirse.
