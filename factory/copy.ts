/** Una copia del commit sin nada de lo que Git ignora, para que los controles no se apoyen en algo que solo está en esta PC. */
import { mkdtempSync, realpathSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { git } from "./git.ts";

/**
 * Cada llamada crea una carpeta nueva y borra solo esa. Lo que deje un corte no se busca ni se borra: después de un tiempo
 * no hay forma segura de saber que nadie lo usó para otra cosa.
 */
export async function enCopiaLimpia<T>(ruta: string, commit: string, hacer: (copia: string) => Promise<T>): Promise<T> {
  const copia = mkdtempSync(join(realpathSync.native(tmpdir()), "devharness-copia-"));
  try {
    git(ruta, "-c", "core.longpaths=true", "worktree", "add", "--quiet", "--detach", copia, commit);
    return await hacer(copia);
  } finally {
    // Un proceso puede retener un archivo. Queda la carpeta y no cambia el resultado.
    try {
      rmSync(copia, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
      // Se nombra solo esta. «prune» también olvidaría copias del usuario que estén en un disco desconectado.
      git(ruta, "worktree", "remove", "--force", copia);
    } catch { /* Tampoco si no llegó a anotarse. */ }
  }
}
