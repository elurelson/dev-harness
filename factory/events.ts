/**
 * Registro de hechos de la fábrica. Un archivo JSONL por sesión, así cada archivo tiene un solo escritor.
 * Los consumidores (DevBoard, informe) leen; nunca escriben. Ver docs/registro.md.
 */
import { appendFileSync, closeSync, existsSync, fsyncSync, mkdirSync, openSync, readdirSync, readFileSync, readSync, statSync } from "node:fs";
import { randomUUID } from "node:crypto";
import { join } from "node:path";
import { conCandado } from "./lock.ts";

export const VERSION = 1;

export const TIPOS = [
  "ejecucion.abierta", "ejecucion.cerrada",
  "sesion.iniciada", "sesion.terminada",
  "tarea.empezada", "tarea.retomada", "tarea.verificada", "tarea.revisada",
  "tarea.completada", "tarea.bloqueada", "tarea.pausada", "tarea.aceptada",
  "delegacion.iniciada", "delegacion.terminada",
  "cuota.medida", "mejora.registrada", "decision.registrada", "decision.detallada", "decision.resuelta", "hito.registrado", "intervencion.registrada",
] as const;
export type Tipo = (typeof TIPOS)[number];

export type Datos = { [clave: string]: unknown };
export type Evento = {
  v: 1;
  id: string;
  n: number;
  ts: string;
  ejecucion: string;
  sesion: string;
  tipo: Tipo;
  arnes: string;
  proyecto?: string;
  tarea?: string;
  commit?: string;
  /** Hora leída cuando el reloj del equipo quedó por detrás de lo ya registrado. */
  reloj?: string;
  datos: Datos;
};
export type Problema = { archivo: string; linea: number; motivo: string };
export type Lectura = { eventos: Evento[]; problemas: Problema[] };

const ID = /^[a-z0-9][a-z0-9._-]{1,79}$/;
const FECHA = /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(\.\d+)?(Z|[+-]\d\d:\d\d)$/;
const SECRETOS = [
  /-----BEGIN [A-Z ]*PRIVATE KEY-----/, /\bsk-[A-Za-z0-9_-]{16,}/, /\bgh[pousr]_[A-Za-z0-9]{20,}/,
  /\bAKIA[0-9A-Z]{16}\b/, /\beyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\./, /\bxox[abprs]-[A-Za-z0-9-]{10,}/,
];
const LARGO_TEXTO = 4000;
const LARGO_LINEA = 64 * 1024;

export function esId(valor: unknown): valor is string {
  return typeof valor === "string" && ID.test(valor);
}

function* textos(valor: unknown): Generator<string> {
  if (typeof valor === "string") yield valor;
  else if (Array.isArray(valor)) for (const item of valor) yield* textos(item);
  else if (valor && typeof valor === "object") for (const [clave, item] of Object.entries(valor)) { yield clave; yield* textos(item); }
}

/** Devuelve el motivo del rechazo o null si el evento es válido. */
export function revisar(valor: unknown): string | null {
  if (!valor || typeof valor !== "object" || Array.isArray(valor)) return "no es un objeto";
  const e = valor as { [k: string]: unknown };
  if (e["v"] !== VERSION) return `versión no admitida: ${String(e["v"])}`;
  if (typeof e["id"] !== "string" || e["id"].length < 8) return "id inválido";
  if (!Number.isInteger(e["n"]) || (e["n"] as number) < 1) return "n inválido";
  if (typeof e["ts"] !== "string" || !FECHA.test(e["ts"]) || Number.isNaN(Date.parse(e["ts"]))) return "ts debe ser una fecha con zona horaria";
  if (!esId(e["ejecucion"])) return "ejecucion inválida";
  if (!esId(e["sesion"])) return "sesion inválida";
  if (!TIPOS.includes(e["tipo"] as Tipo)) return `tipo desconocido: ${String(e["tipo"])}`;
  if (typeof e["arnes"] !== "string" || !e["arnes"]) return "falta la revisión del arnés";
  for (const campo of ["proyecto", "tarea"]) if (e[campo] !== undefined && !esId(e[campo])) return `${campo} inválido`;
  if (e["reloj"] !== undefined && !(typeof e["reloj"] === "string" && FECHA.test(e["reloj"]))) return "reloj inválido";
  if (e["commit"] !== undefined && !(typeof e["commit"] === "string" && /^[0-9a-f]{40}$/.test(e["commit"]))) return "commit debe ser un SHA completo";
  if ((e["tipo"] as string).startsWith("tarea.") && (!e["proyecto"] || !e["tarea"])) return "una tarea necesita proyecto y tarea";
  if (!e["datos"] || typeof e["datos"] !== "object" || Array.isArray(e["datos"])) return "datos debe ser un objeto";
  return revisarTextos(e["datos"]);
}

/** Largo y secretos de todos los textos que haya dentro. Devuelve el motivo del rechazo o null. */
export function revisarTextos(valor: unknown): string | null {
  for (const texto of textos(valor)) {
    if (texto.length > LARGO_TEXTO) return "texto demasiado largo, guardalo como evidencia";
    if (SECRETOS.some((patron) => patron.test(texto))) return "parece contener un secreto";
  }
  return null;
}

/** Hora local con desplazamiento explícito, para que el registro se lea sin convertir. */
export function ahoraIso(fecha: Date): string {
  const minutos = -fecha.getTimezoneOffset();
  const signo = minutos < 0 ? "-" : "+";
  const dos = (n: number) => String(Math.trunc(Math.abs(n))).padStart(2, "0");
  const local = new Date(fecha.getTime() + minutos * 60_000).toISOString().slice(0, 23);
  return `${local}${signo}${dos(minutos / 60)}:${dos(minutos % 60)}`;
}

/** Lo que se agrega a una línea que quedó a medias antes de seguir en la próxima. */
const CORTE = " #cortada";

type Linea = { n: number; ts: string };
type Revisor = (valor: unknown) => string | null;

export function leerArchivo<T extends Linea>(ruta: string, nombre: string, validar: Revisor): { eventos: T[]; problemas: Problema[] } {
  const eventos: T[] = [];
  const problemas: Problema[] = [];
  const lineas = readFileSync(ruta, "utf8").split("\n");
  lineas.forEach((linea, i) => {
    if (!linea.trim()) return;
    let valor: unknown;
    try {
      valor = JSON.parse(linea);
    } catch {
      // Una línea a medias es un corte durante la escritura y el hecho no llegó a registrarse. Quien sigue escribiendo la deja marcada.
      // Cualquier otra que no se lee era un hecho y se perdió.
      problemas.push({ archivo: nombre, linea: i + 1, motivo: i === lineas.length - 1 || linea.endsWith(CORTE) ? "línea truncada por un corte" : "línea ilegible" });
      return;
    }
    const motivo = validar(valor);
    if (motivo) problemas.push({ archivo: nombre, linea: i + 1, motivo });
    else eventos.push(valor as T);
  });
  return { eventos, problemas };
}

/** Lee todas las sesiones, descarta repetidos por id y ordena por fecha. Informa huecos en vez de ocultarlos. */
export function leer(carpeta: string): Lectura {
  if (!existsSync(carpeta)) return { eventos: [], problemas: [] };
  const vistos = new Map<string, string>();
  const eventos: Evento[] = [];
  const problemas: Problema[] = [];
  for (const nombre of readdirSync(carpeta).filter((n) => n.endsWith(".jsonl")).sort()) {
    const leido = leerArchivo<Evento>(join(carpeta, nombre), nombre, revisar);
    problemas.push(...leido.problemas);
    let anterior = 0;
    for (const evento of leido.eventos) {
      const contenido = JSON.stringify(evento);
      const previo = vistos.get(evento.id);
      if (previo !== undefined) {
        if (previo !== contenido) problemas.push({ archivo: nombre, linea: evento.n, motivo: `id repetido con otro contenido: ${evento.id}` });
        continue;
      }
      vistos.set(evento.id, contenido);
      if (evento.n !== anterior + 1) problemas.push({ archivo: nombre, linea: evento.n, motivo: `falta un tramo: de ${anterior} a ${evento.n}` });
      anterior = evento.n;
      eventos.push(evento);
    }
  }
  eventos.sort((a, b) => Date.parse(a.ts) - Date.parse(b.ts) || (a.sesion === b.sesion ? a.n - b.n : a.sesion < b.sesion ? -1 : 1));
  return { eventos, problemas };
}

export type Nuevo = Pick<Evento, "ejecucion" | "sesion" | "tipo" | "arnes" | "datos"> & Partial<Pick<Evento, "proyecto" | "tarea" | "commit">>;

/**
 * Agrega un hecho y lo asegura en disco antes de volver. Un candado por sesión evita secuencias repetidas.
 * `posteriorA` es la última fecha que quien escribe ya leyó. Lo nuevo queda después aunque el reloj retroceda.
 */
export function agregar(carpeta: string, nuevo: Nuevo, reloj: Date = new Date(), posteriorA = 0): Evento {
  if (!esId(nuevo.sesion)) throw new Error("Evento rechazado: sesion inválida");
  mkdirSync(carpeta, { recursive: true });
  return conCandado(join(carpeta, ".."), `sesion-${nuevo.sesion}`, () =>
    agregarLinea<Evento>(join(carpeta, `${nuevo.sesion}.jsonl`), revisar, ({ n, ts, reloj }) => ({ v: 1, id: randomUUID(), n, ts, ...nuevo, ...reloj }), reloj, posteriorA));
}

/** Lo que fija el archivo y no quien escribe. `reloj` trae la hora leída solo si el equipo quedó atrasado. */
export type Sello = Linea & { reloj: { reloj?: string } };

/** Agrega una línea y la asegura en disco. Quien llama ya tiene el candado del archivo. */
export function agregarLinea<T extends Linea>(ruta: string, validar: Revisor, armar: (sello: Sello, previos: T[]) => T, reloj: Date, posteriorA = 0): T {
  let previos: T[] = [];
  let n = 1;
  let separador = "";
  let minimo = posteriorA;
  if (existsSync(ruta)) {
    const leido = leerArchivo<T>(ruta, ruta, validar);
    const { problemas } = leido;
    previos = leido.eventos;
    n = Math.max(0, ...previos.map((e) => e.n)) + 1;
    minimo = Math.max(minimo, ...previos.map((e) => Date.parse(e.ts)));
    const largo = statSync(ruta).size;
    if (largo > 0) {
      const fd = openSync(ruta, "r");
      const ultimo = Buffer.alloc(1);
      readSync(fd, ultimo, 0, 1, largo - 1);
      closeSync(fd);
      // Tras un corte a mitad de línea, empezar en una línea nueva para no contaminar el hecho siguiente.
      if (ultimo.toString() !== "\n") separador = `${problemas.at(-1)?.motivo.startsWith("línea truncada") ? CORTE : ""}\n`;
    }
  }
  const atrasado = reloj.getTime() <= minimo;
  const evento = armar({
    n, ts: ahoraIso(atrasado ? new Date(minimo + 1) : reloj),
    reloj: minimo - reloj.getTime() > 1000 ? { reloj: ahoraIso(reloj) } : {},
  }, previos);
  const motivo = validar(evento);
  if (motivo) throw new Error(`Evento rechazado: ${motivo}`);
  const linea = JSON.stringify(evento);
  if (Buffer.byteLength(linea) > LARGO_LINEA) throw new Error("Evento rechazado: demasiado grande");
  const fd = openSync(ruta, "a");
  try {
    appendFileSync(fd, `${separador}${linea}\n`);
    fsyncSync(fd);
  } finally {
    closeSync(fd);
  }
  return evento;
}
