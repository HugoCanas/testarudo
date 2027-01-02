// vistazo.mjs e informe.mjs contra vistazo/. Mirar la web con el navegador no se compara aquí (vistazo/prueba.mjs): solo lo que piensa, con datos inventados.
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pintaVistazo } from '../../informe.mjs';
import { VE } from '../../juzga.mjs';
import { aQuien, compara } from '../../vistazo.mjs';
import { TEXTOS } from '../azar.mjs';
import { enIdioma } from '../otro_idioma.mjs';
import { deTanda, enteras } from '../tandas.mjs';

const enLista = (f) => async (lista) => { const r = []; for (const x of lista) try { r.push(enteras(await f(...x))); } catch (e) { r.push({ fallo: e.message }); } return r; };
let carpeta;
async function pinta(j) {
  carpeta ??= mkdtempSync(join(tmpdir(), 'vistazo-casos-'));
  const en = (f) => join(carpeta, f), lee = (f) => { try { return readFileSync(en(f), 'utf8'); } catch { return undefined; } };
  rmSync(en('para-tu-ia.txt'), { force: true });
  writeFileSync(en('vistazo.json'), JSON.stringify(j));
  const r = await pintaVistazo(carpeta);
  return [lee('index.html'), lee('para-tu-ia.txt') ?? null, lee('vistazo.json'), r.titulo, r.rotas, r.avisos, r.nuevas, r.arregladas];
}
const SUELTAS = {
  aQuien: (u) => aQuien(u) ?? null,
  compara: (antes, ahora) => { const salen = structuredClone(ahora.salen), r = compara(antes, { ...ahora, salen }); return [salen.map((x) => !!x.nuevo), JSON.parse(JSON.stringify(r))]; },
  pinta,
};
export const suyas = Object.fromEntries(Object.entries(SUELTAS).map(([k, f]) => [k, enLista(f)]));
const enIngles = enIdioma('en', import.meta.url);
export const funciones = Object.fromEntries(Object.entries(suyas).map(([k, f]) => [k, (lista, idioma) => (idioma === 'en' ? enIngles(k, lista) : f(lista))]));

const TIPOS = Object.keys(VE), PAGINAS = ['/', '/otra', '/a-b', '/<x>', '/?q=1'];
const DONDE = ['https://www.google-analytics.com/collect', 'https://googletagmanager.com/gtm.js?id=1', 'https://connect.facebook.net/es/x.js', 'https://clarity.ms/tag', 'https://x.hotjar.com/a', 'https://fonts.googleapis.com/css', 'https://example.com/', 'https://plausible.io/js/script.js', 'https://analytics.tiktok.com/x', 'https://px.ads.linkedin.com/collect', ''];

function generador(azar) {
  const { elige, entero, uno, varias, texto } = azar;
  const quiza = (p, f) => (uno() < p ? f() : undefined), limpia = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined));
  const corto = () => elige([...PAGINAS, 'el enlace «Roto»', 'la casilla «email»', 'un botón', 'sobran 12 px', 'sobran 14 px', 'mide 10x10 px', '<img src="a">', 'Son 7 MB', texto(12), ...TEXTOS.slice(0, 20)]);
  const sale = (tipo = elige(uno() < 0.6 ? TIPOS.slice(0, 12) : TIPOS)) => limpia({
    tipo, pagina: elige(PAGINAS), quien: quiza(0.5, corto), dice: quiza(0.7, corto), regla: quiza(0.2, () => elige(['', 'aria-name', 'x'])),
    sel: quiza(0.6, () => elige(['body>a', 'input', '#x', 'a > b'])), html: quiza(0.2, () => '<a href="x">y & z</a>'),
    foto: quiza(0.3, () => ({ archivo: `${tipo}-${entero(1, 3)}.jpg`, ancho: entero(1, 900), alto: entero(1, 800) })), nuevo: quiza(0.2, () => true),
    ...(tipo === 'pesada' && uno() < 0.8 ? { pesa: entero(1, 9e9) + elige([0, 0.5]), mide: entero(1, 6000), seVe: entero(1, 800) } : {}),
  });
  const unasSalen = (n = 14) => varias(entero(0, n), () => sale());
  const paginas = () => varias(entero(1, 5), (i) => ({ url: `https://x.es${PAGINAS[i]}`, pagina: PAGINAS[i], titulo: elige(['', 'Inicio', 'Uno <dos>']) }));
  const antes = () => ({ acaba: '2026-03-01T10:00:00.000Z', tipos: uno() < 0.8 ? TIPOS : TIPOS.slice(0, entero(0, TIPOS.length)), paginas: paginas(), salen: unasSalen(), pulsados: uno() < 0.5, conAxe: uno() < 0.5 });
  const j = () => {
    const acaba = new Date(Date.UTC(entero(2025, 2028), entero(0, 11), entero(1, 28), entero(0, 23), entero(0, 59), entero(0, 59))).toISOString();
    return limpia({
      nombre: elige(['x.es', '127.0.0.1-80', 'a<b']), donde: elige(['https://x.es/', 'https://x.es/?a=1&b="2"', '']), paginas: paginas(), enlaces: elige([0, 1, 2, 57, 1234]),
      noLlegan: quiza(0.7, () => varias(elige([0, 0, 1, 2, 4]), () => elige(['https://cdn.es/a.js', 'https://c.es/<b>.css']))), sinRed: quiza(0.2, () => uno() < 0.5), salen: unasSalen(30),
      formularios: elige([0, 1, 3]), pulsados: quiza(0.3, () => uno() < 0.5), copia: uno() < 0.1, conAxe: uno() < 0.5, clave: uno() < 0.2, segundos: elige([0, 1, 5, 89, 90, 91, 150, 3600]), acaba,
      antes: quiza(0.6, () => ({ cuando: new Date(Date.parse(acaba) - elige([0, 3e4, 6e4, 36e5, 864e5, 2 * 864e5, 40 * 864e5, 800 * 864e5, entero(0, 1e9)])).toISOString(), arreglado: varias(entero(0, 7), () => limpia({ tipo: elige([...TIPOS.slice(0, 8), 'ya-no']), quien: quiza(0.5, corto), dice: quiza(0.6, corto), pagina: elige(PAGINAS) })) })),
      paraIa: quiza(0.8, () => limpia({
        lee: quiza(0.8, () => { const de = elige([0, 5, 100, entero(1, 900)]); return { de, lee: elige([0, de, entero(0, de), Math.floor(de * 0.95)]), casiNada: uno() < 0.4, faltan: varias(elige([0, 0, 2]), () => elige(['pan', '<horno>', 'niño'])) }; }),
        entra: quiza(0.9, () => ['ChatGPT', 'Claude', 'Gemini', 'Copilot', 'Perplexity'].map((ia) => limpia({ ia, contesta: uno() < 0.8, aprende: ia === 'Copilot' || ia === 'Perplexity' ? undefined : uno() < 0.5 }))),
        herramientas: quiza(0.9, () => varias(elige([0, 0, 1, 2]), () => limpia({ nombre: elige(['buscar', '<x>']), que: quiza(0.7, () => elige(['', 'Busca pan'])), formulario: quiza(0.4, () => true) }))),
        formularios: quiza(0.9, () => varias(elige([0, 1, 2]), () => ({ sel: 'form', que: elige(['Enviar', 'A & B']), codigo: '<form toolname="enviar" tooldescription="Enviar (Correo)">', faltan: varias(elige([0, 0, 2]), () => ({ sel: 'input', codigo: 'name="correo"', nombre: elige(['', 'Correo']) })), pagina: elige(PAGINAS) }))),
      })),
    });
  };
  return { sale, unasSalen, paginas, antes, j, elige, uno, entero };
}

function* sueltos(azar, cuantos) {
  const g = generador(azar);
  for (const u of DONDE) yield ['aQuien', u];
  for (let i = 0; i < cuantos; i++) {
    if (i % 4 === 0) yield ['aQuien', `${g.elige(DONDE)}${azar.texto(6)}`];
    yield ['compara', g.antes(), { salen: g.unasSalen(), paginas: g.paginas(), pulsados: g.uno() < 0.5, conAxe: g.uno() < 0.5 }];
    yield ['pinta', g.j()];
  }
}
export function* casos(azar, cuantos) {
  yield* deTanda(sueltos(azar, cuantos / 2), Object.keys(SUELTAS));
  for (const [f, lista] of deTanda(sueltos(azar, cuantos / 8), Object.keys(SUELTAS))) if (f === 'pinta') yield [f, lista, 'en'];
}
