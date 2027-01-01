import assert from "node:assert/strict";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { test, type TestContext } from "node:test";
import { rutaCopia } from "../copy.ts";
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
  return { base, ruta, c, commit: confirmar(ruta, "bien"), copia: rutaCopia(`${fisica(c.carpeta)} app/uno-1`) };
}
const tarea = (c: f.Contexto) => f.ver(c).estado.tareas.get("app/uno-1")!;
const copias = (ruta: string) => git(ruta, "worktree", "list", "--porcelain").split("\n").filter((l) => l.startsWith("worktree ")).length;

test("lo que solo está en la carpeta de trabajo no alcanza para cerrar en una copia limpia", async (t) => {
  for (const [comandos, limpia] of [[undefined, false], [[], true]] as const) {
    const { ruta, c, copia } = preparar(t, comandos && [...comandos]);
    writeFileSync(join(ruta, "dep.txt"), "quedó de antes");
    if (!limpia) {
      // Sin «preparar» todo sigue como antes, y se dice.
      assert.equal((await f.cerrar(c, "app", "uno-1")).limpia, false);
      continue;
    }
    await assert.rejects(f.cerrar(c, "app", "uno-1"), /No pasó/);
    assert.deepEqual([tarea(c).estado, tarea(c).fallos], ["en curso", 1]);
    assert.deepEqual([existsSync(copia), copias(ruta)], [false, 1]);
  }
});

test("se prepara la copia, se prueba el commit exacto y no queda nada", async (t) => {
  const { ruta, c, commit, copia } = preparar(t, [INSTALA], [USA, "git rev-parse HEAD"]);
  const r = await f.cerrar(c, "app", "uno-1");
  assert.equal(r.limpia, true);
  assert.deepEqual(r.verificaciones.map((v) => v.comando), [INSTALA, USA, "git rev-parse HEAD"]);
  assert.equal(readFileSync(join(c.carpeta, r.verificaciones[2]!.salida), "utf8").trim(), commit);
  assert.equal(tarea(c).certificacion, "controles en verde");
  assert.equal(f.ver(c).eventos.find((e) => e.tipo === "tarea.verificada")!.datos["limpia"], true);
  assert.deepEqual([existsSync(copia), copias(ruta), existsSync(join(ruta, "dep.txt"))], [false, 1, false]);
});

test("si no se puede preparar la copia no se gasta un intento, y una que dejó un corte se reemplaza", async (t) => {
  const { ruta, c, commit, copia } = preparar(t, ["node -e \"process.exit(require('fs').existsSync('red.txt')?0:7)\""], ["node verificar.mjs"]);
  await assert.rejects(f.cerrar(c, "app", "uno-1"), /No se pudo preparar la copia limpia.*\(7\).*No gastó un intento/);
  assert.equal(tarea(c).fallos, 0);
  assert.ok(!f.ver(c).eventos.some((e) => e.tipo === "tarea.verificada"));
  // Lo que dejó un corte, con basura que haría pasar la preparación, no se reutiliza.
  git(ruta, "worktree", "add", "-q", "--detach", copia, commit);
  writeFileSync(join(copia, "red.txt"), "x");
  await assert.rejects(f.cerrar(c, "app", "uno-1"), /No se pudo preparar/);
  mkdirSync(copia);
  writeFileSync(join(copia, "red.txt"), "x");
  await assert.rejects(f.cerrar(c, "app", "uno-1"), /No se pudo preparar/);
  assert.deepEqual([existsSync(copia), copias(ruta)], [false, 1]);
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
