import { spawnSync } from "node:child_process";
import { isAbsolute, posix, relative } from "node:path";

export function git(ruta: string, ...argumentos: string[]): string {
  const r = spawnSync("git", ["-C", ruta, ...argumentos], { encoding: "utf8", windowsHide: true });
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
/** Lee archivos tal como estaban en un commit. Devuelve null si no existían. Como en Windows, no distingue mayúsculas. */
export function lectorEn(ruta: string, commit: string): (archivo: string) => string | null {
  const opciones = { encoding: "utf8", windowsHide: true, maxBuffer: 64 * 1024 * 1024 } as const;
  const lista = spawnSync("git", ["-C", ruta, "ls-tree", "-r", "-z", "--full-tree", "--name-only", commit], opciones);
  if (lista.status !== 0) throw new Error(`Git no pudo leer ${commit}`);
  const reales = new Map(lista.stdout.split("\0").filter(Boolean).map((a) => [a.toLowerCase(), a]));
  return (archivo) => {
    const interno = isAbsolute(archivo) ? relative(ruta, archivo) : archivo;
    const real = reales.get(posix.normalize(interno.replaceAll("\\", "/")).toLowerCase());
    return real === undefined ? null : git(ruta, "show", `${commit}:${real}`);
  };
}
export function desciende(ruta: string, base: string, punta: string): boolean {
  return spawnSync("git", ["-C", ruta, "merge-base", "--is-ancestor", base, punta], { windowsHide: true }).status === 0;
}
export function commitsDesde(ruta: string, base: string): string[] {
  return git(ruta, "log", "--format=%h %s", `${base}..HEAD`).split("\n").filter(Boolean);
}
