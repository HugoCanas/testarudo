// Qué más cambia con un arreglo: abre las demás pantallas que se conocen, antes y después, y dice en cuáles se ve algo distinto. No usa la IA.
import { pide } from './ajustes.mjs';
import { cambios } from './pantalla.mjs';

const { PNG } = pide('playwright-core/lib/utilsBundle');

/** Abre cada una de esas pantallas con los pasos justos para llegar a ella y se queda con lo que se ve, entera. `zonas` son las de sesion.json. */
export async function recorre(manos, donde, zonas) {
  const { solos } = await manos.pasada(donde, []), salen = [], cola = [...zonas.entries()];
  const una = async ({ pasos }) => {
    let entera;
    const r = await manos.pasada(donde, pasos, { sabidos: pasos.length, solos, async mira(p, momento) { if (momento === 'fin') entera = await p.screenshot({ fullPage: true, animations: 'disabled', caret: 'hide' }).catch(() => undefined); } }).catch((e) => ({ hechos: [{ error: e.message }] }));
    return { texto: r.texto, pantalla: r.pantalla, pegados: r.pegados, viva: r.hechos.some((h) => h.viva), error: r.hechos.at(-1)?.error, entera };
  };
  await Promise.all([1, 2, 3].map(async () => { for (let x; (x = cola.shift());) salen[x[0]] = await una(x[1]); }));
  return salen;
}

const MARGEN = 110, ANCHO = 760, ALTO = 900; // con menos sitio alrededor no se reconoce la pantalla
/** El trozo de la foto donde hay algo distinto: [izquierda, arriba, derecha, abajo]. Nada si son la misma. */
function caja(x, y, viva) {
  const w = Math.min(x.width, y.width), h = Math.min(x.height, y.height), W = Math.max(x.width, y.width), H = Math.max(x.height, y.height);
  let n = 0, [a, b, c, d] = [w, h, 0, 0];
  for (let f = 0; f < h; f++) for (let i = 0; i < w; i++) {
    const p = (f * x.width + i) * 4, q = (f * y.width + i) * 4;
    if (Math.abs(x.data[p] - y.data[q]) + Math.abs(x.data[p + 1] - y.data[q + 1]) + Math.abs(x.data[p + 2] - y.data[q + 2]) > 24) { n++; a = Math.min(a, i); b = Math.min(b, f); c = Math.max(c, i); d = Math.max(d, f); }
  }
  if (n <= (viva ? 0.08 * w * h : 60) && H - h < 4 && W - w < 4) return; // unos puntos sueltos no se ven, y con algo en marcha la foto nunca sale igual
  if (!n) [a, b, c, d] = [0, Math.max(0, h - 200), W, H]; // solo es más larga o más corta
  const orilla = (v) => (v < MARGEN ? 0 : v); // si queda poco hasta el borde, se llega a él y no se cortan letras
  a = orilla(Math.max(0, Math.min(a - MARGEN, W - ANCHO))); b = orilla(Math.max(0, b - MARGEN)); c = Math.min(W, Math.max(c + MARGEN, a + ANCHO)); d = Math.min(H, Math.max(d + MARGEN, b + 240), b + ALTO);
  return [a, b, c, d];
}
/** Ese trozo de la foto. Donde ya no hay página, blanco. */
function trozo(foto, [a, b, c, d]) {
  const s = new PNG({ width: c - a, height: d - b }); s.data.fill(255);
  for (let f = b; f < Math.min(d, foto.height); f++) foto.data.copy(s.data, (f - b) * s.width * 4, (f * foto.width + a) * 4, (f * foto.width + Math.min(c, foto.width)) * 4);
  return PNG.sync.write(s);
}

/** Lo que se ve distinto en una pantalla, o nada: los textos que cambian, los que ahora salen pegados y el trozo de foto donde se ve, antes y ahora. */
function distinto(a, b) {
  if (a.error) return; // si antes tampoco se llegaba, no dice nada
  if (b.error) return { cambia: [], pega: [], error: b.error };
  const viva = a.viva || b.viva, sin = (t) => (viva ? t.replace(/\d[\d.,]*/g, '#') : t), cambia = sin(a.texto) === sin(b.texto) ? [] : cambios(a.pantalla, b.pantalla, true), pega = b.pegados.filter((x) => !a.pegados.includes(x));
  const [x, y] = [a, b].map((r) => (r.entera ? PNG.sync.read(r.entera) : undefined)), sitio = x && y && !a.entera.equals(b.entera) ? caja(x, y, viva) : undefined;
  return cambia.length || pega.length || sitio ? { cambia, pega, ...(sitio && { fotos: [trozo(x, sitio), trozo(y, sitio)], ancho: sitio[2] - sitio[0], alto: sitio[3] - sitio[1] }) } : undefined;
}

/** De lo que se veía `antes` a lo que se ve en `despues`, qué pantallas cambian: [{ i, cambia, pega, error, fotos }]. Las que salen distintas cada vez que se abren, porque enseñan algo al azar, no cuentan. */
export async function otras(manos, donde, zonas, antes, despues) {
  const l = zonas.flatMap((_, i) => { const d = distinto(antes[i], despues[i]); return d ? [{ i, ...d }] : []; });
  if (!l.length) return l;
  const otra = await recorre(manos, donde, l.map(({ i }) => zonas[i]));
  return l.filter(({ i, error }, k) => (error ? otra[k].error : !distinto(despues[i], otra[k])));
}
