// Escribe halla/piezas.blood a partir de halla.mjs (y de lo poco que coge de haz.mjs): las expresiones, las listas y lo que se ejecuta dentro de la página, letra por letra.
//   node halla/piezas.mjs      (desde blood/)
import { readFileSync, writeFileSync } from 'node:fs';

const js = readFileSync(new URL('../../halla.mjs', import.meta.url), 'utf8');
const saca = (r, que, donde = js) => { const m = r.exec(donde); if (!m) throw new Error(`No encuentro ${que}`); return m[1]; };
/** El trozo `const NOMBRE = …;` entero, hasta el primer «;» al final de una línea (o delante de un comentario). */
const declara = (n) => saca(new RegExp(`^(?:export )?(const ${n} = [\\s\\S]*?;)(?= *(?://.*)?$)`, 'm'), n);
const plano = (t) => [...t].map((c) => c.normalize('NFD')[0].toLowerCase()[0]).join('');
const raiz = (w) => w; // las raíces de IGUALES se sacan en Blood
const NOMBRES = ['VACIAS', 'CORTESIA', 'PUEDES', 'HACER', 'ACCION', 'PREGUNTA', 'BUSCA', 'PRECIO', 'NO_ES', 'RUTINA', 'SITIO', 'ONCE', 'DE_AHORA', 'VERBO', 'IGUALES', 'NOMBRE', 'APARTADO_ONCE', 'CIFRA', 'DINERO', 'UNIDAD', 'OTRA_COSA', 'RUIDO', 'ENTIDADES', 'ROBOT', 'COMPARAN', 'NO_LEER'];
const v = new Function('plano', 'raiz', `${NOMBRES.map(declara).join('\n')}\nreturn { ${NOMBRES.join(', ')} };`)(plano, raiz);

/** Un texto de Blood que no interpreta nada. */
const crudo = (s) => { let h = '#'; while (s.includes(`"${h}`)) h += '#'; return `r${h}"${s}"${h}`; };
const regla = (n, r) => `pub const ${n}: str = ${crudo(r.source)}\npub const ${n}_BANDERAS: str = "${r.flags.replace('g', '')}"`;
const lista = (n, l) => `pub const ${n}: [str; ${l.length}] = [\n${l.map((x) => `    ${crudo(x)},`).join('\n')}\n]`;
const LEE = saca(/^const LEE = (\(tope\) => \{\n[\s\S]*?\n\});\n/m, 'LEE'), RESULTADOS = saca(/^const RESULTADOS = (\(\) => \{\n[\s\S]*?\n\});\n/m, 'RESULTADOS');
const PIDE_PERSONA = saca(/PIDE_PERSONA = '([^']*)'/, 'PIDE_PERSONA', readFileSync(new URL('../../haz.mjs', import.meta.url), 'utf8'));

writeFileSync(new URL('piezas.blood', import.meta.url), `/// Lo que halla.blood saca de halla.mjs. Este archivo no se toca a mano: lo escribe \`node halla/piezas.mjs\`.
namespace testarudo.halla

${['CORTESIA', 'PUEDES', 'ACCION', 'PREGUNTA', 'BUSCA', 'PRECIO', 'RUTINA', 'SITIO', 'ONCE', 'DE_AHORA', 'VERBO', 'NOMBRE', 'APARTADO_ONCE', 'DINERO', 'OTRA_COSA', 'RUIDO', 'ROBOT', 'COMPARAN', 'NO_LEER'].map((n) => regla(n, v[n])).join('\n')}

pub const UNIDAD: str = ${crudo(v.UNIDAD)}

${lista('NO_ES', v.NO_ES.map((r) => r.source))}
pub const NO_ES_BANDERAS: [str; ${v.NO_ES.length}] = [${v.NO_ES.map((r) => `"${r.flags}"`).join(', ')}]

${lista('VACIAS', [...v.VACIAS])}

/// Lo que quiere decir lo mismo al preguntar: las palabras de cada grupo, separadas por huecos.
${lista('IGUALES', v.IGUALES.map((g) => g.join(' ')))}

${lista('ENTIDAD', Object.keys(v.ENTIDADES))}
${lista('ENTIDAD_ES', Object.values(v.ENTIDADES))}

/// Lo que se ejecuta dentro de la página.
pub const LEE: str = ${crudo(LEE)}
pub const RESULTADOS: str = ${crudo(RESULTADOS)}
pub const PIDE_PERSONA: str = ${crudo(PIDE_PERSONA)}
`);
