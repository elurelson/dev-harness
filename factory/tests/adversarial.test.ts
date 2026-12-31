/** Un caso por hallazgo de la revisión independiente de ec89686. Cada uno certificaba o registraba algo falso. */
import assert from "node:assert/strict";
import { readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { test, type TestContext } from "node:test";
import * as f from "../factory.ts";
import { cli, confirmar, contexto, DIRECTOR, escribirBacklog, git, mandato, MEDIODIA, proyecto, temporal, type TareaLab } from "./lab.ts";

const P = ["app", "uno-1"] as const;
function preparar(t: TestContext, tareas: TareaLab[] = [{ id: "uno-1" }]) {
  const base = temporal(t);
  const ruta = proyecto(base, "app", tareas);
  const c = contexto(join(base, "registro"));
  f.abrir(c, JSON.stringify(mandato({ app: { ruta, rama: "trabajo" } })));
  f.iniciarSesion(c, DIRECTOR);
  return { base, ruta, c };
}
const viva = (c: f.Contexto) => f.ver(c).estado.tareas.get("app/uno-1")!;

test("1. un hecho descriptivo no puede completar ni certificar", (t) => {
  const { c } = preparar(t);
  f.empezar(c, ...P);
  for (const tipo of ["tarea.completada", "tarea.verificada", "constructor"]) {
    assert.throws(() => f.registrar(c, tipo as f.Descriptivo, { texto: "x" }, { proyecto: "app", tarea: "uno-1" }), /admite/);
  }
  assert.throws(() => f.detener(c, "tarea.completada" as "tarea.pausada", ...P, "x"), /bloquear o pausar/);
  assert.equal(viva(c).estado, "en curso");
});

test("2. un dictamen adverso posterior pesa más que la aprobación previa", async (t) => {
  const { ruta, c } = preparar(t, [{ id: "uno-1", riesgo: "alto" }]);
  f.empezar(c, ...P);
  for (const delegacion of ["aprobada", "observada"]) f.delegar(c, { delegacion, proveedor: "codex", modelo: "astra", esfuerzo: "medium", rol: "revisión", encargo: "x", proyecto: "app", tarea: "uno-1" });
  const commit = confirmar(ruta, "bien");
  for (const resultado of ["aprobada", "observada"]) f.revisarTarea(c, ...P, { delegacion: resultado, commit, resultado, hallazgos: "x" });
  assert.equal((await f.cerrar(c, ...P)).certificacion, "pendiente de revisión");
});

test("3. bajar el riesgo en el camino no evita la revisión", async (t) => {
  const { ruta, c } = preparar(t, [{ id: "uno-1", riesgo: "critico" }]);
  f.empezar(c, ...P);
  escribirBacklog(ruta, [{ id: "uno-1", riesgo: "bajo" }]);
  confirmar(ruta, "bien");
  const r = await f.cerrar(c, ...P, "parecía menos riesgoso");
  assert.equal(r.certificacion, "pendiente de revisión");
  assert.equal(r.evento.datos["riesgo"], "critico");
});

test("4. un archivo oculto a Git no hace pasar un commit defectuoso", async (t) => {
  for (const marca of ["--assume-unchanged", "--skip-worktree"]) {
    const { ruta, c } = preparar(t);
    f.empezar(c, ...P);
    confirmar(ruta, "mal");
    git(ruta, "update-index", marca, "valor.txt");
    writeFileSync(join(ruta, "valor.txt"), "bien");
    await assert.rejects(f.cerrar(c, ...P), /oculto valor\.txt/);
  }
});

test("5. no certifica si la rama dejó de ser la autorizada", async (t) => {
  const { ruta, c } = preparar(t);
  f.empezar(c, ...P);
  git(ruta, "switch", "-q", "-c", "main");
  confirmar(ruta, "bien");
  await assert.rejects(f.cerrar(c, ...P), /cambió a la rama «main»/);
});

test("5b. si el plazo vence durante la verificación, queda la evidencia y no el cierre", async (t) => {
  const { ruta, c } = preparar(t);
  f.empezar(c, ...P);
  const commit = confirmar(ruta, "bien");
  let lecturas = 0;
  const reloj = () => (readdirSync(c.carpeta).includes("salidas") || lecturas++ > 50 ? new Date("2026-06-10T18:00:01-03:00") : MEDIODIA);
  await assert.rejects(f.cerrar({ ...c, reloj }, ...P), /venció/);
  assert.equal(viva(c).estado, "en curso");
  assert.equal(viva(c).verificada, commit);
});

test("6. no delega sobre algo ajeno, sin empezar o con la ejecución cerrada", (t) => {
  const { c } = preparar(t);
  const d = { delegacion: "d-1", proveedor: "codex", modelo: "astra", esfuerzo: "medium", rol: "revisión", encargo: "x", proyecto: "app", tarea: "uno-1" };
  assert.throws(() => f.delegar(c, d), /no se empezó/);
  assert.throws(() => f.delegar(c, { ...d, proyecto: "ajeno" }), /no se empezó/);
  f.empezar(c, ...P);
  f.detener(c, "tarea.pausada", ...P, "x");
  f.cerrarEjecucion(c, "fin");
  assert.throws(() => f.delegar(c, d), /está cerrada/);
  assert.throws(() => f.iniciarSesion({ ...c, sesion: "otra" }, DIRECTOR), /está cerrada/);
});

test("tres revisiones adversas distintas piden reevaluar sin certificar ni bloquear", (t) => {
  const { ruta, c } = preparar(t);
  f.empezar(c, ...P);
  const commit = confirmar(ruta, "bien");
  const revisar = (delegacion: string, resultado = "observada") => {
    const r = cli("revision", "--ejecucion", c.carpeta, "--sesion", c.sesion, "--proyecto", P[0], "--tarea", P[1],
      "--delegacion", delegacion, "--resultado", resultado, "--hallazgos", "caso límite", "--commit", commit);
    assert.equal(r.status, 0, r.stderr);
    return r.stdout;
  };
  for (const delegacion of ["primera", "segunda", "tercera", "cuarta", "quinta"]) {
    f.delegar(c, { delegacion, proveedor: "codex", modelo: "astra", esfuerzo: "medium", rol: "revisión", encargo: "Revisar", proyecto: P[0], tarea: P[1] });
  }
  for (const id of ["primera", "segunda"]) assert.doesNotMatch(revisar(id), /Reevaluá/);
  assert.match(revisar("tercera"), /Reevaluá/);
  assert.equal(viva(c).dictamenes.get(commit), false);
  const v = f.ver(c);
  assert.equal(f.reevaluar(v.eventos, "otro", P[1]), false);
  assert.equal(f.reevaluar(v.eventos, P[0], "otra"), false);
  const siguiente = cli("siguiente", "--ejecucion", c.carpeta);
  assert.match(siguiente.stdout, /Reevaluá app\/uno-1/);
  assert.doesNotMatch(revisar("cuarta", "aprobada"), /Reevaluá/);
  assert.doesNotMatch(revisar("quinta"), /Reevaluá/);
});

test("un dictamen exige una sesión iniciada y no se anota dos veces", (t) => {
  const { ruta, c } = preparar(t);
  f.empezar(c, ...P);
  const commit = confirmar(ruta, "bien");
  f.delegar(c, { delegacion: "rev-1", proveedor: "codex", modelo: "astra", esfuerzo: "medium", rol: "revisión", encargo: "x", proyecto: P[0], tarea: P[1] });
  const d = { delegacion: "rev-1", commit, resultado: "observada", hallazgos: "x" }, nadie = { ...c, sesion: "sin-sesion" };
  const antes = f.ver(c).eventos.length;
  assert.throws(() => f.revisarTarea(nadie, ...P, d), /no está iniciada/);
  assert.throws(() => f.terminarDelegacion(nadie, "rev-1", "util", "x"), /no está iniciada/);
  const sinNombre = cli("revision", "--ejecucion", c.carpeta, "--proyecto", P[0], "--tarea", P[1], "--delegacion", "rev-1", "--resultado", "observada", "--hallazgos", "x", "--commit", commit);
  assert.equal(sinNombre.status, 1);
  assert.match(sinNombre.stderr, /DEVHARNESS_SESION/);
  assert.equal(f.ver(c).eventos.length, antes, "nada quedó escrito");
  f.revisarTarea(c, ...P, d);
  assert.throws(() => f.revisarTarea(c, ...P, d), /ya dictaminó/);
  assert.throws(() => f.revisarTarea(c, ...P, { ...d, resultado: "aprobada" }), /ya dictaminó/);
  assert.equal(viva(c).dictamenes.get(commit), false);
  assert.equal(cli("estado", "--ejecucion", c.carpeta).status, 0, "mirar no pide sesión");
});
