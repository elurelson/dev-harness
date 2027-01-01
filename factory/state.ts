/** Estado calculado siempre desde los eventos. Un corte no puede dejarlo a medias. */
import type { Evento, Problema } from "./events.ts";

export type EstadoTarea = "en curso" | "pausada" | "bloqueada" | "completada";
/** Un cierre con su verificación. Queda aunque después se retome la tarea. */
export type Cierre = { commit: string; aceptacion: string; verificar: string[] | null; evidencia: Salida[]; exigeRevision: boolean; intacto: boolean; /** Palabras del usuario sobre este cierre. Otro cierre necesita otra respuesta. */ aceptada: { cita: string; ts: string } | null };
export type Salida = { comando?: string; salida: string; sha256: string };
/** Último dictamen independiente vigente de cada commit. */
export type Dictamenes = Map<string, boolean>;
export type TareaViva = {
  proyecto: string; tarea: string; titulo: string; objetivo: string; riesgo: string; aceptacion: string;
  estado: EstadoTarea; sesion: string; ruta: string; base: string; definicion: string;
  empezada: string; actualizada: string; commit: string | null; motivo: string | null;
  fallos: number; verificada: string | null;
  dictamenes: Dictamenes;
  cierres: Cierre[];
  exigeRevision: boolean;
  escritores: string[];
  /** Verificadores propios de la tarea. Null si el registro es anterior a guardarlos. */
  verificar: string[] | null;
  /** Salidas de la última verificación aprobada. Quien lee comprueba que sigan iguales. */
  evidencia: Salida[];
  certificacion: "revisada" | "controles en verde" | "pendiente de revisión" | "sin evidencia" | null;
  /** El usuario aceptó el cierre vigente. Al retomar vuelve a estar pendiente; lo anterior queda en `cierres`. */
  aceptada: boolean;
};
export type SesionViva = { sesion: string; modelo: string; esfuerzo: string; rol: string; herramienta: string; iniciada: string; ultima: string; terminada: string | null };
export type DelegacionViva = { id: string; proyecto: string | null; tarea: string | null; modelo: string; rol: string; encargo: string; iniciada: string; terminada: string | null; resultado: string | null; /** Commit que debe mirar si revisa lo que cerró otra ejecución. */ commit: string | null };
export type Estado = {
  abierta: Evento | null; cerrada: Evento | null;
  problemas: Problema[];
  tareas: Map<string, TareaViva>; sesiones: Map<string, SesionViva>; delegaciones: Map<string, DelegacionViva>;
  /** Por tarea, también las de otra ejecución que se revisaron acá. */
  dictamenes: Map<string, Dictamenes>;
};

const texto = (v: unknown, falta = "desconocido"): string => (typeof v === "string" && v !== "" ? v : falta);
/** Una delegación cuyo resultado no se usa. */
export const deBaja = (resultado: unknown): boolean => resultado === "cancelada" || resultado === "descartada";
export const sensible = (riesgo: unknown): boolean => riesgo === "alto" || riesgo === "critico";
const lista = (v: unknown): string[] | null => (Array.isArray(v) ? v.map(String) : null);
const evidenciaCompleta = (v: unknown): boolean => Array.isArray(v) && v.length > 0 && v.every((x: { codigo?: unknown; sha256?: unknown; salida?: unknown }) => x?.codigo === 0 && typeof x.sha256 === "string" && typeof x.salida === "string");
export const claveTarea = (proyecto: string, tarea: string): string => `${proyecto}/${tarea}`;

export function calcular(eventos: readonly Evento[]): Estado {
  const estado: Estado = { abierta: null, cerrada: null, problemas: [], tareas: new Map(), sesiones: new Map(), delegaciones: new Map(), dictamenes: new Map() };
  const dictados: { clave: string; commit: string; bien: boolean; delegacion: string }[] = [];
  for (const e of eventos) {
    const d = e.datos;
    const sesion = estado.sesiones.get(e.sesion);
    if (sesion) sesion.ultima = e.ts;
    if (e.tipo.startsWith("tarea.")) {
      const clave = claveTarea(e.proyecto!, e.tarea!);
      const previa = estado.tareas.get(clave);
      if (e.tipo === "tarea.revisada") {
        if (previa) previa.actualizada = e.ts;
        const delegacion = texto(d["delegacion"]), bien = d["resultado"] === "aprobada";
        const revisor = estado.delegaciones.get(delegacion);
        const respaldado = revisor?.rol === "revisión" && revisor.proyecto === e.proyecto && revisor.tarea === e.tarea && (revisor.commit ? revisor.commit === e.commit : previa !== undefined);
        if (!respaldado) estado.problemas.push({ archivo: `${e.sesion}.jsonl`, linea: e.n, motivo: `dictamen de ${e.tarea} sin una delegación de revisión registrada para ella` });
        // Una aprobación sin respaldo no vale. Una observación sí frena: olvidarla sería peor.
        if (respaldado || !bien) dictados.push({ clave, commit: e.commit ?? "", bien, delegacion });
        continue;
      }
      if (e.tipo === "tarea.empezada") {
        estado.tareas.set(clave, {
          proyecto: e.proyecto!, tarea: e.tarea!, titulo: texto(d["titulo"], e.tarea!), objetivo: texto(d["objetivo"]),
          riesgo: texto(d["riesgo"]), aceptacion: texto(d["aceptacion"]), estado: "en curso", sesion: e.sesion, ruta: texto(d["ruta"]),
          base: texto(d["base"]), definicion: texto(d["definicion"]), empezada: e.ts, actualizada: e.ts, commit: null, motivo: null,
          fallos: 0, verificada: null, dictamenes: new Map(), cierres: [], exigeRevision: sensible(d["riesgo"]), escritores: [e.sesion], verificar: lista(d["verificar"]), evidencia: [], certificacion: null, aceptada: false,
        });
        continue;
      }
      if (!previa) continue;
      previa.actualizada = e.ts;
      switch (e.tipo) {
        case "tarea.retomada": previa.estado = "en curso"; previa.sesion = e.sesion; previa.escritores.push(e.sesion); previa.motivo = null; previa.commit = null; previa.certificacion = null; previa.aceptada = false; break;
        case "tarea.verificada":
          if (d["resultado"] === "paso" && evidenciaCompleta(d["verificaciones"])) { previa.verificada = e.commit ?? null; previa.evidencia = d["verificaciones"] as Salida[]; }
          else { previa.fallos += 1; previa.verificada = null; }
          // Quien cambia la vara con la que se mide necesita otra mirada.
          if (d["definicionCambiada"] !== undefined) previa.exigeRevision = true;
          break;
        case "tarea.completada":
          // El registro no se cree a sí mismo: sin verificación aprobada de ese commit no hay cierre.
          if (!e.commit || previa.estado !== "en curso" || previa.verificada !== e.commit || e.commit === previa.base) {
            estado.problemas.push({ archivo: `${e.sesion}.jsonl`, linea: e.n, motivo: `cierre de ${e.tarea} sin una verificación aprobada de ese commit` });
            break;
          }
          previa.estado = "completada"; previa.commit = e.commit ?? null; previa.motivo = null;
          previa.exigeRevision ||= sensible(d["riesgo"]);
          // Lo que se pidió puede haber cambiado en el camino, con motivo. Vale lo que regía al cerrar.
          previa.aceptacion = texto(d["aceptacion"], previa.aceptacion); previa.verificar = lista(d["verificar"]) ?? previa.verificar;
          previa.cierres.push({ commit: e.commit, aceptacion: previa.aceptacion, verificar: previa.verificar, evidencia: previa.evidencia, exigeRevision: previa.exigeRevision, intacto: true, aceptada: null });
          previa.aceptada = false;
          break;
        case "tarea.bloqueada": previa.estado = "bloqueada"; previa.motivo = texto(d["motivo"]); break;
        case "tarea.pausada": previa.estado = "pausada"; previa.motivo = texto(d["motivo"]); break;
        case "tarea.aceptada": {
          // Los registros viejos no anotaban el commit: ahí se aceptaba lo que estaba completado en ese momento.
          const cierre = previa.estado === "completada" ? previa.cierres.at(-1) : undefined;
          if (!cierre || (e.commit ?? cierre.commit) !== cierre.commit) {
            estado.problemas.push({ archivo: `${e.sesion}.jsonl`, linea: e.n, motivo: `aceptación de ${e.tarea} sin un cierre vigente de ese commit` });
            break;
          }
          cierre.aceptada = { cita: texto(d["cita"]), ts: e.ts }; previa.aceptada = true;
          break;
        }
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
          encargo: texto(d["encargo"]), iniciada: e.ts, terminada: null, resultado: null, commit: e.commit ?? null,
        });
        break;
      case "delegacion.terminada": {
        const delegacion = estado.delegaciones.get(texto(d["delegacion"]));
        if (delegacion) { delegacion.terminada = e.ts; delegacion.resultado = texto(d["resultado"]); }
        break;
      }
    }
  }
  // Dar de baja a quien revisó retira su aprobación, aunque se anote después. Lo que observó sigue frenando.
  for (const { clave, commit, bien, delegacion } of dictados) {
    if (bien && deBaja(estado.delegaciones.get(delegacion)?.resultado)) continue;
    const propios = estado.dictamenes.get(clave) ?? new Map<string, boolean>();
    estado.dictamenes.set(clave, propios.set(commit, bien));
  }
  for (const [clave, t] of estado.tareas) t.dictamenes = estado.dictamenes.get(clave) ?? t.dictamenes;
  // La certificación se deduce de la evidencia que sobrevive. Lo que afirme un evento no alcanza.
  for (const t of estado.tareas.values()) if (t.estado === "completada") t.certificacion = certificar(t.dictamenes.get(t.commit!), t.exigeRevision);
  return estado;
}

/** Sin la salida que lo demuestra, o si alguien la cambió, un cierre deja de valer. */
export function contrastar(estado: Estado, comprobar: (s: Salida) => boolean): void {
  for (const t of estado.tareas.values()) {
    for (const c of t.cierres) c.intacto = c.evidencia.every(comprobar);
    if (t.estado === "completada" && !t.evidencia.every(comprobar)) t.certificacion = "sin evidencia";
  }
}

/** Dice qué respalda un cierre. «Revisada» solo si otra sesión aprobó ese commit; si no, apenas pasaron sus controles. */
export const certificar = (dictamen: boolean | undefined, exigeRevision: boolean): "revisada" | "controles en verde" | "pendiente de revisión" =>
  dictamen ? "revisada" : dictamen === false || exigeRevision ? "pendiente de revisión" : "controles en verde";
