import assert from "node:assert/strict";
import { appendFileSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { agregar, ahoraIso, leer, revisar, type Nuevo } from "../events.ts";
import { SHA, temporal } from "./lab.ts";

const hito = (sesion: string, texto: string): Nuevo => ({ ejecucion: "ensayo-1", sesion, tipo: "hito.registrado", arnes: SHA, datos: { texto } });
const textos = (carpeta: string) => leer(carpeta).eventos.map((e) => e.datos["texto"]);

test("un corte a mitad de línea pierde solo ese hecho y no contamina el siguiente", (t) => {
  const carpeta = temporal(t);
  agregar(carpeta, hito("s-1", "uno"));
  agregar(carpeta, hito("s-1", "dos"));
  const archivo = join(carpeta, "s-1.jsonl");
  const completo = readFileSync(archivo, "utf8");
  writeFileSync(archivo, completo + '{"v":1,"id":"a medias');
  assert.deepEqual(textos(carpeta), ["uno", "dos"]);
  assert.match(leer(carpeta).problemas[0]!.motivo, /truncada/);
  agregar(carpeta, hito("s-1", "tres"));
  const despues = leer(carpeta);
  assert.deepEqual(despues.eventos.map((e) => [e.n, e.datos["texto"]]), [[1, "uno"], [2, "dos"], [3, "tres"]]);
  assert.equal(despues.problemas.length, 1);
});

test("ordena por instante real aunque cambie la zona, y no por texto", (t) => {
  const carpeta = temporal(t);
  const linea = (id: string, ts: string, sesion: string) => JSON.stringify({ v: 1, id, n: 1, ts, ...hito(sesion, id) }) + "\n";
  writeFileSync(join(carpeta, "s-1.jsonl"), linea("primero-0", "2026-06-10T09:00:00-03:00", "s-1"));
  writeFileSync(join(carpeta, "s-2.jsonl"), linea("segundo-0", "2026-06-10T12:30:00Z", "s-2"));
  assert.deepEqual(textos(carpeta), ["primero-0", "segundo-0"].sort((a, b) => (a === "primero-0" ? 12 : 12.5) - (b === "primero-0" ? 12 : 12.5)));
  assert.equal(leer(carpeta).eventos[0]!.id, "primero-0");
});

test("una copia idéntica no duplica; el mismo id con otro contenido se denuncia", (t) => {
  const carpeta = temporal(t);
  agregar(carpeta, hito("s-1", "uno"));
  const linea = readFileSync(join(carpeta, "s-1.jsonl"), "utf8");
  writeFileSync(join(carpeta, "s-1-copia.jsonl"), linea);
  assert.equal(leer(carpeta).eventos.length, 1);
  assert.equal(leer(carpeta).problemas.length, 0);
  writeFileSync(join(carpeta, "s-1-copia.jsonl"), linea.replace('"uno"', '"alterado"'));
  assert.equal(leer(carpeta).eventos.length, 1);
  assert.match(leer(carpeta).problemas[0]!.motivo, /otro contenido/);
});

test("denuncia un tramo borrado del medio", (t) => {
  const carpeta = temporal(t);
  for (const x of ["uno", "dos", "tres"]) agregar(carpeta, hito("s-1", x));
  const archivo = join(carpeta, "s-1.jsonl");
  const lineas = readFileSync(archivo, "utf8").split("\n");
  writeFileSync(archivo, [lineas[0], lineas[2], ""].join("\n"));
  assert.match(leer(carpeta).problemas[0]!.motivo, /falta un tramo/);
});

test("rechaza secretos, textos desmedidos y datos ambiguos sin dejar rastro", (t) => {
  const carpeta = temporal(t);
  for (const [texto, motivo] of [
    ["clave sk-abcdefghijklmnop1234", /secreto/], ["-----BEGIN PRIVATE KEY-----", /secreto/], ["x".repeat(4001), /largo/],
  ] as const) assert.throws(() => agregar(carpeta, hito("s-1", texto)), motivo);
  assert.throws(() => agregar(carpeta, { ...hito("s-1", "x"), commit: "abc123" }), /SHA completo/);
  assert.throws(() => agregar(carpeta, { ...hito("../fuera", "x") }), /sesion|ENOENT/);
  assert.deepEqual(leer(carpeta), { eventos: [], problemas: [] });
  // Un texto parecido pero inocente se admite.
  agregar(carpeta, hito("s-1", "la tarea sk-1 quedó lista"));
  assert.equal(leer(carpeta).eventos.length, 1);
});

test("la fecha lleva zona y conserva el instante", () => {
  const instante = new Date("2026-06-10T12:34:56.789Z");
  const texto = ahoraIso(instante);
  assert.match(texto, /[+-]\d\d:\d\d$/);
  assert.equal(Date.parse(texto), instante.getTime());
  const base = { v: 1, id: "12345678", n: 1, ...hito("s-1", "x") };
  assert.equal(revisar({ ...base, ts: texto }), null);
  assert.match(revisar({ ...base, ts: "2026-06-10T12:34:56" })!, /zona/);
});

test("una línea ilegible en el medio no oculta las demás", (t) => {
  const carpeta = temporal(t);
  agregar(carpeta, hito("s-1", "uno"));
  appendFileSync(join(carpeta, "s-1.jsonl"), "basura\n");
  agregar(carpeta, hito("s-1", "dos"));
  assert.deepEqual(textos(carpeta), ["uno", "dos"]);
  assert.match(leer(carpeta).problemas[0]!.motivo, /ilegible/);
});
