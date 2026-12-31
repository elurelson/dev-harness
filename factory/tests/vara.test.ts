/** Hallazgos de la tercera y la cuarta revisión sobre cambios silenciosos del verificador. */
import assert from "node:assert/strict";
import { test } from "node:test";
import { cambioLaVara } from "../backlog.ts";
import type { Arbol } from "../git.ts";

const arbol = (archivos: Record<string, string>): Arbol => ({ huellas: new Map(Object.entries(archivos)), leer: (a) => archivos[a]! });
const cambia = (comando: string, archivo: string, antes = "exit 1", ahora: string | null = "exit 0"): boolean =>
  cambioLaVara([comando], arbol({ [archivo]: antes, "src/a.ts": "a" }), arbol({ ...(ahora === null ? {} : { [archivo]: ahora }), "src/a.ts": "b" }));
const pkg = (scripts: object, version = "1"): string => JSON.stringify({ version, scripts });

test("nota el cambio en cualquier forma de nombrar el archivo", () => {
  for (const [comando, archivo] of [
    ["node verificar.mjs", "verificar.mjs"], ["node ./PRUEBA.mjs", "prueba.mjs"], ['node "mi prueba.mjs"', "mi prueba.mjs"],
    ['node "mi prueba.mjs">nul', "mi prueba.mjs"], ["node mia.mjs>nul", "mia.mjs"], ["node a.mjs&&node mia.mjs", "mia.mjs"], ["node O'Brien.mjs", "O'Brien.mjs"],
    [`node "O'Brien test.mjs"`, "O'Brien test.mjs"], ["node validar.mjs pkg/package.json", "pkg/package.json"], ["node scripts\\ver.mjs", "scripts/ver.mjs"],
    ['node "mis datos"/ver.mjs', "mis datos/ver.mjs"], ["node C:/repo/scripts/ver.mjs", "scripts/ver.mjs"], ["node scripts/ver", "scripts/ver.js"], ["node scripts", "scripts/index.js"],
    ["pwsh -File:scripts/ver.ps1", "scripts/ver.ps1"], ["tsc --project=conf/tsconfig.json", "conf/tsconfig.json"], ["node ver.mjs", "ver.mjs"],
  ] as const) assert.equal(cambia(comando, archivo), true, comando);
  assert.equal(cambia("node ver.mjs", "ver.mjs", "exit 1", null), true, "borrarlo también cuenta");
});

test("nota el cambio en los scripts de npm y en lo que esos scripts nombran", () => {
  for (const comando of ["npm --prefix pkg test", "npm --prefix=pkg test", 'npm --prefix "pkg" run --silent test', "cd pkg && npm test"]) {
    assert.equal(cambia(comando, "pkg/package.json", pkg({ test: "node x.mjs" }), pkg({ test: "node -e 0" })), true, comando);
    const antes = { "pkg/package.json": pkg({ test: "node x.mjs", start: "node y.mjs" }), "pkg/x.mjs": "1", "pkg/y.mjs": "1" };
    assert.equal(cambioLaVara([comando], arbol(antes), arbol({ ...antes, "pkg/x.mjs": "2" })), true, comando);
    assert.equal(cambioLaVara([comando], arbol(antes), arbol({ ...antes, "pkg/y.mjs": "2" })), false, "start no se usa");
  }
  const scripts = (ahora: object): boolean => cambia("npm test", "package.json", pkg({ test: "x", start: "y" }), pkg(ahora, "2"));
  assert.equal(scripts({ test: "x", start: "y" }), false, "la versión no es el verificador");
  assert.equal(scripts({ test: "x", start: "otro", capturas: "z" }), false, "scripts que nadie usa");
  assert.equal(scripts({ test: "x", start: "y", pretest: "z" }), true, "un paso previo nuevo");
  assert.equal(scripts({ start: "y" }), true, "borrar el que se usa");
});

test("sigue scripts que llaman a otros, sus pasos previos y archivos de otra carpeta", () => {
  const caso = (comando: string, archivos: Record<string, string>, cambiado: string): boolean => cambioLaVara([comando], arbol(archivos), arbol({ ...archivos, [cambiado]: "otra cosa" }));
  assert.equal(caso("cd pkg && node verificar.mjs", { "pkg/verificar.mjs": "1" }, "pkg/verificar.mjs"), true);
  assert.equal(caso("cd pkg && node verificar", { "pkg/verificar.js": "1" }, "pkg/verificar.js"), true);
  assert.equal(caso("npm --prefix pkg test", { "pkg/package.json": pkg({ test: "node check" }), "pkg/check.js": "1" }, "pkg/check.js"), true);
  assert.equal(caso("cd packages && npm --prefix api test", { "packages/api/package.json": pkg({ test: "node check.mjs" }), "packages/api/check.mjs": "1" }, "packages/api/check.mjs"), true);
  assert.equal(caso("npm test", { "package.json": pkg({ test: "vitest run" }), "tests/test.js": "1" }, "tests/test.js"), false);
  const revisar = { "scripts/check.mjs": "1", "src/a.ts": "1" };
  for (const [comando, archivo, scripts] of [
    ["npm test", "package.json", { test: "npm run check", check: "node scripts/check.mjs" }], ["npm test", "package.json", { test: "x", pretest: "node scripts/check.mjs" }],
    ["npm --prefix pkg test", "pkg/package.json", { test: "node ../scripts/check.mjs" }],
  ] as const) {
    const archivos = { ...revisar, [archivo]: pkg(scripts) };
    assert.equal(caso(comando, archivos, "scripts/check.mjs"), true, JSON.stringify(scripts));
    assert.equal(caso(comando, archivos, "src/a.ts"), false);
  }
});

test("el trabajo común no pide explicaciones", () => {
  for (const comando of ["npm test", "npm run --silent typecheck", "node verificar.mjs", "pwsh -NoProfile -File scripts/build.ps1"])
    for (const archivo of ["src/verificar-datos.ts", "tests/uno.test.ts", "docs/build.md", "src/ui/pantalla.tsx", "mi-verificar.mjs"])
      assert.equal(cambia(comando, archivo), false, comando + " · " + archivo);
  assert.equal(cambioLaVara(["node nueva.mjs"], arbol({}), arbol({ "nueva.mjs": "x" })), false, "un verificador nuevo no debilita nada");
});
