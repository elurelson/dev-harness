/** Lo que dejaron las otras ejecuciones guardadas en el mismo lugar. Se lee; nunca se escribe en ellas. */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { leer, type Problema } from "./events.ts";
import { fisica } from "./git.ts";
import { analizarMandato, sellar, type Mandato } from "./mandate.ts";
import { calcular, claveTarea, contrastar, type Dictamenes, type TareaViva } from "./state.ts";
import { salidaIntacta } from "./verify.ts";

/** Una línea a medias no quita nada: ese hecho no llegó a registrarse. Un hueco, una línea ilegible o una contradicción, sí. */
export const incompleto = (problemas: readonly Problema[]): boolean => problemas.some((p) => !/^línea truncada/.test(p.motivo));

export type Previa = { ejecucion: string; tarea: TareaViva; /** Al registro le faltan líneas o se contradice. No alcanza para dar algo por hecho. */ danada: boolean };
export type Historia = {
  /** Última noticia de cada tarea, con el nombre que el proyecto tiene en el mandato actual. */
  previas: Map<string, Previa>;
  /** Todas las veces que otra ejecución trabajó en cada tarea. */
  todas: Map<string, Previa[]>;
  /** Lo que cada ejecución dictaminó, también sobre tareas que no empezó. */
  dictamenes: Map<string, { dictamenes: Dictamenes; danada: boolean }[]>;
  /** Quién escribe en cada carpeta, en ejecuciones que siguen vigentes. */
  ocupadas: { ejecucion: string; ruta: string; quien: string }[];
  problemas: Problema[];
};

export function historia(carpeta: string, actual: Mandato, ahora: Date): Historia {
  const h: Historia = { previas: new Map(), todas: new Map(), dictamenes: new Map(), ocupadas: [], problemas: [] };
  const nombres = new Map(Object.entries(actual.proyectos).map(([nombre, p]) => [fisica(p.ruta), nombre]));
  const lugar = dirname(carpeta);
  for (const id of existsSync(lugar) ? readdirSync(lugar) : []) {
    const archivo = join(lugar, id, "mandato.json");
    if (id === basename(carpeta) || !existsSync(archivo)) continue;
    try {
      const texto = readFileSync(archivo, "utf8");
      const mandato = analizarMandato(texto);
      const { eventos, problemas } = leer(join(lugar, id, "eventos"));
      const estado = calcular(eventos);
      // Una ejecución cuyo mandato cambió no sirve como antecedente: ante la duda, el trabajo se vuelve a ofrecer. Lo que observó sigue frenando.
      const alterada = estado.abierta?.datos["sello"] !== sellar(texto);
      if (alterada) h.problemas.push({ archivo: `${id}/mandato.json`, linea: 0, motivo: "no se puede usar como antecedente: el mandato no coincide con el sellado" });
      contrastar(estado, (s) => salidaIntacta(join(lugar, id), s));
      // Un registro que se contradice vale tan poco como uno con líneas rotas.
      problemas.push(...estado.problemas);
      h.problemas.push(...problemas.map((p) => ({ ...p, archivo: `${id}/${p.archivo}` })));
      const danada = alterada || incompleto(problemas);
      const vigente = !alterada && !estado.cerrada && ahora.getTime() < Date.parse(mandato.fin);
      // Pausar una tarea no detiene a quien la implementa por encargo.
      if (vigente) for (const d of estado.delegaciones.values()) {
        const t = d.proyecto && d.tarea ? estado.tareas.get(claveTarea(d.proyecto, d.tarea)) : undefined;
        if (t && !d.terminada && d.rol === "implementación") h.ocupadas.push({ ejecucion: id, ruta: t.ruta, quien: `la delegación ${d.id}` });
      }
      const nombreActual = (proyecto: string): string | undefined => {
        const ruta = mandato.proyectos[proyecto]?.ruta;
        return ruta ? nombres.get(fisica(ruta)) : undefined;
      };
      for (const [ajena, dictamenes] of estado.dictamenes) {
        const corte = ajena.indexOf("/"), nombre = nombreActual(ajena.slice(0, corte));
        if (!nombre) continue;
        const clave = claveTarea(nombre, ajena.slice(corte + 1));
        h.dictamenes.set(clave, [...(h.dictamenes.get(clave) ?? []), { dictamenes, danada }]);
      }
      for (const tarea of estado.tareas.values()) {
        if (vigente && tarea.estado === "en curso") h.ocupadas.push({ ejecucion: id, ruta: tarea.ruta, quien: tarea.tarea });
        const nombre = nombreActual(tarea.proyecto);
        if (!nombre) continue;
        const clave = claveTarea(nombre, tarea.tarea);
        const previa: Previa = { ejecucion: id, tarea, danada };
        h.todas.set(clave, [...(h.todas.get(clave) ?? []), previa]);
        const otra = h.previas.get(clave);
        if (alterada) continue;
        if (otra && Date.parse(otra.tarea.actualizada) >= Date.parse(tarea.actualizada)) continue;
        h.previas.set(clave, previa);
      }
    } catch (e) {
      h.problemas.push({ archivo: `${id}/mandato.json`, linea: 0, motivo: `no se puede usar como antecedente: ${e instanceof Error ? e.message : String(e)}` });
    }
  }
  return h;
}
