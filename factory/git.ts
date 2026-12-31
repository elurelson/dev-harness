import { spawnSync } from "node:child_process";

export function git(ruta: string, ...argumentos: string[]): string {
  const r = spawnSync("git", ["-C", ruta, ...argumentos], { encoding: "utf8", windowsHide: true });
  if (r.status !== 0) throw new Error(`Git falló en ${ruta}: ${(r.stderr || r.error?.message || "").trim()}`);
  return r.stdout.trim();
}
export const rama = (ruta: string): string => git(ruta, "branch", "--show-current");
export const cabeza = (ruta: string): string => git(ruta, "rev-parse", "HEAD");
export const pendientes = (ruta: string): string[] => git(ruta, "status", "--porcelain").split("\n").filter(Boolean);
export const repositorio = (ruta: string): string => git(ruta, "rev-parse", "--path-format=absolute", "--git-common-dir").toLowerCase();
export function desciende(ruta: string, base: string, punta: string): boolean {
  return spawnSync("git", ["-C", ruta, "merge-base", "--is-ancestor", base, punta], { windowsHide: true }).status === 0;
}
export function commitsDesde(ruta: string, base: string): string[] {
  return git(ruta, "log", "--format=%h %s", `${base}..HEAD`).split("\n").filter(Boolean);
}
