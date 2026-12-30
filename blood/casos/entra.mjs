// entra.mjs contra entra/. Es un programa: se ejecuta entero, y en vez de abrir la herramienta se apunta cuál iba a abrir y con qué.
import { ok } from 'node:assert/strict';
import cp from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { syncBuiltinESMExports } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { leFaltan } from '../../actualiza.mjs';
import { ORDENES } from '../../ordenes.mjs';
import { TEXTOS } from '../azar.mjs';

const SUYO = new URL('../../entra.mjs', import.meta.url).href, { version } = JSON.parse(readFileSync(new URL('../../package.json', import.meta.url), 'utf8'));
let veces = 0;

/** Lo que hace entra.mjs con esos argumentos: lo que dice y con qué número acaba, o qué abre. */
async function aqui(args) {
  const deAntes = { spawn: cp.spawn, log: console.log, argv: process.argv, exitCode: process.exitCode };
  let dice, abre;
  try {
    cp.spawn = (programa, [archivo, ...suyos]) => { ok(programa === process.execPath); abre = [archivo.split(/[\\/]/).at(-1), ...suyos]; return { on() {} }; };
    syncBuiltinESMExports();
    console.log = (t) => { dice = `${dice ?? ''}${t}\n`; };
    process.argv = [process.execPath, new URL(SUYO).pathname, ...args]; process.exitCode = undefined;
    await import(`${SUYO}?${veces++}`); // con otro nombre, Node lo ejecuta otra vez
    return abre ?? [dice, process.exitCode ?? 0];
  } finally { cp.spawn = deAntes.spawn; syncBuiltinESMExports(); console.log = deAntes.log; process.argv = deAntes.argv; process.exitCode = deAntes.exitCode; }
}
/** En otro idioma hay que abrir otro Node. Solo para lo que no abre ninguna herramienta. */
function aparte(idioma, args) {
  const r = cp.spawnSync(process.execPath, [new URL(SUYO).pathname, ...args], { encoding: 'utf8', env: { ...process.env, TESTARUDO_IDIOMA: idioma } });
  return [r.stdout, r.status];
}
/** Lo que dice la puerta de una carpeta a la que le faltan archivos: se abre de verdad la que está ahí. */
const diceFalta = (idioma, carpeta, archivo) => cp.spawnSync(process.execPath, [join(carpeta, 'entra.mjs'), ORDENES.find((o) => o.archivo === archivo).nombres[0]], { encoding: 'utf8', env: { ...process.env, TESTARUDO_IDIOMA: idioma } }).stdout;
export const funciones = { hace: (idioma, args) => (idioma === 'es' ? aqui(args) : aparte(idioma, args)), leFaltan, diceFalta };

const NOMBRES = ORDENES.flatMap((o) => o.nombres), INGLES = ['language', 'lang', 'yes', 'always', 'only-open', 'on-github', 'where', 'send', 'forget', 'email', 'ai', 'sure', 'no-ai', 'pages', 'strict', 'open'];
const OPCIONES = [...INGLES.flatMap((x) => [`--${x}`, `--${x}=a=b`, `--${x}=`]), '--si', '--Yes', '--yes ', '---yes', '--', '--=x', '--yes\n', '--yes=\n\n', '--constructor', '--lang1=x', '-yes', 'yes', '--é'];
const SITIOS = ['mi-web.com', 'localhost', 'localhost:3000', 'localhosta', 'Localhost', 'https://x', 'casos', 'azar.mjs', './', '..', '/', 'no-esta', 'a b', '.', ':', 'C:\\x'];

/** Una carpeta con esos archivos. */
const carpetaCon = (l) => { const d = mkdtempSync(join(process.env.TESTARUDO_CARPETA, 'copia-')); for (const [f, t] of Object.entries(l)) { mkdirSync(dirname(join(d, f)), { recursive: true }); writeFileSync(join(d, f), t); } return d; };
const AQUI = fileURLToPath(new URL('../..', import.meta.url)), DE_LA_PUERTA = ['entra.mjs', 'actualiza.mjs', 'ajustes.mjs', 'idioma.mjs', 'en.mjs', 'frases.mjs', 'ordenes.mjs', 'package.json'];

export function* casos({ elige, entero, uno, texto, varias }, cuantos) {
  // Media carpeta: la que queda al abrir el ZIP por dentro
  const NOMBRES_MJS = ['a.mjs', 'b.mjs', 'c.mjs', 'd/e.mjs', 'd/a.mjs'], linea = () => { const n = elige([...NOMBRES_MJS, 'no.mjs', 'ñ.mjs', 'x.js', '../a.mjs']); return elige([`import './${n}';`, `import { x } from './${n}';`, `import a, { b as c } from './${n}'`, `export * from './${n}';`, `import { x } from "./${n}";`, ` import './${n}';`, `const x = await import('./${n}');`, `import {\n  x,\n} from './${n}';`, `import 'node:fs'; import './${n}';`, '// import nada', '😀', '']); };
  for (let i = 0; i < Math.min(cuantos, 300); i++) { const van = NOMBRES_MJS.filter(() => uno() < 0.7); yield ['leFaltan', carpetaCon(Object.fromEntries([...van.map((n) => [n, varias(entero(0, 5), linea).join(elige(['\n', '\n', '\r\n']))]), ...['package.json', 'package-lock.json', 'casa.html'].filter(() => uno() < 0.7).map((n) => [n, ''])])), elige([['a.mjs'], ['b.mjs', 'a.mjs'], ['no.mjs'], []])]; }
  yield ['leFaltan', AQUI, ORDENES.map((o) => o.archivo)];
  for (const [idioma, archivo] of [['es', 'mefio.mjs'], ['en', 'mefio.mjs'], ['es', 'actualiza.mjs']]) { const d = carpetaCon({}); for (const f of DE_LA_PUERTA) copyFileSync(join(AQUI, f), join(d, f)); yield ['diceFalta', idioma, d, archivo]; }

  const de = (args) => ['hace', 'es', args, version];
  yield de([]);
  for (const x of ['-h', '--help', '--ayuda', 'ayuda', 'help', '-v', '--version', 'Ayuda', '-H', ...NOMBRES, ...NOMBRES.map((n) => n.toUpperCase()), ...SITIOS, ...TEXTOS, ...OPCIONES]) yield de([x]);
  for (const n of ORDENES.map((o) => o.nombres[0])) for (const x of OPCIONES) yield de([n, x, 'y']);
  for (const x of ['help', 'nada de nada', '-v', 'uno «dos»']) yield ['hace', 'en', [x], version];
  for (let i = 0; i < Math.min(cuantos, 3000); i++) yield de([elige([...NOMBRES, ...SITIOS, texto(3)]), ...varias(entero(0, 4), () => elige([...OPCIONES, texto(4)]))]);
}
