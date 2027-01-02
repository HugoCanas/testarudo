// El camino rápido de pide.mjs contra pregunta/: los precios que se escriben, los que se nombran, las citas inventadas,
// lo hallado en letra y el encargo para la IA. La búsqueda entera, con servidores de mentira, en ../halla/prueba.mjs.
import { readFileSync } from 'node:fs';
import { cifra, enTexto } from '../../pide.mjs';
import { ONCE } from '../../halla.mjs';
import { di, IDIOMA, LENGUA } from '../../idioma.mjs';
import { TEXTOS } from '../azar.mjs';

const FUENTE = readFileSync(new URL('../../pide.mjs', import.meta.url), 'utf8');
/** Lo que no se exporta se saca de pide.mjs tal cual. */
const dentro = new Function('di', 'IDIOMA', 'LENGUA', 'ONCE', 'corta', 'cifra', 'Date', `${FUENTE.slice(FUENTE.indexOf('const PRECIO ='), FUENTE.indexOf('/** Lo hallado, en letra'))}${FUENTE.slice(FUENTE.indexOf('function encargo('), FUENTE.indexOf('/** Lo que se dice mientras la IA'))}return { preciosDe, sinInventadas, encargo };`);
const corta = (t, n) => (t.length > n ? `${t.slice(0, n).trimEnd()}…` : t);
/** El encargo con la fecha que diga el caso. */
const con = (ms) => dentro(di, IDIOMA, LENGUA, ONCE, corta, cifra, class extends Date { constructor() { super(ms); } toLocaleDateString(l, o) { return super.toLocaleDateString(l, { ...o, timeZone: 'UTC' }); } });

export const funciones = {
  cifra: (precio, moneda) => cifra({ precio, moneda }),
  preciosEn: (t) => con(0).preciosDe(t),
  sinInventadas: (t, hay) => con(0).sinInventadas(t, new Set(hay)),
  enTexto: (h, enlace) => enTexto({ ...h, buscar: enlace ? h.buscar : undefined }),
  encargo: (pregunta, h, ms) => { const [a, b] = con(ms).encargo(pregunta, h); return [a.content.toWellFormed(), b.content.toWellFormed()]; }, // medio emoji al cortar: Blood pone �, como al mandarlo
};

export function* casos(e, cuantos) {
  const { elige, entero, uno, varias, texto } = e;
  const precio = () => elige([0.5, 1, 6.99, 79.9, 1299, 1299.5, 12999.99, 1234567, entero(1, 10 ** entero(1, 8)) / 100]);
  const largo = () => elige([texto(8), 'Plantilla: '.repeat(entero(1, 400)), 'El  monte\n mide 8849 metros. 😀'.repeat(entero(1, 60))]).toWellFormed();
  const hallado = () => {
    const fuentes = varias(entero(0, 8), (i) => ({ n: i + 1, titulo: elige(['Athletic Club', 'Memorias ñ', texto(5).toWellFormed()]), url: `http://s${i}.es/a`, sitio: `s${i}.es` }));
    return {
      citas: fuentes.length ? varias(entero(0, 13), () => { const f = elige(fuentes); return { n: f.n, texto: largo(), titulo: f.titulo, url: f.url, sitio: f.sitio }; }) : [],
      precios: varias(entero(0, 10), () => ({ nombre: elige(['RAM 32GB', 'x'.repeat(entero(80, 120)), texto(5).toWellFormed()]), precio: precio(), moneda: elige(['€', '$', '£']), url: `http://s${entero(0, 9)}.es/a`, sitio: 's.es' })),
      fuentes, fallos: varias(entero(0, 3), () => 'No he podido leer x.es: no'), buscar: 'https://duckduckgo.com/?q=a',
    };
  };
  const TROZOS = ['1.299,90 €', '€12.50', '12,50€', 'US$ 3', '3 US$', '7 euros', '7 euro', '9 EUR', '$1,299', '£5', '1 299,50 €', '1\u00a0299 €', '0,5 €', 'cuesta ', ' y ', '[1]', ' [2]', ' [1, 3]', '[9;1]', ' [99]', '[a]', '[ 1 ]', '[12345678901234567890]', '.', '\n', '12', '€', 'EURO', ' '];
  const dicho = () => varias(entero(0, 10), () => elige([...TROZOS, elige(TEXTOS)])).join('').toWellFormed();
  for (const m of ['€', '$', '£']) for (const p of [0, 0.5, 5, 999.99, 1000, 9999.99, 10000, 1234567.89]) yield ['cifra', p, m];
  for (let i = 0; i < cuantos; i++) {
    yield ['cifra', precio(), elige(['€', '$', '£'])]; yield ['preciosEn', dicho()]; yield ['sinInventadas', dicho(), varias(entero(0, 3), (k) => k + 1)];
    if (i % 4) continue;
    yield ['enTexto', hallado(), uno() < 0.5]; yield ['encargo', elige(['¿cuánto cuestan 32 GB de RAM?', 'el 11 inicial del athletic club', 'la plantilla', 'x'.repeat(500), texto(10).toWellFormed()]), hallado(), entero(0, 2e12)];
  }
}
