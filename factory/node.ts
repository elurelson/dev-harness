/** Compara el Node que van a usar los verificadores con el que pide el proyecto. */
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

type Version = readonly [number, number, number];
const antes = (a: Version, b: Version): boolean => (a[0] - b[0] || a[1] - b[1] || a[2] - b[2]) < 0;

function parte(v: Version, texto: string): boolean | null {
  if (/^[*x]?$/i.test(texto)) return true;
  const m = /^(>=|<=|>|<|=|\^|~)?v?(\d+)(?:\.(\d+|[x*]))?(?:\.(\d+|[x*]))?$/i.exec(texto);
  if (!m) return null;
  const numero = (x: string | undefined): number | null => (x === undefined || !/^\d+$/.test(x) ? null : Number(x));
  const mayor = Number(m[2]), menor = numero(m[3]), parche = menor === null ? null : numero(m[4]);
  const desde: Version = [mayor, menor ?? 0, parche ?? 0];
  // «24» abarca todo el 24, y «24.2» todo el 24.2.
  const hasta: Version = menor === null ? [mayor + 1, 0, 0] : parche === null || m[1] === "~" ? [mayor, menor + 1, 0] : [mayor, menor, parche + 1];
  switch (m[1]) {
    case ">=": return !antes(v, desde);
    case "<": return antes(v, desde);
    case ">": return !antes(v, hasta);
    case "<=": return antes(v, hasta);
    case "^": return !antes(v, desde) && v[0] === mayor;
    default: return !antes(v, desde) && antes(v, hasta);
  }
}

/** Si una versión entra en un rango de package.json. Null si el rango usa una forma que no se reconoce. */
export function cumple(version: string, rango: string): boolean | null {
  const [a = 0, b = 0, c = 0] = version.replace(/^v|-.*$/g, "").split(".").map(Number);
  const opciones = rango.split("||").map((o) => {
    const partes = o.trim().replace(/([<>=^~])\s+/g, "$1").split(/\s+/).map((p) => parte([a, b, c], p));
    return partes.includes(null) ? null : !partes.includes(false);
  });
  return opciones.includes(true) ? true : opciones.includes(null) ? null : false;
}

/** Lo que declara package.json o, si no dice nada, la versión mayor de .nvmrc o .node-version. */
function pedido(ruta: string): string | null {
  const texto = (archivo: string): string => (existsSync(join(ruta, archivo)) ? readFileSync(join(ruta, archivo), "utf8") : "");
  try {
    const declarado = (JSON.parse(texto("package.json")) as { engines?: { node?: unknown } }).engines?.node;
    if (typeof declarado === "string" && declarado.trim()) return declarado.trim();
  } catch { /* Sin package.json legible no declara nada. */ }
  return /^\s*v?(\d+)/.exec(texto(".nvmrc") || texto(".node-version"))?.[1] ?? null;
}

/** Frena solo si la versión no sirve con seguridad. Pregunta como lo haría un verificador, que puede no usar el Node de este programa. */
export function exigirNode(ruta: string): void {
  const pide = pedido(ruta);
  if (!pide) return;
  const corre = spawnSync("node --version", { cwd: ruta, shell: true, encoding: "utf8", windowsHide: true }).stdout?.trim() ?? "";
  if (/^v\d+\.\d+\.\d+/.test(corre) && cumple(corre, pide) === false) throw new Error(`El proyecto pide Node ${pide} y en esta terminal corre ${corre}. Cambiá de versión y repetí el cierre`);
}
