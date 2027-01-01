/** Lee solo usageLimits de las cachés locales de T3. Una medida ausente o vieja es desconocida, nunca cero. La excepción es un tope alcanzado: sigue agotado hasta que renueve, aunque la caché desaparezca. */
import { existsSync, readFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

export type Ventana = { id: string; etiqueta: string; usado: number | null; renueva: string | null; estado: "disponible" | "agotada" | "renovada" | "desconocida"; /** De cuándo es, si se tomó de una medida anterior de la ejecución. */ medida?: string };
export type Cuota = { proveedor: string; medida: string | null; ventanas: Ventana[] };
const VIGENCIA_MIN = 60;

/** Lo último que la ejecución supo de una ventana. Una medida con fecha futura no dice nada. */
function ultimaConocida(anteriores: readonly Cuota[], proveedor: string, id: string, reloj: Date): (Ventana & { medida: string }) | null {
  return anteriores.filter((q) => q.proveedor === proveedor).flatMap((q) => q.ventanas.filter((w) => w.id === id && w.usado !== null).map((w) => ({ ...w, medida: w.medida ?? q.medida ?? "" })))
    .filter((w) => Date.parse(w.medida) <= reloj.getTime()).reduce<(Ventana & { medida: string }) | null>((m, w) => (m && Date.parse(m.medida) > Date.parse(w.medida) ? m : w), null);
}

export function medirCuotas(topes: { [proveedor: string]: { [ventana: string]: number } }, reloj: Date, carpeta = join(homedir(), ".t3", "caches"), anteriores: readonly Cuota[] = []): Cuota[] {
  return Object.entries(topes).map(([proveedor, ventanas]) => {
    let medida: string | null = null;
    let leidas: { id?: unknown; label?: unknown; usedPercent?: unknown; resetsAt?: unknown }[] = [];
    const archivo = join(carpeta, `${proveedor}.json`);
    if (existsSync(archivo)) {
      try {
        const uso = (JSON.parse(readFileSync(archivo, "utf8")) as { usageLimits?: { checkedAt?: unknown; windows?: unknown } }).usageLimits;
        if (typeof uso?.checkedAt === "string" && !Number.isNaN(Date.parse(uso.checkedAt))) medida = uso.checkedAt;
        if (Array.isArray(uso?.windows)) leidas = uso.windows.filter((v) => v && typeof v === "object");
      } catch { /* caché ilegible: desconocida */ }
    }
    const edad = medida === null ? Infinity : reloj.getTime() - Date.parse(medida);
    const vigente = edad >= 0 && edad <= VIGENCIA_MIN * 60_000;
    return {
      proveedor, medida,
      ventanas: Object.entries(ventanas).map(([id, tope]): Ventana => {
        const v = leidas.find((x) => x.id === id);
        const usado = typeof v?.usedPercent === "number" && v.usedPercent >= 0 && v.usedPercent <= 100 ? v.usedPercent : null;
        const renueva = typeof v?.resetsAt === "string" ? v.resetsAt : null;
        const falta = renueva === null ? NaN : Date.parse(renueva) - reloj.getTime();
        const estado = usado !== null && usado >= tope && edad >= 0 && falta > 0 ? "agotada" : !vigente || usado === null ? "desconocida"
          : falta <= 0 ? "renovada" : usado >= tope ? "agotada" : "disponible";
        // Una caché ausente, incompleta o más vieja no desmiente un tope que ya se vio alcanzado.
        const previa = ultimaConocida(anteriores, proveedor, id, reloj);
        if (previa && previa.usado! >= tope && Date.parse(previa.renueva ?? "") > reloj.getTime() && !(usado !== null && edad >= 0 && Date.parse(medida!) >= Date.parse(previa.medida))) return { ...previa, estado: "agotada" };
        return { id, etiqueta: typeof v?.label === "string" ? v.label : id, usado, renueva, estado };
      }),
    };
  });
}
