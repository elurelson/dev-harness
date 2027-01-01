/** Registros de ejemplo que DevBoard también prueba, con su propia copia. Si cambia lo que significan, hay que llevarlos allá. */
import assert from "node:assert/strict";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import * as f from "../factory.ts";
import { sellar } from "../mandate.ts";
import { huellaArchivo } from "../verify.ts";
import { contexto, escribirBacklog, git, mandato, MEDIODIA, proyecto, SHA, temporal, type TareaLab } from "./lab.ts";

type Hecho = { tipo: string; [campo: string]: unknown };
type Caso = {
  nombre: string; ejecuciones: { [id: string]: string[] }; backlog?: { verificar?: string[]; una?: Partial<TareaLab>; otra?: Partial<TareaLab> };
  espera: { ofrece: string[]; porRevisar: string[]; respaldo: { [tarea: string]: string }; aceptadas: string[] };
};
const contrato = JSON.parse(readFileSync(join(import.meta.dirname, "contrato.json"), "utf8")) as { comun: { [nombre: string]: Hecho[] }; casos: Caso[] };

for (const caso of contrato.casos) test(`contrato: ${caso.nombre}`, async (t) => {
  const base = temporal(t), fabrica = join(base, "fabrica");
  const tareas = (["una", "otra"] as const).map((id) => ({ id, objetivo: "x1", aceptacion: "Anda", ...caso.backlog?.[id] }));
  const ruta = proyecto(base, "app", tareas);
  const marcas = new Map([["@RUTA", ruta], ["@0", git(ruta, "rev-parse", "HEAD")]]);
  for (const c of ["A", "B", "C"]) { git(ruta, "commit", "-q", "--allow-empty", "-m", c); marcas.set(`@${c}`, git(ruta, "rev-parse", "HEAD")); }
  // D sale de A, al lado de B, y la rama termina con las dos fusionadas.
  const unir = (m: string, ...padres: string[]): string => git(ruta, "commit-tree", "HEAD^{tree}", "-m", m, ...padres.flatMap((p) => ["-p", p]));
  marcas.set("@D", unir("D", marcas.get("@A")!));
  git(ruta, "reset", "-q", "--soft", unir("fusión", marcas.get("@C")!, marcas.get("@D")!));
  escribirBacklog(ruta, tareas, caso.backlog?.verificar ?? ["t"]);
  let minuto = 0;
  for (const [id, bloques] of Object.entries({ ...caso.ejecuciones, hoy: [] as string[] })) {
    const carpeta = join(fabrica, id);
    for (const c of ["eventos", "salidas"]) mkdirSync(join(carpeta, c), { recursive: true });
    writeFileSync(join(carpeta, "salidas/t.log"), "ok");
    marcas.set("@SALIDA", (await huellaArchivo(join(carpeta, "salidas/t.log")))!);
    const texto = JSON.stringify(mandato({ app: { ruta, rama: "trabajo" } }, { id, objetivos: ["x1", "x2"].map((o) => ({ id: o, titulo: o, proyecto: "app" })) }));
    writeFileSync(join(carpeta, "mandato.json"), texto);
    const hechos: Hecho[] = [{ tipo: "ejecucion.abierta", datos: { sello: sellar(texto) } }, ...bloques.flatMap((b) => contrato.comun[b]!)];
    writeFileSync(join(carpeta, "eventos/uno.jsonl"), hechos.map((h, i) => JSON.stringify(
      { v: 1, id: `${id}-hecho-${i}`, n: i + 1, ts: new Date(MEDIODIA.getTime() - 7_200_000 + 60_000 * minuto++).toISOString(), ejecucion: id, sesion: "uno", arnes: SHA, ...(h["tarea"] ? { proyecto: "app" } : {}), ...h },
      (_, v: unknown) => (typeof v === "string" ? marcas.get(v) ?? v : v)) + "\n").join(""));
  }
  const ver = (id: string) => f.ver(contexto(join(fabrica, id)));
  const hoy = ver("hoy");
  const hechas = Object.keys(caso.ejecuciones).flatMap((id) => [...ver(id).estado.tareas.values()].map((x) => [`${id}/${x.tarea}`, x] as const));
  assert.deepEqual({
    ofrece: f.candidatas(hoy).map((x) => x.id).sort(), porRevisar: f.revisionesPendientes(hoy).map((x) => x.tarea),
    respaldo: Object.fromEntries(hechas.map(([clave, x]) => [clave, x.certificacion ?? x.estado])), aceptadas: hechas.filter(([, x]) => x.aceptada).map(([clave]) => clave),
  }, caso.espera);
});
