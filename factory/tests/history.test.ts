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
  assert.match(cli("siguiente", "--ejecucion", c.carpeta).stdout, /LISTA: app\/uno-1/);
});
