/** Lista de tareas de cada proyecto, en docs/backlog.json. Define trabajo; el estado sale del registro. */
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { join, posix } from "node:path";
import { esId } from "./events.ts";
import type { Arbol } from "./git.ts";

export const RIESGOS = ["bajo", "medio", "alto", "critico"] as const;
export type Riesgo = (typeof RIESGOS)[number];
export type Tarea = {
  id: string; titulo: string; objetivo: string; aceptacion: string;
  riesgo: Riesgo; depende: string[]; verificar: string[];
};
export type Backlog = { verificar: string[]; tareas: Tarea[] };

const lista = (v: unknown): v is string[] => Array.isArray(v) && v.every((x) => typeof x === "string" && x.trim() !== "");

export function analizarBacklog(texto: string, nombre: string): Backlog {
  const fallo = (motivo: string): never => { throw new Error(`Backlog de ${nombre} inválido: ${motivo}`); };
  let b: { v?: unknown; verificar?: unknown; tareas?: unknown };
  try { b = JSON.parse(texto); } catch { return fallo("no es JSON"); }
  if (b?.v !== 1) fallo("versión no admitida");
  if (!lista(b.verificar) || !b.verificar.length) return fallo("falta el verificador del proyecto");
  if (!Array.isArray(b.tareas)) return fallo("faltan tareas");
  const vistas = new Set<string>();
  const tareas = b.tareas.map((t: Partial<Tarea>) => {
    if (!esId(t?.id)) return fallo(`id de tarea «${String(t?.id)}»`);
    if (vistas.has(t.id)) fallo(`tarea repetida ${t.id}`);
    for (const campo of ["titulo", "objetivo", "aceptacion"] as const) if (typeof t[campo] !== "string" || !t[campo].trim()) fallo(`${t.id} sin ${campo}`);
    if (!RIESGOS.includes(t.riesgo as Riesgo)) fallo(`${t.id} con riesgo no admitido`);
    const depende = t.depende ?? [];
    const verificar = t.verificar ?? [];
    if (!lista(depende) || !lista(verificar)) fallo(`${t.id} con listas inválidas`);
    // Exigir la dependencia antes en la lista también impide los ciclos.
    for (const previa of depende) if (!vistas.has(previa)) fallo(`${t.id} depende de ${previa}, que no está antes`);
    vistas.add(t.id);
    return { id: t.id, titulo: t.titulo!, objetivo: t.objetivo!, aceptacion: t.aceptacion!, riesgo: t.riesgo!, depende, verificar };
  });
  return { verificar: b.verificar, tareas };
}

export function leerBacklog(ruta: string, nombre: string): Backlog | null {
  const archivo = join(ruta, "docs", "backlog.json");
  return existsSync(archivo) ? analizarBacklog(readFileSync(archivo, "utf8"), nombre) : null;
}

/** Identifica qué se prometió al empezar, para notar si cambian la aceptación o el verificador en el camino. */
export function huellaTarea(t: Tarea, b: Backlog): string {
  return createHash("sha256").update(JSON.stringify([t.objetivo, t.aceptacion, t.riesgo, t.verificar, b.verificar])).digest("hex").slice(0, 16);
}

const LETRA = /[\p{L}\p{N}_-]/u;
/** Si un texto menciona una ruta como palabra completa. No interpreta la consola: las comillas, los «=» y las redirecciones solo separan. */
function menciona(texto: string, ruta: string): boolean {
  const buscada = ruta.toLowerCase();
  const plano = texto.toLowerCase().replaceAll("\\", "/");
  return [plano, plano.replace(/["']/g, "")].some((t) => {
    for (let i = t.indexOf(buscada); i >= 0; i = t.indexOf(buscada, i + 1)) {
      const antes = t[i - 1] ?? "", despues = t.slice(i + buscada.length, i + buscada.length + 2);
      if (!LETRA.test(antes) && antes !== "." && !LETRA.test(despues[0] ?? "") && !(despues[0] === "." && LETRA.test(despues[1] ?? ""))) return true;
    }
    return false;
  });
}
/** Formas cortas de npm para correr «test». */
const NPM_TEST = ["t", "tst", "it", "cit", "sit", "install-test", "install-ci-test", "clean-install-test"];
/** Programas que corren scripts de package.json. Sin ninguno, «node --test test/a.js» no usa el script «test». */
const CORREDOR = /(?<![\p{L}\p{N}_-])(npm|npm_execpath|npx|pnpm|pnpx|yarn|bun|bunx|corepack|npm-run-all2?|run-[sp]|concurrently|turbo|lerna|nx|wsrun|ultra|rush|nr)(?![\p{L}\p{N}_-])|(?<!\S)--run(?![\p{L}\p{N}_-])/u;
/** Si un texto usa un script de npm. «test:unit» no usa «test», pero «npm:test» y «test:*» sí nombran scripts. */
function usaScript(texto: string, script: string): boolean {
  const plano = texto.toLowerCase(), nombre = script.toLowerCase();
  if (!CORREDOR.test(plano) && !CORREDOR.test(plano.replace(/["']/g, ""))) return false;
  if (nombre === "test" && menciona(plano, "npm") && NPM_TEST.some((a) => menciona(plano, a))) return true;
  for (const [, grupo] of plano.matchAll(/([\p{L}\p{N}_:-]+:)\*/gu)) if (nombre.startsWith(grupo!.replace(/^npm:/, ""))) return true;
  return plano.split(/[^\p{L}\p{N}_:.-]+/u).some((p) => p === nombre || p === `npm:${nombre}`) || (/[^\p{L}\p{N}_:.-]/u.test(nombre) && menciona(plano, nombre));
}
/** Node completa la extensión y el índice de una carpeta. */
function nombres(archivo: string): string[] {
  const raiz = /^(.+)\.[cm]?[jt]s$/.exec(archivo)?.[1];
  return raiz ? [archivo, raiz, ...(raiz.endsWith("/index") ? [raiz.slice(0, -6)] : [])] : [archivo];
}
const ultimo = (ruta: string): string => ruta.slice(ruta.lastIndexOf("/") + 1);
type Scripts = Record<string, unknown>;
function paqueteDe(arbol: Arbol, archivo: string): { nombre: string; scripts: Scripts } {
  try {
    const p = JSON.parse(arbol.leer(archivo)) as { name?: unknown; scripts?: Scripts };
    return { nombre: typeof p.name === "string" ? p.name : "", scripts: p.scripts ?? {} };
  } catch { return { nombre: "", scripts: {} }; }
}
/** Un comando que corre en todos los paquetes no los nombra: «npm test --workspaces», «pnpm -r test». */
const EN_TODOS = /(?<!\S)(--workspaces|--?ws|-r|--recursive|--filter|-F|workspaces)(?=\s|=(?!false)|$)|(?<![\p{L}\p{N}_-])(turbo|lerna|nx|wsrun|ultra|rush)(?![\p{L}\p{N}_-])/u;
/** Con «-w grupo» npm corre en el paquete de esa carpeta y en los que tiene adentro. */
const elegidos = (texto: string): string[] => [...texto.matchAll(/(?<!\S)(?:-w|--workspace)[\s=]+["']?([^\s"']+)/g)].map((m) => posix.normalize(m[1]!.replaceAll("\\", "/")).replace(/\/$/, ""));
const OTRA_CARPETA: Record<string, RegExp> = { npm: /^(--prefix|-C)$/, pnpm: /^(--dir|-C|--prefix)$/, yarn: /^--cwd$/, bun: /^--cwd$/ };
/**
 * Si un comando corre scripts de otro paquete y seguro no los del principal, como «npm --prefix pkg test».
 * Solo reconoce formas simples. Ante cualquier otra cosa dice que no.
 */
function esquivaRaiz(texto: string, carpeta: string, paquetes: ReadonlySet<string>): boolean {
  if (/[^\w\s@:=./&;*-]|(?<!&)&(?!&)|npm_/.test(texto)) return false;
  let actual = carpeta;
  for (const tramo of texto.split(/&&|;/)) {
    const palabras = tramo.split(/\s-- /)[0]!.trim().split(/[\s=]+/);
    if (palabras[0] === "cd" && palabras.length === 2 && /^[\w.@]/.test(palabras[1]!)) { actual = posix.join(actual, palabras[1]!).replace(/\/$/, ""); continue; }
    if (palabras.some((p) => /^(cd|chdir|pushd|popd|env)$/.test(p))) return false;
    if (!CORREDOR.test(tramo.toLowerCase())) continue;
    const opcion = OTRA_CARPETA[palabras[0]!];
    if (!opcion) return false;
    if (palabras[0] === "npm" && /(?<!\S)(--workspaces?|--?ws|-w)(?=\s|$)/.test(tramo) && !/include-workspace-root|-iwr/.test(tramo)) continue;
    const donde = palabras.flatMap((p, i) => (opcion.test(p) ? [palabras[i + 1] ?? ""] : []));
    if (donde.length > 1) return false;
    const destino = posix.join(actual, donde[0] ?? ".").replace(/\/$/, "");
    // Sin un package.json en esa carpeta, npm sube a buscarlo.
    if (destino === "." || !paquetes.has(destino.toLowerCase())) return false;
  }
  return true;
}

/**
 * Si cambió con qué se mide: un archivo que los comandos mencionan o los scripts de npm que usan, siguiendo a los scripts que llaman a otros.
 * Recorre los archivos que ya existían, no las palabras del comando. El nombre del archivo alcanza aunque la carpeta sea otra.
 * Ante la duda avisa de más: el costo es explicar el motivo. Las pruebas sueltas no entran, porque cambian con el trabajo.
 */
export function cambioLaVara(comandos: readonly string[], antes: Arbol, ahora: Arbol): boolean {
  const previos = [...antes.huellas.keys()];
  const cambiaron = previos.filter((a) => antes.huellas.get(a) !== ahora.huellas.get(a));
  const textos = [...comandos];
  /** Carpeta desde la que corre cada texto: la del paquete, si es uno de sus scripts. */
  const origen = comandos.map(() => "");
  const paquetes = previos.filter((a) => /(^|\/)package\.json$/.test(a)).map((archivo) => ({ archivo, carpeta: archivo.slice(0, -"/package.json".length), ...paqueteDe(antes, archivo) }));
  const carpetas = new Set(paquetes.map((p) => p.carpeta.toLowerCase()));
  // Un paquete se puede nombrar por partes: «cd packages && npm --prefix api test».
  const alcanza = ({ carpeta, nombre }: { carpeta: string; nombre: string }): boolean => textos.some((t) => EN_TODOS.test(t) || menciona(t, ultimo(carpeta)) || (nombre !== "" && menciona(t, nombre))
    || elegidos(t).some((e) => e === "." || carpeta === e || carpeta.startsWith(`${e}/`)));
  const usados = new Set<string>();
  // La lista crece mientras se recorre: cada script usado puede mencionar otros paquetes y scripts.
  for (const [i, texto] of textos.entries()) {
    for (const p of paquetes) {
      if (p.carpeta ? !alcanza(p) : esquivaRaiz(texto, origen[i]!, carpetas)) continue;
      for (const [nombre, orden] of Object.entries(p.scripts)) {
        const clave = `${p.archivo} ${nombre}`;
        if (usados.has(clave) || !usaScript(texto, nombre.replace(/^(pre|post)(?=.)/, "")) && !usaScript(texto, nombre)) continue;
        usados.add(clave);
        textos.push(String(orden));
        origen.push(p.carpeta);
      }
    }
  }
  // Sin extensión, el nombre suelto solo cuenta si lo ejecuta node. Si no, «npm test» acusaría a cualquier test.js.
  const nombrado = (a: string): boolean => [...nombres(a), ultimo(a)].some((n) => textos.some((t) => menciona(t, n)))
    || nombres(ultimo(a)).some((n) => textos.some((t) => menciona(t, "node") && menciona(t, n)));
  if (cambiaron.some(nombrado)) return true;
  // Un archivo nuevo puede ocupar el lugar del que ya se usaba: «node check» prefiere «check» antes que «check.js».
  const enNode = (n: string): boolean => textos.some((t) => menciona(t, "node") && (menciona(t, n) || menciona(t, ultimo(n))));
  const reemplaza = (nuevo: string): boolean => nombres(nuevo).some((n) => enNode(n) && previos.some((p) => p !== n && nombres(p).includes(n)));
  if ([...ahora.huellas.keys()].some((a) => !antes.huellas.has(a) && reemplaza(a))) return true;
  // De cada paquete importan los scripts que se usan, con sus pasos previos y posteriores. Los demás son trabajo común.
  return paquetes.some((p) => {
    if (!cambiaron.includes(p.archivo)) return false;
    const actuales = ahora.huellas.has(p.archivo) ? paqueteDe(ahora, p.archivo).scripts : {};
    return [...new Set([...Object.keys(p.scripts), ...Object.keys(actuales)])].some((nombre) => {
      const dueno = nombre.replace(/^(pre|post)(?=.)/, "");
      return (usados.has(`${p.archivo} ${nombre}`) || usados.has(`${p.archivo} ${dueno}`)) && p.scripts[nombre] !== actuales[nombre];
    });
  });
}
