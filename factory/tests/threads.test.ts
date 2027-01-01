import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { appendFileSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, join } from "node:path";
import { test } from "node:test";
import { ahoraIso, leerArchivo } from "../events.ts";
import { fisica } from "../git.ts";
import { tomar } from "../lock.ts";
import { archivoDe, carpetaHilos, revisarHilo, type HechoHilo } from "../threads.ts";
import { cli, confirmar, git, mandato, proyecto, temporal } from "./lab.ts";

const CLI = join(import.meta.dirname, "../cli.ts");
// Los ids del equipo que corre las pruebas no cuentan, y nada se guarda en el registro real.
const entorno = (hilos: string, propio: { [k: string]: string } = {}): NodeJS.ProcessEnv => {
  const { T3CODE_THREAD_ID: _t, CODEX_THREAD_ID: _c, CLAUDE_CODE_SESSION_ID: _s, ...resto } = process.env;
  return { ...resto, DEVHARNESS_HILOS: hilos, ...propio };
};
const correr = (cwd: string, env: NodeJS.ProcessEnv, ...a: string[]) => spawnSync(process.execPath, [CLI, "hilo", ...a], { encoding: "utf8", cwd, env });
const leer = (hilos: string, hilo: string) => leerArchivo<HechoHilo>(join(hilos, `${archivoDe(hilo)}.jsonl`), hilo, revisarHilo);
const archivos = (hilos: string) => existsSync(hilos) ? readdirSync(hilos).filter((n) => n.endsWith(".jsonl")) : [];

test("un hilo se anota desde otro proyecto con una frase y el resto se deduce", (t) => {
  const base = temporal(t);
  const principal = proyecto(base, "tienda", []);
  const copia = join(base, "copia-7");
  git(principal, "worktree", "add", "--quiet", "-b", "arreglo", copia);
  const inicio = git(copia, "rev-parse", "HEAD");
  const hilos = join(base, "hilos");
  const id = "mcp:launch:abc/1";
  const env = entorno(hilos, { T3CODE_THREAD_ID: id, CLAUDE_CODE_SESSION_ID: "otra" });
  mkdirSync(join(copia, "src"));
  assert.match(correr(join(copia, "src"), env, "empezar", "Corregir el total\ndel carrito", "--modelo", "claude-opus-5-6").stdout, /Anotado: empezar en tienda/);
  // Más tarde la terminal del agente puede estar en otro lado. Vale la carpeta del comienzo.
  assert.match(correr(base, env, "avance").stdout, /Anotado/);
  const final = confirmar(copia, "bien");
  assert.match(correr(base, env, "terminado", "Total corregido").stdout, /Anotado/);
  const { eventos: [uno, dos, tres], problemas } = leer(hilos, id);
  assert.deepEqual(problemas, []);
  assert.equal(fisica(uno!.carpeta!), fisica(copia));
  assert.equal(fisica(uno!.repositorio!), fisica(principal));
  assert.deepEqual(
    [uno!.hilo, uno!.texto, uno!.proyecto, uno!.rama, uno!.base, uno!.herramienta, uno!.modelo],
    [id, "Corregir el total del carrito", "tienda", "arreglo", inicio, "t3", "claude-opus-5-6"],
  );
  assert.deepEqual([dos!.tipo, dos!.rama, dos!.commit], ["hilo.avance", "arreglo", undefined]);
  assert.deepEqual([tres!.tipo, tres!.resultado, tres!.texto, tres!.commit], ["hilo.terminado", "terminado", "Total corregido", final]);
  // Otro pedido en el mismo hilo es otro trabajo, y sin commit nuevo no se atribuye ninguno.
  assert.match(correr(base, env, "avance", "sigo").stdout, /No se anotó: el trabajo anterior ya terminó/);
  correr(copia, env, "empezar", "Otra cosa");
  correr(copia, env, "a-medias", "Falta el diseño");
  const ultimo = leer(hilos, id).eventos.at(-1)!;
  assert.deepEqual([ultimo.n, ultimo.resultado, ultimo.commit], [5, "a-medias", undefined]);
});

test("al cerrar queda quién revisó, y si falta se recuerda sin perder el cierre", (t) => {
  const base = temporal(t);
  const hilos = join(base, "hilos");
  const env = entorno(hilos, { CODEX_THREAD_ID: "a" });
  const ultimo = () => leer(hilos, "a").eventos.at(-1)!;
  assert.match(correr(base, env, "empezar", "Uno").stdout, /--reviso otro\|yo\|nadie/);
  for (const reviso of ["otro", "yo", "nadie"]) {
    assert.doesNotMatch(correr(base, env, "terminado", "Listo", "--reviso", reviso).stdout, /revisó|No se anotó/);
    assert.equal(ultimo().reviso, reviso);
  }
  // Sin el dato, o con uno que no se entiende, el cierre se anota igual y no se inventa nada.
  for (const [n, extra] of [[5, []], [6, ["--reviso", "astra"]], [7, ["--reviso"]], [8, ["--reviso", "--hilo", "a"]], [9, ["--reviso="]]] as const) {
    assert.match(correr(base, env, "a-medias", "Falta", ...extra).stdout, /^Anotado: a-medias\. Falta quién revisó.*«no se sabe»/);
    assert.deepEqual([ultimo().n, ultimo().resultado, "reviso" in ultimo()], [n, "a-medias", false]);
  }
  // Repetir la orden lo completa: vale el último cierre.
  correr(base, env, "a-medias", "Falta", "--reviso", "nadie");
  assert.deepEqual([ultimo().n, ultimo().reviso], [10, "nadie"]);
  // Solo el cierre lo lleva.
  correr(base, env, "empezar", "Dos", "--reviso", "otro");
  assert.equal("reviso" in ultimo(), false);
  assert.doesNotMatch(correr(base, env, "avance", "Sigo").stdout, /revisó/);
  assert.deepEqual(leer(hilos, "a").problemas, []);
});

test("sin Git y sin id conocido también se puede anotar", (t) => {
  const base = temporal(t);
  const suelta = join(base, "suelta");
  mkdirSync(suelta);
  const env = entorno(join(base, "hilos"));
  const id = /--hilo (\S+)/.exec(correr(suelta, env, "empezar", "Ordenar").stdout)![1]!;
  assert.match(correr(suelta, env, "terminado", "Listo").stdout, /No se anotó: no se sabe qué hilo es/);
  assert.match(correr(suelta, env, "terminado", "Listo", "--hilo", id).stdout, /Anotado/);
  const [uno, dos] = leer(join(base, "hilos"), id).eventos;
  assert.deepEqual([uno!.proyecto, uno!.herramienta, uno!.base, uno!.rama, dos!.resultado], ["suelta", "desconocida", undefined, undefined, "terminado"]);
});

test("varios hilos a la vez escriben cada uno lo suyo, y dos órdenes del mismo no se pisan", async (t) => {
  const base = temporal(t);
  const ruta = proyecto(base, "app", []);
  const hilos = join(base, "hilos");
  const lanzar = (hilo: string, ...a: string[]) => new Promise<void>((r) => {
    spawn(process.execPath, [CLI, "hilo", ...a], { cwd: ruta, env: entorno(hilos, { CODEX_THREAD_ID: hilo }), stdio: "ignore" }).once("exit", () => r());
  });
  await Promise.all(["a", "b"].map((h) => lanzar(h, "empezar", `Trabajo ${h}`)));
  await Promise.all(["a", "b", "a", "b"].map((h, i) => lanzar(h, "avance", `paso ${i}`)));
  assert.equal(archivos(hilos).length, 2);
  for (const h of ["a", "b"]) {
    const { eventos, problemas } = leer(hilos, h);
    assert.deepEqual(problemas, []);
    assert.deepEqual(eventos.map((e) => [e.n, e.hilo]), [[1, h], [2, h], [3, h]]);
    assert.equal(eventos[0]!.texto, `Trabajo ${h}`);
  }
});

test("un corte a mitad de línea conserva lo anterior y deja seguir", (t) => {
  const base = temporal(t);
  const hilos = join(base, "hilos");
  const env = entorno(hilos, { CODEX_THREAD_ID: "a" });
  correr(base, env, "empezar", "Uno");
  const archivo = join(hilos, `${archivoDe("a")}.jsonl`);
  const antes = readFileSync(archivo, "utf8");
  appendFileSync(archivo, '{"v":1,"id":"a medi');
  assert.equal(leer(hilos, "a").eventos.length, 1);
  assert.match(correr(base, env, "terminado", "Dos").stdout, /Anotado/);
  const { eventos, problemas } = leer(hilos, "a");
  assert.ok(readFileSync(archivo, "utf8").startsWith(antes));
  assert.deepEqual(eventos.map((e) => [e.n, e.texto]), [[1, "Uno"], [2, "Dos"]]);
  assert.deepEqual(problemas.map((p) => p.motivo), ["línea truncada por un corte"]);
});

test("si no se puede anotar lo dice, sale bien y no deja rastro", (t) => {
  const base = temporal(t);
  const hilos = join(base, "hilos");
  const env = entorno(hilos, { CODEX_THREAD_ID: "a" });
  const falla = (r: ReturnType<typeof correr>, motivo: RegExp) => { assert.equal(r.status, 0, r.stderr); assert.match(r.stdout, /^No se anotó: .*Seguí/s); assert.match(r.stdout, motivo); };
  falla(correr(base, env), /las órdenes son/);
  falla(correr(base, env, "empezar"), /falta una frase/);
  falla(correr(base, env, "empezar", "Uno", "--inventada", "x"), /inventada/);
  falla(correr(base, env, "empezar", "clave sk-abcdefghijklmnop1234"), /secreto/);
  falla(correr(base, env, "empezar", `${"x".repeat(290)} sk-abcdefghijklmnop1234`), /secreto/);
  falla(correr(base, env, "empezar", "Uno", "--modelo", "ghp_abcdefghijklmnopqrstuvwx"), /secreto/);
  falla(correr(base, env, "terminado", "Dos"), /no se había anotado/);
  assert.equal(archivos(hilos).map((n) => readFileSync(join(hilos, n), "utf8")).join(""), "");
  const ocupada = join(base, "ocupada");
  writeFileSync(ocupada, "");
  falla(correr(base, entorno(ocupada, { CODEX_THREAD_ID: "a" }), "empezar", "Uno"), /EEXIST|ENOTDIR/);
  const candado = tomar(hilos, archivoDe("a"), 1000)!;
  try { falla(correr(base, env, "empezar", "Uno"), /Otra sesión/); } finally { candado.soltar(); }
  // Una frase larga se recorta: alcanza para saber qué hace y no entra una conversación.
  correr(base, env, "empezar", "palabra ".repeat(200));
  assert.equal(leer(hilos, "a").eventos[0]!.texto!.length, 300);
});

test("se guarda en el repositorio principal del arnés y fuera de las ejecuciones", (t) => {
  const base = temporal(t);
  const arnes = proyecto(base, "arnes", []);
  const copia = join(base, "copia");
  git(arnes, "worktree", "add", "--quiet", "-b", "otra", copia);
  for (const raiz of [arnes, copia]) assert.equal(fisica(join(carpetaHilos(raiz, {}), "../..")), fisica(arnes));
  assert.equal(basename(carpetaHilos(arnes, {})), "hilos");
  // Una copia exportada no tiene Git propio, aunque esté dentro de otro repositorio.
  const exportada = join(arnes, "exportada");
  mkdirSync(exportada);
  assert.equal(carpetaHilos(exportada, {}), join(exportada, ".devharness", "hilos"));
});

test("anotar hilos no cambia una ejecución ni lo que se lee de ella", (t) => {
  const base = temporal(t);
  const ruta = proyecto(base, "app", [{ id: "uno-1" }, { id: "dos-2" }]);
  const registro = join(base, ".devharness/fabrica/ensayo-1");
  const comun = ["--ejecucion", registro, "--sesion", "s-1"];
  const bien = (...a: string[]): string => { const r = cli(...a, ...comun); assert.equal(r.status, 0, r.stderr); return r.stdout; };
  writeFileSync(join(base, "mandato.json"), JSON.stringify(mandato({ app: { ruta, rama: "trabajo" } }, { fin: ahoraIso(new Date(Date.now() + 7_200_000)) })));
  bien("abrir", "--mandato", join(base, "mandato.json"));
  bien("sesion", "--modelo", "m", "--esfuerzo", "e", "--rol", "dirección", "--herramienta", "ensayo");
  bien("empezar", "--proyecto", "app", "--tarea", "uno-1");
  confirmar(ruta, "bien");
  bien("cerrar", "--proyecto", "app", "--tarea", "uno-1");
  const foto = () => {
    const informe = join(base, "informe.md");
    writeFileSync(informe, "");
    bien("informe", "--archivo", informe);
    const eventos = readdirSync(join(registro, "eventos")).map((n) => createHash("sha256").update(readFileSync(join(registro, "eventos", n))).digest("hex"));
    return [bien("estado"), bien("siguiente").replace(/^Quedan \d+/, ""), bien("retomar"), readFileSync(informe, "utf8"), readdirSync(join(registro, "..")), eventos];
  };
  const antes = foto();
  const hilos = join(base, ".devharness/hilos");
  const env = entorno(hilos, { CODEX_THREAD_ID: "a", DEVHARNESS_EJECUCION: registro, DEVHARNESS_SESION: "s-1" });
  for (const a of [["empezar", "Tocar app"], ["avance"], ["terminado", "Listo"]]) assert.match(correr(ruta, env, ...a).stdout, /Anotado/);
  assert.equal(leer(hilos, "a").eventos.length, 3);
  assert.deepEqual(foto(), antes);
});
