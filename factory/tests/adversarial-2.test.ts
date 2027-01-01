/** Un caso por hallazgo de la revisión independiente de ec89686. Cada uno certificaba o registraba algo falso. */
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { existsSync, readFileSync, symlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { test, type TestContext } from "node:test";
import { leer } from "../events.ts";
import * as f from "../factory.ts";
import { tomar } from "../lock.ts";
import { verificar } from "../verify.ts";
import { confirmar, contexto, DIRECTOR, mandato, MEDIODIA, proyecto, temporal, type TareaLab } from "./lab.ts";

const P = ["app", "uno-1"] as const;
function preparar(t: TestContext, tareas: TareaLab[] = [{ id: "uno-1" }]) {
  const base = temporal(t);
  const ruta = proyecto(base, "app", tareas);
  const c = contexto(join(base, "registro"));
  f.abrir(c, JSON.stringify(mandato({ app: { ruta, rama: "trabajo" } })));
  f.iniciarSesion(c, DIRECTOR);
  return { base, ruta, c };
}
const viva = (c: f.Contexto) => f.ver(c).estado.tareas.get("app/uno-1")!;

test("7. dos cierres simultáneos producen uno solo", async (t) => {
  const { ruta, c } = preparar(t);
  f.empezar(c, ...P);
  confirmar(ruta, "bien");
  const r = await Promise.allSettled([f.cerrar(c, ...P), f.cerrar(c, ...P)]);
  assert.deepEqual(r.map((x) => x.status).sort(), ["fulfilled", "rejected"]);
  assert.equal(f.ver(c).eventos.filter((e) => e.tipo === "tarea.completada").length, 1);
});

test("8. otra ruta a la misma carpeta no habilita un segundo escritor", (t) => {
  const { base, ruta, c } = preparar(t, [{ id: "uno-1" }, { id: "dos-2" }]);
  f.empezar(c, ...P);
  const alias = join(base, "alias");
  symlinkSync(ruta, alias, "junction");
  for (const otra of [alias, ruta.toUpperCase()]) assert.throws(() => f.empezar(c, "app", "dos-2", otra), /ya tiene un escritor|Falta la carpeta/);
});

test("9. varios procesos con la misma sesión no repiten secuencias ni pierden hechos", async (t) => {
  const base = temporal(t);
  const guion = join(base, "guion.mjs");
  writeFileSync(guion, `import{agregar}from${JSON.stringify(pathToFileURL(join(import.meta.dirname, "../events.ts")).href)};
for(let i=0;i<15;i++)agregar(${JSON.stringify(join(base, "eventos"))},{ejecucion:"ensayo-1",sesion:"opus-1",tipo:"hito.registrado",arnes:"x",datos:{texto:process.argv[2]+i}});`);
  const codigos = await Promise.all(["a", "b", "c", "d"].map((x) => new Promise((r) => spawn(process.execPath, [guion, x], { stdio: "inherit" }).once("exit", r))));
  assert.deepEqual(codigos, [0, 0, 0, 0]);
  const { eventos, problemas } = leer(join(base, "eventos"));
  assert.deepEqual(problemas, []);
  assert.deepEqual(eventos.map((e) => e.n), Array.from({ length: 60 }, (_, i) => i + 1));
});

test("10. si el reloj retrocede, el orden causal se conserva y queda anotado", (t) => {
  const { c } = preparar(t);
  f.empezar(c, ...P);
  const antes = { ...c, reloj: () => new Date(MEDIODIA.getTime() - 3_600_000) };
  f.detener(antes, "tarea.pausada", ...P, "x");
  assert.equal(viva(c).estado, "pausada");
  assert.equal(Date.parse(f.ver(c).eventos.at(-1)!.reloj!), MEDIODIA.getTime() - 3_600_000);
  const otra = { ...antes, sesion: "opus-2" };
  f.iniciarSesion(otra, DIRECTOR);
  f.retomar(otra, ...P, "sigo");
  assert.equal(viva(c).estado, "en curso");
});

test("11. un candado vivo no se roba y uno de un proceso muerto se libera solo", async (t) => {
  const base = temporal(t);
  const dueño = tomar(base, "x", 0)!;
  assert.equal(tomar(base, "x", 50), null);
  dueño.soltar();
  const guion = join(base, "retener.mjs");
  writeFileSync(guion, `import{tomar}from${JSON.stringify(pathToFileURL(join(import.meta.dirname, "../lock.ts")).href)};import{writeFileSync}from"node:fs";globalThis.k=tomar(${JSON.stringify(base)},"x",0);writeFileSync(${JSON.stringify(join(base, "listo"))},"");setTimeout(()=>{},20000)`);
  const hijo = spawn(process.execPath, [guion], { stdio: "inherit" });
  while (!existsSync(join(base, "listo"))) await new Promise((r) => setTimeout(r, 20));
  assert.equal(tomar(base, "x", 50), null);
  hijo.kill("SIGKILL");
  await new Promise((r) => hijo.once("exit", r));
  const despues = tomar(base, "x", 2000);
  assert.ok(despues);
  despues.soltar();
});

test("12. sin la línea de verificación, o con la evidencia alterada, no hay certificación creíble", async (t) => {
  const { ruta, c } = preparar(t);
  f.empezar(c, ...P);
  confirmar(ruta, "bien");
  const r = await f.cerrar(c, ...P);
  assert.deepEqual(await f.auditar(c, f.ver(c)), []);
  writeFileSync(join(c.carpeta, r.verificaciones[0]!.salida), "valor bien, seguro");
  assert.match((await f.auditar(c, f.ver(c)))[0]!.motivo, /cambió después/);
  const archivo = join(c.carpeta, "eventos/opus-1.jsonl");
  writeFileSync(archivo, readFileSync(archivo, "utf8").split("\n").filter((l) => !l.includes("tarea.verificada")).join("\n"));
  assert.equal(viva(c).certificacion, null);
  assert.match(f.ver(c).problemas.map((p) => p.motivo).join(), /sin una verificación aprobada/);
});

test("un verificador vencido se corta con sus descendientes y una salida grande no se pierde", async (t) => {
  const base = temporal(t);
  const vida = join(base, "vida");
  writeFileSync(join(base, "nieto.mjs"), `import{appendFileSync}from"node:fs";setInterval(()=>appendFileSync(${JSON.stringify(vida)},"."),50)`);
  writeFileSync(join(base, "padre.mjs"), `import{spawn}from"node:child_process";spawn(process.execPath,["nieto.mjs"],{stdio:"inherit"});setTimeout(()=>{},20000)`);
  writeFileSync(join(base, "grande.mjs"), `for(let i=0;i<300;i++)process.stdout.write("x".repeat(65536))`);
  const [vencido, grande] = await verificar(["node padre.mjs", "node grande.mjs"], base, 0.04, join(base, "registro"), "p");
  assert.equal(vencido!.codigo, "sin terminar");
  assert.equal(grande!.codigo, 0);
  assert.equal(readFileSync(join(base, "registro", grande!.salida)).length, 300 * 65536);
  await new Promise((r) => setTimeout(r, 200));
  const largo = readFileSync(vida).length;
  assert.ok(largo > 0);
  await new Promise((r) => setTimeout(r, 300));
  assert.equal(readFileSync(vida).length, largo, "el proceso nieto siguió vivo");
});
