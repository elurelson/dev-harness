/** Lista de tareas de cada proyecto, en docs/backlog.json. Define trabajo; el estado sale del registro. */
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { esId } from "./events.ts";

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

/**
 * Lo que de verdad ejecutan los comandos: los archivos que nombran y, con npm, los scripts de su package.json.
 * Cada palabra se prueba como archivo y como carpeta de paquete, también después de un «=». Así no depende de la forma de cada opción.
 * Las pruebas no entran, porque cambian con el trabajo. `leer` devuelve el contenido en un commit, o null si no existía.
 */
export function piezasVerificador(comandos: readonly string[], leer: (archivo: string) => string | null): (string | null)[] {
  const scripts = (archivo: string): string | null => {
    const texto = leer(archivo);
    if (texto === null) return null;
    try { return JSON.stringify((JSON.parse(texto) as { scripts?: unknown }).scripts ?? {}); } catch { return texto; }
  };
  return comandos.flatMap((comando) => {
    const palabras = (comando.match(/(?:"[^"]*"|'[^']*'|[^\s"'])+/g) ?? []).map((p) => p.replace(/["']/g, ""));
    const nombradas = palabras.flatMap((p) => (p.includes("=") ? [p, p.slice(p.indexOf("=") + 1)] : [p])).filter(Boolean);
    return [scripts("package.json"), ...nombradas.flatMap((p) => [/package\.json$/i.test(p) ? null : leer(p), scripts(`${p}/package.json`)])];
  });
}
