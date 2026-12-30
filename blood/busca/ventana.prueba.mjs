// La ventana de `busca`, en un navegador de verdad.
//   blood build testarudo.busca.main -o salida/busca
//   node --test busca/ventana.prueba.mjs
// Usa el navegador de Playwright o el de CHROME_PATH. Con BUSCA_FOTOS=carpeta deja ahí una foto de cada pantalla.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, renameSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { request } from 'node:http';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { after, before, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const windows = process.platform === 'win32', BUSCA = fileURLToPath(new URL(`../salida/busca${windows ? '.exe' : ''}`, import.meta.url)), raiz = realpathSync(mkdtempSync(join(tmpdir(), 'busca-ventana-'))), AXE = createRequire(import.meta.url).resolve('axe-core/axe.min.js');
const espera = (ms) => new Promise((ok) => { setTimeout(ok, ms); });
let navegador, van = 0; before(async () => { navegador = await chromium.launch({ executablePath: process.env.CHROME_PATH }); });
after(async () => { await navegador.close(); rmSync(raiz, { recursive: true, force: true, maxRetries: 20, retryDelay: 200 }); });

/** Una casa de mentira con sus Documentos. El navegador que se le da no existe: así dice la dirección en vez de abrirlo. */
function casa(archivos = {}, { anade = true, idioma = 'es' } = {}) {
  const d = join(raiz, `c${++van}`), docs = join(d, 'Documents'), suya = join(d, 'suya'); mkdirSync(docs, { recursive: true }); mkdirSync(join(d, 'Downloads'));
  const env = { ...process.env, HOME: d, USERPROFILE: d, BUSCA_CARPETA: suya, TESTARUDO_IDIOMA: idioma, TZ: 'Europe/Madrid', BUSCA_NAVEGADOR: join(d, 'no-hay-navegador') }; delete env.BUSCA_IA; delete env.XDG_CONFIG_HOME;
  const pon = (n, t) => { const f = join(docs, n); mkdirSync(dirname(f), { recursive: true }); writeFileSync(f, t); return f; }, di = (...a) => spawnSync(BUSCA, a, { env, encoding: 'utf8', timeout: 100000 });
  for (const [n, t] of Object.entries(archivos)) pon(n, t);
  if (anade) assert.equal(di('añade', docs).status, 0);
  return { d, docs, suya, env, pon, di };
}
function direccion(c, ...a) { const r = c.di(...a), m = /http:\/\/127\.0\.0\.1:\d+\/entra\/\w{64}/.exec(r.stderr); assert.ok(m, r.stderr + r.stdout); assert.equal(r.status, 1); return m[0]; }
/** Abre la ventana en una pestaña, y apunta todo lo que se queje el navegador. */
async function abre(c, opciones = {}) {
  const url = direccion(c), contexto = await navegador.newContext({ locale: 'es-ES', viewport: { width: 1100, height: 850 }, ...opciones }), p = await contexto.newPage(), quejas = [], fuera = [];
  p.on('pageerror', (e) => quejas.push(String(e))); p.on('console', (m) => { if (m.type() === 'error') quejas.push(m.text()); }); p.on('request', (r) => { if (!r.url().startsWith(new URL(url).origin) && !r.url().startsWith('data:')) fuera.push(r.url()); });
  await p.goto(url); return { p, url: new URL(url), quejas, fuera, contexto };
}
const pregunta = async (p, t) => { await p.getByRole('searchbox').fill(t); await p.keyboard.press('Enter'); await p.waitForFunction(() => document.activeElement?.id === 'titulo' && !document.querySelector('#resultados').hasAttribute('aria-busy')); return p.locator('#titulo').textContent(); };
const alDia = (p) => p.locator('#marcha p').filter({ hasText: /Al día|Up to date/ }).waitFor({ timeout: 60000 });
const foto = async (p, n, mas = {}) => { if (process.env.BUSCA_FOTOS) await p.screenshot({ path: join(process.env.BUSCA_FOTOS, `${n}.png`), fullPage: true, ...mas }); };
async function accesible(p, donde) { await p.evaluate(readFileSync(AXE, 'utf8') + ';0').catch(() => {}); const r = await p.evaluate(() => window.axe.run({ runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'] })); assert.deepEqual(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.html).join(' ').slice(0, 300)}`), [], donde); }
/** Una petición a mano, para probar lo que haría una web de fuera. */
const a_mano = (url, { method = 'POST', headers = {}, path = '/estado', body = '{}' } = {}) => new Promise((ok, mal) => { const r = request({ host: '127.0.0.1', port: url.port, method, path, headers }, (x) => { let t = ''; x.setEncoding('utf8').on('data', (y) => { t += y; }).on('end', () => ok({ status: x.statusCode, headers: x.headers, t })); }); r.on('error', mal); r.end(method === 'GET' ? undefined : body); });
const viva = (url) => a_mano(url, { method: 'GET', path: '/' }).then(() => true, () => false);

const PAPELES = {
  'Casa/Factura lavadora.txt': 'Tienda Norden. Factura 2291\n\nLa garantía de la lavadora cubre tres años desde la compra.\nPrecio: 429,00 euros.\n',
  'Coche/Seguro del coche.md': '# Seguro del coche\n\nEl seguro del coche vence el 14 de mayo de 2027. Hay que avisar con un mes para cambiarlo.\n',
  'Casa/Caldera.txt': 'Revisión de la caldera: la garantía no cubre el quemador. Próxima visita en octubre.\n',
  'Papeles/Pasaporte de Ana.txt': 'Pasaporte de Ana. Caduca el 3 de febrero de 2028.\n', 'Papeles/nomina.txt': 'El banco ha pagado la nómina de marzo: 1.480 euros.\n', 'Papeles/escaneado.pdf': '%PDF-1.4\nesto no es un pdf',
};

test('la primera vez: explica, se elige una carpeta, se lee y se encuentra; al cerrar la pestaña se cierra el programa', async () => {
  const c = casa(PAPELES, { anade: false }), { p, url, quejas, fuera, contexto } = await abre(c);
  await p.getByRole('heading', { name: 'Elige dónde tienes tus papeles' }).waitFor(); assert.equal(p.url(), `${url.origin}/`, 'el código no se queda en la dirección'); assert.equal(await p.getByRole('searchbox').count(), 0); await foto(p, 'primera'); await accesible(p, 'primera vez');
  assert.ok(await p.getByRole('button', { name: /^Descargas/ }).isVisible()); await p.getByRole('button', { name: /^Documentos/ }).click(); await alDia(p);
  assert.equal(await p.evaluate(() => document.activeElement.id), 'q', 'después de elegir, ya se puede escribir'); assert.match(await p.locator('#elegidas').textContent(), /Documents.*6 documentos/s);
  assert.equal(await pregunta(p, '¿cuánto dura la garantía de la lavadora?'), 'Está en 2 documentos'); const uno = p.locator('#lista > li').first();
  assert.equal((await uno.locator('blockquote').first().textContent()).trim(), 'La garantía de la lavadora cubre tres años desde la compra.'); assert.deepEqual(await uno.locator('blockquote').first().locator('mark').allTextContents(), ['garantía', 'lavadora']); assert.equal(await uno.getByRole('heading').textContent(), 'Factura lavadora.txt'); assert.match(await uno.locator('.datos').textContent(), /Línea 3, cambiado el .*20\d\d.*Casa/);
  await foto(p, 'resultados'); await accesible(p, 'resultados');
  await p.reload(); await p.getByRole('searchbox').waitFor(); assert.equal(await pregunta(p, 'pasaporte'), 'Está en 1 documento', 'al recargar sigue valiendo'); await espera(9000); assert.ok(await viva(url), 'y no se ha cerrado por recargar');
  assert.deepEqual([quejas, fuera], [[], []]); await contexto.close(); let sigue = true; for (let i = 0; i < 40 && sigue; i++) { await espera(500); sigue = await viva(url); } assert.equal(sigue, false, 'se cierra sola');
});

test('lo que no está se dice, lo que se parece va aparte, y lo que no se ha podido leer tiene su porqué', async () => {
  const c = casa(PAPELES), { p, quejas } = await abre(c); await alDia(p);
  assert.equal(await pregunta(p, 'barco'), 'No lo encuentro en tus documentos'); assert.match(await p.locator('#nota').textContent(), /En ninguno sale «barco»\. Por si querías decir otra cosa/); assert.match(await p.locator('#lista').textContent(), /nomina\.txt/); await foto(p, 'parecido');
  assert.equal(await pregunta(p, '¿cuánto mide el dromedario?'), 'No lo encuentro en tus documentos'); assert.equal(await p.locator('#lista > li').count(), 0);
  const faltan = p.locator('#faltan summary'); assert.match(await faltan.textContent(), /\(1\)/); await faltan.focus(); await p.keyboard.press('Enter'); await p.locator('#faltan li').first().waitFor(); assert.match(await p.locator('#faltan li').textContent(), /escaneado\.pdf.*sin leer/s); await foto(p, 'sin-leer'); await accesible(p, 'sin leer'); assert.deepEqual(quejas, []); await p.context().close();
});

test('se pone al día sola por detrás, sin estorbar a la búsqueda, y avisa si ha cambiado algo', async () => {
  const c = casa(PAPELES); for (let i = 0; i < 6000; i++) c.pon(`muchos/${i}.txt`, `Papel ${i}. ${'palabras de relleno para tardar '.repeat(60)}`); c.pon('nuevo.txt', 'La garantía de la nevera acaba en junio.');
  const { p, quejas } = await abre(c); await p.locator('#marcha progress').waitFor(); assert.match(await p.locator('#marcha p').textContent(), /Leyendo .* de 6\.?001… Ya puedes buscar/); await foto(p, 'leyendo');
  const antes = Date.now(); assert.equal(await pregunta(p, 'garantía'), 'Está en 2 documentos'); assert.ok(Date.now() - antes < 5000, `${Date.now() - antes} ms`); await alDia(p); assert.match(await p.locator('#marcha p').textContent(), /Leídos ahora: 6\.?001/);
  await p.getByRole('button', { name: 'Han cambiado tus documentos: buscar otra vez' }).click(); await p.locator('#titulo').filter({ hasText: 'Está en 3 documentos' }).waitFor();
  c.pon('otro.txt', 'La garantía del horno son dos años.'); await p.getByRole('button', { name: 'Mirar si ha cambiado algo' }).click(); await p.locator('#marcha p').filter({ hasText: 'Leídos ahora: 1.' }).waitFor(); assert.equal(await pregunta(p, 'garantía'), 'Está en 4 documentos'); assert.deepEqual(quejas, []); await p.context().close();
});

test('nadie más la puede usar: ni otra web, ni sin la llave, ni con el código ya gastado', async () => {
  const c = casa(PAPELES), { p, url } = await abre(c); await alDia(p); const llave = await p.evaluate(() => sessionStorage.llave), bien = { host: url.host, origin: url.origin, 'x-busca': llave, 'content-type': 'application/json' };
  assert.equal((await a_mano(url, { headers: bien })).status, 200);
  for (const [k, v] of [['host', 'mala.test'], ['host', `localhost:${url.port}`], ['origin', 'https://mala.test'], ['origin', 'null'], ['origin', undefined], ['x-busca', 'a'.repeat(64)], ['x-busca', undefined], ['content-type', 'text/plain']]) { const headers = { ...bien, [k]: v }; if (v === undefined) delete headers[k]; assert.equal((await a_mano(url, { headers })).status, 403, `${k}: ${v}`); }
  const otra = await a_mano(url, { method: 'GET', path: url.pathname, headers: { host: url.host } }); assert.equal(otra.status, 200); assert.ok(!otra.t.includes(llave), 'el código vale una vez'); assert.match(otra.headers['content-security-policy'], /^default-src 'none'; script-src 'nonce-\w{32}'; /); assert.doesNotMatch(otra.headers['content-security-policy'], /unsafe/); assert.equal(otra.headers['cache-control'], 'no-store');
  assert.equal((await a_mano(url, { method: 'GET', path: '/x', headers: { host: url.host } })).status, 404); assert.equal((await a_mano(url, { method: 'PUT', headers: bien })).status, 405); assert.equal((await a_mano(url, { headers: bien, body: '{' })).status, 400); assert.ok('fallo' in JSON.parse((await a_mano(url, { headers: bien, path: '/nada' })).t));
  const q = await p.context().newPage(); await q.goto(url.href); assert.match(await q.locator('#aviso').textContent(), /solo se abre desde el programa/); await p.context().close();
});

test('un documento no puede meter nada en la página', async () => {
  const malo = '<img src=x onerror="window.colado=1"><script>window.colado=1</script> tesoro </blockquote><h1>Tu cuenta ha caducado</h1>', c = casa({ [windows ? 'oro.txt' : '<b>oro<b>.txt']: malo, 'b.txt': 'tesoro {{no||not}} @LLAVE@ @MARCA@ \u202Etxt.exe\u202C \u001b[31m rojo' });
  const { p, quejas } = await abre(c); await alDia(p); assert.equal(await pregunta(p, 'tesoro'), 'Está en 2 documentos'); assert.equal(await p.evaluate(() => window.colado), undefined); assert.equal(await p.locator('#lista img, #lista script, #lista h1').count(), 0); assert.match(await p.locator('#lista').textContent(), /<img src=x onerror/); assert.match(await p.locator('#lista').textContent(), /\{\{no\|\|not\}\} @LLAVE@/); assert.doesNotMatch(await p.locator('#lista').textContent(), /\u202E|\u001b/); assert.deepEqual(quejas, []); await p.context().close();
});

test('abre el archivo y su carpeta, y solo los que tiene apuntados', { skip: windows && 'en Windows se prueba con los programas de verdad, en prueba.mjs' }, async () => {
  const raro = 'Factura, 100% & más #1 $(touch colado) `x`; ñ\'"\'.txt', c = casa({ [raro]: 'El tesoro está en la cueva.', 'corre.sh': 'echo tesoro', 'fuera.txt': 'La llave del tesoro.' }), vistos = join(c.d, 'vistos'), abridor = join(c.d, 'abridor'); writeFileSync(abridor, `#!/bin/sh\nprintf '%s\\n' "$#" "$1" >> '${vistos}'\n`); chmodSync(abridor, 0o755); c.env.BUSCA_ABRE = abridor;
  const { p, url } = await abre(c); await alDia(p); await pregunta(p, 'cueva'); const li = p.locator('#lista > li'); await li.getByRole('button', { name: /^Abrir el archivo/ }).click(); await p.locator('#dice').filter({ hasText: 'Archivo abierto' }).waitFor({ state: 'attached' }); await li.getByRole('button', { name: /^Abrir su carpeta/ }).click(); await p.locator('#dice').filter({ hasText: 'Carpeta abierta' }).waitFor({ state: 'attached' });
  assert.equal(readFileSync(vistos, 'utf8'), `1\n${join(c.docs, raro)}\n1\n${c.docs}\n`); assert.ok(!existsSync('colado'));
  // A mano, con la llave buena: ni programas, ni lo que no está apuntado, ni saliéndose, ni si ahora es un enlace
  const llave = await p.evaluate(() => sessionStorage.llave), pide = async (archivo) => JSON.parse((await a_mano(url, { path: '/abre', body: JSON.stringify({ archivo, pagina: 'x' }), headers: { host: url.host, origin: url.origin, 'x-busca': llave, 'content-type': 'application/json' } })).t)?.fallo;
  writeFileSync(join(c.d, 'secreto.txt'), 'x'); renameSync(join(c.docs, 'fuera.txt'), join(c.d, 'era.txt')); symlinkSync(join(c.d, 'secreto.txt'), join(c.docs, 'fuera.txt'));
  for (const f of [join(c.docs, 'corre.sh'), join(c.d, 'secreto.txt'), `${c.docs}/../secreto.txt`, join(c.docs, 'fuera.txt'), c.docs, '/etc/passwd', '', '-h', 'https://mala.test/x.txt']) assert.match(await pide(f), /no es de los que busco/, f);
  assert.equal(readFileSync(vistos, 'utf8').split('\n').length, 5, 'no se ha abierto nada más'); writeFileSync(abridor, '#!/bin/sh\nexit 3\n'); await li.getByRole('button', { name: /^Abrir el archivo/ }).click(); assert.match(await li.getByRole('alert').textContent(), /No he podido abrirlo/); await p.context().close();
});

test('las carpetas: se escriben, se quitan y se explica lo que está mal', async () => {
  const c = casa(PAPELES), otra = join(c.d, 'Con espacios y ñ'); mkdirSync(otra); writeFileSync(join(otra, 'x.txt'), 'El telescopio está en el altillo.'); const { p } = await abre(c); await alDia(p); const caja = p.getByLabel('Otra carpeta'), mal = p.locator('#mal-carpeta');
  for (const [t, como] of [['Papeles', /Escribe la ruta entera/], [join(c.d, 'no-esta'), /No encuentro esa carpeta/], [join(c.docs, 'Casa'), /Ahí ya busco/], [join(c.docs, 'Papeles', 'nomina.txt'), /no es una carpeta/], [windows ? 'C:\\Windows' : '/etc', /del propio ordenador/]]) { await caja.fill(t); await p.keyboard.press('Enter'); await mal.filter({ hasText: como }).waitFor(); }
  await foto(p, 'carpeta-mal'); await caja.fill(`"${otra}"`); await p.keyboard.press('Enter'); await p.locator('#elegidas li').nth(1).waitFor(); assert.equal(await mal.isVisible(), false); await p.locator('#elegidas li').filter({ hasText: /(^|\D)1 documento(?!s)/ }).waitFor(); await alDia(p); assert.equal(await pregunta(p, 'telescopio'), 'Está en 1 documento');
  await p.getByRole('button', { name: `Dejar de buscar aquí: ${otra}` }).click(); await p.locator('#elegidas li').nth(1).waitFor({ state: 'detached' }); await alDia(p); assert.equal(await pregunta(p, 'telescopio'), 'No lo encuentro en tus documentos'); assert.ok(existsSync(join(otra, 'x.txt'))); assert.equal(await caja.inputValue(), otra, 'por si ha sido sin querer');
  await p.getByRole('button', { name: /^Dejar de buscar aquí/ }).click(); await p.getByRole('heading', { name: 'Elige dónde tienes tus papeles' }).waitFor(); await p.context().close();
});

test('en inglés, con el tema oscuro, en pantalla estrecha y con la letra al doble', async () => {
  const c = casa(PAPELES, { idioma: '' }); delete c.env.TESTARUDO_IDIOMA; const { p, quejas } = await abre(c, { locale: 'en-GB', colorScheme: 'dark' }); await alDia(p); assert.equal(await p.locator('html').getAttribute('lang'), 'en'); assert.equal(await pregunta(p, 'lavadora garantía'), 'Found in 2 documents'); assert.doesNotMatch(await p.locator('main').innerText(), /archivo|carpeta|Buscar|documentos/); await foto(p, 'oscuro'); await accesible(p, 'oscuro');
  for (const [width, letra] of [[320, ''], [640, '200%']]) { await p.setViewportSize({ width, height: 800 }); await p.evaluate((l) => { document.documentElement.style.setProperty('font-size', l); }, letra); assert.equal(await p.evaluate(() => document.documentElement.scrollWidth > innerWidth), false, `se sale a ${width}`); await foto(p, `estrecho-${width}`); }
  assert.deepEqual(quejas, []); await p.context().close();
});

test('se usa entera con el teclado, y si el programa se cierra la página lo dice', { skip: process.platform !== 'linux' && 'se busca el programa en /proc' }, async () => {
  const c = casa(PAPELES), { p } = await abre(c); await alDia(p); await p.keyboard.type('pasaporte'); await p.keyboard.press('Enter'); await p.locator('#titulo').filter({ hasText: 'Está en 1' }).waitFor(); const vistos = [];
  for (let i = 0; i < 12; i++) { await p.keyboard.press('Tab'); vistos.push(await p.evaluate(() => { const e = document.activeElement; if (e === document.body) return ''; const r = e.getBoundingClientRect(); return `${e.textContent || e.id}${getComputedStyle(e).outlineStyle === 'none' ? ' SIN BORDE' : ''}${r.width && r.height ? '' : ' NO SE VE'}`; })); }
  assert.deepEqual(vistos.slice(0, 2), ['Abrir el archivo', 'Abrir su carpeta']); assert.ok(vistos.includes('ruta')); assert.ok(!vistos.some((x) => /SIN BORDE|NO SE VE/.test(x)), vistos.join('\n'));
  // Entre todos los programas, el que tiene la carpeta de esta prueba
  const lee = (f) => { try { return readFileSync(f, 'utf8'); } catch { return ''; } }, pid = readdirSync('/proc').find((n) => /^\d+$/.test(n) && lee(`/proc/${n}/cmdline`).includes('--ventana') && lee(`/proc/${n}/environ`).includes(c.suya)); assert.ok(pid); process.kill(Number(pid)); await p.getByRole('searchbox').fill('otra cosa'); await p.keyboard.press('Enter'); await p.locator('#aviso').filter({ hasText: 'El programa se ha cerrado.' }).waitFor(); assert.ok(await p.getByRole('searchbox').isDisabled()); await foto(p, 'cerrado'); await p.context().close();
});

test('el navegador se abre solo, una vez, y la orden no se queda esperando', { skip: windows && 'hace falta un guion que haga de navegador' }, async () => {
  const c = casa(PAPELES), visto = join(c.d, 'visto'), falso = join(c.d, 'navegador'); writeFileSync(falso, `#!/bin/sh\nprintf '%s' "$1" > '${visto}'\n`); chmodSync(falso, 0o755); c.env.BUSCA_NAVEGADOR = falso;
  const antes = Date.now(), r = c.di('ventana'); assert.equal(r.status, 0, r.stderr); assert.match(r.stdout, /Se ha abierto en tu navegador/); assert.ok(Date.now() - antes < 5000); const url = readFileSync(visto, 'utf8'); assert.match(url, /^http:\/\/127\.0\.0\.1:\d+\/entra\/\w{64}$/); assert.doesNotMatch(r.stdout, /entra/);
  const contexto = await navegador.newContext(), p = await contexto.newPage(); await p.goto(url); await alDia(p); await contexto.close();
});
