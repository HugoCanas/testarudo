// paraia.mjs contra paraia/, y `vetos` de juzga.mjs, que hace falta para saber qué IA pueden entrar.
import { habla } from '../../idioma.mjs';
import { vetos } from '../../juzga.mjs';
import * as p from '../../paraia.mjs';
import { TEXTOS } from '../azar.mjs';
import { enIdioma } from '../otro_idioma.mjs';

/** Las que dicen algo a la persona. */
export const suyas = { robots: () => p.ROBOTS };
const enIngles = enIdioma('en', import.meta.url);
export const funciones = {
  vetos: (robots, quien, ruta) => vetos(robots, quien)(ruta), quienEntra: p.quienEntra, robots: (idioma) => (idioma === 'es' ? suyas.robots() : enIngles('robots')), ias: () => p.IAS,
  noLee: (html, texto) => { const r = p.noLee(html, texto); return { ...r, faltan: r.faltan.map((x) => x.toWellFormed()) }; }, // al cortar por mitad de un emoji queda media letra
  paraOfrecer: (l) => { const r = p.paraOfrecer(l); return r.map((f) => l.indexOf(f)); }, conHerramienta: p.conHerramienta,
};
const DE_FABRICA = Object.getOwnPropertyNames(Object.prototype);
export const conocidas = [{ porque: 'un &constructor; en la página, o cualquier otro nombre que JavaScript trae en todos los objetos: allí se cambia por el código de esa función (es un fallo de paraia.mjs)', es: (f, [html]) => f === 'noLee' && DE_FABRICA.some((x) => html.includes(`&${x};`)) }];

const NOMBRES = ['*', 'GPTBot', 'gptbot', 'OAI-SearchBot', 'ClaudeBot', 'Claude-User', 'Claude-SearchBot', 'Google-Extended', 'bingbot', 'PerplexityBot', 'otro', 'ÑBot'];
const RUTAS = ['/', '', '*', '/*', '/$', '$', '$$', '*$', '/a', '/a$', '/a*b$', '/*.php$', '/a/*/c', '**', '/a**b', '/$a', '/a?b=c', '/(a|b)', '/[a]', '/a.b', '/ñ', '/😀', '*a*a*a*b', '/a\u2028b', '/a # nota', '#', '/a b', '*\u2028'];
const CAMINOS = ['/', '/a', '/a/b', '/a/x/c', '/x.php', '/x.php?y', '/a?b=c', '/(a|b)', '/ñ', '/😀', '', '/a\nb', '/a\u2028b', '/$a', '/aaaaaaaab', '/a b', '/aXb', '/ab', 'a'];
const CLAVES = ['User-agent', 'user-agent', 'USER-AGENT', 'Disallow', 'Disallow', 'disallow', 'Allow', 'allow', 'Sitemap', 'Crawl-delay', 'Content-Signal', 'content-signal', 'uſer-agent', 'Dis allow', ''];
const SENALES = ['search=yes', 'ai-train=no', 'ai-train=yes', 'ai-input=no', 'ai-input=yes', 'AI-Train = NO', 'ai-train=nope', 'ai-train', '', ' '];

/** Un disfraz para las letras que no son corrientes, como los que ponen los programas. */
const disfraza = (t, { elige, uno }) => [...t].map((c) => (uno() < 0.6 ? c : elige([`&#${c.codePointAt(0)};`, `&#x${c.codePointAt(0).toString(16)};`, `&#X${c.codePointAt(0).toString(16).toUpperCase()};`, [...Array(c.length).keys()].map((i) => `\\u${c.charCodeAt(i).toString(16).padStart(4, '0')}`).join(''), [...Array(c.length).keys()].map((i) => `&#${c.charCodeAt(i)};`).join('')]))).join('');
const PALABRAS = ['panadería', 'mañana', 'hogaza', 'TIENDA', 'tienda', 'pan', 'horno', 'cañón', 'niño', 'día', '1950', 'año2026', '日本語です', '日本', '𝒜𝒜𝒜𝒜', 'İstanbul', 'straße', '٣٣٣٣', 'über', 'e\u0301xito', '😀', 'recógela', 'Mercedes', 'trabajo', 'ΑΣΣΑΣ', 'constructor'];
const SIGNOS = ['&ntilde;', '&Ntilde;', '&aacute;', '&AACUTE;', '&nbsp;', '&NBSP;', '&euro;', '&amp;', '&amp;#241;', '&quot;', '&nada;', '&;', '&#;', '&#x;', '&#xg;', '&#99999999999999;', '&#xffffffffffff;', '&#55349;', '&#56476;', '\\u0026ntilde;', '\\U00F1', '\\u00f', '\\\\u00f1', '&uml;', '&xuml;', '&ñ;', '&a_1;', '&constructor;', '&toString;', '&#0;', '&#-1;', '<b>', '</b>', '\\ud835', '\\udc9c', '\\ud835&#56476;'];

export function* casos(a, cuantos) {
  const { elige, entero, texto, varias, uno } = a, aveces = (n, o) => (uno() < n ? o() : {});
  yield ['ias']; yield ['robots', 'es']; yield ['robots', 'en']; yield ['quienEntra', '']; for (const i of ['es', 'en']) yield ['quienEntra', habla(i).IDIOMA === 'es' ? p.ROBOTS : p.ROBOTS.replaceAll('\n', '\r\n')];
  for (const r of RUTAS) for (const c of CAMINOS) yield ['vetos', `User-agent: *\nDisallow: ${r}`, 'x', c];
  const linea = () => { const k = elige(CLAVES); return `${elige(['', '', '', ' ', '\t', '\ufeff'])}${k}${elige([':', ':', ': ', ': ', ' : ', ':\u00a0', ' ', '::'])}${/agent/i.test(k) ? elige(NOMBRES) : /signal/i.test(k) ? varias(entero(1, 3), () => elige(SENALES)).join(',') : elige([...RUTAS, '/', '/', '/'])}${elige(['', '', '', ' ', '# nota', ' # nota: x', '\r'])}`; };
  for (let i = 0; i < cuantos; i++) {
    const robots = varias(entero(0, 12), () => elige([linea, linea, linea, linea, () => '', () => texto(4)])()).join(elige(['\n', '\n', '\n', '\r\n', '\r', '\u2028']));
    yield ['quienEntra', robots]; yield ['vetos', robots, elige(NOMBRES), elige(CAMINOS)];
  }
  const frase = () => varias(entero(0, 9), () => elige(PALABRAS)).join(elige([' ', ' ', ', ', '  ', '-', '_', '']));
  for (const x of TEXTOS) { yield ['noLee', x, x]; yield ['noLee', '', `${x} una palabra larga`]; }
  for (const x of SIGNOS) yield ['noLee', `ca${x}on pa${x}`, 'cañon cannon paño canon'];
  for (let i = 0; i < cuantos; i++) {
    const l = varias(entero(0, 8), () => (uno() < 0.8 ? frase() : texto(30))), visto = l.join(elige(['\n', '\n', '\n\n', '\r\n']));
    yield ['noLee', `${disfraza(l.filter(() => uno() < 0.6).join(elige([' ', '<br>', '\n'])), a)}${varias(entero(0, 3), () => elige(SIGNOS)).join('')}`, visto];
  }
  // Un texto largo: la frase que se corta y la página que llega casi vacía
  for (let i = 0; i < cuantos / 10; i++) yield ['noLee', frase(), varias(entero(25, 60), (k) => `palabra${k}${elige([' ', ' ', '\n', ' 😀'])}`).join('')];
  const ROTULOS = ['Nombre *', 'Correo:', 'Correo "del trabajo"', 'Número de la tarjeta', 'CVC', 'cvv2', 'el cvv.', 'ñcvc', 'Card number', 'card😀num', 'cardñnum', 'card\nnum', 'cardnum', 'Teléfono * : *', '  ', '', '*', '日本', 'De la tienda a tu casa hoy mismo', 'the a de la', 'a-b_c&<d>', '-x-', 'El niño', '\u00a0*'];
  const campo = () => ({ sel: `#${entero(1, 9)}`, nombre: uno() < 0.8 ? elige(ROTULOS) : texto(6), tipo: elige(['text', 'text', 'text', 'text', 'email', 'radio', 'password']), ...aveces(0.7, () => ({ auto: elige(['', '', '', 'name', 'cc-number', 'CC-csc', 'x cc-']) })), ...aveces(0.4, () => ({ grupo: elige(['a', 'b', 1]) })), ...aveces(0.5, () => ({ llave: elige(['nombre', '']) })) });
  const formulario = (n = 4) => ({ sel: '#f', ...aveces(0.9, () => ({ va: elige(['/x', '', null]) })), titulo: uno() < 0.7 ? elige([...ROTULOS, 'Pide tu cita', 'Reservar un libro en la tienda de la plaza']) : texto(6), boton: { dice: uno() < 0.8 ? elige(['Confirmar', 'Buscar', '']) : texto(4) }, ...aveces(0.3, () => ({ busca: uno() < 0.8 })), ...aveces(0.1, () => ({ captcha: true })), campos: varias(entero(0, n), campo) });
  for (let i = 0; i < cuantos; i++) {
    yield ['conHerramienta', formulario()];
    yield ['paraOfrecer', varias(entero(1, 5), () => { const f = formulario(uno() < 0.1 ? 30 : 2); if (uno() < 0.1) f.boton = undefined; return f; })];
  }
}
