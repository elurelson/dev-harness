/**
 * Hilos que usan el arnés sin una ejecución. Un archivo JSONL por hilo, aparte de `.devharness/fabrica`.
 * Es un aviso para quien mira DevBoard: no da permisos, no es evidencia y ninguna otra orden lo lee. Ver docs/registro.md.
 */
import { createHash, randomUUID } from "node:crypto";
import { existsSync, mkdirSync, readFileSync } from "node:fs";
import { basename, dirname, join, resolve } from "node:path";
import { parseArgs } from "node:util";
import { agregarLinea, revisarTextos } from "./events.ts";
import { cabeza, git, raizDe, rama } from "./git.ts";
import { conCandado } from "./lock.ts";

const RESULTADOS = ["terminado", "a-medias", "abandonado"] as const;
type Resultado = (typeof RESULTADOS)[number];
/** Quién revisó, según el propio agente: otra sesión, solo quien hizo el trabajo o nadie. */
const REVISORES = ["otro", "yo", "nadie"] as const;
const TIPOS = ["hilo.empezado", "hilo.avance", "hilo.terminado"] as const;

export type HechoHilo = {
  v: 1;
  id: string;
  n: number;
  ts: string;
  /** Id del hilo tal como lo da la herramienta. */
  hilo: string;
  tipo: (typeof TIPOS)[number];
  arnes: string;
  texto?: string;
  /** Copia de trabajo, repositorio al que pertenece y nombre de ese repositorio. Solo en `hilo.empezado`. */
  carpeta?: string;
  repositorio?: string;
  proyecto?: string;
  herramienta?: string;
  modelo?: string;
  /** Commit de la carpeta al empezar. */
  base?: string;
  rama?: string;
  resultado?: Resultado;
  /** Commit de la carpeta al terminar, solo si cambió. */
  commit?: string;
  /** Solo en `hilo.terminado`. Si falta, no se sabe. */
  reviso?: (typeof REVISORES)[number];
  reloj?: string;
};

/** Una frase. Más que esto ya sería contar la conversación. */
const LARGO_FRASE = 300;
/** Menos que en la fábrica: es preferible no figurar que hacer esperar. */
const ESPERA_MS = 3000;
const SHA = /^[0-9a-f]{40}$/;

export function revisarHilo(valor: unknown): string | null {
  if (!valor || typeof valor !== "object" || Array.isArray(valor)) return "no es un objeto";
  const { v, n, ...resto } = valor as { [k: string]: unknown };
  if (v !== 1) return `versión no admitida: ${String(v)}`;
  if (!Number.isInteger(n) || (n as number) < 1) return "n inválido";
  for (const campo of ["id", "ts", "hilo", "tipo", "arnes"]) if (!resto[campo]) return `falta ${campo}`;
  if (Object.values(resto).some((x) => typeof x !== "string")) return "los campos deben ser texto";
  const e = resto as { [k: string]: string };
  if (Number.isNaN(Date.parse(e["ts"]!))) return "ts inválido";
  if (!(TIPOS as readonly string[]).includes(e["tipo"]!)) return `tipo desconocido: ${e["tipo"]}`;
  if (e["tipo"] === "hilo.empezado" && !(e["texto"] && e["carpeta"] && e["proyecto"])) return "empezar necesita texto, carpeta y proyecto";
  if (e["tipo"] === "hilo.terminado" && !(e["texto"] && (RESULTADOS as readonly string[]).includes(e["resultado"] ?? ""))) return "terminar necesita texto y resultado";
  for (const campo of ["base", "commit"]) if (e[campo] !== undefined && !SHA.test(e[campo])) return `${campo} debe ser un SHA completo`;
  if ((e["texto"]?.length ?? 0) > LARGO_FRASE) return "texto demasiado largo";
  return revisarTextos(e);
}

type Entorno = { [k: string]: string | undefined };
const probar = <T>(leer: () => T): T | undefined => { try { return leer() || undefined; } catch { return undefined; } };
/** El repositorio principal, también cuando la ruta es una copia de trabajo aparte. */
const principalDe = (ruta: string): string | undefined => {
  const comun = probar(() => git(ruta, "rev-parse", "--path-format=absolute", "--git-common-dir"));
  return comun && basename(comun) === ".git" ? dirname(comun) : undefined;
};

/** Siempre la `.devharness` del repositorio principal del arnés, aunque la orden salga de una copia de trabajo. */
export function carpetaHilos(raiz: string, entorno: Entorno): string {
  if (entorno["DEVHARNESS_HILOS"]) return resolve(entorno["DEVHARNESS_HILOS"]);
  return join((existsSync(join(raiz, ".git")) && principalDe(raiz)) || raiz, ".devharness", "hilos");
}

/** Los ids de las herramientas pueden traer caracteres que Windows no admite en un nombre de archivo. */
export const archivoDe = (hilo: string): string => createHash("sha256").update(hilo).digest("hex").slice(0, 16);

function identificar(entorno: Entorno): { hilo?: string; herramienta: string } {
  for (const [variable, herramienta] of [["T3CODE_THREAD_ID", "t3"], ["CODEX_THREAD_ID", "codex"], ["CLAUDE_CODE_SESSION_ID", "claude"]] as const) {
    const hilo = entorno[variable]?.trim();
    if (hilo) return { hilo, herramienta };
  }
  return { herramienta: "desconocida" };
}

function anotar(argumentos: string[], raiz: string, entorno: Entorno): string {
  // Sin su valor, Node rechaza la orden entera y se perdería el cierre. Así queda como si faltara el dato.
  const args = argumentos.filter((a, i) => a !== "--reviso" || /^[^-]/.test(argumentos[i + 1] ?? ""));
  const { values: o, positionals: [orden, ...palabras] } = parseArgs({
    args, allowPositionals: true,
    options: Object.fromEntries(["modelo", "herramienta", "hilo", "ruta", "commit", "reviso"].map((n) => [n, { type: "string" as const }])),
  }) as { values: { [k: string]: string | undefined }; positionals: string[] };
  const resultado = RESULTADOS.find((r) => r === orden);
  if (!resultado && orden !== "empezar" && orden !== "avance") throw new Error(`las órdenes son empezar, avance, ${RESULTADOS.join(", ")}`);

  const frase = palabras.join(" ").replace(/\s+/g, " ").trim();
  if (!frase && orden !== "avance") throw new Error("falta una frase entre comillas");
  // Antes de recortar, para que medio secreto no pase el filtro.
  const motivo = revisarTextos(frase);
  if (motivo) throw new Error(motivo);
  const texto = frase.length > LARGO_FRASE ? `${frase.slice(0, LARGO_FRASE - 1)}…` : frase;

  const conocido = identificar(entorno);
  const indicado = o["hilo"]?.trim() || conocido.hilo;
  if (!indicado && orden !== "empezar") throw new Error("no se sabe qué hilo es, sumá el --hilo que mostró empezar");
  const hilo = indicado ?? `sin-id-${randomUUID()}`;
  // Un valor que no se entiende no impide anotar el cierre. Queda sin dato y se avisa.
  const reviso = REVISORES.find((r) => r === o["reviso"]?.trim());
  const carpeta = carpetaHilos(raiz, entorno);
  const revision = existsSync(join(raiz, "REVISION")) ? readFileSync(join(raiz, "REVISION"), "utf8").trim() : probar(() => cabeza(raiz));

  const datos = (previos: HechoHilo[]): { [K in keyof HechoHilo]?: HechoHilo[K] | undefined } => {
    if (orden === "empezar") {
      const ruta = resolve(o["ruta"] ?? ".");
      if (!existsSync(ruta)) throw new Error(`no existe ${ruta}`);
      const copia = probar(() => raizDe(ruta)) ?? ruta.replaceAll("\\", "/");
      const repositorio = principalDe(copia) ?? copia;
      return {
        tipo: "hilo.empezado", texto, carpeta: copia, repositorio, proyecto: basename(repositorio) || repositorio,
        herramienta: o["herramienta"] ?? conocido.herramienta, modelo: o["modelo"], base: probar(() => cabeza(copia)), rama: probar(() => rama(copia)),
      };
    }
    // La carpeta es la del comienzo: a esta altura la terminal del agente puede estar en otra.
    const inicio = previos.findLast((e) => e.tipo === "hilo.empezado");
    if (!inicio?.carpeta) throw new Error("este hilo no se había anotado, usá hilo empezar");
    const lugar = inicio.carpeta;
    const comun = { texto: texto || undefined, rama: probar(() => rama(lugar)) };
    if (!resultado) {
      if (previos.at(-1)?.tipo === "hilo.terminado") throw new Error("el trabajo anterior ya terminó, usá hilo empezar para el nuevo");
      return { tipo: "hilo.avance", ...comun };
    }
    const pedido = o["commit"];
    if (pedido !== undefined && !/^[0-9a-f]{7,40}$/.test(pedido)) throw new Error("commit debe ser un SHA");
    const punta = pedido ? git(lugar, "rev-parse", "--verify", `${pedido}^{commit}`) : probar(() => cabeza(lugar));
    return { tipo: "hilo.terminado", ...comun, resultado, commit: punta !== inicio.base ? punta : undefined, reviso };
  };

  mkdirSync(carpeta, { recursive: true });
  const hecho = conCandado(carpeta, archivoDe(hilo), () => agregarLinea<HechoHilo>(join(carpeta, `${archivoDe(hilo)}.jsonl`), revisarHilo, ({ n, ts, reloj }, previos) => {
    const campos = Object.entries(datos(previos)).filter(([, valor]) => valor !== undefined);
    return { v: 1, id: randomUUID(), n, ts, hilo, arnes: revision ?? "desconocido", ...Object.fromEntries(campos), ...reloj } as HechoHilo;
  }, new Date()), ESPERA_MS);
  const dicho = `Anotado: ${resultado ?? orden}${hecho.proyecto ? ` en ${hecho.proyecto}` : ""}`;
  const avisos = [
    ...(indicado ? [] : [`Sumá --hilo ${hilo} a las próximas`]),
    ...(orden === "empezar" ? [`Al cerrar indicá quién revisó: --reviso ${REVISORES.join("|")}`] : []),
    ...(resultado && !reviso ? [`Falta quién revisó. Repetí esta orden con --reviso ${REVISORES.join("|")} (otra sesión, solo vos o nadie). Si no, queda como «no se sabe»`] : []),
  ];
  return [dicho, ...avisos].join(". ");
}

/** Devuelve qué decirle al agente. No lanza ni cambia el código de salida: figurar nunca frena un trabajo. */
export function ordenHilo(argumentos: string[], raiz: string, entorno: Entorno = process.env): string {
  try {
    return anotar(argumentos, raiz, entorno);
  } catch (e) {
    return `No se anotó: ${e instanceof Error ? e.message : String(e)}. Seguí con tu trabajo igual`;
  }
}
