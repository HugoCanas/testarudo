// node --test movil.test.mjs      Con NTFY=http://127.0.0.1:2586, contra un servidor de ntfy de verdad en vez del de mentira
import assert from 'node:assert/strict';
import { mkdir, mkdtemp, stat, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, it } from 'node:test';
import { setTimeout as pausa } from 'node:timers/promises';

process.env.TESTARUDO_CARPETA = await mkdtemp(join(tmpdir(), 'movil-'));
const D = process.env.TESTARUDO_CARPETA, [{ alMovil, apaga, elMovil, enciende, encargos, encargosDeAntes, enlaces, escucha, pregunta }, { tablero }, { lanza }, { casa }, { delMovil, nuevaRutina, quitaRutina, rutinas, tanda }, { olvidalo, pendiente, pendientes }] = await Promise.all(['./movil.mjs', './qr.mjs', './ajustes.mjs', './casa.mjs', './rutinas.mjs', './avisame.mjs'].map((x) => import(x)));
// Un ntfy de mentira: guarda lo que le dejan en cada canal y se lo pasa a quien escucha
const mensajes = [], oyen = new Set(); let n = 0, corta = false;
const ntfy = createServer(async (q, r) => {
  const u = new URL(q.url, 'http://x'), trozos = []; for await (const c of q) trozos.push(c); const cuerpo = Buffer.concat(trozos).toString();
  if (q.method === 'POST') { if (corta) { q.socket.destroy(); return; } const y = { id: `m${++n}`, time: Math.floor(Date.now() / 1000), event: 'message', ...(u.pathname === '/' ? JSON.parse(cuerpo) : { topic: u.pathname.slice(1), message: cuerpo }) }; mensajes.push(y); for (const o of oyen) if (o.canal === y.topic) o.r.write(`${JSON.stringify(y)}\n`); r.end(JSON.stringify(y)); return; }
  const canal = /^\/(.+)\/json$/.exec(u.pathname)[1], since = u.searchParams.get('since'), l = mensajes.filter((x) => x.topic === canal), van = /^\d+$/.test(since) ? l.filter((x) => x.time >= Number(since)) : l.slice(l.findIndex((x) => x.id === since) + 1), poll = u.searchParams.has('poll'); r.writeHead(200, { 'content-type': 'application/x-ndjson' });
  if (!poll) r.write(`${JSON.stringify({ id: 'o', event: 'open', topic: canal })}\n`); for (const x of van) r.write(`${JSON.stringify(x)}\n`); if (poll) { r.end(); return; } const o = { canal, r }; oyen.add(o); q.on('close', () => oyen.delete(o));
});
const HUELLA = ['111111100010001000011011001111111', '110010101111011111000010001010110', '111111101101001101100011110101010'];
const recibe = [], paso = (accion, en, mas) => ({ dicho: `Pulsa «${/"(.+)"/.exec(en)[1]}»`, paso: { accion, en, sel: '', ...mas }, caja: null }), pag = (t, c) => `<!DOCTYPE html><html lang="es"><meta charset="utf-8"><title>${t}</title><h1>${t}</h1>${c}</html>`; let web, u, S, huecos = '';
before(async () => {
  await new Promise((ok) => { ntfy.listen(0, '127.0.0.1', ok); }); S = process.env.NTFY ?? `http://127.0.0.1:${ntfy.address().port}`;
  web = createServer(async (q, r) => { let b = ''; for await (const c of q) b += c; if (q.method === 'POST') recibe.push(decodeURIComponent(b)); r.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }).end(q.method === 'POST' ? pag('Pan encargado', '') : q.url === '/cita' ? pag('Pide cita', huecos ? `<form method="post" action="/cita"><label>Día <select name="dia">${huecos}</select></label><button>Confirmar</button></form>` : '<p>No quedan citas</p>') : pag('El pan', '<form method="post" action="/pan"><label>Cuántas <input name="n" type="number"></label><button>Encargar</button></form>')); });
  await new Promise((ok) => { web.listen(0, '127.0.0.1', ok); }); u = `http://127.0.0.1:${web.address().port}`;
  const guia = async (id, titulo, ruta, pasos) => { await mkdir(join(D, 'guias', id, 'fotos'), { recursive: true }); await writeFile(join(D, 'guias', id, 'guia.json'), JSON.stringify({ titulo, donde: `${u}${ruta}`, hecha: '2026-12-01T10:00:00Z', escenas: [{ url: `${u}${ruta}`, pasos }], final: { dicho: 'Ya está.', titulares: ['Pan encargado'] } })); };
  await guia('pan', 'Encargar pan', '/pan', [paso('escribe', 'spinbutton "Cuántas"', { texto: '2' }), { ...paso('pulsa', 'button "Encargar"'), envia: true }]); await guia('cita', 'Pedir cita', '/cita', [paso('elige', 'combobox "Día"', { texto: 'Lunes 4' }), { ...paso('pulsa', 'button "Confirmar"'), envia: true }]);
});
after(() => { for (const s of [web, ntfy]) { s.close(); s.closeAllConnections(); } });
/** El móvil de la persona: ve lo que le llega y pulsa los botones. */
const telefono = async () => { const m = elMovil(), l = [], para = new AbortController(); let listo; const va = new Promise((ok) => { listo = ok; }); escucha(m, m.canal, (x) => l.push(x), { senal: para.signal, alConectar: () => listo() }); await va; let vistos = 0; return { l, para: () => para.abort(), async llega(re, ms = 25000) { for (const t = Date.now(); Date.now() - t < ms; await pausa(50)) { const i = l.findIndex((x, k) => k >= vistos && re.test(`${x.title}\n${x.message}`)); if (i >= 0) { vistos = i + 1; return l[i]; } } throw new Error(`No llega ${re}: ${JSON.stringify(l.map((x) => [x.title, x.message]))}`); }, async pulsa(x, nombre) { const a = x.actions.find((y) => y.label === nombre); assert.ok(a, `${nombre} en ${JSON.stringify(x.actions)}`); await fetch(a.url, { method: a.method, body: a.body }); }, async escribe(texto) { await fetch(`${m.servidor}/${m.canal}`, { method: 'POST', body: texto }); } }; };

it('el código para la cámara está bien dibujado', () => { // comprobado antes con un lector de verdad: esto es para que no se estropee
  const m = tablero('https://ntfy.sh/testarudo-k7m2-9xpq-4wzt-a3fh'), s = m.map((f) => f.map((c) => (c ? 1 : 0)).join('')); assert.deepEqual([s.length, s[0], s[10], s[32]], [33, HUELLA[0], HUELLA[1], HUELLA[2]]); assert.throws(() => tablero('a'.repeat(107)), /largo/);
});

it('no sale nada hasta que se enciende, el canal no se puede adivinar y se puede pedir que no cuente nada', async () => {
  assert.equal(await alMovil({ titulo: 'x' }), undefined); const m = await enciende({ servidor: `${S}/` }); assert.match(m.canal, /^testarudo(-[a-hjkmnp-z2-9]{4}){4}$/); assert.notEqual((apaga(), await enciende({ servidor: S })).canal, m.canal); if (process.platform !== 'win32') assert.equal((await stat(join(D, 'mio', 'movil.json'))).mode & 0o777, 0o600);
  const e = enlaces({ servidor: 'https://ntfy.sh', canal: 'c-1' }); assert.deepEqual(e, { web: 'https://ntfy.sh/c-1', android: 'ntfy://ntfy.sh/c-1?display=Testarudo' }); const t = await telefono();
  await alMovil({ titulo: 'Ya está: Zapatillas', texto: '**49,95 €**', donde: 'https://tienda.example/z' }); const x = await t.llega(/Zapatillas/); assert.deepEqual([x.message, x.click, x.actions[0].label, x.actions[0].action], ['49,95 €', 'https://tienda.example/z', 'Abrir', 'view']); await alMovil({ titulo: 'Otra', texto: 'cosa', donde: 'http://127.0.0.1:1/' }); assert.equal((await t.llega(/Otra/)).actions?.length ?? 0, 0, 'desde el móvil no se llega a la página del ordenador');
  await enciende({ detalle: false }); await alMovil({ titulo: 'Ya está: Cita con el psicólogo', texto: 'Jueves' }); assert.equal((await t.llega(/algo nuevo/)).title, 'Testarudo'); assert.ok(!JSON.stringify(t.l).includes('psicólogo')); assert.equal(await pregunta({ titulo: 'a', texto: 'b', opciones: ['Sí'] }), undefined, 'ni se pregunta lo que no se puede contar'); t.para(); apaga();
});

it('pregunta con botones: vale lo que se pulsa, no lo que mande otro, y si nadie contesta no se queda esperando', async () => {
  const m = await enciende({ servidor: S }), t = await telefono(), q = pregunta({ titulo: 'Encargar pan', texto: 'Cuántas: 3', opciones: ['Sí, hazlo', 'No'] }), x = await t.llega(/Encargar pan/); assert.equal(x.priority, 4); await fetch(`${S}/${m.vuelta}`, { method: 'POST', body: 'aaaaaaaaaaaaaaaaaaaa 0' }); await fetch(`${S}/${m.vuelta}`, { method: 'POST', body: 'hola' }); await t.pulsa(x, 'No'); assert.equal(await q, 1);
  await t.pulsa(x, 'Sí, hazlo'); const q2 = pregunta({ titulo: 'Otra cosa', texto: '', opciones: ['Sí, hazlo', 'No'], tope: 1500 }), y = await t.llega(/Otra cosa/); assert.equal(await q2, undefined, 'el «sí» de la pregunta de antes no vale para esta'); const z = await t.llega(/ha pasado demasiado tiempo/); assert.equal(z.sequence_id, y.id, 'cambia el mismo aviso'); t.para(); apaga();
});

it('si se corta la conexión sigue por donde iba, sin perder ni repetir', { skip: !!process.env.NTFY }, async () => {
  const m = await enciende({ servidor: S }), l = [], para = new AbortController(); escucha(m, 'c', (x) => l.push(x.message), { senal: para.signal }); const deja = (t) => fetch(`${S}/c`, { method: 'POST', body: t }); for (let i = 0; i < 40 && !oyen.size; i++) await pausa(50); await deja('uno'); await pausa(100); for (const o of oyen) o.r.destroy(); await deja('dos'); await deja('tres'); for (let i = 0; i < 80 && l.length < 3; i++) await pausa(50); assert.deepEqual(l, ['uno', 'dos', 'tres']); para.abort();
  corta = true; const antes = Date.now(); await assert.rejects(alMovil({ titulo: 'x', texto: 'y' }, { ...m, pausa: 20 }), /No he podido avisar al móvil/); assert.ok(Date.now() - antes < 5000); corta = false; await enciende({ pide: true }); await fetch(`${S}/${m.canal}`, { method: 'POST', body: 'mira a.com' }); await alMovil({ titulo: 'mío', texto: 'no cuenta' }); assert.deepEqual(await encargosDeAntes(), ['mira a.com']); assert.deepEqual(await encargosDeAntes(), []); apaga();
});

const deGuion = (...guion) => async () => ({ nombre: 'Otra', modelo: 'm', url: 'http://localhost:1/v1', casa: true, memoria: 16000, trae: async () => { const x = guion.shift() ?? 'Fin.', m = typeof x === 'string' ? { content: x } : { content: '', tool_calls: [{ id: 't', function: { name: x[0], arguments: JSON.stringify(x[1]) } }] }; return { estado: 200, texto: JSON.stringify({ choices: [{ finish_reason: 'stop', message: m }] }) }; } }), reloj = { puesto: async () => false, pon: async () => {}, quita: async () => {} };

it('se conecta en la portada, se le piden cosas desde el móvil y se confirma con el botón', async () => {
  const c = await casa({ puerto: 0, suyo: D, reloj, buscaIa: deGuion(['navega', { donde: `${u}/pan` }], 'Es una web para encargar **pan**.'), ias: async () => [] }), nav = await lanza(); let t;
  try {
    const p = await nav.newPage(); await enciende({ servidor: S }); await p.goto(c.url); await p.getByText('Los avisos también pueden llegarte al móvil').waitFor(); await p.locator('#movil').click(); await p.getByRole('img', { name: 'Código para la cámara del móvil' }).waitFor(); assert.equal(await p.locator('.canal').innerText(), elMovil().canal); t = await telefono();
    await p.getByRole('button', { name: 'Mandar una prueba' }).click(); await t.pulsa(await t.llega(/Conectado con tu ordenador/), 'Me ha llegado'); await p.getByText('¡Conectado! Ya me puedes cerrar.').waitFor(); await p.getByLabel('Poder pedirme cosas escribiendo desde el móvil').check(); await p.getByText('me puedes pedir cosas desde allí').waitFor({ state: 'attached' }); await p.locator('#d-movil .no').click();
    await t.escribe(`Entra en ${u}/pan y dime qué es`); assert.equal((await t.llega(/Es una web/)).message, 'Es una web para encargar pan.'); await p.getByRole('heading', { name: `Entra en ${u}/pan y dime qué es` }).waitFor(); // en el ordenador también se ve
    await t.escribe('Encarga 3 de pan'); const x = await t.llega(/Encargar pan/); assert.match(x.message, /Cuántas: 3/); assert.equal(recibe.length, 0); await t.pulsa(x, 'Sí, hazlo'); assert.deepEqual([x.title, (await t.llega(/Hecho/)).title], ['Encargar pan', 'Encargar pan']); assert.deepEqual(recibe.splice(0), ['n=3']);
    await t.escribe('Encarga 5 de pan'); await t.pulsa(await t.llega(/Cuántas: 5/), 'No'); await t.llega(/No lo he hecho|No he hecho nada/); assert.equal(recibe.length, 0);
  } finally { t?.para(); await nav.close(); c.cierra(); apaga(); }
});

it('cuando sale un hueco se coge desde el móvil, y una rutina se confirma allí aunque la página esté cerrada', async () => {
  recibe.length = 0; await enciende({ servidor: S }); let t = await telefono(); const { a } = await pendiente({ guia: join(D, 'guias', 'cita') }); huecos = '<option value="">Elige</option><option>Jueves 7</option>'; let c = await casa({ puerto: 0, suyo: D, reloj, cadaCuanto: 300, avisale: async () => {}, buscaIa: async () => undefined, ias: async () => [] });
  try {
    const f = join(D, 'mio', 'pendientes', a.id, 'aviso.json'); await writeFile(f, JSON.stringify({ ...pendientes()[0], proxima: 0 })); const x = await t.llega(/Ya se puede: Pedir cita/); assert.match(x.message, /Hay: Jueves 7/); assert.equal(recibe.length, 0); await t.pulsa(x, 'Cógelo'); const y = await t.llega(/Día: Jueves 7/); assert.equal(recibe.length, 0, 'antes de confirmar vuelve a preguntar, con los datos'); await t.pulsa(y, 'Sí, hazlo'); await t.llega(/Ya está: Pedir cita/); assert.deepEqual(recibe.splice(0), ['dia=Jueves 7'].map((z) => z.replace(' ', '+')));
  } finally { c.cierra(); c = undefined; await olvidalo(a.id); }
  const { x: r } = await nuevaRutina({ guia: join(D, 'guias', 'pan'), valores: { cuantas: '4' }, hora: '8:00' }), va = tanda({ cual: r.id, ia: async () => undefined, avisale: async () => {} }), y = await t.llega(/Cuántas: 4/); await t.pulsa(y, 'Sí, hazlo'); assert.equal((await va)[0].estado, 'hecho'); assert.deepEqual(recibe.splice(0), ['n=4']); assert.equal(rutinas()[0].ultima.estado, 'hecho'); await quitaRutina(r.id);
  await enciende({ pide: true }); await t.escribe('Encarga 6 de pan'); const va2 = delMovil({ ia: async () => undefined }); await t.pulsa(await t.llega(/Cuántas: 6/), 'Sí, hazlo'); assert.equal(await va2, 1); assert.deepEqual(recibe.splice(0), ['n=6']); assert.equal(await delMovil({ ia: async () => undefined }), 0, 'no lo hace dos veces'); t.para(); t = undefined; apaga();
});

it('si el hueco no se ha podido contar en el móvil no se da por avisado, y se vuelve a intentar', { skip: !!process.env.NTFY }, async () => {
  const m = await enciende({ servidor: S }); await writeFile(join(D, 'mio', 'movil.json'), JSON.stringify({ ...m, pausa: 20 })); const t = await telefono(); huecos = ''; const { a } = await pendiente({ guia: join(D, 'guias', 'cita') }), ve = () => pendientes().find((x) => x.id === a.id), ponlo = (x) => writeFile(join(D, 'mio', 'pendientes', a.id, 'aviso.json'), JSON.stringify({ ...ve(), ...x })); huecos = '<option value="">Elige</option><option>Jueves 7</option>'; corta = true;
  const c = await casa({ puerto: 0, suyo: D, reloj, cadaCuanto: 200, avisale: async ({ sinMovil }) => !!(await sinMovil), buscaIa: async () => undefined, ias: async () => [] });
  try {
    await ponlo({ proxima: 0 }); for (let i = 0; i < 300 && !ve().sinAviso && !ve().avisado; i++) await pausa(100); assert.deepEqual([ve().avisado, ve().activa, ve().sinAviso?.veces], [undefined, true, 1]);
    corta = false; await ponlo({ proxima: 0 }); const x = await t.llega(/Ya se puede: Pedir cita/); for (let i = 0; i < 100 && !ve().avisado; i++) await pausa(50); assert.ok(ve().avisado, 'sin esperar a que conteste'); await t.pulsa(x, 'Ahora no');
  } finally { corta = false; c.cierra(); t.para(); await olvidalo(a.id); huecos = ''; apaga(); }
});

it('si llegan varios juntos se guarda por cuál va, y si se apaga mientras tanto no se vuelve a encender solo', { skip: !!process.env.NTFY }, async () => {
  const juntos = (ids) => createServer((q, r) => { r.writeHead(200); r.write(ids.map((id) => `${JSON.stringify({ id, event: 'message', message: id })}\n`).join('')); }), con = async (ids, alLlegar, mira) => { const s = juntos(ids), para = new AbortController(); await new Promise((ok) => { s.listen(0, '127.0.0.1', ok); }); try { await enciende({ servidor: `http://127.0.0.1:${s.address().port}`, pide: true }); encargos(alLlegar, { senal: para.signal }); await mira(); } finally { para.abort(); s.close(); s.closeAllConnections(); apaga(); } };
  for (let i = 0; i < 12; i++) { const l = []; await con(['a', 'b', 'c'], (x) => l.push(x), async () => { while (l.length < 3) await pausa(5); await pausa(20); assert.deepEqual([l, elMovil().desde], [['a', 'b', 'c'], 'c']); }); }
  const l = []; await con(['a', 'b'], (x) => { l.push(x); apaga(); }, async () => { await pausa(400); assert.deepEqual([l, elMovil()], [['a'], undefined]); });
});
