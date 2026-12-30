// Textos inventados para comparar. Con la misma semilla salen siempre los mismos: si algo falla, se puede repetir.

/** Números al azar entre 0 y 1 (sfc32), que se repiten igual si se empieza con la misma semilla. */
export function azar(semilla) {
  let a = 0x9e3779b9, b = 0x243f6a88, c = 0xb7e15162, d = semilla | 0;
  const uno = () => {
    const t = (a + b + d) | 0;
    d = (d + 1) | 0;
    a = b ^ (b >>> 9);
    b = (c + (c << 3)) | 0;
    c = ((c << 21) | (c >>> 11)) + t | 0;
    return (t >>> 0) / 4294967296;
  };
  for (let i = 0; i < 20; i++) uno();
  const entero = (de, a) => de + Math.floor(uno() * (a - de + 1)); // los dos incluidos
  const elige = (l) => l[entero(0, l.length - 1)];
  const varias = (n, f) => Array.from({ length: n }, (_, i) => f(i));
  const texto = (max = 30, trozos = TROZOS) => varias(entero(0, max), () => elige(trozos)).join('');
  return { uno, entero, elige, varias, texto, letra: () => letra(entero) };
}

/** Una letra cualquiera de todo Unicode, sin las medias letras. */
function letra(entero) {
  const c = entero(0, 0x10ffff - 0x800);
  return String.fromCodePoint(c < 0xd800 ? c : c + 0x800);
}

const ACENTOS = [...'áéíóúüñçÁÉÍÓÚÜÑàèìòùâêîôûäëïöÅåøæœßğİıŁž', 'e\u0301', 'n\u0303', 'o\u0323\u0302', 'o\u0302\u0323', '\u0301'];
const EMOJI = ['😀', '👍🏽', '👨‍👩‍👧', '🇪🇸', '1️⃣', '❤️', '☎', '🧾'];
const DE_FUERA = [...'日本語한국어עבריתالعربيةΣΑΣσςΩжЩ𝒜𝟘①²½٣०', 'ﬁ', 'Ǆ', 'ŉ'];
const RAROS = ['\u0000', '\u0007', '\u001b[31m', '\u007f', '\u0085', '\u00a0', '\u00ad', '\u200b', '\u200d', '\u200e', '\u2028', '\u2029', '\u202e', '\ufeff', '\ufffd', '\ue000', '\u{e0041}', '\u{10ffff}'];
const DE_ORDENES = ['"', "'", '`', '\\', '\\n', '$', '$&', '$1', '${x}', '%s', '%00', '../', '<script>', '&amp;', '{}', '[]', '()', '*', '+', '?', '^', '|', '--', ';', '#', '=', '~', '@', '/', '__proto__', 'constructor', 'null', 'undefined', 'NaN'];
const CORRIENTES = [...'aeiou nlrstd  AEB019.,:;-_¿?¡!«»€%', ' ', '\n', '\t', '\r\n', 'hola', 'Mañana', 'el', 'la', ' de ', 'https://', 'www.', '.es', '12,50 €', '2026-12-30', '08:00'];
/** Los trozos con los que se hacen los textos: mitad corrientes, para que salga algo que se parezca a un texto de verdad. */
export const TROZOS = [...CORRIENTES, ...CORRIENTES, ...CORRIENTES, ...ACENTOS, ...EMOJI, ...DE_FUERA, ...RAROS, ...DE_ORDENES];

/** Textos que hay que probar siempre: vacío, con acentos, con emoji, malos a propósito. */
export const TEXTOS = ['', ' ', '\n', 'a', 'á', '😀', 'Hola, ¿qué tal?', 'https://ejemplo.es/a?b=c&d=é#f', 'ΑΣ', 'ΑΣ Σ', 'İstanbul', 'straße', '\u0301', 'e\u0301', '\ufeff  \u00a0hola\u0085 ', ...RAROS, ...DE_ORDENES, ...EMOJI, ...ACENTOS, ...DE_FUERA, TROZOS.join('')];
/** Todas las letras de Unicode, de 256 en 256 y, si se quiere, con algo entre ellas para que no se junten. */
export function* todasLasLetras(entre = '') {
  for (let c = 0; c < 0x110000; c += 256) if (c < 0xd800 || c >= 0xe000) yield Array.from({ length: 256 }, (_, i) => String.fromCodePoint(c + i)).join(entre);
}
/** Medias letras: JavaScript las admite en un texto y Blood no. Quien quiera probarlas, que las pida. */
export const MEDIAS = ['\ud83d', '\ude00', 'a\ud83d', '\ude00b', '\ude00\ud83d', 'x\ud83dy\ude00z'];
