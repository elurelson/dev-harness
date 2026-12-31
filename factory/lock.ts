/**
 * Exclusión entre procesos con el bloqueo de archivos del sistema, a través de SQLite.
 * Si el dueño muere, el sistema libera el candado. No hay candados viejos que adivinar ni robar.
 */
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";

export type Candado = { soltar: () => void };

/** Devuelve null si otro proceso lo retiene más allá de la espera. */
export function tomar(carpeta: string, nombre: string, esperaMs: number): Candado | null {
  const candados = join(carpeta, "candados");
  mkdirSync(candados, { recursive: true });
  const base = new DatabaseSync(join(candados, `${nombre}.lock`), { timeout: esperaMs });
  try {
    base.exec("BEGIN IMMEDIATE");
  } catch (e) {
    base.close();
    if (/locked|busy/i.test(e instanceof Error ? e.message : "")) return null;
    throw e;
  }
  let suelto = false;
  return { soltar: () => { if (!suelto) { suelto = true; base.close(); } } };
}

export function conCandado<T>(carpeta: string, nombre: string, accion: () => T, esperaMs = 10_000): T {
  const candado = tomar(carpeta, nombre, esperaMs);
  if (!candado) throw new Error("Otra sesión está registrando. Reintentá");
  try { return accion(); } finally { candado.soltar(); }
}
