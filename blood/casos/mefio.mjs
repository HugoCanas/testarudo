// mefio.mjs contra mefio/. Lo que abre el navegador, pregunta a la IA o a Internet no se pasa: aquí `mefio` va sin abrir, y a la IA se le hace decir lo que toque.
import { mkdirSync, mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { ORDEN } from '../../enganos.mjs';
import * as M from '../../mefio.mjs';
import { TEXTOS } from '../azar.mjs';
import { enIdioma } from '../otro_idioma.mjs';
import { patronesDe, queCumpla } from '../cumple.mjs';
import { deTanda, enteras } from '../tandas.mjs';
import { DE_DIRECCIONES, DIRECCIONES } from './dicho.mjs';
import { unaDireccion, unaPagina, unMensaje } from './enganos.mjs';

URL.canParse = (u) => { try { return Boolean(new URL(u)); } catch { return false; } }; // el de Node 22 se cansa: lo cuenta casos/direcciones.mjs
/** Una tanda. Si un caso da un error, los demás siguen. */
const enLista = (f) => async (lista) => { const r = []; for (const x of lista) try { r.push(enteras(await f(...x))); } catch (e) { r.push({ fallo: e.message }); } return r; };
const ia = () => ({ url: 'http://localhost/v1', modelo: 'x', nombre: 'La mía', casa: true, memoria: 8000 }), contesta = (j) => JSON.stringify({ choices: [{ finish_reason: 'stop', message: { content: JSON.stringify(j) } }] });
const copia = (r) => ({ titulo: '', hechos: [], abiertas: [], consejos: [], ...r });
let carpeta; const destino = () => { if (!carpeta) { carpeta = join(mkdtempSync(join(tmpdir(), 'mefio-')), 'x'); mkdirSync(carpeta); } return carpeta; };

const SUELTAS = {
  sinTi: M.sinTi,
  paraFuera: (paso) => M.paraFuera(paso),
  deEdad: (d, dominio, ahora) => M.deEdad(d, dominio, ahora),
  // `para` también, que lo cambia ella
  deLoVisto: (url, a, b) => { const l = M.deLoVisto(url, a, b); return [l, a.para]; },
  enTexto: (r) => M.enTexto(copia(r)),
  // Lo que opina y lo que se le ha preguntado
  opina: async (t, dice) => { let va; const r = await M.opina(ia(), t, { trae: async (url, cuerpo) => { va = `${url} ${JSON.stringify(enteras(cuerpo))}`; return { estado: 200, texto: dice }; } }); return [r, va]; },
  mefio: async (t, dice) => {
    const r = await M.mefio(t, { abre: false, destino: destino(), ahora: new Date(0), ...(dice && { buscaIa: async () => ia(), trae: async () => ({ estado: 200, texto: dice }) }) }); return [r.enlaces, r.que, r.hechos, M.enTexto(r)];
  },
  informe: async (t, ms) => { await M.mefio(t, { abre: false, destino: destino(), ahora: new Date(ms) }); return readFileSync(join(destino(), 'index.html'), 'utf8'); },
};
/** Las de mefio.mjs en el idioma en el que se haya arrancado: las usa el hilo de otro_idioma.mjs. */
export const suyas = Object.fromEntries(Object.entries(SUELTAS).map(([k, f]) => [k, enLista(f)]));
const enIngles = enIdioma('en', import.meta.url);
export const funciones = Object.fromEntries(Object.entries(suyas).map(([k, f]) => [k, (lista, idioma) => (idioma === 'en' ? enIngles(k, lista) : f(lista))]));

/** Las direcciones que Node y Blood no leen igual: están explicadas en casos/dicho.mjs. */
export const conocidas = [
  ...DE_DIRECCIONES.map(({ porque, es }) => ({ porque, es: (f, [lista]) => ['sinTi', 'paraFuera'].includes(f) && lista.some(([u]) => typeof u === 'string' && es(u)) })),
];

const PATRONES = patronesDe('mefio.mjs'), PERMITIR = PATRONES.find((r) => r.source.startsWith('(pulsa')), MALOS = PATRONES.find((r) => r.source.includes('msix'));
const MOTIVOS = ['pide dinero por algo que no se ha visto', 'pide una contraseña, un código o la tarjeta', 'dice ser alguien y no se puede comprobar', 'pide que se guarde en secreto', 'promete algo demasiado bueno', 'cambia la cuenta donde se paga', 'ninguno: es un mensaje normal', 'otra cosa', ''];
const CORREOS = ['ana.ruiz@gmail.com', 'ana.ruiz%40gmail.com', 'a@b.es', 'José@correo.es', 'ana+x@a-b.co.uk', 'ana@localhost', 'a_b%40c.d.e', 'persona@example.com', '@x.com', 'x%2540y.com'];
const IDS = ['lleva', 'imita', 'pasa', 'delante', 'suya', 'inventado', 'edad', 'pega', 'ia', 'avisos'];
const HOSTS = ['a.top', 'www.a.top', 'b.a.top', 'bbva.es', 'www.bbva.es', 'correos-envio.top', 'play.google.com', 'apps.apple.com', 'google-analytics.com', 'connect.facebook.net', '127.0.0.1', 'localhost', '192.168.1.1', 'router.lan', 'paypa1.com', 'a.github.io'];

function unCorreo(azar) {
  const { elige, entero, uno, texto } = azar, c = elige(CORREOS), x = uno();
  if (x < 0.45) return c;
  const b = Buffer.from(x < 0.8 ? c : `${texto(5)}${c}${texto(3)}`), t = b.toString(elige(['base64', 'base64', 'base64url']));
  return elige([t, t.replace(/=+$/, ''), encodeURIComponent(t), t.slice(entero(0, 2)), `${t}=`, `${t}==`]);
}
/** Un enlace con el correo de la persona dentro, o con algo que se le parece. */
function conCorreo(azar) {
  const { elige, entero, varias, texto, uno } = azar, trozo = () => { const x = uno(); return x < 0.55 ? unCorreo(azar) : x < 0.75 ? texto(4) : elige(['123456789012', 'abcdefghijklmnop', 'login', 'x', 'dXN1YXJpbw==', '-', '%20', '%C3%B1', '+', '==']); };
  const parte = (a) => varias(entero(1, 3), trozo).join(elige(a));
  return `${elige(['https://', 'http://'])}${elige(['', '', '', 'ana@', 'ana%40x.es:c@'])}${elige(['x.top', 'x.top:8080', 'tienda.es', 'español.es'])}${elige(['', '/', `/${parte(['/', '.', ''])}`])}${elige(['', '?', `?e=${parte(['&u=', '=', ''])}`, `?${parte(['?', '@'])}`])}${elige(['', '#', `#${parte(['#', '/', '?'])}`])}`;
}

/** Lo que devuelve `entra`, inventado. */
function unaEntrada(azar) {
  const { elige, entero, uno, varias, texto } = azar, quiza = (p, f) => (uno() < p ? f() : undefined);
  const url = () => (uno() < 0.8 ? `${elige(['https://', 'http://'])}${elige(HOSTS)}/${elige(['', 'x', texto(3)])}` : unaDireccion(azar)), datos = quiza(0.8, () => unaPagina(azar)); if (datos && uno() < 0.25) datos.texto = `${datos.texto} ${queCumpla(PERMITIR, azar)}`.trim(); if (datos && uno() < 0.3) { datos.titulo = ''; datos.h1 = elige(['', 'Portada', texto(80)]); }
  return { datos, final: datos ? url() : quiza(0.1, url), saltos: varias(entero(0, 3), url), descargas: varias(elige([0, 0, 0, 1, 2]), () => elige([queCumpla(MALOS, azar), `x${queCumpla(MALOS, azar)}`, 'factura.pdf', 'setup.EXE', texto(50), `${'largo'.repeat(14)}.apk`])), hosts: varias(entero(0, 4), () => elige(HOSTS)), dentro: varias(elige([0, 0, 1, 2]), () => elige(['127.0.0.1', 'localhost', '192.168.1.1', 'router.lan', '127.8.8.8'])),
    quiere: quiza(0.7, () => varias(entero(0, 3), () => elige(['avisos', 'ubicacion', 'camara']))), copia: quiza(0.7, () => varias(entero(0, 2), () => elige([queCumpla(ORDEN, azar), 'hola', '', `${queCumpla(ORDEN, azar)}${' x'.repeat(80)}`]))), estado: elige([200, 200, 200, 200, 404, 399, 400, undefined]), para: uno() < 0.2, porque: quiza(0.2, () => 'certificado') };
}
/** Para que a veces se vea una web en el móvil y otra en el ordenador, sin nada que lo estorbe. */
function sinPegas(e, azar) { e.para = false; e.estado = 200; e.datos ??= unaPagina(azar); e.final ??= 'https://a.top/'; return e; }

function* sueltos(azar, cuantos) {
  const { elige, entero, uno, varias, texto } = azar;
  for (const u of [...DIRECCIONES.filter((x) => /^https?:/i.test(x)), ...TEXTOS.filter((x) => !URL.canParse(x))]) { yield ['sinTi', u]; if (u) yield ['paraFuera', u]; }
  for (const c of CORREOS) for (const f of ['utf8', 'base64', 'base64url']) for (const u of ['https://x.top/', 'https://x.top/?e=', 'https://x.top/a#']) yield ['sinTi', u + Buffer.from(c).toString(f)];
  for (const t of TEXTOS) { yield ['mefio', t]; yield ['informe', t, 1.7e12]; }
  for (let i = 0; i < cuantos; i++) {
    yield ['sinTi', conCorreo(azar)];
    if (uno() < 0.2) yield ['paraFuera', elige(['', `${elige(['http', 'https'])}://${elige(['', '', 'ana:clave@', 'ana@', 'localhost@', '127.0.0.1:x@'])}${elige([...HOSTS, '[::1]', '10.0.0.2', '10.1', 'NAS.local.'])}${elige(['', ':8080', ':443', ':80'])}${elige(['', '/', '/x/', '/127.0.0.1'])}`])];
    const ahora = Date.UTC(entero(2024, 2030), entero(0, 11), entero(1, 28), entero(0, 23)), hace = elige([entero(0, 3), entero(28, 50), entero(30, 400), entero(300, 9000), -2]) * 864e5 + elige([0, 0, 1, -1, entero(0, 864e5)]);
    yield ['deEdad', elige([new Date(ahora - hace), new Date(ahora - hace), new Date(ahora - hace), new Date(Date.UTC(entero(1985, 2024), 0, 1) - entero(-2, 2) * 36e5), new Date(NaN), undefined]), elige(['x.top', 'bbva.es', 'españa.es', '{0}', '{1}$&', texto(4)]), ahora];
    const a = unaEntrada(azar), b = elige([undefined, unaEntrada(azar), unaEntrada(azar)]), u = elige(['https://a.top/', `https://${elige(HOSTS)}/`, unaDireccion(azar)]);
    yield ['deLoVisto', u, a, b]; if (uno() < 0.4) yield ['deLoVisto', u, sinPegas(unaEntrada(azar), azar), sinPegas(unaEntrada(azar), azar)];
    const frase = () => elige([texto(6), 'La web se hace pasar por Correos', 'straße ŉ ﬁ', '']), cita = () => elige([undefined, '', '«ya las traía»', '“y estas”', '«', '«»', '”', '»«', '«“x”»', `${elige(['«', '"', ''])}${texto(6)}${elige(['»', '”', ''])}`]);
    yield ['enTexto', { titulo: frase(), hechos: varias(entero(0, 12), () => ({ id: elige(IDS), peso: elige(['no', 'ojo', 'bien', 'dato', 'dato', 'dato']), dice: frase(), porque: frase(), cita: cita() })).filter((x) => uno() < 0.6 || x.peso === 'dato'), abiertas: varias(entero(0, 2), () => ({ para: uno() < 0.3, cae: elige([undefined, 'Esa web no contesta.']) })), sinAbrir: elige([undefined, undefined, 'No hay navegador.']), consejos: varias(entero(1, 3), frase) }];
    const t = uno() < 0.12 ? elige([unaDireccion(azar), 'bbva.es', 'localhost:8080', 'www.correos-envio.top/p?x=1', '192.168.1.1', 'x.y']) : uno() < 0.3 ? `Hola. ${texto(20)} Mañana quedamos, y trae el pan.` : unMensaje(azar), n = t.length;
    const desde = entero(0, n), j = { quiere: 'x', cita: elige([t.slice(desde, desde + entero(1, 40)), t.slice(desde, desde + 12).toUpperCase(), ` ${t.slice(desde, desde + 25)}… `, 'Dame tu contraseña', '', '¡!', undefined]), motivo: elige(MOTIVOS), es: elige(['normal', 'raro', 'engaño', 'engaño', 'engaño', 'ENGAÑO', undefined]) };
    const respuesta = uno() < 0.05 ? elige(['{}', '{"choices":[]}', contesta('hola')]) : contesta(enteras(j)), largo = uno() < 0.1 ? `${' bla'.repeat(entero(740, 752))}${t}` : t;
    yield ['opina', largo, respuesta]; yield ['mefio', t, elige([undefined, respuesta, respuesta])];
    if (i % 5 === 0) yield ['informe', t, ahora];
  }
}
/** Lo que dice algo se compara también en inglés. */
export function* casos(azar, cuantos) {
  yield* deTanda(sueltos(azar, cuantos), Object.keys(SUELTAS));
  for (const [f, lista] of deTanda(sueltos(azar, cuantos / 5), Object.keys(SUELTAS))) if (!['sinTi', 'paraFuera'].includes(f)) yield [f, lista, 'en'];
}
