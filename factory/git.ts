import { spawnSync } from "node:child_process";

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
/** Contenido en un commit, o null si no existía. */
export function contenidoEn(ruta: string, commit: string, archivo: string): string | null {
  const r = spawnSync("git", ["-C", ruta, "show", `${commit}:${archivo}`], { encoding: "utf8", windowsHide: true, maxBuffer: 64 * 1024 * 1024 });
  return r.status === 0 ? r.stdout : null;
}
export function desciende(ruta: string, base: string, punta: string): boolean {
  return spawnSync("git", ["-C", ruta, "merge-base", "--is-ancestor", base, punta], { windowsHide: true }).status === 0;
}
export function commitsDesde(ruta: string, base: string): string[] {
  return git(ruta, "log", "--format=%h %s", `${base}..HEAD`).split("\n").filter(Boolean);
}
