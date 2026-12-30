// Escribe hoja/piezas.blood: el estilo, el dibujo y el programa que lleva dentro la página de una guía, sacados de hoja.mjs. Se vuelve a hacer con: node blood/hoja/piezas.mjs
// casos/hoja.mjs compara la página entera: si cambia hoja.mjs y esto no se vuelve a hacer, sale.
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { paginaGuia, vida } from '../../hoja.mjs';
import { habla } from '../../idioma.mjs';

const pagina = paginaGuia({ titulo: '', hecha: 0, escenas: [], final: { dicho: '', foto: 'x', url: 'https://a.es', mide: [1, 1] } }, { ...habla('es'), marca: '', foto: () => '' });
/** Un texto entre comillas de Blood. Allí el `$` mete una variable, y para poner uno hay que escribir dos. */
const entreComillas = (s) => `"${s.replace(/[\\"]/g, '\\$&').replace(/\$/g, '$$$$').replace(/[\p{Cc}\u2028\u2029]/gu, (c) => `\\u{${c.codePointAt(0).toString(16)}}`)}"`;
const lineas = (nombre, dice, t) => { const l = t.split('\n'); return `/// ${dice}\npub const ${nombre}: [str; ${l.length}] = [\n${l.map((x) => `    ${entreComillas(x)},`).join('\n')}\n]`; };

writeFileSync(fileURLToPath(new URL('piezas.blood', import.meta.url)), `/// Hecho por piezas.mjs con lo que hay en hoja.mjs: no se toca a mano.
namespace testarudo.hoja.piezas

${lineas('ESTILO', 'El aspecto de la página, línea a línea.', /<style>([^]*?)<\/style>/.exec(pagina)[1])}

/// El dibujo de un mundo que va delante de la dirección.
pub const MUNDO: str = ${entreComillas(/<svg [^]*?<\/svg>/.exec(pagina)[0])}

${lineas('VIDA', 'El programa que va dentro de la página: es JavaScript porque lo ejecuta el navegador.', String(vida))}
`);
