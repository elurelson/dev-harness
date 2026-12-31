/** Un caso por hallazgo de la tercera revisión, sobre 3624024, salvo el verificador, que está en vara.test.ts. */
import assert from "node:assert/strict";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { test, type TestContext } from "node:test";
import * as f from "../factory.ts";
import { confirmar, contexto, DIRECTOR, git, mandato, proyecto, temporal, type TareaLab } from "./lab.ts";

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

test("un rechazo por vencimiento sigue valiendo si después retrocede el reloj", async (t) => {
  const { ruta, c } = preparar(t);
  confirmar(ruta, "bien");
  await assert.rejects(f.cerrar({ ...c, reloj: () => new Date("2026-06-10T19:00:00-03:00") }, ...P), /venció/);
  await assert.rejects(f.cerrar(c, ...P), /venció/);
});

test("lo que se registra nunca cae después del plazo que se comprobó", (t) => {
  const { c } = preparar(t);
  const borde = { ...c, reloj: () => new Date("2026-06-10T17:59:59.998-03:00") };
  f.registrar(borde, "hito", { texto: "x" });
  f.registrar(borde, "hito", { texto: "x" });
  assert.throws(() => f.retomar(borde, ...P, "sigo"), /venció/);
});

test("una subcarpeta en el mandato no habilita otra rama", async (t) => {
  const base = temporal(t);
  const ruta = proyecto(base, "app", [{ id: "uno-1" }]);
  const c = contexto(join(base, "registro"));
  f.abrir(c, JSON.stringify(mandato({ app: { ruta: join(ruta, "docs"), rama: "trabajo" } })));
  f.iniciarSesion(c, DIRECTOR);
  f.empezar(c, ...P);
  git(ruta, "switch", "-qc", "equivocada");
  confirmar(ruta, "bien");
  await assert.rejects(f.cerrar(c, ...P), /cambió a la rama/);
});

test("pausar una tarea no libera la copia mientras alguien la implementa", (t) => {
  const { c } = preparar(t, [{ id: "uno-1" }, { id: "dos-2" }]);
  f.delegar(c, { ...ASTRA, delegacion: "imp-1", rol: "implementación" });
  f.detener(c, "tarea.pausada", ...P, "x");
  assert.throws(() => f.empezar(c, "app", "dos-2"), /imp-1 sigue abierta/);
  f.terminarDelegacion(c, "imp-1", "cancelada", "x");
  f.empezar(c, "app", "dos-2");
});

test("una apertura cortada se puede repetir y una completa no", (t) => {
  const base = temporal(t);
  const ruta = proyecto(base, "app", [{ id: "uno-1" }]);
  const c = contexto(join(base, "registro"));
  const texto = JSON.stringify(mandato({ app: { ruta, rama: "trabajo" } }));
  assert.throws(() => f.abrir({ ...c, sesion: "No Vale" }, texto), /identificador/);
  assert.equal(existsSync(join(c.carpeta, "mandato.json")), false);
  mkdirSync(c.carpeta, { recursive: true });
  writeFileSync(join(c.carpeta, "mandato.json"), texto);
  f.abrir(c, texto);
  assert.throws(() => f.abrir(c, texto), /ya está abierta/);
});
