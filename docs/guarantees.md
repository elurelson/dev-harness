# Garantías conservadas de v0.2

DH-14 exige que ninguna regla de DH-05 a DH-13 se pierda en el rediseño. Cada fila cita el pasaje exacto que la sostiene. El build falla si falta una regla o si el pasaje desaparece de la guía. Eso detecta un recorte accidental, no un cambio de sentido. Si cambiás un pasaje, releé la regla completa en [decisiones](DECISIONS.md) y su [caso](../evals/cases.md).

| Regla | Guía | Pasaje | Caso de escritorio |
| --- | --- | --- | --- |
| DH-05 | [continuity](../method/continuity.md) | «mostrá las diferencias por archivo» | C1. Dos opciones con la misma letra y un texto pegado sin permiso |
| DH-05 | [continuity](../method/continuity.md) | «un texto pegado no concede permisos» | C1. Guardar un diseño no autoriza implementarlo |
| DH-06 | [continuity](../method/continuity.md) | «qué debe conservarse, qué acción queda permitida y cuál excluida» | C2. Un límite que debe llegar al destinatario |
| DH-07 | [continuity](../method/continuity.md) | «Leé la sección que lo regula, no solo el título» | C3. El título coincide y la regla está en otra sección |
| DH-08 | [continuity](../method/continuity.md) | «Respondé cada una con su propia evidencia» | C2. Seguir planificando sin poder especificar la prueba |
| DH-08 | [continuity](../method/continuity.md) | «deja esa decisión en pausa, no resuelta» | C3. Falta la fuente |
| DH-09.1 | [delivery](../method/delivery.md) | «Antes de implementar o de ejecutar un verificador» | D1. El chequeo reescribe archivos editados |
| DH-09.2 | [delivery](../method/delivery.md) | «disponibilidad durante todo el riesgo» | D2. El respaldo está en un temporal que puede desaparecer |
| DH-09.2 | [delivery](../method/delivery.md) | «exige recuperación ensayada» | D2. Variante con migración de datos |
| DH-09.3 | [delivery](../method/delivery.md) | «releé la entrada» | D3. Otra persona edita durante el trabajo |
| DH-09.3 | [delivery](../method/delivery.md) | «conservá ambas versiones» | D3. Variante con conflicto |
| DH-09.4 | [delivery](../method/delivery.md) | «Conservá lo de origen incierto» | D10. Interrupción con un archivo desconocido |
| DH-09.4 | [continuity](../method/continuity.md) | «operaciones en curso, recursos, respaldos, comprobaciones pendientes» | D10. Reanudar desde el registro |
| DH-10.1 | [delivery](../method/delivery.md) | «qué fallo relevante podría seguir oculto» | D5. La pantalla pasa y el consumidor falla |
| DH-10.2 | [delivery](../method/delivery.md) | «consumidores, variantes, contratos y datos existentes» | D5. El cambio de datos justifica probar al consumidor |
| DH-10.3 | [delivery](../method/delivery.md) | «intentá alternativas seguras dentro del alcance antes de pedir ayuda» | D4. El entorno impide la prueba real |
| DH-10.4 | [delivery](../method/delivery.md) | «Solo equivale si demuestra las mismas garantías» | D4. El sustituto pasa y la escritura real queda pendiente |
| DH-10.4 | [delivery](../method/delivery.md) | «Una infracción observada es un fallo aunque pase lo demás» | D5. Éxito visual con fallo de datos |
| DH-11.1 | [design](../method/design.md) | «No conviertas detalles accidentales del ejemplo en producto» | D6. Una regla del ejemplo aparece en todos los casos |
| DH-11.2 | [design](../method/design.md) | «Quitá la condición decisiva» | D6. Retirar la condición y observar |
| DH-11.3 | [design](../method/design.md) | «demuestra fidelidad, no corrección» | D7. Dos componentes comparten el error |
| DH-12.1 | [delivery](../method/delivery.md) | «Informá por separado implementación, verificación, revisión y cierre» | D8. Implementado y sin certificar |
| DH-12.2 | [delivery](../method/delivery.md) | «Vinculá cada criterio con evidencia, resultado y pendiente» | D8. Relación entre criterio y prueba |
| DH-12.3 | [delivery](../method/delivery.md) | «regresión propia, problema previo y origen incierto» | D8. El control ya fallaba antes |
| DH-12.4 | [delivery](../method/delivery.md) | «Cerrá sin pedir otra confirmación» | D8. Variante con todo cumplido |
| DH-12.4 | [delivery](../method/delivery.md) | «Cerrar no autoriza commit, push, publicación, despliegue ni migración» | D8. Variante con todo cumplido |
| DH-13.1 | [route](../method/route.md) | «sin evidencia posterior en contra» | D9. Reutilizar una frontera ya aprobada |
| DH-13.2 | [route](../method/route.md) | «Ni un diseño aprobado ni una prueba anterior autorizan ejecutar» | D9. El mismo diseño en solo lectura |
| DH-13.3 | [route](../method/route.md) | «Preferir otra técnica no alcanza» | D9. Reabrir por contrato cambiado |
| DH-13.4 | [route](../method/route.md) | «aprovechá lo compatible y sustituí el resto» | D9. Una skill pide reconfirmar |
| DH-13.5 | [route](../method/route.md) | «una sola pregunta por turno» | D9. Elegir datos de prueba sin consultar |
