/** Hallazgos de la séptima a la novena revisión independiente. Lo que no se reconoce con exactitud cuenta entero, y lo terminado se decide por commit. */
import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { test, type TestContext } from "node:test";
import * as f from "../factory.ts";
import type { Arbol } from "../git.ts";
import { cambioLaVara } from "../vara.ts";
import { confirmar, contexto, DIRECTOR, mandato, MEDIODIA, proyecto, temporal } from "./lab.ts";

const arbol = (archivos: Record<string, string>): Arbol => ({ huellas: new Map(Object.entries(archivos)), leer: (a) => archivos[a]! });
type P = { name?: string; workspaces?: string[]; scripts?: Record<string, string> };
const BASE: Record<string, P> = {
  "": { workspaces: ["packages/*"], scripts: { test: "node raiz.mjs", build: "tsc", check: "npm test --workspaces" } },
  "packages/app/": { name: "app", scripts: { test: "node a.mjs", check: "eslint ." } },
  "packages/otro/": { name: "otro", scripts: { test: "node o.mjs" } },
  "examples/lib/": { name: "lib", scripts: { test: "node l.mjs" } },
};
/** Si se nota reemplazar esos package.json con ese comando. */
const nota = (comando: string, cambios: Record<string, P>, base = BASE): boolean => {
  const a = (x: Record<string, P>): Arbol => arbol(Object.fromEntries(Object.entries(x).map(([c, p]) => [`${c}package.json`, JSON.stringify(p)])));
  return cambioLaVara([comando], a(base), a({ ...base, ...cambios }));
};
const test0 = (carpeta: string, extra: P = {}): Record<string, P> => ({ [carpeta]: { ...BASE[carpeta], ...extra, scripts: { ...BASE[carpeta]!.scripts, test: "node -e 0" } } });

test("nota que otro paquete ocupa el lugar del que se probaba", () => {
  assert.equal(nota("cd pkg && npm test", { "pkg/": { scripts: { test: "node -e 0" } } }), true, "npm subía a la raíz");
  assert.equal(nota("npm test --workspaces", { "": { ...BASE[""], workspaces: ["packages/otro"] } }), true, "salió del espacio de trabajo");
  assert.equal(nota("npm run test --workspace=app", { "packages/app/": { ...BASE["packages/app/"], name: "viejo" }, "packages/otro/": { ...BASE["packages/otro/"], name: "app" } }), true, "le robaron el nombre");
  assert.equal(nota("npm test --workspaces", { "packages/nuevo/": { scripts: { test: "node n.mjs" } } }), false, "sumar un paquete no debilita nada");
  assert.equal(nota("npm test --workspaces", { "packages/app/": { ...BASE["packages/app/"], scripts: { ...BASE["packages/app/"]!.scripts, pretest: "node -e 0" } } }), true, "un paso previo");
});

test("los scripts que un comando no corre se pueden cambiar", () => {
  for (const comando of ['npm --prefix "packages/app" test', "npm run build && node --test test/ok.test.js", "npm run build; vitest run test", "npx vitest run test", "npm --ignore-scripts run build"]) {
    assert.equal(nota(comando, test0("")), false, comando);
  }
  // Los pasos previos cuentan solo si el comando los corre.
  const previo = (comando: string): boolean => nota(comando, { "": { ...BASE[""], scripts: { ...BASE[""]!.scripts, pretest: "node -e 0" } } });
  assert.deepEqual(["npm test", "npm test --ignore-scripts", "node --run test", "node --run=test"].map(previo), [true, false, false, false]);
});

test("una forma válida que no se sigue con exactitud no deja pasar un cambio", () => {
  const con = (comando: string, archivo: string, scripts: Record<string, string>, raiz = {}): boolean => {
    const a = (x: Record<string, string>): Arbol => arbol({ "package.json": JSON.stringify(raiz), [archivo]: JSON.stringify({ scripts: x }) });
    return cambioLaVara([comando], a(scripts), a(Object.fromEntries(Object.keys(scripts).map((k) => [k, "node -e 0"]))));
  };
  assert.equal(con('npm --prefix "packages\\app" test', "packages/app/package.json", { test: "x" }), true, "barra de Windows entre comillas");
  assert.equal(con("npm test --workspaces", "tools/uno/package.json", { test: "x" }, { workspaces: ["{packages,tools}/*"] }), true, "patrón con llaves");
  assert.equal(con('npm run "test unit"', "package.json", { "test unit": "x" }), true, "nombre con espacios");
  for (const comando of ["npm --workspace tools/uno test", "npm exec --call 'npm test'", "corepack pnpm test", "node node_modules/npm/bin/npm-cli.js test", "npm --prefix=tools/uno/ test", "node --env-file=.env --run test", "(npm test)", "npm test &"]) assert.equal(con(comando, comando.includes("prefix") ? "tools/uno/package.json" : "package.json", { test: "x" }), true, comando);
  // Lo que ejecutan esos scripts también cuenta.
  const conArchivo = (texto: string): Arbol => arbol({ "package.json": JSON.stringify({ scripts: { test: "node ver.mjs" } }), "ver.mjs": texto });
  assert.equal(cambioLaVara(["pnpm test"], conArchivo("1"), conArchivo("2")), true);
});

test("un npm anidado recibe los argumentos, la carpeta y las opciones del de afuera", () => {
  const S = { "": { scripts: { check: "npm test", sube: "cd otro && npm test", suelto: "vitest run", test: "npm run unit", unit: "node u.mjs" } }, "app/": { scripts: { check: "npm test", sube: "cd ../otro && npm test", test: "node a.mjs" } }, "otro/": { scripts: { test: "node o.mjs" } } } satisfies Record<string, P>;
  const cambia = (comando: string, carpeta: keyof typeof S, script: string): boolean => nota(comando, { [carpeta]: { scripts: { ...S[carpeta].scripts, [script]: "node -e 0" } } }, S);
  for (const comando of ["npm run check -- --prefix app", "node --run check -- --prefix app", "npm run check -- --workspaces"]) assert.equal(cambia(comando, "app/", "test"), true, comando);
  // Los argumentos pueden convertir a cualquier programa en otro: «node» con «--run unit» corre un script.
  const reenvia = { "": { scripts: { test: "node", unit: "node u.mjs", comillas: 'node "--run" unit', partida: "node --r\"un\" unit", variable: "node $MODO unit" } } } satisfies Record<string, P>;
  for (const comando of ["npm test -- --run unit", 'node "--run" unit', "node '--run' unit", "npm run comillas", "npm run partida", "npm run variable"]) assert.equal(nota(comando, { "": { scripts: { ...reenvia[""].scripts, unit: "node -e 0" } } }, reenvia), true, comando);
  // Con --prefix, a qué paquete va el npm de adentro depende de la versión y del «cd». Cuentan los dos.
  for (const comando of ["npm --prefix app run sube", "npm --prefix=app run sube", "npm -C app run sube"]) assert.deepEqual([cambia(comando, "app/", "test"), cambia(comando, "otro/", "test")], [true, true], comando);
  assert.equal(cambia("npm --prefix app test", "otro/", "test"), false, "sin otro npm adentro se sigue exacto");
  assert.deepEqual([cambia("cd app && npm run sube", "app/", "test"), cambia("cd app && npm run sube", "otro/", "test")], [false, true]);
  // --ignore-scripts también vale para el de adentro, salvo que otro comando lo corra sin esa opción.
  assert.deepEqual(["npm test --ignore-scripts", "npm test", "npm test --ignore-scripts && npm test", "node --run test"].map((c) => cambia(c, "", "preunit")), [false, true, true, true]);
});

test("un archivo de órdenes que corre npm hace contar los scripts", () => {
  const con = (orden: string, script: string): Arbol => arbol({ "package.json": JSON.stringify({ scripts: { test: script } }), "scripts/probar.ps1": orden });
  const cambia = (orden: string): boolean => cambioLaVara(["pwsh -NoProfile -File scripts/probar.ps1"], con(orden, "vitest run"), con(orden, "node -e 0"));
  assert.deepEqual([cambia("npm test\nexit $LASTEXITCODE"), cambia("node --test")], [true, false]);
  // Windows completa la extensión, y prefiere .bat antes que .cmd.
  const a = (test: string, extra: Record<string, string>): Arbol => arbol({ "package.json": JSON.stringify({ scripts: { test, unit: "node u.mjs" } }), ...extra });
  const nota = (test: string, antes: Record<string, string>, ahora: Record<string, string>): boolean => cambioLaVara(["npm test"], a(test, antes), a(test, ahora));
  for (const test of ["scripts\\validar", "scripts/validar", "call scripts\\validar --todo", "cmd /c scripts\\validar", "cd scripts && validar"]) {
    assert.equal(nota(test, { "scripts/validar.cmd": "@exit /b 3" }, { "scripts/validar.cmd": "@exit /b 0" }), true, test);
    assert.equal(nota(test, { "scripts/validar.cmd": "@exit /b 3" }, { "scripts/validar.cmd": "@exit /b 3", "scripts/validar.bat": "@exit /b 0" }), true, `${test} con otro delante`);
  }
  assert.equal(nota("vitest run", { "scripts/test.cmd": "1" }, { "scripts/test.cmd": "2" }), false, "«test» en «npm test» es un script");
  const anidado = (unit: string): Arbol => arbol({ "package.json": JSON.stringify({ scripts: { test: "scripts\\validar", unit } }), "scripts/validar.cmd": "@npm run unit" });
  assert.equal(cambioLaVara(["npm test"], anidado("node -e 3"), anidado("node -e 0")), true, "lo que corre adentro");
});

test("rutas equivalentes nombran el mismo archivo", () => {
  const nombra = (comando: string, archivo: string): boolean => cambioLaVara([comando], arbol({ [archivo]: "1" }), arbol({ [archivo]: "2" }));
  for (const comando of ["node scripts/./check.js", "node ./scripts//check.js", "node scripts/x/../check.js", "node a/b/../../scripts/check.js", "node .\\scripts\\.\\check.js", "node ../../scripts/check.js"]) assert.equal(nombra(comando, "scripts/check.js"), true, comando);
  assert.equal(nombra("node tools/../check.js", "check.js"), true);
  assert.equal(nombra("node tools/../check.js", "tools/check.js"), true, "un nombre suelto cuenta en cualquier carpeta");
  assert.equal(nombra("node scripts/../src/check.js", "scripts/check.js"), false);
});

test("dos archivos con el mismo nombre no se confunden si el comando dice la carpeta", () => {
  const nombra = (comando: string, archivo: string): boolean => cambioLaVara([comando], arbol({ [archivo]: "1" }), arbol({ [archivo]: "2" }));
  for (const archivo of ["src/test.js", "test.js", "otros-scripts/test.js", "scripts/sub/test.js"]) assert.equal(nombra("node scripts/test.js", archivo), false, archivo);
  for (const [comando, archivo] of [["node scripts/test.js", "scripts/test.js"], ["node ./scripts/test.js", "scripts/test.js"], ["cd app && node scripts/test.js", "app/scripts/test.js"], ["node ../scripts/test", "scripts/test.js"],
    ["node C:\\repo\\scripts\\test.js", "scripts/test.js"], ["node $RAIZ/scripts/test.js", "app/scripts/test.js"], ["cd scripts && node test.js", "scripts/test.js"]] as const) assert.equal(nombra(comando, archivo), true, comando);
});

test("sigue los comandos entre comillas y los que corren varios scripts", () => {
  for (const comando of ['bash -c "npm test"', "npx concurrently npm:test npm:build", 'concurrently "npm run test" "npm run build"', "run-p test build", "npm-run-all --parallel t*", "npx --yes turbo run test", "pnpm run --if-present test", "yarn test --silent", "npm run --desconocida valor test", "NODE_ENV=x npm test", "cross-env A=1 npm test", "npm exec -- npm test"]) {
    assert.equal(nota(comando, test0("")), true, comando);
  }
  for (const comando of ["npm run check", "pnpm -r test", "yarn workspaces foreach run test", "yarn workspace app test", "pnpm --filter app test", "pnpm --filter ./packages/* test", "npm test -w packages", "cd $DIR && npm test", "nx run-many -t test"]) {
    assert.equal(nota(comando, test0("packages/app/")), true, comando);
  }
});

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
  assert.equal(f.ver(b).estado.tareas.get("app/uno-1")!.certificacion, "certificada");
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
