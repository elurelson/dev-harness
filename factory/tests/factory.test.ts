import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { test, type TestContext } from "node:test";
import * as f from "../factory.ts";
import type { Mandato } from "../mandate.ts";
import { confirmar, contexto, DIRECTOR, escribirBacklog, git, mandato, proyecto, temporal, type TareaLab } from "./lab.ts";
import { seccion } from "../report.ts";
import { analizarMandato } from "../mandate.ts";

test("un tope de cuota se comprueba en cada delegación y queda visible aunque se rechace", (t) => {
  const { base, c } = preparar(t, undefined, { cuotas: { codex: { primary: 90 }, otro: { weekly: 80 } } });
  f.empezar(c, "app", "uno-1");
  const encargar = (delegacion: string) => f.delegar(c, {
    delegacion, proveedor: "codex", modelo: "astra", esfuerzo: "medium", rol: "revisión",
    encargo: "Revisar", proyecto: "app", tarea: "uno-1",
  }, base);
  const poner = (usedPercent: number, checkedAt = c.reloj().toISOString()) =>
    writeFileSync(join(base, "codex.json"), JSON.stringify({ usageLimits: { checkedAt, windows: [{ id: "primary", usedPercent }] } }));
  poner(89);
  encargar("primera");
  poner(90);
  assert.throws(() => encargar("segunda"), /codex.*primary.*agotada/);
  assert.equal(f.ver(c).estado.delegaciones.size, 1);
  poner(10, "2026-06-10T08:00:00-03:00");
  assert.match(seccion(f.ver(c)), /90 %.*agotada/);
  encargar("tercera");
  const vista = f.ver(c);
  assert.equal(vista.eventos.filter((e) => e.tipo === "cuota.medida" && e.datos["proveedor"] === "codex").length, 3);
  assert.match(seccion(vista), /primary.*desconocida/);
  assert.doesNotMatch(seccion(vista), /10 %/);
});

test("las cuotas solo admiten proveedores y porcentajes válidos", () => {
  const m = mandato({ app: { ruta: process.cwd(), rama: "trabajo" } });
  for (const cuotas of [{ "../otro": { ventana: 90 } }, { codex: { primary: "90" } }, { codex: { primary: 101 } }, { codex: null }, []]) {
    assert.throws(() => analizarMandato(JSON.stringify({ ...m, cuotas })), /cuotas/);
  }
});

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
  assert.equal(tarea(c).certificacion, "controles en verde");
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
  await assert.rejects(f.cerrar(a("18:00:30"), "app", "uno-1"), /venció/);
  const encargo = { delegacion: "d-1", proveedor: "codex", modelo: "astra", esfuerzo: "medium", rol: "revisión", encargo: "Revisar", proyecto: "app", tarea: "uno-1" };
  assert.throws(() => f.delegar(a("18:00:40"), encargo), /venció/);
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
  const astra = { proveedor: "codex", modelo: "astra", esfuerzo: "medium", encargo: "x", proyecto: "app", tarea: "uno-1" };
  f.delegar(c, { ...astra, delegacion: "imp-1", rol: "implementación" });
  const r = await f.cerrar(c, "app", "uno-1");
  assert.equal(r.certificacion, "pendiente de revisión");
  const revision = { delegacion: "rev-1", resultado: "aprobada", hallazgos: "Sin defectos" };
  assert.throws(() => f.revisarTarea(c, "app", "uno-1", { ...revision, commit: punta }), /no es una delegación de revisión/);
  assert.throws(() => f.revisarTarea(c, "app", "uno-1", { ...revision, delegacion: "imp-1", commit: punta }), /no es una delegación de revisión/);
  for (const delegacion of ["rev-1", "rev-2", "rev-3", "rev-4"]) f.delegar(c, { ...astra, delegacion, rol: "revisión" });
  f.revisarTarea(c, "app", "uno-1", { ...revision, commit: viejo });
  assert.equal(tarea(c).certificacion, "pendiente de revisión", "revisar otro commit no certifica");
  f.revisarTarea(c, "app", "uno-1", { ...revision, delegacion: "rev-2", resultado: "observada", commit: punta });
  assert.equal(tarea(c).certificacion, "pendiente de revisión");
  f.revisarTarea(c, "app", "uno-1", { ...revision, delegacion: "rev-3", commit: punta });
  assert.equal(tarea(c).certificacion, "revisada");
  f.revisarTarea(c, "app", "uno-1", { ...revision, delegacion: "rev-4", resultado: "observada", commit: punta });
  assert.equal(tarea(c).certificacion, "pendiente de revisión", "un dictamen adverso posterior la retira");
});

test("cambiar la aceptación o el verificador a mitad de camino exige explicarlo", async (t) => {
  const { ruta, c } = preparar(t);
  f.empezar(c, "app", "uno-1");
  escribirBacklog(ruta, [{ id: "uno-1" }], ["node -e 0"]);
  confirmar(ruta, "mal");
  await assert.rejects(f.cerrar(c, "app", "uno-1"), /Explicá el motivo/);
  const r = await f.cerrar(c, "app", "uno-1", "el verificador anterior medía otra cosa");
  assert.equal(r.certificacion, "pendiente de revisión", "cambiar el verificador exige otra mirada");
  assert.match(JSON.stringify(f.ver(c).eventos), /medía otra cosa/);
});
