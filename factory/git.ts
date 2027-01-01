import { spawnSync } from "node:child_process";
import { existsSync, realpathSync } from "node:fs";
import { resolve } from "node:path";

/** Ruta física, para que mayúsculas, uniones y enlaces no hagan pasar una carpeta por otra. */
export function fisica(ruta: string): string {
  const real = existsSync(ruta) ? realpathSync.native(ruta) : resolve(ruta);
  return process.platform === "win32" ? real.toLowerCase() : real;
}

export function git(ruta: string, ...argumentos: string[]): string {
  const r = spawnSync("git", ["-C", ruta, ...argumentos], { encoding: "utf8", windowsHide: true, maxBuffer: 64 * 1024 * 1024 });
  if (r.status !== 0) throw new Error(`Git falló en ${ruta}: ${(r.stderr || r.error?.message || "").trim()}`);
  return r.stdout.trim();
}
export const rama = (ruta: string): string => git(ruta, "branch", "--show-current");
export const cabeza = (ruta: string): string => git(ruta, "rev-parse", "HEAD");
/** Incluye los archivos que Git tiene orden de ignorar (assume-unchanged, skip-worktree): ocultan un árbol distinto del commit. */
export function pendientes(ruta: string): string[] {
  const estado = git(ruta, "status", "--porcelain", "--untracked-files=all", "--ignore-submodules=none").split("\n").filter(Boolean);
  const ocultos = git(ruta, "ls-files", "-v").split("\n").filter((l) => /^([a-z]|S) /.test(l)).map((l) => `oculto ${l.slice(2)}`);
  return [...estado, ...ocultos];
}
export const repositorio = (ruta: string): string => git(ruta, "rev-parse", "--path-format=absolute", "--git-common-dir").toLowerCase();
/** Raíz de la copia de trabajo, aunque se indique una subcarpeta. */
export const raizDe = (ruta: string): string => git(ruta, "rev-parse", "--show-toplevel");
export function desciende(ruta: string, base: string, punta: string): boolean {
  return spawnSync("git", ["-C", ruta, "merge-base", "--is-ancestor", base, punta], { windowsHide: true }).status === 0;
}
/** Dice si un commit está en la historia de otro, o de HEAD. Lee la historia una vez, para no llamar a Git en cada comparación. Conoce solo lo que alcanza HEAD: de un commit de afuera dice que no está. */
export type Linaje = (commit: string, punta?: string) => boolean;
export function linaje(ruta: string): Linaje {
  let lineas: string[][];
  try { lineas = git(ruta, "rev-list", "--parents", "HEAD").split("\n").map((l) => l.split(" ")); } catch { return () => false; }
  const padres = new Map(lineas.map(([commit, ...resto]) => [commit!, resto]));
  return (commit, punta) => {
    if (!padres.has(commit) || punta === undefined) return padres.has(commit);
    const vistos = new Set([punta]);
    for (const c of vistos) {
      if (c === commit) return true;
      for (const padre of padres.get(c) ?? []) vistos.add(padre);
    }
    return false;
  };
}
export function commitsDesde(ruta: string, base: string): string[] {
  return git(ruta, "log", "--format=%h %s", `${base}..HEAD`).split("\n").filter(Boolean);
}
