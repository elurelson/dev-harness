/** Ejecuta los verificadores declarados. Son independientes entre sí, por eso corren a la vez. */
import { spawn, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

export type Verificacion = { comando: string; codigo: number | "sin terminar"; segundos: number; salida: string; sha256: string };

function matar(pid: number): void {
  if (process.platform === "win32") spawnSync("taskkill", ["/pid", String(pid), "/T", "/F"], { windowsHide: true });
  else try { process.kill(-pid, "SIGKILL"); } catch { /* ya terminó */ }
}

function correr(comando: string, ruta: string, minutos: number, archivo: string, relativo: string): Promise<Verificacion> {
  return new Promise((resolver) => {
    const inicio = performance.now();
    const hijo = spawn(comando, { cwd: ruta, shell: true, windowsHide: true, detached: process.platform !== "win32", stdio: ["ignore", "pipe", "pipe"] });
    const partes: Buffer[] = [];
    let vencido = false;
    hijo.stdout.on("data", (b: Buffer) => partes.push(b));
    hijo.stderr.on("data", (b: Buffer) => partes.push(b));
    const reloj = setTimeout(() => { vencido = true; if (hijo.pid) matar(hijo.pid); }, minutos * 60_000);
    let hecho = false;
    const fin = (codigo: number | null): void => {
      if (hecho) return;
      hecho = true;
      clearTimeout(reloj);
      const texto = Buffer.concat(partes);
      writeFileSync(archivo, texto);
      resolver({
        comando, codigo: vencido || codigo === null ? "sin terminar" : codigo, segundos: Math.round((performance.now() - inicio) / 100) / 10,
        salida: relativo, sha256: createHash("sha256").update(texto).digest("hex"),
      });
    };
    hijo.on("error", (e) => { partes.push(Buffer.from(String(e))); fin(null); });
    hijo.on("close", fin);
  });
}

export async function verificar(comandos: readonly string[], ruta: string, minutos: number, carpeta: string, prefijo: string): Promise<Verificacion[]> {
  mkdirSync(join(carpeta, "salidas"), { recursive: true });
  return Promise.all([...new Set(comandos)].map((comando, i) => {
    const relativo = `salidas/${prefijo}-${i + 1}.log`;
    return correr(comando, ruta, minutos, join(carpeta, relativo), relativo);
  }));
}
