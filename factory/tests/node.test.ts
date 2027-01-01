/** La versión de Node con la que se cierra es la que pide el proyecto. */
import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import * as f from "../factory.ts";
import { cumple } from "../node.ts";
import { confirmar, contexto, DIRECTOR, mandato, proyecto, temporal } from "./lab.ts";

test("entiende las formas comunes de pedir una versión", () => {
  for (const [version, rango, esperado] of [
    ["v24.18.0", ">=24 <25", true], ["v26.1.0", ">=24 <25", false], ["v24.18.0", ">= 24.0.0 < 25", true], ["v22.9.0", ">=24", false],
    ["v24.18.0", "24", true], ["v24.18.0", "24.x", true], ["v25.0.0", "24.x", false], ["v24.18.0", "^24.2.0", true], ["v24.1.0", "^24.2.0", false], ["v25.0.0", "^24.2.0", false],
    ["v24.2.9", "~24.2.1", true], ["v24.3.0", "~24.2.1", false], ["v24.9.0", ">24", false], ["v24.9.0", "<=24", true], ["v22.1.0", "^20 || ^22", true], ["v21.1.0", "^20 || ^22", false],
    ["v26.0.0-nightly2026", ">=26", true], ["v24.0.0", "*", true], ["v24.0.0", "18 - 20", null], ["v24.0.0", "lts/*", null],
  ] as const) assert.equal(cumple(version, rango), esperado, `${version} con «${rango}»`);
});

test("cerrar frena antes de verificar si corre otra versión, y no gasta un intento", async (t) => {
  const base = temporal(t);
  const ruta = proyecto(base, "app", [{ id: "uno-1" }]);
  const c = contexto(join(base, "registro"));
  f.abrir(c, JSON.stringify(mandato({ app: { ruta, rama: "trabajo" } })));
  f.iniciarSesion(c, DIRECTOR);
  f.empezar(c, "app", "uno-1");
  const pedir = (archivo: string, texto: string): void => { writeFileSync(join(ruta, archivo), texto); confirmar(ruta, "bien"); };
  pedir("package.json", JSON.stringify({ engines: { node: "<20" } }));
  await assert.rejects(f.cerrar(c, "app", "uno-1"), /pide Node <20 y en esta terminal corre v\d+/);
  pedir("package.json", "{}");
  pedir(".nvmrc", "v18.20.0\n");
  await assert.rejects(f.cerrar(c, "app", "uno-1"), /pide Node 18 /);
  assert.equal(f.ver(c).eventos.filter((e) => e.tipo === "tarea.verificada").length, 0);
  pedir("package.json", JSON.stringify({ engines: { node: ">=20" } }));
  assert.equal((await f.cerrar(c, "app", "uno-1")).certificacion, "controles en verde", "el de package.json manda");
});
