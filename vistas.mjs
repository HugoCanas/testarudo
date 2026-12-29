// Lo que se ve dentro del chat: la guía paso a paso, lo que está roto con su foto y el «¿Lo hago?» con sus botones. Es una página (vista.html) que el programa de la IA enseña en la conversación.
// Vale en los que entienden MCP Apps: Claude, ChatGPT, VS Code, Goose… En los demás se cuenta con palabras, como siempre.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { basename, dirname, extname, join, resolve, sep } from 'node:path';
import { guardaEn, SUYO } from './ajustes.mjs';
import { sitio } from './hoja.mjs';
import { di, FRASES, IDIOMA, LENGUA, traductor } from './idioma.mjs';
import { misGuias } from './repite.mjs';

export const EXTENSION = 'io.modelcontextprotocol/ui', MIME = 'text/html;profile=mcp-app', VISTA = 'ui://testarudo/vista.html';
/** Si el programa de la IA sabe enseñar pantallas dentro del chat. */
export const enseña = (cliente) => !!cliente?.extensions?.[EXTENSION]?.mimeTypes?.includes(MIME);
let hecha;
/** La página, en el idioma de este ordenador. */
export const vista = () => (hecha ??= readFileSync(new URL('vista.html', import.meta.url), 'utf8').replace(/\{\{(.+?)\}\}/g, (_, t) => di(t)).replace('/*DI*/', () => `const LENGUA = '${LENGUA}', di = (${traductor})(${JSON.stringify(FRASES).replaceAll('<', '\\u003c')});`).replace('lang="es"', `lang="${IDIOMA}"`));

const CLASES = ['guias', 'vistazos', 'sesiones', 'fallos', 'encargos', 'mefio'], TIPOS = { '.jpg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.pdf': 'application/pdf' };
const mayuscula = (t) => t.replace(/^\p{L}/u, (x) => x.toUpperCase()), lee = (d, f) => JSON.parse(readFileSync(join(d, f), 'utf8'));
/** Cómo se llama esa carpeta para la pantalla: «guias/pedir-cita…». Las que no están con lo demás, con su ruta entera. */
export const idDe = (d) => { const r = resolve(d), clase = basename(dirname(r)); return CLASES.includes(clase) && dirname(r) === resolve(guardaEn(clase)) ? `${clase}/${basename(r)}` : r; };
/** Una foto o un archivo de los que ha guardado Testarudo, y de ningún otro sitio. */
export async function leeDe(id, cual) {
  const [clase, nombre, ...sobra] = String(id).split('/'), d = CLASES.includes(clase) && nombre && !sobra.length && !/^\.+$|[\\]/.test(nombre) ? join(SUYO, clase, nombre) : misGuias().find((g) => g === id), f = d && resolve(d, String(cual ?? ''));
  if (!f?.startsWith(d + sep) || !existsSync(f)) throw new Error(di`Eso ya no está.`);
  return { nombre: basename(f), datos: await readFile(f), tipo: TIPOS[extname(f).toLowerCase()] ?? 'application/octet-stream' };
}

/** La guía de esa carpeta, para verla paso a paso. `haz` es si Testarudo la sabe hacer solo. */
export function vistaGuia(d, haz) {
  const g = lee(d, 'guia.json');
  return { vista: 'guia', id: idDe(d), titulo: g.titulo, que: g.que || undefined, pasos: g.escenas.flatMap((e) => e.pasos.map((x) => ({ dicho: x.dicho, foto: e.foto, caja: x.caja ?? undefined }))), final: { dicho: g.final?.dicho, foto: g.final?.foto }, pdf: readdirSync(d).find((x) => x.endsWith('.pdf')), haz: haz || undefined };
}
/** Lo que ha salido en una revisión rápida. */
export function vistaVistazo(d) {
  const v = lee(d, 'vistazo.json');
  return { vista: 'informe', id: idDe(d), titulo: v.titulo, sitio: v.donde ? sitio(v.donde) : v.nombre, cosas: (v.avisos ?? []).map((a) => ({ que: a.que, roto: !!a.roto, porque: a.porque, arreglo: a.arreglo, sitios: a.sitios.slice(0, 8).map((s) => ({ dice: mayuscula([s.quien, s.dice].filter(Boolean).join(': ')), pagina: s.pagina === '/' ? undefined : s.pagina })), fotos: a.sitios.flatMap((s) => (s.foto ? [s.foto] : [])).slice(0, 3) })) };
}
/** Si uno se puede fiar de un mensaje o de una web, con sus pruebas y qué hacer. */
export function vistaFio(d) {
  const r = lee(d, 'mefio.json'), a = r.abiertas.find((x) => x.movil || x.pc);
  return { vista: 'fio', id: idDe(d), es: r.que, titulo: r.titulo, sitio: r.enlaces[0] ? new URL(a?.final ?? r.enlaces[0]).hostname : undefined, consejos: r.consejos, cosas: r.hechos.map(({ dice, porque, cita, peso }) => ({ dice, porque: porque || undefined, cita, peso })), foto: a && (a.movil || a.pc), nota: r.sinAbrir ?? r.abiertas.find((x) => x.para || x.cae)?.cae };
}
/** Los fallos demostrados al usar una web. */
export function vistaSesion(d, titulo) {
  const s = lee(d, 'sesion.json');
  return { vista: 'informe', id: idDe(d), titulo, sitio: s.nombre, cosas: s.fallos.filter((f) => !f.descartado).map((f) => ({ que: f.titulo, roto: true, porque: di`Tendría que pasar esto: ${f.esperado}. Y pasa esto: ${f.obtenido}`, pasos: f.frases, fotos: [`${f.archivo}.png`] })) };
}
