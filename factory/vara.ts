/**
 * Nota si un trabajo aflojó sus propios controles. Regla corta de DH-23: una prueba que ya existía pierde más líneas de las
 * que gana, o cambia un comando que ya existía en package.json. No ve una prueba más débil del mismo largo.
 */
import { git } from "./git.ts";

const PRUEBA = /(^|\/)(tests?|__tests__|pruebas)\/|\.(test|spec)\.[cm]?[jt]sx?$|(^|\/)test[^/]*\.ps1$/i;

function scripts(ruta: string, commit: string, archivo: string): Record<string, unknown> {
  try { return (JSON.parse(git(ruta, "show", `${commit}:${archivo}`)) as { scripts?: Record<string, unknown> }).scripts ?? {}; } catch { return {}; }
}

/** Un archivo que los comandos nombran con su ruta también es un control, aunque no parezca una prueba. */
export function aflojaControles(ruta: string, base: string, punta: string, comandos: readonly string[]): boolean {
  const textos = comandos.map((c) => c.replaceAll("\\", "/").toLowerCase());
  return git(ruta, "diff", "--numstat", "--no-renames", "--no-ext-diff", "-z", base, punta).split("\0").filter(Boolean).some((linea) => {
    const [suma, resta, archivo] = linea.split("\t") as [string, string, string];
    if (Number(resta) > Number(suma) && (PRUEBA.test(archivo) || textos.some((t) => t.includes(archivo.toLowerCase())))) return true;
    if (!/(^|\/)package\.json$/.test(archivo)) return false;
    const ahora = scripts(ruta, punta, archivo);
    return Object.entries(scripts(ruta, base, archivo)).some(([nombre, orden]) => ahora[nombre] !== orden);
  });
}
