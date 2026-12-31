/** Estado calculado siempre desde los eventos. Un corte no puede dejarlo a medias. */
import type { Evento, Problema } from "./events.ts";

export type EstadoTarea = "en curso" | "pausada" | "bloqueada" | "completada";
export type TareaViva = {
  proyecto: string; tarea: string; titulo: string; objetivo: string; riesgo: string; aceptacion: string;
  estado: EstadoTarea; sesion: string; ruta: string; base: string; definicion: string;
  empezada: string; actualizada: string; commit: string | null; motivo: string | null;
  fallos: number; verificada: string | null;
  /** Último dictamen independiente y el commit que miró. */
  revision: { commit: string; aprobada: boolean } | null;
  escritores: string[];
  certificacion: "certificada" | "pendiente de revisión" | null; aceptada: boolean;
};
export type SesionViva = { sesion: string; modelo: string; esfuerzo: string; rol: string; herramienta: string; iniciada: string; ultima: string; terminada: string | null };
export type DelegacionViva = { id: string; proyecto: string | null; tarea: string | null; modelo: string; rol: string; encargo: string; iniciada: string; terminada: string | null; resultado: string | null };
export type Estado = {
  abierta: Evento | null; cerrada: Evento | null;
  problemas: Problema[];
  tareas: Map<string, TareaViva>; sesiones: Map<string, SesionViva>; delegaciones: Map<string, DelegacionViva>;
};

const texto = (v: unknown, falta = "desconocido"): string => (typeof v === "string" && v !== "" ? v : falta);
export const claveTarea = (proyecto: string, tarea: string): string => `${proyecto}/${tarea}`;

export function calcular(eventos: readonly Evento[]): Estado {
  const estado: Estado = { abierta: null, cerrada: null, problemas: [], tareas: new Map(), sesiones: new Map(), delegaciones: new Map() };
  for (const e of eventos) {
    const d = e.datos;
    const sesion = estado.sesiones.get(e.sesion);
    if (sesion) sesion.ultima = e.ts;
    if (e.tipo.startsWith("tarea.")) {
      const clave = claveTarea(e.proyecto!, e.tarea!);
      const previa = estado.tareas.get(clave);
      if (e.tipo === "tarea.empezada") {
        estado.tareas.set(clave, {
          proyecto: e.proyecto!, tarea: e.tarea!, titulo: texto(d["titulo"], e.tarea!), objetivo: texto(d["objetivo"]),
          riesgo: texto(d["riesgo"]), aceptacion: texto(d["aceptacion"]), estado: "en curso", sesion: e.sesion, ruta: texto(d["ruta"]),
          base: texto(d["base"]), definicion: texto(d["definicion"]), empezada: e.ts, actualizada: e.ts, commit: null, motivo: null,
          fallos: 0, verificada: null, revision: null, escritores: [e.sesion], certificacion: null, aceptada: false,
        });
        continue;
      }
      if (!previa) continue;
      previa.actualizada = e.ts;
      switch (e.tipo) {
        case "tarea.retomada": previa.estado = "en curso"; previa.sesion = e.sesion; previa.escritores.push(e.sesion); previa.motivo = null; break;
        case "tarea.verificada":
          if (d["resultado"] === "paso") previa.verificada = e.commit ?? null;
          else { previa.fallos += 1; previa.verificada = null; }
          break;
        case "tarea.revisada":
          previa.revision = { commit: e.commit ?? "", aprobada: d["resultado"] === "aprobada" };
          // Un dictamen adverso posterior retira la certificación de ese commit.
          if (previa.estado === "completada" && previa.commit === e.commit) {
            previa.certificacion = previa.revision.aprobada ? "certificada" : "pendiente de revisión";
          }
          break;
        case "tarea.completada":
          // El registro no se cree a sí mismo: sin verificación aprobada de ese commit no hay cierre.
          if (!e.commit || previa.verificada !== e.commit) {
            estado.problemas.push({ archivo: `${e.sesion}.jsonl`, linea: e.n, motivo: `cierre de ${e.tarea} sin una verificación aprobada de ese commit` });
            break;
          }
          previa.estado = "completada"; previa.commit = e.commit ?? null; previa.motivo = null;
          previa.certificacion = d["certificacion"] === "certificada" ? "certificada" : "pendiente de revisión";
          break;
        case "tarea.bloqueada": previa.estado = "bloqueada"; previa.motivo = texto(d["motivo"]); break;
        case "tarea.pausada": previa.estado = "pausada"; previa.motivo = texto(d["motivo"]); break;
        case "tarea.aceptada": previa.aceptada = true; break;
      }
      continue;
    }
    switch (e.tipo) {
      case "ejecucion.abierta": estado.abierta ??= e; break;
      case "ejecucion.cerrada": estado.cerrada = e; break;
      case "sesion.iniciada":
        estado.sesiones.set(e.sesion, {
          sesion: e.sesion, modelo: texto(d["modelo"]), esfuerzo: texto(d["esfuerzo"]), rol: texto(d["rol"]), herramienta: texto(d["herramienta"]),
          iniciada: estado.sesiones.get(e.sesion)?.iniciada ?? e.ts, ultima: e.ts, terminada: null,
        });
        break;
      case "sesion.terminada": if (sesion) sesion.terminada = e.ts; break;
      case "delegacion.iniciada":
        estado.delegaciones.set(texto(d["delegacion"]), {
          id: texto(d["delegacion"]), proyecto: e.proyecto ?? null, tarea: e.tarea ?? null, modelo: texto(d["modelo"]), rol: texto(d["rol"]),
          encargo: texto(d["encargo"]), iniciada: e.ts, terminada: null, resultado: null,
        });
        break;
      case "delegacion.terminada": {
        const delegacion = estado.delegaciones.get(texto(d["delegacion"]));
        if (delegacion) { delegacion.terminada = e.ts; delegacion.resultado = texto(d["resultado"]); }
        break;
      }
    }
  }
  return estado;
}
