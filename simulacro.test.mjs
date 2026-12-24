// node --test simulacro.test.mjs
import assert from 'node:assert/strict';
import { mkdtemp, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { it } from 'node:test';
import { fileURLToPath } from 'node:url';
import { puntua, simulacro } from './simulacro.mjs';

it('cambia los ejercicios que no valen y reparte justo 10 puntos', async () => {
  const destino = join(await mkdtemp(join(tmpdir(), 'testarudo-')), 'examen'), dichas = [], ej = (t, minutos = 20) => ({ titulo: t, enunciado: `Añade ${t} <b>`, minutos, criterios: [{ que: `Se ve ${t}`, peso: 2 }, { que: `Se guarda ${t}`, peso: 1 }], pista: 'Mira la lista' });
  const vale = { mirado: 'nada', veredicto: 'vale', pega: '' }, respuestas = [
    { ejercicios: ['uno', 'dos', 'tres', 'cuatro', 'cinco'].map((t, i) => ej(t, 30 - i)) }, vale, { mirado: 'Ya está en app.js', veredicto: 'ya lo hace', pega: 'Eso ya lo hace app.js' }, vale, { mirado: '', veredicto: 'imposible', pega: 'Pide un servidor' }, vale,
    { ejercicios: [ej('seis', 5), ej('siete', 12)] }, vale, vale,
  ];
  const { pagina, total, malos } = await simulacro({ carpeta: fileURLToPath(new URL('prueba', import.meta.url)), muestra: 'EXAMEN DE JUNIO', minutos: 100, destino, avisa() {}, pide: async (t) => { dichas.push(t); return respuestas.shift(); } });
  assert.equal(respuestas.length, 0); assert.equal(malos.length, 2);
  assert.match(dichas[0], /EXAMEN DE JUNIO.*un examen de 5 ejercicios.*100 minutos/s);
  assert.match(dichas[6], /2 ejercicios para acabar.*en 16 minutos.*- uno: Añade uno.*- dos: Eso ya lo hace app\.js\n- cuatro: Pide un servidor/s);
  assert.equal(total, 105); // 30 + 28 + 26 + 5 + 12, hasta el siguiente cinco
  const md = await readFile(join(destino, 'examen.md'), 'utf8'), html = await readFile(pagina, 'utf8');
  assert.deepEqual([...md.matchAll(/## Ejercicio \d\. (\w+)/g)].map((x) => x[1]), ['seis', 'siete', 'cinco', 'tres', 'uno'], 'de menos a más largo');
  assert.equal([...md.matchAll(/^- .* \(([\d,]+) puntos\)$/gm)].reduce((s, x) => s + Number(x[1].replace(',', '.')), 0), 10);
  assert.doesNotMatch(html, /Añade seis <b>/);
  for (let i = 0; i < 300; i++) { const l = puntua(Array.from({ length: 1 + (i % 6) }, () => ({ criterios: Array.from({ length: 2 + (i % 3) }, () => ({ peso: 1 + Math.floor(Math.random() * 4) })) }))); assert.equal(l.reduce((s, e) => s + e.puntos, 0), 10); assert.ok(l.every((e) => e.criterios.every((c) => c.puntos >= 0.25 && c.puntos * 4 === Math.round(c.puntos * 4)))); }
});
