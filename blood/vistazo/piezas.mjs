// Escribe vistazo/piezas.blood: lo que Vistazo ejecuta dentro de una página (de dentro.mjs, casillas.mjs, paraia.mjs, formularios.mjs y
// vistazo.mjs), tal cual, y las expresiones con las que decide. No se traduce nada. Se vuelve a hacer con: node blood/vistazo/piezas.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

process.env.TESTARUDO_IDIOMA = 'es';
const { ayudas, falsos, recoge, sobra } = await import('../../dentro.mjs');
const { ENVIA, losQueHay, pon } = await import('../../casillas.mjs');
const { ofrecidas, queOfrece } = await import('../../paraia.mjs');

const raiz = (f) => readFileSync(new URL(`../../${f}`, import.meta.url), 'utf8').replaceAll('\r\n', '\n');
const V = raiz('vistazo.mjs'), F = raiz('formularios.mjs'), I = raiz('informe.mjs');
/** Lo que no se exporta se saca del archivo: desde donde empieza hasta donde acaba, los dos dentro. */
const trozo = (t, desde, hasta) => { const a = t.indexOf(desde), b = t.indexOf(hasta, a); if (a < 0 || b < 0) throw new Error(`no encuentro ${desde} … ${hasta}`); return t.slice(a, b + hasta.length); };
const re = (t, nombre) => { const x = new RegExp(`\\b${nombre} = /((?:\\\\.|\\[(?:\\\\.|[^\\]])*\\]|[^/\\\\\\n])+)/`).exec(t); if (!x) throw new Error(`no encuentro ${nombre}`); return x[1]; };

const entreComillas = (s) => `"${s.replace(/[\\"]/g, '\\$&').replace(/\t/g, '\\t').replace(/\$/g, '$$$$')}"`;
const texto = (nombre, dice, t) => { const l = t.split('\n'); return `/// ${dice}\npub const ${nombre}: [str; ${l.length}] = [\n${l.map((x) => `    ${entreComillas(x)},`).join('\n')}\n]`; };
const uno = (nombre, dice, t) => `/// ${dice}\npub const ${nombre}: str = ${entreComillas(t)}`;

const avisados = new Function(`return ${trozo(V, '[[\'Google Analytics\'', '/]]')}`)();
const copia = /export const COPIA = `(.*)`;\n/.exec(I)[1].replaceAll("\\'", "'").replace("'${di`Copiado`}'", "'{0}'");

writeFileSync(fileURLToPath(new URL('piezas.blood', import.meta.url)), `/// Hecho por piezas.mjs: no se toca a mano.
namespace testarudo.vistazo.piezas

${texto('AYUDAS', '`ayudas`, de dentro.mjs.', `(${ayudas})()`)}

${texto('OFRECIDAS', '`ofrecidas`, de paraia.mjs.', `(${ofrecidas})()`)}

${texto('RECOGE', '`recoge`, de dentro.mjs.', `(${recoge})()`)}

${texto('FALSOS', '`falsos`, de dentro.mjs.', `(${falsos})()`)}

${texto('SOBRA', '`sobra`, de dentro.mjs: una función que pide el ancho.', String(sobra))}

${texto('LOS_QUE_HAY', '\\`losQueHay\\`, de casillas.mjs, ya con lo que busca.'.replaceAll('\\`', '`'), `(${losQueHay})(${JSON.stringify(ENVIA.source)})`)}

${texto('PON', '`pon`, de casillas.mjs: pide [[dónde, valor]].', String(pon))}

${texto('QUE_OFRECE', '`queOfrece`, de paraia.mjs.', `(${queOfrece})()`)}

${texto('MARCA', 'Lo que `retrata` hace en la cosa: la rodea en rojo y dice dónde está.', trozo(V, '(e) => {\n          let c = e.getBoundingClientRect()', 'return { x, y, width: a - x, height: b - y };\n        }'))}

${texto('RECORRE', 'Bajar hasta el final.', trozo(V, 'async () => { for (let y = 0;', "behavior: 'instant' }); }"))}

${texto('ANCLA_ESTA', 'Si el sitio al que lleva un enlace de la misma página está.', trozo(V, '(h) => h.length > 1 &&', "getElementsByName(decodeURIComponent(h.slice(1)))[0])"))}

${texto('ANCLA_ANTES', 'Antes de pulsarlo.', trozo(V, '() => { window.vistazoVeces = 0;', 'return [scrollY, location.pathname]; }'))}

${texto('ANCLA_DESPUES', 'Y después.', '() => [scrollY, location.pathname, window.vistazoVeces]')}

${texto('SALTA', 'Cuánto ha saltado y cuándo salió lo grande.', trozo(V, '() => ({ salta: window.vistazo.salta()', 'grande() })'))}

${texto('FOCO_EMPIEZA', 'Arriba del todo y sin nada elegido.', trozo(V, "() => { document.activeElement?.blur?.();", "behavior: 'instant' }); }"))}

${texto('FOCO_DONDE', 'Lo que tiene el foco, y su sitio.', trozo(V, '() => { const e = document.activeElement, c = e?', ': null; }'))}

${texto('FOCO_QUITA', 'Se le quita el foco.', trozo(V, '() => { window.vistazoFoco = document.activeElement;', 'blur(); }'))}

${texto('FOCO_PON', 'Y se le devuelve.', '() => window.vistazoFoco.focus({ preventScroll: true })')}

${texto('GUARDA', 'Lo que \`envia\` pone antes que la página: cuenta lo que se guarda.', trozo(F, '() => { let n = 0; for', 'window.vistazoGuarda = () => n; }'))}

${texto('MIRA_ENVIO', 'Lo que \`envia\` mira de la página antes y después de pulsar.', trozo(F, "() => ({ t: document.body.innerText, n: window.vistazoGuarda()", "join('|') })"))}

${texto('VALIDA', 'Si el formulario relleno vale.', trozo(F, '(e) => ![...e.querySelectorAll', 'checkValidity())'))}

${uno('ENVIADO', 'Lo que se dice cuando algo ya se ha enviado.', re(F, 'ENVIADO'))}
${uno('HECHO', 'Y cuando solo se ha hecho.', re(F, 'HECHO'))}
${uno('MIRONES', 'Los que cuentan visitas no son a quien se le escribe.', re(F, 'MIRONES'))}
${uno('INOCENTES', 'Errores que salen en webs que van bien.', re(V, 'INOCENTES'))}
${uno('NO_ESTA', 'Lo que dice una página que no existe.', re(V, 'NO_ESTA'))}
${uno('NO_ENTRA', 'Lo que dice una que no deja entrar a programas.', re(V, 'NO_ENTRA'))}

/// A quién se le cuenta que alguien ha entrado, y cómo es la dirección a la que se avisa.
pub const AVISADOS: [(str, str); ${avisados.length}] = [
${avisados.map(([n, r]) => `    (${entreComillas(n)}, ${entreComillas(r.source)}),`).join('\n')}
]

${uno('COPIA', 'El programa de los botones de copiar del informe, con un hueco para «Copiado».', copia)}
`);
