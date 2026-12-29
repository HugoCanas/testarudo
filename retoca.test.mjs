// node --test retoca.test.mjs
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, before, beforeEach, it } from 'node:test';
import { lanza } from './ajustes.mjs';

const HOJA = 'https://testarudo.local/', FOTO = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="800" height="500"><rect width="800" height="500" fill="#dde"/></svg>')}`;
const GUIA = { titulo: 'Pedir pan', escenas: [1, 2].map((n) => ({ hayFoto: true, mide: [800, 500], tapa: [], pasos: [{ dicho: `Paso ${n}a`, caja: [10, 10, 10, 5] }, { dicho: `Paso ${n}b` }] })), final: { hayFoto: false, dicho: 'Al acabar queda así.', tapa: [] } };
let nav, p;
before(async () => { nav = await lanza({ headless: true }); }); after(() => nav.close());
beforeEach(async () => {
  await p?.context().close(); p = await (await nav.newContext({ viewport: { width: 1200, height: 900 } })).newPage(); const codigo = await readFile(new URL('retoca.mjs', import.meta.url), 'utf8');
  await p.route(`${HOJA}**`, (r) => (r.request().url().endsWith('.mjs') ? r.fulfill({ contentType: 'text/javascript; charset=utf-8', body: codigo }) : r.fulfill({ contentType: 'text/html; charset=utf-8', body: '<!DOCTYPE html><html lang="es"><title>x</title><main></main></html>' }))); await p.goto(HOJA);
  await p.evaluate(async ([g, foto]) => { const { retoca } = await import('/retoca.mjs'); self.hecho = []; self.falla = 0; const di = (t, ...v) => t.raw.reduce((s, x, i) => s + v[i - 1] + x); retoca(document.querySelector('main'), g, { di, src: () => foto, async guarda(x) { self.hecho.push('guarda'); self.queda = structuredClone(x); return self.falla-- > 0 ? { mal: 'EBUSY' } : {}; }, botones: [['Ver la guía', () => { self.hecho.push('abre'); }]] }); }, [GUIA, FOTO]);
});
const hecho = () => p.evaluate(() => self.hecho.splice(0)), dice = () => p.locator('#dice').innerText(), foco = () => p.evaluate(() => { const e = document.activeElement; return [e.className, e.closest('li')?.querySelector('textarea')?.value ?? '']; });

it('si no se puede guardar, se acuerda de que quedan cambios y no abre la guía vieja', async () => {
  await p.evaluate(() => { self.falla = 2; }); await p.locator('.titulo').fill('Pan'); await p.click('#guarda'); assert.equal(await dice(), 'EBUSY'); assert.deepEqual(await hecho(), ['guarda']);
  const ver = p.getByRole('button', { name: 'Ver la guía' }); await ver.click(); assert.deepEqual(await hecho(), ['guarda'], 'vuelve a intentarlo y, como falla, no abre'); await ver.click(); assert.deepEqual(await hecho(), ['guarda', 'abre']);
});
// Cada caso en su ventana: en el Chromium de GitHub, la que ya ha cancelado un cierre no llega a decir que se cierra la segunda vez
it('avisa al cerrar con cambios sin guardar', async () => {
  const salen = []; p.on('dialog', (d) => { salen.push(d.type()); d.dismiss(); }); await p.locator('.titulo').fill('Pan'); await p.close({ runBeforeUnload: true }); for (let i = 0; !salen.length && i < 40; i++) await p.waitForTimeout(50); assert.deepEqual(salen, ['beforeunload']);
});
it('si ya se ha guardado, se cierra sin avisar', async () => {
  const salen = []; p.on('dialog', (d) => { salen.push(d.type()); d.dismiss(); }); await p.locator('.titulo').fill('Pan'); await p.click('#guarda'); assert.deepEqual(await hecho(), ['guarda']); const cerrada = p.waitForEvent('close', { timeout: 5000 }); await p.close({ runBeforeUnload: true }); await cerrada; assert.deepEqual(salen, []);
});
it('se puede tapar algo sin ratón', async () => {
  const b = p.getByRole('button', { name: 'Tapar algo' }); assert.equal(await b.count(), 2); await b.first().focus(); await p.keyboard.press('Enter'); assert.deepEqual(await foco(), ['tapa', '']); assert.match(await dice(), /sin guardar/);
  const donde = async () => { await p.click('#guarda'); return p.evaluate(() => self.queda.escenas[0].tapa); }, [[x, y, w, h]] = await donde(); await p.locator('.tapa').focus();
  for (const t of ['ArrowRight', 'ArrowRight', 'ArrowUp', 'Shift+ArrowRight', 'Shift+ArrowDown', 'Shift+ArrowDown']) await p.keyboard.press(t); assert.match(await dice(), /sin guardar/); assert.deepEqual(await donde(), [[x + 2, y - 1, w + 1, h + 2]]);
  const s = await p.locator('.tapa').evaluate((e) => [e.style.left, e.style.width]); assert.deepEqual(s, [`${x + 2}%`, `${w + 1}%`]);
  await p.locator('.tapa').focus(); for (let i = 0; i < 120; i++) await p.keyboard.press('ArrowLeft'); for (let i = 0; i < 120; i++) await p.keyboard.press('Shift+ArrowDown'); const [[l, t, , alto]] = await donde(); assert.equal(l, 0); assert.equal(t + alto, 100, 'no se sale de la foto');
  await p.locator('.tapa').focus(); await p.keyboard.press('Enter'); assert.deepEqual(await donde(), []);
});
it('al quitar un paso con el teclado, el foco va al siguiente', async () => {
  const q = p.locator('.pasos .quita'); await q.first().focus(); await p.keyboard.press('Enter'); assert.deepEqual(await foco(), ['quita', 'Paso 1b']); await p.keyboard.press('Enter'); assert.deepEqual(await foco(), ['quita', 'Paso 2a']); await q.last().focus(); await p.keyboard.press('Enter'); assert.deepEqual(await foco(), ['quita', 'Paso 2a']);
});
