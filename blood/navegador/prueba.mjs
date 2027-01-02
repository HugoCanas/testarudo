// El navegador de verdad contra páginas de este mismo ordenador.
//   blood build testarudo.navegador.main -o salida/navegador
//   node --test navegador/prueba.mjs          (CHROME_PATH=…; como root, TESTARUDO_SIN_CAJA=1)
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createInterface } from 'node:readline';
import { after, before, test } from 'node:test';
import { fileURLToPath } from 'node:url';

const WINDOWS = process.platform === 'win32', PROGRAMA = fileURLToPath(new URL(`../salida/navegador${WINDOWS ? '.exe' : ''}`, import.meta.url));
const raiz = mkdtempSync(join(tmpdir(), 'nav-')), abiertos = new Set(), pedidas = [];
const pausa = (ms) => new Promise((ok) => { setTimeout(ok, ms); });
const hasta = async (f, que, ms = 15000) => { const fin = Date.now() + ms; while (!f()) { if (Date.now() > fin) throw new Error(`No ha llegado: ${que}`); await pausa(50); } };

const PAGINAS = {
  '/': `<title>Inicio</title><form action="/enviado"><input name="nombre" value="viejo"><input name="b"><button>Enviar</button></form>
    <img src="/foto.png"><video src="/peli.mp4" autoplay></video><style>@font-face{font-family:x;src:url(/letra.woff2)}body{font-family:x}</style>`,
  '/dialogos': `<title>Diálogos</title><script>alert('hola'); var contestado = confirm('¿Borrar todo?')</script>`,
  '/otra': '<title>Otra</title>',
};
const web = createServer((q, r) => {
  pedidas.push(q.url);
  const ruta = q.url.split('?')[0];
  if (ruta === '/nunca') return; // no contesta
  if (ruta === '/a-medias') { r.writeHead(200, { 'content-type': 'text/html' }); r.write('<title>A medias</title><p>empieza'); return; }
  if (ruta === '/bajar') { r.writeHead(200, { 'content-disposition': 'attachment; filename="x.bin"' }); r.end('datos'); return; }
  r.writeHead(PAGINAS[ruta] ? 200 : 404, { 'content-type': 'text/html; charset=utf-8' });
  r.end(PAGINAS[ruta] ?? `<title>Recibido</title>`);
});
let base;
before(() => new Promise((ok) => web.listen(0, '127.0.0.1', () => { base = `http://127.0.0.1:${web.address().port}`; ok(); })));
after(() => { for (const p of abiertos) p.kill('SIGKILL'); web.closeAllConnections(); web.close(); rmSync(raiz, { recursive: true, force: true, maxRetries: 20, retryDelay: 200 }); });

/** El programa en marcha. `TMPDIR` es suya, para ver que no deja carpetas. */
function abre(env = {}) {
  const suya = mkdtempSync(join(raiz, 't-'));
  const p = spawn(PROGRAMA, ['--ordenes'], { env: { ...process.env, TMPDIR: suya, TMP: suya, TEMP: suya, HTTPS_PROXY: '', ...env }, stdio: ['pipe', 'pipe', 'inherit'] });
  abiertos.add(p);
  const esperan = [], fin = new Promise((ok) => p.on('exit', (c, s) => { abiertos.delete(p); ok(c ?? s); for (const f of esperan.splice(0)) f({ ok: false, error: 'se ha cerrado el programa' }); }));
  createInterface({ input: p.stdout }).on('line', (l) => esperan.shift()?.(JSON.parse(l)));
  const manda = (orden, mas = {}) => new Promise((ok) => { esperan.push(ok); p.stdin.write(`${JSON.stringify({ orden, ...mas })}\n`); });
  /** Lo que contesta, que tiene que haber ido bien. */
  const di = async (orden, mas) => { const r = await manda(orden, mas); assert.ok(r.ok, `${orden}: ${r.error}`); return r.valor; };
  const cierra = async () => { p.stdin.end(); assert.equal(await fin, 0); };
  return { p, suya, manda, di, cierra, fin, carpetas: () => readdirSync(suya).filter((n) => n.startsWith('testarudo-navegador-')) };
}
/** Los programas que quedan con esa carpeta en lo que se les dijo al abrirlos. Solo se sabe en Linux. */
const quedan = (carpeta) => (existsSync('/proc/self/cmdline') ? readdirSync('/proc').filter((n) => /^\d+$/.test(n)).filter((n) => { try { return readFileSync(`/proc/${n}/cmdline`, 'utf8').includes(carpeta); } catch { return false; } }).map(Number) : []);
const limpio = async (n) => { await hasta(() => !n.carpetas().length, 'que se borre la carpeta'); await hasta(() => !quedan(n.suya).length, 'que no queden programas'); };

const maneras = WINDOWS ? [['puerta', {}]] : [['tubería', {}], ['puerta', { TESTARUDO_CON_PUERTO: '1' }]];
for (const [como, env] of maneras) {
  test(`${como}: navegar, mirar, rellenar un formulario y hacer una foto`, { timeout: 60000 }, async () => {
    const n = abre(env), p = await n.di('abre');
    pedidas.length = 0;
    assert.equal(await n.di('ve_a', { p, url: `${base}/`, tope: 15000 }), true);
    assert.equal(await n.di('titulo', { p }), 'Inicio');
    assert.equal(await n.di('url', { p }), `${base}/`);
    assert.deepEqual(await n.di('evalua', { p, codigo: 'new Promise((ok) => setTimeout(() => ok({ a: [1, "ñ 😀", null], webdriver: navigator.webdriver }), 50))' }), { a: [1, 'ñ 😀', null], webdriver: true }, 'no esconde que es un programa');
    assert.equal((await n.manda('evalua', { p, codigo: 'nada()' })).ok, false);
    await n.di('escribe', { p, selector: '[name=nombre]', texto: 'Ana "la del 5º"' });
    await n.di('pulsa', { p, selector: '[name=b]' }); await n.di('tecla', { p, tecla: 'x' }); await n.di('tecla', { p, tecla: 'y' }); await n.di('tecla', { p, tecla: 'Backspace' });
    assert.match((await n.manda('pulsa', { p, selector: '#no-hay' })).error, /No hay nada que pulsar/);
    const foto = join(n.suya, 'f.png');
    await n.di('foto', { p, archivo: foto });
    assert.equal(readFileSync(foto).subarray(1, 4).toString(), 'PNG');
    await n.di('pulsa', { p, selector: 'button' });
    await hasta(() => pedidas.includes('/enviado?nombre=Ana+%22la+del+5%C2%BA%22&b=x'), `el formulario (${pedidas})`);
    assert.deepEqual(pedidas.filter((u) => /foto|peli|letra/.test(u)), [], 'ni imágenes, ni vídeo, ni letras');
    await n.di('ve_a', { p, url: `${base}/`, tope: 15000 });
    await n.di('tecla', { p, tecla: 'Tab' });
    // Nada se descarga: la web sigue donde estaba
    await n.manda('ve_a', { p, url: `${base}/bajar`, tope: 2000 });
    assert.equal(await n.di('titulo', { p }), 'Inicio');
    assert.match((await n.manda('ve_a', { p, url: 'http://127.0.0.1:1/', tope: 10000 })).error, /No se puede abrir/);
    await n.cierra(); await limpio(n);
  });

  test(`${como}: los diálogos se cierran solos, y una web que no acaba no cuelga nada`, { timeout: 60000 }, async () => {
    const n = abre(env), p = await n.di('abre');
    assert.equal(await n.di('ve_a', { p, url: `${base}/dialogos`, tope: 15000 }), true);
    assert.equal(await n.di('evalua', { p, codigo: 'contestado' }), false, 'a una pregunta se contesta que no');
    assert.equal(await n.di('ve_a', { p, url: `${base}/nunca`, tope: 700 }), false);
    assert.equal(await n.di('titulo', { p }), 'Diálogos');
    assert.equal(await n.di('ve_a', { p, url: `${base}/a-medias`, tope: 1500 }), false);
    assert.equal(await n.di('titulo', { p }), 'A medias');
    assert.equal(await n.di('ve_a', { p, url: `${base}/otra`, tope: 15000 }), true);
    await n.di('cierra');
    assert.deepEqual(n.carpetas(), []);
    // Después de cerrar se puede abrir otra vez
    const q = await n.di('abre');
    assert.equal(await n.di('ve_a', { p: q, url: `${base}/otra`, tope: 15000 }), true);
    await n.cierra(); await limpio(n);
  });

  test(`${como}: dos pestañas a la vez`, { timeout: 60000 }, async () => {
    const n = abre(env), a = await n.di('abre'), b = await n.di('abre');
    assert.notEqual(a, b);
    assert.equal(await n.di('ve_a', { p: a, url: `${base}/nunca`, tope: 0 }), false);
    assert.equal(await n.di('ve_a', { p: b, url: `${base}/otra`, tope: 0 }), false);
    assert.equal(await n.di('espera', { p: b, tope: 15000 }), true, 'la que no contesta no frena a la otra');
    assert.equal(await n.di('espera', { p: a, tope: 100 }), false);
    assert.equal(await n.di('titulo', { p: b }), 'Otra');
    await n.di('cierra_pestana', { p: a });
    assert.match((await n.manda('titulo', { p: a })).error, /No hay ninguna pestaña/);
    assert.equal(await n.di('titulo', { p: b }), 'Otra');
    await n.cierra(); await limpio(n);
  });

  test(`${como}: si matan el navegador a medias, se dice y no queda nada`, { timeout: 60000, skip: process.platform !== 'linux' }, async () => {
    const n = abre(env), p = await n.di('abre');
    const espera = n.manda('evalua', { p, codigo: 'new Promise(() => {})' });
    await pausa(300);
    // El navegador, no el `sh` que lo cuida
    const suyos = quedan(n.suya).filter((pid) => { const c = readFileSync(`/proc/${pid}/cmdline`, 'utf8').split('\0'); return c.some((x) => x.startsWith('--user-data-dir=')) && !c.includes('-c') && !c.some((x) => x.startsWith('--type=')); });
    assert.ok(suyos.length, 'está en marcha');
    for (const pid of suyos) process.kill(pid, 'SIGKILL');
    assert.match((await espera).error, /se ha cerrado/);
    assert.match((await n.manda('titulo', { p })).error, /se ha cerrado/);
    await limpio(n);
    assert.equal(await n.di('abre'), p + 1, 'y se puede abrir otro');
    await n.cierra(); await limpio(n);
  });

  test(`${como}: si matan el programa, el navegador se va con él`, { timeout: 60000, skip: process.platform === 'win32' }, async () => {
    for (const [senal, congelado] of [['SIGINT', false], ['SIGKILL', false], ['SIGKILL', true]]) {
      const n = abre(env); await n.di('abre');
      // Congelado no se entera de que la tubería se ha cerrado
      if (congelado) for (const pid of quedan(n.suya)) { const c = readFileSync(`/proc/${pid}/cmdline`, 'utf8').split('\0'); if (!c.includes('-c') && c.some((x) => x.startsWith('--user-data-dir=')) && !c.some((x) => x.startsWith('--type='))) process.kill(pid, 'SIGSTOP'); }
      n.p.kill(senal); await n.fin;
      await limpio(n);
    }
  });
}
