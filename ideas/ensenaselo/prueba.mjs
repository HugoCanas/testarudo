// node ideas/ensenaselo/prueba.mjs: hace lo mismo que una persona en una web de ejemplo, saca la guía y luego estropea la web de dos maneras para ver si el vigilante se entera
import { mkdir, mkdtemp, readFile, writeFile } from 'node:fs/promises'; import { tmpdir } from 'node:os'; import { join } from 'node:path'; import { fileURLToPath } from 'node:url';
import { sirve } from '../../manos-web.mjs'; import { graba, guia, vigila } from './graba.mjs';
const S = await mkdtemp(join(tmpdir(), 'ensenaselo-')), buena = await readFile(fileURLToPath(new URL('web/index.html', import.meta.url)), 'utf8');
for (const [d, t] of [['web', buena], ['rota', buena.replace('Confirmar la cita', 'Seguir')], ['rota2', buena.replace("querySelector('[aria-pressed=true]')", "querySelector('[aria-selected=true]')")]]) { await mkdir(join(S, d)); await writeFile(join(S, d, 'index.html'), t); }
const casas = await Promise.all(['web', 'rota', 'rota2'].map((d) => sirve(join(S, d)))), [url, otra, otra2] = casas.map((s) => `http://127.0.0.1:${s.address().port}/`);
// Quien lo usa: solo mueve el ratón y teclea, como una persona. No sabe nada de cómo está hecha la web
const persona = async (p) => {
  const pulsa = async (texto) => { const b = await p.locator('button, label', { hasText: texto }).last().boundingBox({ timeout: 3000 }); await p.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 8 }); await p.mouse.down(); await p.mouse.up(); await p.waitForTimeout(150); };
  await pulsa('Pedir cita'); await p.locator('select').selectOption('Medicina de familia'); await pulsa('Qué te pasa'); await p.keyboard.type('Me duele la rodilla', { delay: 15 }); await pulsa('Jueves 14, 17:00'); await pulsa('Confirmar la cita');
};
let t = Date.now(); const va = (q) => { console.log(`${((Date.now() - t) / 1000).toFixed(1)} s · ${q}`); t = Date.now(); };
const pasos = await graba(url, persona); va(`apuntado lo que ha hecho: ${pasos.length} pasos`); for (const x of pasos) console.log('   ', JSON.stringify(x));
const g = await guia(url, pasos, 'Pedir cita con tu médico', 'Mi Salud', join(S, 'guia')); va(`la guía: ${g.html} y ${g.pdf}`);
const hoy = await vigila(url, pasos); va(`hoy: ${hoy.dice}`);
for (const [q, u] of [['mañana, sin cambios', url], ['otro día, le cambian el nombre a un botón', otra], ['otro día, se rompe al confirmar', otra2]]) { const r = await vigila(u, pasos, hoy.texto); va(`${q}: ${r.bien ? 'bien' : 'AVISA'} · ${r.dice.slice(0, 260)}`); }
for (const s of casas) { s.close(); s.closeAllConnections(); } process.exit();
