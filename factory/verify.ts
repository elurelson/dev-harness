/** Ejecuta los verificadores declarados. Son independientes entre sí, por eso corren a la vez. */
import { spawn, spawnSync } from "node:child_process";
import { createHash, randomUUID } from "node:crypto";
import { closeSync, createReadStream, existsSync, mkdirSync, openSync, readFileSync, writeSync } from "node:fs";
import { join } from "node:path";

export type Verificacion = { comando: string; codigo: number | "sin terminar"; segundos: number; salida: string; sha256: string };

function matar(pid: number): void {
  if (process.platform === "win32") spawnSync("taskkill", ["/pid", String(pid), "/T", "/F"], { windowsHide: true });
  else try { process.kill(-pid, "SIGKILL"); } catch { /* ya terminó */ }
}

export async function huellaArchivo(ruta: string): Promise<string | null> {
  if (!existsSync(ruta)) return null;
  const resumen = createHash("sha256");
  for await (const parte of createReadStream(ruta)) resumen.update(parte as Buffer);
  return resumen.digest("hex");
}

/** Igual que la anterior pero inmediata, para comprobar la evidencia en cada lectura. */
export function salidaIntacta(carpeta: string, s: { salida: string; sha256: string }): boolean {
  const ruta = join(carpeta, s.salida);
  return existsSync(ruta) && createHash("sha256").update(readFileSync(ruta)).digest("hex") === s.sha256;
}

async function correr(comando: string, ruta: string, minutos: number, archivo: string, relativo: string): Promise<Verificacion> {
  const inicio = performance.now();
  // La salida va directo al archivo. Así una salida enorme no ocupa memoria y un proceso nieto no retiene el cierre.
  const fd = openSync(archivo, "wx");
  let codigo: number | "sin terminar";
  try {
    codigo = await new Promise((resolver) => {
      const hijo = spawn(comando, { cwd: ruta, shell: true, windowsHide: true, detached: process.platform !== "win32", stdio: ["ignore", fd, fd] });
      let vencido = false;
      const reloj = setTimeout(() => { vencido = true; if (hijo.pid) matar(hijo.pid); }, minutos * 60_000);
      const fin = (valor: number | null): void => { clearTimeout(reloj); resolver(vencido || valor === null ? "sin terminar" : valor); };
      hijo.once("error", (e) => { writeSync(fd, String(e)); fin(null); });
      hijo.once("exit", fin);
    });
  } finally {
    closeSync(fd);
  }
  return { comando, codigo, segundos: Math.round((performance.now() - inicio) / 100) / 10, salida: relativo, sha256: (await huellaArchivo(archivo))! };
}

export async function verificar(comandos: readonly string[], ruta: string, minutos: number, carpeta: string, prefijo: string): Promise<Verificacion[]> {
  mkdirSync(join(carpeta, "salidas"), { recursive: true });
  const intento = randomUUID().slice(0, 8);
  return Promise.all([...new Set(comandos)].map((comando, i) => {
    const relativo = `salidas/${prefijo}-${intento}-${i + 1}.log`;
    return correr(comando, ruta, minutos, join(carpeta, relativo), relativo);
  }));
}
