/** Operaciones de la fábrica. Registran, comprueban permisos, plazo y evidencia. El criterio queda en quien dirige. */
import { existsSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { isAbsolute, join, relative, resolve } from "node:path";
import { agregar, esId, leer, type Datos, type Evento, type Nuevo, type Problema } from "./events.ts";
import { huellaTarea, leerBacklog, type Backlog, type Tarea } from "./backlog.ts";
import { cabeza, commitsDesde, desciende, pendientes, rama, repositorio } from "./git.ts";
import { analizarMandato, exigirAbierta, exigirDelegado, fase, sellar, type Mandato } from "./mandate.ts";
import { medirCuotas, type Cuota } from "./quota.ts";
import { calcular, claveTarea, type Estado, type TareaViva } from "./state.ts";
import { verificar, type Verificacion } from "./verify.ts";

export type Contexto = { carpeta: string; sesion: string; arnes: string; reloj: () => Date };
export type Vista = { mandato: Mandato; estado: Estado; eventos: Evento[]; problemas: Problema[] };

const eventosDe = (c: Contexto): string => join(c.carpeta, "eventos");
const lleno = (v: string | undefined): v is string => v !== undefined && v.trim() !== "";
function exigirTexto(v: string | undefined, nombre: string): string {
  if (!lleno(v)) throw new Error(`Falta ${nombre}`);
  return v;
}

/** Un candado por ejecución evita que dos sesiones tomen la misma carpeta de trabajo a la vez. */
export function conCandado<T>(c: Contexto, accion: () => T, esperaMs = 5000): T {
  const candado = join(c.carpeta, "candado");
  const limite = Date.now() + esperaMs;
  for (;;) {
    try { mkdirSync(candado); break; } catch (e) {
      if ((e as NodeJS.ErrnoException).code !== "EEXIST") throw e;
      // Las operaciones con candado son de milisegundos. Uno viejo quedó de un corte.
      let edad = 0;
      try { edad = Date.now() - statSync(candado).mtimeMs; } catch { continue; }
      if (edad > 30_000) { rmSync(candado, { recursive: true, force: true }); continue; }
      if (Date.now() > limite) throw new Error("Otra sesión está registrando. Reintentá");
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 25);
    }
  }
  try { return accion(); } finally { rmSync(candado, { recursive: true, force: true }); }
}

export function abrir(c: Contexto, texto: string): Evento {
  const mandato = analizarMandato(texto);
  exigirAbierta(mandato, c.reloj());
  for (const [nombre, p] of Object.entries(mandato.proyectos)) {
    const actual = rama(p.ruta);
    if (actual !== p.rama) throw new Error(`${nombre} está en «${actual}», no en «${p.rama}»`);
    const dentro = relative(resolve(p.ruta), resolve(c.carpeta));
    const oculta = dentro.split(/[\\/]/)[0] === ".devharness";
    if (!oculta && !dentro.startsWith("..") && !isAbsolute(dentro)) throw new Error("El registro no puede quedar versionado dentro de un proyecto");
  }
  mkdirSync(c.carpeta, { recursive: true });
  return conCandado(c, () => {
    if (existsSync(join(c.carpeta, "mandato.json"))) throw new Error("La ejecución ya está abierta. Un mandato nuevo exige otra ejecución");
    writeFileSync(join(c.carpeta, "mandato.json"), texto);
    return agregar(eventosDe(c), {
      ejecucion: mandato.id, sesion: c.sesion, tipo: "ejecucion.abierta", arnes: c.arnes,
      datos: { sello: sellar(texto), objetivo: mandato.objetivo, fin: mandato.fin, proyectos: Object.keys(mandato.proyectos), objetivos: mandato.objetivos },
    }, c.reloj());
  });
}

export function ver(c: Contexto): Vista {
  const archivo = join(c.carpeta, "mandato.json");
  if (!existsSync(archivo)) throw new Error(`No hay una ejecución en ${c.carpeta}`);
  const texto = readFileSync(archivo, "utf8");
  const mandato = analizarMandato(texto);
  const { eventos, problemas } = leer(eventosDe(c));
  const estado = calcular(eventos);
  if (!estado.abierta) throw new Error("La ejecución no está abierta");
  if (estado.abierta.datos["sello"] !== sellar(texto)) throw new Error("El mandato cambió después de abrir. No se puede seguir con esta ejecución");
  return { mandato, estado, eventos, problemas };
}

function anotar(c: Contexto, v: Vista, nuevo: Omit<Nuevo, "ejecucion" | "sesion" | "arnes">): Evento {
  return agregar(eventosDe(c), { ejecucion: v.mandato.id, sesion: c.sesion, arnes: c.arnes, ...nuevo }, c.reloj());
}
function exigirSesion(c: Contexto, v: Vista): void {
  const sesion = v.estado.sesiones.get(c.sesion);
  if (!sesion || sesion.terminada) throw new Error(`La sesión ${c.sesion} no está iniciada`);
}

export function iniciarSesion(c: Contexto, d: { modelo: string; esfuerzo: string; rol: string; herramienta: string; hilo?: string }): Evento {
  const v = ver(c);
  if (v.estado.cerrada) throw new Error("La ejecución está cerrada");
  return anotar(c, v, { tipo: "sesion.iniciada", datos: { ...d } });
}

type Definicion = { tarea: Tarea; backlog: Backlog };
function definicion(v: Vista, ruta: string, proyecto: string, id: string): Definicion {
  const backlog = leerBacklog(ruta, proyecto);
  const tarea = backlog?.tareas.find((t) => t.id === id);
  if (!backlog || !tarea) throw new Error(`${proyecto} no tiene la tarea «${id}» en docs/backlog.json`);
  const objetivo = v.mandato.objetivos.find((o) => o.id === tarea.objetivo);
  if (!objetivo) throw new Error(`El objetivo «${tarea.objetivo}» no está en el mandato. Editar el backlog no amplía permisos`);
  if (objetivo.proyecto !== proyecto) throw new Error(`El objetivo «${objetivo.id}» pertenece a ${objetivo.proyecto}`);
  return { tarea, backlog };
}

/** Una copia de trabajo aparte sirve si es del mismo repositorio. Sin indicarla, se usa la del mandato y su rama. */
function carpetaDeTrabajo(v: Vista, proyecto: string, ruta: string | undefined): string {
  const p = v.mandato.proyectos[proyecto];
  if (!p) throw new Error(`${proyecto} no está en el mandato`);
  const elegida = resolve(ruta ?? p.ruta);
  if (elegida.toLowerCase() === resolve(p.ruta).toLowerCase()) {
    const actual = rama(elegida);
    if (actual !== p.rama) throw new Error(`${proyecto} cambió a la rama «${actual}»`);
  } else {
    if (repositorio(elegida) !== repositorio(p.ruta)) throw new Error(`${elegida} no es una copia de ${proyecto}`);
    const actual = rama(elegida);
    if (["main", "master"].includes(actual)) throw new Error(`Rama protegida: ${actual}`);
  }
  return elegida;
}

export function empezar(c: Contexto, proyecto: string, id: string, ruta?: string): Evento {
  return conCandado(c, () => {
    const v = ver(c);
    exigirSesion(c, v);
    exigirAbierta(v.mandato, c.reloj());
    if (v.estado.cerrada) throw new Error("La ejecución está cerrada");
    const carpeta = carpetaDeTrabajo(v, proyecto, ruta);
    const { tarea, backlog } = definicion(v, carpeta, proyecto, id);
    const previa = v.estado.tareas.get(claveTarea(proyecto, id));
    if (previa) throw new Error(`${id} ya está ${previa.estado}. Usá retomar`);
    for (const necesaria of tarea.depende) {
      if (v.estado.tareas.get(claveTarea(proyecto, necesaria))?.estado !== "completada") throw new Error(`${id} depende de ${necesaria}`);
    }
    exigirLibre(v, carpeta, claveTarea(proyecto, id));
    const sucios = pendientes(carpeta);
    if (sucios.length) throw new Error(`${proyecto} tiene cambios sin commit: ${sucios.slice(0, 5).join(", ")}`);
    const base = cabeza(carpeta);
    return anotar(c, v, {
      tipo: "tarea.empezada", proyecto, tarea: id, commit: base,
      datos: { titulo: tarea.titulo, objetivo: tarea.objetivo, riesgo: tarea.riesgo, aceptacion: tarea.aceptacion, ruta: carpeta, base, definicion: huellaTarea(tarea, backlog) },
    });
  });
}

function exigirLibre(v: Vista, carpeta: string, clave: string): void {
  for (const [otra, t] of v.estado.tareas) {
    if (otra !== clave && t.estado === "en curso" && resolve(t.ruta).toLowerCase() === resolve(carpeta).toLowerCase()) {
      throw new Error(`${carpeta} ya tiene un escritor: ${t.tarea}, sesión ${t.sesion}`);
    }
  }
}

function enCurso(c: Contexto, v: Vista, proyecto: string, id: string): TareaViva {
  const t = v.estado.tareas.get(claveTarea(proyecto, id));
  if (!t || t.estado !== "en curso") throw new Error(`${id} no está en curso`);
  if (t.sesion !== c.sesion) throw new Error(`${id} pertenece a la sesión ${t.sesion}. Usá retomar para tomarla`);
  return t;
}

export function retomar(c: Contexto, proyecto: string, id: string, motivo: string | undefined): Evento {
  return conCandado(c, () => {
    const v = ver(c);
    exigirSesion(c, v);
    if (fase(v.mandato, c.reloj()) === "vencida") exigirAbierta(v.mandato, c.reloj());
    const t = v.estado.tareas.get(claveTarea(proyecto, id));
    if (!t) throw new Error(`${id} no se empezó`);
    if (t.estado === "completada") throw new Error(`${id} ya está completada. Creá otra tarea para corregirla`);
    exigirLibre(v, t.ruta, claveTarea(proyecto, id));
    if (!desciende(t.ruta, t.base, "HEAD")) throw new Error(`La base ${t.base.slice(0, 7)} ya no está en la historia. Revisá antes de seguir`);
    return anotar(c, v, {
      tipo: "tarea.retomada", proyecto, tarea: id, commit: cabeza(t.ruta),
      datos: { motivo: exigirTexto(motivo, "motivo"), sesionAnterior: t.sesion, sinCommit: pendientes(t.ruta).length },
    });
  });
}

export type Cierre = { evento: Evento; verificaciones: Verificacion[]; certificacion: string };

export async function cerrar(c: Contexto, proyecto: string, id: string, motivoCambio?: string): Promise<Cierre> {
  const v = ver(c);
  exigirSesion(c, v);
  const t = enCurso(c, v, proyecto, id);
  if (t.fallos >= v.mandato.limites.intentos) throw new Error(`${id} ya consumió ${t.fallos} intentos. Reevaluá y bloqueala o retomala con otra hipótesis en una tarea nueva`);
  const { tarea, backlog } = definicion(v, t.ruta, proyecto, id);
  if (huellaTarea(tarea, backlog) !== t.definicion && !lleno(motivoCambio)) {
    throw new Error("La aceptación, el riesgo o el verificador cambiaron desde que empezó. Explicá el motivo");
  }
  const antes = pendientes(t.ruta);
  if (antes.length) throw new Error(`Hay cambios sin commit: ${antes.slice(0, 5).join(", ")}`);
  const punta = cabeza(t.ruta);
  if (punta === t.base) throw new Error("No hay ningún commit nuevo");
  if (!desciende(t.ruta, t.base, punta)) throw new Error("La base ya no está en la historia de la rama");

  const verificaciones = await verificar([...backlog.verificar, ...tarea.verificar], t.ruta, v.mandato.limites.minutosVerificador, c.carpeta, `${proyecto}-${id}-${t.fallos + 1}-${punta.slice(0, 7)}`);
  const ensucio = pendientes(t.ruta);
  const movido = cabeza(t.ruta) !== punta;
  const fallidas = verificaciones.filter((r) => r.codigo !== 0);
  const paso = !fallidas.length && !ensucio.length && !movido;
  anotar(c, v, {
    tipo: "tarea.verificada", proyecto, tarea: id, commit: punta,
    datos: { resultado: paso ? "paso" : "fallo", verificaciones, ...(lleno(motivoCambio) ? { definicionCambiada: motivoCambio } : {}) },
  });
  if (fallidas.length) throw new Error(`No pasó: ${fallidas.map((f) => `${f.comando} (${f.codigo}), ver ${f.salida}`).join(" · ")}`);
  if (ensucio.length) throw new Error(`El verificador modificó el proyecto: ${ensucio.slice(0, 5).join(", ")}`);
  if (movido) throw new Error("Apareció otro commit durante la verificación. Repetila");

  // Riesgo alto o crítico: sin revisión independiente de este mismo commit, la certificación queda pendiente.
  const exige = t.riesgo === "alto" || t.riesgo === "critico";
  const certificacion = !exige || t.revisada === punta ? "certificada" : "pendiente de revisión";
  const evento = anotar(c, v, { tipo: "tarea.completada", proyecto, tarea: id, commit: punta, datos: { base: t.base, certificacion } });
  return { evento, verificaciones, certificacion };
}

export function revisarTarea(c: Contexto, proyecto: string, id: string, d: { revisor: string; resultado: string; hallazgos: string; commit: string }): Evento[] {
  const v = ver(c);
  const t = v.estado.tareas.get(claveTarea(proyecto, id));
  if (!t) throw new Error(`${id} no se empezó`);
  if (!["aprobada", "observada"].includes(d.resultado)) throw new Error("resultado admite aprobada u observada");
  const revisor = exigirTexto(d.revisor, "revisor");
  if (revisor === t.sesion) throw new Error("Quien implementó no puede firmar la revisión independiente");
  const hechos = [anotar(c, v, { tipo: "tarea.revisada", proyecto, tarea: id, commit: d.commit, datos: { revisor, resultado: d.resultado, hallazgos: exigirTexto(d.hallazgos, "hallazgos") } })];
  if (d.resultado === "aprobada" && t.estado === "completada" && t.commit === d.commit && t.certificacion !== "certificada") {
    hechos.push(anotar(c, v, { tipo: "tarea.completada", proyecto, tarea: id, commit: d.commit, datos: { base: t.base, certificacion: "certificada" } }));
  }
  return hechos;
}

export function detener(c: Contexto, tipo: "tarea.bloqueada" | "tarea.pausada", proyecto: string, id: string, motivo: string | undefined): Evento {
  const v = ver(c);
  enCurso(c, v, proyecto, id);
  return anotar(c, v, { tipo, proyecto, tarea: id, datos: { motivo: exigirTexto(motivo, "motivo") } });
}

export function aceptar(c: Contexto, proyecto: string, id: string, cita: string | undefined): Evento {
  const v = ver(c);
  if (v.estado.tareas.get(claveTarea(proyecto, id))?.estado !== "completada") throw new Error(`${id} no está completada`);
  return anotar(c, v, { tipo: "tarea.aceptada", proyecto, tarea: id, datos: { cita: exigirTexto(cita, "la cita textual del usuario") } });
}

export function delegar(c: Contexto, d: { delegacion: string; proveedor: string; modelo: string; esfuerzo: string; rol: string; encargo: string; proyecto?: string; tarea?: string; motivo?: string }): Evento {
  const v = ver(c);
  exigirSesion(c, v);
  exigirAbierta(v.mandato, c.reloj());
  exigirDelegado(v.mandato, d.proveedor, d.modelo, d.esfuerzo, d.motivo);
  if (!esId(d.delegacion)) throw new Error("delegacion necesita un identificador simple");
  if (v.estado.delegaciones.has(d.delegacion)) throw new Error(`La delegación ${d.delegacion} ya existe`);
  exigirTexto(d.encargo, "encargo");
  const { proyecto, tarea, ...datos } = d;
  return anotar(c, v, { tipo: "delegacion.iniciada", ...(proyecto ? { proyecto } : {}), ...(tarea ? { tarea } : {}), datos });
}

export function terminarDelegacion(c: Contexto, delegacion: string, resultado: string | undefined, nota: string | undefined): Evento {
  const v = ver(c);
  const d = v.estado.delegaciones.get(delegacion);
  if (!d) throw new Error(`No existe la delegación ${delegacion}`);
  if (d.terminada) throw new Error(`La delegación ${delegacion} ya terminó`);
  if (!["util", "parcial", "descartada", "cancelada"].includes(resultado ?? "")) throw new Error("resultado admite util, parcial, descartada o cancelada");
  return anotar(c, v, { tipo: "delegacion.terminada", ...(d.proyecto ? { proyecto: d.proyecto } : {}), ...(d.tarea ? { tarea: d.tarea } : {}), datos: { delegacion, resultado, nota: exigirTexto(nota, "nota") } });
}

const EXIGIDOS: { [tipo: string]: string[] } = {
  "mejora.registrada": ["mejora", "problema", "solucion", "motivo", "efecto", "limites", "estado"],
  "decision.registrada": ["decision", "clase", "texto", "motivo"],
  "hito.registrado": ["texto"],
  "intervencion.registrada": ["texto"],
};
/** Hechos descriptivos: hitos, decisiones, mejoras e intervenciones. */
export function registrar(c: Contexto, tipo: keyof typeof EXIGIDOS & Evento["tipo"], datos: Datos, extra: { proyecto?: string; tarea?: string; commit?: string } = {}): Evento {
  const v = ver(c);
  exigirSesion(c, v);
  for (const campo of EXIGIDOS[tipo] ?? []) exigirTexto(datos[campo] as string | undefined, campo);
  if (tipo === "mejora.registrada" && !["experimental", "adoptada", "revertida"].includes(String(datos["estado"]))) throw new Error("estado admite experimental, adoptada o revertida");
  if (tipo === "decision.registrada" && !["autonoma", "ratificar", "estrategica"].includes(String(datos["clase"]))) throw new Error("clase admite autonoma, ratificar o estrategica");
  if (extra.proyecto && !v.mandato.proyectos[extra.proyecto]) throw new Error(`${extra.proyecto} no está en el mandato`);
  return anotar(c, v, { tipo, ...extra, datos });
}

export function medir(c: Contexto, cache = join(homedir(), ".t3", "caches")): Cuota[] {
  const v = ver(c);
  const cuotas = medirCuotas(v.mandato.cuotas, c.reloj(), cache);
  for (const q of cuotas) anotar(c, v, { tipo: "cuota.medida", datos: { ...q } });
  return cuotas;
}

export type Candidata = Tarea & { proyecto: string };
/** Sigue el orden de los objetivos del mandato y, dentro de cada uno, el del backlog. */
export function candidatas(v: Vista): Candidata[] {
  const lista: Candidata[] = [];
  for (const [proyecto, p] of Object.entries(v.mandato.proyectos)) {
    for (const t of leerBacklog(p.ruta, proyecto)?.tareas ?? []) {
      if (v.estado.tareas.has(claveTarea(proyecto, t.id))) continue;
      if (!v.mandato.objetivos.some((o) => o.id === t.objetivo && o.proyecto === proyecto)) continue;
      if (t.depende.every((d) => v.estado.tareas.get(claveTarea(proyecto, d))?.estado === "completada")) lista.push({ ...t, proyecto });
    }
  }
  const orden = new Map(v.mandato.objetivos.map((o, i) => [o.id, i]));
  return lista.sort((a, b) => (orden.get(a.objetivo) ?? 0) - (orden.get(b.objetivo) ?? 0));
}

export type Situacion = { tarea: string; proyecto: string; estado: string; sesion: string; ruta: string; minutosSinRegistro: number; commits: string[]; sinCommit: string[]; aviso: string | null };
/** Contrasta el registro con Git y el disco antes de repetir una operación interrumpida. */
export function reconciliar(c: Contexto, v: Vista): Situacion[] {
  return [...v.estado.tareas.values()].filter((t) => t.estado !== "completada").map((t) => {
    const comun = { tarea: t.tarea, proyecto: t.proyecto, estado: t.estado, sesion: t.sesion, ruta: t.ruta, minutosSinRegistro: Math.round((c.reloj().getTime() - Date.parse(t.actualizada)) / 60_000) };
    if (!existsSync(t.ruta)) return { ...comun, commits: [], sinCommit: [], aviso: "falta la carpeta de trabajo" };
    const historia = desciende(t.ruta, t.base, "HEAD");
    const commits = historia ? commitsDesde(t.ruta, t.base) : [];
    const sinCommit = pendientes(t.ruta);
    const aviso = !historia ? "la base ya no está en la historia"
      : commits.length && t.verificada !== cabeza(t.ruta) ? "hay commits sin verificar"
      : sinCommit.length ? "hay cambios sin commit" : null;
    return { ...comun, commits, sinCommit, aviso };
  });
}

export function cerrarEjecucion(c: Contexto, motivo: string | undefined): Evento {
  const v = ver(c);
  if (v.estado.cerrada) throw new Error("La ejecución ya está cerrada");
  const abiertas = [...v.estado.tareas.values()].filter((t) => t.estado === "en curso").map((t) => t.tarea);
  if (abiertas.length) throw new Error(`Pausá, bloqueá o cerrá primero: ${abiertas.join(", ")}`);
  return anotar(c, v, { tipo: "ejecucion.cerrada", datos: { motivo: exigirTexto(motivo, "motivo") } });
}
export function terminarSesion(c: Contexto, motivo: string | undefined): Evento {
  const v = ver(c);
  exigirSesion(c, v);
  return anotar(c, v, { tipo: "sesion.terminada", datos: { motivo: exigirTexto(motivo, "motivo") } });
}
