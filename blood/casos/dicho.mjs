// Los ayudantes de dicho/ contra lo que hacen los .mjs: `llano` y `limpio` están escritos igual en varios archivos, y no salen de ninguno.
import { domainToUnicode } from 'node:url';
import { traductor } from '../../frases.mjs';
import { TEXTOS, todasLasLetras } from '../azar.mjs';

export const funciones = {
  llano: (t) => t.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim(),
  limpio: (t) => t.replace(/\s+/g, ' ').trim(),
  numeroDe: Number,
  numeroDelPrincipio: Number.parseFloat,
  direccion: (s) => { const u = new URL(s); return [u.href, u.protocol, u.username, u.hostname, u.port, u.pathname, u.search.slice(1)]; },
  traductor: (frases, clave, valores) => traductor(frases)(clave, ...valores),
};

/** Si el nombre de la web, visto por JavaScript, cumple eso. */
const suNombre = (s, r, como = (x) => x) => { try { return r.test(como(new URL(s).hostname)); } catch { return false; } };
export const DE_DIRECCIONES = [
  { porque: 'un trozo cifrado que acaba en guion (xn--p1ai-): Node 22 lo admite y la norma de ahora, no', es: (s) => suNombre(s, /(^|\.)xn--[^.]*-(\.|$)/) },
  { porque: 'letras árabes que llegaron con Unicode 14: Node 22 no sabe todavía hacia qué lado se leen', es: (s) => suNombre(s, /[\u0870-\u089f\u08b5\u08c8-\u08d2\u{10f70}-\u{10f89}]/u, domainToUnicode) },
  { porque: 'mailto: con un espacio justo delante de ? o de #, o con «..»: Node 22 y la norma de ahora no lo escriben igual', es: (s) => /^mailto:[^?#]*( [?#]|\.\.|\/\.|%2e)/i.test(s) },
];
export const conocidas = DE_DIRECCIONES.map(({ porque, es }) => ({ porque, es: (f, [s]) => f === 'direccion' && es(s) }));

const NUMEROS = ['', ' ', '0', '-0', '+0', '12', '-12', '+7', '1.5', '.5', '5.', '.', '-.5', '1e3', '1E3', '1e+3', '1e-3', '1e', 'e1', '1e1.5', '1e999', '-1e999', '1e-999', 'Infinity', '-Infinity', '+Infinity', 'infinity', 'NaN', '0x1F', '0X1f', '-0x1', '0x', '0xg', '0b101', '0b2', '0o17', '0o8', '1_000', '1,5', '  42\n', '\u00a07\ufeff', '4 2', '--1', '٣', '１', '007', '0.1', '123456789012345678901234567890', '0.30000000000000004', '5e-324', '1.7976931348623157e308'];
const FRASES = [[{}, 'Pone {0}', ['2020']], [{}, '{0} y {1}, {0}', ['a', 'b']], [{}, 'falta {3}', ['a']], [{}, '{{0}} {a} {10} { {', ['x']], [{ hola: 'hello' }, 'hola', []], [{ 'De {0} a {1}': 'To {1} from {0}' }, 'De {0} a {1}', ['$1', '{0}']], [{}, '', []]];

/** Las de verdad y las que se usan para engañar. */
export const DIRECCIONES = ['https://example.com', 'HTTP://EXAMPLE.COM:80/A/../b?c#d', 'https://bankia.es@malo.example/x', 'https://a:b@c.es:8443/', 'https://аррӏе.com/', 'https://münchen.de', 'https://xn--80ak6aa92e.com/', 'https://xn--a', 'https://xn--mnchen-3ya.de', 'http://1.2.3.4/', 'http://0x7f.1/', 'http://3232235777/', 'http://1.2.3.256', 'http://[::1]:3000/', 'http://[::ffff:1.2.3.4]/', 'http://localhost:80', 'https://a..b/', 'https://a b.es', 'https://a%2eb.es', 'https://%', 'https://ejemplo。es', 'https://ex\u00adample.com', 'https://😀.la/', 'https://ß.de', 'https://-a-.es', 'https://a_b.es', 'data:text/html,<b>', 'javascript:alert(1)', 'about:blank', 'mailto:a@b.es', 'tel:+34 612', 'file:///C:/x', 'https:\\\\a.es\\b', ' https://a.es ', 'ht\ntps://a.es', 'https://a.es/é ñ?é=ñ#ü', 'https://a.es/%zz', 'https://', 'https:///a.es', 'no es', '', 'https://a.es:99999', 'https://a.es:0', 'https://a.es:', 'https://a.es/^?^=^#^', 'https://^@a.es', 'https://^.es', 'https://a.es/\ue05e^%EE%81%9E?\ue05e^', 'https://a\u200db.es', 'https://क्\u200dष.com', 'https://xn--1ug.com', 'https://نامه\u200cای.com', 'https://אa.com', 'https://אבג.com', 'https://1א.com', 'https://ab--c.es', 'https://xn--A', 'https://xn--p1ai-', 'https://b\u0301.es', 'https://א1.es', 'https://א-.es', 'https://א٣1.es', 'https://1אa.es', 'https://٣א.es', 'https://א😀.es', 'https://aא.es', 'https://é.א.es', ...['aاo', 'aاا', 'abا', 'aا1', 'a1ا', 'a-ا', 'aا-', 'aاً', 'a٣b', 'a٣', 'a1٣', '1٣', '-٣', '٣', '٣a', '1٣1', 'a😀ا', 'a!ا!', '\u0301א'].map((x) => `https://${x}.es`)];
const DE_DIRECCION = ['a', 'b', 'banco', 'xn--', 'é', 'ñ', 'а', '😀', '.', '.', '-', '@', ':', '/', '?', '#', '%41', '%', ' ', '1', '255', '0x', '\\', '[', ']', '_', '&', '=', 'İ', '。', '\u200d', '\u00ad', 'ß', '<', '"', "'", '..', 'א', 'ا', '٣'];

export function* casos({ elige, entero, texto, varias }, cuantos) {
  for (const s of TEXTOS) for (const f of Object.keys(funciones).slice(0, 5)) yield [f, s];
  for (const s of todasLasLetras(' ')) yield ['llano', s];
  for (const s of [...NUMEROS, '4.5:1', '3:1', '21', '4,5', '..5', '1.2.3', '-.e3']) { yield ['numeroDe', s]; yield ['numeroDelPrincipio', s]; }
  for (const s of DIRECCIONES) yield ['direccion', s];
  for (const x of FRASES) yield ['traductor', ...x];
  for (let i = 0; i < cuantos; i++) {
    yield [elige(['llano', 'limpio']), texto(entero(1, 40))];
    yield [elige(['numeroDe', 'numeroDelPrincipio']), texto(6, ['0', '1', '9', '25', '.', 'e', 'E', '-', '+', ' ', '0x', 'f'])];
    yield ['direccion', `${elige(['https://', 'http://', 'HTTPS:', '//', '', 'ftp://', 'mailto:', 'https:/'])}${texto(entero(1, 8), DE_DIRECCION)}${elige(['.es', '.com/', '', '/', '.xn--p1ai'])}${texto(5, DE_DIRECCION)}`];
    if (i % 10 === 0) yield ['traductor', {}, texto(8, ['{0}', '{1}', '{', '}', 'a', 'é', '2', '😀']), varias(entero(0, 3), () => texto(3))];
  }
}
