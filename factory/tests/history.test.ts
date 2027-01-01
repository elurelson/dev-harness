import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { test, type TestContext } from "node:test";
import * as f from "../factory.ts";
import type { Mandato } from "../mandate.ts";
import { cli, confirmar, contexto, DIRECTOR, git, mandato, proyecto, temporal, type TareaLab } from "./lab.ts";

const NOCHE_2 = new Date("2026-06-11T12:00:00-03:00");
const FIN_2 = "2026-06-11T18:00:00-03:00";
const ENCARGO = { delegacion: "d-1", proveedor: "codex", modelo: "astra", esfuerzo: "medium", rol: "revisión", encargo: "Revisar", proyecto: "app" };

function preparar(t: TestContext, tareas: TareaLab[]) {
  const base = temporal(t);
  const ruta = proyecto(base, "app", tareas);
  const abrir = (id: string, reloj: Date | undefined, cambios: Partial<Mandato>, nombre = "app") => {
    const c = contexto(join(base, "fabrica", id), "opus-1", reloj);
    f.abrir(c, JSON.stringify(mandato({ [nombre]: { ruta, rama: "trabajo" } }, { id, ...cambios })));
    f.iniciarSesion(c, DIRECTOR);
    return c;
  };
  return { ruta, abrir, uno: abrir("noche-1", undefined, {}), segunda: (nombre = "app") => abrir("noche-2", NOCHE_2, { fin: FIN_2 }, nombre) };
}
const lista = (c: f.Contexto) => f.candidatas(f.ver(c)).map((x) => [x.id, x.antecedente]);

test("la noche siguiente no repite lo terminado y sigue desde sus dependencias", async (t) => {
  const { ruta, uno, segunda } = preparar(t, [{ id: "uno-1", riesgo: "alto" }, { id: "dos-2", depende: ["uno-1"] }, { id: "tres-3" }]);
  f.empezar(uno, "app", "uno-1");
  const punta = confirmar(ruta, "bien");
  await f.cerrar(uno, "app", "uno-1");
  f.empezar(uno, "app", "tres-3");
  f.detener(uno, "tarea.pausada", "app", "tres-3", "faltó una decisión");
  // El proyecto puede llamarse distinto en otro mandato. Lo identifica su carpeta.
  const c = segunda("otro-nombre");
  assert.deepEqual(lista(c), [["dos-2", null], ["tres-3", "pausada en noche-1. faltó una decisión"]]);
  assert.throws(() => f.empezar(c, "otro-nombre", "uno-1"), /ya se completó en la ejecución noche-1/);
  assert.equal(f.empezar(c, "otro-nombre", "tres-3").datos["antecedente"], "pausada en noche-1. faltó una decisión");
  assert.deepEqual(f.revisionesHeredadas(f.ver(c)), [`otro-nombre/uno-1 · completada en noche-1, commit ${punta.slice(0, 7)}`]);
});

test("vuelve a ofrecer lo observado y lo que ya no está en la historia", async (t) => {
  const { ruta, uno, segunda } = preparar(t, [{ id: "uno-1" }, { id: "dos-2" }]);
  const inicial = git(ruta, "rev-parse", "HEAD");
  f.empezar(uno, "app", "uno-1");
  const primero = confirmar(ruta, "bien");
  await f.cerrar(uno, "app", "uno-1");
  f.delegar(uno, { ...ENCARGO, tarea: "uno-1" });
  f.revisarTarea(uno, "app", "uno-1", { delegacion: "d-1", resultado: "observada", hallazgos: "falta un caso", commit: primero });
  f.empezar(uno, "app", "dos-2");
  git(ruta, "commit", "-q", "--allow-empty", "-m", "otro");
  await f.cerrar(uno, "app", "dos-2");
  const c = segunda();
  assert.deepEqual(lista(c), [["uno-1", `observada en noche-1, commit ${primero.slice(0, 7)}`]]);
  git(ruta, "reset", "-q", "--hard", inicial);
  assert.deepEqual(lista(c).map(([id]) => id), ["uno-1", "dos-2"]);
});

test("tras fusionar, se puede revisar acá lo que otra ejecución cerró sin revisar", async (t) => {
  const { ruta, uno, segunda } = preparar(t, [{ id: "uno-1", riesgo: "alto" }]);
  const copia = join(ruta, "../copia");
  git(ruta, "worktree", "add", "-q", "-b", "rama-2", copia);
  f.empezar(uno, "app", "uno-1", copia);
  const ajeno = confirmar(copia, "bien");
  await f.cerrar(uno, "app", "uno-1");
  git(ruta, "commit", "-q", "--allow-empty", "-m", "avance");
  const c = segunda();
  f.empezar(c, "app", "uno-1");
  const propio = confirmar(ruta, "bien");
  await f.cerrar(c, "app", "uno-1");
  const dictar = (delegacion: string, commit: string) => {
    f.delegar(c, { ...ENCARGO, delegacion, tarea: "uno-1" });
    f.revisarTarea(c, "app", "uno-1", { delegacion, resultado: "aprobada", hallazgos: "sin bloqueos", commit });
  };
  const faltan = () => f.revisionesPendientes(f.ver(c)).map((r) => [r.ejecucion, r.commit, r.delegable]);
  dictar("d-1", propio);
  assert.deepEqual(faltan(), []);
  assert.throws(() => dictar("d-2", ajeno), /posterior a la base/, "antes de fusionar no es de esta rama");
  git(ruta, "merge", "-q", "--no-edit", "rama-2");
  assert.deepEqual(faltan(), [["noche-1", ajeno, true]]);
  dictar("d-3", ajeno);
  assert.deepEqual(faltan(), []);
});

test("no escribe donde otra ejecución vigente tiene una tarea en curso", (t) => {
  const { uno, abrir } = preparar(t, [{ id: "uno-1" }, { id: "dos-2" }]);
  f.empezar(uno, "app", "uno-1");
  const vecina = abrir("paralela", undefined, {});
  assert.throws(() => f.empezar(vecina, "app", "dos-2"), /ya tiene un escritor: uno-1, en la ejecución noche-1/);
  // Vencida la otra, la tarea abandonada se ofrece con su antecedente.
  const c = abrir("noche-2", NOCHE_2, { fin: FIN_2 });
  assert.deepEqual(lista(c)[0], ["uno-1", "en curso en noche-1"]);
  f.empezar(c, "app", "uno-1");
});

test("una ejecución alterada no sirve de antecedente y queda informada", async (t) => {
  const { ruta, uno, segunda } = preparar(t, [{ id: "uno-1" }]);
  f.empezar(uno, "app", "uno-1");
  confirmar(ruta, "bien");
  await f.cerrar(uno, "app", "uno-1");
  const archivo = join(uno.carpeta, "mandato.json");
  writeFileSync(archivo, readFileSync(archivo, "utf8").replace("Ensayar", "Otra cosa"));
  const c = segunda();
  assert.deepEqual(lista(c), [["uno-1", null]]);
  assert.match(f.ver(c).problemas[0]!.motivo, /no coincide con el sellado/);
  // Lo que esa ejecución había observado de otra sí sigue frenando: se prueba en «una observación no se borra».
  const salida = cli("siguiente", "--ejecucion", c.carpeta).stdout;
  assert.match(salida, /Ejecución vencida/);
  assert.match(salida, /PENDIENTE: app\/uno-1 /);
  assert.doesNotMatch(salida, /LISTA:/);
});

async function deuda(t: TestContext) {
  const lab = preparar(t, [{ id: "uno-1", riesgo: "alto" }, { id: "dos-2", riesgo: "bajo" }]);
  f.empezar(lab.uno, "app", "uno-1");
  const commit = confirmar(lab.ruta, "bien");
  await f.cerrar(lab.uno, "app", "uno-1");
  const registro = join(lab.uno.carpeta, "eventos", "opus-1.jsonl");
  const pendientes = (c: f.Contexto) => f.revisionesPendientes(f.ver(c)).map((r) => [r.tarea, r.ejecucion, r.commit, r.origen, r.observada, r.delegable]);
  const dictar = (c: f.Contexto, delegacion: string, resultado: string, cual = commit) => f.revisarTarea(c, "app", "uno-1", { delegacion, resultado, hallazgos: "nota", commit: cual });
  return { ...lab, commit, registro, pendientes, dictar };
}

test("una revisión heredada se resuelve en otra ejecución, sin otro commit ni tocar el registro anterior", async (t) => {
  const { ruta, uno, segunda, abrir, commit, registro, pendientes } = await deuda(t);
  const antes = readFileSync(registro, "utf8");
  const c = segunda("otro-nombre");
  assert.deepEqual(pendientes(c), [["uno-1", "noche-1", commit, "heredada", false, true]]);
  const encargo = { ...ENCARGO, proyecto: "otro-nombre", tarea: "uno-1" };
  for (const rol of ["implementación", "investigación", "prueba"]) assert.throws(() => f.delegar(c, { ...encargo, rol }), /no se empezó/);
  assert.throws(() => f.delegar(c, { ...encargo, esfuerzo: "high" }), /no autorizada/);
  assert.throws(() => f.delegar(c, { ...encargo, tarea: "dos-2" }), /no se empezó/);
  assert.equal(f.delegar(c, encargo).commit, commit);
  // El proyecto avanza mientras tanto: el dictamen sigue atado a lo que se encargó mirar.
  const posterior = confirmar(ruta, "bien\n");
  const firmar = (cual: string) => f.revisarTarea(c, "otro-nombre", "uno-1", { delegacion: "d-1", resultado: "aprobada", hallazgos: "sin bloqueos", commit: cual });
  assert.throws(() => firmar(posterior), /se encargó para el commit/);
  firmar(commit);
  assert.deepEqual(pendientes(c), []);
  assert.throws(() => f.delegar(c, { ...encargo, delegacion: "d-2" }), /ni tiene una revisión heredada/, "ya no hay deuda");
  assert.equal(f.ver(c).estado.tareas.size, 0, "revisar no es empezar");
  assert.equal(f.ver(uno).estado.tareas.get("app/uno-1")!.certificacion, "revisada");
  assert.equal(readFileSync(registro, "utf8"), antes);
  // Una tercera ejecución también lo ve, y deja de verlo si se da de baja a quien revisó.
  const tercera = abrir("noche-3", NOCHE_2, { fin: FIN_2 });
  assert.deepEqual(pendientes(tercera), []);
  f.terminarDelegacion(c, "d-1", "descartada", "miró otra cosa");
  assert.deepEqual(pendientes(tercera), [["uno-1", "noche-1", commit, "heredada", false, true]]);
  assert.deepEqual(f.ver(tercera).problemas, []);
});

test("reasignar la tarea en el backlog no autoriza revisar el cierre de otro objetivo", async (t) => {
  const { ruta, abrir } = await deuda(t);
  const c = abrir("otro-encargo", NOCHE_2, { fin: FIN_2, objetivos: [{ id: "distinto", titulo: "Otra entrega", proyecto: "app" }] });
  const archivo = join(ruta, "docs/backlog.json");
  writeFileSync(archivo, readFileSync(archivo, "utf8").replaceAll('"entregar"', '"distinto"'));
  git(ruta, "commit", "-qam", "Reorganizar tareas");
  assert.throws(() => f.delegar(c, { ...ENCARGO, tarea: "uno-1" }), /ni tiene una revisión heredada/);
  assert.equal(f.ver(c).estado.delegaciones.size, 0);
  assert.deepEqual(lista(c).map(([id]) => id), ["uno-1", "dos-2"]);
});

test("una revisión heredada respeta el mandato y su plazo", async (t) => {
  const { abrir, pendientes, commit } = await deuda(t);
  const otra = abrir("noche-2", NOCHE_2, { fin: FIN_2, objetivos: [{ id: "distinto", titulo: "Otro", proyecto: "app" }] });
  assert.deepEqual(pendientes(otra), [["uno-1", "noche-1", commit, "heredada", false, false]], "se ve, pero no está autorizada");
  assert.throws(() => f.delegar(otra, { ...ENCARGO, tarea: "uno-1" }), /no está en el mandato/);
  const tarde = abrir("noche-3", NOCHE_2, { fin: FIN_2 });
  assert.throws(() => f.delegar({ ...tarde, reloj: () => new Date("2026-06-11T17:45:00-03:00") }, { ...ENCARGO, tarea: "uno-1" }), /Margen de cierre/);
});

test("lo observado en una revisión heredada frena en todas y solo lo levanta quien observó u otro commit", async (t) => {
  const { segunda, abrir, dictar } = await deuda(t);
  const c = segunda(), tercera = abrir("noche-3", NOCHE_2, { fin: FIN_2 });
  for (const x of [c, tercera]) f.delegar(x, { ...ENCARGO, tarea: "uno-1" });
  dictar(c, "d-1", "observada");
  dictar(tercera, "d-1", "aprobada");
  assert.deepEqual(lista(tercera).map(([id]) => id), ["uno-1", "dos-2"], "la aprobación ajena no tapa la observación");
  assert.throws(() => f.delegar(tercera, { ...ENCARGO, delegacion: "d-2", tarea: "uno-1" }), /ni tiene una revisión heredada/);
  // Quien observó puede volver a mirar.
  f.delegar(c, { ...ENCARGO, delegacion: "d-2", tarea: "uno-1" });
  dictar(c, "d-2", "aprobada");
  assert.deepEqual(lista(tercera).map(([id]) => id), ["dos-2"]);
});

test("corregir lo observado en una revisión heredada lleva otro commit y otra revisión", async (t) => {
  const { ruta, segunda, commit, pendientes, dictar } = await deuda(t);
  const c = segunda();
  f.delegar(c, { ...ENCARGO, tarea: "uno-1" });
  dictar(c, "d-1", "observada");
  assert.deepEqual(pendientes(c), [["uno-1", "noche-1", commit, "heredada", true, false]]);
  f.empezar(c, "app", "uno-1");
  const corregido = confirmar(ruta, "bien\n");
  assert.equal((await f.cerrar(c, "app", "uno-1")).certificacion, "pendiente de revisión");
  assert.deepEqual(pendientes(c), [["uno-1", "noche-2", corregido, "propia", false, true]]);
  f.delegar(c, { ...ENCARGO, delegacion: "d-2", tarea: "uno-1" });
  dictar(c, "d-2", "aprobada", corregido);
  assert.deepEqual(pendientes(c), []);
});

test("sin evidencia o con el registro dañado no hay nada que revisar: se vuelve a hacer", async (t) => {
  const { uno, segunda, registro } = await deuda(t);
  const c = segunda(), sano = readFileSync(registro, "utf8");
  const rechaza = () => assert.throws(() => f.delegar(c, { ...ENCARGO, tarea: "uno-1" }), /ni tiene una revisión heredada/);
  writeFileSync(registro, sano.replace(/^.*sesion\.iniciada.*\n/m, ""));
  rechaza();
  writeFileSync(registro, sano);
  const salida = join(uno.carpeta, f.ver(uno).estado.tareas.get("app/uno-1")!.evidencia[0]!.salida), original = readFileSync(salida);
  writeFileSync(salida, "otra cosa");
  rechaza();
  writeFileSync(salida, original);
  f.delegar(c, { ...ENCARGO, tarea: "uno-1" });
});

test("una observación no se borra porque cambie el mandato de quien la hizo", async (t) => {
  const { uno, segunda, abrir, pendientes, dictar } = await deuda(t);
  const c = segunda();
  f.delegar(c, { ...ENCARGO, tarea: "uno-1" });
  dictar(c, "d-1", "observada");
  assert.equal(pendientes(uno)[0]![4], true);
  const tercera = abrir("noche-3", NOCHE_2, { fin: FIN_2 });
  assert.equal(pendientes(tercera)[0]![4], true);
  writeFileSync(join(c.carpeta, "mandato.json"), readFileSync(join(c.carpeta, "mandato.json"), "utf8") + " ");
  assert.equal(pendientes(tercera)[0]![4], true);
  assert.ok(lista(tercera).some(([id]) => id === "uno-1"));
  f.retomar(uno, "app", "uno-1", "corregir");
  assert.deepEqual(pendientes(uno), [], "ya se está corrigiendo");
});

test("una aprobación se retira con la ejecución cerrada aunque su encargo haya quedado abierto", async (t) => {
  const { uno, segunda, pendientes, dictar } = await deuda(t);
  f.delegar(uno, { ...ENCARGO, tarea: "uno-1" });
  dictar(uno, "d-1", "aprobada");
  f.cerrarEjecucion(uno, "fin");
  assert.throws(() => f.terminarDelegacion(uno, "d-1", "util", "tarde"), /cerrada/);
  f.terminarDelegacion(uno, "d-1", "descartada", "miró otra versión");
  assert.deepEqual(pendientes(segunda()).map((p) => p[5]), [true]);
});

test("una aprobación equivocada se retira aunque ya se haya cerrado todo, y otra ejecución puede volver a revisar", async (t) => {
  const { uno, segunda, commit, pendientes, dictar } = await deuda(t);
  f.delegar(uno, { ...ENCARGO, tarea: "uno-1" });
  dictar(uno, "d-1", "aprobada");
  f.terminarDelegacion(uno, "d-1", "util", "sin bloqueos");
  f.delegar(uno, { ...ENCARGO, delegacion: "d-2", rol: "investigación", tarea: "uno-1" });
  f.terminarDelegacion(uno, "d-2", "util", "leído");
  // Mientras la ejecución sigue abierta, retirar exige una sesión iniciada en ella.
  assert.throws(() => f.terminarDelegacion({ ...uno, sesion: "intruso" }, "d-1", "descartada", "porque sí"), /intruso no está iniciada/);
  f.terminarSesion(uno, "fin");
  f.cerrarEjecucion(uno, "fin");
  const c = segunda();
  assert.deepEqual(pendientes(c), []);
  for (const resultado of ["util", "parcial"]) assert.throws(() => f.terminarDelegacion(uno, "d-1", resultado, "otra vez"), /cerrada/);
  assert.throws(() => f.terminarDelegacion(uno, "d-2", "descartada", "no es una revisión"), /cerrada/);
  f.terminarDelegacion(uno, "d-1", "descartada", "miró otra versión");
  assert.throws(() => f.terminarDelegacion(uno, "d-1", "cancelada", "repetida"), /cerrada/);
  assert.equal(f.ver(uno).estado.tareas.get("app/uno-1")!.certificacion, "pendiente de revisión");
  assert.deepEqual(pendientes(c), [["uno-1", "noche-1", commit, "heredada", false, true]]);
  f.delegar(c, { ...ENCARGO, tarea: "uno-1" });
  dictar(c, "d-1", "aprobada");
  assert.deepEqual(pendientes(c), []);
});

test("siguiente distingue la revisión que esta ejecución no puede encargar", async (t) => {
  const { segunda, abrir } = await deuda(t);
  assert.doesNotMatch(cli("siguiente", "--ejecucion", segunda().carpeta).stdout, /no se puede delegar/);
  const ajena = abrir("otro-encargo", NOCHE_2, { fin: FIN_2, objetivos: [{ id: "distinto", titulo: "Otra entrega", proyecto: "app" }] });
  assert.match(cli("siguiente", "--ejecucion", ajena.carpeta).stdout, /SIN REVISAR: app\/uno-1 .*heredada · no se puede delegar en esta ejecución/);
});
