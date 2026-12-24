// node --test tribunal.test.mjs
import assert from 'node:assert/strict';
import { mkdir, mkdtemp, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { it } from 'node:test';
import { codigo } from './codigo.mjs';
import { corrige, leeTodo, tocan, tribunal } from './tribunal.mjs';

it('lee el código sin las pruebas ni las claves, y hasta donde quepa', async () => {
  const d = await mkdtemp(join(tmpdir(), 'testarudo-'));
  await mkdir(join(d, 'test'));
  for (const [a, t] of Object.entries({ 'b.xml': `<k>AIza${'x'.repeat(35)}</k>`, 'A.java': 'class A {}', 'a.test.ts': 'it()', 'test/B.java': 'class B {}', 'LEEME.md': 'hola', 'largo.css': 'x'.repeat(500) })) await writeFile(join(d, a), t);
  const { texto, dentro, fuera } = await leeTodo(codigo(d), 300);
  assert.deepEqual([dentro, fuera], [['A.java', 'b.xml'], ['largo.css']]);
  assert.match(texto, /=== A\.java\nclass A \{\}\n\n=== b\.xml\n<k>AIza…<\/k>/);
});

it('pone la nota idea por idea y solo insiste una vez', async () => {
  const p = { pregunta: '¿?', archivo: 'a', claves: ['uno', 'dos'] }, pide = async () => ({ ideas: [{ porque: '', nota: 'dicha' }, { porque: 'casi', nota: 'a medias' }], error: ' ', comentario: 'bien', insiste: '¿y dos?' });
  const uno = await corrige(p, '', ['x'], pide);
  assert.deepEqual([uno.nota, uno.insiste, uno.error, uno.ideas[1].clave], [7.5, '¿y dos?', '', 'dos']);
  assert.equal((await corrige(p, '', ['x', 'y'], pide)).insiste, '');
});

it('prepara preguntas mientras se contesta, guarda las notas y la próxima vez empieza por las falladas', async () => {
  const d = await mkdtemp(join(tmpdir(), 'testarudo-')), web = join(d, 'mio'), guarda = join(d, 'hojas');
  await mkdir(web); await writeFile(join(web, 'a.js'), Array.from({ length: 100 }, (_, i) => `linea(${i + 1})`).join('\n'));
  let n = 0;
  const ideas = {
    tres: async (cod, nombre, texto, tema, ya) => { assert.ok(n < 30); assert.equal(ya.length, n - Math.floor(n / 3)); return [0, 1, 2].map(() => ({ pregunta: `P${++n}`, archivo: 'a.js', linea: 50, claves: ['x', 'y'], respuesta: 'r' })); },
    repasa: async (nombre, texto, p) => (Number(p.pregunta.slice(1)) % 3 ? p : { ...p, claves: [] }), // de cada tres, una no vale
    corrige: async (p, trozo, dichos) => { assert.match(trozo, /^linea\(25\)[^]*linea\(75\)$/); if (dichos[0] === 'rompe') throw new Error('sin memoria'); return { ideas: [], error: '', comentario: '', insiste: '', nota: Number(dichos.at(-1)) }; },
  };
  const abre = () => tribunal(web, { puerto: 0, guarda, avisa() {}, ideas }), t = await abre();
  await t.listo();
  const pide = async (ruta, cuerpo, mas) => { const r = await fetch(t.url.slice(0, -1) + ruta, { ...(cuerpo && { method: 'POST', body: JSON.stringify(cuerpo) }), ...mas }); return [r.status, r.ok && ruta !== '/' ? await r.json() : null]; };
  const [, todo] = await pide('/preguntas');
  assert.deepEqual([todo.preguntas.length, todo.preparando, todo.preguntas[0].desde, todo.preguntas[0].lineas[40]], [10, false, 10, 'linea(50)']);
  assert.deepEqual((await pide('/responde', { n: 0, dichos: ['3'] }))[1].nota, 3);
  assert.deepEqual((await pide('/responde', { n: 0, dichos: ['3', '6'] }))[1].nota, 6);
  assert.deepEqual((await pide('/responde', { n: 1, dichos: ['9'] }))[1].nota, 9);
  assert.deepEqual((await pide('/responde', { n: 2, dichos: [] }))[1].ideas.map((x) => x.nota), ['falta', 'falta']);
  assert.equal((await pide('/responde', { n: 3, dichos: ['rompe'] }))[0], 500);
  assert.equal((await pide('/responde', { n: 99, dichos: ['1'] }))[0], 400);
  assert.equal((await pide('/preguntas', null, { headers: { origin: 'http://otra.com' } }))[0], 403);
  const hoja = JSON.parse(await readFile(join(guarda, 'mio.json'), 'utf8'));
  assert.deepEqual(hoja.slice(0, 4).map((p) => p.intentos?.map((x) => x.nota)), [[6], [9], [0], undefined], 'insistir cuenta como la misma respuesta');
  assert.deepEqual(tocan(hoja).slice(0, 3).map((p) => p.pregunta), ['P1', 'P4', 'P5']);
  const [, otra] = await pide('/otra', {});
  assert.deepEqual([otra.preguntas[0].repetida, otra.preguntas[1].pregunta], [true, 'P4']);
  await t.listo(); t.s.close(); t.s.closeAllConnections();
});
