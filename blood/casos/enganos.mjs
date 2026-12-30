// enganos.mjs contra enganos/. Lo que se mete en la página (`mirada`, `relojes` y `prisas`) no se puede pasar. Todo se compara en español y en inglés, con las frases de en.mjs.
import { readFileSync } from 'node:fs';
import { EN } from '../../en.mjs';
import * as E from '../../enganos.mjs';
import { traductor } from '../../frases.mjs';
import { TEXTOS } from '../azar.mjs';
import { patronesDe, queCumpla } from '../cumple.mjs';
import { deTanda, enteras } from '../tandas.mjs';
import { DE_DIRECCIONES, DIRECCIONES } from './dicho.mjs';

/** Una tanda de casos y, si es en inglés, sus frases. A `f` le llega primero el `di`. Si un caso da un error, los demás de la tanda siguen. */
const conDi = (f) => (lista, frases) => lista.map((args) => { try { return enteras(f(frases && traductor(frases), ...args)); } catch (e) { return { fallo: e.message }; } });

const SUELTAS = {
  dominioDe: (_, h) => E.dominioDe(h),
  descifra: (_, h) => E.descifra(h),
  esDentro: (_, h) => E.esDentro(h),
  deQuienEs: (_, h) => E.MARCAS.filter((m) => E.esDe(m, h)).map((m) => m.nombre),
  miraDireccion: (di, u) => E.miraDireccion(u, di),
  enlacesDe: (_, t) => E.enlacesDe(t),
  miraMensaje: (di, t) => E.miraMensaje(t, di),
  dudaDe: (_, t) => E.dudaDe(t),
  juicio: (di, l, dentro, enlace) => { const que = E.juicio(l); return [que, E.TITULO(que, di), E.consejos(l, que, di, dentro, enlace)]; },
  deUnMensaje: (di, t) => { const u = E.enlacesDe(t), l = [...E.miraMensaje(t, di), ...u.flatMap((x) => E.miraDireccion(x, di))], que = E.juicio(l); return [l, E.TITULO(que, di), E.consejos(l, que, di, false, u.length > 0)]; },
};
export const funciones = { SIN_CASA: () => E.SIN_CASA, MARCAS: () => E.MARCAS, ...Object.fromEntries(Object.entries(SUELTAS).map(([k, f]) => [k, conDi(f)])) };

/** Las direcciones que Node y Blood no leen igual: están explicadas en casos/dicho.mjs. */
export const conocidas = DE_DIRECCIONES.map(({ porque, es }) => ({ porque, es: (f, [lista]) => f === 'miraDireccion' && lista.some(([u]) => es(u)) }));

/** Las frases de este archivo en inglés: las de en.mjs que están enteras en él. */
const FUENTE = readFileSync(new URL('../../enganos.mjs', import.meta.url), 'utf8');
const INGLES = Object.fromEntries(Object.entries(EN).filter(([k]) => k.split(/\{\d\}/).every((x) => FUENTE.includes(x))));

const HONRADAS = 'https://www.bbva.es/personas https://sede.agenciatributaria.gob.es/ https://www.amazon.com.mx/ https://login.microsoftonline.com/ https://correo.ugr.es/ https://www.santanderconsumer.es/ https://ingenieria.es https://www.applesfera.com/ https://www.zarautz.eus/ https://www.españa.es/ https://steamcommunity.com/ https://www.disneylandparis.com/ https://www.cookingonline.com https://www.telegraph.co.uk/ https://hugocanas.github.io/ http://localhost:5173/ http://192.168.1.20/ https://docs.google.com/forms/x https://www.correos.es/x http://www.dropbox.com/s https://forms.gle/x https://bit.ly/3x'.split(' ');
const TRAMPAS = 'https://correos.es.paquete-id.top/pago https://correos-envio.top/ https://www.paypa1.com/ https://arnazon.es/ https://раypal.com/ https://www.bbva.es@evil.com/login https://dgt-multas.info/pagar https://microsofft.com http://185.12.33.4/correos https://rnicrosoft.com https://metamask-verify.vercel.app https://google.com.docs.google.com/ https://google.com.dropbox.com https://bbva.es.forms.gle/ https://facebok.com https://tiktokk.com https://netfiix.com https://orange-factura.com https://orange.top https://vvhatsapp.com https://el-corte-ingles.shop https://1nstagram.com https://amaz0n-soporte.com'.split(' ');
const CASAS = ['localhost', '192.168.1.1', '10.0.0.4', '172.20.0.1', '172.15.0.1', '172.32.0.1', 'router.lan', '[::1]', '[::]', '169.254.1.1', '[::ffff:c0a8:101]', '[fd00::1]', '[FE80::1]', '[2001:db8::1]', 'localhost.', 'x.localhost.', 'router.LAN.', 'example.com', 'localhost.top', '8.8.8.8', 'fdroid.org', '10.pagos.top', '127.0.0.1.pagos.top', 'local.es', '0.0.0.0', 'nas.local\n', '١٠.0.0.1'];
const CIFRADAS = ['xn--pypal-4ve.com', 'xn--80ak6aa92e.com', 'xn--mnchen-3ya.de', 'xn--a', 'xn--', 'xn---', 'xn--a-', 'xn---a', 'XN--PYPAL-4VE', 'xn--99999999', 'xn--zzzzzzzzzzzz', 'a.xn--é.b', 'xn--ls8h.la', 'xn--maana-pta.es', 'xn--0ca24w', 'xn--fiqs8s', 'xn--mgbaam7a8h', 'xn--1b2b3c4d5e6f7g', 'xn--fzc2c9e2c'];
const FINALES = ['.com', '.es', '.top', '.shop', '.info', '.com.es', '.co.uk', '.com.mx', '.gob.es', '.github.io', '.vercel.app', '.my.canva.site', '.typeform.com', '.sharepoint.com', '.de', '.xyz', '.online', '.com.', ''];
const PEGADOS = ['pago', 'envio', 'login', 'soporte', 'clientes', 'www', 'verify', 'multa', 'x', 'seguro', 'españa', 'news', '1', 'id'];
const CAMBIOS = { a: ['а', '4', 'á', 'α'], e: ['3', 'е', 'é', 'ε'], i: ['1', 'l', 'í', 'ı', 'і'], l: ['1', 'i', 'ł', 'ӏ'], o: ['0', 'о', 'ö', 'օ'], m: ['rn', 'nn'], w: ['vv'], s: ['5', 'ѕ'], t: ['7', 'т'], b: ['8'], n: ['ո', 'ñ'], p: ['р'], g: ['ɡ', 'q'], c: ['с', 'ç'] };

/** El nombre de una marca, como lo escriben los que se hacen pasar por ella. */
function disfrazada({ elige, entero, uno }) {
  const m = elige(E.MARCAS), l = [...elige(m.alias).replaceAll(' ', elige(['', '-', '.']))];
  for (let n = entero(0, 2); n > 0; n--) {
    const i = entero(0, l.length - 1), x = uno();
    if (x < 0.5) l[i] = elige(CAMBIOS[l[i]] ?? [l[i]]); else if (x < 0.65) l.splice(i, 1); else if (x < 0.8) l.splice(i, 0, l[i]); else if (i) [l[i], l[i - 1]] = [l[i - 1], l[i]];
  }
  return l.join('');
}
export function unaDireccion(azar) {
  const { elige, entero, uno, varias, texto } = azar, m = elige(E.MARCAS), x = uno();
  const nombre = x < 0.15 ? elige(m.dominios) : x < 0.25 ? `${elige(['www', 'a.b', 'secure-login'])}.${elige(m.dominios)}` : x < 0.35 ? `${elige(m.dominios)}.${elige(PEGADOS)}${elige(FINALES)}` : x < 0.42 ? `${elige(m.dominios).split('.')[0]}${elige(FINALES)}` : x < 0.5 ? varias(4, () => entero(0, 260)).join('.') : `${[...varias(entero(0, 2), () => elige(PEGADOS)), disfrazada(azar), ...varias(entero(0, 1), () => elige(PEGADOS))].join(elige(['-', '.']))}${elige(FINALES)}`;
  return `${elige(['https://', 'https://', 'http://'])}${elige(['', '', '', '', 'www.', 'ana@', 'bbva.es:x@'])}${nombre}${elige(['', '', ':8080'])}/${elige(['', texto(4), 'pago?id=8'])}`;
}
const suHost = (u) => { try { return new URL(u).hostname; } catch { return u; } };

/** Los mensajes de mefio.test.mjs: están escritos allí uno a uno, y aquí se buscan. */
const MENSAJES = [...readFileSync(new URL('../../mefio.test.mjs', import.meta.url), 'utf8').matchAll(/'((?:[^'\\\n]|\\.)*)'/g)].map((m) => m[1]).filter((x) => x.length > 25);
const PATRONES = patronesDe('enganos.mjs'), CONTESTA = PATRONES.find((r) => r.source.includes('env[ií][ae]')), PREGUNTAS = ['¿Me puedo fiar?', '¿es una estafa?', '¿Esto es verdad?', 'is this a scam?', 'crees que esto es seguro', '¿Me fío de esta web?', 'mira si me puedo fiar de este mensaje:', 'es real?', 'avísame cuando', 'busca', '¿huele a timo?', 'No sé si fiarme'];
const RELLENOS = ['urgente', 'pague hoy mismo', 'https://correos-envio.top/p', 'hxxps://otra[.]xyz', 'www.bbva.es', '600 000 000', '+34 612 345 678', 'nunca', 'no', 'jamás le', 'never', 'don’t ever', 'ana@example.com', '😀', 'tu banco', 'Hola mamá,', '1,99 €', 'gob.es', 'bizum', 'BBVA:', 'la tarjeta', 'por favor'];
/** Un mensaje con trozos que cumplen las señales del detector, y otros que no vienen a cuento. */
export function unMensaje(azar) {
  const { elige, entero, uno, varias, texto } = azar;
  if (uno() < 0.4) { const i = entero(0, PATRONES.length - 3); return [...PATRONES.slice(i, i + entero(2, 3)).map((r) => queCumpla(r, azar)), elige(RELLENOS), elige(['', 'https://a.top/', '600 123 456'])].join(elige([' ', '. '])); } // las señales de una misma estafa van seguidas en el código
  return varias(entero(1, 6), () => { const x = uno(); return x < 0.6 ? queCumpla(elige(PATRONES), azar) : x < 0.85 ? elige(RELLENOS) : x < 0.93 ? elige(MENSAJES) : texto(6); }).join(elige([' ', ' ', '. ', '\n', ', ']));
}
const DE_HOST = ['dominioDe', 'descifra', 'deQuienEs', 'esDentro'], DE_MENSAJES = ['enlacesDe', 'miraMensaje', 'dudaDe', 'deUnMensaje'];
const IDS = ['lleva', 'imita', 'numeros', 'nadie', 'manda', 'nueva', 'descarga', 'disfraz', 'casa', 'avisos', 'cualquiera', 'pide', 'pasa', 'ia', 'pega', 'gratis', 'suya', 'prisa', 'corta', 'bizum'];

function* sueltos(azar, cuantos) {
  for (const t of [...MENSAJES, ...PREGUNTAS, ...TEXTOS, ...RELLENOS]) for (const f of DE_MENSAJES) yield [f, t];
  for (const t of MENSAJES) for (const q of PREGUNTAS) { yield ['dudaDe', `${q} ${t}`]; yield ['dudaDe', `${t}\n${q}`]; }
  const { elige, entero, texto } = azar;
  for (const u of [...HONRADAS, ...TRAMPAS, ...DIRECCIONES, ...E.MARCAS.flatMap((m) => m.dominios.map((d) => `https://${d}/`))]) { yield ['miraDireccion', u]; for (const f of DE_HOST) yield [f, suHost(u)]; }
  for (const h of [...CASAS, ...CIFRADAS, ...TEXTOS]) for (const f of ['miraDireccion', ...DE_HOST]) yield [f, h];
  for (let i = 0; i < cuantos; i++) {
    const u = unaDireccion(azar);
    yield ['miraDireccion', u];
    yield [elige(DE_HOST), elige([suHost(u), u, texto(6, ['.', 'com', 'es', 'co', 'a', 'bbva', '1', '10', ':', '.local', 'github.io', 'É'])])];
    const t = unMensaje(azar);
    yield [elige(DE_MENSAJES), t]; yield ['miraMensaje', t];
    yield ['dudaDe', azar.varias(entero(1, 3), () => elige([elige(PREGUNTAS), elige(RELLENOS), elige(MENSAJES), queCumpla(elige(PATRONES), azar)])).join(elige([' ', '\n']))];
    yield ['miraMensaje', `${azar.varias(entero(1, 4), () => elige(['no', 'nunca', 'never', 'no me', 'dudé', 'a', 'don’t', 'Jamás ', 'el', 'uno', 'te', 'le', 'yo', '.', 'not', '\n'])).join(' ')} ${queCumpla(CONTESTA, azar)}`];
    yield ['juicio', azar.varias(entero(0, 4), () => ({ id: elige(IDS), peso: elige(['no', 'ojo', 'ojo', 'dato', 'dato', 'bien', undefined]), ...(azar.uno() < 0.2 && { cuento: true }), ...(azar.uno() < 0.3 && { marca: elige(['Correos', '', 'El {0}']) }) })), elige([undefined, true, false]), elige([undefined, true, false])];
    yield ['descifra', `${elige(['', 'a.'])}xn--${texto(entero(1, 6), ['a', 'b', 'pypal', '-', '4ve', '9', 'z', '0', 'qia', 'k', '7'])}${elige(['', '.com'])}`];
  }
}
export function* casos(azar, cuantos) {
  yield ['SIN_CASA']; yield ['MARCAS'];
  for (const [f, lista] of deTanda(sueltos(azar, cuantos), Object.keys(SUELTAS))) yield azar.uno() < 0.4 ? [f, lista, INGLES] : [f, lista];
}
