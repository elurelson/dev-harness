/** Hallazgos de la quinta revisión independiente, cada uno con su secuencia. */
import assert from "node:assert/strict";
import { readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { test, type TestContext } from "node:test";
import { cambioLaVara } from "../backlog.ts";
import * as f from "../factory.ts";
import type { Arbol } from "../git.ts";
import { analizarMandato } from "../mandate.ts";
import { confirmar, contexto, DIRECTOR, escribirBacklog, git, mandato, proyecto, temporal, type TareaLab } from "./lab.ts";

const arbol = (archivos: Record<string, string>): Arbol => ({ huellas: new Map(Object.entries(archivos)), leer: (a) => archivos[a]! });
const cambia = (comando: string, antes: Record<string, string>, cambios: Record<string, string>): boolean => cambioLaVara([comando], arbol(antes), arbol({ ...antes, ...cambios }));
const pkg = (scripts: object): string => JSON.stringify({ scripts });

test("reconoce las abreviaturas de npm que corren las pruebas", () => {
  const antes = { "package.json": pkg({ test: "node check.js" }), "check.js": "1" };
  for (const comando of ["npm t", "npm tst", "npm --silent t", "npm it", "npm cit", "npm install-test"]) {
    assert.equal(cambia(comando, antes, { "check.js": "0" }), true, comando);
    assert.equal(cambia(comando, antes, { "package.json": pkg({ test: "node -e 0" }) }), true, comando);
  }
  assert.equal(cambia("node t", antes, { "check.js": "0" }), false);
});

test("nota un archivo nuevo que toma el lugar del verificador", () => {
  assert.equal(cambia("node check", { "check.js": "1" }, { check: "0" }), true);
  assert.equal(cambia("cd pkg && node check", { "pkg/check.js": "1" }, { "pkg/check": "0" }), true);
  assert.equal(cambia("node check", { "check/index.js": "1" }, { "check.js": "0" }), true);
  assert.equal(cambia("node check.js", { "check.js": "1" }, { check: "0" }), false, "con extensión no hay reemplazo");
  assert.equal(cambia("node check", { "check.js": "1" }, { "src/check": "0" }), false, "otra carpeta");
});

test("un script con dos puntos no se confunde con el que lleva su primera parte", () => {
  const caso = (comando: string, cual: string): boolean => {
    const scripts = { "test:unit": "node ok.js", test: "node otro.js", "test:e2e": "node e.js" };
    return cambia(comando, { "package.json": pkg(scripts) }, { "package.json": pkg({ ...scripts, [cual]: "nada" }) });
  };
  assert.equal(caso("npm run test:unit", "test"), false);
  assert.equal(caso("npm run test:unit", "test:unit"), true);
  assert.equal(caso("concurrently npm:test", "test"), true);
  assert.equal(caso("npm-run-all test:*", "test:e2e"), true);
});

const ENCARGO = { delegacion: "d-1", proveedor: "codex", modelo: "astra", esfuerzo: "medium", encargo: "Hacer", proyecto: "app", tarea: "uno-1" };
function dos(t: TestContext, tareas: TareaLab[] = [{ id: "uno-1" }, { id: "dos-2" }, { id: "tres-3", depende: ["uno-1"] }]) {
  const base = temporal(t);
  const ruta = proyecto(base, "app", tareas);
  const abrir = (id: string) => {
    const c = contexto(join(base, "fabrica", id));
    f.abrir(c, JSON.stringify(mandato({ app: { ruta, rama: "trabajo" } }, { id })));
    f.iniciarSesion(c, DIRECTOR);
    return c;
  };
  const a = abrir("aa"), b = abrir("bb");
  f.empezar(a, "app", "uno-1");
  return { base, ruta, a, b };
}
const nombres = (c: f.Contexto): string[] => f.candidatas(f.ver(c)).map((x) => x.id);
const observar = (c: f.Contexto, commit: string) => {
  f.delegar(c, { ...ENCARGO, rol: "revisión" });
  f.revisarTarea(c, "app", "uno-1", { delegacion: "d-1", resultado: "observada", hallazgos: "falta un caso", commit });
};

test("quien implementa por delegación en otra ejecución también es un escritor", (t) => {
  const { a, b } = dos(t);
  f.delegar(a, { ...ENCARGO, rol: "implementación" });
  f.detener(a, "tarea.pausada", "app", "uno-1", "espera");
  assert.throws(() => f.empezar(b, "app", "dos-2"), /ya tiene un escritor: la delegación d-1, en la ejecución aa/);
  f.terminarDelegacion(a, "d-1", "util", "listo");
  f.empezar(b, "app", "dos-2");
});

test("no se retoma lo que otra ejecución ya terminó", async (t) => {
  const { ruta, a, b } = dos(t);
  f.detener(a, "tarea.pausada", "app", "uno-1", "espera");
  f.empezar(b, "app", "uno-1");
  confirmar(ruta, "bien");
  await f.cerrar(b, "app", "uno-1");
  assert.throws(() => f.retomar(a, "app", "uno-1", "sigo"), /ya se completó en la ejecución bb/);
  f.empezar(a, "app", "tres-3");
});

test("una dependencia propia cuenta solo sin observación y con su commit en esta copia", async (t) => {
  const { base, ruta, a } = dos(t);
  const otra = join(base, "otra");
  git(ruta, "worktree", "add", "-q", "-b", "aislada", otra);
  const sha = confirmar(ruta, "bien");
  await f.cerrar(a, "app", "uno-1");
  assert.throws(() => f.empezar(a, "app", "tres-3", otra), /depende de uno-1/);
  assert.ok(nombres(a).includes("tres-3"));
  observar(a, sha);
  assert.ok(!nombres(a).includes("tres-3"));
  assert.throws(() => f.empezar(a, "app", "tres-3"), /depende de uno-1/);
});

test("una historia dañada no da nada por hecho", async (t) => {
  const { ruta, a, b } = dos(t);
  observar(a, (await (confirmar(ruta, "bien"), f.cerrar(a, "app", "uno-1"))).evento.commit!);
  const archivo = join(a.carpeta, "eventos", "opus-1.jsonl");
  writeFileSync(archivo, readFileSync(archivo, "utf8").split("\n").map((l) => (l.includes("tarea.revisada") ? "{" : l)).join("\n"));
  const v = f.ver(b);
  assert.ok(v.problemas.some((p) => p.archivo.startsWith("aa/")), "el daño se informa");
  assert.deepEqual(f.candidatas(v).map((x) => [x.id, x.antecedente?.includes("registro dañado") ?? false]), [["uno-1", true], ["dos-2", false]]);
  assert.throws(() => f.empezar(b, "app", "tres-3"), /depende de uno-1/);
});

test("si cambió lo que se pide, lo terminado antes no alcanza", async (t) => {
  const { ruta, a, b } = dos(t);
  confirmar(ruta, "bien");
  await f.cerrar(a, "app", "uno-1");
  assert.deepEqual(nombres(b), ["dos-2", "tres-3"]);
  for (const cambio of [{ aceptacion: "Otro resultado" }, { verificar: ["node otro.mjs"] }]) {
    escribirBacklog(ruta, [{ id: "uno-1", ...cambio } as TareaLab, { id: "dos-2" }, { id: "tres-3", depende: ["uno-1"] }]);
    confirmar(ruta, "bien");
    assert.deepEqual(nombres(b), ["uno-1", "dos-2"], JSON.stringify(cambio));
    assert.throws(() => f.empezar(b, "app", "tres-3"), /depende de uno-1/);
    assert.ok(!nombres(a).includes("tres-3"), "tampoco en la propia");
  }
});

test("una ruta relativa no entra en el mandato, porque depende de dónde se corra", () => {
  for (const ruta of ["./app", "app", "../app"]) assert.throws(() => analizarMandato(JSON.stringify(mandato({ app: { ruta, rama: "trabajo" } }))), /ruta completa/);
});

test("alterar o borrar una salida guardada retira la certificación", async (t) => {
  const { ruta, a, b } = dos(t);
  confirmar(ruta, "bien");
  const { verificaciones } = await f.cerrar(a, "app", "uno-1");
  const cert = () => f.ver(a).estado.tareas.get("app/uno-1")!.certificacion;
  assert.equal(cert(), "certificada");
  const salida = join(a.carpeta, verificaciones[0]!.salida), original = readFileSync(salida);
  writeFileSync(salida, "alterada");
  assert.equal(cert(), "sin evidencia");
  assert.ok(nombres(b).includes("uno-1"), "otra ejecución no la da por hecha");
  writeFileSync(salida, original);
  assert.equal(cert(), "certificada");
  rmSync(salida);
  assert.equal(cert(), "sin evidencia");
});
