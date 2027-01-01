/** Parte generada del informe. La redacción a mano queda fuera de las marcas y se conserva. */
import type { Vista } from "./factory.ts";
import { cierresSinConfirmar, type Verificacion } from "./verify.ts";
import type { Ventana } from "./quota.ts";

const INICIO = "<!-- registro:inicio -->";
const FIN = "<!-- registro:fin -->";
const hora = (ts: string): string => ts.slice(11, 16);
const celda = (v: unknown): string => String(v ?? "").replaceAll("|", "\\|").replaceAll(/\s+/g, " ").trim();

/** La dirección evalúa el objetivo. Los controles y las aceptaciones se cuentan por separado. */
function balance({ mandato, estado, eventos }: Vista): string[] {
  const lineas = ["### Resultado por objetivo", "", "| Proyecto | Objetivo | Resultado declarado | Defectos posteriores |", "| --- | --- | --- | --- |"];
  for (const o of mandato.objetivos) {
    const ultimo = eventos.findLast((e) => e.tipo === "hito.registrado" && e.proyecto === o.proyecto && e.datos["balance"] === o.id);
    const resultado = ultimo ? `${celda(ultimo.datos["resultado"])} · ${celda(ultimo.datos["texto"])}` : "sin evaluar";
    lineas.push(`| ${o.proyecto} | ${celda(o.titulo)} | ${resultado} | ${ultimo?.datos["defectos"] ?? "desconocido"} |`);
  }
  const intervenciones = eventos.filter((e) => e.tipo === "intervencion.registrada").length;
  lineas.push("", `Intervenciones registradas: ${intervenciones || "sin datos"}. Los tiempos suman el comando más largo de cada intento. La aceptación se cuenta aparte.`,
    "", "| Proyecto | Revisadas | Controles en verde | Pendientes | Aceptadas | Dictámenes distintos | Verificación |", "| --- | ---: | ---: | ---: | ---: | ---: | ---: |");
  for (const proyecto of Object.keys(mandato.proyectos)) {
    const tareas = [...estado.tareas.values()].filter((t) => t.proyecto === proyecto);
    const revisadas = tareas.filter((t) => t.certificacion === "revisada").length;
    const verdes = tareas.filter((t) => t.certificacion === "controles en verde").length;
    const propios = eventos.filter((e) => e.proyecto === proyecto);
    const intentos = propios.filter((e) => e.tipo === "tarea.verificada");
    const segundos = intentos.reduce((s, e) => s + Math.max(0, ...(e.datos["verificaciones"] as Verificacion[]).map((r) => r.segundos)), 0);
    const dictamenes = new Set(propios.filter((e) => e.tipo === "tarea.revisada").map((e) => e.datos["delegacion"]));
    lineas.push(`| ${proyecto} | ${revisadas} | ${verdes} | ${tareas.length - revisadas - verdes} | ${tareas.filter((t) => t.aceptada).length} | ${dictamenes.size} | ${intentos.length ? segundos.toFixed(1) + " s" : "sin datos"} |`);
  }
  return lineas;
}

export function seccion(v: Vista): string {
  const lineas: string[] = [];
  const { estado, eventos, problemas, mandato } = v;
  const tareas = [...estado.tareas.values()];
  const ultimo = eventos.at(-1)?.ts ?? mandato.fin;
  lineas.push(`Generado desde el registro con hechos hasta las ${hora(ultimo)}. No editar entre las marcas.`, "");
  lineas.push(...balance(v), "");
  lineas.push("### Tareas", "", "| Proyecto | Tarea | Estado | Respaldo | Commit | Horario | Intentos fallidos |", "| --- | --- | --- | --- | --- | --- | --- |");
  for (const t of tareas) {
    lineas.push(`| ${t.proyecto} | ${celda(t.titulo)} | ${t.estado}${t.motivo ? `. ${celda(t.motivo)}` : ""} | ${t.certificacion ?? "sin cerrar"} | ${t.commit ? `\`${t.commit.slice(0, 7)}\`` : "—"} | ${hora(t.empezada)} a ${hora(t.actualizada)} | ${t.fallos} |`);
  }
  const verificadas = eventos.filter((e) => e.tipo === "tarea.verificada");
  if (verificadas.length) {
    // Un renglón por intento. Lo que falló se nombra con su salida; lo que pasó se cuenta.
    lineas.push("", "### Verificaciones", "", "| Hora | Tarea | Commit | Resultado | Segundos |", "| --- | --- | --- | --- | --- |");
    for (const e of verificadas) {
      const todas = e.datos["verificaciones"] as Verificacion[];
      const malas = todas.filter((r) => r.codigo !== 0);
      const resultado = e.datos["impedimento"] ? `falló · ${celda(e.datos["impedimento"])}`
        : malas.length ? `fallaron ${malas.length} de ${todas.length}: ${malas.map((r) => `\`${celda(r.comando)}\` (${r.codigo})`).join(", ")}`
        : e.datos["resultado"] === "paso" && todas.length ? `pasaron las ${todas.length}` : "sin verificación aprobada";
      const procesos = cierresSinConfirmar(todas).map(celda);
      lineas.push(`| ${hora(e.ts)} | ${e.tarea} | ${e.commit ? `\`${e.commit.slice(0, 7)}\`` : "—"} | ${[resultado, ...procesos].join(" · ")} | ${Math.max(0, ...todas.map((r) => r.segundos))} |`);
    }
  }
  const mejoras = eventos.filter((e) => e.tipo === "mejora.registrada");
  if (mejoras.length) {
    lineas.push("", "### Mejoras del arnés", "");
    for (const e of mejoras) lineas.push(`- **${celda(e.datos["mejora"])}** (${celda(e.datos["estado"])}${e.commit ? `, \`${e.commit.slice(0, 7)}\`` : ""}). Problema: ${celda(e.datos["problema"])} Solución: ${celda(e.datos["solucion"])} Motivo: ${celda(e.datos["motivo"])} Efecto: ${celda(e.datos["efecto"])} Límites: ${celda(e.datos["limites"])}`);
  }
  const detalles = new Map(eventos.filter((e) => e.tipo === "decision.detallada").map((e) => [e.datos["referencia"], e.datos]));
  const consejo = (e: Vista["eventos"][number]): string => { const r = (detalles.get(e.id) ?? e.datos)["recomendacion"]; return r ? ` Recomendación: ${celda(r)}` : ""; };
  const respuestas = new Map(eventos.filter((e) => e.tipo === "decision.resuelta").map((e) => [e.datos["referencia"], e]));
  const decisiones = eventos.filter((e) => e.tipo === "decision.registrada" && !respuestas.has(e.id));
  if (respuestas.size) lineas.push("", "### Decisiones. Respondidas por el usuario", "", ...[...respuestas.values()].map((e) => `- **${celda(e.datos["decision"])}.** ${celda(e.datos["resultado"])}. «${celda(e.datos["cita"])}»`));
  for (const [clase, titulo] of [["ratificar", "Pendientes de ratificación"], ["estrategica", "Reservadas al usuario"], ["autonoma", "Tomadas de forma autónoma"]] as const) {
    const propias = decisiones.filter((e) => e.datos["clase"] === clase);
    if (propias.length) lineas.push("", `### Decisiones. ${titulo}`, "", ...propias.map((e) => `- **${celda(e.datos["decision"])}.** ${celda(e.datos["texto"])} Motivo: ${celda(e.datos["motivo"])}${consejo(e)}`));
  }
  if (estado.delegaciones.size) {
    lineas.push("", "### Delegaciones", "", "| Encargo | Modelo | Horario | Resultado |", "| --- | --- | --- | --- |");
    for (const d of estado.delegaciones.values()) lineas.push(`| ${celda(d.encargo)} | ${celda(d.modelo)} | ${hora(d.iniciada)} a ${d.terminada ? hora(d.terminada) : "sin cierre"} | ${celda(d.resultado ?? "sin cierre")} |`);
  }
  const medidas = eventos.filter((e) => e.tipo === "cuota.medida");
  if (medidas.length) {
    lineas.push("", "### Cuota observada", "", "| Proveedor | Ventana | Primera medida | Última medida |", "| --- | --- | --- | --- |");
    for (const proveedor of new Set(medidas.map((e) => String(e.datos["proveedor"])))) {
      const propias = medidas.filter((e) => e.datos["proveedor"] === proveedor);
      const primera = propias[0]!, ultima = propias.at(-1)!;
      for (const w of ultima.datos["ventanas"] as Ventana[]) {
        const antes = (primera.datos["ventanas"] as Ventana[]).find((x) => x.id === w.id);
        const valor = (x: Ventana | undefined, ts: string): string => (x?.usado == null || x.estado === "desconocida" ? "desconocida" : x.estado === "renovada" ? "renovada, falta medir" : `${x.usado} % a las ${hora(ts)} (${x.estado})`);
        lineas.push(`| ${proveedor} | ${celda(w.etiqueta)} | ${valor(antes, primera.ts)} | ${valor(w, ultima.ts)} |`);
      }
    }
  }
  if (problemas.length) lineas.push("", "### Problemas del registro", "", ...problemas.map((p) => `- ${p.archivo}, línea ${p.linea}. ${p.motivo}`));
  return lineas.join("\n");
}

export function actualizarInforme(previo: string, v: Vista): string {
  const bloque = `${INICIO}\n\n${seccion(v)}\n\n${FIN}`;
  const desde = previo.indexOf(INICIO), hasta = previo.indexOf(FIN);
  if ((desde < 0) !== (hasta < 0) || (desde >= 0 && hasta < desde)) throw new Error("Las marcas del informe están incompletas. No se modificó");
  if (desde < 0) return `${previo.trimEnd()}${previo.trim() ? "\n\n" : ""}${bloque}\n`;
  return previo.slice(0, desde) + bloque + previo.slice(hasta + FIN.length);
}
