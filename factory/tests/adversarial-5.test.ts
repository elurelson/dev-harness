/** Hallazgos de la quinta revisión independiente, cada uno con su secuencia. */
import assert from "node:assert/strict";
import { readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { test, type TestContext } from "node:test";
import * as f from "../factory.ts";
import { analizarMandato } from "../mandate.ts";
import { seccion } from "../report.ts";
import { cli, confirmar, contexto, DIRECTOR, escribirBacklog, git, mandato, proyecto, temporal, type TareaLab } from "./lab.ts";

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
    assert.match(f.sinVigencia(f.ver(a))[0]!.motivo, /cambió su aceptación o sus verificadores. Usá tomar/);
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
  assert.equal(cert(), "controles en verde");
  const salida = join(a.carpeta, verificaciones[0]!.salida), original = readFileSync(salida);
  writeFileSync(salida, "alterada");
  assert.equal(cert(), "sin evidencia");
  assert.ok(nombres(b).includes("uno-1"), "otra ejecución no la da por hecha");
  writeFileSync(salida, original);
  assert.equal(cert(), "controles en verde");
  rmSync(salida);
  assert.equal(cert(), "sin evidencia");
});

test("un verificador común nuevo pide volver a comprobar, salvo que ya haya pasado sobre ese trabajo", async (t) => {
  const { ruta, a, b } = dos(t);
  const tareas: TareaLab[] = [{ id: "uno-1" }, { id: "dos-2" }, { id: "tres-3", depende: ["uno-1"] }];
  confirmar(ruta, "bien");
  await f.cerrar(a, "app", "uno-1");
  const comunes = (...verificar: string[]) => { escribirBacklog(ruta, tareas, verificar); git(ruta, "add", "-A"); git(ruta, "commit", "-qm", "verificadores"); };
  comunes("node verificar.mjs", "node --version");
  assert.deepEqual([nombres(a), nombres(b)], [["dos-2"], ["uno-1", "dos-2"]]);
  assert.throws(() => f.empezar(b, "app", "tres-3"), /depende de uno-1/);
  // La que la cerró no la puede empezar de nuevo: tiene que decir qué traba a tres-3 y cómo destrabarlo.
  const aviso = /^no pasó «node --version», .*Usá tomar/;
  const perdidas = (c: f.Contexto) => f.sinVigencia(f.ver(c));
  assert.deepEqual(perdidas(a).map((x) => [x.proyecto, x.tareas]), [["app", ["uno-1"]]]);
  assert.match(perdidas(a)[0]!.motivo, aviso);
  assert.throws(() => f.empezar(a, "app", "tres-3"), /tres-3 depende de uno-1: no pasó «node --version»/);
  assert.match(cli("siguiente", "--ejecucion", a.carpeta).stdout, /YA NO CUENTA: app\/uno-1 · no pasó «node --version»/);
  // Otra tarea que incluye ese trabajo cierra con los dos: uno-1 no hace falta repetirla.
  f.empezar(b, "app", "dos-2");
  confirmar(ruta, "bien\n");
  await f.cerrar(b, "app", "dos-2");
  assert.deepEqual([nombres(a), nombres(b)], [["tres-3"], ["tres-3"]]);
  assert.deepEqual([perdidas(a), perdidas(b)], [[], []]);
  // Pedir menos o en otro orden no invalida lo que ya se comprobó.
  comunes("node --version", "node verificar.mjs");
  assert.deepEqual(nombres(b), ["tres-3"]);
  comunes("node verificar.mjs");
  assert.deepEqual(nombres(b), ["tres-3"]);
  comunes("node otro.mjs");
  assert.deepEqual(nombres(b), ["uno-1"]);
});

test("si hoy el riesgo es mayor, lo terminado vale pero queda pendiente de revisión", async (t) => {
  const { ruta, a, b } = dos(t);
  const commit = confirmar(ruta, "bien");
  await f.cerrar(a, "app", "uno-1");
  const pendientes = () => [a, b].map((c) => f.revisionesPendientes(f.ver(c)).map((r) => [r.tarea, r.origen, r.commit]));
  const conRiesgo = (riesgo: string) => { escribirBacklog(ruta, [{ id: "uno-1", riesgo }, { id: "dos-2" }, { id: "tres-3", depende: ["uno-1"] }]); git(ruta, "add", "-A"); git(ruta, "commit", "-qm", riesgo); };
  conRiesgo("bajo");
  assert.deepEqual(pendientes(), [[], []]);
  conRiesgo("alto");
  assert.deepEqual(pendientes(), [[["uno-1", "propia", commit]], [["uno-1", "heredada", commit]]]);
  assert.equal(f.ver(a).estado.tareas.get("app/uno-1")!.certificacion, "pendiente de revisión");
  assert.match(seccion(f.ver(a)), /Título de uno-1 .*pendiente de revisión/);
  assert.match(seccion(f.ver(a)), /\| app \| 0 \| 0 \| 1 \| 0 \|/);
  assert.deepEqual(nombres(b), ["dos-2", "tres-3"], "no se vuelve a implementar");
  f.delegar(a, { ...ENCARGO, rol: "revisión" });
  f.revisarTarea(a, "app", "uno-1", { delegacion: "d-1", resultado: "aprobada", hallazgos: "sin bloqueos", commit });
  assert.deepEqual(pendientes(), [[], []]);
});

test("lo que deja de contar dice por qué, y seguir el consejo lo resuelve", async (t) => {
  const { ruta, a } = dos(t);
  confirmar(ruta, "bien");
  const { verificaciones } = await f.cerrar(a, "app", "uno-1");
  const motivo = () => f.sinVigencia(f.ver(a)).map((x) => x.motivo).join();
  const poner = (cambio: Partial<TareaLab>, verificar?: string[]) => { escribirBacklog(ruta, [{ id: "uno-1", ...cambio }, { id: "dos-2" }, { id: "tres-3", depende: ["uno-1"] }], verificar); git(ruta, "add", "-A"); git(ruta, "commit", "-q", "--allow-empty", "-m", "backlog"); };
  assert.equal(motivo(), "");
  poner({ objetivo: "ajeno" });
  assert.match(motivo(), /pasó al objetivo «ajeno»/);
  poner({});
  const salida = join(a.carpeta, verificaciones[0]!.salida), original = readFileSync(salida);
  writeFileSync(salida, "alterada");
  assert.match(motivo(), /falta la salida/);
  writeFileSync(salida, original);
  git(ruta, "checkout", "-q", "-b", "otra", "HEAD~3");
  assert.match(motivo(), /su commit no está en esta rama/);
  git(ruta, "checkout", "-q", "trabajo");
  poner({}, ["node verificar.mjs", "node --version"]);
  assert.match(motivo(), /no pasó «node --version»/);
  f.retomar(a, "app", "uno-1", "control nuevo");
  await f.cerrar(a, "app", "uno-1", "se sumó un control");
  assert.equal(motivo(), "");
});
