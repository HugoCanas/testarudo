// Escribe mefio/piezas.blood: el aspecto del informe de «¿Me fío?», sacado de informe.mjs, mefio.mjs y estilo.mjs. Se vuelve a hacer con: node blood/mefio/piezas.mjs
// casos/mefio.mjs compara el informe entero: si cambia el JavaScript y esto no se vuelve a hacer, sale.
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { CARNERO } from '../../estilo.mjs';
import { mefio } from '../../mefio.mjs';

const carpeta = mkdtempSync(join(tmpdir(), 'mefio-'));
await mefio('Hola', { abre: false, destino: carpeta });
const [comun, suyo] = [...readFileSync(join(carpeta, 'index.html'), 'utf8').matchAll(/<style>([^]*?)<\/style>/g)].map(([, x]) => x);
rmSync(carpeta, { recursive: true });
/** Un texto entre comillas de Blood. Allí el `$` mete una variable, y para poner uno hay que escribir dos. */
const entreComillas = (s) => `"${s.replace(/[\\"]/g, '\\$&').replace(/\$/g, '$$$$')}"`;
const lineas = (nombre, dice, t) => { const l = t.split('\n'); return `/// ${dice}\npub const ${nombre}: [str; ${l.length}] = [\n${l.map((x) => `    ${entreComillas(x)},`).join('\n')}\n]`; };

writeFileSync(fileURLToPath(new URL('piezas.blood', import.meta.url)), `/// Hecho por piezas.mjs con lo que hay en informe.mjs, mefio.mjs y estilo.mjs: no se toca a mano.
namespace testarudo.mefio.piezas

${lineas('ESTILO', 'El aspecto que tienen todos los informes, línea a línea.', comun)}

${lineas('SUYO', 'Lo que solo lleva este. El color de arriba depende de lo que salga, y va delante.', suyo.replace(/^header\{background:[^}]+\}/, '').replaceAll('}.', '}\n.'))}

${lineas('CARNERO', 'El dibujo de arriba, trozo a trozo.', CARNERO.replaceAll('><', '>\n<'))}
`);
