/** Un caso por hallazgo de la segunda revisión, sobre eba3942. */
import assert from "node:assert/strict";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { test, type TestContext } from "node:test";
import { agregar } from "../events.ts";
import * as f from "../factory.ts";
import { confirmar, contexto, DIRECTOR, escribirBacklog, git, mandato, MEDIODIA, proyecto, SHA, temporal, type TareaLab } from "./lab.ts";

const P = ["app", "uno-1"] as const;
const ASTRA = { proveedor: "codex", modelo: "astra", esfuerzo: "medium", encargo: "x", proyecto: "app", tarea: "uno-1" };
function preparar(t: TestContext, tareas: TareaLab[] = [{ id: "uno-1" }]) {
  const base = temporal(t);
  const ruta = proyecto(base, "app", tareas);
  const c = contexto(join(base, "registro"));
  f.abrir(c, JSON.stringify(mandato({ app: { ruta, rama: "trabajo" } })));
  f.iniciarSesion(c, DIRECTOR);
  f.empezar(c, ...P);
  return { base, ruta, c };
}
const viva = (c: f.Contexto) => f.ver(c).estado.tareas.get("app/uno-1")!;
const dictamen = (c: f.Contexto, commit: string, resultado: string, delegacion = "rev-1") => f.revisarTarea(c, ...P, { delegacion, commit, resultado, hallazgos: "x" });

test("un campo de más no cambia el tipo de un hecho descriptivo", (t) => {
  const { ruta, c } = preparar(t);
  const commit = confirmar(ruta, "bien");
  const e = f.registrar(c, "hito", { texto: "x" }, { proyecto: "app", tarea: "uno-1", commit, tipo: "tarea.completada" } as object);
  assert.equal(e.tipo, "hito.registrado");
  assert.equal(viva(c).estado, "en curso");
});

test("un cierre sin evidencia o sobre la propia base no se da por bueno al reconstruir", (t) => {
  const { ruta, c } = preparar(t, [{ id: "uno-1", riesgo: "critico" }]);
  const escribir = (tipo: "tarea.verificada" | "tarea.completada", commit: string, datos: object) => agregar(join(c.carpeta, "eventos"), { ejecucion: "ensayo-1", sesion: "opus-1", arnes: SHA, tipo, proyecto: "app", tarea: "uno-1", commit, datos: { ...datos } }, new Date(MEDIODIA.getTime() + 60_000));
  const base = git(ruta, "rev-parse", "HEAD");
  const buena = [{ comando: "x", codigo: 0, segundos: 1, salida: "salidas/x.log", sha256: "0" }];
  for (const [commit, verificaciones] of [[confirmar(ruta, "bien"), []], [base, buena]] as const) {
    escribir("tarea.verificada", commit, { resultado: "paso", verificaciones });
    escribir("tarea.completada", commit, { certificacion: "certificada" });
    assert.equal(viva(c).estado, "en curso");
  }
  assert.equal(f.ver(c).problemas.length, 2);
});

test("vaciar el verificador conservando el comando exige motivo y otra mirada", async (t) => {
  const { ruta, c } = preparar(t);
  writeFileSync(join(ruta, "verificar.mjs"), "process.exit(0)");
  confirmar(ruta, "mal");
  await assert.rejects(f.cerrar(c, ...P), /Explicá el motivo/);
  assert.equal((await f.cerrar(c, ...P, "lo simplifiqué")).certificacion, "pendiente de revisión");
});

test("cambiar un script de npm también cambia el verificador", async (t) => {
  const { ruta, c } = preparar(t, [{ id: "uno-1" }, { id: "dos-2", verificar: ["npm run --silent x"] }]);
  writeFileSync(join(ruta, "package.json"), JSON.stringify({ scripts: { x: "node -e 0" } }));
  confirmar(ruta, "bien");
  await f.cerrar(c, ...P);
  f.empezar(c, "app", "dos-2");
  writeFileSync(join(ruta, "package.json"), JSON.stringify({ version: "2.0.0", scripts: { x: "node -e 0" } }));
  confirmar(ruta, "bien ");
  assert.equal((await f.cerrar(c, "app", "dos-2")).certificacion, "controles en verde", "otro campo no es el verificador");
});

test("los dictámenes valen por commit: el adverso pesa siempre y uno viejo no borra al vigente", async (t) => {
  for (const [riesgo, viejo, nuevo, esperado] of [
    ["medio", null, ["aprobada", "observada"], "pendiente de revisión"],
    ["alto", "observada", ["aprobada"], "revisada"],
  ] as const) {
    const { ruta, c } = preparar(t, [{ id: "uno-1", riesgo }]);
    for (const delegacion of ["rev-1", "rev-2", "rev-viejo"]) f.delegar(c, { ...ASTRA, delegacion, rol: "revisión" });
    const a = confirmar(ruta, "previo"), b = confirmar(ruta, "bien");
    for (const [i, r] of nuevo.entries()) dictamen(c, b, r, `rev-${i + 1}`);
    if (viejo) dictamen(c, a, viejo, "rev-viejo");
    assert.equal((await f.cerrar(c, ...P)).certificacion, esperado);
    assert.equal(viva(c).certificacion, esperado);
  }
});

test("la hora comprobada es la registrada, y un reloj que retrocede no devuelve plazo", async (t) => {
  const { ruta, c } = preparar(t);
  confirmar(ruta, "bien");
  for (let vence = 1; vence <= 3; vence++) {
    let n = 0;
    await assert.rejects(f.cerrar({ ...c, reloj: () => (++n > vence ? new Date("2026-06-10T18:00:01-03:00") : MEDIODIA) }, ...P), /venció/);
    if (f.ver(c).eventos.at(-1)!.ts >= "2026-06-10T18") break;
  }
  await assert.rejects(f.cerrar(c, ...P), /venció/, "ya se registró un hecho posterior al vencimiento");
  assert.ok(f.reconciliar(c, f.ver(c))[0]!.minutosSinRegistro >= 0);
});

test("una subcarpeta es la misma copia de trabajo", (t) => {
  const { ruta, c } = preparar(t, [{ id: "uno-1" }, { id: "dos-2" }]);
  mkdirSync(join(ruta, "sub"));
  escribirBacklog(join(ruta, "sub"), [{ id: "dos-2" }]);
  git(ruta, "add", "-A");
  git(ruta, "commit", "-qm", "sub");
  assert.throws(() => f.empezar(c, "app", "dos-2", join(ruta, "sub")), /ya tiene un escritor/);
});

test("una delegación dada de baja no dictamina y una tarea admite un solo implementador", async (t) => {
  const { ruta, c } = preparar(t, [{ id: "uno-1", riesgo: "alto" }]);
  const commit = confirmar(ruta, "bien");
  f.delegar(c, { ...ASTRA, delegacion: "rev-1", rol: "revisión" });
  f.terminarDelegacion(c, "rev-1", "cancelada", "x");
  assert.throws(() => dictamen(c, commit, "aprobada"), /dio de baja/);
  f.delegar(c, { ...ASTRA, delegacion: "imp-1", rol: "implementación" });
  assert.throws(() => f.delegar(c, { ...ASTRA, delegacion: "imp-2", rol: "implementación" }), /ya está delegada en imp-1/);
  f.terminarDelegacion(c, "imp-1", "util", "x");
  await f.cerrar(c, ...P);
  assert.throws(() => f.delegar(c, { ...ASTRA, delegacion: "imp-3", rol: "implementación" }), /está completada/);
  f.delegar(c, { ...ASTRA, delegacion: "rev-2", rol: "revisión" });
  dictamen(c, commit, "aprobada", "rev-2");
  assert.equal(viva(c).certificacion, "revisada");
});

test("dar de baja a quien ya dictaminó retira su aprobación y conserva lo que observó", async (t) => {
  for (const baja of ["descartada", "cancelada"]) {
    const { ruta, c } = preparar(t, [{ id: "uno-1", riesgo: "alto" }]);
    const commit = confirmar(ruta, "bien");
    const opinar = (delegacion: string, resultado: string, fin: string) => {
      f.delegar(c, { ...ASTRA, delegacion, rol: "revisión" });
      dictamen(c, commit, resultado, delegacion);
      const antes = viva(c).dictamenes.get(commit);
      f.terminarDelegacion(c, delegacion, fin, "x");
      return [antes, viva(c).dictamenes.get(commit)];
    };
    await f.cerrar(c, ...P);
    assert.deepEqual(opinar("rev-1", "aprobada", baja), [true, undefined]);
    assert.equal(viva(c).certificacion, "pendiente de revisión");
    assert.deepEqual(f.revisionesPendientes(f.ver(c)).map((r) => [r.tarea, r.origen, r.observada, r.delegable]), [["uno-1", "propia", false, true]]);
    assert.deepEqual(opinar("rev-2", "observada", baja), [false, false]);
    assert.deepEqual(opinar("rev-3", "aprobada", baja), [true, false], "vuelve a pesar la observación anterior");
    assert.deepEqual(f.revisionesPendientes(f.ver(c)).map((r) => [r.observada, r.delegable]), [[true, false]]);
    assert.deepEqual(opinar("rev-4", "aprobada", "util"), [true, true]);
    assert.equal(viva(c).certificacion, "revisada");
    assert.deepEqual(f.revisionesPendientes(f.ver(c)), []);
  }
});

test("una aprobación dada de baja no reinicia la cuenta de revisiones observadas", (t) => {
  const { ruta, c } = preparar(t);
  const commit = confirmar(ruta, "bien");
  for (const [i, resultado] of ["observada", "observada", "aprobada", "observada"].entries()) {
    f.delegar(c, { ...ASTRA, delegacion: `rev-${i}`, rol: "revisión" });
    dictamen(c, commit, resultado, `rev-${i}`);
  }
  assert.equal(f.reevaluar(f.ver(c).eventos, ...P), false);
  f.terminarDelegacion(c, "rev-2", "descartada", "x");
  assert.equal(f.reevaluar(f.ver(c).eventos, ...P), true);
});

test("un dictamen puede citar el resultado original del revisor", (t) => {
  const { ruta, c } = preparar(t);
  const commit = confirmar(ruta, "bien");
  for (const delegacion of ["rev-1", "rev-2"]) f.delegar(c, { ...ASTRA, delegacion, rol: "revisión" });
  const con = (delegacion: string, referencia?: string) => f.revisarTarea(c, ...P, { delegacion, commit, resultado: "aprobada", hallazgos: "x", ...(referencia !== undefined ? { referencia } : {}) });
  assert.throws(() => con("rev-1", " "), /referencia/);
  assert.equal(con("rev-1", "salidas/rev-1.md").datos["referencia"], "salidas/rev-1.md");
  assert.ok(!("referencia" in con("rev-2").datos));
});
