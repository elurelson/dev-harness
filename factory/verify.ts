/** Ejecuta los verificadores declarados. Son independientes entre sí, por eso corren a la vez. */
import { spawn, type ChildProcess } from "node:child_process";
import { createHash, randomUUID } from "node:crypto";
import { closeSync, createReadStream, existsSync, mkdirSync, openSync, readFileSync, statSync, writeSync } from "node:fs";
import { join } from "node:path";

type Resultado = { codigo: number } | { codigo: "sin terminar"; arbolNoConfirmado?: { pid: number; motivo: string } };
export type Verificacion = Resultado & { comando: string; segundos: number; salida: string; sha256: string };

export function cierresSinConfirmar(resultados: Verificacion[]): string[] {
  return resultados.flatMap((r) => r.codigo === "sin terminar" && r.arbolNoConfirmado
    ? [`Cierre sin confirmar del PID ${r.arbolNoConfirmado.pid} y sus descendientes (${r.arbolNoConfirmado.motivo})`] : []);
}

async function matar(pid: number): Promise<void> {
  if (process.platform !== "win32") {
    process.kill(-pid, "SIGKILL");
    return;
  }
  await new Promise<void>((resolver, rechazar) => {
    const orden = spawn("taskkill", ["/pid", String(pid), "/T", "/F"], {
      windowsHide: true, stdio: "ignore", timeout: 1500, killSignal: "SIGKILL",
    });
    orden.once("error", rechazar);
    orden.once("exit", (codigo, señal) => codigo === 0 ? resolver() : rechazar(new Error(`taskkill: ${codigo ?? señal}`)));
    orden.unref();
  });
}

async function esperar(hijo: ChildProcess, fd: number, minutos: number, terminar: typeof matar): Promise<Resultado> {
  let reloj: NodeJS.Timeout;
  const plazo = (ms: number) => new Promise<null>((resolver) => { reloj = setTimeout(resolver, ms, null); });
  const salida = new Promise<Resultado>((resolver) => {
    hijo.once("error", (e) => { writeSync(fd, String(e)); resolver({ codigo: "sin terminar" }); });
    hijo.once("exit", (codigo) => resolver(codigo === null ? { codigo: "sin terminar" } : { codigo }));
  });
  try {
    const resultado = await Promise.race([salida, plazo(minutos * 60_000)]);
    if (resultado) return resultado;
    const pid = hijo.pid!;
    // El éxito de la orden y la salida del shell son necesarios. Ninguno basta por sí solo.
    try {
      const cerrado = await Promise.race([Promise.all([terminar(pid), salida]), plazo(2000)]);
      if (!cerrado) throw new Error("sin confirmación de cierre en 2 s");
      return { codigo: "sin terminar" };
    } catch (e) {
      hijo.unref();
      return { codigo: "sin terminar", arbolNoConfirmado: { pid, motivo: e instanceof Error ? e.message : String(e) } };
    }
  } finally {
    clearTimeout(reloj!);
  }
}

export async function huellaArchivo(ruta: string, bytes?: number): Promise<string | null> {
  if (!existsSync(ruta)) return null;
  const resumen = createHash("sha256");
  if (bytes !== 0) {
    for await (const parte of createReadStream(ruta, bytes === undefined ? {} : { end: bytes - 1 })) resumen.update(parte as Buffer);
  }
  return resumen.digest("hex");
}

/** Igual que la anterior pero inmediata, para comprobar la evidencia en cada lectura. */
export function salidaIntacta(carpeta: string, s: { salida: string; sha256: string }): boolean {
  const ruta = join(carpeta, s.salida);
  return existsSync(ruta) && createHash("sha256").update(readFileSync(ruta)).digest("hex") === s.sha256;
}

async function correr(comando: string, ruta: string, minutos: number, archivo: string, relativo: string, terminar: typeof matar): Promise<Verificacion> {
  const inicio = performance.now();
  // La salida va directo al archivo. Así una salida enorme no ocupa memoria y un proceso nieto no retiene el cierre.
  const fd = openSync(archivo, "wx");
  let resultado: Resultado;
  try {
    const hijo = spawn(comando, { cwd: ruta, shell: true, windowsHide: true, detached: process.platform !== "win32", stdio: ["ignore", fd, fd] });
    resultado = await esperar(hijo, fd, minutos, terminar);
  } finally {
    closeSync(fd);
  }
  // Un descendiente todavía activo puede seguir ampliando el archivo.
  const bytes = resultado.codigo === "sin terminar" ? statSync(archivo).size : undefined;
  return { comando, ...resultado, segundos: Math.round((performance.now() - inicio) / 100) / 10, salida: relativo, sha256: (await huellaArchivo(archivo, bytes))! };
}

export async function verificar(comandos: readonly string[], ruta: string, minutos: number, carpeta: string, prefijo: string, terminar = matar): Promise<Verificacion[]> {
  mkdirSync(join(carpeta, "salidas"), { recursive: true });
  const intento = randomUUID().slice(0, 8);
  return Promise.all([...new Set(comandos)].map((comando, i) => {
    const relativo = `salidas/${prefijo}-${intento}-${i + 1}.log`;
    return correr(comando, ruta, minutos, join(carpeta, relativo), relativo, terminar);
  }));
}
