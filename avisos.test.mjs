// node --test avisos.test.mjs
import assert from 'node:assert/strict';
import { mkdir, mkdtemp, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { it } from 'node:test';
import { casos, examina, nota, texto } from './examen/avisos.mjs';
import { pregunta } from './testarudo.mjs';

it('le enseña al modelo cada aviso ya revisado, sin chivarle lo que se decidió, y si se corta sigue', async () => {
  const d = await mkdtemp(join(tmpdir(), 'testarudo-')), pon = async (r, t) => { await mkdir(join(d, r, '..'), { recursive: true }); await writeFile(join(d, r), typeof t === 'string' ? t : JSON.stringify(t)); }, P = (en) => ({ accion: 'pulsa', en });
  await pon('sesiones/suma-2026-12-24-10-00/copia/dist/index.html', '<h1>Cuentas</h1><p id="n">0</p><button onclick="n.textContent = Number(n.textContent) + 2">Sumar uno</button><button onclick="n.textContent = 0">Borrar</button>');
  await pon('sesiones/suma-2026-12-24-10-00/copia/README.md', 'Sumar uno suma 1. Borrar lo deja a cero.');
  await pon('sesiones/suma-2026-12-24-10-00/sesion.json', { nombre: 'Suma', carpeta: join(d, 'suma'), acaba: '2026-12-24T10:00:00Z', fallos: [
    { archivo: 'fallo-1', titulo: 'Sumar uno suma dos', promesa: 'Sumar uno suma 1', esperado: 'Sale 1', obtenido: 'Sale 2', pasos: [P('Sumar uno')] },
    { archivo: 'fallo-2', titulo: 'Borrar no pregunta', promesa: '', esperado: 'Que pregunte antes', obtenido: 'Borra sin más', pasos: [P('Sumar uno'), P('Borrar')], descartado: 'Nadie prometió que preguntara' }] });
  await pon('sesiones/rota-2026-12-24-11-00/sesion.json', '{'); await pon('sesiones/examen-2026-12-23-10-00/copia/dist/index.html', ''); await pon('sesiones/examen-2026-12-23-10-00/sesion.json', { carpeta: '/x/examen/rotas/celdas', fallos: [{ titulo: 'x', pasos: [] }] });
  const l = await casos(join(d, 'sesiones'));
  assert.deepEqual(l.map((c) => [c.id, c.bueno, c.motivo]), [['suma-2026-12-24-10-00/fallo-1', true, undefined], ['suma-2026-12-24-10-00/fallo-2', false, 'Nadie prometió que preguntara']]);
  assert.match(texto(l[0]), /«Sumar uno suma 1»[^]*Borrar lo deja a cero\.[^]*1\. Pulsa «Sumar uno» → [^\n]*0 → 2/); assert.match(texto(l[1]), /no cita nada[^]*2\. Pulsa «Borrar» → /); assert.doesNotMatch(texto(l[1]), /Nadie prometió|descart/i);

  const f = join(d, 'muse.json'), vistos = [], pide = (...dice) => async (t, _fotos, _forma, { modelo }) => { vistos.push(modelo); const v = dice.shift(); if (!v) throw new Error('se cortó'); return { veredicto: v, porque: 'x' }; };
  await assert.rejects(examina(l, 'muse', f, undefined, pide()), /se cortó/, 'si no contesta ni al primero, no sigue');
  await examina(l.slice(0, 1), 'muse', f, undefined, pide('es un fallo')); const r = await examina(l, 'muse', f, undefined, pide('no es un fallo'));
  assert.deepEqual(vistos, ['muse', 'muse', 'muse'], 'lo ya contestado no se repite'); assert.deepEqual(JSON.parse(await readFile(f, 'utf8')).map((x) => x.veredicto), ['es un fallo', 'no es un fallo']);
  const n = nota(r); assert.deepEqual([n.buenos, n.falsos, n.malos.length, n.pillados.length, n.sirve], [1, 1, 0, 1, true]);
  // La regla: dudar de la mitad de los falsos, y como mucho de 1 de cada 20 buenos
  const hechos = (buenos, malos, falsos, pillados) => nota([...Array.from({ length: buenos }, (_, i) => ({ bueno: true, veredicto: i < malos ? 'no está claro' : 'es un fallo' })), ...Array.from({ length: falsos }, (_, i) => ({ bueno: false, veredicto: i < pillados ? 'no es un fallo' : 'es un fallo' }))]).sirve;
  assert.deepEqual([hechos(48, 2, 12, 6), hechos(48, 3, 12, 12), hechos(48, 0, 12, 5), hechos(5, 0, 0, 0)], [true, false, false, false]);
});

it('a otro modelo se le pregunta con su nombre y sus propios ajustes', async (t) => {
  const pide = []; t.mock.method(globalThis, 'fetch', async (_, { body }) => { pide.push(JSON.parse(body)); return { json: async () => ({ choices: [{ finish_reason: 'stop', message: { content: '{}' } }] }) }; });
  await pregunta('¿?', [], { type: 'object', properties: {} }); await pregunta('¿?', [], { type: 'object', properties: {} }, { modelo: 'muse' });
  assert.deepEqual(pide.map((p) => [p.model, p.temperature, p.seed]), [['qwen4', 0, undefined], ['muse', undefined, 1]]);
});
