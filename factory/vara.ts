/**
 * Nota si cambió con qué se mide un trabajo: un archivo que los comandos nombran o los scripts de package.json que terminan corriendo.
 * Arma el plan de scripts de cada comando antes y después, y los compara. No ejecuta nada ni interpreta la consola entera:
 * donde no puede saber la carpeta considera todas. Las pruebas sueltas no entran, porque cambian con el trabajo.
 */
import { posix } from "node:path";
import type { Arbol } from "./git.ts";

const LETRA = /[\p{L}\p{N}_-]/u;
/** Si un texto menciona una ruta como palabra completa. Las comillas, los «=» y las redirecciones solo separan. */
function menciona(texto: string, ruta: string): boolean {
  const buscada = ruta.toLowerCase();
  const plano = texto.toLowerCase().replaceAll("\\", "/");
  return [plano, plano.replace(/["']/g, "")].some((t) => {
    for (let i = t.indexOf(buscada); i >= 0; i = t.indexOf(buscada, i + 1)) {
      const antes = t[i - 1] ?? "", despues = t.slice(i + buscada.length, i + buscada.length + 2);
      if (!LETRA.test(antes) && antes !== "." && !LETRA.test(despues[0] ?? "") && !(despues[0] === "." && LETRA.test(despues[1] ?? ""))) return true;
    }
    return false;
  });
}
/** Node completa la extensión y el índice de una carpeta. */
function nombres(archivo: string): string[] {
  const raiz = /^(.+)\.[cm]?[jt]s$/.exec(archivo)?.[1];
  return raiz ? [archivo, raiz, ...(raiz.endsWith("/index") ? [raiz.slice(0, -6)] : [])] : [archivo];
}
const ultimo = (ruta: string): string => ruta.slice(ruta.lastIndexOf("/") + 1);

type Paquete = { carpeta: string; nombre: string; scripts: Record<string, unknown>; workspaces: string[] };
type Paquetes = Map<string, Paquete>;
function leerPaquetes(arbol: Arbol): Paquetes {
  const paquetes: Paquetes = new Map();
  for (const archivo of arbol.huellas.keys()) {
    if (!/(^|\/)package\.json$/.test(archivo)) continue;
    const carpeta = archivo.slice(0, -"/package.json".length);
    const p: Paquete = { carpeta, nombre: "", scripts: {}, workspaces: [] };
    try {
      const x = JSON.parse(arbol.leer(archivo)) as { name?: unknown; scripts?: Record<string, unknown>; workspaces?: unknown };
      const w = Array.isArray(x.workspaces) ? x.workspaces : (x.workspaces as { packages?: unknown } | undefined)?.packages;
      Object.assign(p, { nombre: typeof x.name === "string" ? x.name : "", scripts: x.scripts ?? {}, workspaces: Array.isArray(w) ? w.map(String) : [] });
    } catch { /* Ilegible: sin scripts. */ }
    if (arbol.huellas.has(pegar(carpeta, "pnpm-workspace.yaml"))) p.workspaces.push(...[...arbol.leer(pegar(carpeta, "pnpm-workspace.yaml")).matchAll(/^\s*-\s*["']?([^"'#\s]+)/gm)].map((m) => m[1]!));
    paquetes.set(carpeta.toLowerCase(), p);
  }
  return paquetes;
}
const pegar = (a: string, b: string): string => { const r = posix.join(a, b).replace(/\/$/, ""); return r === "." ? "" : r; };
/** Un patrón de carpetas como «packages/*». */
const patron = (p: string): RegExp => new RegExp(`^${p.replace(/^\.\//, "").replace(/\/$/, "").split(/(\*\*|\*)/).map((x) => (x === "**" ? ".*" : x === "*" ? "[^/]+" : x.replace(/[.+?^${}()|[\]\\]/g, "\\$&"))).join("")}$`, "i");

/** Palabras de un comando, con las comillas resueltas. Los operadores quedan como palabras propias. */
type Palabra = { texto: string; operador: boolean };
function palabras(texto: string): Palabra[] {
  const lista: Palabra[] = [];
  let actual: string | null = null;
  const cortar = (): void => { if (actual !== null) lista.push({ texto: actual, operador: false }); actual = null; };
  for (let i = 0; i < texto.length; i++) {
    const c = texto[i]!;
    const cierre = c === '"' || c === "'" ? texto.indexOf(c, i + 1) : -1;
    if (cierre > 0) { actual = (actual ?? "") + texto.slice(i + 1, cierre); i = cierre; }
    else if (/[&|;()\n]/.test(c)) {
      cortar();
      const doble = (c === "&" || c === "|") && texto[i + 1] === c;
      lista.push({ texto: doble ? c + c : c, operador: true });
      if (doble) i++;
    } else if (/\s/.test(c)) cortar();
    else actual = (actual ?? "") + (c === "\\" ? "/" : c);
  }
  cortar();
  return lista;
}

const NPM_TEST = /^(test|t|tst|it|cit|sit|install-test|install-ci-test|clean-install-test)$/;
const PROGRAMA = /^(?:.*\/)?(npm|pnpm|yarn|bun|npm-run-all2?|run-[sp]|concurrently|turbo|lerna|nx|wsrun|ultra|rush|nr)(?:-cli)?(?:\.(?:cmd|exe|ps1|js))?$/i;
/** Opciones cuyo valor no es el nombre de un script. */
const CON_VALOR = /^(--loglevel|--registry|--cache|--userconfig|--script-shell|--reporter|--omit|--include|--color|--scope|--env-file|--max-parallel|--concurrency|--workspace-concurrency)$/;
const TODAS = "*";

/** Qué scripts corre un comando, en qué paquete, siguiendo a los que llaman a otros. */
class Plan {
  /** «carpeta script» → lo que ejecuta. */
  readonly pasos = new Map<string, string>();
  readonly textos: string[] = [];
  readonly #paquetes: Paquetes;
  constructor(paquetes: Paquetes) { this.#paquetes = paquetes; }

  seguir(texto: string, carpetas: ReadonlySet<string>): void {
    this.textos.push(texto);
    const lista = palabras(texto);
    // Con subconsolas o alternativas la carpeta puede ser la de antes o la nueva. Se suman las dos.
    const dudoso = lista.some((p) => p.operador && !["&&", ";"].includes(p.texto));
    let actuales = new Set(carpetas);
    let tramo: string[] = [];
    const cerrar = (): void => {
      const [orden = "", ...resto] = tramo;
      tramo = [];
      if (/^(cd|chdir|sl|pushd|set-location|push-location)$/i.test(orden)) {
        const destino = resto.find((p) => !/^[-/]/.test(p) || p === "-") ?? "";
        const nuevas = [...actuales].map((c) => (/^[\w@.][\w@./ -]*$/.test(destino) && c !== TODAS ? pegar(c, destino) : TODAS));
        actuales = new Set(dudoso ? [...actuales, ...nuevas] : nuevas);
      } else if (/^(popd|pop-location)$/i.test(orden)) actuales = new Set([...actuales, ...carpetas]);
      else this.#correr([orden, ...resto], actuales);
    };
    for (const p of lista) if (p.operador) cerrar(); else tramo.push(p.texto);
    cerrar();
  }

  #correr(tramo: string[], carpetas: ReadonlySet<string>): void {
    // Un comando entre comillas, como en «bash -c "npm test"», se sigue como si estuviera suelto.
    for (const p of tramo) if (/\s/.test(p) && p !== tramo[0]) this.seguir(p, carpetas);
    const nodo = tramo.findIndex((p) => /^--run(=|$)/.test(p));
    if (nodo > 0 && /(^|\/)node(\.exe)?$/i.test(tramo[0]!)) { this.#usar(this.#cercanos(carpetas), tramo[nodo]!.split("=")[1] ?? tramo[nodo + 1] ?? ""); return; }
    let i = tramo.findIndex((p) => PROGRAMA.test(p));
    if (i < 0) return;
    const programa = PROGRAMA.exec(tramo[i]!)![1]!.toLowerCase();
    const fin = tramo.indexOf("--", i);
    const resto = tramo.slice(i + 1, fin < 0 ? undefined : fin);
    if (!/^(npm|pnpm|yarn|bun|nr)$/.test(programa)) {
      const sueltas = resto.filter((p) => !/^-|\s/.test(p));
      if (programa === "concurrently") for (const p of sueltas) { const s = /^(?:npm|pnpm|yarn|bun):(.+)$/.exec(p); if (s) this.#usar(this.#cercanos(carpetas), s[1]!); }
      else if (/^(npm-run-all|run-)/.test(programa)) for (const p of sueltas) this.#usar(this.#cercanos(carpetas), p);
      else for (const p of sueltas) this.#usar([...this.#paquetes.values()], p);
      return;
    }
    const sueltas: string[] = [], grupos: string[] = [];
    let otra: string | null = null, todos = false, conRaiz = false;
    const mueve = programa === "npm" ? /^(--prefix|-C)$/ : programa === "pnpm" ? /^(--dir|-C|--prefix)$/ : /^--cwd$/;
    for (let j = 0; j < resto.length; j++) {
      const [, opcion = resto[j]!, pegado] = /^(--?[\w-]+)=(.*)$/s.exec(resto[j]!) ?? [];
      const valor = (): string => pegado ?? resto[++j] ?? "";
      if (mueve.test(opcion)) otra = valor();
      else if (/^(-w|--workspace|--filter|-F)$/.test(opcion) && (programa !== "pnpm" || !/^-w$/.test(opcion))) grupos.push(valor());
      else if (/^(--workspaces|--?ws|-r|--recursive)$/.test(opcion)) todos = pegado !== "false";
      else if (/^(--include-workspace-root|-iwr)$/.test(opcion)) conRaiz = pegado !== "false";
      else if (CON_VALOR.test(opcion)) valor();
      else if (!opcion.startsWith("-") && !/\s/.test(resto[j]!)) sueltas.push(resto[j]!);
    }
    if (programa === "yarn" && sueltas[0] === "workspaces") { todos = true; sueltas.splice(0, sueltas[1] === "foreach" ? 2 : 1); }
    if (programa === "yarn" && sueltas[0] === "workspace") { sueltas.shift(); grupos.push(sueltas.shift() ?? ""); }
    if (/^(exec|x|dlx)$/.test(sueltas[0] ?? "")) { this.#correr(tramo.slice(tramo.indexOf(sueltas[0]!, i) + 1), carpetas); return; }
    const corre = sueltas.findIndex((p) => /^(run|run-script|rum|urn)$/.test(p));
    // Una opción desconocida puede traer un valor suelto. Se prefiere la primera palabra que sea un script.
    const elegir = (posibles: string[]): string | undefined => posibles.find((s) => /[*{]/.test(s) || [...this.#paquetes.values()].some((p) => Object.hasOwn(p.scripts, s))) ?? posibles[0];
    let script = corre >= 0 ? elegir(sueltas.slice(corre + 1)) : programa === "npm" ? sueltas.find((p) => /^(start|stop|restart)$/.test(p) || NPM_TEST.test(p)) : programa === "bun" && sueltas[0] === "test" ? undefined : elegir(sueltas);
    if (!script) return;
    if (corre < 0 && programa !== "yarn" && NPM_TEST.test(script)) script = "test";
    const desde = this.#cercanos(otra === null ? carpetas : new Set([...carpetas].map((c) => (c === TODAS || /[$%`~*?]|^([a-z]:)?\//i.test(otra!) ? TODAS : pegar(c, otra!)))));
    if (!todos && !grupos.length) { this.#usar(desde, script); return; }
    const miembros = desde.flatMap((p) => this.#miembros(p));
    const elegidos = todos && !grupos.length ? miembros : miembros.filter((m) => grupos.some((g) => this.#calza(m, g)));
    this.#usar(conRaiz ? [...desde, ...elegidos] : elegidos, script);
  }

  #calza({ paquete, relativa }: { paquete: Paquete; relativa: string }, grupo: string): boolean {
    const g = grupo.replace(/^\.\.\.|\.\.\.$|^\{|\}$/g, "").replace(/^\.\//, "").replace(/\/$/, "");
    return g === "." || paquete.nombre === g || relativa === g || relativa.startsWith(`${g}/`) || (/[*]/.test(g) && (patron(g).test(paquete.nombre) || patron(g).test(relativa)));
  }
  #miembros(raiz: Paquete): { paquete: Paquete; relativa: string }[] {
    const base = raiz.carpeta ? `${raiz.carpeta}/` : "";
    const adentro = [...this.#paquetes.values()].filter((p) => p !== raiz && p.carpeta.toLowerCase().startsWith(base.toLowerCase())).map((paquete) => ({ paquete, relativa: paquete.carpeta.slice(base.length) }));
    if (!raiz.workspaces.length) return adentro;
    const si = raiz.workspaces.filter((w) => !w.startsWith("!")).map(patron), no = raiz.workspaces.filter((w) => w.startsWith("!")).map((w) => patron(w.slice(1)));
    return adentro.filter(({ relativa }) => si.some((r) => r.test(relativa)) && !no.some((r) => r.test(relativa)));
  }
  /** El paquete de cada carpeta o, si no tiene, el primero hacia arriba. Con la carpeta desconocida, todos. */
  #cercanos(carpetas: ReadonlySet<string>): Paquete[] {
    const lista = new Set<Paquete>();
    for (const c of carpetas) {
      if (c === TODAS || c.startsWith("..")) { for (const p of this.#paquetes.values()) lista.add(p); continue; }
      for (let actual = c; ; actual = posix.dirname(actual).replace(/^\.$/, "")) {
        const p = this.#paquetes.get(actual.toLowerCase());
        if (p) lista.add(p);
        if (p || !actual) break;
      }
    }
    return [...lista];
  }
  #usar(donde: readonly (Paquete | { paquete: Paquete })[], cual: string): void {
    // «build:*» y «{lint,test}» nombran varios a la vez.
    const varios = /[*{]/.test(cual) ? new RegExp(`^${cual.replace(/[.+?^$()|[\]\\]/g, "\\$&").replace(/\{([^}]*)\}/g, (_, x: string) => `(${x.replaceAll(",", "|")})`).replace(/\*+/g, ".*")}$`) : null;
    for (const x of donde) {
      const p = "paquete" in x ? x.paquete : x;
      for (const nombre of varios ? Object.keys(p.scripts).filter((n) => varios.test(n)) : [cual]) {
        for (const paso of [`pre${nombre}`, nombre, `post${nombre}`]) {
          const clave = `${p.carpeta} ${paso}`;
          if (!Object.hasOwn(p.scripts, paso) || this.pasos.has(clave)) continue;
          const orden = String(p.scripts[paso]);
          this.pasos.set(clave, orden);
          this.seguir(orden, new Set([p.carpeta]));
        }
      }
    }
  }
}

function planear(comandos: readonly string[], arbol: Arbol): Plan {
  const plan = new Plan(leerPaquetes(arbol));
  for (const c of comandos) plan.seguir(c, new Set([""]));
  return plan;
}

export function cambioLaVara(comandos: readonly string[], antes: Arbol, ahora: Arbol): boolean {
  const previo = planear(comandos, antes), actual = planear(comandos, ahora);
  // Lo que se corría tiene que seguir igual. Sumar un paquete no debilita nada; sumar un paso antes o después de uno usado puede hacerlo.
  for (const [clave, orden] of previo.pasos) if (actual.pasos.get(clave) !== orden) return true;
  for (const clave of actual.pasos.keys()) {
    const dueno = clave.replace(/ (pre|post)(?=[^ ]+$)/, " ");
    if (dueno !== clave && !previo.pasos.has(clave) && previo.pasos.has(dueno)) return true;
  }
  const { textos } = previo;
  const previos = [...antes.huellas.keys()];
  const enNode = (n: string): boolean => textos.some((t) => menciona(t, "node") && (menciona(t, n) || menciona(t, ultimo(n))));
  // El nombre del archivo alcanza aunque la carpeta sea otra. Sin extensión solo cuenta si lo ejecuta node: «npm test» no acusa a cualquier test.js.
  const nombrado = (a: string): boolean => [...nombres(a), ultimo(a)].some((n) => textos.some((t) => menciona(t, n))) || nombres(ultimo(a)).some(enNode);
  if (previos.some((a) => antes.huellas.get(a) !== ahora.huellas.get(a) && nombrado(a))) return true;
  // Un archivo nuevo puede ocupar el lugar del que ya se usaba: «node check» prefiere «check» antes que «check.js».
  const reemplaza = (nuevo: string): boolean => nombres(nuevo).some((n) => enNode(n) && previos.some((p) => p !== n && nombres(p).includes(n)));
  return [...ahora.huellas.keys()].some((a) => !antes.huellas.has(a) && reemplaza(a));
}
