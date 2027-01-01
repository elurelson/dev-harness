/** Mandato: la autorización del usuario, sellada al abrir. Editar Git, un backlog o este archivo no la amplía. */
import { createHash } from "node:crypto";
import { normalize, resolve } from "node:path";
import { esId } from "./events.ts";

export type Proyecto = { ruta: string; rama: string };
export type Delegado = { proveedor: string; modelo: string; esfuerzo: string; exigeMotivo?: boolean };
export type Mandato = {
  v: 1;
  id: string;
  objetivo: string;
  autorizacion: string;
  fin: string;
  margenCierreMin: number;
  proyectos: { [nombre: string]: Proyecto };
  objetivos: { id: string; titulo: string; proyecto: string }[];
  delegacion: Delegado[];
  limites: { intentos: number; minutosVerificador: number };
  cuotas: { [proveedor: string]: { [ventana: string]: number } };
};

export const sellar = (texto: string): string => createHash("sha256").update(texto.replaceAll("\r\n", "\n")).digest("hex");

const lleno = (v: unknown): v is string => typeof v === "string" && v.trim() !== "";
const entero = (v: unknown): v is number => Number.isInteger(v) && (v as number) > 0;

export function analizarMandato(texto: string): Mandato {
  const fallo = (motivo: string): never => { throw new Error(`Mandato inválido: ${motivo}`); };
  let m: Mandato;
  try { m = JSON.parse(texto) as Mandato; } catch { return fallo("no es JSON"); }
  if (m?.v !== 1) fallo("versión no admitida");
  if (!esId(m.id)) fallo("id");
  if (!lleno(m.objetivo)) fallo("falta objetivo");
  if (!lleno(m.autorizacion)) fallo("autorizacion debe citar al usuario");
  if (!lleno(m.fin) || !/(Z|[+-]\d\d:\d\d)$/.test(m.fin) || Number.isNaN(Date.parse(m.fin))) fallo("fin debe ser una fecha con zona horaria");
  if (!Number.isInteger(m.margenCierreMin) || m.margenCierreMin < 0) fallo("margenCierreMin");
  if (!m.proyectos || !Object.keys(m.proyectos).length) fallo("sin proyectos");
  for (const [nombre, p] of Object.entries(m.proyectos)) if (!esId(nombre) || !lleno(p?.ruta) || !lleno(p?.rama)) fallo(`proyecto ${nombre}`);
  // Una ruta relativa cambiaría de proyecto según desde dónde se corra, sin tocar el sello.
  const completa = (ruta: string): boolean => resolve(ruta) === normalize(ruta).replace(/(?<=[^\\/:])[\\/]+$/, "");
  for (const [nombre, p] of Object.entries(m.proyectos)) if (!completa(p.ruta)) fallo(`${nombre} necesita la ruta completa`);
  if (!Array.isArray(m.objetivos) || !m.objetivos.length) fallo("sin objetivos");
  const vistos = new Set<string>();
  for (const o of m.objetivos) {
    if (!esId(o?.id) || !lleno(o.titulo) || !Object.hasOwn(m.proyectos, o.proyecto)) fallo(`objetivo ${String(o?.id)}`);
    if (vistos.has(o.id)) fallo(`objetivo repetido ${o.id}`);
    vistos.add(o.id);
  }
  if (!Array.isArray(m.delegacion) || m.delegacion.some((d) => !lleno(d?.proveedor) || !lleno(d.modelo) || !lleno(d.esfuerzo))) fallo("delegacion");
  if (!entero(m.limites?.intentos) || !entero(m.limites.minutosVerificador)) fallo("limites");
  if (!m.cuotas || typeof m.cuotas !== "object" || Array.isArray(m.cuotas)) fallo("cuotas");
  for (const [proveedor, ventanas] of Object.entries(m.cuotas)) {
    if (!/^[a-zA-Z0-9_-]+$/.test(proveedor) || !ventanas || typeof ventanas !== "object" || Array.isArray(ventanas)) fallo("cuotas por proveedor");
    for (const [id, tope] of Object.entries(ventanas)) {
      if (!lleno(id) || !Number.isFinite(tope) || tope < 0 || tope > 100) fallo("cuotas exige porcentajes entre 0 y 100");
    }
  }
  return m;
}

export type Fase = "abierta" | "cierre" | "vencida";
/** En la fase de cierre no se empieza trabajo nuevo. Vencida, solo consolidar e informar. */
export function fase(m: Mandato, reloj: Date): Fase {
  const restante = Date.parse(m.fin) - reloj.getTime();
  if (restante <= 0) return "vencida";
  return restante <= m.margenCierreMin * 60_000 ? "cierre" : "abierta";
}

export function exigirAbierta(m: Mandato, reloj: Date): void {
  const actual = fase(m, reloj);
  if (actual === "vencida") throw new Error("El mandato venció. Solo queda consolidar e informar");
  if (actual === "cierre") throw new Error(`Margen de cierre: faltan menos de ${m.margenCierreMin} minutos. No se empieza trabajo nuevo`);
}

export function exigirDelegado(m: Mandato, proveedor: string, modelo: string, esfuerzo: string, motivo: string | undefined): void {
  const permitido = m.delegacion.find((d) => d.proveedor === proveedor && d.modelo === modelo && d.esfuerzo === esfuerzo);
  if (!permitido) throw new Error(`Delegación no autorizada: ${proveedor}/${modelo}/${esfuerzo}`);
  if (permitido.exigeMotivo && !lleno(motivo)) throw new Error(`${modelo} es reserva y exige un motivo`);
}
