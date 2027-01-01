/**
 * Uso: node factory/cli.ts <orden> [--clave valor]
 * Contexto: --ejecucion carpeta (o DEVHARNESS_EJECUCION) y --sesion id (o DEVHARNESS_SESION).
 * Ver docs/registro.md.
 */
import { existsSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { parseArgs } from "node:util";
import * as f from "./factory.ts";
import { cabeza } from "./git.ts";
import { actualizarInforme } from "./report.ts";
import { fase } from "./mandate.ts";
import type { Ventana } from "./quota.ts";
import { ordenHilo } from "./threads.ts";

const raiz = resolve(import.meta.dirname, "..");
const opciones = Object.fromEntries([
  "ejecucion", "sesion", "mandato", "proyecto", "tarea", "ruta", "motivo", "cita", "modelo", "esfuerzo", "rol", "herramienta", "hilo",
  "delegacion", "proveedor", "encargo", "resultado", "nota", "hallazgos", "commit", "archivo", "referencia", "objetivo", "defectos",
  "mejora", "problema", "solucion", "efecto", "limites", "estado", "decision", "clase", "texto", "tipo", "recomendacion", "siAprobas", "siRechazas",
].map((n) => [n, { type: "string" as const }]));

const AYUDA = `Órdenes
  hilo empezar "qué vas a hacer" [--modelo]              Sin mandato. Deja a la vista qué hilo trabaja y en qué proyecto
  hilo avance ["en qué andás"] | hilo terminado|a-medias|abandonado "cómo quedó" --reviso otro|yo|nadie [--commit]
  abrir --mandato archivo            Sella la autorización y abre la ejecución
  sesion --modelo --esfuerzo --rol --herramienta [--hilo]
  siguiente | estado | retomar       Qué sigue, situación y contraste con Git tras un corte
  empezar|cerrar --proyecto --tarea [--ruta] [--motivo]
  tomar|pausar|bloquear --proyecto --tarea --motivo      tomar sigue una tarea de otra sesión o una observada
  revision --proyecto --tarea --delegacion --resultado aprobada|observada --hallazgos --commit [--referencia]
  delegar --delegacion --proveedor --modelo --esfuerzo --rol --encargo --proyecto --tarea [--motivo]
  fin-delegacion --delegacion --resultado util|parcial|descartada|cancelada --nota
  anotar --tipo … [--proyecto --tarea --commit]
    hito|intervencion --texto
    decision --decision --clase autonoma|ratificar|estrategica --texto --motivo [--recomendacion --siAprobas --siRechazas]
                                                         Lo último es obligatorio si le toca al usuario
    mejora --mejora --problema --solucion --motivo --efecto --limites --estado experimental|adoptada|revertida
  aceptar --proyecto --tarea --cita --commit             Solo con palabras del usuario, también después del plazo
  balance --objetivo --resultado cumplido|parcial|fallido|sin-verificar --texto [--defectos cantidad]   Después del cierre
  detallar --decision nombre|id --recomendacion --siAprobas --siRechazas      Completa una decisión ya anotada
  decidir --decision nombre|id --resultado ratificada|rechazada|postergada --cita
  cuotas | informe --archivo ruta
  fin-sesion --motivo | fin-ejecucion --motivo`;

function carpetaVigente(indicada: string | undefined): string {
  const elegida = indicada ?? process.env["DEVHARNESS_EJECUCION"];
  if (elegida) return resolve(elegida);
  const base = join(raiz, ".devharness", "fabrica");
  const abiertas = existsSync(base) ? readdirSync(base).map((n) => join(base, n)).filter((r) => existsSync(join(r, "mandato.json"))) : [];
  const ultima = abiertas.sort((a, b) => statSync(join(b, "mandato.json")).mtimeMs - statSync(join(a, "mandato.json")).mtimeMs)[0];
  if (!ultima) throw new Error("No hay ninguna ejecución. Indicá --ejecucion");
  return ultima;
}

async function principal(): Promise<void> {
  const { values, positionals } = parseArgs({ options: opciones, allowPositionals: true });
  const o = values as { [k: string]: string | undefined };
  const orden = positionals[0];
  if (!orden || orden === "ayuda") { console.log(AYUDA); return; }
  const pedir = (n: string): string => { const v = o[n]; if (v === undefined || !v.trim()) throw new Error(`Falta --${n}`); return v; };
  const opcional = (...nombres: string[]): { [k: string]: string } => Object.fromEntries(nombres.flatMap((n) => (o[n] ? [[n, o[n]!]] : [])));
  const revision = existsSync(join(raiz, "REVISION")) ? readFileSync(join(raiz, "REVISION"), "utf8").trim() : cabeza(raiz);
  const sesion = o["sesion"] ?? process.env["DEVHARNESS_SESION"];
  // Mirar no escribe nada. Lo demás queda firmado por una sesión, y sin nombre no se sabe de quién es.
  if (!sesion && !["siguiente", "estado", "retomar", "informe"].includes(orden)) throw new Error("Falta --sesion o DEVHARNESS_SESION");
  const contexto = (): f.Contexto => ({
    carpeta: orden === "abrir" ? resolve(o["ejecucion"] ?? join(raiz, ".devharness", "fabrica", JSON.parse(readFileSync(pedir("mandato"), "utf8")).id as string)) : carpetaVigente(o["ejecucion"]),
    sesion: sesion ?? "lectura", arnes: revision, reloj: () => new Date(),
  });
  const c = contexto();
  const pt = (): [string, string] => [pedir("proyecto"), pedir("tarea")];
  const listo = (texto: string): void => console.log(texto);

  const avisar = (v: f.Vista, proyecto: string, tarea: string): void => {
    if (f.reevaluar(v.eventos, proyecto, tarea)) {
      listo(`Reevaluá ${proyecto}/${tarea} antes de seguir. Tres o más revisiones observadas. Anotá la alternativa más simple, el riesgo y la decisión. Si continuás, indicá beneficio y condición de salida.`);
    }
  };

  switch (orden) {
    case "abrir": f.abrir(c, readFileSync(pedir("mandato"), "utf8")); listo(`Ejecución abierta en ${c.carpeta}`); break;
    case "sesion": f.iniciarSesion(c, { modelo: pedir("modelo"), esfuerzo: pedir("esfuerzo"), rol: pedir("rol"), herramienta: pedir("herramienta"), ...opcional("hilo") }); listo(`Sesión ${c.sesion}`); break;
    case "empezar": { const [p, t] = pt(); const e = f.empezar(c, p, t, o["ruta"]); listo(`Empezada ${t} desde ${e.commit!.slice(0, 7)}`); break; }
    case "tomar": { const [p, t] = pt(); f.retomar(c, p, t, o["motivo"]); listo(`Retomada ${t}`); break; }
    case "cerrar": {
      const [p, t] = pt();
      const r = await f.cerrar(c, p, t, o["motivo"]);
      listo(`Completada ${t} en ${r.evento.commit!.slice(0, 7)}, ${r.certificacion}\n${r.verificaciones.map((x) => `  pasó ${x.comando} (${x.segundos} s)`).join("\n")}`);
      listo(r.limpia ? "Los controles corrieron en una copia limpia del commit" : "Los controles corrieron en la carpeta de trabajo. Para usar una copia limpia, agregá «preparar» a docs/backlog.json");
      break;
    }
    case "bloquear": { const [p, t] = pt(); f.detener(c, "tarea.bloqueada", p, t, o["motivo"]); listo(`Bloqueada ${t}`); break; }
    case "pausar": { const [p, t] = pt(); f.detener(c, "tarea.pausada", p, t, o["motivo"]); listo(`Pausada ${t}`); break; }
    case "detallar": f.detallar(c, o["decision"], o); listo("Decisión explicada"); break;
    case "decidir": f.decidir(c, o["decision"], o["resultado"], o["cita"]); listo("Respuesta anotada"); break;
    case "aceptar": { const [p, t] = pt(); const e = f.aceptar(c, p, t, o["cita"], o["commit"]); listo(`Aceptada ${t} en ${e.commit!.slice(0, 7)}`); break; }
    case "balance": {
      f.balance(c, pedir("objetivo"), pedir("resultado"), pedir("texto"), o["defectos"]);
      listo("Balance registrado");
      break;
    }
    case "revision": {
      const [p, t] = pt();
      f.revisarTarea(c, p, t, { delegacion: pedir("delegacion"), resultado: pedir("resultado"), hallazgos: pedir("hallazgos"), commit: pedir("commit"), ...opcional("referencia") });
      listo(`Revisión registrada en ${t}`);
      avisar(f.ver(c), p, t);
      break;
    }
    case "delegar": {
      const encargo = f.delegar(c, { delegacion: pedir("delegacion"), proveedor: pedir("proveedor"), modelo: pedir("modelo"), esfuerzo: pedir("esfuerzo"), rol: pedir("rol"), encargo: pedir("encargo"), proyecto: pedir("proyecto"), tarea: pedir("tarea"), ...opcional("motivo") });
      const v = f.ver(c);
      const lectura = v.eventos.findLast((e) => e.tipo === "cuota.medida" && e.datos["proveedor"] === o["proveedor"]);
      for (const w of (lectura?.datos["ventanas"] ?? []) as Ventana[]) {
        if (w.estado === "desconocida" || w.estado === "renovada") listo(`Aviso: cuota de ${o["proveedor"]}/${w.id} ${w.estado}. Sin consumo vigente confirmado.`);
      }
      listo(`Delegación ${o["delegacion"]} autorizada. Plazo heredado: ${v.mandato.fin}`);
      if (o["rol"] === "revisión") {
        if (encargo.commit) listo(`Revisá el cierre de ${encargo.datos["cerradaEn"]} en ${encargo.commit}`);
        avisar(v, ...pt());
        listo("Incluí en el encargo: enfocá la revisión en el riesgo concreto. Separá bloqueos de mejoras opcionales. Por cada hallazgo decí en una línea qué tiene que pasar para que ocurra, qué tan probable es en el uso previsto y qué daño causa. Lo raro se anota, salvo que pierda datos, dinero o privacidad. Si se repiten parches, proponé un diseño más simple. ¿Qué eliminarías o postergarías? ¿El riesgo residual justifica otra ronda?");
        if (f.riesgosa(v, ...pt())) {
          listo("Por ser de riesgo alto, sumá también: en una copia temporal, nunca en la carpeta del trabajo, rompé a propósito hasta cinco cosas que importen, de a una, y mirá si las pruebas lo notan. Informá qué rompiste y qué se escapó. Borrá tu copia al terminar. Lo que se escape se anota como prueba que falta y no abre otra ronda.");
        }
      }
      break;
    }
    case "fin-delegacion": f.terminarDelegacion(c, pedir("delegacion"), o["resultado"], o["nota"]); listo("Delegación cerrada"); break;
    case "anotar": {
      const tipo = pedir("tipo");
      if (!f.esDescriptivo(tipo)) throw new Error("tipo admite hito, decision, mejora o intervencion");
      f.registrar(c, tipo, o, opcional("proyecto", "tarea", "commit"));
      listo("Anotado");
      break;
    }
    case "cuotas": for (const q of f.medir(c)) listo(`${q.proveedor}: ${q.ventanas.map((v) => `${v.etiqueta} ${v.usado ?? "desconocido"} % (${v.estado})`).join(", ")}`); break;
    case "siguiente": {
      const v = f.ver(c);
      for (const r of f.revisionesPendientes(v)) {
        listo(`${r.observada ? "OBSERVADA" : "SIN REVISAR"}: ${r.detalle} · ${r.origen}${r.observada || r.delegable ? "" : " · no se puede delegar en esta ejecución"}`);
        avisar(v, r.proyecto, r.tarea);
      }
      if (v.estado.cerrada) {
        listo(`Ejecución ${v.mandato.id} cerrada el ${v.estado.cerrada.ts}. Para trabajar hace falta otra ejecución autorizada.`);
        break;
      }
      const ahora = c.reloj();
      const etapa = fase(v.mandato, ahora);
      if (etapa === "abierta") listo(`Quedan ${Math.floor((Date.parse(v.mandato.fin) - ahora.getTime()) / 60_000)} minutos`);
      else listo(etapa === "vencida" ? "Ejecución vencida. Solo consolidar e informar." : "Margen de cierre. No empieces trabajo nuevo.");
      const abiertas = f.reconciliar(c, v);
      for (const s of abiertas) {
        avisar(v, s.proyecto, s.tarea);
        listo(`${s.estado.toUpperCase()}: ${s.proyecto}/${s.tarea}${s.aviso ? ` · ${s.aviso}` : ""}`);
      }
      for (const s of f.sinVigencia(v)) listo(`YA NO CUENTA: ${s.tareas.map((t) => `${s.proyecto}/${t}`).join(", ")} · ${s.motivo}`);
      for (const t of f.candidatas(v)) listo(`${etapa === "abierta" ? "LISTA" : "PENDIENTE"}: ${t.proyecto}/${t.id} · ${t.titulo} [${t.riesgo}]${t.antecedente ? ` · ${t.antecedente}` : ""}`);
      break;
    }
    case "retomar": { const v = f.ver(c); listo(JSON.stringify({ problemas: [...v.problemas, ...(await f.auditar(c, v))], abiertas: f.reconciliar(c, v) }, null, 2)); break; }
    case "estado": {
      const v = f.ver(c);
      listo(JSON.stringify({ ejecucion: v.mandato.id, fin: v.mandato.fin, cerrada: v.estado.cerrada?.ts ?? null, problemas: v.problemas, tareas: [...v.estado.tareas.values()], sesiones: [...v.estado.sesiones.values()], delegaciones: [...v.estado.delegaciones.values()] }, null, 2));
      break;
    }
    case "informe": {
      const archivo = resolve(pedir("archivo"));
      const v = f.ver(c);
      writeFileSync(archivo, actualizarInforme(existsSync(archivo) ? readFileSync(archivo, "utf8") : "", { ...v, problemas: [...v.problemas, ...(await f.auditar(c, v))] }));
      listo(`Informe actualizado en ${archivo}`);
      break;
    }
    case "fin-sesion": f.terminarSesion(c, o["motivo"]); listo("Sesión terminada"); break;
    case "fin-ejecucion": f.cerrarEjecucion(c, o["motivo"]); listo("Ejecución cerrada"); break;
    default: throw new Error(`Orden desconocida: ${orden}\n${AYUDA}`);
  }
}

// Anotar un hilo no necesita ejecución ni sesión, y nunca falla hacia afuera: quien trabaja tiene que poder seguir.
if (process.argv[2] === "hilo") console.log(ordenHilo(process.argv.slice(3), raiz));
else principal().catch((e: unknown) => { console.error(e instanceof Error ? e.message : String(e)); process.exitCode = 1; });
