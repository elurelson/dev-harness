import assert from "node:assert/strict";
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test, type TestContext } from "node:test";
import { prefijoCopia } from "../copy.ts";
import * as f from "../factory.ts";
import { fisica } from "../git.ts";
import { confirmar, contexto, DIRECTOR, escribirBacklog, git, mandato, proyecto, temporal } from "./lab.ts";

const TAREAS = [{ id: "uno-1" }];
/** El control necesita `dep.txt`, que Git ignora, como una carpeta de dependencias. */
const USA = "node -e \"require('fs').readFileSync('dep.txt')\"", INSTALA = "node -e \"require('fs').writeFileSync('dep.txt','x')\"";

function preparar(t: TestContext, comandos: string[] | undefined, verificar = [USA]) {
  const base = temporal(t), ruta = proyecto(base, "app", TAREAS);
  writeFileSync(join(ruta, ".gitignore"), "dep.txt\n");
  escribirBacklog(ruta, TAREAS, verificar, comandos);
  git(ruta, "add", "-A");
  git(ruta, "commit", "-qm", "preparar");
  const c = contexto(join(base, "registro"));
  f.abrir(c, JSON.stringify(mandato({ app: { ruta, rama: "trabajo" } })));
  f.iniciarSesion(c, DIRECTOR);
  f.empezar(c, "app", "uno-1");
  return { base, ruta, c, commit: confirmar(ruta, "bien"), prefijo: prefijoCopia(`${fisica(c.carpeta)} app/uno-1`) };
}
const tarea = (c: f.Contexto) => f.ver(c).estado.tareas.get("app/uno-1")!;
/** Las carpetas que quedan en los temporales con el nombre de esta tarea. */
const restos = (prefijo: string) => readdirSync(tmpdir()).filter((n) => n.startsWith(prefijo.slice(0, -1)));
const copias = (ruta: string) => git(ruta, "worktree", "list", "--porcelain").split("\n").filter((l) => l.startsWith("worktree ")).length;

test("lo que solo está en la carpeta de trabajo no alcanza para cerrar en una copia limpia", async (t) => {
  for (const [comandos, limpia] of [[undefined, false], [[], true]] as const) {
    const { ruta, c, prefijo } = preparar(t, comandos && [...comandos]);
    writeFileSync(join(ruta, "dep.txt"), "quedó de antes");
    if (!limpia) {
      // Sin «preparar» todo sigue como antes, y se dice.
      assert.equal((await f.cerrar(c, "app", "uno-1")).limpia, false);
      continue;
    }
    await assert.rejects(f.cerrar(c, "app", "uno-1"), /No pasó/);
    assert.deepEqual([tarea(c).estado, tarea(c).fallos], ["en curso", 1]);
    assert.deepEqual([restos(prefijo), copias(ruta)], [[], 1]);
  }
});

test("se prepara la copia, se prueba el commit exacto y no queda nada", async (t) => {
  const { ruta, c, commit, prefijo } = preparar(t, [INSTALA], [USA, "git rev-parse HEAD"]);
  const r = await f.cerrar(c, "app", "uno-1");
  assert.equal(r.limpia, true);
  assert.deepEqual(r.verificaciones.map((v) => v.comando), [INSTALA, USA, "git rev-parse HEAD"]);
  assert.equal(readFileSync(join(c.carpeta, r.verificaciones[2]!.salida), "utf8").trim(), commit);
  assert.equal(tarea(c).certificacion, "controles en verde");
  assert.equal(f.ver(c).eventos.find((e) => e.tipo === "tarea.verificada")!.datos["limpia"], true);
  assert.deepEqual([restos(prefijo), copias(ruta), existsSync(join(ruta, "dep.txt"))], [[], 1, false]);
});

test("si no se puede preparar la copia no se gasta un intento, y lo que dejó un corte no se reutiliza", async (t) => {
  const { ruta, c, commit, prefijo } = preparar(t, ["node -e \"process.exit(require('fs').existsSync('dep.txt')?0:7)\""], ["node verificar.mjs"]);
  await assert.rejects(f.cerrar(c, "app", "uno-1"), /No se pudo preparar la copia limpia.*\(7\).*No gastó un intento/);
  assert.equal(tarea(c).fallos, 0);
  assert.ok(!f.ver(c).eventos.some((e) => e.tipo === "tarea.verificada"));
  // Una copia nuestra que quedó de un corte, con lo ignorado que haría pasar la preparación, y otra que alguien ya borró a mano.
  for (const nombre of ["cortad", "borrad"]) git(ruta, "worktree", "add", "-q", "--detach", join(tmpdir(), prefijo + nombre), commit);
  writeFileSync(join(tmpdir(), prefijo + "cortad", "dep.txt"), "x");
  rmSync(join(tmpdir(), prefijo + "borrad"), { recursive: true });
  assert.equal(copias(ruta), 3);
  await assert.rejects(f.cerrar(c, "app", "uno-1"), /No se pudo preparar/);
  assert.deepEqual([restos(prefijo), copias(ruta)], [[], 1]);
});

test("la limpieza no borra nada que no pueda reconocer como suyo", async (t) => {
  const { base, ruta, c, commit, prefijo } = preparar(t, []);
  const ajenas = {
    // El mismo nombre sin ser una copia de Git, con el formato viejo y como archivo suelto.
    carpeta: join(tmpdir(), prefijo + "ajenaa"), vieja: join(tmpdir(), prefijo.slice(0, -1)), archivo: join(tmpdir(), prefijo + "suelto"),
    // Copias de Git: una nuestra donde alguien dejó un archivo, otra con nombre parecido y otra del usuario en su carpeta.
    conAlgo: join(tmpdir(), prefijo + "conalg"), parecida: join(tmpdir(), prefijo + "del-usuario"), afuera: join(base, prefijo + "afuera"),
  };
  t.after(() => { for (const x of Object.values(ajenas)) rmSync(x, { recursive: true, force: true }); });
  for (const x of [ajenas.carpeta, ajenas.vieja]) mkdirSync(x);
  for (const x of [ajenas.conAlgo, ajenas.parecida, ajenas.afuera]) git(ruta, "worktree", "add", "-q", "--detach", x, commit);
  for (const x of [ajenas.carpeta, ajenas.vieja, ajenas.conAlgo]) writeFileSync(join(x, "mio.txt"), "importante");
  writeFileSync(ajenas.archivo, "importante");
  await assert.rejects(f.cerrar(c, "app", "uno-1"), /No pasó/);
  for (const [cual, x] of Object.entries(ajenas)) assert.ok(existsSync(x), cual);
  for (const x of [ajenas.carpeta, ajenas.vieja, ajenas.conAlgo]) assert.equal(readFileSync(join(x, "mio.txt"), "utf8"), "importante");
  assert.equal(copias(ruta), 4);
});

test("no certifica si la preparación o un control cambian el commit de la copia", async (t) => {
  const MUEVE = "git checkout -q --detach HEAD~1";
  const antes = preparar(t, [MUEVE], ["git rev-parse HEAD"]);
  await assert.rejects(f.cerrar(antes.c, "app", "uno-1"), /La preparación cambió el commit.*No gastó un intento/);
  assert.deepEqual([tarea(antes.c).estado, tarea(antes.c).fallos], ["en curso", 0]);
  const durante = preparar(t, [], [MUEVE, "git rev-parse HEAD"]);
  await assert.rejects(f.cerrar(durante.c, "app", "uno-1"), /Un control cambió el commit de la copia/);
  assert.deepEqual([tarea(durante.c).estado, tarea(durante.c).fallos, restos(antes.prefijo), restos(durante.prefijo)], ["en curso", 1, [], []]);
});

test("un control que cambia archivos de la copia no certifica", async (t) => {
  const { c } = preparar(t, [], ["node -e \"require('fs').writeFileSync('valor.txt','otro')\""]);
  await assert.rejects(f.cerrar(c, "app", "uno-1"), /modificó el proyecto: .*valor.txt/);
});

test("quitar la preparación en el camino pide motivo y revisión", async (t) => {
  const { ruta, c } = preparar(t, [INSTALA]);
  writeFileSync(join(ruta, "dep.txt"), "quedó de antes");
  escribirBacklog(ruta, TAREAS, [USA]);
  confirmar(ruta, "bien\n");
  await assert.rejects(f.cerrar(c, "app", "uno-1"), /Explicá el motivo/);
  assert.equal((await f.cerrar(c, "app", "uno-1", "ya no hace falta")).certificacion, "pendiente de revisión");
});

test("preparar admite solo una lista de comandos", (t) => {
  const { ruta, c } = preparar(t, []);
  for (const mal of ["npm ci", [""], [3], null]) {
    escribirBacklog(ruta, TAREAS, [USA], mal as never);
    assert.throws(() => f.candidatas(f.ver(c)), /preparar debe ser una lista/, JSON.stringify(mal));
  }
});
