/** Hallazgos de la sexta revisión independiente, cada uno con su secuencia. */
import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { test, type TestContext } from "node:test";
import { cambioLaVara } from "../backlog.ts";
import * as f from "../factory.ts";
import type { Arbol } from "../git.ts";
import { confirmar, contexto, DIRECTOR, escribirBacklog, mandato, MEDIODIA, proyecto, temporal, type TareaLab } from "./lab.ts";

const arbol = (archivos: Record<string, string>): Arbol => ({ huellas: new Map(Object.entries(archivos)), leer: (a) => archivos[a]! });
const pkg = (scripts: object, name?: string): string => JSON.stringify({ name, scripts });
/** Si anular el script «test» de ese paquete se nota con ese comando. */
const nota = (comando: string, cual: string, raiz: object = {}): boolean => {
  const antes: Record<string, string> = {
    "package.json": pkg({ test: "node a.mjs", ...raiz }), "pkg/package.json": pkg({ test: "node b.mjs" }),
    "packages/app/package.json": pkg({ test: "node c.mjs" }, "@casa/principal"), "packages/otro/package.json": pkg({ test: "node d.mjs" }),
  };
  const p = JSON.parse(antes[cual]!) as { name?: string; scripts: object };
  return cambioLaVara([comando], arbol(antes), arbol({ ...antes, [cual]: pkg({ ...p.scripts, test: "node -e 0" }, p.name) }));
};

test("un comando que corre en todos los paquetes alcanza a los que no nombra", () => {
  for (const comando of ["npm test --workspaces", "npm test -ws", "npm --ws test", "pnpm -r test", "pnpm --recursive run test", "yarn workspaces run test", "npx lerna run test", "turbo run test", "npm test -w packages", "npm test --workspace=./packages/app", "npm test -w @casa/principal"]) {
    assert.equal(nota(comando, "packages/app/package.json"), true, comando);
  }
  assert.equal(nota("npm run todo", "packages/app/package.json", { todo: "npm test --workspaces" }), true, "desde otro script");
  assert.equal(nota("npm test -w packages/app", "packages/otro/package.json"), false, "elige uno solo");
  assert.equal(nota("npm test", "packages/app/package.json"), false);
});

test("un script del paquete principal que no se usa se puede cambiar", () => {
  for (const comando of ["npm --prefix pkg test", "npm test --prefix=pkg", "npm -C ./pkg test", "cd pkg && npm test", "cd packages && npm --prefix app test", "npm test --workspaces", "yarn --cwd pkg test", "node --test test/ok.test.js", "vitest run test", "tsc -p test"]) {
    assert.equal(nota(comando, "package.json"), false, comando);
  }
  assert.equal(nota("npm run otro", "package.json", { otro: "npm --prefix pkg test" }), false, "desde otro script");
});

test("ante una forma que no reconoce, el paquete principal cuenta", () => {
  for (const comando of ["npm test", "npm.cmd test", "node --run test", "npm --prefix pkg test && npm test", "(cd pkg && npm test) && npm test", "cd pkg && npm --prefix .. test", "npm test -- --prefix pkg", "npm --prefix falta test", "cd falta && npm test",
    "npm test --workspaces --include-workspace-root", "yarn --prefix pkg test", "npm --prefix pkg --prefix . test", "cd pkg || npm test", "npm --prefix $DIR test", "bash -c 'npm test'"]) {
    assert.equal(nota(comando, "package.json"), true, comando);
  }
  assert.equal(nota("cd pkg && npm run sube", "package.json"), false);
});

const ENCARGO = { delegacion: "d-1", proveedor: "codex", modelo: "astra", esfuerzo: "medium", rol: "revisión", encargo: "Mirar", proyecto: "app", tarea: "uno-1" };
const TAREAS: TareaLab[] = [{ id: "uno-1" }, { id: "dos-2" }, { id: "tres-3", depende: ["uno-1"] }];
const despues = (c: f.Contexto, minutos: number): f.Contexto => ({ ...c, reloj: () => new Date(MEDIODIA.getTime() + minutos * 60_000) });
function dos(t: TestContext) {
  const base = temporal(t);
  const ruta = proyecto(base, "app", TAREAS);
  const abrir = (id: string, minutos: number) => {
    const c = despues(contexto(join(base, "fabrica", id)), minutos);
    f.abrir(c, JSON.stringify(mandato({ app: { ruta, rama: "trabajo" } }, { id })));
    f.iniciarSesion(c, DIRECTOR);
    return c;
  };
  const a = abrir("aa", 0), b = abrir("bb", 10);
  f.empezar(a, "app", "uno-1");
  return { ruta, a, b };
}
const nombres = (c: f.Contexto): string[] => f.candidatas(f.ver(c)).map((x) => x.id);
const observar = (c: f.Contexto, commit: string, delegacion = "d-1") => {
  f.delegar(c, { ...ENCARGO, delegacion });
  f.revisarTarea(c, "app", "uno-1", { delegacion, resultado: "observada", hallazgos: "falta un caso", commit });
};
const cerrarUno = async (c: f.Contexto, ruta: string, texto: string): Promise<string> => { confirmar(ruta, texto); return (await f.cerrar(c, "app", "uno-1")).evento.commit!; };

test("una observación corregida en otra ejecución deja de trabar a la primera", async (t) => {
  const { ruta, a, b } = dos(t);
  observar(a, await cerrarUno(a, ruta, "bien"));
  assert.throws(() => f.empezar(a, "app", "tres-3"), /depende de uno-1/);
  f.empezar(b, "app", "uno-1");
  const corregido = await cerrarUno(b, ruta, "bien\n");
  assert.ok(nombres(a).includes("tres-3"));
  assert.throws(() => f.retomar(a, "app", "uno-1", "corregir"), /ya se completó en la ejecución bb/);
  // Si la corrección también se observa, vuelve a trabar en las dos.
  observar(b, corregido);
  assert.ok(!nombres(a).includes("tres-3"));
  f.retomar(a, "app", "uno-1", "corregir");
});

test("una observación posterior al cierre ajeno no se da por corregida", async (t) => {
  const { ruta, a, b } = dos(t);
  const primero = await cerrarUno(a, ruta, "bien");
  observar(a, primero);
  f.empezar(b, "app", "uno-1");
  const segundo = await cerrarUno(b, ruta, "bien\n");
  observar(despues(a, 20), segundo, "d-2");
  assert.ok(!nombres(a).includes("tres-3"));
});

test("un dictamen sin su encargo daña la historia y una observación sigue frenando", async (t) => {
  const { ruta, a, b } = dos(t);
  observar(a, await cerrarUno(a, ruta, "bien"));
  const archivo = join(a.carpeta, "eventos", "opus-1.jsonl");
  writeFileSync(archivo, readFileSync(archivo, "utf8").replace('"delegacion":"d-1"', '"delegacion":"x-1"'));
  for (const c of [a, b]) {
    assert.ok(f.ver(c).problemas.some((p) => /sin una delegación de revisión/.test(p.motivo)));
    assert.ok(!nombres(c).includes("tres-3"));
    assert.throws(() => f.empezar(c, "app", "tres-3"), /depende de uno-1/);
  }
});

test("un registro anterior a anotar los verificadores no cubre un verificador nuevo", async (t) => {
  const { ruta, a, b } = dos(t);
  await cerrarUno(a, ruta, "bien");
  const archivo = join(a.carpeta, "eventos", "opus-1.jsonl");
  writeFileSync(archivo, readFileSync(archivo, "utf8").replaceAll(',"verificar":[]', ""));
  assert.equal(f.ver(a).estado.tareas.get("app/uno-1")!.verificar, null);
  assert.deepEqual(nombres(b), ["dos-2", "tres-3"], "sin verificadores propios sigue valiendo");
  escribirBacklog(ruta, [{ id: "uno-1", verificar: ["node falta.mjs"] }, ...TAREAS.slice(1)]);
  confirmar(ruta, "bien");
  assert.deepEqual(nombres(b), ["uno-1", "dos-2"]);
  assert.throws(() => f.empezar(b, "app", "tres-3"), /depende de uno-1/);
});
