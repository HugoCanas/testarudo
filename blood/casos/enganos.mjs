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
  esDuda: (_, t) => E.esDuda(t),
  loQuePide: (_, p) => E.loQuePide(p),
  sePresenta: (_, p) => E.sePresenta(p)?.nombre,
  letraPequena: (di, p) => E.letraPequena(p, di),
  miraPagina: (di, p, u) => E.miraPagina(p, u, di),
  ORDEN: (_, t) => E.ORDEN.test(t),
  quienMira: (di, l) => E.quienMira(l, di),
  trucos: (di, x) => E.trucos(x, di),
  juicio: (di, l, dentro, enlace) => { const que = E.juicio(l); return [que, E.TITULO(que, di), E.consejos(l, que, di, dentro, enlace)]; },
  deUnMensaje: (di, t) => { const u = E.enlacesDe(t), l = [...E.miraMensaje(t, di), ...u.flatMap((x) => E.miraDireccion(x, di))], que = E.juicio(l); return [l, E.TITULO(que, di), E.consejos(l, que, di, false, u.length > 0)]; },
};
export const funciones = { SIN_CASA: () => E.SIN_CASA, MARCAS: () => E.MARCAS, ...Object.fromEntries(Object.entries(SUELTAS).map(([k, f]) => [k, conDi(f)])) };

/** Las direcciones que Node y Blood no leen igual: están explicadas en casos/dicho.mjs. */
export const conocidas = DE_DIRECCIONES.map(({ porque, es }) => ({ porque, es: (f, [lista]) => (f === 'miraDireccion' && lista.some(([u]) => es(u))) || (f === 'miraPagina' && lista.some(([, u]) => es(u))) }));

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


/** Una página inventada, como la apunta `mirada`: con lo que piden, lo que firman y lo que cuentan las que engañan. */
export function unaPagina(azar) {
  const { elige, entero, uno, varias, texto } = azar, cumple = (l) => queCumpla(elige(l), azar), quiza = (p, x) => (uno() < p ? x() : undefined);
  const lee = () => { const x = uno(); return x < 0.45 ? cumple(DE_PAGINA) : x < 0.55 ? cumple(PATRONES) : x < 0.7 ? elige(DE_LETRAS) : x < 0.9 ? elige(RELLENOS) : texto(8); };
  const marca = () => elige(elige(E.MARCAS).alias), nombre = () => elige([marca, marca, () => `${marca()} ${elige(['oficial', 'España', 'soporte', 'área de clientes', 'x'])}`, () => elige(['Mi blog', '', 'Pago seguro']), lee])();
  const campos = varias(entero(0, 4), () => ({ tipo: elige(['text', 'text', 'password', 'email', 'tel', 'checkbox']), auto: elige(['', '', '', 'cc-number', 'cc-csc', 'one-time-code', 'tel', 'bday']), nombre: uno() < 0.8 ? cumple(DE_PEDIR) : lee(), rotulo: elige(['', 'Quiero recibir ofertas', 'Recordarme', 'Acepto que cedan mis datos', lee()]), marcada: uno() < 0.4, sel: quiza(0.7, () => `#c${entero(1, 9)}`) }));
  const p = {
    titulo: varias(entero(1, 3), nombre).join(elige([' | ', ' - ', ': ', ' · ', ' '])), sitio: uno() < 0.3 ? nombre() : '', arriba: uno() < 0.4 ? varias(entero(1, 3), nombre) : [], campos,
    formularios: varias(entero(0, 2), () => ({ va: elige(['', 'a.top', 'www.a.top', 'pagos.otra.es', 'forms.gle', 'www.bbva.es']), clave: uno() < 0.3 })),
    letras: varias(entero(0, 5), () => ({ dice: varias(entero(1, 3), lee).join(elige(['. ', ' ', '? '])), px: elige([8, 10.5, 11.5, 11.99, 12, 16, 9.4]), contraste: elige([undefined, 1.2, 3.4, 3.5, 21]), sel: quiza(0.7, () => `p:nth-child(${entero(1, 9)})`) })),
    cookies: quiza(0.4, () => varias(entero(0, 6), () => elige(['Aceptar', 'Configurar', 'Rechazar', 'Solo las necesarias', 'Más información', 'Continuar sin aceptar', lee()]))),
    legal: uno() < 0.3, contacto: uno() < 0.3, texto: varias(entero(0, 4), lee).join(elige(['\n', '. '])) + elige(['', '', '', ' bla'.repeat(500), ' bla'.repeat(1100), ' bla'.repeat(1600)]), codigo: uno() < 0.3 ? cumple([E.ORDEN]) : '', todo: varias(entero(0, 3), lee).join('\n'), copia: uno() < 0.3, dialogos: quiza(0.3, lee),
  };
  if (uno() < 0.15) { p.texto = `${queCumpla(PEGALA, azar)} ${elige(['captcha', 'I am human', 'verifica que no eres un robot', 'instalar'])} ${elige([queCumpla(E.ORDEN, azar), ''])}${elige(['', '', ' bla'.repeat(500), ' bla'.repeat(1600)])}`; }
  return p;
}
const SON = (re) => PATRONES.filter((r) => re.test(r.source)), PEGALA = SON(/^\(win\(dows/)[0];
const DE_PEDIR = SON(/cc-number|cc-csc|^password|clave de firma|seed phrase|dni\|nif|iban|\\btel|e-\?mail|direcci\[oó\]n\|address|nacimiento/), DE_PAGINA = [...SON(/renovaci|primer|permanencia|penaliza|reembolsable|iva|gastos de|premium|ced\(er|troyano|cookie|rechaz|captcha/), PEGALA, ...DE_PEDIR];
const DE_LETRAS = ['Prueba gratis 7 días. Después, 39,99 € al mes', 'La suscripción se renovará automáticamente. Puede cancelarla.', 'Tu ordenador está infectado con un virus. Llama a Microsoft: +34 900 123 456', 'Pulsa Windows + R, después Ctrl + V y Enter', 'Verifica que eres humano', 'frase de recuperación de 12 palabras', 'Precio: 10 € + IVA', 'your PC is locked, call support 1-800-555-0199', 'compartimos tus datos con terceros', 'Aviso legal'];
const DE_MIRONES = PATRONES.filter((r) => r.source.startsWith('(^|\\.)'));
const NUMEROS = [undefined, 0, 1, 2, 3, 3.5, 9, 14, 15, 20, 59, 60, 600, 899, 900, 3599, 3600, 7200, 22800, 30000, 86399, 86400, 93600, 200000];

function* sueltos(azar, cuantos) {
  for (const t of [...MENSAJES, ...PREGUNTAS, ...TEXTOS, ...RELLENOS]) for (const f of DE_MENSAJES) yield [f, t];
  for (const t of MENSAJES) for (const q of PREGUNTAS) { yield ['dudaDe', `${q} ${t}`]; yield ['dudaDe', `${t}\n${q}`]; }
  for (const q of [...PREGUNTAS, ...MENSAJES, ...TEXTOS, 'is this message a scam?', 'Is it legit', 'is that\nphishing', 'is this 😀 fraud', '¿es verdad?', '¿Es verdad esto?', '¿es verdad que llueve?', 'es seguro 2']) yield ['esDuda', q];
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
    yield ['esDuda', azar.varias(entero(1, 3), () => elige([elige(PREGUNTAS), elige(PREGUNTAS), 'este mensaje', '😀', 'is this', 'a scam', '¿¡', '7', texto(3)])).join(' ')];
    yield ['juicio', azar.varias(entero(0, 4), () => ({ id: elige(IDS), peso: elige(['no', 'ojo', 'ojo', 'dato', 'dato', 'bien', undefined]), ...(azar.uno() < 0.2 && { cuento: true }), ...(azar.uno() < 0.3 && { marca: elige(['Correos', '', 'El {0}']) }) })), elige([undefined, true, false]), elige([undefined, true, false])];
    const p = unaPagina(azar), host = elige([u, u, 'https://www.bbva.es/', 'https://a.top/x', 'http://otra.github.io/', 'https://correos.es', 'https://xn--pypal-4ve.com/']);
    yield ['miraPagina', p, host]; yield [elige(['loQuePide', 'sePresenta', 'letraPequena']), p]; yield ['letraPequena', { letras: [...p.letras, ...unaPagina(azar).letras] }];
    yield ['ORDEN', elige([() => queCumpla(E.ORDEN, azar), () => p.texto, () => p.codigo])()];
    yield ['quienMira', azar.varias(entero(0, 6), () => azar.uno() < 0.8 ? `${elige(['', 'www.', 'x'])}${queCumpla(elige(DE_MIRONES), azar).replace(/^\./, '')}${elige(['', '', '', '.es'])}` : elige(['bbva.es', '', 'cdn.net']))];
    const antes = elige(NUMEROS.slice(1)), n = () => elige(NUMEROS), cerca = (x) => (x === undefined ? undefined : x + elige([0, 0, 1, -3, 3.5, 8, -9, -20]));
    yield ['trucos', elige([undefined, {}, { cuenta: { antes, ahora: elige([cerca(antes), n()]), pasan: elige([14.9, 15, 20, 33, undefined]), manana: elige([undefined, cerca(antes), n()]), luego: elige([cerca(antes - 7200), cerca(antes - 60), n()]), mueve: elige([undefined, 7200, 60]), dice: elige(['La oferta acaba en 10:00', '', '😀']) }, numeros: azar.varias(entero(0, 3), () => { const b = n() ?? 7; return { id: elige(['viendo', 'quedan', 'vendidos', 'x']), dice: elige(['Quedan 3', '']), bajo: b, bajo2: elige([b, b, n()]), alto: elige([b, n(), 74]) }; }) }])];
    yield ['descifra', `${elige(['', 'a.'])}xn--${texto(entero(1, 6), ['a', 'b', 'pypal', '-', '4ve', '9', 'z', '0', 'qia', 'k', '7'])}${elige(['', '.com'])}`];
  }
}
export function* casos(azar, cuantos) {
  yield ['SIN_CASA']; yield ['MARCAS'];
  for (const [f, lista] of deTanda(sueltos(azar, cuantos), Object.keys(SUELTAS))) yield azar.uno() < 0.4 ? [f, lista, INGLES] : [f, lista];
}
