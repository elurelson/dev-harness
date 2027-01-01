/** Una copia del commit sin nada de lo que Git ignora, para que los controles no se apoyen en algo que solo está en esta PC. */
import { createHash } from "node:crypto";
import { realpathSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { git } from "./git.ts";

/** El nombre sale de la clave. Así, si un corte dejó una copia a medias, el próximo cierre de esa tarea la reemplaza. */
export const rutaCopia = (clave: string): string => join(realpathSync.native(tmpdir()), `devharness-${createHash("sha256").update(clave).digest("hex").slice(0, 10)}`);

function quitar(ruta: string, copia: string): void {
  rmSync(copia, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
  // Se nombra solo esta. «prune» también olvidaría copias del usuario que estén en un disco desconectado.
  try { git(ruta, "worktree", "remove", "--force", copia); } catch { /* No estaba anotada. */ }
}

/** Quien llama evita que dos usen la misma clave a la vez. Si no se puede borrar, queda para el próximo cierre y no cambia el resultado. */
export async function enCopiaLimpia<T>(ruta: string, commit: string, clave: string, hacer: (copia: string) => Promise<T>): Promise<T> {
  const copia = rutaCopia(clave);
  quitar(ruta, copia);
  git(ruta, "-c", "core.longpaths=true", "worktree", "add", "--quiet", "--detach", copia, commit);
  try { return await hacer(copia); }
  finally { try { quitar(ruta, copia); } catch { /* Un proceso puede retener un archivo. */ } }
}
