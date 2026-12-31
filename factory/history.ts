/** Lo que dejaron las otras ejecuciones guardadas en el mismo lugar. Se lee; nunca se escribe en ellas. */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { leer, type Problema } from "./events.ts";
import { fisica } from "./git.ts";
import { analizarMandato, sellar, type Mandato } from "./mandate.ts";
import { calcular, claveTarea, type TareaViva } from "./state.ts";

export type Previa = { ejecucion: string; tarea: TareaViva; observada: boolean };
export type Historia = {
  /** Última noticia de cada tarea, con el nombre que el proyecto tiene en el mandato actual. */
  previas: Map<string, Previa>;
  /** Tareas en curso de ejecuciones que siguen vigentes. */
  ocupadas: { ejecucion: string; tarea: TareaViva }[];
  problemas: Problema[];
};

export function historia(carpeta: string, actual: Mandato, ahora: Date): Historia {
  const h: Historia = { previas: new Map(), ocupadas: [], problemas: [] };
  const nombres = new Map(Object.entries(actual.proyectos).map(([nombre, p]) => [fisica(p.ruta), nombre]));
  const lugar = dirname(carpeta);
  for (const id of existsSync(lugar) ? readdirSync(lugar) : []) {
    const archivo = join(lugar, id, "mandato.json");
    if (id === basename(carpeta) || !existsSync(archivo)) continue;
    try {
      const texto = readFileSync(archivo, "utf8");
      const mandato = analizarMandato(texto);
      const estado = calcular(leer(join(lugar, id, "eventos")).eventos);
      // Una ejecución cuyo mandato cambió no sirve como antecedente: ante la duda, el trabajo se vuelve a ofrecer.
      if (estado.abierta?.datos["sello"] !== sellar(texto)) throw new Error("el mandato no coincide con el sellado");
      const vigente = !estado.cerrada && ahora.getTime() < Date.parse(mandato.fin);
      for (const tarea of estado.tareas.values()) {
        if (vigente && tarea.estado === "en curso") h.ocupadas.push({ ejecucion: id, tarea });
        const ruta = mandato.proyectos[tarea.proyecto]?.ruta;
        const nombre = ruta && nombres.get(fisica(ruta));
        if (!nombre) continue;
        const clave = claveTarea(nombre, tarea.tarea);
        const otra = h.previas.get(clave);
        if (otra && Date.parse(otra.tarea.actualizada) >= Date.parse(tarea.actualizada)) continue;
        h.previas.set(clave, { ejecucion: id, tarea, observada: tarea.commit !== null && tarea.dictamenes.get(tarea.commit) === false });
      }
    } catch (e) {
      h.problemas.push({ archivo: `${id}/mandato.json`, linea: 0, motivo: `no se puede usar como antecedente: ${e instanceof Error ? e.message : String(e)}` });
    }
  }
  return h;
}
