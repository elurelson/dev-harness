/** Hallazgos de la sexta revisión independiente, cada uno con su secuencia. */
import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { test, type TestContext } from "node:test";
import * as f from "../factory.ts";
import { confirmar, contexto, DIRECTOR, escribirBacklog, mandato, MEDIODIA, proyecto, temporal, type TareaLab } from "./lab.ts";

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
