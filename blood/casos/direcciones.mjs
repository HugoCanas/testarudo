// direcciones.mjs contra direcciones/, y `deCasa`, que está en juzga.mjs.
import * as d from '../../direcciones.mjs';
import { TEXTOS } from '../azar.mjs';
import { enIdioma } from '../otro_idioma.mjs';

// Node 22 tiene un fallo: a partir de unas 6000 llamadas seguidas, URL.canParse dice que no a las direcciones con eñes o acentos («https://ñandú.es»). Aquí se hacen muchas más, así que se pregunta con new URL, que contesta siempre lo mismo.
URL.canParse = (u) => { try { return Boolean(new URL(u)); } catch { return false; } };

/** Las que dicen algo a la persona. */
export const suyas = { porQueNoAbre: (message) => d.porQueNoAbre({ message }) };
const enIngles = enIdioma('en', import.meta.url);
export const funciones = {
  deCasa: d.deCasa, esDireccion: d.esDireccion, direccionDe: d.direccionDe, claveDe: (x) => d.claveDe(x).toWellFormed(), // al cortar por mitad de una letra rara queda media
  noAbre: (t) => Object.values(d.NO_ABRE).map((r) => r.test(t)), porQueNoAbre: (idioma, t) => (idioma === 'es' ? suyas.porQueNoAbre(t) : enIngles('porQueNoAbre', t)),
};

/** Letras que en el nombre de una web Node no acepta y Blood sí: las invisibles que juntan letras, las que se leen de derecha a izquierda mezcladas con otras, y unas pocas muy raras. */
const noVale = (c) => c > '\u007f' && !URL.canParse(`https://a${c}b.es`);
export const sitioRaro = { porque: 'una web con letras en su nombre que Node no acepta y Blood sí: las invisibles que juntan otras y las de derecha a izquierda mezcladas con las de izquierda a derecha', es: (x) => [...x].some(noVale) };
const lleva = (x) => { const u = d.esDireccion(x) ? x : `https://${x}`; return URL.canParse(u) && new URL(u).pathname.includes('^'); };
export const conocidas = [
  { porque: sitioRaro.porque, es: (f, [x]) => ['deCasa', 'direccionDe', 'claveDe'].includes(f) && sitioRaro.es(x) },
  { porque: 'un ^ en la ruta: la norma nueva lo escribe %5E, y Blood la sigue; Node 22 todavía lo deja', es: (f, [x]) => ['direccionDe', 'claveDe'].includes(f) && lleva(x) },
];

const ESCRITAS = ['mi-web.com', 'MI-WEB.COM/Hola', 'localhost', 'LOCALHOST:5173', 'localhost:', 'localhost.es', 'localhosts', 'localhost:99999', '1.2.3.4', '1.2.3.4:80/x', '1.2.3.4.5', '1.2.3', '999.1.1.1', '01.02.03.04', '1.com', '1.2.3.4.com', 'a.b_c.es/x', '_a.es', '-a.es', 'a-.es', 'a..es', '.es', 'es.', 'a.e', 'a.es.', 'a.e1', 'xn--a.com', 'xn--and-6ma2c.es', 'ñandú.es', 'a.eſ', 'a.\u212ait', 'a.es/con espacio', 'a.es/😀', 'a.es?x', 'a.es#', 'a.es\\b', 'a.es:80:90', 'a.es:80a', 'a.es/\u00a0', 'a.es/\u0085', 'a.es/\ufeff', 'a.es\n', '\na.es', ' a.es', 'a.txt', 'src/a.es', './web', '../web', '/a/b', 'C:\\web', 'usuario@a.es', 'a.es/%zz', 'mailto:a@b.es',
  'http://a.es', 'HTTPS://A.es:443/B?c#d', 'https://', 'http://a b.es', 'http:/a.es', 'https://www.a.es/b/c-d_e/', 'https://www.www.a.es', 'https://a.es:8080/', 'https://ñandú.es/año', 'https://a.es/---', 'https://www.---.es/', 'http://1/', 'http://0x7f000001/', 'http://127.1/', 'http://[::1]:3000/', 'http://[0:0:0:0:0:0:0:1]/', 'http://[::ffff:127.0.0.1]/', 'http://localhost.', 'http://LOCALHOST/x', 'http://127.0.0.1.es', 'http://usuario:clave@localhost/', 'https://a.es/../b/./c', 'https://a.es/\u0001', 'https://a.es:0/', 'https://a.es:65536', `https://a.es/${'largo-'.repeat(12)}`, `https://a.es/${'a'.repeat(54)}`, `https://a.es/${'a'.repeat(56)}`, 'file:///a', 'data:,x', 'https://xn--/', 'https://xn--a/', 'https://xn--a-/', 'https://xn----.es', 'https://a.es/^?^#^', 'https://אב.es', 'https://aא.es', 'https://a\u200db.es', 'https://a.es/𝒜'];
const TROZOS = ['http://', 'https://', 'HTTP://', 'www.', 'localhost', '127.0.0.1', '[::1]', '1', '23', '456', '0x1', 'a', 'Web', 'mi-', '_', '.', '.', '.', '.es', '.com', '.', ':', ':80', ':5173', '/', '/', '?', '#', '@', '%', '%20', 'ñ', '😀', ' ', '\\', '-', '--', '\t', 'xn--', '<', '|', '^', '`'];
const ERRORES = ['net::ERR_NAME_NOT_RESOLVED at https://a.es', 'net::ERR_INTERNET_DISCONNECTED', 'net::ERR_TIMED_OUT', 'ERR_CONNECTION_TIMED_OUT', 'ERR_X_TIMED_OUT', 'page.goto: Timeout 30000ms exceeded.\nCall log:', 'Timeout ms', 'Timeout 5 ms', 'Timeout Timeout 5ms', 'timeout 5ms', 'ERR_CONNECTION_REFUSED', 'ERR_CONNECTION_RESET', 'ERR_CONNECTION_CLOSED', 'ERR_CONNECTION_ABORTED', 'ERR_CONNECTION_FAILED', 'ERR_CONNECTION_', 'ERR_EMPTY_RESPONSE', 'ERR_ADDRESS_UNREACHABLE', 'ERR_CERT_DATE_INVALID', 'ERR_SSL_PROTOCOL_ERROR', 'net::ERR_ABORTED at x', 'ERR_', 'ERR_ERR_', 'ERR_ERR_RARO', 'ERR_1 ERR_DOS', 'err_x', 'algo\notra', '\nalgo', '\r\nalgo', 'ERR_Ñ', 'xERR_A1'];

export function* casos({ elige, entero, texto, varias, uno }, cuantos) {
  const todas = function* (x) { for (const f of ['deCasa', 'esDireccion', 'direccionDe', 'claveDe']) yield [f, x]; };
  for (const x of [...ESCRITAS, ...TEXTOS]) yield* todas(x);
  for (const x of [...ERRORES, ...TEXTOS]) { yield ['noAbre', x]; yield ['porQueNoAbre', 'es', x]; yield ['porQueNoAbre', 'en', x]; }
  for (let i = 0; i < cuantos; i++) {
    yield* todas(uno() < 0.3 ? `${elige(['https://', 'http://', ''])}${texto(3, ['a', 'web', 'mi-web', '1', '_x'])}${elige(['.es', '.com', '.co.uk', '.x', ''])}${elige(['', ':80', ':3000'])}${elige(['', '/', '?a=b'])}${texto(5)}` : texto(9, TROZOS));
    const t = varias(entero(1, 3), () => (uno() < 0.7 ? elige(ERRORES) : texto(3, ['ERR_', 'CERT', 'SSL', 'CONNECTION_', 'TIMED_OUT', 'Timeout ', '12', 'ms', '\n', ' ', 'A', 'a']))).join(elige(['', ' ', '\n']));
    yield ['noAbre', t]; yield ['porQueNoAbre', elige(['es', 'es', 'en']), t];
  }
}
