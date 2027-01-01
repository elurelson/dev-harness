import assert from "node:assert/strict";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { test, type TestContext } from "node:test";
import * as f from "../factory.ts";
import type { Mandato } from "../mandate.ts";
import { confirmar, contexto, DIRECTOR, escribirBacklog, git, mandato, MEDIODIA, proyecto, SHA, temporal, type TareaLab } from "./lab.ts";

function preparar(t: TestContext, tareas: TareaLab[] = [{ id: "uno-1" }], cambios: Partial<Mandato> = {}) {
  const base = temporal(t);
  const ruta = proyecto(base, "app", tareas);
  const c = contexto(join(base, "registro"));
  f.abrir(c, JSON.stringify(mandato({ app: { ruta, rama: "trabajo" } }, cambios)));
  f.iniciarSesion(c, DIRECTOR);
  return { base, ruta, c };
}
const tarea = (c: f.Contexto, id = "uno-1") => f.ver(c).estado.tareas.get(`app/${id}`)!;

test("un verificador que ensucia el árbol no certifica", async (t) => {
  const { ruta, c } = preparar(t, [{ id: "uno-1", verificar: ["node -e \"require('fs').writeFileSync('basura.txt','x')\""] }]);
  f.empezar(c, "app", "uno-1");
  confirmar(ruta, "bien");
  await assert.rejects(f.cerrar(c, "app", "uno-1"), /modificó el proyecto/);
  assert.equal(tarea(c).estado, "en curso");
});

test("tras un corte, el contraste con Git muestra lo que el registro no sabe", (t) => {
  const { ruta, c } = preparar(t);
  f.empezar(c, "app", "uno-1");
  confirmar(ruta, "bien");
  writeFileSync(join(ruta, "a-medias.txt"), "x");
  const nueva = { ...contexto(c.carpeta, "opus-2", new Date(MEDIODIA.getTime() + 45 * 60_000)) };
  const [s] = f.reconciliar(nueva, f.ver(nueva));
  assert.equal(s!.minutosSinRegistro, 45);
  assert.equal(s!.commits.length, 1);
  assert.deepEqual(s!.sinCommit, ["?? a-medias.txt"]);
  assert.match(s!.aviso!, /sin verificar/);
  f.iniciarSesion(nueva, DIRECTOR);
  f.retomar(nueva, "app", "uno-1", "la sesión anterior se cortó");
  assert.equal(tarea(c).sesion, "opus-2");
  assert.throws(() => f.detener(c, "tarea.pausada", "app", "uno-1", "x"), /pertenece a la sesión opus-2/);
});

test("si la base desapareció de la historia, no deja retomar a ciegas", (t) => {
  const { ruta, c } = preparar(t);
  confirmar(ruta, "avance");
  f.empezar(c, "app", "uno-1");
  git(ruta, "checkout", "-q", "--orphan", "vacia");
  git(ruta, "commit", "-qm", "otra historia");
  git(ruta, "branch", "-M", "trabajo");
  assert.throws(() => f.retomar(c, "app", "uno-1", "seguir"), /ya no está en la historia/);
});

test("las dependencias y el orden del mandato definen qué sigue", async (t) => {
  const { ruta, c } = preparar(t, [{ id: "uno-1" }, { id: "dos-2", depende: ["uno-1"] }, { id: "tres-3" }]);
  assert.deepEqual(f.candidatas(f.ver(c)).map((x) => x.id), ["uno-1", "tres-3"]);
  assert.throws(() => f.empezar(c, "app", "dos-2"), /depende de uno-1/);
  f.empezar(c, "app", "uno-1");
  confirmar(ruta, "bien");
  await f.cerrar(c, "app", "uno-1");
  assert.deepEqual(f.candidatas(f.ver(c)).map((x) => x.id), ["dos-2", "tres-3"]);
});

test("solo delega en lo autorizado y la reserva exige motivo", (t) => {
  const { c } = preparar(t);
  f.empezar(c, "app", "uno-1");
  const d = { delegacion: "d-1", proveedor: "codex", modelo: "astra", esfuerzo: "medium", rol: "revisión", encargo: "Revisar", proyecto: "app", tarea: "uno-1" };
  assert.throws(() => f.delegar(c, { ...d, esfuerzo: "high" }), /no autorizada/);
  assert.throws(() => f.delegar(c, { ...d, proveedor: "local", modelo: "qwen" }), /no autorizada/);
  const neon = { ...d, proveedor: "antigravity", modelo: "neon", esfuerzo: "high" };
  assert.throws(() => f.delegar(c, neon), /exige un motivo/);
  f.delegar(c, d);
  assert.throws(() => f.delegar(c, d), /ya existe/);
  f.delegar(c, { ...neon, delegacion: "d-2", motivo: "Astra sin cuota" });
  f.terminarDelegacion(c, "d-1", "util", "Dos defectos reales");
  assert.throws(() => f.terminarDelegacion(c, "d-1", "util", "otra vez"), /ya terminó/);
});

test("no abre si la rama no es la autorizada, ni con el registro versionado dentro del proyecto", (t) => {
  const base = temporal(t);
  const ruta = proyecto(base, "app", [{ id: "uno-1" }]);
  const abrir = (carpeta: string, rama = "trabajo") => f.abrir({ carpeta, sesion: "s-1", arnes: SHA, reloj: () => MEDIODIA }, JSON.stringify(mandato({ app: { ruta, rama } })));
  assert.throws(() => abrir(join(base, "r"), "develop"), /está en «trabajo»/);
  assert.throws(() => abrir(join(ruta, "registro")), /versionado/);
  abrir(join(ruta, ".devharness", "fabrica"));
});

test("la aceptación humana exige una cita y una tarea completada", async (t) => {
  const { ruta, c } = preparar(t);
  f.empezar(c, "app", "uno-1");
  assert.throws(() => f.aceptar(c, "app", "uno-1", "ok", SHA), /no está completada/);
  const commit = confirmar(ruta, "bien");
  await f.cerrar(c, "app", "uno-1");
  assert.equal(tarea(c).aceptada, false);
  assert.throws(() => f.aceptar(c, "app", "uno-1", " ", commit), /cita/);
  f.aceptar(c, "app", "uno-1", "«Quedó bien»", commit);
  assert.equal(tarea(c).aceptada, true);
});

test("la cuota vieja o ausente es desconocida, no cero", (t) => {
  const { base, c } = preparar(t, undefined, { cuotas: { codex: { primary: 90 }, claude: { five_hour: 90 } } });
  const cache = join(base, "cache");
  mkdirSync(cache);
  const poner = (checkedAt: string, usedPercent: number, resetsAt: string) => writeFileSync(join(cache, "codex.json"), JSON.stringify({ secreto: "no leer", usageLimits: { checkedAt, windows: [{ id: "primary", label: "Session", usedPercent, resetsAt }] } }));
  const leida = () => f.medir(c, cache).map((q) => q.ventanas[0]!).map((v) => [v.usado, v.estado]);
  poner("2026-06-10T11:50:00-03:00", 92, "2026-06-10T14:00:00-03:00");
  assert.deepEqual(leida(), [[92, "agotada"], [null, "desconocida"]]);
  poner("2026-06-10T11:50:00-03:00", 92, "2026-06-10T11:55:00-03:00");
  assert.equal(leida()[0]![1], "renovada");
  poner("2026-06-10T09:00:00-03:00", 10, "2026-06-10T14:00:00-03:00");
  assert.equal(leida()[0]![1], "desconocida");
  // Un tope alcanzado no se destraba solo porque la lectura envejeció: falta que renueve.
  poner("2026-06-10T09:00:00-03:00", 100, "2026-06-12T14:00:00-03:00");
  assert.deepEqual(leida()[0], [100, "agotada"]);
  poner("2026-06-10T09:00:00-03:00", 100, "2026-06-10T11:00:00-03:00");
  assert.equal(leida()[0]![1], "desconocida");
  poner("2026-06-10T13:00:00-03:00", 100, "2026-06-12T14:00:00-03:00");
  assert.equal(leida()[0]![1], "desconocida", "una lectura con fecha futura no dice nada");
  assert.doesNotMatch(JSON.stringify(f.ver(c).eventos), /no leer/);
});

test("un tope alcanzado sigue frenando aunque la caché desaparezca, hasta que renueve o una medida posterior lo desmienta", (t) => {
  const { base, c } = preparar(t, undefined, { cuotas: { codex: { primary: 80 } } });
  let minutos = 0;
  const avanzar = (n: number) => { minutos += n; };
  c.reloj = () => new Date(Date.parse("2026-06-10T12:00:00-03:00") + minutos * 60_000);
  const poner = (usageLimits?: object) => writeFileSync(join(base, "codex.json"), JSON.stringify({ usageLimits }));
  const medida = (hora: string, usedPercent: number) => ({ checkedAt: `2026-06-10T${hora}:00-03:00`, windows: [{ id: "primary", usedPercent, resetsAt: "2026-06-10T12:40:00-03:00" }] });
  const encargar = (delegacion: string) => f.delegar(c, { delegacion, proveedor: "codex", modelo: "astra", esfuerzo: "medium", rol: "revisión", encargo: "Revisar", proyecto: "app", tarea: "uno-1" }, base);
  f.empezar(c, "app", "uno-1");
  poner(medida("12:00", 90));
  assert.throws(() => encargar("d-1"), /agotada \(90 %\)/);
  // Sin caché, sin esa ventana o con una medida anterior se sigue sabiendo lo mismo.
  for (const peor of [undefined, { checkedAt: "2026-06-10T12:00:00-03:00", windows: [] }, medida("11:50", 10)]) {
    poner(peor);
    for (const vez of [1, 2]) assert.throws(() => encargar("d-1"), /agotada \(90 %\)/, String(vez));
  }
  // Una fecha futura no desmiente el tope ni tapa después las medidas buenas.
  poner(medida("13:50", 10));
  assert.throws(() => encargar("d-1"), /agotada \(90 %\)/);
  poner(medida("13:50", 95));
  assert.throws(() => encargar("d-1"), /agotada \(90 %\)/);
  avanzar(10);
  poner(medida("12:10", 20));
  encargar("d-1");
  poner();
  encargar("d-2");
  poner(medida("12:10", 95));
  assert.throws(() => encargar("d-3"), /agotada/);
  poner();
  avanzar(29);
  assert.throws(() => encargar("d-3"), /agotada/);
  avanzar(2);
  encargar("d-3");
});

test("la aceptación vale para un cierre: al retomar queda pendiente y lo anterior se conserva", async (t) => {
  const { ruta, c } = preparar(t);
  f.empezar(c, "app", "uno-1");
  const primero = confirmar(ruta, "bien");
  await f.cerrar(c, "app", "uno-1");
  assert.throws(() => f.aceptar(c, "app", "uno-1", "«Quedó bien»", SHA), /El cierre vigente de uno-1 es/);
  assert.throws(() => f.aceptar(c, "app", "uno-1", "«Quedó bien»", primero.slice(0, 6)), /cierre vigente/);
  for (const falta of ["", undefined]) assert.throws(() => f.aceptar(c, "app", "uno-1", "«Quedó bien»", falta), /Falta --commit/);
  assert.equal(f.aceptar(c, "app", "uno-1", "«Quedó bien»", primero.slice(0, 7)).commit, primero);
  f.delegar(c, { delegacion: "d-1", proveedor: "codex", modelo: "astra", esfuerzo: "medium", rol: "revisión", encargo: "Revisar", proyecto: "app", tarea: "uno-1" });
  f.revisarTarea(c, "app", "uno-1", { delegacion: "d-1", resultado: "observada", hallazgos: "falta un caso", commit: primero });
  assert.equal(tarea(c).aceptada, true, "una observación no borra lo que dijo el usuario");
  f.retomar(c, "app", "uno-1", "corregir");
  assert.equal(tarea(c).aceptada, false);
  // El usuario ahora pide otra cosa: la respuesta vieja queda con lo que se pedía entonces.
  escribirBacklog(ruta, [{ id: "uno-1", aceptacion: "Otro resultado" }]);
  const segundo = confirmar(ruta, "bien\n");
  await f.cerrar(c, "app", "uno-1", "cambió el pedido");
  assert.equal(tarea(c).aceptada, false, "cerrar de nuevo no hereda la respuesta");
  const vistas = () => tarea(c).cierres.map((x) => [x.commit, x.aceptacion, x.aceptada?.cita ?? null]);
  assert.deepEqual(vistas(), [[primero, "Se observa el resultado", "«Quedó bien»"], [segundo, "Otro resultado", null]]);
  assert.throws(() => f.aceptar(c, "app", "uno-1", "«Ahora sí»", primero), /cierre vigente/, "vio la versión anterior");
  f.aceptar(c, "app", "uno-1", "«Ahora sí»", segundo);
  assert.equal(tarea(c).aceptada, true);
  assert.deepEqual(vistas().map((x) => x[2]), ["«Quedó bien»", "«Ahora sí»"]);
});

test("una aceptación anterior a anotar el commit sigue valiendo, y una de otro commit no", async (t) => {
  const { ruta, c } = preparar(t);
  f.empezar(c, "app", "uno-1");
  const commit = confirmar(ruta, "bien");
  await f.cerrar(c, "app", "uno-1");
  f.aceptar(c, "app", "uno-1", "«Dale»", commit);
  const archivo = join(c.carpeta, "eventos", "opus-1.jsonl"), original = readFileSync(archivo, "utf8");
  const cambiar = (nuevo: string) => writeFileSync(archivo, original.split("\n").map((l) => (l.includes("tarea.aceptada") ? l.replace(`"commit":"${commit}",`, nuevo) : l)).join("\n"));
  cambiar("");
  assert.doesNotMatch(readFileSync(archivo, "utf8").split("\n").find((l) => l.includes("tarea.aceptada"))!, /"commit"/);
  assert.deepEqual([tarea(c).aceptada, f.ver(c).problemas], [true, []]);
  cambiar(`"commit":"${SHA}",`);
  assert.equal(tarea(c).aceptada, false);
  assert.match(f.ver(c).problemas[0]!.motivo, /sin un cierre vigente de ese commit/);
});
