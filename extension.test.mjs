import assert from 'node:assert/strict';
import { after, describe, it } from 'node:test';
import { cp, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createServer } from 'node:http';
import { pide } from './ajustes.mjs';
import { compartidos } from './extension.mjs';
import { lee } from './fallo.mjs';
import { pathToFileURL } from 'node:url';
import { runInNewContext } from 'node:vm';

const liso = (t) => t.replaceAll('\r\n', '\n'), pausa = (ms) => new Promise((ok) => { setTimeout(ok, ms); });
it('la carpeta de la extensión lleva lo mismo que el programa', async () => {
  for (const [f, t] of Object.entries(compartidos())) assert.equal(liso(await readFile(new URL(`extension/${f}`, import.meta.url), 'utf8')), liso(t), `extension/${f} se ha quedado viejo: ejecuta node extension.mjs`);
});

it('el manifiesto pide el navegador que entiende sus colores, y que no le borren las guías si falta sitio', () => {
  const m = JSON.parse(compartidos()['manifest.json']); assert.ok(Number(m.minimum_chrome_version) >= 123, 'light-dark() es de Chrome 123'); assert.ok(m.permissions.includes('unlimitedStorage'));
});
it('al arrancar el navegador devuelve el permiso que se quedó puesto, salvo que ya haya un panel abierto', async () => {
  const oyen = {}, quita = [], ev = (n) => ({ addListener: (f) => { oyen[n] = f; } });
  runInNewContext(await readFile(new URL('extension/fondo.js', import.meta.url), 'utf8'), { chrome: { sidePanel: { setPanelBehavior: async () => {} }, runtime: { onConnect: ev('conecta'), onStartup: ev('arranca'), onInstalled: ev('instala') }, permissions: { remove: async (x) => { quita.push(...x.origins); } } } });
  oyen.arranca?.(); assert.deepEqual(quita, ['<all_urls>']); oyen.instala?.({}); assert.equal(quita.length, 2);
  let cierra; oyen.conecta({ onDisconnect: { addListener: (f) => { cierra = f; } } }); oyen.arranca(); assert.equal(quita.length, 2, 'hay un panel que lo está usando'); cierra(); assert.equal(quita.length, 3);
});

it('con el navegador en inglés no dice que está en inglés mientras los textos salgan en español', async () => {
  const d = await mkdtemp(join(tmpdir(), 'lengua-')), suya = async (frases, idioma) => { const c = await mkdtemp(join(d, 'l-')); await cp(new URL('extension/lengua.mjs', import.meta.url), join(c, 'lengua.mjs')); await cp(new URL('extension/comun/frases.mjs', import.meta.url), join(c, 'comun', 'frases.mjs')); await writeFile(join(c, 'comun', 'en.mjs'), `export const EN = ${JSON.stringify(frases)};`); globalThis.chrome = { i18n: { getUILanguage: () => idioma } }; const { di, IDIOMA, LENGUA } = await import(pathToFileURL(join(c, 'lengua.mjs')).href); return [di`Hola`, IDIOMA, LENGUA]; };
  try {
    assert.deepEqual(await suya({}, 'en-US'), ['Hola', 'es', 'es-ES']); assert.deepEqual(await suya({}, 'ca'), ['Hola', 'es', 'es-ES']);
    assert.deepEqual(await suya({ Hola: 'Hello' }, 'en-US'), ['Hello', 'en', 'en-GB'], 'en cuanto las hay, cambia solo'); assert.deepEqual(await suya({ Hola: 'Hello' }, 'es-MX'), ['Hola', 'es', 'es-ES']);
  } finally { delete globalThis.chrome; await rm(d, { recursive: true, force: true }); }
});

const CABEZA = '<!DOCTYPE html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Panadería Lola</title><style>body{font:18px/1.6 sans-serif;margin:30px}label{display:block;margin:12px 0}input,button{font:inherit}</style>';
const PAGINAS = {
  '/': `${CABEZA}<h1>Panadería Lola</h1><p>Escríbenos a lola@panaderia.example.</p><a href="/pedido">Hacer un pedido</a> <a href="/nada">Horarios</a><img src="nohay.jpg" width="90" height="60"><div style="width:700px;background:#ddd">Una tira muy ancha</div>`,
  '/cita': `${CABEZA}<h1>Cita</h1><form onsubmit="document.body.textContent = 'Pedido hecho'; return false"><label>Nombre <input name="n"></label><label>Teléfono <input type="tel" name="t"></label><label>Con quién <select name="q"><option value="">Elige</option><option value="med">Médico</option><option value="enf">Enfermería</option></select></label><label>Idioma <input name="i"></label><label>Comentarios <textarea name="c"></textarea></label><label><input type="checkbox" required> Acepto las condiciones</label><button>Pedir</button></form>`,
  '/pedido': `${CABEZA}<h1>Tu pedido</h1><form id="f"><label>Nombre <input name="nombre" required></label><label>Correo <input type="email" name="correo"></label><label>Cuántos panes <input type="number" name="n" min="1" max="20"></label><label><input type="checkbox" required> Acepto las condiciones</label><button>Pedir</button></form><script>f.onsubmit = async (e) => { e.preventDefault(); await fetch('/api/pedido', { method: 'POST' }); f.outerHTML = '<h2>Pedido hecho</h2>'; caja.suma(); };</script>`,
  '/cuenta': `${CABEZA}<h1>Tu cuenta</h1><a href="/privado">Mis facturas</a> <a href="/raro">Mis pedidos</a> <a href="/nada">Horarios</a>`,
  '/correos': `${CABEZA.replace('Panadería Lola', 'Correos | Pago de aduana')}<h1>Su paquete está retenido</h1><p>Pague 1,99 € para recibirlo.</p><iframe src="/marco" style="width:500px;height:120px"></iframe>`,
  '/marco': `${CABEZA}<label>Número de tarjeta <input autocomplete="cc-number"></label>`,
  '/pago': `${CABEZA}<h1>Pago</h1><label>Número de tarjeta <input autocomplete="cc-number" name="tarjeta" style="width:400px"></label><button type="button" onclick="this.textContent='Hecho'">Seguir</button>`,
};
const pedidas = [];
let ctx; const casa = createServer((q, r) => {
  const t = PAGINAS[q.url], suya = /sesion=1/.test(q.headers.cookie ?? ''); pedidas.push(`${q.method} ${q.url}${suya ? ' con cuenta' : ''}`);
  const da = q.url === '/privado' && suya ? 200 : q.url === '/raro' && q.method === 'HEAD' ? 405 : t ? 200 : q.url === '/api/pedido' ? 500 : 404; r.writeHead(da, { 'content-type': 'text/html; charset=utf-8', ...(q.url === '/cuenta' && { 'set-cookie': 'sesion=1; SameSite=Lax' }) }).end(t ?? 'no');
});
after(async () => { await ctx?.close(); casa.close(); casa.closeAllConnections(); });

describe('en un navegador de verdad', async () => {
  const d = await mkdtemp(join(tmpdir(), 'extension-')), e = join(d, 'e'); await cp(new URL('extension', import.meta.url), e, { recursive: true });
  // El permiso se pide en una ventana del navegador que aquí nadie puede pulsar: en esta copia ya viene dado
  const m = JSON.parse(await readFile(join(e, 'manifest.json'), 'utf8')); m.host_permissions = m.optional_host_permissions; delete m.optional_host_permissions; await writeFile(join(e, 'manifest.json'), JSON.stringify(m));
  await new Promise((ok) => { casa.listen(0, '127.0.0.1', ok); }); const web = `http://127.0.0.1:${casa.address().port}/`;
  try { ctx = await pide('playwright').chromium.launchPersistentContext(join(d, 'p'), { channel: 'chromium', headless: true, locale: 'es-ES', viewport: null, args: ['--window-size=1100,800', '--lang=es', `--disable-extensions-except=${e}`, `--load-extension=${e}`] }); } catch (x) { if (!/Executable doesn't exist/.test(x.message)) throw x; return it('necesita el Chromium de Playwright', { skip: 'npx playwright install chromium' }, () => {}); }
  const fondo = ctx.serviceWorkers()[0] ?? await ctx.waitForEvent('serviceworker'), p = ctx.pages()[0], mal = [], nueva = async (haz) => { const [x] = await Promise.all([ctx.waitForEvent('page'), haz()]); x.on('pageerror', (e) => mal.push(`${x.url()}: ${e.message}`)); await x.waitForLoadState(); return x; };
  const abrePanel = () => nueva(() => fondo.evaluate(async (u) => { const [t] = await chrome.tabs.query({ url: `${u}*` }); await chrome.windows.create({ url: `panel.html?tab=${t.id}`, type: 'popup', width: 380, height: 760, focused: false }); }, web));
  await p.goto(web); let panel = await abrePanel();
  const clic = async (l) => { await l.click({ delay: 50 }); await pausa(720); }, escribe = async (n, t) => { await clic(p.getByLabel(n)); await p.keyboard.type(t, { delay: 25 }); await pausa(200); };
  const ES = (await panel.evaluate(() => document.documentElement.lang)) === 'es'; // depende del idioma del navegador de cada ordenador
  async function encarga() { await clic(p.getByRole('link', { name: 'Hacer un pedido' })); await p.waitForURL(/pedido/); await pausa(700); await escribe('Nombre', 'Ana García'); await escribe('Correo', 'ana.garcia@correo.example'); await clic(p.getByLabel('Acepto')); await clic(p.getByRole('button', { name: 'Pedir' })); await p.getByRole('heading', { name: 'Pedido hecho' }).waitFor(); await pausa(600); }

  it('lo que se hace en una web sale explicado paso a paso, sin los datos de quien lo hace', async () => {
    await p.goto(web); await panel.click('#guia'); await panel.locator('.grabando').waitFor(); await pausa(700); await encarga();
    const ed = await nueva(() => panel.click('#termina')); await ed.locator('.barra').waitFor(); const g = await nueva(() => ed.locator('.barra button').nth(1).click()); await g.locator('.empieza').waitFor();
    const t = await g.locator('body').innerText(); if (ES) for (const x of ['Pulsa «Hacer un pedido»', 'En «Nombre» escribe tu nombre', 'En «Correo» escribe tu correo', 'Pulsa «Pedir»']) assert.ok(t.includes(x), `falta «${x}» en:\n${t}`); assert.doesNotMatch(t, /Ana García|ana\.garcia/);
    assert.ok((await g.locator('img').count()) >= 3, 'con sus fotos'); assert.ok(await g.locator('img').evaluateAll((l) => l.every((i) => i.naturalWidth > 200))); await g.close(); await ed.close();
  });
  it('un fallo sale con los pasos, lo que ha fallado por dentro y lo que hace falta para repetirlo', async () => {
    await p.goto(web); await panel.click('#fallo'); await panel.locator('.grabando').waitFor(); await pausa(700); await encarga();
    const ed = await nueva(() => panel.click('#termina')); await ed.locator('.dato textarea').first().fill('Pido y luego no hay nada'); const [baja] = await Promise.all([ed.waitForEvent('download'), ed.locator('.barra button').first().click()]), f = join(d, 'aviso.html'); await baja.saveAs(f);
    const x = lee(await readFile(f, 'utf8')); assert.equal(x.dice, 'Pido y luego no hay nada'); assert.equal(x.empieza, web); assert.deepEqual(x.pasos.map((s) => s.accion), ['pulsa', 'escribe', 'escribe', 'pulsa', 'pulsa']); assert.deepEqual(x.pasos.map((s) => s.dato).filter(Boolean), ['nombre', 'correo']);
    assert.match(x.errores[0].dice, /caja/); assert.deepEqual([x.fallan[0].que, x.fallan[0].donde, x.fallan[0].da], ['POST', '/api/pedido', 500]); await ed.close();
  });
  it('dice qué está roto en la página que se está viendo, y dónde', async () => {
    await p.goto(web); await panel.click('#revisa'); await panel.locator('#visto details').first().waitFor({ timeout: 20000 }); const t = await panel.locator('#visto').innerText(); assert.match(t, /\/nada.*404/); assert.match(t, /nohay\.jpg/);
    await panel.locator('.sitios button').first().click(); await p.locator('testarudo-marca').waitFor({ state: 'attached' });
    const v = await nueva(() => panel.locator('#visto .fila button').click()); await panel.locator('#visto details', { hasText: /390|px/ }).first().waitFor({ timeout: 15000 }); await v.close();
  });
  it('rellena el formulario sin enviarlo, y lo vacía', async () => {
    await p.goto(`${web}pedido`); await panel.locator('#visto .mandos button').first().click(); await panel.click('#rellena'); await panel.click('#inventa'); await panel.locator('#visto h1', { hasText: ES ? 'He rellenado' : 'filled' }).waitFor(); const da = () => p.evaluate(() => [...document.querySelectorAll('input')].map((x) => (x.type === 'checkbox' ? x.checked : x.value)));
    assert.deepEqual(await da(), ['Ana', 'prueba@example.com', '2', true]); await panel.locator('#visto .fila button').first().click(); await pausa(400); const l = await da(); assert.ok(l[0].length > 60); assert.equal(l[2], '20');
    await panel.locator('#visto .mandos button').nth(1).click(); await pausa(300); assert.deepEqual(await da(), ['', '', '', false]); assert.equal(await p.getByText('Pedido hecho').count(), 0);
  });
  it('reparte por las casillas lo que pone un correo, y lo que falta se lo pregunta a la IA que trae el navegador', async () => {
    await p.goto(`${web}cita`); const da = () => p.evaluate(() => [...document.querySelectorAll('input,select,textarea')].map((x) => (x.type === 'checkbox' ? x.checked : x.value))), texto = 'Hola, soy Ana García y mi teléfono es 612 34 56 78. Quería cita con la enfermera. Prefiero que me atiendan en euskera. Gracias.';
    if (await panel.locator('#visto').isVisible()) await panel.locator('#visto .mandos button').first().click(); await panel.click('#rellena'); await panel.fill('#texto', texto); await panel.click('#reparte'); const li = (t) => panel.locator('#visto .sitios li', { hasText: t }); await li('Ana García').waitFor();
    assert.deepEqual(await da(), ['Ana García', '612 34 56 78', 'enf', '', 'Prefiero que me atiendan en euskera.', false]); assert.equal(await li('condiciones').count(), 1, 'aceptar es cosa de la persona'); await li('Teléfono').locator('button').click(); await p.locator('testarudo-marca').waitFor({ state: 'attached' });
    // Una IA de mentira, con la misma forma que la del navegador
    await panel.evaluate(() => { self.preguntas = []; self.LanguageModel = { availability: async () => 'available', create: async (o) => ({ prompt: async (t, m) => { self.preguntas.push([o.initialPrompts.length, t, m.responseConstraint]); return typeof t === 'string' ? '{"c1":"euskera"}' : 'Soy Jon Etxeberria\nTel. 944 123 456'; }, destroy() {} }) }; });
    await panel.locator('#visto .mandos button').first().click(); await panel.locator('.fila button').waitFor(); assert.equal(await panel.inputValue('#texto'), texto, 'se acuerda de lo escrito'); await panel.click('#reparte'); await li('euskera').first().waitFor(); assert.equal((await da())[3], 'euskera'); const [[n, pregunta, forma]] = await panel.evaluate(() => self.preguntas); assert.equal(n, 1); assert.match(pregunta, /c1\. Idioma/); assert.deepEqual(Object.keys(forma.properties), ['c1'], 'solo lo que falta');
    await panel.locator('#visto .mandos button').first().click(); await panel.fill('#texto', ''); await panel.setInputFiles('#visto input[type=file]', { name: 'nota.png', mimeType: 'image/png', buffer: Buffer.from('iVBORw0KGgo=', 'base64') }); await panel.waitForFunction(() => document.querySelector('#texto').value.includes('Jon')); await panel.click('#reparte'); await li('Jon Etxeberria').waitFor(); assert.deepEqual((await da()).slice(0, 2), ['Jon Etxeberria', '944 123 456']); assert.equal(await p.getByText('Pedido hecho').count(), 0);
  });
  const enfocado = () => panel.evaluate(() => document.activeElement.textContent), registrados = () => panel.evaluate(async () => (await chrome.scripting.getRegisteredContentScripts()).map((x) => x.id));
  const deInicio = async (u = web) => { await panel.close(); await p.goto(u); panel = await abrePanel(); };
  it('no dice que falta un enlace que con tu cuenta sí funciona, y con ella solo pregunta', async () => {
    await deInicio(`${web}cuenta`); pedidas.length = 0; await panel.click('#revisa'); await panel.locator('#visto details').first().waitFor({ timeout: 20000 }); const t = await panel.locator('#visto').innerText();
    assert.match(t, /\/nada.*404/); assert.doesNotMatch(t, /\/privado|\/raro/); assert.ok(pedidas.includes('HEAD /privado con cuenta')); assert.deepEqual(pedidas.filter((x) => /^GET.*con cuenta/.test(x)), []);
  });
  it('«Ver dónde» trae la pestaña delante, y si la página ha cambiado lo dice', async () => {
    assert.match(await enfocado(), ES ? /cosa rota|cosas rotas/ : /./, 'el foco del teclado va al título de lo que ha salido'); const otra = await ctx.newPage(), ver = panel.locator('.sitios button').first(), activa = () => panel.evaluate(async (u) => (await chrome.tabs.query({ url: `${u}*` }))[0].active, web); assert.equal(await activa(), false);
    await ver.click(); await p.locator('testarudo-marca').waitFor({ state: 'attached' }); assert.equal(await activa(), true); await otra.close();
    await p.evaluate(() => { document.body.innerHTML = '<h1>Otra cosa</h1>'; }); await ver.click(); await panel.getByText(/Ya no está ahí/).waitFor({ timeout: 3000 });
  });
  it('al pulsar «Pausa» con el teclado, el foco se queda en su sitio', async () => {
    await deInicio(); await panel.click('#guia'); await panel.locator('#termina').waitFor(); await pausa(700); await panel.locator('#graba .mandos button').nth(1).focus(); await panel.keyboard.press('Enter'); assert.equal(await panel.locator('.grabando').innerText(), 'En pausa'); assert.equal(await enfocado(), 'Seguir'); await panel.keyboard.press('Enter'); assert.equal(await enfocado(), 'Pausa');
    await clic(p.getByRole('link', { name: 'Hacer un pedido' })); await panel.locator('.dichos li').waitFor(); assert.equal(await enfocado(), 'Pausa', 'tampoco se pierde cuando llega un paso'); await panel.locator('#graba .mandos button').first().focus(); await panel.keyboard.press('Enter'); await panel.locator('.dichos li').waitFor({ state: 'detached' }); assert.equal(await enfocado(), 'Pausa'); await panel.click('#termina'); await panel.locator('#inicio .mal').waitFor();
  });
  it('si se cierra el panel a mitad, lo grabado no se pierde', async () => {
    await deInicio(`${web}pago`); await panel.click('#guia'); await panel.locator('#termina').waitFor(); await pausa(700); await escribe('Número de tarjeta', '4111 1111 1111 1111'); await clic(p.getByRole('button', { name: 'Seguir' })); await pausa(500);
    const otro = await abrePanel(); assert.equal(await otro.locator('.medias li').count(), 0, 'la que se está grabando en otro panel no está a medias'); assert.equal((await registrados()).length, 2); await otro.close();
    const v = await panel.evaluate(async () => { const { medias } = await import('./cajon.mjs'), [x] = await medias(), e = x.v.escenas[0], [l, t, w, h] = e.tapa[0], im = await createImageBitmap(e.foto), c = new OffscreenCanvas(im.width, im.height).getContext('2d'); c.drawImage(im, 0, 0); return { todo: JSON.stringify(x), punto: [...c.getImageData(((l + w / 8) / 100) * im.width, ((t + h / 2) / 100) * im.height, 1, 1).data] }; });
    assert.doesNotMatch(v.todo, /4111/); assert.ok(v.punto.slice(0, 3).every((n, i) => Math.abs(n - [186, 192, 204][i]) < 12), `la tarjeta, borrada también de la foto: ${v.punto}`);
    await panel.close(); panel = await abrePanel(); const li = panel.locator('.medias li'); await li.waitFor(); assert.match(await li.innerText(), /a medias.*Panadería Lola/s); assert.deepEqual(await registrados(), []);
    const ed = await nueva(() => li.getByRole('button', { name: /Terminarla/ }).click()); await ed.locator('.barra').waitFor(); assert.deepEqual(await ed.locator('.pasos textarea').evaluateAll((l) => l.map((x) => x.value)), ['En «Número de tarjeta» escribe los datos de tu tarjeta', 'Pulsa «Seguir»']); await ed.close(); assert.equal(await li.count(), 0);
    await panel.click('#guia'); await panel.locator('#termina').waitFor(); await pausa(700); await clic(p.getByRole('button', { name: 'Hecho' })); await pausa(500); await panel.close(); panel = await abrePanel(); const b = panel.locator('.medias li button').nth(1); await b.click(); await b.click(); await panel.locator('.medias li').waitFor({ state: 'detached' }); assert.equal(await panel.evaluate(async () => (await (await import('./cajon.mjs')).medias()).length), 0);
  });
  it('si no se puede guardar lo dice, y se puede probar otra vez sin perder lo grabado', async () => {
    await deInicio(); await panel.evaluate(() => { const era = IDBObjectStore.prototype.put; self.arregla = () => { IDBObjectStore.prototype.put = era; }; IDBObjectStore.prototype.put = () => { throw new DOMException('Sin sitio', 'QuotaExceededError'); }; });
    await panel.click('#guia'); await panel.locator('#termina').waitFor(); await pausa(700); await clic(p.getByRole('link', { name: 'Hacer un pedido' })); await panel.click('#termina'); await panel.getByText(/No se ha podido guardar.*Sin sitio/).waitFor({ timeout: 8000 });
    await panel.getByRole('button', { name: 'Volver' }).click(); await panel.locator('.medias li button').first().click(); await panel.getByText(/No se ha podido guardar/).waitFor(); await panel.evaluate(() => self.arregla());
    const ed = await nueva(() => panel.getByRole('button', { name: 'Probar otra vez' }).click()); await ed.locator('.pasos textarea').waitFor(); assert.equal(await ed.locator('.pasos textarea').inputValue(), 'Pulsa «Hacer un pedido»'); await ed.close(); assert.equal(await panel.locator('.medias li').count(), 0);
  });
  it('«¿Me fío de esta página?» reconoce la que se hace pasar por otra, y no acusa a la honrada', async () => {
    await deInicio(`${web}correos`); pedidas.length = 0; await panel.click('#fio'); await panel.locator('#visto details').first().waitFor({ timeout: 20000 }); const t = await panel.locator('#visto').innerText();
    if (ES) { assert.equal(await panel.locator('#visto h1').innerText(), 'No te fíes'); assert.match(t, /Se presenta como Correos/); assert.match(t, /Pide el número de tu tarjeta/, 'también lo que va en un marco'); assert.match(t, /Cierra esta página/); assert.doesNotMatch(t, /No abras el enlace/); } assert.deepEqual(pedidas, [], 'no vuelve a pedir la web');
    await deInicio(web); await panel.click('#fio'); await panel.locator('#visto .consejos').waitFor({ timeout: 20000 }); if (ES) assert.equal(await panel.locator('#visto h1').innerText(), 'No veo nada raro'); assert.equal(await panel.locator('#visto h1.peligro').count(), 0);
  });
  it('y ninguna de sus páginas da un error', () => assert.deepEqual(mal, []));
});
