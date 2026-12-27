// node --test prueba.test.mjs
import assert from 'node:assert/strict';
import { mkdtemp, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { lanza, tira } from './ajustes.mjs';
import { frasea, grabadora } from './ensena.mjs';
import { enPlaywright, pasa } from './prueba.mjs';

// Una página con una cosa de cada clase, que va apuntando lo que le llega
const TODO = `<!DOCTYPE html><html lang="es"><title>De todo</title><style>.caja{width:120px;height:40px;background:#dde;margin:6px}.b input{position:absolute;opacity:0;width:0;height:0}</style><body><h1>De todo</h1>
<label>Buscar <input type="search" id="q"></label><label>Talla <select id="s"><option>S</option><option>M</option></select></label><label>Colores <select id="m" multiple><option>Rojo</option><option>Azul</option><option>Gris</option></select></label>
<label class="b"><input type="checkbox" id="c"><span>Con regalo</span></label><label><input type="radio" name="r" id="r">Envío</label><label>Volumen <input type="range" id="v" min="0" max="10"></label><label>Foto <input type="file" id="f"></label>
<div contenteditable role="textbox" aria-label="Notas" id="n"></div><div class="caja" draggable="true" id="de">Mueve esto</div><div class="caja" id="a">Aquí</div><p id="t">Doble</p><div id="o">Oferta</div><p>Un texto cualquiera</p><button id="mas">Más</button><button id="mas2">Más</button><button id="menu">Menú</button><a href="/otra" target="_blank">Ayuda</a>
<script>const ya = new Map(), pon = (x, y = '') => { ya.set(x, x + y); }; q.onkeydown = (e) => { if (e.key === 'Enter') pon('q', q.value); }; s.onchange = () => pon('s', s.value); m.onchange = () => pon('m', [...m.selectedOptions].map((o) => o.value)); c.onchange = () => pon('c', c.checked); r.onchange = () => pon('r'); v.onchange = () => pon('v', v.value); f.onchange = () => pon('f', f.files[0].name);
de.ondragstart = (e) => e.dataTransfer.setData('text', '1'); a.ondragover = (e) => e.preventDefault(); a.ondrop = () => pon('a'); t.ondblclick = () => { pon('t'); t.style.color = 'red'; }; o.onclick = () => { pon('o'); o.style.color = 'red'; }; let k = 0; mas2.onclick = () => { if (++k === 3) pon('mas2'); }; menu.oncontextmenu = (e) => { e.preventDefault(); pon('menu'); }; onkeydown = (e) => { if (e.key === 'k' && e.ctrlKey) { e.preventDefault(); pon('ctrlk'); } };
const bc = new BroadcastChannel('x'); bc.onmessage = () => { bc.postMessage([...ya.values(), 'n' + n.innerText.trim()].sort().join(' ')); };</script>`;
const OTRA = `<!DOCTYPE html><html lang="es"><title>Ayuda</title><h1>Ayuda</h1><button id="ver">Ver todo</button><h2></h2><script>const bc = new BroadcastChannel('x'); bc.onmessage = (e) => { document.querySelector('h2').textContent = e.data; }; ver.onclick = () => bc.postMessage(1);</script>`;

test('lo que hace una persona una vez sale como prueba de Playwright, y Playwright la pasa', async () => {
  const s = createServer((q, r) => r.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }).end(q.url === '/otra' ? OTRA : TODO)); await new Promise((ok) => { s.listen(0, '127.0.0.1', ok); });
  const casa = `http://127.0.0.1:${s.address().port}/`, nav = await lanza(), d = await mkdtemp(join(tmpdir(), 'prueba-'));
  try {
    const ctx = await nav.newContext({ viewport: { width: 1100, height: 900 } }), g = await grabadora(ctx, { fiate: true }), p = await ctx.newPage(); await g.engancha(p); await p.goto(casa);
    await p.getByLabel('Buscar').pressSequentially("pan d'aquí"); await p.keyboard.press('Enter'); await p.getByLabel('Talla').focus(); await p.keyboard.type('M'); await p.getByLabel('Colores').getByText('Rojo').click(); await p.getByLabel('Colores').getByText('Gris').click({ modifiers: ['ControlOrMeta'] });
    await p.getByText('Con regalo').click(); await p.getByLabel('Envío').click(); await p.getByLabel('Volumen').focus(); for (let i = 0; i < 3; i++) await p.keyboard.press('ArrowRight'); await p.getByLabel('Foto').setInputFiles({ name: 'yo.png', mimeType: 'image/png', buffer: Buffer.from('x') }); await p.getByLabel('Notas').click(); await p.keyboard.type('Sin prisa');
    await p.getByText('Mueve esto').hover(); await p.mouse.down(); await p.getByText('Aquí', { exact: true }).hover(); await p.getByText('Aquí', { exact: true }).hover(); await p.mouse.up(); await p.getByText('Doble').dblclick(); await p.getByText('Oferta').click(); await p.getByText('Un texto cualquiera').click(); await p.getByText('Un texto cualquiera').dblclick(); for (let i = 0; i < 3; i++) await p.locator('#mas2').click(); await p.getByRole('button', { name: 'Menú' }).click({ button: 'right' }); await p.locator('#mas').focus(); await p.keyboard.press('Control+k');
    const [o] = await Promise.all([ctx.waitForEvent('page'), p.getByText('Ayuda').click()]); await o.waitForLoadState(); await o.waitForTimeout(300); await o.getByRole('button', { name: 'Ver todo' }).click(); await o.waitForFunction(() => document.querySelector('h2').textContent); const pone = await o.locator('h2').innerText();
    const visto = await g.fin(), pasos = visto.escenas.flatMap((e) => e.pasos).map((x) => x.paso); assert.ok(pasos.every((x) => !/cualquiera/.test(x.en)), 'tocar un texto que no hace nada no es un paso'); assert.equal(pone, "a ctrlk ctrue fyo.png mRojo,Gris mas2 menu nSin prisa o qpan d'aquí r sM t v8");
    const f = join(d, 'a.spec.js'); await writeFile(f, enPlaywright({ titulo: 'De todo un poco', casa, pasos, frases: pasos.map((x) => frasea(x)), pone: [pone] }));
    const [sale, dice] = await pasa(f); assert.equal(sale, 0, `${dice}\n${JSON.stringify(pasos, null, 1)}`);
  } finally { await nav.close(); s.close(); s.closeAllConnections(); await tira(d); }
});
