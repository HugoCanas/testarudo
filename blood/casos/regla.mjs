// js/regla.blood contra RegExp. Los patrones son los de verdad: todos los que hay escritos en los .mjs de Testarudo, y algunos con mala idea.
import { readdirSync, readFileSync } from 'node:fs';
import { TEXTOS, todasLasLetras } from '../azar.mjs';

export const funciones = {
  todas: (p, b, s) => [...s.matchAll(new RegExp(p, `${b}g`))].map((m) => [m.index, ...m]),
  prueba: (p, b, s) => new RegExp(p, b).test(s),
  cambia: (p, b, s) => s.replace(new RegExp(p, `${b}g`), (x) => `<${x}>`),
  pon: (p, b, s, por) => s.replace(new RegExp(p, `${b}g`), () => por),
  fecha: (p, b, s) => [s.replace(/\s+$/, ''), new RegExp(p, b).exec(s)?.groups.mes ?? 'no hay'],
  parte: (p, b, s) => s.split(new RegExp(p, b)),
};

const RAIZ = new URL('../../', import.meta.url);
/** Los patrones que hay en el código, encontrados a ojo: lo que parece uno y no lo es no pasa de `new RegExp`. */
function delCodigo() {
  const l = new Map();
  for (const f of readdirSync(RAIZ).filter((x) => x.endsWith('.mjs'))) {
    for (const [, p, b] of readFileSync(new URL(f, RAIZ), 'utf8').matchAll(/(?<![\w)\]])\/((?![*/])(?:\\.|\[(?:\\.|[^\]\\\n])*\]|[^/\\\n[])+)\/([gimsuv]*)(?![\w/])/g)) {
      try { new RegExp(p, b); l.set(`${p}/${b}`, [p, b.replace(/[gv]/g, '') + (b.includes('v') ? 'u' : '')]); } catch { /* no era un patrón */ }
    }
  }
  return [...l.values()];
}

const RAROS = [
  ['', ''], ['', 'u'], ['^', 'm'], ['$', 'm'], ['^$', 'm'], ['.', ''], ['.', 's'], ['.', 'u'], ['[^]', ''], ['[]', ''], ['[^]', 'u'],
  ['\\s', ''], ['\\S', 'u'], ['\\w', ''], ['\\W', 'u'], ['\\W', 'i'], ['\\W', 'iu'], ['[\\W_]+', 'i'], ['[^\\W]', 'i'], ['\\w', 'iu'], ['\\w', 'i'], ['\\d', 'u'], ['\\D', ''], ['[\\s\\S]', ''], ['[^\\s]', 'u'], ['[^\\S\\n]', ''], ['[\\w.-]+', ''], ['[^\\w\\s]', 'u'],
  ['\\b', ''], ['\\B', ''], ['\\b\\w+\\b', 'i'], ['[\\b]', ''], ['\\v', ''], ['[[a]', ''], ['[a&&b]+', ''], ['a{,2}', ''], ['{', ''], ['a{1', ''], ['a{2}', ''], ['a{1,}?', ''], ['\\u00e1', ''], ['\\u{1f600}', 'u'], ['\\ud83d\\ude00', ''], ['\\xe1', 'i'], ['\\cJ', ''], ['\\/', ''], ['\\-', ''],
  ['(a)|(b)', ''], ['(?:(a)|b)*', ''], ['(a*)*', ''], ['(a)?b', ''], ['(?<n>a)\\k<n>', ''], ['(a)\\1', ''], ['(?<=a)b', ''], ['(?<!a)b', ''], ['(?<=\\s|^)a', 'm'], ['(?=(a+))a*b\\1', ''], ['(?!a)\\w', ''],
  ['s', 'i'], ['s', 'iu'], ['k', 'i'], ['K', 'iu'], ['å', 'i'], ['å', 'iu'], ['ß', 'i'], ['ß', 'iu'], ['ω', 'i'], ['ω', 'iu'], ['σ', 'i'], ['σ', 'iu'], ['µ', 'i'], ['é', 'i'], ['[a-z]', 'i'], ['[à-ý]', 'i'], ['İ', 'iu'], ['i', 'iu'],
  ['\\p{L}', 'u'], ['\\P{L}', 'u'], ['\\p{Lu}', 'u'], ['\\p{Lu}', 'iu'], ['\\p{M}+', 'u'], ['\\p{N}', 'u'], ['\\p{So}', 'u'], ['\\p{Co}', 'u'], ['[\\p{L}\\p{N}_]+', 'u'], ['[^\\p{L}\\s]', 'u'], ['(?<![\\p{L}\\p{N}])a(?![\\p{L}\\p{N}])', 'u'], ['\\p{Cc}', 'u'], ['\\p{Extended_Pictographic}', 'u'],
];
const PAREJAS = 'sSſ kK\u212a åÅ\u212b ωΩ\u2126 ßẞ σςΣ µμΜ iIİı éÉ aab baa\n\r\u2028a';

const DE_LETRAS = [['\\p{L}', 'u'], ['\\p{N}', 'u'], ['\\p{M}', 'u'], ['\\p{Lu}', 'u'], ['\\p{So}', 'u'], ['\\p{Co}', 'u'], ['\\s', 'u'], ['\\S', 'u'], ['\\w', 'iu'], ['\\W', 'u'], ['[a-z]', 'iu'], ['[a-zà-ÿ]', 'iu'], ['\\s', ''], ['\\w', 'i'], ['[a-z]', 'i'], ['[a-záéíóúüñ]', 'i'], ['é', 'i'], ['k', 'i']];

const conEmoji = (s) => /[\u{10000}-\u{10ffff}]/u.test(s);
// Las 4791 letras que llegaron con Unicode 17, que es el de Node: el motor de Blood tiene el 16
const NUEVAS = /[\u{88f}\u{c5c}\u{cdc}\u{1acf}-\u{1add}\u{1ae0}-\u{1aeb}\u{2b96}\u{a7ce}-\u{a7cf}\u{a7d2}\u{a7d4}\u{a7f1}\u{fbc3}-\u{fbd2}\u{fd90}-\u{fd91}\u{fdc8}-\u{fdce}\u{10940}-\u{10959}\u{10ec5}-\u{10ec7}\u{10ed1}-\u{10ed8}\u{10efa}-\u{10efb}\u{11b60}-\u{11b67}\u{11db0}-\u{11ddb}\u{11de0}-\u{11de9}\u{16ea0}-\u{16eb8}\u{16ebb}-\u{16ed3}\u{16ff2}-\u{16ff6}\u{187f8}-\u{187ff}\u{18d09}-\u{18d1e}\u{18d80}-\u{18df2}\u{1ccfa}-\u{1ccfc}\u{1ceba}-\u{1ced0}\u{1cee0}-\u{1ceef}\u{1e6c0}-\u{1e6de}\u{1e6e0}-\u{1e6f5}\u{1e6fe}-\u{1e6ff}\u{1f6d8}\u{1f777}-\u{1f77a}\u{1fa54}-\u{1fa57}\u{1fa8a}\u{1fa8e}\u{1fac8}\u{1facd}\u{1faea}\u{1faef}\u{1fbfa}\u{2b73a}-\u{2b73f}\u{2cea2}-\u{2cead}\u{323b0}-\u{33479}]/u;
const REPITE_GRUPO = new Set(['(a*)*', '(?:(a)|b)*']);
// Las de Testarudo que lo hacen no miran el grupo de dentro. Aquí se busca la de cautela.mjs que quita «-win64-shipping»: solo se perdona en `todas`, que enseña los grupos, y se compara también sin ellos
const REPITE_EN_CAUTELA = (p) => p.startsWith('([-_. ]?(win('), sinGrupos = (p) => p.replace(/\((?!\?)/g, '(?:');
/** Si dentro de un (?<=…) o un (?<!…) hay un +, un * o un {3,}. */
function miraAtrasSinFin(p) {
  const limpio = p.replace(/\\(?:[pP]\{[^}]*\}|.)|\[(?:\\.|[^\]\\])*\]/gs, 'x');
  for (const { index } of limpio.matchAll(/\(\?<[=!]/g)) {
    let hondo = 0, i = index;
    do { if (limpio[i] === '(') hondo++; else if (limpio[i] === ')') hondo--; i++; } while (hondo);
    if (/[+*]|\{\d+,\}/.test(limpio.slice(index, i))) return true;
  }
  return false;
}
export const conocidas = [
  { porque: 'letras de Unicode 17 con \\p{…}, y el motor de Blood tiene el 16', es: (f, [p, , s]) => p.includes('\\p{') && NUEVAS.test(s) },
  { porque: 'un grupo dentro de una repetición: JavaScript lo borra en cada vuelta y Blood no', es: (f, [p]) => REPITE_GRUPO.has(p) || (f === 'todas' && REPITE_EN_CAUTELA(p)) },
  { porque: '(?<=…) sin un largo máximo: Blood dice que no puede, en vez de contestar mal', es: (f, [p]) => miraAtrasSinFin(p) },
  { porque: '\\p{Lu} sin mirar mayúsculas: las minúsculas sin una mayúscula suya, como la ı o la ﬁ', es: (f, [p, b]) => p === '\\p{Lu}' && b === 'iu' },
  { porque: 'sin la u, JavaScript parte los emoji en dos mitades y Blood no', es: (f, [, b, s]) => !b.includes('u') && conEmoji(s) },
];

export function* casos({ elige, entero, texto }, cuantos) {
  const deAhi = delCodigo(), suyos = [...deAhi, ...deAhi.filter(([p]) => REPITE_EN_CAUTELA(p)).map(([p, b]) => [sinGrupos(p), b])], todas = ['todas', 'prueba', 'cambia', 'parte'];
  for (const s of ['el 3 de mayo \n', '25 de É\u00a0', 'el de mayo', '']) yield ['fecha', '(?<dia>\\d+) de (?<mes>\\p{L}+)', 'u', s];
  for (const [p, b] of suyos.filter(([q]) => q.startsWith('(?:[-_. ]?(?:win'))) for (const s of ['juego-win64-shipping', '32portablenightly64preview', 'x_86', 'app 1.2.3 beta', 'word']) for (const f of ['todas', 'cambia', 'prueba']) yield [f, p, b, s];
  for (const s of TEXTOS) if (!conEmoji(s)) for (const por of ['', '$&$1', 'é']) yield ['pon', elige(['a', '\\s', '']), '', s, por];
  for (const [p, b] of DE_LETRAS) for (const s of todasLasLetras('-')) if (b.includes('u') || !conEmoji(s)) yield ['cambia', p, b, s];
  for (const [p, b] of RAROS) for (const s of [...TEXTOS, PAREJAS]) if (b.includes('u') || !conEmoji(s)) yield ['todas', p, b, s];
  for (const [p, b] of [...suyos, ...RAROS]) {
    // Textos con las palabras del propio patrón, para que se cumpla de vez en cuando
    const palabras = p.replace(/\\[a-zA-Z](\{[^}]*\})?/g, ' ').split(/[^\p{L}\p{N}]+/u).filter(Boolean);
    const trozos = [...palabras, ...palabras, ' ', ' ', ' ', '.', ',', ':', '/', '-', '1', '25', '\n', 'a', 'é', 'S', '€', '"', '«', '#', '@'];
    for (let i = 0; i < Math.max(4, cuantos / 250); i++) {
      const s = i % 4 ? texto(entero(1, 14), trozos) : texto(20);
      if (b.includes('u') || !conEmoji(s) || i % 8 === 0) yield [elige(todas.filter((f) => f !== 'parte' || !/\((?!\?[:=!]|\?<[=!])/.test(p))), p, b, elige([s, s, s.toUpperCase()])];
    }
  }
}
