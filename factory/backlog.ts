/** Lista de tareas de cada proyecto, en docs/backlog.json. Define trabajo; el estado sale del registro. */
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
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
/** Si un texto usa un script de npm. «test:unit» no usa «test», pero «npm:test» y «test:*» sí nombran scripts. */
function usaScript(texto: string, script: string): boolean {
  const plano = texto.toLowerCase(), nombre = script.toLowerCase();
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
function scriptsDe(arbol: Arbol, archivo: string): Scripts {
  try { return (JSON.parse(arbol.leer(archivo)) as { scripts?: Scripts }).scripts ?? {}; } catch { return {}; }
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
  const paquetes = previos.filter((a) => /(^|\/)package\.json$/.test(a)).map((archivo) => ({ archivo, carpeta: archivo.slice(0, -"/package.json".length), scripts: scriptsDe(antes, archivo) }));
  // Un paquete se puede nombrar por partes: «cd packages && npm --prefix api test».
  const alcanza = (carpeta: string): boolean => !carpeta || textos.some((t) => menciona(t, ultimo(carpeta)));
  const usados = new Set<string>();
  // La lista crece mientras se recorre: cada script usado puede mencionar otros paquetes y scripts.
  for (const texto of textos) {
    for (const p of paquetes) {
      if (!alcanza(p.carpeta)) continue;
      for (const [nombre, orden] of Object.entries(p.scripts)) {
        const clave = `${p.archivo} ${nombre}`;
        if (usados.has(clave) || !usaScript(texto, nombre.replace(/^(pre|post)(?=.)/, "")) && !usaScript(texto, nombre)) continue;
        usados.add(clave);
        textos.push(String(orden));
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
    const actuales = ahora.huellas.has(p.archivo) ? scriptsDe(ahora, p.archivo) : {};
    return [...new Set([...Object.keys(p.scripts), ...Object.keys(actuales)])].some((nombre) => {
      const dueno = nombre.replace(/^(pre|post)(?=.)/, "");
      return (usados.has(`${p.archivo} ${nombre}`) || usados.has(`${p.archivo} ${dueno}`)) && p.scripts[nombre] !== actuales[nombre];
    });
  });
}
