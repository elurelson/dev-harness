/**
 * Nota si cambió con qué se mide un trabajo: un archivo que los comandos nombran o los scripts de package.json que terminan corriendo.
 * Sigue con exactitud solo las formas simples de npm y de «node --run». Ante cualquier otra compara todos los scripts del proyecto:
 * pedir un motivo de más cuesta una línea, y dejar pasar una prueba debilitada cuesta la confianza en el registro.
 * Un comodín no nombra archivos: las pruebas sueltas que abarca cambian con el trabajo.
 */
import { posix } from "node:path";
import type { Arbol } from "./git.ts";

const LETRA = /[\p{L}\p{N}_-]/u;
/** «a/./b», «a//b» y «a/x/../b» son la misma ruta. */
function llana(texto: string): string {
  let t = texto.toLowerCase().replaceAll("\\", "/").replace(/\/(\.?\/)+/g, "/");
  for (let previo = ""; previo !== t;) { previo = t; t = t.replace(/(?<![\p{L}\p{N}_@.$%{}~-])(?!\.\.?\/)[\p{L}\p{N}_@.-]+\/\.\.\//u, "").replace(/\/(?!\.\.?\/)[\p{L}\p{N}_@.-]+\/\.\.\//u, "/"); }
  return t;
}
/**
 * Si un texto nombra un archivo, con su ruta entera o desde alguna de sus carpetas. «scripts/test.js» no nombra a «src/test.js».
 * Un nombre suelto alcanza a ese archivo en cualquier carpeta, porque no se sabe desde dónde corre.
 */
function menciona(texto: string, ruta: string): boolean {
  const partes = ruta.toLowerCase().split("/");
  const plano = llana(texto);
  return [plano, plano.replace(/["']/g, "")].some((t) => partes.some((_, desde) => {
    const buscada = partes.slice(desde).join("/");
    for (let i = t.indexOf(buscada); i >= 0; i = t.indexOf(buscada, i + 1)) {
      const antes = t[i - 1] ?? "", despues = t.slice(i + buscada.length, i + buscada.length + 2);
      if (LETRA.test(antes) || antes === "." || LETRA.test(despues[0] ?? "") || (despues[0] === "." && LETRA.test(despues[1] ?? ""))) continue;
      // Lo que sigue a una variable puede estar en cualquier lado.
      const carpeta = /[\p{L}\p{N}_@.\-/$%{}~]*$/u.exec(t.slice(0, i))![0].replace(/^.*(\$\{?\w+\}?|%\w+%|~)/, "");
      if (/^[./]*$/.test(carpeta) || (desde === 0 && carpeta.startsWith("/"))) return true;
    }
    return false;
  }));
}
/** Node completa la extensión y el índice de una carpeta. */
function nombres(archivo: string): string[] {
  const raiz = /^(.+)\.[cm]?[jt]s$/.exec(archivo)?.[1];
  return raiz ? [archivo, raiz, ...(raiz.endsWith("/index") ? [raiz.slice(0, -6)] : [])] : [archivo];
}

/** Un archivo de órdenes se puede llamar sin su extensión: Windows la completa. */
const ORDENES = /\.(ps1|sh|bash|cmd|bat|com|exe)$/i;
const TRAMOS = /&&|[|;&\n]+/;
/** Si alguno de esos textos ejecuta ese archivo de órdenes. En «npm test», «test» es un script y no acusa a cualquier test.cmd. */
const ordena = (textos: readonly string[], archivo: string): boolean => {
  const corto = archivo.replace(ORDENES, "");
  return textos.some((t) => menciona(t, archivo) || t.split(TRAMOS).some((tramo) => !/^\s*(npm(\.cmd)?|node(\.exe)?)\s/i.test(tramo) && menciona(tramo, corto)));
};

type Paquete = { carpeta: string; nombre: unknown; scripts: Record<string, unknown>; workspaces: unknown };
type Paquetes = Map<string, Paquete>;
function leerPaquetes(arbol: Arbol): Paquetes {
  const paquetes: Paquetes = new Map();
  for (const archivo of arbol.huellas.keys()) {
    if (!/(^|\/)package\.json$/.test(archivo)) continue;
    const carpeta = archivo.slice(0, -"/package.json".length);
    const p: Paquete = { carpeta, nombre: null, scripts: {}, workspaces: null };
    try {
      const x = JSON.parse(arbol.leer(archivo)) as { name?: unknown; scripts?: Record<string, unknown>; workspaces?: unknown };
      Object.assign(p, { nombre: x.name, scripts: x.scripts ?? {}, workspaces: x.workspaces });
    } catch { /* Ilegible: sin scripts. */ }
    paquetes.set(carpeta.toLowerCase(), p);
  }
  return paquetes;
}
const pegar = (a: string, b: string): string => { const r = posix.join(a, b).replace(/\/$/, ""); return r === "." ? "" : r; };

/** Programas que corren scripts de package.json. */
const CORREDOR = /(^|[^\w-])(npm(-cli)?|pnpm|yarn|bun|npm-run-all2?|run-[sp]|concurrently|turbo|lerna|nx|wsrun|ultra|rush|nr|deno|wireit|lage|moon|nps)(?![\w-])/i;
const NODO = /(^|[^\w-])node(\.exe)?(?![\w-]).*\s--run\b/i;
/** Una variable o una orden dentro de otra pueden terminar en cualquier cosa. */
const VARIABLE = /\$[\w{(]|%\w+%|!\w+!|`/;
/** Las comillas y los escapes no cambian qué se corre, así que tampoco lo esconden. */
const corre = (texto: string): boolean => [texto, texto.replace(/["'^\\]/g, "")].some((t) => CORREDOR.test(t) || NODO.test(t));
/** Sin comillas, variables, comodines ni barras de Windows: lo que se lee es lo que corre. */
const SIMPLE = /^[\w@.:/=-]+$/;

/** Lo que un npm le pasa a los que corre adentro. Con `--prefix`, a qué paquete van depende de la versión y no se adivina. */
type Herencia = { prefijo: boolean; ignora: boolean };
type Orden = { script: string; carpeta: string; /** La carpeta es esa, sin buscar hacia arriba. */ fija: boolean; vecinos: boolean; herencia: Herencia };

/** El script de un comando simple, o null si no se puede asegurar cuál es. */
function simple(palabras: readonly string[], carpeta: string, herencia: Herencia): Orden | null {
  // Lo que sigue a «--» llega al script y puede cambiar qué corre. Un «--» solo y al final no agrega nada.
  const [programa, ...resto] = palabras.at(-1) === "--" ? palabras.slice(0, -1) : palabras;
  if (resto.includes("--") || !resto.every((p) => SIMPLE.test(p))) return null;
  if (programa === "node") {
    const script = resto.length === 1 ? /^--run=(.+)$/.exec(resto[0]!)?.[1] : resto.length === 2 && resto[0] === "--run" ? resto[1] : undefined;
    return script ? { script, carpeta, fija: false, vecinos: false, herencia } : null;
  }
  if (programa !== "npm" || herencia.prefijo) return null;
  let prefijo: string | null = null, { ignora } = herencia;
  const sueltas: string[] = [];
  for (let i = 0; i < resto.length; i++) {
    const p = resto[i]!, pedido = /^--prefix=(.+)$/.exec(p)?.[1] ?? (p === "--prefix" || p === "-C" ? resto[++i] : undefined);
    if (pedido) prefijo = /^([a-z]:)?\//i.test(pedido) ? ".." : pegar(carpeta, pedido);
    else if (p === "--ignore-scripts") ignora = true;
    else if (!p.startsWith("-")) sueltas.push(p);
    else if (!/^(-s|--silent|--if-present)$/.test(p)) return null;
  }
  const [orden, nombre] = sueltas;
  const script = sueltas.length === 1 && /^(test|t|tst)$/.test(orden!) ? "test" : sueltas.length === 2 && /^(run|run-script)$/.test(orden!) ? nombre : undefined;
  return script ? { script, carpeta: prefijo ?? carpeta, fija: prefijo !== null, vecinos: !ignora, herencia: { prefijo: prefijo !== null, ignora } } : null;
}

/** Qué scripts corre un comando y en qué paquete, siguiendo a los que llaman a otros. */
class Plan {
  /** «carpeta script» → lo que ejecuta, o null si ese paso previo o posterior no existe. */
  readonly pasos = new Map<string, string | null>();
  readonly textos: string[] = [];
  /** Hubo algo que no se puede seguir con exactitud: cuenta todo. */
  todo = false;
  readonly paquetes: Paquetes;
  readonly #vistos = new Set<string>();
  constructor(arbol: Arbol, comandos: readonly string[]) {
    this.paquetes = leerPaquetes(arbol);
    for (const c of comandos) this.#seguir(c, "", { prefijo: false, ignora: false });
    // Un archivo de órdenes que se nombra puede correr scripts. No se interpreta: alcanza con que los mencione.
    const ordenes = [...arbol.huellas.keys()].filter((a) => ORDENES.test(a) && !/\.(com|exe)$/i.test(a) && ordena(this.textos, a));
    if (ordenes.some((a) => corre(arbol.leer(a)))) this.todo = true;
    if (this.todo) for (const p of this.paquetes.values()) this.textos.push(...Object.values(p.scripts).map(String));
  }

  #seguir(texto: string, inicial: string, herencia: Herencia): void {
    this.textos.push(texto);
    if (VARIABLE.test(texto)) this.todo = true;
    if (!corre(texto)) return;
    // Una carpeta nueva solo es segura si todo va en fila. Con alternativas, grupos o segundo plano podría no regir.
    const enFila = !/[|;()\n]|(^|[^&])&([^&]|$)/.test(texto);
    let carpeta = inicial;
    for (const tramo of texto.split(TRAMOS)) {
      const palabras = tramo.trim().replace(/"([\w@.:/=-]+)"/g, "$1").split(/\s+/);
      if (/^(cd|chdir|sl|pushd|popd|set-location|push-location|pop-location)$/i.test(palabras[0]!)) {
        if (!enFila || palabras.length !== 2 || !/^[\w@.][\w@./-]*$/.test(palabras[1]!)) { this.todo = true; return; }
        carpeta = pegar(carpeta, palabras[1]!);
      } else if (corre(tramo)) {
        const o = simple(palabras, carpeta, herencia);
        const p = o && (o.fija ? this.paquetes.get(o.carpeta.toLowerCase()) : this.#cercano(o.carpeta));
        if (!p) { this.todo = true; return; }
        this.#usar(p, o);
      }
    }
  }
  /** El paquete de una carpeta o, si no tiene, el primero hacia arriba. */
  #cercano(carpeta: string): Paquete | null {
    if (carpeta.startsWith("..")) return null;
    for (let actual = carpeta; ; actual = posix.dirname(actual).replace(/^\.$/, "")) {
      const p = this.paquetes.get(actual.toLowerCase());
      if (p || !actual) return p ?? null;
    }
  }
  #usar(p: Paquete, { script: nombre, vecinos, herencia }: Orden): void {
    for (const paso of vecinos ? [`pre${nombre}`, nombre, `post${nombre}`] : [nombre]) {
      const clave = `${p.carpeta} ${paso}`;
      const visita = JSON.stringify([clave, herencia]);
      if (this.#vistos.has(visita)) continue;
      this.#vistos.add(visita);
      const orden = Object.hasOwn(p.scripts, paso) ? String(p.scripts[paso]) : null;
      // Un script que todavía no existe no medía nada. Un paso previo ausente sí se anota, porque agregarlo puede cambiar el resultado.
      if (orden === null && (paso === nombre || !Object.hasOwn(p.scripts, nombre))) continue;
      this.pasos.set(clave, orden);
      if (orden !== null) this.#seguir(orden, p.carpeta, herencia);
    }
  }
}

const REPARTO = /(^|\/)(pnpm-workspace\.yaml|lerna\.json|turbo\.json|nx\.json)$/;
export function cambioLaVara(comandos: readonly string[], antes: Arbol, ahora: Arbol): boolean {
  const previo = new Plan(antes, comandos), actual = new Plan(ahora, comandos);
  // Un paquete que ocupa el lugar del que se usaba cambia la clave, y por eso también se nota.
  for (const [clave, orden] of previo.pasos) if (actual.pasos.get(clave) !== orden) return true;
  if (previo.todo) {
    // Sumar un paquete no debilita nada. Tocar uno que ya estaba, puede.
    for (const [carpeta, p] of previo.paquetes) if (JSON.stringify(p) !== JSON.stringify(actual.paquetes.get(carpeta))) return true;
  }
  const { textos } = previo;
  const previos = [...antes.huellas.keys()];
  // Sin extensión solo cuenta si lo ejecuta node: «npm test» no acusa a cualquier test.js.
  const enNode = (n: string): boolean => textos.some((t) => menciona(t, "node") && menciona(t, n));
  const nombrado = (a: string): boolean => textos.some((t) => menciona(t, a)) || (ORDENES.test(a) && ordena(textos, a)) || nombres(a).slice(1).some(enNode) || (previo.todo && REPARTO.test(a));
  if (previos.some((a) => antes.huellas.get(a) !== ahora.huellas.get(a) && nombrado(a))) return true;
  // Un archivo nuevo puede ocupar el lugar del que ya se usaba: «node check» prefiere «check» antes que «check.js».
  const reemplaza = (nuevo: string): boolean => nombres(nuevo).some((n) => enNode(n) && previos.some((p) => p !== n && nombres(p).includes(n)))
    || (ORDENES.test(nuevo) && ordena(textos, nuevo) && previos.some((p) => ORDENES.test(p) && p.replace(ORDENES, "") === nuevo.replace(ORDENES, "")));
  return [...ahora.huellas.keys()].some((a) => !antes.huellas.has(a) && reemplaza(a));
}
