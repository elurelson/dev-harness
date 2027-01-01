/** Una copia del commit sin nada de lo que Git ignora, para que los controles no se apoyen en algo que solo está en esta PC. */
import { createHash } from "node:crypto";
import { existsSync, mkdtempSync, realpathSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, join } from "node:path";
import { fisica, git, pendientes } from "./git.ts";

const temporales = (): string => realpathSync.native(tmpdir());
/** Comienzo del nombre de las copias de una clave. El resto es al azar, así que la ruta nunca es una carpeta que ya existía. */
export const prefijoCopia = (clave: string): string => `devharness-${createHash("sha256").update(clave).digest("hex").slice(0, 10)}-`;

function quitar(ruta: string, copia: string): void {
  rmSync(copia, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
  // Se nombra solo esta. «prune» también olvidaría copias del usuario que estén en un disco desconectado.
  try { git(ruta, "worktree", "remove", "--force", copia); } catch { /* No estaba anotada. */ }
}

/**
 * Lo que dejó un corte en un cierre anterior de esta clave. Es propio solo si Git lo tiene anotado como copia de este repositorio, con
 * nuestro nombre y en los temporales. Si alguien dejó algo adentro, o no se puede saber, se conserva.
 */
function quitarRestos(ruta: string, clave: string): void {
  const nombre = new RegExp(`^${prefijoCopia(clave)}[A-Za-z0-9]{6}$`);
  const anotadas = git(ruta, "worktree", "list", "--porcelain").split("\n").filter((l) => l.startsWith("worktree ")).map((l) => l.slice("worktree ".length));
  for (const copia of anotadas) {
    if (!nombre.test(basename(copia)) || fisica(dirname(copia)) !== fisica(temporales())) continue;
    try { if (!existsSync(copia) || (fisica(copia) === fisica(git(copia, "rev-parse", "--show-toplevel")) && !pendientes(copia).length)) quitar(ruta, copia); }
    catch { /* No se pudo mirar o borrar. Queda para otro cierre. */ }
  }
}

/** Quien llama evita que dos usen la misma clave a la vez. Si no se puede borrar, queda para el próximo cierre y no cambia el resultado. */
export async function enCopiaLimpia<T>(ruta: string, commit: string, clave: string, hacer: (copia: string) => Promise<T>): Promise<T> {
  quitarRestos(ruta, clave);
  // Falla si el nombre existe, así que lo que se borra al final lo creó esta llamada.
  const copia = mkdtempSync(join(temporales(), prefijoCopia(clave)));
  try {
    git(ruta, "-c", "core.longpaths=true", "worktree", "add", "--quiet", "--detach", copia, commit);
    return await hacer(copia);
  } finally { try { quitar(ruta, copia); } catch { /* Un proceso puede retener un archivo. */ } }
}
