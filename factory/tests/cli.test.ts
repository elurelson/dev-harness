import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { ahoraIso } from "../events.ts";
import * as f from "../factory.ts";
import { actualizarInforme } from "../report.ts";
import { cli, confirmar, contexto, DIRECTOR, mandato, proyecto, temporal } from "./lab.ts";

const enHoras = (h: number) => ahoraIso(new Date(Date.now() + h * 3_600_000));

test("matar el proceso durante la verificación deja la tarea recuperable", async (t) => {
  const base = temporal(t);
  const ruta = proyecto(base, "app", [{ id: "uno-1", verificar: ["node lento.mjs"] }]);
  const registro = join(base, "registro");
  writeFileSync(join(base, "mandato.json"), JSON.stringify(mandato({ app: { ruta, rama: "trabajo" } }, { fin: enHoras(2) })));
  const comun = ["--ejecucion", registro, "--sesion", "opus-1"];
  const sesion = ["--modelo", "opus", "--esfuerzo", "high", "--rol", "dirección", "--herramienta", "ensayo"];
  assert.equal(cli("abrir", "--mandato", join(base, "mandato.json"), ...comun).status, 0);
  assert.equal(cli("sesion", ...comun, ...sesion).status, 0);
  assert.equal(cli("empezar", "--proyecto", "app", "--tarea", "uno-1", ...comun).status, 0);
  const señal = join(base, "corriendo");
  writeFileSync(join(ruta, "lento.mjs"), `import{writeFileSync,existsSync}from'node:fs';if(!existsSync(${JSON.stringify(señal)})){writeFileSync(${JSON.stringify(señal)},'');setTimeout(()=>{},1500)}`);
  confirmar(ruta, "bien");
  const hijo = spawn(process.execPath, [join(import.meta.dirname, "../cli.ts"), "cerrar", "--proyecto", "app", "--tarea", "uno-1", ...comun], { stdio: "ignore" });
  while (!existsSync(señal)) await new Promise((r) => setTimeout(r, 20));
  hijo.kill("SIGKILL");
  await new Promise((r) => hijo.once("exit", r));

  const nueva = ["--ejecucion", registro, "--sesion", "opus-2"];
  const { abiertas } = JSON.parse(cli("retomar", ...nueva).stdout) as { abiertas: f.Situacion[] };
  assert.equal(abiertas[0]!.estado, "en curso");
  assert.equal(abiertas[0]!.aviso, "hay commits sin verificar");
  assert.equal(cli("sesion", ...nueva, ...sesion).status, 0);
  assert.equal(cli("tomar", "--proyecto", "app", "--tarea", "uno-1", "--motivo", "corte", ...nueva).status, 0);
  const cierre = cli("cerrar", "--proyecto", "app", "--tarea", "uno-1", ...nueva);
  assert.equal(cierre.status, 0, cierre.stderr);
  assert.match(cierre.stdout, /Completada uno-1/);
});

test("dos sesiones simultáneas no toman la misma carpeta", async (t) => {
  const base = temporal(t);
  const ruta = proyecto(base, "app", [{ id: "uno-1" }, { id: "dos-2" }]);
  const c = contexto(join(base, "registro"), "s-1", new Date());
  f.abrir(c, JSON.stringify(mandato({ app: { ruta, rama: "trabajo" } }, { fin: enHoras(2) })));
  for (const sesion of ["s-1", "s-2"]) f.iniciarSesion({ ...c, sesion }, DIRECTOR);
  const correr = (sesion: string, tarea: string) => new Promise<number>((r) => {
    spawn(process.execPath, [join(import.meta.dirname, "../cli.ts"), "empezar", "--proyecto", "app", "--tarea", tarea, "--ejecucion", c.carpeta, "--sesion", sesion], { stdio: "ignore" }).once("exit", (codigo) => r(codigo ?? 1));
  });
  const codigos = await Promise.all([correr("s-1", "uno-1"), correr("s-2", "dos-2")]);
  assert.deepEqual([...codigos].sort(), [0, 1]);
  assert.equal(f.ver(c).estado.tareas.size, 1);
});

test("el informe conserva lo escrito a mano y no toca un archivo con marcas rotas", (t) => {
  const base = temporal(t);
  const ruta = proyecto(base, "app", [{ id: "uno-1" }]);
  const c = contexto(join(base, "registro"));
  f.abrir(c, JSON.stringify(mandato({ app: { ruta, rama: "trabajo" } })));
  f.iniciarSesion(c, DIRECTOR);
  f.empezar(c, "app", "uno-1");
  const primero = actualizarInforme("# Informe\n\nPropio.\n", f.ver(c));
  assert.match(primero, /Título de uno-1 \| en curso/);
  f.detener(c, "tarea.bloqueada", "app", "uno-1", "falta un | permiso");
  const segundo = actualizarInforme(primero + "\nDespués.\n", f.ver(c));
  assert.match(segundo, /^# Informe\n\nPropio\./);
  assert.match(segundo, /\nDespués\.\n$/);
  assert.match(segundo, /bloqueada\. falta un \\\| permiso/);
  assert.doesNotMatch(segundo, /\| en curso/);
  assert.equal(segundo.match(/registro:inicio/g)!.length, 1);
  assert.throws(() => actualizarInforme("<!-- registro:inicio --> sin final", f.ver(c)), /incompletas/);
  assert.ok(readFileSync(join(c.carpeta, "mandato.json"), "utf8"));
});

test("la respuesta del usuario a una decisión se anota con cita, aun vencido el plazo, y sale de pendientes", (t) => {
  const base = temporal(t);
  const ruta = proyecto(base, "app", [{ id: "uno-1" }]);
  const c = contexto(join(base, "registro"));
  f.abrir(c, JSON.stringify(mandato({ app: { ruta, rama: "trabajo" } })));
  f.iniciarSesion(c, DIRECTOR);
  const explicada = { recomendacion: "Aprobarla.", siAprobas: "Queda.", siRechazas: "Se revierte." };
  const anotar = (decision: string) => f.registrar(c, "decision", { decision, clase: "ratificar", texto: "Texto.", motivo: "Motivo.", ...explicada }, { proyecto: "app" });
  assert.throws(() => f.registrar(c, "decision", { decision: "Muda", clase: "ratificar", texto: "Texto.", motivo: "Motivo." }), /recomendacion/);
  f.registrar(c, "decision", { decision: "Propia", clase: "autonoma", texto: "Texto.", motivo: "Motivo." });
  anotar("Usar tal cosa"); anotar("Otra"); anotar("Otra");
  const tarde = { ...c, sesion: "s-2", reloj: () => new Date("2026-06-12T12:00:00-03:00") };
  assert.throws(() => f.decidir(tarde, "Usar tal cosa", "ratificada", " "), /cita/);
  assert.throws(() => f.decidir(tarde, "Usar tal cosa", "quizás", "«dale»"), /ratificada, rechazada o postergada/);
  assert.throws(() => f.decidir(tarde, "Inexistente", "ratificada", "«dale»"), /No hay una decisión/);
  assert.throws(() => f.decidir(tarde, "Otra", "ratificada", "«dale»"), /Usá el id/);
  assert.equal(f.decidir(tarde, "Usar tal cosa", "postergada", "todavía no").datos["resultado"], "postergada");
  f.decidir(tarde, "Usar tal cosa", "ratificada", "dale, usalo");
  const informe = actualizarInforme("", f.ver(tarde));
  assert.match(informe, /Respondidas por el usuario\n\n- \*\*Usar tal cosa\.\*\* ratificada\. «dale, usalo»/);
  assert.equal(informe.match(/Usar tal cosa/g)!.length, 1);
  // Una decisión vieja, sin explicar, se completa con otro hecho. Vale la última explicación.
  const [, otra] = f.ver(c).eventos.filter((e) => e.datos["decision"] === "Otra");
  assert.throws(() => f.detallar(c, otra!.id, { recomendacion: "Rechazarla." }), /siAprobas/);
  f.detallar(c, otra!.id, { ...explicada, recomendacion: "Rechazarla." });
  assert.match(actualizarInforme("", f.ver(c)), /Recomendación: Rechazarla\./);
});

test("las plantillas alcanzan para abrir una ejecución en un proyecto nuevo y certificar", (t) => {
  const base = temporal(t);
  const plantilla = (n: string) => JSON.parse(readFileSync(join(import.meta.dirname, "../../examples", n), "utf8"));
  const ruta = proyecto(base, "nuevo", []);
  // Solo cambia lo que cambiaría una persona: la ruta, la rama, el plazo y el comando de su proyecto.
  writeFileSync(join(ruta, "docs/backlog.json"), JSON.stringify({ ...plantilla("backlog.json"), verificar: ["node verificar.mjs"] }));
  confirmar(ruta, "inicial-2");
  writeFileSync(join(base, "mandato.json"), JSON.stringify({ ...plantilla("mandato.json"), fin: enHoras(2), proyectos: { "mi-proyecto": { ruta, rama: "trabajo" } } }));
  const comun = ["--ejecucion", join(base, "registro"), "--sesion", "s-1"];
  const bien = (...a: string[]): string => { const r = cli(...a, ...comun); assert.equal(r.status, 0, r.stderr); return r.stdout; };
  bien("abrir", "--mandato", join(base, "mandato.json"));
  bien("sesion", "--modelo", "m", "--esfuerzo", "e", "--rol", "dirección", "--herramienta", "ensayo");
  const antes = bien("siguiente");
  assert.match(antes, /LISTA: mi-proyecto\/primera-tarea/);
  assert.doesNotMatch(antes, /segunda-tarea/);
  bien("empezar", "--proyecto", "mi-proyecto", "--tarea", "primera-tarea");
  confirmar(ruta, "bien");
  assert.match(bien("cerrar", "--proyecto", "mi-proyecto", "--tarea", "primera-tarea"), /controles en verde/);
  assert.match(bien("siguiente"), /LISTA: mi-proyecto\/segunda-tarea/);
});
