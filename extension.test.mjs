import assert from 'node:assert/strict';
import { after, describe, it } from 'node:test';
import { cp, mkdtemp, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createServer } from 'node:http';
import { pide } from './ajustes.mjs';
import { compartidos } from './extension.mjs';
import { lee } from './fallo.mjs';

const liso = (t) => t.replaceAll('\r\n', '\n'), pausa = (ms) => new Promise((ok) => { setTimeout(ok, ms); });
it('la carpeta de la extensión lleva lo mismo que el programa', async () => {
  for (const [f, t] of Object.entries(compartidos())) assert.equal(liso(await readFile(new URL(`extension/${f}`, import.meta.url), 'utf8')), liso(t), `extension/${f} se ha quedado viejo: ejecuta node extension.mjs`);
});

const CABEZA = '<!DOCTYPE html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Panadería Lola</title><style>body{font:18px/1.6 sans-serif;margin:30px}label{display:block;margin:12px 0}input,button{font:inherit}</style>';
const PAGINAS = {
  '/': `${CABEZA}<h1>Panadería Lola</h1><p>Escríbenos a lola@panaderia.example.</p><a href="/pedido">Hacer un pedido</a> <a href="/nada">Horarios</a><img src="nohay.jpg" width="90" height="60"><div style="width:700px;background:#ddd">Una tira muy ancha</div>`,
  '/pedido': `${CABEZA}<h1>Tu pedido</h1><form id="f"><label>Nombre <input name="nombre" required></label><label>Correo <input type="email" name="correo"></label><label>Cuántos panes <input type="number" name="n" min="1" max="20"></label><label><input type="checkbox" required> Acepto las condiciones</label><button>Pedir</button></form><script>f.onsubmit = async (e) => { e.preventDefault(); await fetch('/api/pedido', { method: 'POST' }); f.outerHTML = '<h2>Pedido hecho</h2>'; caja.suma(); };</script>`,
};
let ctx; const casa = createServer((q, r) => { const t = PAGINAS[q.url]; r.writeHead(t ? 200 : q.url === '/api/pedido' ? 500 : 404, { 'content-type': 'text/html; charset=utf-8' }).end(t ?? 'no'); });
after(async () => { await ctx?.close(); casa.close(); casa.closeAllConnections(); });

describe('en un navegador de verdad', async () => {
  const d = await mkdtemp(join(tmpdir(), 'extension-')), e = join(d, 'e'); await cp(new URL('extension', import.meta.url), e, { recursive: true });
  // El permiso se pide en una ventana del navegador que aquí nadie puede pulsar: en esta copia ya viene dado
  const m = JSON.parse(await readFile(join(e, 'manifest.json'), 'utf8')); m.host_permissions = m.optional_host_permissions; delete m.optional_host_permissions; await writeFile(join(e, 'manifest.json'), JSON.stringify(m));
  await new Promise((ok) => { casa.listen(0, '127.0.0.1', ok); }); const web = `http://127.0.0.1:${casa.address().port}/`;
  try { ctx = await pide('playwright').chromium.launchPersistentContext(join(d, 'p'), { channel: 'chromium', headless: true, locale: 'es-ES', viewport: null, args: ['--window-size=1100,800', '--lang=es', `--disable-extensions-except=${e}`, `--load-extension=${e}`] }); } catch (x) { if (!/Executable doesn't exist/.test(x.message)) throw x; return it('necesita el Chromium de Playwright', { skip: 'npx playwright install chromium' }, () => {}); }
  const fondo = ctx.serviceWorkers()[0] ?? await ctx.waitForEvent('serviceworker'), p = ctx.pages()[0], mal = [], nueva = async (haz) => { const [x] = await Promise.all([ctx.waitForEvent('page'), haz()]); x.on('pageerror', (e) => mal.push(`${x.url()}: ${e.message}`)); await x.waitForLoadState(); return x; };
  await p.goto(web); const panel = await nueva(() => fondo.evaluate(async (u) => { const [t] = await chrome.tabs.query({ url: `${u}*` }); await chrome.windows.create({ url: `panel.html?tab=${t.id}`, type: 'popup', width: 380, height: 760, focused: false }); }, web));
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
    await p.goto(`${web}pedido`); await panel.locator('#visto .mandos button').first().click(); await panel.click('#rellena'); await panel.locator('#visto h1').waitFor(); const da = () => p.evaluate(() => [...document.querySelectorAll('input')].map((x) => (x.type === 'checkbox' ? x.checked : x.value)));
    assert.deepEqual(await da(), ['Ana', 'prueba@example.com', '2', true]); await panel.locator('#visto .fila button').first().click(); await pausa(400); const l = await da(); assert.ok(l[0].length > 60); assert.equal(l[2], '20');
    await panel.locator('#visto .mandos button').nth(1).click(); await pausa(300); assert.deepEqual(await da(), ['', '', '', false]); assert.equal(await p.getByText('Pedido hecho').count(), 0);
  });
  it('y ninguna de sus páginas da un error', () => assert.deepEqual(mal, []));
});
