// node --test entrega.test.mjs
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdir, mkdtemp, readdir, readFile, stat, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { it } from 'node:test';
import { descomprime, entrega, repasa, reune, zip } from './entrega.mjs';

/** Una carpeta nueva con esos archivos. */
const carpeta = async (archivos) => { const d = join(await mkdtemp(join(tmpdir(), 'testarudo-')), 'mi trabajo'); for (const [n, t] of Object.entries(archivos)) { await mkdir(dirname(join(d, n)), { recursive: true }); await writeFile(join(d, n), t); } return d; };
const avisos = async (archivos) => { const d = await carpeta(archivos), { van, fuera } = await reune(d); return repasa(van, fuera, d); };
const BINARIO = Buffer.from(Array.from({ length: 5000 }, (_, i) => (i * 7919) % 251)), WEB = { 'README.md': 'Abre index.html', 'package.json': '{}', 'vite.config.js': '', 'index.html': '<script src="/src/main.js"></script>', 'src/main.js': '' };

it('hace un ZIP sin lo que sobra, con sus eñes, que abre el programa del sistema', async () => {
  const van = { ...WEB, 'src/año.txt': 'mañana', 'arranca.sh': 'echo hola', 'src/vacio.txt': '', 'src/foto.png': BINARIO, '.gitignore': 'dist', '.env.example': 'VITE_X=pon la tuya' };
  const sobra = { 'node_modules/a/index.js': 'x', 'dist/index.html': 'x', '.git/config': 'x', '.vscode/a.json': '{}', '.env': 'VITE_X=secretisimo', 'src/Thumbs.db': 'x', 'src/~$notas.docx': 'x' };
  const d = await carpeta({ ...van, ...sobra }), r = await reune(d), f = `${d}.zip`, limpio = await mkdtemp(join(tmpdir(), 'testarudo-'));
  assert.deepEqual(r.van.map((a) => a.nombre).sort(), Object.keys(van).sort());
  assert.deepEqual(Object.fromEntries(r.fuera.map((x) => [x.nombre, x.motivo])), { 'node_modules/': 'se vuelve a generar', 'dist/': 'se vuelve a generar', '.git/': 'es de tus herramientas', '.vscode/': 'es de tus herramientas', '.env': 'tiene datos secretos', 'src/Thumbs.db': 'sobra', 'src/~$notas.docx': 'sobra' });
  assert.equal(await zip(f, 'trabajo', r.van), (await readFile(f)).length); await descomprime(f, limpio);
  for (const [n, t] of Object.entries(van)) assert.deepEqual(await readFile(join(limpio, 'trabajo', n)), Buffer.from(t), n);
  if (process.platform !== 'win32') assert.deepEqual(await Promise.all(['arranca.sh', 'index.html'].map(async (n) => ((await stat(join(limpio, 'trabajo', n))).mode & 0o111) !== 0)), [true, false], 'lo que se ejecuta se puede ejecutar');
  // Cada herramienta deja lo suyo en un sitio. Una carpeta que se llame igual en otra parte es tuya
  const nombres = async (x) => (await reune(await carpeta(Object.fromEntries(x.map((n) => [n, 'x']))))).van.map((a) => a.nombre).sort();
  assert.deepEqual(await nombres(['app/build.gradle.kts', 'app/build/x.apk', 'app/src/build/Casa.kt', 'local.properties', 'settings.gradle.kts']), ['app/build.gradle.kts', 'app/src/build/Casa.kt', 'settings.gradle.kts']);
  assert.deepEqual(await nombres(['ej.iml', '.idea/modules.xml', '.idea/workspace.xml', 'out/A.class', 'src/A.java']), ['.idea/modules.xml', 'ej.iml', 'src/A.java']);
  assert.deepEqual(await nombres(['symfony.lock', 'composer.json', '.env', '.env.dev', '.env.local', 'vendor/a.php', 'src/www/a.php']), ['.env', '.env.dev', 'composer.json', 'src/www/a.php', 'symfony.lock']);
  assert.deepEqual(await nombres(['build/a.txt', 'dist/b.txt', 'www/index.html']), ['build/a.txt', 'dist/b.txt', 'www/index.html']);
});

it('avisa de lo que solo va en tu ordenador, y si está bien no se inventa nada', async () => {
  const l = await avisos({ 'index.html': '<img src="Foto.png">\n<img src="no-esta.png"><link href="css/a.css"><a href="otra.html?x=1#y">', 'foto.png': '', 'css/a.css': 'a{background:url(../foto.png)}', 'otra.html': `<script>const c = "AIza${'x'.repeat(35)}"</script>`, 'Leer.java': 'new File("C:\\\\Users\\\\ana\\\\datos.txt")', 'pagina.php': '<?php include "Menu.php";', 'menu.php': '' });
  assert.deepEqual(l.map((x) => [x.grave, x.que.slice(0, 26), x.donde]), [
    [true, 'Busca algo en una carpeta ', ['Leer.java:1 → C:\\\\Users\\\\ana\\\\datos.txt']], [false, 'Un archivo no se llama igu', ['index.html:1 pide «Foto.png» y se llama «foto.png»', 'pagina.php:1 pide «Menu.php» y se llama «menu.php»']], [true, 'Pide archivos que no están', ['index.html:2 pide «no-esta.png»']],
    [false, 'Hay una clave de Google a ', ['otra.html:1 (AIzaxx…)']], [false, 'No hay nada que explique c', []]]);
  assert.deepEqual(await avisos({ ...WEB, 'src/main.js': "import x from '@/x'; import y from './y'; import './z.css'; import l from '/logo.svg'; navigate('/home/detalle'); const u = `/api/${id}`, r = 'https://a.com/B.js';", 'src/y/index.ts': '', 'src/z.css': "a{background:url('data:image/png;base64,AA')}", 'public/logo.svg': '', 'index.html': '<a href="#">a</a><a href="mailto:a@b.c">b</a><a href="/ruta/de/la/app">c</a><img src="logo.svg"><img src="{{ foto }}">' }), []);
  // De lo secreto, solo el nombre, y solo si el programa lo usa
  const env = { '.env': 'VITE_MAPA=secretisimo\nVITE_VIEJA=otro', 'src/main.js': 'import.meta.env.VITE_MAPA; import.meta.env.DEV' }, con = await avisos({ ...WEB, ...env });
  assert.deepEqual(con.map((x) => [x.grave, x.donde]), [[true, ['VITE_MAPA']]]); assert.doesNotMatch(JSON.stringify(con), /secretisimo|otro/);
  assert.deepEqual(await avisos({ ...WEB, ...env, '.env.example': 'VITE_MAPA=pon la tuya' }), []);
  assert.match((await avisos({ ...WEB, 'README.md': '# React + Vite\nThis template provides a minimal setup' }))[0].que, /viene de serie/);
});

const java = (() => { try { execFileSync('javac', ['-version'], { stdio: 'ignore' }); return true; } catch { return false; } })();
it('prueba lo que va en el ZIP como si fuera de otra persona: páginas sueltas y Java', async () => {
  const d = await carpeta({
    'index.html': '<h1>Tienda</h1><p id="n">0</p><button onclick="n.textContent++">Sumar</button><button>Adorno</button><button onclick="pagar()">Pagar</button><a href="rota.html">Otra</a><a href="#nada">Ofertas</a><img src="falta.png">', 'rota.html': '<h1>Otra</h1><script>empieza()</script>', 'LEEME.txt': 'Abre index.html', '.env': 'CLAVE=secretisimo',
    ...(java && { 'T1/src/tienda/Main.java': 'package tienda; class Main { Caja c; }', 'T1/src/tienda/Caja.java': 'package tienda; class Caja {}', 'T2/Mal.java': 'class Mal { int x = "hola"; }', 'T3/Uno.java': 'import org.junit.Test; class Uno {}', 'T3/Dos.java': 'class Dos { int y = "adios"; }', 'T4/Tildes.java': Buffer.from('class Tildes { String s = "año"; }', 'latin1') }) });
  const destino = join(d, '..', 'sale'), antes = await readdir(d, { recursive: true }), dice = [], { pagina, titulo } = await entrega({ carpeta: d, destino, avisa: (x) => dice.push(x) }), t = await readFile(pagina, 'utf8'), { pruebas } = JSON.parse(await readFile(join(destino, 'entrega.json'), 'utf8'));
  assert.deepEqual((await readdir(destino)).sort(), ['entrega.json', 'foto-1.png', 'index.html', 'mi trabajo.zip']); assert.deepEqual(await readdir(d, { recursive: true }), antes, 'la carpeta no se toca');
  assert.deepEqual(pruebas[0].salen.filter((x) => x.tipo !== 'falta' && !/móvil/.test(x.quien)).map((x) => [x.tipo, x.pagina, x.quien, x.dice].filter(Boolean).join('|')).sort(), ['abrir|rota.html|empieza is not defined', 'enlace|index.html|«Ofertas»', 'nada|index.html|«Adorno»', 'pulsar|index.html|«Pagar»|pagar is not defined'], 'el error de la otra página no se cuenta otra vez al ir a ella');
  assert.equal(titulo, `Todavía no: hay ${java ? 4 : 3} cosas que arreglar`); assert.match(t, /Sale un error al pulsar|sale un error al pulsar/); assert.match(t, /index\.html: «Pagar» → pagar is not defined/); assert.match(t, /index\.html:1 pide «falta\.png»/); assert.doesNotMatch(t, /secretisimo|undefined|NaN/);
  if (java) { assert.match(t, /Mal\.java:1: /); assert.match(t, /Dos\.java:1: /, 'lo que no usa la librería que falta se comprueba igual'); assert.doesNotMatch(t, /Main\.java|Caja\.java/); assert.match(t, /necesita librerías que no van en el ZIP[^]*org\.junit/); assert.match(t, /no están guardadas en UTF-8[^]*Tildes\.java/i); assert.doesNotMatch(t, /Tildes\.java:\d/, 'guardado como antes en Windows, compila: solo se avisa'); }
});

it('instala, compila y abre una web, y si algo de eso falla dice qué ha dicho la herramienta', async () => {
  // Un Vite de mentira: deja en dist lo que haya en la carpeta
  const VITE = "const f = require('node:fs'), t = f.readFileSync('index.html', 'utf8'); if (t.includes('MAL')) { console.error('error TS2322: esto no compila'); process.exit(1); } f.mkdirSync('dist', { recursive: true }); f.writeFileSync('dist/index.html', t);";
  const pon = async (copia) => { assert.ok(!existsSync(join(copia, 'node_modules')), 'empieza sin librerías'); await mkdir(join(copia, 'node_modules/vite/bin'), { recursive: true }); await writeFile(join(copia, 'node_modules/vite/bin/vite.js'), VITE); };
  const caso = async (html, instala = pon) => { const d = await carpeta({ ...WEB, 'package.json': '{"scripts":{"build":"node node_modules/vite/bin/vite.js build"}}', 'index.html': html, 'node_modules/vieja.js': '' }), destino = join(d, '..', 'sale'), { titulo } = await entrega({ carpeta: d, destino, avisa: () => {}, pon: instala }); return { titulo, t: await readFile(join(destino, 'index.html'), 'utf8'), ...JSON.parse(await readFile(join(destino, 'entrega.json'), 'utf8')) }; };
  const [bien, mal, sinRed, blanca] = await Promise.all([caso('<h1>Hola</h1><p id="n">0</p><button onclick="n.textContent++">Sumar</button>'), caso('<h1>MAL</h1>'), caso('<h1>x</h1>', async () => { throw new Error('npm error code ENOTFOUND'); }), caso('<div id="root"></div>')]), callada = await caso('<h1>x</h1>', async () => { throw new Error('npm error code 1'); });
  assert.equal(bien.titulo, 'Listo para entregar'); assert.match(bien.t, /class="bien"/); assert.deepEqual(bien.pruebas[0].pasos.map((p) => p.bien), [true, true, true, true]); assert.deepEqual(bien.pruebas[0].salen, []);
  assert.equal((await entrega({ carpeta: await carpeta({ 'consulta.sql': 'SELECT 1', 'README.md': 'x' }), destino: await mkdtemp(join(tmpdir(), 'testarudo-')), avisa: () => {} })).titulo, 'El ZIP está hecho, pero sin probar');
  assert.match(mal.titulo, /Todavía no/); assert.match(mal.t, /No sale bien: compilarla con npm run build[^]*error TS2322: esto no compila/);
  assert.equal(sinRed.titulo, 'El ZIP está hecho, pero sin probar'); assert.match(sinRed.t, /Hace falta Internet/);
  assert.match(blanca.t, /Se abre en blanco/); assert.match(callada.titulo, /Todavía no: hay una cosa/, 'aunque la herramienta no diga por qué falla, falla');
  const sinVite = await caso('<h1>x</h1>', async () => {}); assert.match(sinVite.titulo, /Todavía no/, 'sin haberla visto abierta no está lista'); assert.match(sinVite.t, /usa vite y no está apuntado en package\.json/);
});
