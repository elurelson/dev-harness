/** Operaciones de la fábrica. Registran, comprueban permisos, plazo y evidencia. El criterio queda en quien dirige. */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { isAbsolute, join, relative, resolve } from "node:path";
import { agregar, esId, leer, type Datos, type Evento, type Nuevo, type Problema } from "./events.ts";
import { huellaTarea, leerBacklog, RIESGOS, type Backlog, type Riesgo, type Tarea } from "./backlog.ts";
import { enCopiaLimpia } from "./copy.ts";
import { cabeza, commitsDesde, desciende, fisica, pendientes, raizDe, rama, repositorio, linaje, type Linaje } from "./git.ts";
import { historia, incompleto, type Historia, type Previa } from "./history.ts";
import { conCandado, tomar } from "./lock.ts";
import { analizarMandato, exigirAbierta, exigirDelegado, fase, sellar, type Mandato } from "./mandate.ts";
import { medirCuotas, type Cuota } from "./quota.ts";
import { calcular, certificar, claveTarea, contrastar, deBaja, sensible, type Cierre as CierreTarea, type Estado, type TareaViva } from "./state.ts";
import { cierresSinConfirmar, huellaArchivo, salidaIntacta, verificar, type Verificacion } from "./verify.ts";
import { exigirNode } from "./node.ts";
import { aflojaControles } from "./vara.ts";

export type Contexto = { carpeta: string; sesion: string; arnes: string; reloj: () => Date };
export type Vista = { mandato: Mandato; estado: Estado; eventos: Evento[]; historia: Historia; problemas: Problema[]; /** A este registro le faltan hechos o se contradice. */ danada: boolean };
type Hecho = Omit<Nuevo, "ejecucion" | "sesion" | "arnes">;

const eventosDe = (c: Contexto): string => join(c.carpeta, "eventos");
const lleno = (v: string | undefined): v is string => v !== undefined && v.trim() !== "";
function exigirTexto(v: string | undefined, nombre: string): string {
  if (!lleno(v)) throw new Error(`Falta ${nombre}`);
  return v;
}

export function abrir(c: Contexto, texto: string): Evento {
  const mandato = analizarMandato(texto);
  const lectura = c.reloj();
  exigirAbierta(mandato, lectura);
  if (!esId(c.sesion)) throw new Error("sesion necesita un identificador simple");
  for (const [nombre, p] of Object.entries(mandato.proyectos)) {
    const actual = rama(p.ruta);
    if (actual !== p.rama) throw new Error(`${nombre} está en «${actual}», no en «${p.rama}»`);
    const dentro = relative(resolve(raizDe(p.ruta)), resolve(c.carpeta));
    const oculta = dentro.split(/[\\/]/)[0] === ".devharness";
    if (!oculta && !dentro.startsWith("..") && !isAbsolute(dentro)) throw new Error("El registro no puede quedar versionado dentro de un proyecto");
  }
  mkdirSync(c.carpeta, { recursive: true });
  return conCandado(c.carpeta, "ejecucion", () => {
    // Un corte entre el mandato y su primer hecho no selló nada: se puede volver a abrir.
    if (existsSync(join(c.carpeta, "mandato.json")) && leer(eventosDe(c)).eventos.length) throw new Error("La ejecución ya está abierta. Un mandato nuevo exige otra ejecución");
    writeFileSync(join(c.carpeta, "mandato.json"), texto);
    return agregar(eventosDe(c), {
      ejecucion: mandato.id, sesion: c.sesion, tipo: "ejecucion.abierta", arnes: c.arnes,
      datos: { sello: sellar(texto), objetivo: mandato.objetivo, fin: mandato.fin, proyectos: Object.keys(mandato.proyectos), objetivos: mandato.objetivos },
    }, lectura);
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
  contrastar(estado, (s) => salidaIntacta(c.carpeta, s));
  const h = historia(c.carpeta, mandato, c.reloj());
  const v: Vista = { mandato, estado, eventos, historia: h, problemas: [...problemas, ...estado.problemas, ...h.problemas], danada: incompleto([...problemas, ...estado.problemas]) };
  // Lo que otra ejecución dictaminó sobre el mismo commit también cuenta acá. A un registro con hechos perdidos no se le cree ni acá.
  const actuales = new Map<string, Backlog | null>();
  for (const [clave, t] of estado.tareas) {
    if (t.estado !== "completada" || t.certificacion === "sin evidencia") continue;
    // Conservá el riesgo del cierre y aplicá también las obligaciones que se agregaron después.
    const ruta = mandato.proyectos[t.proyecto]?.ruta;
    if (ruta && !actuales.has(t.proyecto)) {
      try { actuales.set(t.proyecto, leerBacklog(ruta, t.proyecto)); }
      catch (error) {
        // Un backlog a medio editar no debe impedir pausar el trabajo ni consultar la historia.
        v.problemas.push({ archivo: join(ruta, "docs/backlog.json"), linea: 0, motivo: String(error) });
        actuales.set(t.proyecto, null);
      }
    }
    const actual = actuales.get(t.proyecto)?.tareas.find((x) => x.id === t.tarea);
    t.exigeRevision ||= sensible(actual?.riesgo);
    t.certificacion = v.danada ? "sin evidencia" : certificar(dictamen(v, clave, t.commit!), t.exigeRevision);
  }
  return v;
}

const ultimaFecha = (v: Vista): number => v.eventos.reduce((m, e) => Math.max(m, Date.parse(e.ts)), 0);
/** Un reloj que retrocede no devuelve plazo: nunca es antes de lo último registrado ni de la hora más tardía que se vio. */
function instante(c: Contexto, v: Vista, lectura: Date): Date {
  const marca = join(c.carpeta, "reloj");
  const vista = existsSync(marca) ? Number(readFileSync(marca, "utf8")) || 0 : 0;
  return new Date(Math.max(lectura.getTime(), ultimaFecha(v) + 1, vista));
}
/** Deja constancia de la hora antes de decidir, así un rechazo por vencimiento también vale después. */
function fijarHora(c: Contexto, v: Vista, lectura: Date): Date {
  const ahora = instante(c, v, lectura);
  writeFileSync(join(c.carpeta, "reloj"), String(ahora.getTime()));
  return ahora;
}

/** Lee, comprueba y registra sin que otra sesión se meta en el medio. La hora que se comprueba es la que se escribe. */
function transaccion(c: Contexto, decidir: (v: Vista, ahora: Date) => Hecho): Evento {
  return conCandado(c.carpeta, "ejecucion", () => {
    const v = ver(c);
    const lectura = c.reloj();
    const ahora = fijarHora(c, v, lectura);
    const hecho = decidir(v, ahora);
    return agregar(eventosDe(c), { ejecucion: v.mandato.id, sesion: c.sesion, arnes: c.arnes, ...hecho }, lectura, ahora.getTime() - 1);
  });
}
function exigirEjecucion(v: Vista): void {
  if (v.estado.cerrada) throw new Error("La ejecución está cerrada");
}
function exigirSesion(c: Contexto, v: Vista): void {
  exigirEjecucion(v);
  const sesion = v.estado.sesiones.get(c.sesion);
  if (!sesion || sesion.terminada) throw new Error(`La sesión ${c.sesion} no está iniciada`);
}

export function iniciarSesion(c: Contexto, d: { modelo: string; esfuerzo: string; rol: string; herramienta: string; hilo?: string }): Evento {
  return transaccion(c, (v) => {
    exigirEjecucion(v);
    return { tipo: "sesion.iniciada", datos: { ...d } };
  });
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
  const p = Object.hasOwn(v.mandato.proyectos, proyecto) ? v.mandato.proyectos[proyecto] : undefined;
  if (!p) throw new Error(`${proyecto} no está en el mandato`);
  const pedida = resolve(ruta ?? p.ruta);
  if (!existsSync(pedida)) throw new Error(`Falta la carpeta ${pedida}`);
  const elegida = resolve(raizDe(pedida));
  const actual = rama(elegida);
  if (fisica(elegida) === fisica(raizDe(p.ruta))) {
    if (actual !== p.rama) throw new Error(`${proyecto} cambió a la rama «${actual}»`);
  } else if (repositorio(elegida) !== repositorio(p.ruta)) throw new Error(`${elegida} no es una copia de ${proyecto}`);
  if (actual !== p.rama && (!actual || /^(main|master|v\d.*)$/.test(actual))) throw new Error(`Rama protegida o sin nombre: «${actual}»`);
  return elegida;
}
const linajes = new WeakMap<Vista, Map<string, Linaje>>();
/** La historia de una carpeta, tal como estaba al leer esta vista. */
function historiaDe(v: Vista, carpeta: string): Linaje {
  const leidos = linajes.get(v) ?? new Map<string, Linaje>();
  linajes.set(v, leidos);
  if (!leidos.has(carpeta)) leidos.set(carpeta, linaje(carpeta));
  return leidos.get(carpeta)!;
}
/** Sigue siendo el mismo pedido: igual aceptación e iguales verificadores propios. Si el registro es anterior a anotarlos, hoy no tiene que haber ninguno. Los comunes los comprueba `comunesSinPasar`. */
const mismoPedido = (c: CierreTarea, actual: Tarea | undefined): boolean =>
  actual !== undefined && c.aceptacion === actual.aceptacion && JSON.stringify(c.verificar ?? []) === JSON.stringify(actual.verificar);
/** Esta ejecución y las otras que trabajaron en la tarea. */
const versiones = (v: Vista, clave: string): Previa[] => {
  const propia = v.estado.tareas.get(clave);
  return [...(propia ? [{ ejecucion: v.mandato.id, tarea: propia, danada: v.danada }] : []), ...(v.historia.todas.get(clave) ?? [])];
};
/** Si la tarea es de riesgo alto o crítico, hoy o en cualquier versión registrada. Bajarlo después no lo borra. */
export function riesgosa(v: Vista, proyecto: string, id: string): boolean {
  const registradas = versiones(v, claveTarea(proyecto, id)).map((x) => x.tarea);
  // Con un backlog a medio editar alcanza con lo registrado.
  const hoy = registradas.map((t) => t.ruta).concat(v.mandato.proyectos[proyecto]?.ruta ?? []).filter((ruta) => existsSync(ruta)).map((ruta) => {
    try { return leerBacklog(ruta, proyecto)?.tareas.find((t) => t.id === id)?.riesgo; } catch { return undefined; }
  });
  return [...registradas.map((t) => t.riesgo), ...hoy].some(sensible);
}
/**
 * Dictamen vigente de un commit. Dentro de una ejecución vale el último. Entre ejecuciones ningún reloj dice cuál fue después,
 * así que una observación frena hasta que la levante la misma ejecución que la hizo o la corrija otro commit.
 */
function dictamen(v: Vista, clave: string, commit: string): boolean | undefined {
  // De un registro dañado solo se cree lo que frena.
  const propios = v.estado.dictamenes.get(clave);
  const dictados = [...(propios ? [{ dictamenes: propios, danada: v.danada }] : []), ...(v.historia.dictamenes.get(clave) ?? [])]
    .map(({ dictamenes, danada }) => ({ bien: dictamenes.get(commit), danada })).filter((d) => d.bien === false || (d.bien && !d.danada));
  return dictados.length ? dictados.every((d) => d.bien) : undefined;
}
/**
 * Los verificadores comunes de hoy tienen que haber pasado sobre ese trabajo. Corren sobre todo el proyecto, así que también
 * vale que hayan pasado en un cierre posterior que lo contiene. Si no, agregar uno haría repetir todo lo terminado.
 */
function comunesSinPasar(v: Vista, proyecto: string, cierre: CierreTarea, comunes: readonly string[], carpeta: string): string[] {
  const paso = (c: CierreTarea, comando: string): boolean => c.evidencia.some((s) => s.comando === comando);
  const faltan = comunes.filter((comando) => !paso(cierre, comando));
  if (!faltan.length) return faltan;
  const claves = [...new Set([...v.estado.tareas.keys(), ...v.historia.todas.keys()])].filter((k) => k.startsWith(`${proyecto}/`));
  const posteriores = claves.flatMap((k) => versiones(v, k)).flatMap(({ tarea, danada }) => (danada ? [] : tarea.cierres)).filter((c) => c.intacto);
  const contiene = historiaDe(v, carpeta);
  return faltan.filter((comando) => !posteriores.some((c) => paso(c, comando) && contiene(cierre.commit, c.commit) && contiene(c.commit)));
}
type Hecha = { ejecucion: string; commit: string; /** No le falta ninguna revisión obligatoria. */ firme: boolean };
type Registrado = CierreTarea & { ejecucion: string };
/** Los cierres que demuestran lo que hoy se pide y están en esta carpeta. Uno observado queda aunque su registro o su salida se dañen: perderlos no lo corrige. */
function cierresPresentes(v: Vista, proyecto: string, actual: Tarea | undefined, carpeta: string): Registrado[] {
  if (!actual) return [];
  const clave = claveTarea(proyecto, actual.id), contiene = historiaDe(v, carpeta);
  return versiones(v, clave).flatMap(({ ejecucion, tarea, danada }) => (tarea.objetivo !== actual.objetivo ? []
    : tarea.cierres.filter((c) => mismoPedido(c, actual) && contiene(c.commit) && ((!danada && c.intacto) || dictamen(v, clave, c.commit) === false)).map((c) => ({ ejecucion, ...c }))));
}
/** Los más avanzados en la historia de Git. Son varios si dos ramas cerraron la misma tarea y después se fusionaron. */
function puntas(cierres: readonly Registrado[], contiene: Linaje): Registrado[] {
  const unicos = cierres.filter((c, i) => cierres.findIndex((o) => o.commit === c.commit) === i);
  return unicos.filter((c) => !unicos.some((o) => o !== c && contiene(c.commit, o.commit)));
}
/**
 * El cierre que vale en esta carpeta, sin importar quién lo hizo. Decide el más avanzado en la historia de Git, porque las
 * horas de dos ejecuciones no dicen cuál corrigió a cuál. Si hay varios y ninguno contiene a los otros, vale el peor
 * respaldado: que una rama esté bien no corrige lo que se observó en la otra.
 */
function cierreVigente(v: Vista, proyecto: string, id: string, backlog: Backlog | null, carpeta: string): (Hecha & { bien: boolean | undefined }) | null {
  const actual = backlog?.tareas.find((t) => t.id === id);
  const cierres = cierresPresentes(v, proyecto, actual, carpeta), ultimos = puntas(cierres, historiaDe(v, carpeta));
  const juzgados = ultimos.map(({ ejecucion, commit }) => {
    const bien = dictamen(v, claveTarea(proyecto, id), commit);
    // Si hoy el riesgo es mayor, el trabajo sigue hecho pero le falta la mirada que ahora se exige.
    const exige = sensible(actual!.riesgo) || cierres.some((c) => c.commit === commit && c.exigeRevision);
    return { ejecucion, commit, bien, firme: bien === true || (bien === undefined && !exige) };
  });
  // Una observación pesa más que un control que falta.
  if (juzgados.every((c) => c.bien !== false) && ultimos.some((c) => comunesSinPasar(v, proyecto, c, backlog!.verificar, carpeta).length)) return null;
  const respaldo = (c: (typeof juzgados)[number]): number => (c.bien === false ? 0 : !c.firme ? 1 : c.bien === undefined ? 2 : 3);
  return juzgados.sort((a, b) => respaldo(a) - respaldo(b) || (a.commit < b.commit ? -1 : 1))[0] ?? null;
}
/** Por qué lo que esta ejecución completó ya no cuenta, y cómo seguir. Null si sigue valiendo. Mira lo mismo que `cierreVigente`, en el mismo orden. */
function pierdeVigencia(v: Vista, proyecto: string, id: string, backlog: Backlog | null, carpeta: string): string | null {
  const t = v.estado.tareas.get(claveTarea(proyecto, id)), actual = backlog?.tareas.find((x) => x.id === id);
  if (t?.estado !== "completada" || cierreVigente(v, proyecto, id, backlog, carpeta)) return null;
  const retomar = "Usá tomar y volvé a cerrarla";
  if (v.danada) return "al registro le faltan hechos. Seguí en otra ejecución";
  if (!actual) return "ya no está en docs/backlog.json";
  if (t.objetivo !== actual.objetivo) return `pasó al objetivo «${actual.objetivo}». Hace falta otra ejecución que lo autorice`;
  const pedidos = t.cierres.filter((c) => mismoPedido(c, actual)), intactos = pedidos.filter((c) => c.intacto);
  if (!pedidos.length) return `cambió su aceptación o sus verificadores. ${retomar}`;
  if (!intactos.length) return `falta la salida que la demuestra, o cambió. ${retomar}`;
  const presentes = intactos.filter((c) => historiaDe(v, carpeta)(c.commit));
  if (!presentes.length) return "su commit no está en esta rama. Integralo";
  const faltan = new Set(puntas(cierresPresentes(v, proyecto, actual, carpeta), historiaDe(v, carpeta)).flatMap((c) => comunesSinPasar(v, proyecto, c, backlog!.verificar, carpeta)));
  return `no pasó ${[...faltan].map((x) => `«${x}»`).join(", ")}, que ahora corre en todo el proyecto. ${retomar}, o cerrá otra que incluya ese commit`;
}
export type SinVigencia = { proyecto: string; tareas: string[]; motivo: string };
/** Lo que esta ejecución completó y dejó de contar. Sin esto, lo que depende de ella desaparece sin explicación. */
export function sinVigencia(v: Vista): SinVigencia[] {
  const grupos = new Map<string, SinVigencia>();
  for (const t of v.estado.tareas.values()) {
    const ruta = v.mandato.proyectos[t.proyecto]!.ruta;
    const motivo = pierdeVigencia(v, t.proyecto, t.tarea, leerBacklog(ruta, t.proyecto), ruta);
    if (!motivo) continue;
    const clave = `${t.proyecto} ${motivo}`, grupo = grupos.get(clave);
    if (grupo) grupo.tareas.push(t.tarea);
    else grupos.set(clave, { proyecto: t.proyecto, tareas: [t.tarea], motivo });
  }
  return [...grupos.values()];
}
/** Si la tarea está terminada: su cierre vigente no puede tener una observación en contra. */
function hecha(v: Vista, proyecto: string, id: string, backlog: Backlog | null, carpeta: string): Hecha | null {
  const vale = cierreVigente(v, proyecto, id, backlog, carpeta);
  return vale && vale.bien !== false ? vale : null;
}
/**
 * El cierre de otra ejecución cuya revisión pendiente puede resolverse en esta, sin volver a implementar. Si otra lo observó no
 * alcanza con otra opinión: hay que corregirlo. Lo que observó esta misma ejecución sí lo puede volver a mirar.
 */
function revisionHeredada(v: Vista, proyecto: string, id: string, backlog: Backlog | null, carpeta: string): Hecha | null {
  const vale = cierreVigente(v, proyecto, id, backlog, carpeta);
  if (!vale || vale.firme || vale.ejecucion === v.mandato.id) return null;
  const observaOtra = (v.historia.dictamenes.get(claveTarea(proyecto, id)) ?? []).some((d) => d.dictamenes.get(vale.commit) === false);
  return observaOtra ? null : vale;
}

function exigirLibre(v: Vista, carpeta: string, clave: string): void {
  for (const o of v.historia.ocupadas) {
    if (fisica(o.ruta) === fisica(carpeta)) throw new Error(`${carpeta} ya tiene un escritor: ${o.quien}, en la ejecución ${o.ejecucion}`);
  }
  for (const [otra, t] of v.estado.tareas) {
    if (otra !== clave && t.estado === "en curso" && fisica(t.ruta) === fisica(carpeta)) throw new Error(`${carpeta} ya tiene un escritor: ${t.tarea}, sesión ${t.sesion}`);
  }
  // Pausar una tarea no detiene a quien la implementa.
  for (const d of v.estado.delegaciones.values()) {
    const t = d.proyecto && d.tarea ? v.estado.tareas.get(claveTarea(d.proyecto, d.tarea)) : undefined;
    if (t && !d.terminada && d.rol === "implementación" && claveTarea(d.proyecto!, d.tarea!) !== clave && fisica(t.ruta) === fisica(carpeta)) throw new Error(`${carpeta} ya tiene un escritor: la delegación ${d.id} sigue abierta`);
  }
}

export function empezar(c: Contexto, proyecto: string, id: string, ruta?: string): Evento {
  return transaccion(c, (v, ahora) => {
    exigirSesion(c, v);
    exigirAbierta(v.mandato, ahora);
    const carpeta = carpetaDeTrabajo(v, proyecto, ruta);
    const { tarea, backlog } = definicion(v, carpeta, proyecto, id);
    const previa = v.estado.tareas.get(claveTarea(proyecto, id));
    if (previa) throw new Error(`${id} ya está ${previa.estado}. Usá tomar`);
    const previaAjena = v.historia.previas.get(claveTarea(proyecto, id));
    const ya = hecha(v, proyecto, id, backlog, carpeta);
    if (ya) throw new Error(`${id} ya se completó en la ejecución ${ya.ejecucion}. Creá otra tarea para cambiarla`);
    for (const necesaria of tarea.depende) {
      if (hecha(v, proyecto, necesaria, backlog, carpeta)) continue;
      const motivo = pierdeVigencia(v, proyecto, necesaria, backlog, carpeta);
      throw new Error(`${id} depende de ${necesaria}${motivo ? `: ${motivo}` : ""}`);
    }
    exigirLibre(v, carpeta, claveTarea(proyecto, id));
    const sucios = pendientes(carpeta);
    if (sucios.length) throw new Error(`${proyecto} tiene cambios sin commit: ${sucios.slice(0, 5).join(", ")}`);
    const base = cabeza(carpeta);
    return {
      tipo: "tarea.empezada", proyecto, tarea: id, commit: base,
      datos: { titulo: tarea.titulo, objetivo: tarea.objetivo, riesgo: tarea.riesgo, aceptacion: tarea.aceptacion, ruta: carpeta, base, definicion: huellaTarea(tarea, backlog), verificar: tarea.verificar, ...(previaAjena ? { antecedente: resumen(v, claveTarea(proyecto, id), previaAjena) } : {}) },
    };
  });
}

function enCurso(c: Contexto, v: Vista, proyecto: string, id: string): TareaViva {
  const t = v.estado.tareas.get(claveTarea(proyecto, id));
  if (!t || t.estado !== "en curso") throw new Error(`${id} no está en curso`);
  if (t.sesion !== c.sesion) throw new Error(`${id} pertenece a la sesión ${t.sesion}. Usá tomar para continuarla`);
  return t;
}

export function retomar(c: Contexto, proyecto: string, id: string, motivo: string | undefined): Evento {
  return transaccion(c, (v, ahora) => {
    exigirSesion(c, v);
    if (fase(v.mandato, ahora) === "vencida") exigirAbierta(v.mandato, ahora);
    const t = v.estado.tareas.get(claveTarea(proyecto, id));
    if (!t) throw new Error(`${id} no se empezó`);
    const carpeta = carpetaDeTrabajo(v, proyecto, t.ruta);
    const ajena = hecha(v, proyecto, id, leerBacklog(carpeta, proyecto), carpeta);
    // Se reabre lo que dejó de valer: una observación, un commit que ya no está, la evidencia perdida, otro pedido o un registro incompleto.
    if (ajena) throw new Error(ajena.ejecucion === v.mandato.id ? `${id} ya está completada. Creá otra tarea para cambiarla` : `${id} ya se completó en la ejecución ${ajena.ejecucion}. No hay nada que retomar`);
    exigirLibre(v, carpeta, claveTarea(proyecto, id));
    if (!desciende(carpeta, t.base, "HEAD")) throw new Error(`La base ${t.base.slice(0, 7)} ya no está en la historia. Revisá antes de seguir`);
    return {
      tipo: "tarea.retomada", proyecto, tarea: id, commit: cabeza(carpeta),
      datos: { motivo: exigirTexto(motivo, "motivo"), sesionAnterior: t.sesion, sinCommit: pendientes(carpeta).length },
    };
  });
}

export type Cierre = { evento: Evento; verificaciones: Verificacion[]; certificacion: string; /** Si los controles corrieron en una copia limpia y no en la carpeta de trabajo. */ limpia: boolean };
const peorRiesgo = (a: string, b: Riesgo): Riesgo => RIESGOS[Math.max(RIESGOS.indexOf(a as Riesgo), RIESGOS.indexOf(b))]!;

/** Todo lo que debe seguir siendo cierto antes y después de verificar. Devuelve el commit que se cierra. */
function condiciones(c: Contexto, v: Vista, ahora: Date, proyecto: string, id: string, motivoCambio: string | undefined): { t: TareaViva; d: Definicion; punta: string; cambio: boolean } {
  exigirSesion(c, v);
  if (fase(v.mandato, ahora) === "vencida") throw new Error("El mandato venció. Pausá la tarea y consolidá lo hecho");
  const t = enCurso(c, v, proyecto, id);
  if (t.fallos >= v.mandato.limites.intentos) throw new Error(`${id} ya consumió ${t.fallos} intentos. Reevaluá y bloqueala`);
  carpetaDeTrabajo(v, proyecto, t.ruta);
  const d = definicion(v, t.ruta, proyecto, id);
  const sucios = pendientes(t.ruta);
  if (sucios.length) throw new Error(`Hay cambios sin commit: ${sucios.slice(0, 5).join(", ")}`);
  const punta = cabeza(t.ruta);
  if (punta === t.base) throw new Error("No hay ningún commit nuevo");
  if (!desciende(t.ruta, t.base, punta)) throw new Error("La base ya no está en la historia de la rama");
  const comandos = [...d.backlog.verificar, ...d.tarea.verificar];
  const afloja = aflojaControles(t.ruta, t.base, punta, comandos), otroPedido = huellaTarea(d.tarea, d.backlog) !== t.definicion;
  const cambio = afloja || otroPedido;
  if (cambio && !lleno(motivoCambio)) throw new Error(`${otroPedido ? "La aceptación, el riesgo o el verificador cambiaron" : "Una prueba perdió líneas o cambió un comando de package.json"} desde que empezó. Explicá el motivo`);
  return { t, d, punta, cambio };
}

export async function cerrar(c: Contexto, proyecto: string, id: string, motivoCambio?: string): Promise<Cierre> {
  if (!esId(proyecto) || !esId(id)) throw new Error("Proyecto o tarea inválidos");
  // El candado cubre toda la verificación. Si el proceso muere, el sistema lo libera.
  const exclusivo = tomar(c.carpeta, `cierre-${proyecto}-${id}`, 0);
  if (!exclusivo) throw new Error(`${id} ya se está verificando`);
  try {
    const { v, t, d, punta, cambio } = conCandado(c.carpeta, "ejecucion", () => {
      const v = ver(c);
      return { v, ...condiciones(c, v, fijarHora(c, v, c.reloj()), proyecto, id, motivoCambio) };
    });
    exigirNode(t.ruta);
    const correr = (comandos: string[], donde: string) => verificar(comandos, donde, v.mandato.limites.minutosVerificador, c.carpeta, `${proyecto}-${id}-${punta.slice(0, 7)}`);
    const comandos = [...d.backlog.verificar, ...d.tarea.verificar], preparar = d.backlog.preparar;
    const { verificaciones, ensuciada, movida } = preparar === null ? { verificaciones: await correr(comandos, t.ruta), ensuciada: [], movida: false }
      : await enCopiaLimpia(t.ruta, punta, `${fisica(c.carpeta)} ${claveTarea(proyecto, id)}`, async (copia) => {
        const previas: Verificacion[] = [];
        for (const comando of preparar) {
          const [r] = await correr([comando], copia);
          // Todavía no se probó el trabajo. Puede ser la red, así que no cuenta como un intento.
          if (r!.codigo !== 0) throw new Error([`No se pudo preparar la copia limpia: ${comando} (${r!.codigo}), ver ${r!.salida}. No gastó un intento`, ...cierresSinConfirmar([r!])].join(" · "));
          previas.push(r!);
        }
        // Preparar puede correr un script que cambia de versión. Lo que se pruebe ahí no diría nada de este commit.
        if (cabeza(copia) !== punta) throw new Error("La preparación cambió el commit de la copia, así que no se probó este. No gastó un intento");
        return { verificaciones: [...previas, ...await correr(comandos, copia)], ensuciada: pendientes(copia), movida: cabeza(copia) !== punta };
      });
    const fallidas = verificaciones.filter((r) => r.codigo !== 0);
    let impedimento: string | null = fallidas.length ? `No pasó: ${fallidas.map((f) => `${f.comando} (${f.codigo}), ver ${f.salida}`).join(" · ")}` : null;
    if (!impedimento) {
      const ensucio = [...ensuciada, ...pendientes(t.ruta)];
      if (ensucio.length) impedimento = `El verificador modificó el proyecto: ${ensucio.slice(0, 5).join(", ")}`;
      else if (movida) impedimento = "Un control cambió el commit de la copia, así que no se probó todo sobre este";
      else if (cabeza(t.ruta) !== punta) impedimento = "Apareció otro commit durante la verificación. Repetila";
    }
    transaccion(c, () => ({
      tipo: "tarea.verificada", proyecto, tarea: id, commit: punta,
      datos: { resultado: impedimento ? "fallo" : "paso", verificaciones, limpia: preparar !== null, ...(impedimento ? { impedimento: impedimento.slice(0, 1000) } : {}), ...(cambio ? { definicionCambiada: motivoCambio } : {}) },
    }));
    if (impedimento) throw new Error([impedimento, ...cierresSinConfirmar(fallidas)].join(" · "));
    // Riesgo alto o crítico, o un verificador cambiado en el camino, exigen un dictamen independiente de este mismo commit.
    let certificacion = "";
    const evento = transaccion(c, (actual, ahora) => {
      const vigente = condiciones(c, actual, ahora, proyecto, id, motivoCambio);
      if (vigente.punta !== punta) throw new Error("Apareció otro commit durante la verificación. Repetila");
      const riesgo = peorRiesgo(vigente.t.riesgo, vigente.d.tarea.riesgo);
      certificacion = actual.danada ? "sin evidencia" : certificar(dictamen(actual, claveTarea(proyecto, id), punta), vigente.t.exigeRevision || cambio || riesgo === "alto" || riesgo === "critico");
      return { tipo: "tarea.completada", proyecto, tarea: id, commit: punta, datos: { base: vigente.t.base, certificacion, riesgo, aceptacion: vigente.d.tarea.aceptacion, verificar: vigente.d.tarea.verificar } };
    });
    return { evento, verificaciones, certificacion, limpia: preparar !== null };
  } finally {
    exclusivo.soltar();
  }
}

/** Señal de costo, independiente de la certificación. En registros viejos una delegación puede repetir su dictamen. */
export function reevaluar(eventos: readonly Evento[], proyecto: string, tarea: string): boolean {
  const rondas = new Set<string>();
  const bajas = new Set(eventos.filter((e) => e.tipo === "delegacion.terminada" && deBaja(e.datos["resultado"])).map((e) => e.datos["delegacion"]));
  for (const e of eventos) {
    if (e.tipo !== "tarea.revisada" || e.proyecto !== proyecto || e.tarea !== tarea) continue;
    const id = e.datos["delegacion"];
    if (e.datos["resultado"] === "aprobada") { if (!bajas.has(id)) rondas.clear(); }
    else if (e.datos["resultado"] === "observada" && typeof id === "string") rondas.add(id);
  }
  return rondas.size >= 3;
}

/**
 * El dictamen lo firma una delegación de revisión registrada para esa tarea, nunca una sesión que la escribió.
 * `referencia` dice dónde está el resultado original del revisor, por ejemplo una ruta o un hilo.
 */
export function revisarTarea(c: Contexto, proyecto: string, id: string, d: { delegacion: string; resultado: string; hallazgos: string; commit: string; referencia?: string }): Evento {
  return transaccion(c, (v) => {
    exigirSesion(c, v);
    const t = v.estado.tareas.get(claveTarea(proyecto, id));
    const revisor = v.estado.delegaciones.get(d.delegacion);
    if (!t && !revisor?.commit) throw new Error(`${id} no se empezó`);
    if (!["aprobada", "observada"].includes(d.resultado)) throw new Error("resultado admite aprobada u observada");
    if (!revisor || revisor.rol !== "revisión" || revisor.proyecto !== proyecto || revisor.tarea !== id) throw new Error(`${d.delegacion} no es una delegación de revisión de ${id}`);
    if (deBaja(revisor.resultado)) throw new Error(`${d.delegacion} se dio de baja y ya no puede dictaminar`);
    if (v.eventos.some((e) => e.tipo === "tarea.revisada" && e.datos["delegacion"] === d.delegacion)) throw new Error(`${d.delegacion} ya dictaminó. Otra revisión lleva otra delegación`);
    if (revisor.commit) {
      if (d.commit !== revisor.commit) throw new Error(`${d.delegacion} se encargó para el commit ${revisor.commit}`);
    } else if (!/^[0-9a-f]{40}$/.test(d.commit) || !desciende(t!.ruta, t!.base, d.commit)) {
      // Tras fusionar, lo que falta revisar puede venir de otra ejecución y no descender de esta base.
      const carpeta = v.mandato.proyectos[proyecto]!.ruta;
      if (cierreVigente(v, proyecto, id, leerBacklog(carpeta, proyecto), carpeta)?.commit !== d.commit) throw new Error("El commit revisado debe ser un SHA completo posterior a la base");
    }
    return { tipo: "tarea.revisada", proyecto, tarea: id, commit: d.commit, datos: { delegacion: d.delegacion, modelo: revisor.modelo, resultado: d.resultado, hallazgos: exigirTexto(d.hallazgos, "hallazgos"), ...(d.referencia !== undefined ? { referencia: exigirTexto(d.referencia, "referencia") } : {}) } };
  });
}

export function detener(c: Contexto, tipo: "tarea.bloqueada" | "tarea.pausada", proyecto: string, id: string, motivo: string | undefined): Evento {
  if (tipo !== "tarea.bloqueada" && tipo !== "tarea.pausada") throw new Error("Solo se puede bloquear o pausar");
  return transaccion(c, (v) => {
    enCurso(c, v, proyecto, id);
    return { tipo, proyecto, tarea: id, datos: { motivo: exigirTexto(motivo, "motivo") } };
  });
}

/** Acepta el cierre vigente, con su commit y lo que se pedía. Si después se retoma, lo nuevo espera otra respuesta. `visto` es el commit que miró el usuario: sin él podría aceptarse una versión posterior. */
export function aceptar(c: Contexto, proyecto: string, id: string, cita: string | undefined, visto: string | undefined): Evento {
  return transaccion(c, (v) => {
    const t = v.estado.tareas.get(claveTarea(proyecto, id));
    const cierre = t?.estado === "completada" ? t.cierres.at(-1) : undefined;
    if (!cierre) throw new Error(`${id} no está completada`);
    if (!visto) throw new Error("Falta --commit con la versión que vio el usuario");
    if (!/^[0-9a-f]{7,40}$/.test(visto) || !cierre.commit.startsWith(visto)) throw new Error(`El cierre vigente de ${id} es ${cierre.commit}, no ${visto}. Mostrale esa versión al usuario antes de aceptar`);
    return { tipo: "tarea.aceptada", proyecto, tarea: id, commit: cierre.commit, datos: { cita: exigirTexto(cita, "la cita textual del usuario"), aceptacion: cierre.aceptacion } };
  });
}

/** Observación posterior. No modifica cierres, dictámenes ni la aceptación del usuario. */
export function balance(c: Contexto, objetivo: string, resultado: string, texto: string, defectos?: string): Evento {
  return transaccion(c, (v) => {
    if (!v.estado.cerrada) throw new Error("El balance se anota después de cerrar la ejecución");
    const o = v.mandato.objetivos.find((x) => x.id === objetivo);
    if (!o) throw new Error("Objetivo fuera del mandato");
    if (!["cumplido", "parcial", "fallido", "sin-verificar"].includes(resultado)) throw new Error("Resultado de balance inválido");
    if (defectos !== undefined && (!/^\d+$/.test(defectos) || !Number.isSafeInteger(Number(defectos)))) throw new Error("Defectos requiere una cantidad entera no negativa");
    return { tipo: "hito.registrado", proyecto: o.proyecto, datos: { balance: objetivo, resultado, texto: exigirTexto(texto, "evidencia del resultado"), defectos: defectos === undefined ? null : Number(defectos) } };
  });
}

function decisionAnotada(v: Vista, cual: string | undefined): Evento {
  const buscada = exigirTexto(cual, "decision");
  const halladas = v.eventos.filter((e) => e.tipo === "decision.registrada" && (e.id === buscada || e.datos["decision"] === buscada));
  if (halladas.length !== 1) throw new Error(halladas.length ? `Hay ${halladas.length} decisiones con ese nombre. Usá el id: ${halladas.map((e) => e.id).join(", ")}` : "No hay una decisión con ese nombre o id");
  return halladas[0]!;
}
/** Lo que el usuario necesita para responder sin reconstruir la noche. */
const EXPLICACION = ["recomendacion", "siAprobas", "siRechazas"] as const;
export function detallar(c: Contexto, cual: string | undefined, valores: { [campo: string]: string | undefined }): Evento {
  return transaccion(c, (v) => {
    exigirSesion(c, v);
    const e = decisionAnotada(v, cual);
    return { tipo: "decision.detallada", ...(e.proyecto ? { proyecto: e.proyecto } : {}), datos: { referencia: e.id, decision: e.datos["decision"], ...Object.fromEntries(EXPLICACION.map((k) => [k, exigirTexto(valores[k], k)])) } };
  });
}

/** Respuesta del usuario a una decisión anotada. Vale la última y, como la aceptación, puede llegar después del plazo. */
export function decidir(c: Contexto, cual: string | undefined, resultado: string | undefined, cita: string | undefined): Evento {
  return transaccion(c, (v) => {
    const e = decisionAnotada(v, cual);
    if (!["ratificada", "rechazada", "postergada"].includes(resultado ?? "")) throw new Error("resultado admite ratificada, rechazada o postergada");
    return { tipo: "decision.resuelta", ...(e.proyecto ? { proyecto: e.proyecto } : {}), datos: { referencia: e.id, decision: e.datos["decision"], resultado: resultado!, cita: exigirTexto(cita, "la cita textual del usuario") } };
  });
}

/** Las cuotas que ya midió esta ejecución. */
const medidas = (v: Vista): Cuota[] => v.eventos.filter((e) => e.tipo === "cuota.medida").map((e) => e.datos as Cuota);

export function delegar(c: Contexto, d: { delegacion: string; proveedor: string; modelo: string; esfuerzo: string; rol: string; encargo: string; proyecto: string; tarea: string; motivo?: string }, cache?: string): Evento {
  // Conservá la medida aun si el tope impide encargar trabajo. La transacción siguiente vuelve a comprobar el mandato.
  const vista = ver(c);
  if (Object.hasOwn(vista.mandato.cuotas, d.proveedor)) {
    const medida = transaccion(c, (v, ahora) => {
      exigirSesion(c, v);
      exigirAbierta(v.mandato, ahora);
      exigirDelegado(v.mandato, d.proveedor, d.modelo, d.esfuerzo, d.motivo);
      const topes = { [d.proveedor]: v.mandato.cuotas[d.proveedor]! };
      return { tipo: "cuota.medida", datos: { ...medirCuotas(topes, ahora, cache, medidas(v))[0]! } };
    });
    const agotada = (medida.datos as Cuota).ventanas.find((w) => w.estado === "agotada");
    if (agotada) throw new Error(`${d.proveedor}/${agotada.id}: cuota agotada (${agotada.usado} %). No se delegó.`);
  }
  return transaccion(c, (v, ahora) => {
    exigirSesion(c, v);
    exigirAbierta(v.mandato, ahora);
    exigirDelegado(v.mandato, d.proveedor, d.modelo, d.esfuerzo, d.motivo);
    if (!["implementación", "revisión", "investigación", "prueba"].includes(d.rol)) throw new Error("rol admite implementación, revisión, investigación o prueba");
    if (!esId(d.delegacion)) throw new Error("delegacion necesita un identificador simple");
    if (v.estado.delegaciones.has(d.delegacion)) throw new Error(`La delegación ${d.delegacion} ya existe`);
    exigirTexto(d.encargo, "encargo");
    const { proyecto, tarea, ...datos } = d;
    // Se delega una tarea empezada. Así hereda un objetivo autorizado y su carpeta.
    const t = v.estado.tareas.get(claveTarea(proyecto, tarea));
    if (!t) {
      // La excepción es revisar lo que otra ejecución cerró. Se comprueban los mismos permisos y queda atado a ese commit.
      if (d.rol !== "revisión" || !v.historia.todas.has(claveTarea(proyecto, tarea))) throw new Error(`${proyecto}/${tarea} no se empezó`);
      const carpeta = carpetaDeTrabajo(v, proyecto, undefined);
      const heredada = revisionHeredada(v, proyecto, tarea, definicion(v, carpeta, proyecto, tarea).backlog, carpeta);
      if (!heredada) throw new Error(`${proyecto}/${tarea} no se empezó acá ni tiene una revisión heredada que se pueda resolver sin corregirla`);
      return { tipo: "delegacion.iniciada", proyecto, tarea, commit: heredada.commit, datos: { ...datos, cerradaEn: heredada.ejecucion } };
    }
    if (d.rol === "implementación") {
      if (t.estado !== "en curso") throw new Error(`${d.tarea} está ${t.estado}. No admite otro escritor`);
      const otra = [...v.estado.delegaciones.values()].find((x) => !x.terminada && x.rol === "implementación" && x.proyecto === d.proyecto && x.tarea === d.tarea);
      if (otra) throw new Error(`${d.tarea} ya está delegada en ${otra.id}`);
    }
    return { tipo: "delegacion.iniciada", proyecto, tarea, datos };
  });
}

export function terminarDelegacion(c: Contexto, delegacion: string, resultado: string | undefined, nota: string | undefined): Evento {
  return transaccion(c, (v) => {
    const d = v.estado.delegaciones.get(delegacion);
    // Una revisión que resultó equivocada se puede dar de baja después. Nunca al revés. Con la ejecución cerrada ya no se
    // pueden iniciar sesiones, así que no se exige una, igual que al aceptar.
    const retira = d?.rol === "revisión" && deBaja(resultado) && !deBaja(d.resultado);
    if (!retira || !v.estado.cerrada) exigirSesion(c, v);
    if (!d) throw new Error(`No existe la delegación ${delegacion}`);
    if (d.terminada && !retira) throw new Error(`La delegación ${delegacion} ya terminó`);
    if (!["util", "parcial", "descartada", "cancelada"].includes(resultado ?? "")) throw new Error("resultado admite util, parcial, descartada o cancelada");
    return { tipo: "delegacion.terminada", ...(d.proyecto ? { proyecto: d.proyecto } : {}), ...(d.tarea ? { tarea: d.tarea } : {}), datos: { delegacion, resultado, nota: exigirTexto(nota, "nota") } };
  });
}

const DESCRIPTIVOS = {
  hito: { tipo: "hito.registrado", campos: ["texto"] },
  decision: { tipo: "decision.registrada", campos: ["decision", "clase", "texto", "motivo"] },
  mejora: { tipo: "mejora.registrada", campos: ["mejora", "problema", "solucion", "motivo", "efecto", "limites", "estado"] },
  intervencion: { tipo: "intervencion.registrada", campos: ["texto"] },
} as const;
export type Descriptivo = keyof typeof DESCRIPTIVOS;
export const esDescriptivo = (v: string): v is Descriptivo => Object.hasOwn(DESCRIPTIVOS, v);

/** Hechos que describen y no cambian el estado de ninguna tarea. */
export function registrar(c: Contexto, clase: Descriptivo, valores: { [campo: string]: string | undefined }, extra: { proyecto?: string; tarea?: string; commit?: string } = {}): Evento {
  if (!esDescriptivo(clase)) throw new Error("tipo admite hito, decision, mejora o intervencion");
  const { tipo, campos } = DESCRIPTIVOS[clase];
  return transaccion(c, (v) => {
    exigirSesion(c, v);
    const datos: Datos = {};
    for (const campo of campos) datos[campo] = exigirTexto(valores[campo], campo);
    if (clase === "mejora" && !["experimental", "adoptada", "revertida"].includes(String(datos["estado"]))) throw new Error("estado admite experimental, adoptada o revertida");
    if (clase === "decision" && !["autonoma", "ratificar", "estrategica"].includes(String(datos["clase"]))) throw new Error("clase admite autonoma, ratificar o estrategica");
    if (clase === "decision" && datos["clase"] !== "autonoma") for (const campo of EXPLICACION) datos[campo] = exigirTexto(valores[campo], campo);
    if (extra.proyecto && !Object.hasOwn(v.mandato.proyectos, extra.proyecto)) throw new Error(`${extra.proyecto} no está en el mandato`);
    // Se copian solo estos campos. Uno de más podría cambiar el tipo del hecho.
    const { proyecto, tarea, commit } = extra;
    return { tipo, ...(proyecto ? { proyecto } : {}), ...(tarea ? { tarea } : {}), ...(commit ? { commit } : {}), datos };
  });
}

export function medir(c: Contexto, cache = join(homedir(), ".t3", "caches")): Cuota[] {
  const v = ver(c), cuotas = medirCuotas(v.mandato.cuotas, c.reloj(), cache, medidas(v));
  for (const q of cuotas) transaccion(c, () => ({ tipo: "cuota.medida", datos: { ...q } }));
  return cuotas;
}

/** Cómo quedó una tarea en otra ejecución, para quien la continúa. */
function resumen(v: Vista, clave: string, { ejecucion, tarea: t, danada }: Previa): string {
  const observada = t.commit !== null && dictamen(v, clave, t.commit) === false;
  return `${danada ? "registro dañado, confirmá antes de repetir: " : ""}${observada ? "observada" : t.estado} en ${ejecucion}${t.commit ? `, commit ${t.commit.slice(0, 7)}` : ""}${t.motivo ? `. ${t.motivo}` : ""}`;
}
export type Candidata = Tarea & { proyecto: string; antecedente: string | null };
/** Sigue el orden de los objetivos del mandato y, dentro de cada uno, el del backlog. */
export function candidatas(v: Vista): Candidata[] {
  const lista: Candidata[] = [];
  for (const [proyecto, p] of Object.entries(v.mandato.proyectos)) {
    const backlog = leerBacklog(p.ruta, proyecto);
    for (const t of backlog?.tareas ?? []) {
      const clave = claveTarea(proyecto, t.id);
      if (v.estado.tareas.has(clave) || hecha(v, proyecto, t.id, backlog, p.ruta)) continue;
      if (!v.mandato.objetivos.some((o) => o.id === t.objetivo && o.proyecto === proyecto)) continue;
      const previa = v.historia.previas.get(clave);
      if (t.depende.every((d) => hecha(v, proyecto, d, backlog, p.ruta))) lista.push({ ...t, proyecto, antecedente: previa ? resumen(v, clave, previa) : null });
    }
  }
  const orden = new Map(v.mandato.objetivos.map((o, i) => [o.id, i]));
  return lista.sort((a, b) => (orden.get(a.objetivo) ?? 0) - (orden.get(b.objetivo) ?? 0));
}

export type RevisionPendiente = {
  proyecto: string; tarea: string;
  /** Quién la cerró y qué commit hay que mirar. */
  ejecucion: string; commit: string; origen: "propia" | "heredada";
  /** Alguien ya la miró y pidió cambios. */
  observada: boolean;
  /** Alcanza con delegar una revisión en esta ejecución. Si no, hay que corregirla, volver a cerrarla o tener otro mandato. */
  delegable: boolean;
  detalle: string;
};
/** Lo terminado que espera una revisión, acá o en otra ejecución. No se pierde por empezar otra noche. */
export function revisionesPendientes(v: Vista): RevisionPendiente[] {
  return [...new Set([...v.estado.tareas.keys(), ...v.historia.previas.keys()])].flatMap((clave): RevisionPendiente[] => {
    const corte = clave.indexOf("/"), proyecto = clave.slice(0, corte), tarea = clave.slice(corte + 1);
    const ruta = v.mandato.proyectos[proyecto]!.ruta, backlog = leerBacklog(ruta, proyecto);
    const propia = v.estado.tareas.get(clave), previa = v.historia.previas.get(clave);
    const ultima = propia ? { ejecucion: v.mandato.id, tarea: propia, danada: v.danada } : previa!;
    // Se señala el cierre que vale, no el que se tocó último.
    const vale = cierreVigente(v, proyecto, tarea, backlog, ruta);
    if (vale?.bien === false && ultima.tarea.estado === "completada") {
      return [{ proyecto, tarea, ejecucion: vale.ejecucion, commit: vale.commit, origen: vale.ejecucion === v.mandato.id ? "propia" : "heredada", observada: true, delegable: false, detalle: `${clave} · observada en ${vale.ejecucion}, commit ${vale.commit.slice(0, 7)}` }];
    }
    if (vale && vale.bien !== false) {
      if (vale.firme) return [];
      const objetivo = backlog?.tareas.find((t) => t.id === tarea)?.objetivo;
      const autorizada = propia !== undefined || v.mandato.objetivos.some((o) => o.id === objetivo && o.proyecto === proyecto);
      return [{ proyecto, tarea, ejecucion: vale.ejecucion, commit: vale.commit, origen: vale.ejecucion === v.mandato.id ? "propia" : "heredada", observada: false, delegable: autorizada, detalle: `${clave} · completada en ${vale.ejecucion}, commit ${vale.commit.slice(0, 7)}` }];
    }
    // Sin un cierre que valga acá, queda lo que dice el registro: el propio o, si no se empezó, el último ajeno.
    const commit = ultima.tarea.commit;
    if (ultima.tarea.certificacion !== "pendiente de revisión" || !commit) return [];
    const bien = dictamen(v, clave, commit);
    if (bien) return [];
    return [{ proyecto, tarea, ejecucion: ultima.ejecucion, commit, origen: propia ? "propia" : "heredada", observada: bien === false, delegable: propia !== undefined && bien === undefined, detalle: `${clave} · ${resumen(v, clave, ultima)}` }];
  });
}
/** Solo las de otras ejecuciones, en una línea cada una. */
export const revisionesHeredadas = (v: Vista): string[] => revisionesPendientes(v).filter((r) => r.origen === "heredada").map((r) => r.detalle);

export type Situacion = { tarea: string; proyecto: string; estado: string; sesion: string; ruta: string; minutosSinRegistro: number; commits: string[]; sinCommit: string[]; aviso: string | null };
/** Contrasta el registro con Git y el disco antes de repetir una operación interrumpida. */
export function reconciliar(c: Contexto, v: Vista): Situacion[] {
  return [...v.estado.tareas.values()].filter((t) => t.estado !== "completada").map((t) => {
    const comun = { tarea: t.tarea, proyecto: t.proyecto, estado: t.estado, sesion: t.sesion, ruta: t.ruta, minutosSinRegistro: Math.round((instante(c, v, c.reloj()).getTime() - Date.parse(t.actualizada)) / 60_000) };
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

/** Comprueba que cada salida citada como evidencia siga en disco y sin cambios. */
export async function auditar(c: Contexto, v: Vista): Promise<Problema[]> {
  const problemas: Problema[] = [];
  for (const e of v.eventos.filter((x) => x.tipo === "tarea.verificada")) {
    for (const r of e.datos["verificaciones"] as Verificacion[]) {
      const huella = await huellaArchivo(join(c.carpeta, r.salida));
      if (huella !== r.sha256) problemas.push({ archivo: r.salida, linea: 0, motivo: huella === null ? "falta la evidencia" : "la evidencia cambió después de registrarse" });
    }
  }
  return problemas;
}

export function cerrarEjecucion(c: Contexto, motivo: string | undefined): Evento {
  return transaccion(c, (v) => {
    exigirEjecucion(v);
    const abiertas = [...v.estado.tareas.values()].filter((t) => t.estado === "en curso").map((t) => t.tarea);
    if (abiertas.length) throw new Error(`Pausá, bloqueá o cerrá primero: ${abiertas.join(", ")}`);
    return { tipo: "ejecucion.cerrada", datos: { motivo: exigirTexto(motivo, "motivo") } };
  });
}
export function terminarSesion(c: Contexto, motivo: string | undefined): Evento {
  return transaccion(c, (v) => {
    exigirSesion(c, v);
    return { tipo: "sesion.terminada", datos: { motivo: exigirTexto(motivo, "motivo") } };
  });
}
