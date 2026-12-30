// node --test promesas.test.mjs
import assert from 'node:assert/strict';
import { mkdir, mkdtemp, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, describe, it } from 'node:test';
import { calcula, cuadra, fichas, guiada, señala } from './promesas.mjs';
import { informe } from './informe.mjs';
import { cuaderno, sesion, web } from './testarudo.mjs';

const raiz = await mkdtemp(join(tmpdir(), 'promesas-')), cierres = []; let van = 0; after(() => cierres.forEach((x) => x()));
/** Abre esa página en un cuaderno, y una IA de mentira que contesta según lo que se le pregunta: [lo que tiene que poner la pregunta, lo que dice]. Sin nada que decir, contesta {}. */
async function abre(cuerpo, guion = []) {
  const d = join(raiz, `web${++van}`); await mkdir(d); await writeFile(join(d, 'index.html'), `<!doctype html><html lang="es"><meta charset="utf-8"><title>Prueba</title><body>${cuerpo}</body></html>`);
  const { donde, promesas, cierra } = await web.prepara(d, `${d}-copia`); cierres.push(cierra); const c = cuaderno(donde, web, promesas), preguntas = [];
  const trae = async (_, b) => { const q = b.messages.at(-1).content; preguntas.push(q); const [, dice = {}] = guion.find(([r]) => r.test(q)) ?? []; return { estado: 200, texto: JSON.stringify({ choices: [{ message: { content: JSON.stringify(typeof dice === 'function' ? dice(q) : dice) }, finish_reason: 'stop' }] }) }; };
  const r = await guiada({ url: 'http://127.0.0.1:1/v1', nombre: 'de mentira', modelo: 'mentira:4b', casa: true, memoria: 16384 }, c, { trae, usa: async ({ name, arguments: a }) => c[name](a).catch((e) => ({ texto: `Error: ${e.message}` })) });
  assert.equal(r.corte, ''); return { ...r, c, preguntas, fallos: c.fallos.map((f) => f.titulo), si: r.comprobado.filter((x) => x.cumple).map((x) => x.promesa), no: r.comprobado.filter((x) => x.cumple === false).map((x) => x.promesa) };
}
/** Una lista de libros. Bien hecha si no se le dice nada; con cada letra, un fallo distinto: «t» ordena las copias como si fueran palabras y «z» vacía la pantalla, pero no lo guardado. */
const libros = (mal = '') => `<h1>Libros</h1><p>Apunta los libros que tienes en casa. Se guardan en este navegador. Busca por el título, en mayúsculas o en minúsculas.</p>
<form id="f"><label>Título <input id="q" required></label><label>Copias <input id="n" type="number" value="1" min="1"></label><button>Añadir</button></form>
<label>Buscar <input id="b" type="search"></label><button id="o">Ordenar por título</button><button id="w">Ordenar por copias</button><p id="c"></p><ul id="l"></ul><button id="z">Vaciar la lista</button>
<script>let l0 = JSON.parse(localStorage.l || '[]'), van = l0.length; const mal = '${mal}';
const pinta = () => { if (!mal.includes('v') || van >= l0.length) localStorage.l = JSON.stringify(mal.includes('v') ? [...JSON.parse(localStorage.l || '[]'), ...l0].filter((x, i, l) => l.findIndex((y) => y.q === x.q) === i) : l0); const s = (t) => (mal.includes('b') ? t : t.toLowerCase());
 c.textContent = 'Copias en total: ' + l0.reduce((t, x) => t + x.n, 0) + '. Títulos: ' + (mal.includes('c') ? van : l0.length); l.replaceChildren(...l0.filter((x) => s(x.q).includes(s(b.value))).map((x) => { const li = document.createElement('li'), k = document.createElement('button'); li.append(x.q + ', ' + x.n + ' ', k); k.textContent = 'Quitar'; k.onclick = () => { l0 = l0.filter((y) => y !== x); pinta(); }; return li; })); };
f.onsubmit = (e) => { e.preventDefault(); l0.push({ q: q.value, n: +n.value }); van++; f.reset(); pinta(); }; b.oninput = pinta; o.onclick = () => { l0.sort((x, y) => (mal.includes('o') ? 0 : x.q.localeCompare(y.q))); pinta(); }; w.onclick = () => { l0.sort((x, y) => (mal.includes('t') ? String(x.n).localeCompare(String(y.n)) : y.n - x.n)); pinta(); }; z.onclick = () => { l0 = []; van = 0; const antes = localStorage.l; pinta(); if (mal.includes('z')) localStorage.l = antes; }; pinta();</script>`;

it('hace las cuentas él, y entiende los números como se escriben aquí', () => {
  for (const [t, v] of [['2*9 + 3*10', 48], ['(4 + 6) * 3', 30], ['20 × 3 × 0,9', 54], ['50 + 50 * 10%', 55], ['90 € ÷ 3', 30], ['-2 + 5 = 3', 3], ['1,5 - 0,5', 1]]) assert.ok(Math.abs(calcula(t) - v) < 1e-9, t); for (const t of ['no lo sé', '', undefined, '2 * (3', 'alert(1)']) assert.ok(Number.isNaN(calcula(t)), String(t));
  for (const [t, v] of [['23,50', 23.5], ['1.234,50', 1234.5], ['1.234', 1234], ['3.5', 3.5], ['0,69', 0.6875], ['4', 4]]) assert.ok(cuadra(t, v), t); for (const [t, v] of [['23,50', 58], ['4', 5], ['3,50', 3.6]]) assert.ok(!cuadra(t, v), t);
});

it('encuentra las casillas con su botón, y distingue dos controles iguales', () => {
  const e = (rol, nombre = '', estado = []) => ({ nivel: 0, rol, nombre, estado, valor: '', lugar: '' }), l = [e('searchbox', 'Buscar'), e('button', 'Ir'), e('textbox', 'Qué'), e('textbox'), e('button', 'Vaciar la lista'), e('button', 'Añadir'), e('combobox', 'Ver'), e('button', 'Quitar'), e('button', 'Quitar')];
  assert.deepEqual(fichas(l).map((f) => [f.cajas.map((x) => señala(l, x)), f.boton?.nombre]), [[['textbox "Qué"', 'textbox #2'], 'Añadir']]); assert.deepEqual([señala(l, l[7]), señala(l, l[8])], ['button "Quitar" #1', 'button "Quitar" #2']);
});

// Cada caso tiene su web y su navegador, y casi todo es esperar a que la página se quede quieta: de tres en tres se tarda la tercera parte
describe('una vuelta entera, con un navegador de verdad', { concurrency: 3 }, () => {
it('con una web bien hecha no apunta nada, y dice qué promesas cumple', { timeout: 240000 }, async () => {
  const r = await abre(libros(), [[/Copias en total: ▢|Títulos: ▢/, (q) => ({ porque: '', cuenta: /Títulos: ▢/.test(q) ? '1 + 1 + 1' : '2 + 3 + 4' })]]);
  assert.deepEqual([r.fallos, r.no], [[], []]); for (const x of [/añade cada cosa/, /se va esa, y no otra/, /también cambia/, /Se guardan en este navegador/, /no vuelve/, /Busca por el título/, /Ordenar por título/, /Ordenar por copias/, /Vaciar la lista/, /cuenta/, /negativa/]) assert.ok(r.si.some((y) => x.test(y)), `${x}\n${r.si.join('\n')}`);
});

it('encuentra lo que está mal en una lista aunque la IA no diga nada', { timeout: 240000 }, async () => {
  const r = await abre(libros('bco')); assert.deepEqual(r.fallos.length, 3, r.fallos.join('\n')); for (const x of [/Si se busca «(ARROZ|arroz)» no sale «Arroz»/, /Al quitar «Arroz» pone .*Títulos: 3.* y tendría que poner .*Títulos: 2/, /Ordenar por título.* no las deja en orden/]) assert.ok(r.fallos.some((y) => x.test(y)), `${x}\n${r.fallos.join('\n')}`);
  assert.ok(r.c.fallos.every((f) => f.esperado && f.obtenido && f.hechos.length)); assert.ok(r.si.some((x) => /Se guardan/.test(x)), 'lo que sí va, también se dice');
});

it('ordena con números de una y de dos cifras, y recarga después de vaciar', { timeout: 240000 }, async () => {
  const r = await abre(libros('tz')); assert.equal(r.fallos.length, 2, r.fallos.join('\n')); assert.ok(r.fallos.some((x) => /Ordenar por copias» no las deja en orden/.test(x))); assert.ok(r.fallos.some((x) => /Vaciar la lista» vuelve al recargar/.test(x)));
  assert.match(r.c.fallos.find((x) => /orden/.test(x.titulo)).esperado, /\(3\), .* \(9\), .* \(12\)/);
});

/** Una lista de tareas. Con «r», al recargar se olvida de cuáles estaban hechas; con «q», «Quitar las hechas» las quita todas; con «c», no descuenta las hechas. */
const tareas = (mal = '') => `<h1>Tareas</h1><p>Marca lo que ya está hecho. Se guardan solas.</p><form id="f"><label>Tarea <input id="q" required></label><button>Añadir</button></form><p id="c"></p><ul id="l"></ul><button id="h">Quitar las hechas</button>
<script>let l0 = JSON.parse(localStorage.t || '[]'); const mal = '${mal}';
const pinta = () => { localStorage.t = JSON.stringify(l0.map((x) => (mal.includes('r') ? { q: x.q } : x))); c.textContent = 'Te quedan ' + l0.filter((x) => mal.includes('c') || !x.ya).length; l.replaceChildren(...l0.map((x) => { const li = document.createElement('li'), a = document.createElement('label'), i = document.createElement('input'); i.type = 'checkbox'; i.checked = x.ya; i.onchange = () => { x.ya = i.checked; pinta(); }; a.append(i, x.q); li.append(a); return li; })); };
f.onsubmit = (e) => { e.preventDefault(); l0.push({ q: q.value }); f.reset(); pinta(); }; h.onclick = () => { l0 = mal.includes('q') ? [] : l0.filter((x) => !x.ya); pinta(); }; pinta();</script>`;

it('en una lista de tareas, marca una y mira qué pasa', { timeout: 300000 }, async () => {
  const guion = [[/Te quedan ▢/, (q) => ({ 'Te quedan ▢': /ha marcado/.test(q) ? '3 - 1' : '1' })], [/¿Quién tiene razón/, { porque: '', razon: 'la persona' }]], mala = await abre(tareas('rqc'), guion);
  assert.equal(mala.fallos.length, 3, mala.fallos.join('\n')); for (const x of [/se desmarca al recargar/, /Quitar las hechas» no quita solo la marcada/, /Pone «Te quedan 3» y tendría que ser 2/]) assert.ok(mala.fallos.some((y) => x.test(y)), `${x}\n${mala.fallos.join('\n')}`);
  const buena = await abre(tareas(), guion); assert.deepEqual(buena.fallos, []); for (const x of [/sigue marcado/, /quita solo las marcadas/, /Te quedan 2/]) assert.ok(buena.si.some((y) => x.test(y)), `${x}\n${buena.si.join('\n')}`);
});

/** Entradas a 8 €, y con 5 o más, la mitad de precio. Con «t», la rebaja no se hace; con «m», deja pedir más de 6; con «n», empezar de nuevo no quita lo que había. */
const entradas = (mal = '') => `<h1>Cine</h1><p>Cada entrada cuesta 8 €. Con 4 entradas o más, un 50 % de descuento. Máximo 6 entradas por compra.</p><label>Entradas <input id="q" inputmode="numeric"></label><button id="k">Calcular</button><button id="z">Empezar de nuevo</button><p id="r"></p>
<script>k.onclick = () => { const n = Number(q.value); r.textContent = !(n > 0) ? 'Tiene que ser una entrada por lo menos' : n > 6 && !'${mal}'.includes('m') ? 'No pueden ser más de 6' : 'A pagar: ' + (n * 8 * (n >= 4 && !'${mal}'.includes('t') ? 0.5 : 1)).toFixed(2).replace('.', ',') + ' €'; }; z.onclick = () => { q.value = ''; if (!'${mal}'.includes('n')) r.textContent = ''; };</script>`;
const LIMITE = [/Busca solo las frases/, { limites: [{ frase: 'Máximo 6 entradas por compra.', casilla: 'Entradas', no_vale: '9', vale: '6' }] }], PAGAR = [/A pagar: ▢/, (q) => { const n = Number(/Entradas: (\d+)/.exec(q)[1]); return { 'A pagar: ▢ €': n >= 4 ? `${n} * 8 * 50%` : `${n} * 8` }; }];

it('la IA dice la cuenta y el límite; el resultado lo mira el programa', { timeout: 240000 }, async () => {
  const mala = await abre(entradas('tmn'), [LIMITE, PAGAR, [/¿Quién tiene razón/, { porque: '', razon: 'la persona' }], [/qué tiene que hacer la web/, { porque: '', tiene_que: 'no aceptarlo' }], [/es un fallo/, { porque: '', es_fallo: true }]]);
  assert.equal(mala.fallos.length, 3, mala.fallos.join('\n')); for (const x of [/Pone «A pagar: 32,00 €» y tendría que ser 16/, /Empezar de nuevo» no quita lo que había: sigue «A pagar: 16,00 €/, /en «Entradas» se escribe «9», lo acepta/]) assert.ok(mala.fallos.some((y) => x.test(y)), `${x}\n${mala.fallos.join('\n')}`);
  assert.ok(mala.preguntas.filter((q) => /▢/.test(q)).every((q) => !/A pagar: \d/.test(q)), 'la cuenta se le pide sin enseñarle el resultado'); assert.equal(mala.c.fallos.find((f) => /lo acepta/.test(f.titulo)).promesa, 'Máximo 6 entradas por compra.');
  const buena = await abre(entradas(), [LIMITE, PAGAR]); assert.deepEqual(buena.fallos, []); for (const x of [/Máximo 6/, /A pagar/, /Empezar de nuevo/, /negativa/]) assert.ok(buena.si.some((y) => x.test(y)), `${x}\n${buena.si.join('\n')}`);
});

it('si la IA se equivoca o se contradice, no se apunta nada', { timeout: 240000 }, async () => {
  let n = 0; const loca = await abre(entradas(), [[/Busca solo las frases/, { limites: [{ frase: 'Máximo 6 entradas por compra.', casilla: 'Entradas', no_vale: '5', vale: '6' }] }], [/▢/, () => ({ 'A pagar: ▢ €': `${++n} * 1000` })], [/qué tiene que hacer la web/, { porque: '5 es menos que 6', tiene_que: 'aceptarlo' }], [/elige las que prometen/, { lista: [{ frase: 'Cada entrada cuesta 8 €.', comprobar: 'Calcular una' }] }], [/Di los pasos/, { pasos: [{ accion: 'escribe', en: 'textbox "Entradas"', texto: '1' }, { accion: 'pulsa', en: 'button "Calcular"', texto: '' }] }], [/Lo que promete/, { tendria: '8', pasa: '8', cumple: 'no', falla: 'No me gusta' }]]);
  assert.deepEqual(loca.fallos, []); const x = loca.comprobado.find((y) => y.sospecha); assert.deepEqual([x.promesa, x.cumple, x.opina, x.sospecha], ['Cada entrada cuesta 8 €.', undefined, true, 'No me gusta'], 'lo que solo opina se cuenta aparte');
});

it('si a la IA se le olvida un dato, no es un fallo de la web', { timeout: 240000 }, async () => {
  const html = `<p>La noche cuesta 30 € por persona.</p><label>Noches <input id="n" type="number"></label><label>Personas <input id="p" type="number"></label><button id="b">Calcular</button><p id="r" role="status"></p><script>b.onclick = () => { r.textContent = n.value > 0 && p.value > 0 ? 'Total: ' + n.value * p.value * 30 + ' €' : 'Pon por lo menos 1.'; };</script>`;
  const r = await abre(html, [[/Total: ▢/, (q) => ({ 'Total: ▢ €': `30 * ${/Noches: (\d+)/.exec(q)?.[1] ?? 1}` })], [/¿Quién tiene razón/, { porque: '', razon: 'la persona' }]]);
  assert.deepEqual(r.fallos, []);
});

it('una tarea hecha ya no está pendiente, y eso no hay que preguntárselo a la IA', { timeout: 240000 }, async () => {
  const pone = (x) => x.replace("'Te quedan ' + l0.filter((x) => mal.includes('c') || !x.ya).length", "'Quedan ' + l0.filter((x) => mal.includes('c') || !x.ya).length + ' por hacer'"), mala = await abre(pone(tareas('c')), []);
  assert.equal(mala.fallos.length, 1, mala.fallos.join('\n')); assert.match(mala.fallos[0], /Con una marcada, sigue poniendo «Quedan 3 por hacer»/); assert.deepEqual((await abre(pone(tareas()), [])).fallos, []);
});

it('una oferta no es una norma', { timeout: 240000 }, async () => {
  const r = await abre(entradas(), [[/Busca solo las frases/, { limites: [{ frase: 'Con 4 entradas o más, un 50 % de descuento.', casilla: 'Entradas', no_vale: '3', vale: '4' }] }], [/qué tiene que hacer la web/, { porque: '', tiene_que: 'no aceptarlo' }], [/¿Qué es esa frase/, { es: 'algo gratis o con descuento' }]]);
  assert.deepEqual(r.fallos, []); assert.ok(!r.comprobado.some((x) => /50 %/.test(x.promesa)), 'ni bien ni mal: no era un límite');
});

it('con una IA pequeña la prueba va guiada, y el informe dice también lo que va bien', { timeout: 300000 }, async () => {
  const d = join(raiz, 'sesion'); await mkdir(d); await writeFile(join(d, 'index.html'), `<!doctype html><html lang="es"><meta charset="utf-8"><title>Cine</title><body>${entradas('n')}</body></html>`);
  const ia = { url: 'http://127.0.0.1:1/v1', nombre: 'de mentira', modelo: 'mentira:4b', casa: true, memoria: 16384, trae: async (_, b) => ({ estado: 200, texto: JSON.stringify({ choices: [{ message: { content: /es un fallo/.test(b.messages.at(-1).content) ? '{"porque":"","es_fallo":true}' : '{}' }, finish_reason: 'stop' }] }) }) }, dice = [];
  const s = await sesion(d, undefined, (x) => dice.push(x), { sesiones: join(raiz, 'sesiones'), quien: { quien: 'mentira:4b', ia } }); try { assert.deepEqual([s.vueltas, s.hechas, s.corte, s.c.fallos.length], [1, 1, '', 1], dice.join('\n')); assert.ok(dice.some((x) => /^Vuelta 1 de 1: Vuelta guiada/.test(x)) && dice.some((x) => /cosas comprobadas, \d+ van bien, 1 no/.test(x)), dice.join('\n')); await informe(s); } finally { s.cierra(); }
  const pagina = await readFile(join(s.destino, 'index.html'), 'utf8'), datos = JSON.parse(await readFile(join(s.destino, 'sesion.json'), 'utf8')); assert.match(pagina, /<h2>Lo que va bien<\/h2>[^]*cantidad negativa/); assert.ok(datos.comprobado.some((x) => x.cumple === false) && datos.comprobado.some((x) => x.cumple));
});
});
