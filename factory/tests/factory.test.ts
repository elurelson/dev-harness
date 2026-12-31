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

test("recorrido completo: solo cierra con commit nuevo, árbol limpio y verificador en verde", async (t) => {
  const { ruta, c } = preparar(t);
  f.empezar(c, "app", "uno-1");
  await assert.rejects(f.cerrar(c, "app", "uno-1"), /ningún commit/);
  confirmar(ruta, "mal");
  writeFileSync(join(ruta, "suelto.txt"), "x");
  await assert.rejects(f.cerrar(c, "app", "uno-1"), /sin commit/);
  git(ruta, "clean", "-fq");
  assert.equal(tarea(c).fallos, 0, "los descuidos no gastan intentos");
  await assert.rejects(f.cerrar(c, "app", "uno-1"), /verificar\.mjs \(3\)/);
  assert.equal(tarea(c).estado, "en curso");
  assert.equal(tarea(c).fallos, 1);
  const punta = confirmar(ruta, "bien");
  const r = await f.cerrar(c, "app", "uno-1");
  assert.equal(r.evento.commit, punta);
  assert.equal(tarea(c).certificacion, "certificada");
  assert.match(readFileSync(join(c.carpeta, r.verificaciones[0]!.salida), "utf8"), /valor bien/);
});

test("al agotar los intentos no vuelve a verificar", async (t) => {
  const { ruta, c } = preparar(t);
  f.empezar(c, "app", "uno-1");
  for (const valor of ["mal", "peor"]) { confirmar(ruta, valor); await assert.rejects(f.cerrar(c, "app", "uno-1"), /No pasó/); }
  confirmar(ruta, "bien");
  await assert.rejects(f.cerrar(c, "app", "uno-1"), /consumió 2 intentos/);
});

test("editar el backlog o el mandato no amplía permisos", (t) => {
  const { ruta, c } = preparar(t, [{ id: "uno-1" }, { id: "extra", objetivo: "publicar" }]);
  assert.throws(() => f.empezar(c, "app", "extra"), /no está en el mandato/);
  const archivo = join(c.carpeta, "mandato.json");
  const texto = readFileSync(archivo, "utf8");
  writeFileSync(archivo, texto.replace('"entregar","titulo"', '"publicar","titulo"'));
  assert.throws(() => f.empezar(c, "app", "extra"), /cambió después de abrir/);
  writeFileSync(archivo, texto);
  assert.throws(() => f.abrir(c, JSON.stringify(mandato({ app: { ruta, rama: "trabajo" } }))), /ya está abierta/);
});

test("el plazo se hereda: en el margen no empieza trabajo y vencido no delega ni retoma, pero deja consolidar", async (t) => {
  const { ruta, c } = preparar(t);
  const a = (hora: string) => ({ ...c, reloj: () => new Date(`2026-06-10T${hora}-03:00`) });
  f.empezar(c, "app", "uno-1");
  confirmar(ruta, "bien");
  assert.throws(() => f.empezar(a("17:30:00"), "app", "otra"), /Margen de cierre/);
  const encargo = { delegacion: "d-1", proveedor: "codex", modelo: "astra", esfuerzo: "medium", rol: "revisión", encargo: "Revisar" };
  assert.throws(() => f.delegar(a("18:00:00"), encargo), /venció/);
  f.detener(a("18:01:00"), "tarea.pausada", "app", "uno-1", "venció el plazo");
  assert.throws(() => f.retomar(a("18:02:00"), "app", "uno-1", "seguir"), /venció/);
  f.cerrarEjecucion(a("18:03:00"), "consolidado");
  assert.ok(f.ver(c).estado.cerrada);
});

test("un solo escritor por carpeta; una copia de trabajo aparte sí puede", (t) => {
  const { base, ruta, c } = preparar(t, [{ id: "uno-1" }, { id: "dos-2" }]);
  f.empezar(c, "app", "uno-1");
  const otra = { ...c, sesion: "astra-1" };
  assert.throws(() => f.empezar(otra, "app", "dos-2"), /no está iniciada/);
  f.iniciarSesion(otra, { ...DIRECTOR, modelo: "astra" });
  assert.throws(() => f.empezar(otra, "app", "dos-2"), /ya tiene un escritor: uno-1/);
  const copia = join(base, "copia");
  git(ruta, "worktree", "add", "-q", "-b", "rama-astra", copia);
  f.empezar(otra, "app", "dos-2", copia);
  assert.equal(tarea(c, "dos-2").ruta, copia);
  assert.throws(() => f.detener(otra, "tarea.pausada", "app", "uno-1", "x"), /pertenece a la sesión/);
  const ajeno = proyecto(base, "ajeno", [{ id: "dos-2" }]);
  assert.throws(() => f.empezar(otra, "app", "dos-2", ajeno), /no es una copia/);
});

test("riesgo alto queda sin certificar hasta que otra sesión apruebe ese mismo commit", async (t) => {
  const { ruta, c } = preparar(t, [{ id: "uno-1", riesgo: "alto" }]);
  f.empezar(c, "app", "uno-1");
  const viejo = confirmar(ruta, "previo");
  const punta = confirmar(ruta, "bien");
  const r = await f.cerrar(c, "app", "uno-1");
  assert.equal(r.certificacion, "pendiente de revisión");
  const revision = { resultado: "aprobada", hallazgos: "Sin defectos" };
  assert.throws(() => f.revisarTarea(c, "app", "uno-1", { ...revision, revisor: "opus-1", commit: punta }), /no puede firmar/);
  f.revisarTarea(c, "app", "uno-1", { ...revision, revisor: "astra", commit: viejo });
  assert.equal(tarea(c).certificacion, "pendiente de revisión", "revisar otro commit no certifica");
  f.revisarTarea(c, "app", "uno-1", { ...revision, resultado: "observada", revisor: "astra", commit: punta });
  assert.equal(tarea(c).certificacion, "pendiente de revisión");
  f.revisarTarea(c, "app", "uno-1", { ...revision, revisor: "astra", commit: punta });
  assert.equal(tarea(c).certificacion, "certificada");
});

test("cambiar la aceptación o el verificador a mitad de camino exige explicarlo", async (t) => {
  const { ruta, c } = preparar(t);
  f.empezar(c, "app", "uno-1");
  escribirBacklog(ruta, [{ id: "uno-1" }], ["node -e 0"]);
  confirmar(ruta, "mal");
  await assert.rejects(f.cerrar(c, "app", "uno-1"), /Explicá el motivo/);
  await f.cerrar(c, "app", "uno-1", "el verificador anterior medía otra cosa");
  assert.match(JSON.stringify(f.ver(c).eventos), /medía otra cosa/);
});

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
  const d = { delegacion: "d-1", proveedor: "codex", modelo: "astra", esfuerzo: "medium", rol: "revisión", encargo: "Revisar" };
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
  assert.throws(() => f.aceptar(c, "app", "uno-1", "ok"), /no está completada/);
  confirmar(ruta, "bien");
  await f.cerrar(c, "app", "uno-1");
  assert.equal(tarea(c).aceptada, false);
  assert.throws(() => f.aceptar(c, "app", "uno-1", " "), /cita/);
  f.aceptar(c, "app", "uno-1", "«Quedó bien»");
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
  assert.doesNotMatch(JSON.stringify(f.ver(c).eventos), /no leer/);
});
