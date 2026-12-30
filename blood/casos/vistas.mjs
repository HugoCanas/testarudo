// vistas.mjs contra vistas/. Las guías y los informes son inventados, con las cosas que a veces faltan.
import { mkdirSync, rmSync, writeFileSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { SUYO } from '../../ajustes.mjs';
import { traductor } from '../../frases.mjs';
import * as v from '../../vistas.mjs';
import { TEXTOS } from '../azar.mjs';

const deja = (clase, archivo, dato, mas = []) => { const d = join(SUYO, clase, 'caso'); rmSync(d, { recursive: true, force: true }); mkdirSync(d, { recursive: true }); writeFileSync(join(d, archivo), JSON.stringify(dato)); for (const x of mas) writeFileSync(join(d, x), ''); return d; };
const PAGINA = readFileSync(new URL('../../vista.html', import.meta.url), 'utf8');
export const funciones = {
  ensena: v.enseña, idDe: v.idDe,
  leeDe: async (id, cual) => { const { nombre, datos, tipo } = await v.leeDe(id, cual); return [nombre, datos.toString('base64'), tipo]; },
  vistaGuia: (g, archivos, haz) => { const d = deja('guias', 'guia.json', g, archivos); try { return v.vistaGuia(d, haz); } finally { rmSync(d, { recursive: true }); } }, // si se quedara, saldría en las guías de leeDe
  vistaVistazo: (x) => v.vistaVistazo(deja('vistazos', 'vistazo.json', x)), vistaFio: (x) => v.vistaFio(deja('mefio', 'mefio.json', x)), vistaSesion: (x, t) => v.vistaSesion(deja('sesiones', 'sesion.json', x), t),
  vista: () => v.vista(),
};

const UI = 'io.modelcontextprotocol/ui', MIME = 'text/html;profile=mcp-app';
/** Los archivos que lee leeDe. Se hacen al empezar, que Blood contesta antes que JavaScript. */
function prepara() {
  const d = join(SUYO, 'vistazos', 'uno'), fuera = join(SUYO, 'mis-guias', 'pan'); mkdirSync(join(d, 'dentro'), { recursive: true }); mkdirSync(join(SUYO, 'guias', 'g'), { recursive: true }); mkdirSync(fuera, { recursive: true });
  for (const x of ['a.jpg', 'B.PNG', 'c.webp', 'd.pdf', 'sin-tipo', '.jpg', 'ñ é.png', 'dentro/e.png']) writeFileSync(join(d, x), Buffer.from([0, 255, 10, x.length]));
  writeFileSync(join(SUYO, 'secreto.txt'), 'no'); writeFileSync(join(SUYO, 'guias', 'g', 'guia.json'), '{}');
  return [join(SUYO, 'guias', 'g')];
}
export function* casos({ elige, entero, texto, varias, uno }, cuantos) {
  const guias = prepara(), t = (n = 6) => texto(n).toWellFormed(), quiza = (x) => (uno() < 0.6 ? x : elige([undefined, null, '', x])), sin = (o) => Object.fromEntries(Object.entries(o).filter(([, x]) => x !== undefined));
  yield ['vista', PAGINA, String(traductor)];
  for (const x of [undefined, null, {}, { extensions: null }, { extensions: { [UI]: {} } }, { extensions: { [UI]: { mimeTypes: [MIME] } } }, { extensions: { [UI]: { mimeTypes: ['a', MIME] } } }, { extensions: { [UI]: { mimeTypes: ['a'] } } }, { extensions: { [UI]: { mimeTypes: `x${MIME}` } } }, { extensions: { [UI]: { mimeTypes: [] } } }, { extensions: { otra: { mimeTypes: [MIME] } } }]) yield ['ensena', x];
  const CLASES = ['guias', 'vistazos', 'sesiones', 'fallos', 'encargos', 'mefio', 'otra', '..', 'constructor'];
  for (const c of CLASES) for (const x of ['uno', 'uno/', 'uno/..', '../uno', 'uno/dos', '', '.', 'é 😀']) { yield ['idDe', join(SUYO, c, x)]; yield ['idDe', `${SUYO}/${c}//${x}`]; yield ['idDe', `/otro/${c}/${x}`]; }
  const IDS = ['vistazos/uno', 'vistazos/', 'vistazos/..', 'vistazos/.', 'vistazos/...', 'vistazos/../vistazos/uno', 'vistazos/uno/', 'vistazos/uno/dentro', 'vistazos\\uno', 'vistazos/..\\uno', 'vistazos/no-esta', 'otra/uno', '', '/', '/etc', guias[0], `${guias[0]}/`, `${guias[0]}/..`, 'guias/g', '__proto__/x', 'constructor/uno'];
  const CUALES = ['a.jpg', 'B.PNG', 'c.webp', 'd.pdf', 'sin-tipo', '.jpg', 'ñ é.png', 'dentro/e.png', 'dentro', '', '.', '..', '../uno/a.jpg', '../../secreto.txt', '/etc/passwd', './a.jpg', 'dentro/../a.jpg', 'a.jpg/', 'no.jpg', 'guia.json', '%2e%2e/secreto.txt', '..\\..\\secreto.txt', 'a.jpg\0'];
  for (const i of IDS) for (const c of CUALES) yield ['leeDe', i, c, guias];
  const paso = () => sin({ dicho: quiza(t()), caja: quiza({ x: entero(0, 9), y: uno(), w: 10, h: 2.5 }), paso: {} }), pagina = () => quiza(elige(['/', '/pan', t()])), direccion = () => elige(['https://www.ejemplo.es/pan%20rico/', 'http://localhost:5173/', 'http://127.0.0.1:80/a%C3%B1o?b', 'https://ñandú.es/%', 'mal', `https://ejemplo.es/${t(3)}`, 'https://ejemplo.es:8443', 'https://user:clave@www.www.es/%2F/x/']);
  for (let i = 0; i < cuantos; i++) {
    yield ['vistaGuia', sin({ titulo: quiza(t()), que: quiza(t()), escenas: varias(entero(0, 3), () => sin({ foto: quiza('1.jpg'), pasos: varias(entero(0, 3), paso) })), final: quiza(sin({ dicho: quiza(t()), foto: quiza('f.jpg') })) || undefined }), elige([[], ['b.pdf', 'a.pdf'], ['Z.pdf', 'a.pdf', 'é.pdf'], ['a.PDF']]), elige([true, false, undefined])];
    yield ['vistaVistazo', sin({ titulo: quiza(t()), nombre: quiza(t()), donde: quiza(direccion()), avisos: quiza(varias(entero(0, 3), () => sin({ que: t(), roto: quiza(true), porque: quiza(t()), arreglo: quiza(t()), sitios: varias(entero(0, 11), () => sin({ quien: quiza(t(2)), dice: quiza(t(3)), pagina: pagina(), foto: quiza(`${entero(1, 9)}.jpg`) })) }))) || undefined })];
    yield ['vistaFio', sin({ que: elige(['mal', 'bien', 'duda']), titulo: t(), enlaces: varias(entero(0, 2), direccion), consejos: varias(entero(0, 2), () => t()), hechos: varias(entero(0, 3), () => sin({ dice: t(), porque: quiza(t()), cita: quiza(t()), peso: entero(-3, 3), otro: 1 })), abiertas: varias(entero(0, 3), () => sin({ movil: quiza('m.jpg'), pc: quiza('p.jpg'), final: elige([undefined, null, 'https://otro.es/x', direccion()]), para: quiza(true), cae: quiza(t()) })), sinAbrir: elige([undefined, undefined, null, t(), '']) })];
    yield ['vistaSesion', sin({ nombre: quiza(t()), fallos: varias(entero(0, 3), () => sin({ titulo: quiza(t()), descartado: elige([undefined, false, true]), esperado: quiza(t()), obtenido: quiza(elige([t(), 3, true, '{0}{1}'])), frases: quiza([t(), t()]), archivo: quiza('fallo-1') })) }), t()];
  }
  for (const x of TEXTOS) yield ['vistaVistazo', { titulo: x, avisos: [{ que: x, sitios: [{ quien: x }, { dice: x, pagina: x }] }] }];
}
