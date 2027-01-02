// Escribe guiones/guiones.blood: el JavaScript que se ejecuta dentro de una web, sacado tal cual de enganos.mjs, dentro.mjs, mefio.mjs,
// avisame.mjs y haz.mjs, y los dos aparatos con los que se abre. No se traduce nada. Se vuelve a hacer con: node blood/guiones/guiones.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { ayudas } from '../../dentro.mjs';
import { mirada, PRISA, prisas, relojes } from '../../enganos.mjs';

const raiz = (f) => readFileSync(new URL(`../../${f}`, import.meta.url), 'utf8').replaceAll('\r\n', '\n');
/** Lo que no se exporta se saca del archivo, desde donde empieza hasta la primera llave que lo cierra en el margen. */
const trozo = (f, desde) => { const t = raiz(f), a = t.indexOf(desde), b = t.indexOf('\n}', a); if (a < 0 || b < 0) throw new Error(`no encuentro ${desde} en ${f}`); return t.slice(a, b + 2); };
const dato = (f, re) => { const x = re.exec(raiz(f)); if (!x) throw new Error(`no encuentro ${re} en ${f}`); return x[1]; };

const entreComillas = (s) => `"${s.replace(/[\\"]/g, '\\$&').replace(/\t/g, '\\t').replace(/\$/g, '$$$$')}"`;
const texto = (nombre, dice, t) => { const l = t.split('\n'); return `/// ${dice}\npub const ${nombre}: [str; ${l.length}] = [\n${l.map((x) => `    ${entreComillas(x)},`).join('\n')}\n]`; };

const { devices } = createRequire(import.meta.url)('playwright');
const aparato = (nombre) => devices[nombre].userAgent;
const guardia = trozo('mefio.mjs', 'function guardia(azar)');
const lee = trozo('avisame.mjs', 'const LEE = ').replace(/^const LEE = /, '');

writeFileSync(fileURLToPath(new URL('guiones.blood', import.meta.url)), `/// Hecho por guiones.mjs: no se toca a mano. Es JavaScript que se ejecuta dentro de una web, tal cual está en los .mjs.
namespace testarudo.guiones

${texto('AYUDAS', '`ayudas`, de dentro.mjs.', `(${ayudas.toString()})()`)}

${texto('GUARDIA', '`guardia`, de mefio.mjs: lo que la página quiera hacer con el ordenador se queda apuntado, y no pasa.', guardia)}

${texto('MIRADA', '`mirada`, de enganos.mjs.', `(${mirada.toString()})()`)}

${texto('RELOJES', '`relojes`, de enganos.mjs.', `(${relojes.toString()})()`)}

${texto('PRISAS', '`prisas`, de enganos.mjs, ya con lo que busca.', `(${prisas.toString()})(${JSON.stringify(PRISA)})`)}

${texto('LEE', '\\`LEE\\`, de avisame.mjs: una función que pide { moneda, de, claves }.'.replaceAll('\\`', '`'), lee)}

${texto('DINERO', 'La `moneda` que se le pasa a `LEE`, como cadena de JavaScript.', JSON.stringify(new Function(`return ${dato('avisame.mjs', /\nconst DINERO = ('.*');\n/)}`)()))}

${texto('PIDE_PERSONA', 'El selector de las comprobaciones de «¿eres una persona?», como cadena de JavaScript.', JSON.stringify(dato('haz.mjs', /PIDE_PERSONA = '([^']+)'/)))}

${texto('MOVIL', 'Lo que dice ser el Pixel 7 de Playwright.', aparato('Pixel 7'))}

${texto('ORDENADOR', 'Lo que dice ser el Desktop Chrome de Playwright.', aparato('Desktop Chrome'))}

/// El tamaño del Pixel 7.
pub const MOVIL_ANCHO: u64 = ${devices['Pixel 7'].viewport.width}
pub const MOVIL_ALTO: u64 = ${devices['Pixel 7'].viewport.height}
`);
