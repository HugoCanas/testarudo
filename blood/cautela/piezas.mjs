// Escribe cautela/listas.blood a partir de cautela.mjs: las expresiones y las listas de verbos, letra por letra, para no copiarlas a mano.
//   node cautela/piezas.mjs      (desde blood/)
import { readFileSync, writeFileSync } from 'node:fs';

const js = readFileSync(new URL('../../cautela.mjs', import.meta.url), 'utf8');
const saca = (r, que) => { const m = r.exec(js); if (!m) throw new Error(`En cautela.mjs no encuentro ${que}`); return m; };
/** Un texto de Blood que no interpreta nada. */
const crudo = (s) => { let h = '#'; while (s.includes(`"${h}`)) h += '#'; return `r${h}"${s}"${h}`; };
/** El valor de un texto escrito en JavaScript. */
const valor = (literal) => (0, eval)(literal);

const EXPRESIONES = ['NAVEGADORES', 'DE_CLAVES', 'DE_MANDAR', 'DE_IA', 'JUEGOS', 'AJUSTES', 'CONSOLA', 'DE_CARPETAS', 'PRESTADA', 'EXPLORADOR', 'APELLIDO', 'DE_CONTROL', 'NO_ABRE', 'NO_ABRE_ID', 'SON_NAVEGADORES', 'CIERRA', 'ABRE', 'EJECUTA', 'PEGA', 'COPIA', 'OJO', 'INOCUO', 'COSA', 'ELECCION', 'PESTANA', 'YA_ESTA', 'HARA', 'RESPUESTA', 'ACABA', 'NADA', 'DELICADO', 'CALCULADORA', 'EDITORES', 'HOJAS', 'BUSCA', 'SIGNOS', 'DE_NOMBRE', 'NOMBRE_ARCHIVO', 'SE_LLAMA', 'SE_EJECUTA', 'GUION', 'ENLACE', 'MALA_IDEA', 'AL_ENCENDER', 'FORMULA', 'SUELTAS', 'JUNTAS'];
const LITERAL = '\\/((?:\\\\.|\\[(?:\\\\.|[^\\]\\\\])*\\]|[^/\\\\\\[\\n])+)\\/([a-z]*)';
const expresiones = EXPRESIONES.map((n) => { const [, patron, banderas] = saca(new RegExp(`(?<![\\w])${n} = ${LITERAL}`), n); return [n.toLowerCase(), `testarudo.js.regla(${crudo(patron)}, "${banderas.replace('g', '')}")`]; });

// Las listas de verbos: lo mismo que hace `verbos` allí, ya montado
const CON = valor(saca(/const CON = ('[^']*')/, 'CON')[1]), SOLA = valor(saca(/SOLA = ('[^']*')/, 'SOLA')[1]), EMPIEZA = valor(saca(/EMPIEZA = ('[^']*')/, 'EMPIEZA')[1]);
const monta = new Function('CON', 'SOLA', 'EMPIEZA', 'junta', `${saca(/function verbos\([\s\S]*?\n}\n/, 'verbos')[0]}return verbos;`)(CON, SOLA, EMPIEZA, (...l) => `(?:${l.join('|')})`);
const verbos = ['BORRA', 'MANDA', 'GUARDA'].map((n) => [n.toLowerCase(), `testarudo.js.regla(${crudo(monta(valor(`(${saca(new RegExp(`${n} = verbos\\((\\{[\\s\\S]*?\\})\\)[,;]`), n)[1].replaceAll('${CON}', CON)})`)))}, "u")`]);
const [, CLAVES] = saca(/CLAVES = ('[^']*')/, 'CLAVES'), [, VER] = saca(/VER = ('[^']*')/, 'VER'), [, plantilla] = saca(/VER_CLAVE = new RegExp\((`[^`]*`)/, 'VER_CLAVE');
verbos.push(['ver_clave', `testarudo.js.regla(${crudo(new Function('CLAVES', 'VER', `return ${plantilla}`)(valor(CLAVES), valor(VER)))}, "u")`]);

const todas = [...expresiones, ...verbos];
writeFileSync(new URL('listas.blood', import.meta.url), `/// Las expresiones de cautela.mjs. Este archivo no se toca a mano: lo escribe \`node cautela/piezas.mjs\`.
namespace testarudo.cautela

/// Todo lo que hace falta para decidir. Hacer las expresiones cuesta mucho más que usarlas: se hace una vez con
/// \`Cautela.nueva()\` y vale para todas las preguntas.
pub struct Cautela {
${todas.map(([n]) => `    priv ${n}: testarudo.js.Regla`).join('\n')}
}

pub fn Cautela.nueva() -> Cautela {
    Cautela {
${todas.map(([n, v]) => `        ${n}: ${v},`).join('\n')}
    }
}
`);
