// node --test servidor.test.mjs
import assert from 'node:assert/strict';
import { mkdir, mkdtemp, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { it } from 'node:test';
import { sirve } from './manos-web.mjs';
import { taller } from './taller.mjs';
import { ofrece } from './testarudo.mjs';
import { tribunal } from './tribunal.mjs';

/** Le pide a ese servidor lo que ninguna página pide bien, y comprueba que después sigue ahí. */
const aguanta = async (s, bien, mas) => {
  const aqui = `http://127.0.0.1:${s.address().port}`;
  try {
    for (const [ruta, x] of [['/%'], ['//'], ['/', { method: 'POST', body: 'null' }], ['/manda', { method: 'POST', body: 'null' }], ['/responde', { method: 'POST', body: '{' }]]) { const { status } = await fetch(aqui + ruta, x); assert.ok(status >= 200 && status <= 500, `${ruta}: ${status}`); }
    const r = await fetch(aqui + bien, mas); assert.equal(r.status, 200); return r;
  } finally { s.close(); s.closeAllConnections(); }
};
const d = await mkdtemp(join(tmpdir(), 'testarudo-')), web = join(d, 'web'); await mkdir(web); await writeFile(join(web, 'index.html'), '<h1>Hola</h1>'); await writeFile(join(web, 'a.js'), 'uno()');

it('una petición mal escrita no tira la web que se sirve: contesta 400 y sigue', async () => { const s = await sirve(web); assert.equal((await fetch(`http://127.0.0.1:${s.address().port}/%`)).status, 400); await aguanta(s, '/'); });
it('ni el Taller', async () => { await aguanta((await taller({ puerto: 0, aqui: d, casas: [], qwen: { despierto: async () => false, apaga() {} } })).s, '/estado'); });
it('ni el Tribunal', async () => { await aguanta((await tribunal(web, { puerto: 0, guarda: d, avisa() {}, ideas: { tres: async () => [], repasa: async (n, t, p) => p, corrige: async () => ({}) } })).s, '/preguntas'); });
it('ni las herramientas de Hermes', async () => { await aguanta(await ofrece({ herramientas: [], quedan: 9 }, undefined, 0), '/', { method: 'POST', body: '{"id":1,"method":"ping"}' }); });
