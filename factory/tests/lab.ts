import { execFileSync, spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { TestContext } from "node:test";
import type { Contexto } from "../factory.ts";
import type { Mandato } from "../mandate.ts";

export const SHA = "a".repeat(40);
export const MEDIODIA = new Date("2026-06-10T12:00:00-03:00");

export function temporal(t: TestContext): string {
  const carpeta = mkdtempSync(join(tmpdir(), "fabrica-"));
  t.after(() => rmSync(carpeta, { recursive: true, force: true, maxRetries: 30, retryDelay: 100 }));
  return carpeta;
}
export const git = (ruta: string, ...a: string[]): string => execFileSync("git", ["-C", ruta, "-c", "user.name=Ensayo", "-c", "user.email=ensayo@example.invalid", "-c", "commit.gpgsign=false", ...a], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim();

export type TareaLab = { id: string; aceptacion?: string; objetivo?: string; riesgo?: string; depende?: string[]; verificar?: string[] };
export function escribirBacklog(ruta: string, tareas: TareaLab[], verificar = ["node verificar.mjs"], preparar?: string[]): void {
  mkdirSync(join(ruta, "docs"), { recursive: true });
  writeFileSync(join(ruta, "docs/backlog.json"), JSON.stringify({
    v: 1, verificar, preparar,
    tareas: tareas.map((t) => ({ titulo: `Título de ${t.id}`, objetivo: "entregar", aceptacion: "Se observa el resultado", riesgo: "medio", ...t })),
  }));
}
export function proyecto(base: string, nombre: string, tareas: TareaLab[]): string {
  const ruta = join(base, nombre);
  mkdirSync(ruta);
  git(ruta, "init", "--quiet", "-b", "trabajo");
  escribirBacklog(ruta, tareas);
  // El verificador del proyecto exige que valor.txt diga «bien». La prueba decide qué contiene.
  writeFileSync(join(ruta, "verificar.mjs"), "import{readFileSync}from'node:fs';\nconst v=readFileSync('valor.txt','utf8').trim();\nconsole.log('valor',v);\nprocess.exit(v==='bien'?0:3)\n");
  writeFileSync(join(ruta, "valor.txt"), "inicial");
  git(ruta, "add", "-A");
  git(ruta, "commit", "-qm", "base");
  return ruta;
}
export function confirmar(ruta: string, valor: string): string {
  writeFileSync(join(ruta, "valor.txt"), valor);
  git(ruta, "add", "-A");
  git(ruta, "commit", "-qm", `valor ${valor}`);
  return git(ruta, "rev-parse", "HEAD");
}
export function mandato(proyectos: Mandato["proyectos"], cambios: Partial<Mandato> = {}): Mandato {
  return {
    v: 1, id: "ensayo-1", objetivo: "Ensayar", autorizacion: "«Dale» del usuario", fin: "2026-06-10T18:00:00-03:00", margenCierreMin: 30, proyectos,
    objetivos: [{ id: "entregar", titulo: "Entregar", proyecto: Object.keys(proyectos)[0]! }],
    delegacion: [{ proveedor: "codex", modelo: "astra", esfuerzo: "medium" }, { proveedor: "antigravity", modelo: "neon", esfuerzo: "high", exigeMotivo: true }],
    limites: { intentos: 2, minutosVerificador: 1 }, cuotas: {}, ...cambios,
  };
}
export function contexto(carpeta: string, sesion = "opus-1", reloj: Date = MEDIODIA): Contexto {
  return { carpeta, sesion, arnes: SHA, reloj: () => reloj };
}
export const DIRECTOR = { modelo: "opus", esfuerzo: "high", rol: "dirección", herramienta: "ensayo" };
// `cerrar` corre estas pruebas con la sesión y la ejecución reales en el entorno. Acá no cuentan.
const { DEVHARNESS_SESION: _s, DEVHARNESS_EJECUCION: _e, ...ENTORNO } = process.env;
export const cli = (...a: string[]) => spawnSync(process.execPath, [join(import.meta.dirname, "../cli.ts"), ...a], { encoding: "utf8", env: ENTORNO });
