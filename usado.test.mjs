// node --test usado.test.mjs
import assert from 'node:assert/strict';
import { mkdir, mkdtemp, readFile, symlink, unlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { it } from 'node:test';
import { AJUSTES, pide } from './ajustes.mjs';
import { informe, pinta } from './informe.mjs';
import { abre, web } from './manos-web.mjs';
import { cuaderno, encargo } from './testarudo.mjs';
import { vigila } from './usado.mjs';

const P = (en) => ({ accion: 'pulsa', en }), dice = (m) => m.faltan.map((x) => `${x.archivo}:${x.linea} ${x.entero ? 'entero' : x.codigo}`);
/** Compila esa web, hace cada pasada como las hace Hermes y dice qué no se ha ejecutado. */
const usa = async (carpeta, sale, ...pasadas) => {
  await web(carpeta, sale);
  const casa = await abre(sale), c = cuaderno(casa.donde);
  try { for (const pasos of pasadas) { const { texto } = await c.usar({ pasos }); assert.doesNotMatch(texto, /no se puede|no hay ning/i); } return { c, casa, m: casa.codigo(c.cuentas) }; } finally { casa.cierra(); }
};
const carpeta = async (archivos) => { const d = await mkdtemp(join(tmpdir(), 'testarudo-')); for (const [r, t] of Object.entries(archivos)) { await mkdir(join(d, r, '..'), { recursive: true }); await writeFile(join(d, r), t); } return d; };

const TIENDA = {
  'web/package.json': '{"type":"module"}',
  'web/index.html': '<!doctype html><title>x</title><h1>Tienda</h1><button id="a">Añadir</button><button id="v">Vaciar</button><button id="j">Ajustes</button><p id="t">0</p><script type="module" src="/src/main.js"></script>',
  'web/src/main.js': `import { anade, pide, vacia, total } from './carrito.js';
const $ = (x) => document.getElementById(x), pinta = () => { $('t').textContent = total(); };
$('a').onclick = () => { anade(3); pinta(); };
$('v').onclick = () => {
  vacia();
  pinta();
};
$('j').onclick = async () => { const { abre } = await import('./ajustes.js'); abre($('t')); };
if (location.hash === '#pide') pide();
$('t').ondblclick = () => location.reload();
`, // esa última no sale en la lista: al irse, el navegador olvida si la ha ejecutado
  'web/src/carrito.js': `const API = 'https://la-tienda-de-mi-clase.example/api', FOTOS = 'https://la-tienda-de-mi-clase.example/fotos';
let cosas = [];
export const pide = () => fetch(API + '/cosas').then((r) => r.json());
export function anade(x) {
  cosas.push(x);
}
export function vacia() {
  cosas = [];
  document.title = FOTOS;
}
export const total = () => cosas.reduce((s, x) => s + x, 0);
export function sobra() { return 'nadie me llama y el compilador me quita'; }
`,
  'web/src/ajustes.js': `export const abre = (t) => {
  t.textContent = 'Ajustes';
  t.onclick = () => { t.textContent = 'Has pulsado los ajustes'; };
};
`,
};

it('dice qué líneas tuyas no ha ejecutado nadie, aunque la web esté compilada', async () => {
  const d = await carpeta(TIENDA); await symlink(AJUSTES.modulos, join(d, 'web', 'node_modules'), 'junction');
  try {
    const { m, c, casa } = await usa(join(d, 'web'), join(d, 'una'), [P('Añadir')]);
    assert.deepEqual(dice(m).sort(), ["src/ajustes.js:1 entero", "src/carrito.js:3 export const pide = () => fetch(API + '/cosas').then((r) => r.json());", 'src/carrito.js:7 export function vacia() {', "src/main.js:4 $('v').onclick = () => {", "src/main.js:8 $('j').onclick = async () => { const { abre } = await import('./ajustes.js'); abre($('t')); };"], 'ni nada de las librerías ni de lo que añade Vite');
    assert.equal(m.funciones - m.usadas, 4); assert.equal(m.faltan[0].entero, true, 'lo que ni se ha cargado, lo primero');
    // Se le puede contar a Hermes, pero solo si se pide
    assert.doesNotMatch(encargo(c, 'x', '', ''), /De su código/); assert.match(encargo(c, 'x', '', '', '', [], m.faltan), /De su código, esto no se ha ejecutado[^]*- src\/ajustes\.js, entero: puede ser una pantalla[^]*- src\/carrito\.js, línea 7: export function vacia\(\) \{/);
    // Y sale en el informe
    const sale = join(d, 'informe'); await informe({ c, destino: sale, nombre: 'Tienda', carpeta: d, donde: casa.donde, minutos: 3, vueltas: 1, hechas: 1, corte: '', codigo: m });
    assert.match(await readFile(join(sale, 'index.html'), 'utf8'), /El código que no se ha ejecutado<\/h2><p>De las \d+ funciones tuyas que se han cargado, 4 no se han ejecutado ni una vez, y un archivo no se ha llegado ni a cargar\.[^]*src\/carrito\.js:7<\/span><code>export function vacia\(\) \{/);
    const s = JSON.parse(await readFile(join(sale, 'sesion.json'), 'utf8')); await writeFile(join(sale, 'sesion.json'), JSON.stringify({ ...s, codigo: undefined })); await pinta(sale);
    assert.doesNotMatch(await readFile(join(sale, 'index.html'), 'utf8'), /El código que no se ha ejecutado/, 'los informes de antes no lo tienen');
  } finally { await unlink(join(d, 'web', 'node_modules')); }
});

it('se acuerda de lo ejecutado aunque la página se recargue, y con el doble de su servidor no se descuadran las líneas', async () => {
  const d = await carpeta(TIENDA), sale = join(d, 'una'); await symlink(AJUSTES.modulos, join(d, 'web', 'node_modules'), 'junction');
  try {
    await mkdir(sale); await writeFile(join(sale, 'doble.json'), JSON.stringify({ bases: ['https://la-tienda-de-mi-clase.example/api'], entra: { usuario: 'ana', clave: '1' }, datos: '{ cosas: [] }', grupos: [{ codigo: "({ datos }) => ({ 'GET /cosas': () => datos.cosas })" }] }));
    const { m } = await usa(join(d, 'web'), sale, [P('Vaciar'), { accion: 'recarga' }], [P('Ajustes')]);
    assert.deepEqual(dice(m).sort(), ["src/ajustes.js:3 t.onclick = () => { t.textContent = 'Has pulsado los ajustes'; };", "src/carrito.js:3 export const pide = () => fetch(API + '/cosas').then((r) => r.json());", 'src/carrito.js:4 export function anade(x) {', "src/main.js:3 $('a').onclick = () => { anade(3); pinta(); };"]);
  } finally { await unlink(join(d, 'web', 'node_modules')); }
});

it('si queda algo de una página que ya no está, no se inventa de qué línea es', async () => {
  // En Windows el navegador sigue contando un rato lo de la página anterior, sin decir dónde empieza cada trozo
  const cuenta = (scriptId, url) => ({ scriptId, url: `http://x.test${url}`, functions: [{ functionName: 'f', ranges: [{ startOffset: 3, endOffset: 40, count: 1 }] }] }), oye = {};
  const cdp = { on(que, hace) { oye[que] = hace; }, async send(que) { if (que === 'Debugger.enable') oye['Debugger.scriptParsed']({ scriptId: '2', startLine: 4, startColumn: 8 }); return { result: [cuenta('1', '/'), cuenta('2', '/otra.html'), cuenta('3', '/js/util.js')] }; } };
  const toma = await vigila({ url: () => 'http://x.test/otra.html', context: () => ({ newCDPSession: async () => cdp }) });
  assert.deepEqual([...(await toma()).keys()], ['/otra.html\n4,8', '/js/util.js']);
});

it('si el navegador no contesta cuando va a tomar nota, la suelta: la web no se queda parada', async () => {
  const d = await carpeta({ 'dist/index.html': '<title>Una</title><button onclick="salta()">Saltar</button><script>function salta() { location.href = "dos.html"; }</script>', 'dist/dos.html': '<title>Dos</title>' }), { donde, cierra } = await abre(d), nav = await pide('playwright').chromium.launch();
  try {
    const p = await nav.newPage(), cdp = await p.context().newCDPSession(p), manda = cdp.send.bind(cdp); let callado = false;
    cdp.send = (que, ...mas) => (callado && que === 'Profiler.takePreciseCoverage' ? new Promise(() => {}) : manda(que, ...mas));
    await vigila(Object.assign(Object.create(p), { context: () => ({ newCDPSession: async () => cdp }), addInitScript: (...a) => p.addInitScript(...a), url: () => p.url() }), true);
    await p.goto(donde); callado = true; await p.click('button', { noWaitAfter: true }); await p.waitForURL('**/dos.html', { timeout: 5000 });
    assert.equal(await p.title(), 'Dos');
  } finally { await nav.close(); cierra(); }
});

it('también en una web de clase, con el código dentro del HTML y en varias páginas', async () => {
  const d = await carpeta({
    'web/index.html': '<!doctype html>\n<title>x</title>\n<button onclick="saluda()">Saludar</button> <button onclick="despide()">Despedir</button> <a href="otra.html">Otra</a> <button onclick="entra()">Entrar</button>\n<p id="t"></p>\n<script>\n  function saluda() {\n    document.getElementById("t").textContent = mayus("hola");\n  }\n  function despide() {\n    document.getElementById("t").textContent = "adiós";\n  }\n  function entra() { location.href = "otra.html"; }\n</script>\n<script src="js/util.js"></script>\n',
    'web/js/util.js': 'function mayus(t) {\n  return t.toUpperCase();\n}\n\nfunction minus(t) {\n  return t.toLowerCase();\n}\n',
    'web/otra.html': '<!doctype html><title>y</title><h1>Otra</h1><button onclick="cuenta()">Contar</button><p id="n">0</p><script src="js/util.js"></script>\n<script>let n = 0;\nfunction cuenta() { n++; document.getElementById("n").textContent = n; }\nfunction borra() { n = 0; }\n</script>',
  });
  const { m } = await usa(join(d, 'web'), join(d, 'sale'), [P('Saludar')], [P('Otra'), P('Contar')], [P('Entrar')]);
  assert.deepEqual(dice(m).sort(), ['index.html:9 function despide() {', 'js/util.js:5 function minus(t) {', 'otra.html:4 function borra() { n = 0; }']); assert.deepEqual([m.funciones, m.usadas], [7, 4], 'la que se lleva a otra página también cuenta como ejecutada');
  // Si solo está lo compilado, sin mapa, no se sabe de quién es cada cosa: mejor nada que inventar
  const e = await carpeta({ 'web/dist/index.html': '<title>x</title><h1>Hola</h1><script src="a.js"></script>', 'web/dist/a.js': `function a(){return 1}function b(){return 2}a();${'/**/'.repeat(200)}`, 'web/package.json': '{}' });
  assert.equal((await usa(join(e, 'web'), join(e, 'sale'), [])).m, undefined);
});
