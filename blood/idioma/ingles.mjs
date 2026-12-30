// Escribe idioma/ingles.blood: las frases de en.mjs, para que en Blood sean siempre las mismas. Se vuelve a hacer con: node blood/idioma/ingles.mjs
// casos/idioma.mjs las compara una a una con en.mjs: si se cambia una frase y no se vuelve a hacer, sale.
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { EN } from '../../en.mjs';

/** Un texto entre comillas de Blood. Allí el `$` mete una variable, y para poner uno hay que escribir dos. */
const entreComillas = (s) => `"${s.replace(/[\\"]/g, '\\$&').replace(/\$/g, '$$$$').replace(/\n/g, '\\n').replace(/[\p{Cc}\u2028\u2029]/gu, (c) => `\\u{${c.codePointAt(0).toString(16)}}`)}"`;
/** En orden por sus octetos, que es como compara los textos Blood: así se puede buscar partiendo la lista por la mitad. */
const frases = Object.entries(EN).sort(([a], [b]) => Buffer.compare(Buffer.from(a), Buffer.from(b)));
const lista = (nombre, dice, l) => `/// ${dice}\npub const ${nombre}: [str; ${l.length}] = [\n${l.map((x) => `    ${entreComillas(x)},`).join('\n')}\n]`;

writeFileSync(fileURLToPath(new URL('ingles.blood', import.meta.url)), `/// Hecho por ingles.mjs con las frases de en.mjs: no se toca a mano.
namespace testarudo.idioma.ingles

${lista('EN_ESPANOL', 'Las frases como están escritas en el código, en orden.', frases.map(([es]) => es))}

${lista('EN_INGLES', 'Cada una en inglés, en el mismo sitio que en la otra lista.', frases.map(([, en]) => en))}
`);
