/** Regla corta de DH-23: una prueba que pierde más líneas de las que gana, o un comando de package.json que cambia. */
import assert from "node:assert/strict";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test, type TestContext } from "node:test";
import { aflojaControles } from "../vara.ts";
import { git, temporal } from "./lab.ts";

const lineas = (n: number, texto = "x"): string => Array.from({ length: n }, (_, i) => `${texto} ${i}\n`).join("");
/** Si pasar de unos archivos a otros pide motivo. Un valor null borra el archivo. */
function caso(t: TestContext) {
  const ruta = temporal(t);
  git(ruta, "init", "--quiet", "-b", "trabajo");
  const guardar = (archivos: Record<string, string | null>): string => {
    for (const [a, texto] of Object.entries(archivos)) {
      if (texto === null) rmSync(join(ruta, a));
      else { mkdirSync(dirname(join(ruta, a)), { recursive: true }); writeFileSync(join(ruta, a), texto); }
    }
    git(ruta, "add", "-A");
    git(ruta, "commit", "-qm", "x", "--allow-empty");
    return git(ruta, "rev-parse", "HEAD");
  };
  return (antes: Record<string, string>, ahora: Record<string, string | null>, comandos: string[] = ["npm test"]): boolean => {
    const base = guardar(antes);
    return aflojaControles(ruta, base, guardar(ahora), comandos);
  };
}

test("vaciar, recortar o borrar una prueba pide motivo", (t) => {
  const nota = caso(t);
  for (const archivo of ["tests/a.ts", "src/b.test.ts", "src/c.spec.js", "pkg/__tests__/d.js", "scripts/test.ps1", "tests/con espacio y ñ.ts"]) {
    assert.equal(nota({ [archivo]: lineas(6) }, { [archivo]: lineas(5) }), true, archivo);
    assert.equal(nota({ [archivo]: lineas(6) }, { [archivo]: null }), true, `${archivo} borrado`);
  }
});

test("agregar o ampliar pruebas, y el trabajo común, no piden nada", (t) => {
  const nota = caso(t);
  assert.equal(nota({}, { "tests/nueva.ts": lineas(3) }), false);
  assert.equal(nota({ "tests/a.ts": lineas(3) }, { "tests/a.ts": lineas(9, "otra") }), false);
  assert.equal(nota({ "src/a.ts": lineas(9), "scripts/infra.mjs": lineas(9), "src/contest.ts": lineas(9) }, { "src/a.ts": lineas(1), "scripts/infra.mjs": null, "src/contest.ts": null }), false);
  // Límite aceptado: el mismo largo no se nota.
  assert.equal(nota({ "tests/b.ts": lineas(3) }, { "tests/b.ts": lineas(3, "floja") }), false);
});

test("un control que los comandos nombran cuenta como prueba", (t) => {
  const nota = caso(t);
  assert.equal(nota({ "tooling/ver.mjs": lineas(6) }, { "tooling/ver.mjs": lineas(1) }, ["pnpm lint && node tooling\\ver.mjs"]), true);
  assert.equal(nota({ "tooling/ver.mjs": lineas(6) }, { "tooling/ver.mjs": lineas(1) }, ["pnpm lint"]), false);
});

test("cambiar o quitar un comando de package.json pide motivo y agregar otro no", (t) => {
  const nota = caso(t);
  const pkg = (scripts: object, version = "1"): string => JSON.stringify({ version, scripts });
  for (const archivo of ["package.json", "packages/app/package.json"]) {
    assert.equal(nota({ [archivo]: pkg({ test: "a" }) }, { [archivo]: pkg({ test: "b" }) }), true, archivo);
    assert.equal(nota({ [archivo]: pkg({ test: "a" }) }, { [archivo]: pkg({}) }), true, `${archivo} sin el comando`);
    assert.equal(nota({ [archivo]: pkg({ test: "a" }) }, { [archivo]: null }), true, `${archivo} borrado`);
    assert.equal(nota({ [archivo]: pkg({ test: "a" }) }, { [archivo]: pkg({ test: "a", otro: "b" }, "2") }), false, `${archivo} con uno más`);
    assert.equal(nota({}, { [archivo]: pkg({ test: "a", nuevo: "c", otro: "b" }) }), false);
  }
});
