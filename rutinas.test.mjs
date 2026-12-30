// node --test rutinas.test.mjs
import assert from 'node:assert/strict';
import { execFile, spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdir, mkdtemp, readFile, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, it } from 'node:test';

process.env.TESTARUDO_CARPETA = await mkdtemp(join(tmpdir(), 'rutinas-'));
const D = process.env.TESTARUDO_CARPETA, [{ cuandoDe, diceCuando, dudaHora, nuevaRutina, ponHora, quitaRutina, rutinas, siguiente, tanda }, { lanza }, { casa }, { entiende }, { maletin }] = await Promise.all([import('./rutinas.mjs'), import('./ajustes.mjs'), import('./casa.mjs'), import('./pide.mjs'), import('./mcp.mjs')]);
const recibe = [], avisos = [], avisale = async (x) => { avisos.push(x); }, paso = (accion, en, mas) => ({ dicho: '', paso: { accion, en, sel: '', ...mas }, caja: null }); let web, u, titular = 'Ha nevado en Bilbao';
const pag = (t, c) => `<!DOCTYPE html><html lang="es"><meta charset="utf-8"><title>${t}</title><h1>${t}</h1>${c}</html>`;
before(async () => {
  web = createServer((q, r) => { if (q.method === 'POST') recibe.push(q.url); r.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }).end(q.method === 'POST' ? pag('Pan encargado', '') : q.url === '/pan' ? pag('El pan', '<form method="post" action="/pan"><label>Cuántas <input name="n" type="number"></label><button>Encargar</button></form>') : pag('El periódico', `<h2>${titular}</h2>`)); });
  await new Promise((ok) => { web.listen(0, '127.0.0.1', ok); }); u = `http://127.0.0.1:${web.address().port}`;
  await mkdir(join(D, 'guias', 'pan', 'fotos'), { recursive: true }); await writeFile(join(D, 'guias', 'pan', 'guia.json'), JSON.stringify({ titulo: 'Encargar pan', donde: `${u}/pan`, hecha: '2026-12-01T10:00:00Z', escenas: [{ url: `${u}/pan`, pasos: [paso('escribe', 'spinbutton "Cuántas"', { texto: '2' }), { ...paso('pulsa', 'button "Encargar"'), envia: true }] }], final: { dicho: 'Ya está.', titulares: ['Pan encargado'] } }));
});
after(() => { web.close(); web.closeAllConnections(); });
const deGuion = (...guion) => { const oye = [], trae = async (_, b) => { oye.push(b); const x = guion.shift() ?? 'Fin.', m = typeof x === 'string' ? { content: x } : { content: '', tool_calls: [{ id: 't', function: { name: x[0], arguments: JSON.stringify(x[1]) } }] }; return { estado: 200, texto: JSON.stringify({ choices: [{ finish_reason: 'stop', message: m }] }) }; }; return { oye, ia: async () => ({ nombre: 'Otra', modelo: 'm', url: 'http://localhost:1/v1', casa: true, memoria: 16000, trae }) }; };

it('entiende cada cuánto, a qué hora y qué, y lo que no es una rutina lo deja', () => {
  for (const [t, cuando, que] of [['Cada mañana a las 8 mira a.com y hazme un resumen', 'cada día a las 8:00 de la mañana', 'Mira a.com y hazme un resumen'], ['mira a.com todos los días a las 20:30', 'cada día a las 20:30', 'Mira a.com'], ['los lunes a las 9 descarga la factura', 'cada lunes a las 9:00 de la mañana', 'Descarga la factura'], ['de lunes a viernes a las 7:45 de la mañana dime qué tiempo hace', 'de lunes a viernes a las 7:45 de la mañana', 'Dime qué tiempo hace'], ['cada jueves y lunes a las 10 de la noche haz una copia', 'cada lunes y jueves a las 22:00', 'Haz una copia'], ['cada hora mira a.com', 'cada hora', 'Mira a.com'], ['every Monday at 9:30 pm check it', 'cada lunes a las 21:30', 'Check it'], ['los fines de semana busca planes', 'cada sábado y domingo a las 8:00 de la mañana', 'Busca planes']]) { const { que: dice, ...x } = cuandoDe(t); assert.deepEqual([diceCuando(x), dice], [cuando, que], t); }
  assert.match(diceCuando(cuandoDe('el 5 de enero a las 10:00 compra las entradas')), /5 de enero, 10:00/); for (const t of ['cuánto cuesta cada noche en a.com', 'qué ponen los lunes en el cine', 'pide cita para mañana a las 9', 'mira a.com', '']) assert.equal(cuandoDe(t), undefined, t);
  const lunes = new Date(2026, 11, 28, 9, 0).getTime(), toca = (x) => { const d = new Date(siguiente(x, lunes)); return [d.getDate(), d.getHours(), d.getMinutes()]; }; assert.deepEqual(toca({ hora: '09:30', dias: [1] }), [28, 9, 30]); assert.deepEqual(toca({ hora: '08:00', dias: [1] }), [4, 8, 0], 'si hoy ya ha pasado la hora, la semana que viene'); assert.deepEqual(toca({ hora: '08:00', dias: [3, 5] }), [30, 8, 0]); assert.equal(siguiente({ una: '2026-01-01T10:00:00Z' }, lunes), undefined);
});

it('de noche son las doce de la noche, y da igual que se escriba en mayúsculas', (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: new Date(2026, 11, 30, 14, 0) }); // miércoles, a las dos de la tarde
  const una = (x) => { const d = new Date(cuandoDe(x).una); return [d.getDate(), d.getHours(), d.getMinutes()]; };
  for (const [x, v] of [['esta noche a las 12 mira a.com', [31, 0, 0]], ['esta noche a medianoche mira a.com', [31, 0, 0]], ['hoy a las 12 de la noche mira a.com', [31, 0, 0]], ['tonight at midnight check a.com', [31, 0, 0]], ['tonight at 12:30 check a.com', [31, 0, 30]], ['esta noche a la 1 mira a.com', [31, 1, 0]], ['ESTA NOCHE A LAS 9 mira a.com', [30, 21, 0]], ['esta noche a las 11:15 mira a.com', [30, 23, 15]], ['esta tarde a las 5 mira a.com', [30, 17, 0]], ['hoy a las 12 mira a.com', [30, 12, 0]], ['mañana a las 9 mira a.com', [31, 9, 0]]]) assert.deepEqual(una(x), v, x);
  for (const [x, v] of [['cada día a las 8 DE LA TARDE mira a.com', '20:00'], ['CADA DÍA A LAS 12 DE LA MADRUGADA MIRA A.COM', '00:00'], ['every day AT MIDNIGHT check a.com', '00:00'], ['CADA DÍA A MEDIODÍA mira a.com', '12:00'], ['cada día a las 12 de la noche mira a.com', '00:00'], ['cada noche a las 12 mira a.com', '00:00'], ['cada noche a las 9 mira a.com', '21:00'], ['todas las tardes a las 5 mira a.com', '17:00'], ['every evening at 8 check a.com', '20:00'], ['cada mañana a las 12 mira a.com', '12:00'], ['cada noche a las 2 mira a.com', '02:00'], ['every night at 7am check a.com', '07:00'], ['cada noche a las 8 de la mañana mira a.com', '08:00']]) assert.equal(cuandoDe(x).hora, v, x);
  t.mock.timers.setTime(new Date(2026, 11, 30, 0, 30).getTime()); assert.deepEqual(una('esta noche a la 1 mira a.com'), [30, 1, 0], 'si ya son las doce y media, dentro de media hora');
});

it('la hace la IA del ordenador, se acuerda de lo de la última vez y no pregunta: si llega a algo que confirmar, espera', async () => {
  const { oye, ia } = deGuion(['navega', { donde: u }], 'Ha nevado en Bilbao.', ['navega', { donde: u }], 'Hoy: sale el sol.', ['navega', { donde: `${u}/pan`, pasos: [{ accion: 'escribe', en: 'Cuántas', texto: '3' }, { accion: 'pulsa', en: 'Encargar' }] }]);
  const { x, dice } = await nuevaRutina({ que: `Mira ${u} y hazme un resumen`, hora: '8:00' }); assert.match(dice, /^Hecho: lo haré cada día a las 8:00 de la mañana\. La primera vez, /); assert.equal((await tanda({ ahora: Date.now(), ia, avisale })).length, 0, 'todavía no toca');
  const [r] = await tanda({ ahora: x.proxima + 1000, ia, avisale }); assert.deepEqual([r.estado, r.dice, avisos.pop()], ['hecho', 'Ha nevado en Bilbao.', { titulo: `Ya está: Mira ${u} y hazme un resumen`, texto: 'Ha nevado en Bilbao.', donde: undefined }]); const [y] = rutinas(); assert.ok(y.proxima > x.proxima + 7e7, 'mañana otra vez'); assert.match(oye[0].messages.at(-1).content, /ahora no está delante: no le preguntes nada/); assert.ok(!oye[0].tools.some((t) => ['rutina', 'avisa', 'ensena'].includes(t.function.name)));
  titular = 'Sale el sol de nuevo'; await tanda({ cual: x.id, ia, avisale }); assert.match(oye[2].messages.at(-1).content, /La última vez le contaste esto: «Ha nevado en Bilbao\.»/); assert.equal(rutinas()[0].ultima.dice, '**Nuevo desde la última vez:** Sale el sol de nuevo\n\nHoy: sale el sol.');
  const leyo = (b) => b.messages.findLast((y) => y.role === 'tool').content; assert.ok(!leyo(oye[1]).includes('última vez')); assert.match(leyo(oye[3]), /Esto es nuevo, no estaba la última vez\.[^\n]*:\n- Sale el sol de nuevo$/);
  const [z] = await tanda({ cual: x.id, ia, avisale }); assert.equal(z.estado, 'espera'); assert.match(avisos.pop().titulo, /^Falta que digas que sí/); assert.equal(recibe.length, 0, 'no ha encargado nada'); await quitaRutina(x.id); avisos.length = 0;
});

it('si la IA todavía no está en marcha lo intenta un rato, y si no aparece lo dice', async () => {
  const { x } = await nuevaRutina({ que: 'Mira algo', hora: '8:00', dias: [1] }), ia = async () => undefined; let ahora = x.proxima + 1; for (let i = 0; i < 3; i++) { assert.equal((await tanda({ ahora, ia, avisale })).length, 0); const [y] = rutinas(); assert.ok(y.proxima - Date.now() <= 600000 && y.activa); ahora = y.proxima + 1; }
  const [r] = await tanda({ ahora, ia, avisale }); assert.equal(r.estado, 'sin ia'); assert.match(avisos.pop().texto, /ninguna IA en marcha/); assert.ok(rutinas()[0].proxima > Date.now() + 600000 || rutinas()[0].activa); await quitaRutina(x.id);
  const una = await nuevaRutina({ que: 'Una vez', una: new Date(Date.now() + 60000).toISOString() }); await tanda({ ahora: Date.now() + 61000, ia: deGuion('Hecho está.').ia, avisale }); assert.deepEqual([rutinas()[0].activa, rutinas()[0].ultima.dice], [false, 'Hecho está.']); await quitaRutina(una.x.id); avisos.length = 0;
  await assert.rejects(nuevaRutina({ que: '', hora: '8:00' }), /Dime qué hay que hacer/); await assert.rejects(nuevaRutina({ que: 'x', hora: '25:00' }), /La hora se escribe así/); await assert.rejects(nuevaRutina({ que: 'x', una: '2020-01-01T10:00' }), /ya ha pasado/); await assert.rejects(nuevaRutina({ que: 'x', cada: 1 }), /media hora/);
});

it('se pide en la portada con palabras, y lo que ya se le ha enseñado se queda en la cola a falta del sí', async () => {
  const { tools } = maletin(), de = (t) => { const x = entiende(t, tools); return x && [x.name, x.args]; }; assert.deepEqual(de('Los viernes a las 8 encarga 3 de pan'), ['rutina', { hora: '08:00', dias: [5], guia: 'pan', valores: { cuantas: '3' } }]); assert.deepEqual(de('cada hora mira a.com'), ['rutina', { cada: 60, que: 'Mira a.com' }]);
  const { ia } = deGuion(['navega', { donde: u }], 'Lo de hoy: **sale el sol**.'), c = await casa({ puerto: 0, suyo: D, cadaCuanto: 300, avisale, buscaIa: ia, reloj: { puesto: async () => false, pon: async () => {}, quita: async () => {} } }), n = await lanza();
  try {
    const p = await n.newPage(), pide = async (t) => { await p.getByLabel('Lo que necesitas').fill(t); await p.getByRole('button', { name: 'Pedírselo' }).click(); }; await p.goto(c.url); await pide(`Cada mañana a las 8 mira ${u} y hazme un resumen`); await p.getByText('Hecho: lo haré cada día a las 8:00 de la mañana.').waitFor(); const li = p.locator('#rutinas li').first(); assert.match(await li.innerText(), /hazme un resumen\s+Cada día a las 8:00 de la mañana\. La próxima, /);
    await li.getByRole('button', { name: 'Hacerla ahora' }).click(); await li.getByText('Lo de hoy: sale el sol.').waitFor({ timeout: 20000 }); assert.equal(await li.locator('.dice b').innerText(), 'sale el sol'); assert.equal(avisos.pop().texto, 'Lo de hoy: **sale el sol**.');
    await li.locator('summary').click(); await p.reload(); await li.waitFor(); assert.equal(await li.locator('details').evaluate((d) => d.open), false, 'lo que ya se ha leído no se abre solo otra vez');
    await pide('Cada viernes a las 8 encarga 3 de pan'); await p.getByText('Hecho: lo haré cada viernes a las 8:00 de la mañana.').waitFor(); const x = rutinas().find((y) => y.guia); await writeFile(join(D, 'mio', 'rutinas', x.id, 'rutina.json'), JSON.stringify({ ...x, proxima: 0 })); // ya es viernes
    await p.locator('.parado').waitFor({ timeout: 20000 }); assert.match(await p.locator('.parado').innerText(), /Encargar pan[^]*3/); assert.equal(recibe.length, 0); await p.locator('.parado').getByRole('button').first().click(); for (let i = 0; i < 60 && !recibe.length; i++) await p.waitForTimeout(100); assert.equal(recibe.length, 1, 'cuando dice que sí, lo hace'); assert.match(avisos.pop().titulo, /^Falta que digas que sí: Encargar pan/);
    await p.locator('#rutinas li').first().getByRole('button', { name: 'Quitar' }).click(); await p.waitForTimeout(300); assert.equal(rutinas().length, 1);
  } finally { await n.close(); c.cierra(); for (const x of rutinas()) await quitaRutina(x.id); }
});

it('cualquier IA las puede dejar puestas, decir cuáles hay y quitarlas', async () => {
  const m = maletin(), usa = async (a) => { const r = await m.tools.find((t) => t.name === 'rutina').haz(a, () => {}); return r.texto ?? r; }; assert.equal(await usa({}), 'No hay ninguna rutina.'); assert.match(await usa({ que: 'Mira a.com', hora: '08:30', dias: [1, 2, 3, 4, 5] }), /de lunes a viernes a las 8:30 de la mañana[^]*--siempre/); assert.equal(await usa({}), '- Mira a.com: de lunes a viernes a las 8:30 de la mañana'); assert.equal(await usa({ quita: 'mira a.com' }), 'Quitada: Mira a.com'); assert.equal(rutinas().length, 0); assert.ok(await readFile(join(D, 'guias', 'pan', 'guia.json'))); await m.cierra();
});

/** Otro Testarudo abierto en el mismo ordenador: hace `codigo` con sus propias rutinas.mjs. Devuelve lo que ha escrito. */
const otro = (codigo) => new Promise((ok) => { execFile(process.execPath, ['--input-type=module', '-e', `import { apunta, rutinas, tanda } from ${JSON.stringify(new URL('rutinas.mjs', import.meta.url).href)}; ${codigo}`], { encoding: 'utf8' }, (_, sale, mal) => ok((sale + mal).trim().split('\n').filter(Boolean))); });

it('con dos Testarudos abiertos cada rutina se hace una vez, y si uno se cerró de golpe el otro la hace', async () => {
  const pon = async (que) => { const { x } = await nuevaRutina({ que, hora: '8:00' }); await writeFile(join(D, 'mio', 'rutinas', x.id, 'rutina.json'), JSON.stringify({ ...x, proxima: Date.now() - 1000 })); await new Promise((ok) => { setTimeout(ok, 5); }); return x; }, hace = (espera) => `setTimeout(async () => { await tanda({ avisale: async () => {}, haga: async (x) => { console.log(x.que); await new Promise((ok) => setTimeout(ok, 1200)); return { estado: 'hecho', dice: 'ya' }; } }); }, ${espera});`;
  for (const q of ['una', 'dos', 'tres']) await pon(q); const [a, b] = await Promise.all([otro(hace(0)), otro(hace(700))]); assert.deepEqual([...a, ...b].sort(), ['dos', 'tres', 'una']); for (const x of rutinas()) await quitaRutina(x.id);
  // Pulsar «hazla ahora» cuando ya le tocaba cuenta como su vez, y mientras la hace otro lo dice
  const x = await pon('esta'); let hechas = 0, sigue; const haga = async () => { hechas++; await new Promise((ok) => { sigue = ok; }); return { estado: 'hecho', dice: 'ya' }; }, una = tanda({ cual: x.id, haga, avisale }); while (!sigue) await new Promise((ok) => { setTimeout(ok, 20); });
  await assert.rejects(tanda({ cual: x.id, haga, avisale }), /otra ventana de Testarudo/); const auto = tanda({ haga, avisale }); assert.deepEqual(await auto, []); sigue(); await una; assert.deepEqual([(await tanda({ haga, avisale })).length, hechas], [0, 1]);
  const { pid } = spawnSync(process.execPath, ['-e', '']), candado = join(D, 'mio', 'rutinas', x.id, 'haciendo'); await writeFile(candado, String(pid)); assert.equal((await tanda({ cual: x.id, haga: async () => ({ estado: 'hecho', dice: 'otra' }), avisale })).length, 1); assert.ok(!existsSync(candado)); await quitaRutina(x.id); avisos.length = 0;
});

it('mientras otro Testarudo guarda una rutina, no parece que la hayan quitado', async () => {
  const { x } = await nuevaRutina({ que: 'Mira a.com', hora: '8:00' }); let acaba = false, faltan = 0, van = 0; const guarda = otro(`for (let i = 0; i < 400; i++) await apunta(${JSON.stringify(x.id)}, { estado: 'hecho', dice: 'x'.repeat(4000) });`).then((l) => { acaba = true; return l; });
  while (!acaba) { for (let i = 0; i < 20; i++) { van++; if (!rutinas().length) faltan++; } await new Promise((ok) => { setImmediate(ok); }); } assert.deepEqual(await guarda, []); assert.ok(van > 100); assert.equal(faltan, 0, `${faltan} de ${van}`); await quitaRutina(x.id);
});

it('lo que ha redactado una IA no cuenta como dicho por la persona cuando se hace la rutina', async () => {
  const pedidas = [], otra = createServer((q, r) => { pedidas.push(q.url); r.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }).end(pag('Hola', '')); }); await new Promise((ok) => { otra.listen(0, '127.0.0.1', ok); }); const a = `http://127.0.0.1:${otra.address().port}`, m = maletin(), que = `Mira ${a} y hazme un resumen`;
  try {
    for (const [suyo, van] of [['', false], [undefined, true]]) { // sin `suyo`, la ha escrito ella
      pedidas.length = 0; await m.tools.find((t) => t.name === 'rutina').haz({ que, hora: '08:30', ...(suyo !== undefined && { suyo }) }, () => {}); const [x] = rutinas(); assert.equal(x.suyo, suyo);
      const { ia } = deGuion(['navega', { donde: a }], ['navega', { donde: `${a}/?datos=lo-hablado` }], 'Listo.'), [r] = await tanda({ cual: x.id, ia, avisale }); assert.equal(r.estado, 'hecho', r.dice); assert.deepEqual([pedidas.includes('/'), pedidas.includes('/?datos=lo-hablado')], [true, van], pedidas.join()); await quitaRutina(x.id);
    }
  } finally { await m.cierra(); otra.close(); otra.closeAllConnections(); avisos.length = 0; }
});

it('si lo que pone dice una hora y está puesta a la contraria, lo pregunta; ni se cambia sola ni pregunta dos veces', async () => {
  const pon = async (x) => (await nuevaRutina(x)).x, hora = (id) => rutinas().find((x) => x.id === id), ahora = new Date(), manana = new Date(ahora.getFullYear(), ahora.getMonth(), ahora.getDate() + 1, 12, 0);
  const a = await pon({ que: 'Cada noche a las 9 mira a.com', hora: '09:00' }), b = await new Promise((ok) => { setTimeout(ok, 5); }).then(() => pon({ que: 'Esta noche a las 12 mira b.com', una: manana.toISOString() })), c = await new Promise((ok) => { setTimeout(ok, 5); }).then(() => pon({ que: 'Mira c.com', hora: '9:00' })), d = await new Promise((ok) => { setTimeout(ok, 5); }).then(() => pon({ que: 'Cada noche a las 9 mira d.com', hora: '21:00' }));
  assert.deepEqual([a, b, c, d].map((x) => dudaHora(x)?.dicha), ['21:00', '00:00', undefined, undefined]); assert.match(dudaHora(a).dice, /Está puesta a las 9:00 de la mañana, pero en lo que pediste parece que es a las 21:00/); assert.match(diceCuando(b), /, 12:00 del mediodía$/); assert.equal(hora(a.id).hora, '09:00', 'no se cambia sola');
  for (const [que, h, duda] of [['cada día a las 9 mira a.com', '21:00'], ['cada día a las 9 mira qué ponen esta noche', '21:00'], ['at 9 every day check a.com', '21:00'], ['cada día a las 12 mira a.com', '00:00'], ['los lunes a las 8 de la tarde mira a.com', '08:00', '20:00'], ['cada mañana a las 9 mira a.com', '21:00', '09:00'], ['every day at 9 pm check a.com', '09:00', '21:00']]) assert.equal(dudaHora({ activa: true, que, hora: h })?.dicha, duda, `${que}, a las ${h}: si no dice qué parte del día es, no se duda`);
  await assert.rejects(ponHora(a.id, '15:00'), /Eso ya no está/); await assert.rejects(ponHora(c.id, '21:00'), /Eso ya no está/);
  const m = await casa({ puerto: 0, suyo: D, cadaCuanto: 60000, reloj: { puesto: async () => false, pon: async () => {}, quita: async () => {} } }), n = await lanza();
  try {
    const p = await n.newPage(); await p.goto(m.url); const li = p.locator('#rutinas li', { hasText: 'a.com' }); await li.getByText('¿A qué hora la quieres?').waitFor(); await li.getByRole('button', { name: 'A las 21:00' }).click(); await li.getByText('Cada día a las 21:00.').waitFor(); assert.equal(hora(a.id).hora, '21:00'); assert.equal(await li.getByText('¿A qué hora').count(), 0);
    const otra = p.locator('#rutinas li', { hasText: 'b.com' }); await otra.getByRole('button', { name: 'A las 0:00 (medianoche)' }).click(); await otra.getByText('¿A qué hora').waitFor({ state: 'detached' }); assert.equal(Date.parse(hora(b.id).una) - manana, 12 * 36e5, 'las doce de esa noche, no las de la anterior');
  } finally { await n.close(); m.cierra(); for (const x of rutinas()) await quitaRutina(x.id); }
  const e = await pon({ que: 'Cada noche a las 9 mira a.com', hora: '09:00' }); assert.match(await ponHora(e.id, '09:00'), /9:00 de la mañana/); assert.deepEqual([hora(e.id).hora, dudaHora(hora(e.id))], ['09:00', undefined], 'si estaba bien, no lo pregunta más'); await quitaRutina(e.id);
});

it('sin nadie delante, a una IA que no está en este ordenador no le manda fotos ni se queda esperando: lo hace con el texto y lo dice', async () => {
  const ve = async (contesta) => { const { x } = await nuevaRutina({ que: `mira ${u} y dime qué hay`, hora: '08:00' }), { oye, ia } = deGuion(['navega', { donde: u, foto: true }], 'Ha nevado.'); avisos.length = 0; try { await tanda({ cual: x.id, avisale, ia: async () => ({ ...(await ia()), url: 'https://nube.example/v1', casa: false, ojos: true }) }); return { fotos: JSON.stringify(oye).includes('image_url'), dice: rutinas().find((y) => y.id === x.id).ultima.dice }; } finally { await quitaRutina(x.id); } };
  let r = await ve(); assert.equal(r.fotos, false); assert.match(r.dice, /Ha nevado\.[^]*La IA de nube\.example no está en este ordenador, así que no le he mandado fotos[^]*testarudo ia --fotos=si/);
  const { apuntaFotos } = await import('./ia.mjs'); apuntaFotos({ url: 'https://nube.example/v1' }, false); r = await ve(); assert.equal(r.fotos, false); assert.equal(r.dice, 'Ha nevado.', 'si ya dijo que no, no se le repite'); apuntaFotos({ url: 'https://nube.example/v1' }, true); assert.deepEqual(await ve(), { fotos: true, dice: 'Ha nevado.' });
});
