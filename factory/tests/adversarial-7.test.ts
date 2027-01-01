/** Hallazgos de la séptima a la novena revisión independiente. Lo terminado se decide por commit. */
import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { test, type TestContext } from "node:test";
import * as f from "../factory.ts";
import { confirmar, contexto, DIRECTOR, mandato, MEDIODIA, proyecto, temporal } from "./lab.ts";

const ENCARGO = { proveedor: "codex", modelo: "astra", esfuerzo: "medium", rol: "revisión", encargo: "Mirar", proyecto: "app" };
/** Todas las ejecuciones con la misma hora fija: el orden no puede salir del reloj. */
function tres(t: TestContext, riesgo?: "alto") {
  const base = temporal(t);
  const ruta = proyecto(base, "app", [{ id: "uno-1", ...(riesgo ? { riesgo } : {}) }, { id: "dos-2" }, { id: "tres-3", depende: ["uno-1"] }]);
  const abrir = (id: string) => {
    const c = contexto(join(base, "fabrica", id));
    f.abrir(c, JSON.stringify(mandato({ app: { ruta, rama: "trabajo" } }, { id })));
    f.iniciarSesion(c, DIRECTOR);
    return c;
  };
  const [a, b, c] = [abrir("aa"), abrir("bb"), abrir("cc")];
  let serie = 0;
  const dictar = (x: f.Contexto, commit: string, resultado = "observada", minutos = 0) => {
    const luego = { ...x, reloj: () => new Date(MEDIODIA.getTime() + minutos * 60_000) }, delegacion = `d-${++serie}`;
    f.delegar(luego, { ...ENCARGO, tarea: "uno-1", delegacion });
    f.revisarTarea(luego, "app", "uno-1", { delegacion, resultado, hallazgos: "nota", commit });
  };
  const cerrar = async (x: f.Contexto, texto: string): Promise<string> => { confirmar(ruta, texto); return (await f.cerrar(x, "app", "uno-1")).evento.commit!; };
  const sigue = (x: f.Contexto): boolean => f.candidatas(f.ver(x)).some((y) => y.id === "tres-3");
  return { ruta, a: a!, b: b!, c: c!, dictar, cerrar, sigue };
}

test("una corrección vale en todas las ejecuciones aunque los relojes no ayuden", async (t) => {
  const { a, b, c, dictar, cerrar, sigue } = tres(t);
  f.empezar(a, "app", "uno-1");
  const viejo = await cerrar(a, "bien");
  dictar(a, viejo);
  f.empezar(b, "app", "uno-1");
  const nuevo = await cerrar(b, "bien\n");
  assert.deepEqual([a, b, c].map(sigue), [true, true, true]);
  assert.throws(() => f.retomar(a, "app", "uno-1", "corregir"), /ya se completó en la ejecución bb/);
  // Repetir la observación sobre el commit viejo no toca la corrección.
  dictar(a, viejo, "observada", 5);
  assert.deepEqual([a, b, c].map(sigue), [true, true, true]);
  assert.ok(!f.candidatas(f.ver(c)).some((x) => x.id === "uno-1"));
  // Lo pendiente de revisión señala la corrección, aunque lo último que se tocó sea el commit viejo.
  assert.deepEqual(f.revisionesHeredadas(f.ver(c)), []);
  // Observar la corrección desde otra ejecución frena en todas, y quien la cerró puede retomarla.
  dictar(a, nuevo, "observada", 10);
  assert.equal(f.ver(b).estado.tareas.get("app/uno-1")!.certificacion, "pendiente de revisión", "la certificación propia también se retira");
  assert.deepEqual([a, b, c].map(sigue), [false, false, false]);
  f.retomar(b, "app", "uno-1", "corregir");
  f.detener(b, "tarea.pausada", "app", "uno-1", "espera");
  // Y aprobarla después la habilita en todas.
  dictar(a, nuevo, "aprobada", 20);
  assert.deepEqual([a, b, c].map(sigue), [true, true, true]);
  assert.throws(() => f.empezar(c, "app", "uno-1"), /ya se completó en la ejecución bb/);
});

test("un cierre no certifica un commit que otra ejecución ya observó", async (t) => {
  const { ruta, a, b, c, dictar, cerrar, sigue } = tres(t);
  f.empezar(a, "app", "uno-1");
  dictar(a, await cerrar(a, "bien"));
  f.empezar(b, "app", "uno-1");
  const corregido = confirmar(ruta, "bien\n");
  dictar(a, corregido, "observada", 0);
  assert.equal((await f.cerrar(b, "app", "uno-1")).certificacion, "pendiente de revisión");
  // B lo aprueba con la hora adelantada y A vuelve a mirarlo después con la suya: la observación sigue frenando en todas.
  dictar(b, corregido, "aprobada", 10);
  dictar(a, corregido, "observada", 1);
  assert.deepEqual([a, b, c].map(sigue), [false, false, false]);
  dictar(a, corregido, "aprobada", 2);
  assert.deepEqual([a, b, c].map(sigue), [true, true, true]);
  assert.equal(f.ver(b).estado.tareas.get("app/uno-1")!.certificacion, "revisada");
});

test("lo heredado sin revisar nombra el commit que vale", async (t) => {
  const { a, b, c, dictar, cerrar } = tres(t, "alto");
  f.empezar(a, "app", "uno-1");
  const viejo = await cerrar(a, "bien");
  dictar(a, viejo);
  f.empezar(b, "app", "uno-1");
  const nuevo = await cerrar(b, "bien\n");
  dictar(a, viejo, "observada", 5);
  assert.deepEqual(f.revisionesHeredadas(f.ver(c)), [`app/uno-1 · completada en bb, commit ${nuevo.slice(0, 7)}`]);
  dictar(b, nuevo, "aprobada");
  assert.deepEqual(f.revisionesHeredadas(f.ver(c)), []);
});

test("una pausa propia no oculta lo que otra ejecución terminó sin revisar", async (t) => {
  const { a, b, dictar, cerrar } = tres(t, "alto");
  f.empezar(a, "app", "uno-1");
  f.detener(a, "tarea.pausada", "app", "uno-1", "sigue otra");
  f.empezar(b, "app", "uno-1");
  const commit = await cerrar(b, "bien");
  assert.deepEqual(f.revisionesHeredadas(f.ver(a)), [`app/uno-1 · completada en bb, commit ${commit.slice(0, 7)}`]);
  assert.deepEqual(f.revisionesHeredadas(f.ver(b)), [], "la propia ya figura como tarea");
  dictar(b, commit, "aprobada");
  assert.deepEqual(f.revisionesHeredadas(f.ver(a)), []);
});

test("a un registro con huecos no se le cree en ninguna ejecución, y a uno cortado a media línea sí", async (t) => {
  const { ruta, a, b, cerrar, sigue } = tres(t);
  f.empezar(a, "app", "uno-1");
  await cerrar(a, "bien");
  const archivo = join(a.carpeta, "eventos", "opus-1.jsonl");
  const sano = readFileSync(archivo, "utf8");
  // Un corte a media escritura: ese hecho no llegó a registrarse y no quita nada.
  writeFileSync(archivo, `${sano}{"v":1,"id":`);
  assert.deepEqual([a, b].map(sigue), [true, true]);
  f.registrar(a, "hito", { texto: "sigue" });
  assert.equal(f.ver(a).problemas.length, 1);
  assert.deepEqual([a, b].map(sigue), [true, true]);
  // Un hecho entero que después no se lee se perdió, aunque la sesión siga escribiendo.
  writeFileSync(archivo, `${sano}{"v":1,"id":\n`);
  assert.deepEqual([a, b].map(sigue), [false, false]);
  f.registrar(a, "hito", { texto: "sigue" });
  assert.deepEqual([a, b].map(sigue), [false, false], "seguir escribiendo no lo repara");
  // Una línea perdida deja un hueco. Tampoco vale para quien la escribió, y se puede volver a trabajar.
  writeFileSync(archivo, sano.split("\n").filter((l) => !l.includes("sesion.iniciada")).join("\n"));
  f.iniciarSesion({ ...a, sesion: "otra-1" }, DIRECTOR);
  const otra = { ...a, sesion: "otra-1" };
  assert.deepEqual([otra, b].map(sigue), [false, false]);
  assert.throws(() => f.empezar(otra, "app", "tres-3"), /depende de uno-1/);
  assert.equal(f.ver(otra).estado.tareas.get("app/uno-1")!.certificacion, "sin evidencia");
  f.retomar(otra, "app", "uno-1", "el registro perdió una línea");
  confirmar(ruta, "bien\n");
  assert.equal((await f.cerrar(otra, "app", "uno-1")).certificacion, "sin evidencia", "no se certifica sobre un registro incompleto");
});

test("un dictamen no puede apoyarse en el revisor de otra tarea", async (t) => {
  const { ruta, a, b, dictar, cerrar, sigue } = tres(t);
  f.empezar(a, "app", "uno-1");
  const commit = await cerrar(a, "bien");
  f.empezar(a, "app", "dos-2");
  confirmar(ruta, "bien\n");
  await f.cerrar(a, "app", "dos-2");
  f.delegar(a, { ...ENCARGO, tarea: "dos-2", delegacion: "ajena" });
  dictar(a, commit, "aprobada");
  assert.ok(sigue(b));
  const archivo = join(a.carpeta, "eventos", "opus-1.jsonl");
  writeFileSync(archivo, readFileSync(archivo, "utf8").split("\n").map((l) => (l.includes("tarea.revisada") ? l.replace('"delegacion":"d-1"', '"delegacion":"ajena"') : l)).join("\n"));
  assert.ok(f.ver(b).problemas.some((p) => /sin una delegación de revisión registrada para ella/.test(p.motivo)));
  assert.ok(!sigue(b));
});
