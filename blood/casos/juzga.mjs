// juzga.mjs contra juzga/. Lo que dan otros programas (axe-core, el navegador) va inventado con su misma forma.
import { readFileSync } from 'node:fs';
import { EN } from '../../en.mjs';
import { traductor } from '../../frases.mjs';
import * as J from '../../juzga.mjs';
import { TEXTOS } from '../azar.mjs';
import { patronesDe, queCumpla } from '../cumple.mjs';
import { enteras } from '../tandas.mjs';
import { DE_DIRECCIONES, DIRECCIONES } from './dicho.mjs';

const di = (f) => f && traductor(f);
export const funciones = {
  VE: () => J.VE, SUELTAS: () => J.SUELTAS, sinTitulo: J.sinTitulo, secretos: J.secretos, deCasa: J.deCasa, NO_TOCAR: (t) => J.NO_TOCAR.test(t),
  deAxe: (r, n, q, f) => enteras(J.deAxe(r, { any: n.contraste ? [{ data: n.contraste }] : [], target: n.anidado ? [['x', n.sel]] : [n.sel] }, q && [q.quien, q.html], di(f))),
  deLoLeido: (x, f) => { const pesos = new Map(x.imagenes.filter((y) => y.pesa !== undefined).map((y) => [y.src, y.pesa])); return enteras(J.deLoLeido(x, { corto: (u) => u.toUpperCase(), pesa: (u) => pesos.get(u), di: di(f) })); },
  deSiMisma: (x, donde, hoy, f) => enteras(J.deSiMisma(x, { ...donde, hoy, di: di(f) })),
  nombra: (t, f) => J.nombra(t, di(f)),
  vetos: (t, quien, rutas) => rutas.map((r) => J.vetos(t, quien)(r)),
};
export const conocidas = DE_DIRECCIONES.map(({ porque, es }) => ({ porque, es: (f, [u]) => f === 'deCasa' && es(u) }));

const FUENTE = readFileSync(new URL('../../juzga.mjs', import.meta.url), 'utf8');
const INGLES = Object.fromEntries(Object.entries(EN).filter(([k]) => J.SUELTAS.includes(k) || k.split(/\{\d\}/).every((x) => FUENTE.includes(x))));
const PATRONES = patronesDe('juzga.mjs'), DE_CLAVE = PATRONES.filter((r) => /^(\\b(sk-|\(\?:ghp|AKIA|\[sr\]k|eyJ)|-----)/.test(r.source)), TITULO = PATRONES.find((r) => r.source.startsWith('^(vite')), TOCAR = J.NO_TOCAR;
const REGLAS = ['color-contrast', 'image-alt', 'role-img-alt', 'svg-img-alt', 'input-image-alt', 'button-name', 'link-name', 'label', 'select-name', 'input-button-name', 'aria-input-field-name', 'aria-command-name', 'aria-toggle-field-name', 'aria-progressbar-name', 'aria-meter-name', 'aria-dialog-name', 'frame-title', 'html-has-lang', 'html-lang-valid', 'document-title', 'meta-viewport', 'list', 'aria-roles', 'tabindex', ''];
const COSAS = J.SUELTAS.slice(-15), DELANTE = ['el enlace', 'el botón', 'la tabla', 'el código', 'el formulario', 'el menú', 'la foto', 'la casilla', 'la pestaña', 'el interruptor', 'la mesa', 'el', 'EL ENLACE', 'un enlace'];
const ROBOTS = ['User-agent: *', 'user-agent: GPTBot', 'USER-AGENT : gptbot # la IA', 'User-agent:', 'Disallow: /', 'Disallow:', 'Disallow: /privado/', 'Allow: /privado/foto', 'Disallow: /*.pdf$', 'Allow: /*.pdf', 'disallow : /a?b=(1)', 'Disallow: /a$b', 'Allow: /a$$', 'Disallow: *', 'Disallow: /ñ/😀', 'Allow: /[x]{2}|\\d^', 'Sitemap: https://a.es/x.xml', '# nada', '', 'Crawl-delay: 5', 'Disallow /sin-puntos', '\tAllow:\t/tab ', 'Disallow: /privado/foto\r', 'Disallow: /+.', 'otra cosa: 1: 2'];
const RUTAS = ['/', '/privado/', '/privado/a', '/privado/foto', '/privado/foto/1', '/a.pdf', '/a.pdf.html', '/a?b=(1)', '/a$b', '/a$', '/a$$', '/ñ/😀', '/[x]{2}|\\d^', '/tab', '/+.', '/xa', '', '/a\n.pdf'];

export function* casos(azar, cuantos) {
  const { elige, entero, uno, varias, texto } = azar, f = () => elige([undefined, INGLES]), quiza = (g) => (uno() < 0.7 ? g() : undefined), num = () => elige([0, 1, 26, 30, 100, 104, 105, 320, 1000.5]);
  const jwt = (r) => ['{"alg":"HS256"}', r].map((x) => Buffer.from(x).toString('base64url')).join('.') + '.0123456789abcdef';
  const DE_ROL = ['{"role":"service_role"}', '{"role":"anon"}', '{"role":"service_role","x":"ñ😀"}', '{"role":["service_role"]}', '{ "a":1, "role" : "service_role" }', '{"role":"anon","role":"service_role"}', '{"role":"service_role","role":"anon"}', 'null', '[1]', '{', '{"role":"service_role"} x', '"role"', '{"r\\u006fle":"service_role"}'].map(jwt);
  yield ['VE']; yield ['SUELTAS'];
  for (const t of [...TEXTOS, ...COSAS]) { yield ['sinTitulo', t]; yield ['secretos', t]; yield ['NO_TOCAR', t]; for (const g of [undefined, INGLES]) yield ['nombra', t, g]; yield ['vetos', t, '*', RUTAS]; }
  for (const u of [...DIRECCIONES, 'http://localhost', 'http://localhost:5173/x', 'https://127.0.0.1/', 'http://127.1/', 'http://[::1]:80/', 'http://[0:0::1]/', 'http://localhost.es/', 'http://LOCALHOST', 'http://0x7f.1']) yield ['deCasa', u];
  for (const t of DE_ROL) yield ['secretos', `x ${t}`];
  for (let i = 0; i < cuantos; i++) {
    yield ['sinTitulo', elige([() => queCumpla(TITULO, azar), () => `${queCumpla(TITULO, azar)}x`, () => texto(4)])()];
    yield ['NO_TOCAR', elige([() => `https://a.es/${queCumpla(TOCAR, azar)}`, () => texto(6)])()];
    yield ['secretos', varias(entero(1, 5), () => elige([() => queCumpla(elige(DE_CLAVE), azar), () => elige(DE_ROL), () => elige(DE_ROL).slice(0, entero(10, 60)) + '.aaaaaaaaaaaa', () => `sk-${varias(entero(18, 24), () => elige([...'aB1-_'])).join('')}`, () => texto(5)])()).join(elige([' ', '', '"', '\n']))];
    yield ['nombra', elige([() => `${elige(DELANTE)} «${texto(5)}»`, () => `«${texto(5)}»`, () => `una caja <${texto(4)}>`, () => elige(COSAS), () => `${elige(DELANTE)} «${texto(3)}`, () => texto(6)])(), f()];
    const c = elige([undefined, null, { contrastRatio: elige([1, 2.31, 4.04, 4.05, 4.4, 2.69, 2.7, 21]), expectedContrastRatio: elige(['4.5:1', '3:1', '7:1', '']) }]);
    yield ['deAxe', { id: elige([...REGLAS, 'color-contrast', 'color-contrast']), impact: elige(['critical', 'serious', 'serious', 'moderate', 'minor', null]), help: texto(5) }, { contraste: c ?? undefined, sel: elige(['html', 'html > a', '#a', 'body>p', '']), anidado: uno() < 0.2 }, quiza(() => ({ quien: elige(['', 'el botón «Ir»', undefined]), html: elige(['<a>', undefined]) })), f()];
    const src = () => elige(['data:image/png;base64,AA', 'blob:https://a.es/1', 'https://a.es/foto-muy-larga-de-verdad.png', `/${texto(4)}`, 'data', '/b.png']);
    const vistas = new Map(), pesa = (s) => { if (!vistas.has(s)) vistas.set(s, elige([undefined, 0, 4e5, 400001, 2e6])); return vistas.get(s); };
    yield ['deLoLeido', { sueltos: varias(entero(0, 2), () => ({ texto: texto(4), sel: quiza(() => '#a') })), faltas: varias(entero(0, 2), () => ({ mal: texto(2), bien: texto(2), sel: quiza(() => '#b') })), imagenes: varias(entero(0, 3), () => { const s = src(); return { src: s, rota: uno() < 0.4, seVe: elige([0, 100, 320, 33.3]), mide: elige([0, 240, 241, 768, 4000]), pesa: pesa(s), sel: quiza(() => '#c') }; }) }, f()];
    const hoy = new Date(entero(2000, 2030), entero(0, 11), entero(1, 28), entero(0, 23));
    yield ['deSiMisma', { titulo: elige(['', 'Vite + React', 'Mi tienda', texto(3)]), lengua: elige(['', 'es', 'es-ES', 'EN', 'en-US', 'fr', 'ES_x']), descripcion: elige(['', 'x']), foto: elige(['', 'x']), icono: elige(['', '/vite.svg', 'https://a.es/vite.svg', '/vite.svg?1', 'vite.svg']), movil: uno() < 0.5, raro: uno() < 0.5, noindex: uno() < 0.5, es: num(), en: num(), anio: elige([undefined, 0, hoy.getFullYear(), hoy.getFullYear() - 1, hoy.getFullYear() - 2, 2015]) }, { casera: uno() < 0.5, portada: uno() < 0.7 }, hoy, f()];
    yield ['vetos', varias(entero(0, 9), () => (uno() < 0.9 ? elige(ROBOTS) : `${elige(['Disallow: /', 'Allow: ', 'User-agent: '])}${texto(4)}`)).join('\n'), elige(['*', '*', 'GPTBot', 'gptbot', 'Otro', 'constructor']), [...RUTAS, `/${texto(4)}`]];
  }
}
