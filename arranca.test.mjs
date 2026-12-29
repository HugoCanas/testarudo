// node --test arranca.test.mjs
// Las órdenes, lanzadas como las lanza una persona: un proceso aparte, y no la función suelta. Así se ve si alguna se corta a medias sin decir nada.
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { join } from 'node:path';
import { after, before, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import { aparte, tira } from './ajustes.mjs';

const D = aparte('arranca-prueba'), AQUI = fileURLToPath(new URL('.', import.meta.url)), pag = (t, c) => `<!DOCTYPE html><html lang="es"><meta charset="utf-8"><title>${t}</title><main><h1>${t}</h1>${c}</main></html>`; let web, u; const pedidas = [];
const corre = (archivo, ...args) => new Promise((ok) => { execFile(process.execPath, [join(AQUI, archivo), ...args], { env: { ...process.env, TESTARUDO_CARPETA: D, TESTARUDO_IDIOMA: 'es' }, timeout: 60000 }, (e, sale, mal) => ok({ codigo: e ? e.code ?? 'cortado' : 0, sale, mal })); });
before(async () => { web = createServer((q, r) => { pedidas.push(q.url); r.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }).end(q.url === '/horario' ? pag('El horario', '<p>De 9 a 14</p>') : pag('El parque', '<p>Cerrado</p><a href="/horario">Ver el horario</a>')); }); await new Promise((ok) => { web.listen(0, '127.0.0.1', ok); }); u = `http://127.0.0.1:${web.address().port}`; });
after(async () => { web.close(); web.closeAllConnections(); await tira(D); });

it('«avisa» se queda pendiente de una web desde la terminal', async () => {
  const r = await corre('avisame.mjs', `cuando ${u}/ ponga «Abierto»`); assert.equal(r.codigo, 0, r.sale + r.mal); const l = readdirSync(join(D, 'mio', 'pendientes')); assert.equal(l.length, 1); assert.match((await corre('avisame.mjs')).sale, /Abierto/);
});
it('con Testarudo cerrado, la tarea del sistema también hace las rutinas', async () => {
  const guia = join(D, 'guias', 'horario'); await mkdir(guia, { recursive: true }); await writeFile(join(guia, 'guia.json'), JSON.stringify({ titulo: 'Ver el horario', donde: `${u}/`, hecha: '2026-12-01T10:00:00Z', escenas: [{ url: `${u}/`, titulo: 'El parque', pasos: [{ dicho: 'Pulsa «Ver el horario»', paso: { accion: 'pulsa', en: 'link "Ver el horario"' } }] }], final: { url: `${u}/horario`, dicho: '', titulares: ['El horario'] } }));
  const f = join(D, 'mio', 'rutinas', 'r1', 'rutina.json'); await mkdir(join(f, '..'), { recursive: true }); await writeFile(f, JSON.stringify({ id: 'r1', que: '', guia, valores: {}, titulo: 'Ver el horario', cada: 60, hecha: new Date().toISOString(), activa: true, proxima: 0 }));
  const r = await corre('avisame.mjs', '--mira'); assert.equal(r.codigo, 0, r.sale + r.mal); assert.ok(pedidas.includes('/horario'), 'ha llegado al final de la guía'); assert.equal(JSON.parse(await readFile(f, 'utf8')).ultima?.estado, 'hecho');
});
it('«cada» apunta una rutina desde la terminal, y se puede hacer en el momento', async () => {
  const a = await corre('rutinas.mjs', 'mañana a las 8 mira mi-periodico.com y hazme un resumen'); assert.equal(a.codigo, 0, a.sale + a.mal); assert.match(a.sale, /Hecho: lo haré/);
  const b = await corre('rutinas.mjs', '--ya=1'); assert.notEqual(b.codigo, 13, 'se ha quedado esperándose a sí mismo'); assert.ok((b.sale + b.mal).trim());
});
it('ningún archivo espera al arrancar a otro que le necesita a él', () => {
  const T = Object.fromEntries(readdirSync(AQUI).filter((x) => x.endsWith('.mjs') && !x.includes('.test.')).map((f) => [f, readFileSync(join(AQUI, f), 'utf8')])), usa = (f) => [...T[f].matchAll(/(?:^(?:import|export)[^;]*?from |import\()'\.\/([^']+)'/gm)].map((m) => m[1]).filter((x) => T[x]);
  const llega = (de, a, van = new Set()) => usa(de).some((x) => x === a || (!van.has(x) && (van.add(x), llega(x, a, van)))), malos = Object.keys(T).filter((f) => { const i = T[f].search(/^if \(process\.argv\[1\][^\n]*\{$/m); return i >= 0 && !/^if [^\n]*\(async \(\) => \{/m.test(T[f].slice(i)) && /await /.test(T[f].slice(i)) && llega(f, f); });
  assert.deepEqual(malos, [], 'su final tiene que ir en (async () => { … })()'); assert.ok(existsSync(join(AQUI, 'entra.mjs')));
});
