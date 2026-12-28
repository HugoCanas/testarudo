// node --test remienda.test.mjs
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { mkdir, mkdtemp, readFile, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, beforeEach, it } from 'node:test';

process.env.TESTARUDO_CARPETA = await mkdtemp(join(tmpdir(), 'remienda-'));
const [{ comoAntes, remedio, separecen }, { repite }, { haz }] = await Promise.all([import('./remienda.mjs'), import('./repite.mjs'), import('./haz.mjs')]);

/** El centro de salud de ayer y el de hoy: «Pedir cita» está ahora dentro de un menú y se llama de otra manera, y «Siguiente» es «Continuar». */
const pag = (t, c) => `<!DOCTYPE html><html lang="es"><meta charset="utf-8"><title>${t}</title><style>body{font:18px/1.6 sans-serif;margin:30px}</style><h1>${t}</h1>${c}</html>`, FORM = '<form method="post" action="/hecho"><label>Nombre <input name="n" required></label>';
const AYER = { '/': pag('Centro de salud', '<p>Hola.</p><a id="cita" href="/cita">Pedir cita</a> <a href="/anular">Anular una cita</a>'), '/cita': pag('¿Con quién?', '<label>Con quién <select id="q"><option>Medicina</option><option>Enfermería</option></select></label><button id="sig" onclick="location=\'/datos\'">Siguiente</button>'), '/datos': pag('Tus datos', `${FORM}<button id="ok">Confirmar cita</button></form>`), '/hecho': pag('Cita pedida', '') };
const HOY = { ...AYER, '/': pag('Centro de salud', '<nav><button onclick="m.hidden=!m.hidden">Pacientes</button> <a href="/anular">Anular una cita</a> <a href="/mapa">Cómo llegar</a> <button>Avisos</button><div id="m" hidden><a href="/cita">Quiero que me vea un médico</a></div></nav><p>Hola.</p>'), '/cita': pag('¿Con quién?', '<label>Con quién <select><option>Medicina</option><option>Enfermería</option></select></label><p>Elige bien.</p><div><button onclick="location=\'/datos\'">Continuar</button></div>'), '/mapa': pag('Cómo llegar', '<a href="/">Volver</a>') };
let web = AYER, s, url, enviadas = 0, carpeta;
before(async () => { s = createServer((q, r) => { if (q.method === 'POST') enviadas++; const t = web[new URL(q.url, 'http://x').pathname]; r.writeHead(t ? 200 : 404, { 'content-type': 'text/html; charset=utf-8' }).end(t ?? pag('No está', '')); }); await new Promise((ok) => { s.listen(0, '127.0.0.1', ok); }); url = `http://127.0.0.1:${s.address().port}/`; });
after(() => { s.close(); s.closeAllConnections(); });
const lee = async () => JSON.parse(await readFile(join(carpeta, 'guia.json'), 'utf8')), dichos = (g) => g.escenas.flatMap((e) => e.pasos.map((p) => p.dicho)), paso = (dicho, x, mas) => ({ dicho, paso: x, ...mas });
beforeEach(async () => {
  web = AYER; enviadas = 0; carpeta = join(await mkdtemp(join(tmpdir(), 'guia-')), 'Pedir-cita'); await mkdir(carpeta);
  await writeFile(join(carpeta, 'guia.json'), JSON.stringify({ titulo: 'Pedir cita', donde: url, hecha: '2026-12-01T10:00:00Z', escenas: [
    { url, titulo: 'Centro de salud', pasos: [paso('Pulsa «Pedir cita»', { accion: 'pulsa', en: 'link "Pedir cita"', sel: '#cita' })] },
    { url: `${url}cita`, titulo: '¿Con quién?', pasos: [paso('Elige enfermería, que va más rápido', { accion: 'elige', en: 'combobox "Con quién"', texto: 'Enfermería', sel: '#q' }), paso('Pulsa «Siguiente»', { accion: 'pulsa', en: 'button "Siguiente"', sel: '#sig' })] },
    { url: `${url}datos`, titulo: 'Tus datos', pasos: [paso('En «Nombre» escribe tu nombre', { accion: 'escribe', en: 'textbox "Nombre"', dato: 'nombre', sel: 'input' }), paso('Pulsa «Confirmar cita»', { accion: 'pulsa', en: 'button "Confirmar cita"', sel: '#ok' }, { envia: true, para: true })] },
  ], final: { url: `${url}hecho`, titulo: 'Cita pedida', titulares: ['Cita pedida'], dicho: 'Al acabar pone «Cita pedida».' } }));
});
/** Una IA de mentira: contesta lo que diga `f` de la lista que se le da. */
const falsa = (f) => { const oye = []; return { oye, ia: { url: 'http://127.0.0.1:9/v1', nombre: 'De mentira', modelo: 'x', casa: true, trae: async (_, { messages }) => { const t = messages.at(-1).content, n = (nombre) => Number(new RegExp(`^(\\d+)\\. \\w+ "${nombre}"( \\(.*\\))?$`, 'm').exec(t)?.[1] ?? 0); oye.push(t); return { estado: 200, texto: JSON.stringify({ choices: [{ message: { content: JSON.stringify(f(n, t, oye.length)) }, finish_reason: 'stop' }] }) }; } } }; };

it('sabe qué palabras hacen lo mismo en una web, y no da por bueno lo que borra o compra', async () => {
  for (const [a, b, n] of [['Pedir cita', 'Solicita tu cita', 1], ['Siguiente', 'Continuar', 1], ['Añadir a la cesta', 'Agregar al carrito', 1], ['Pedir cita', 'Cancelar cita', 0.5], ['Reservar pista', 'Contacto', 0]]) assert.equal(separecen(a, b), n, `${a} / ${b}`);
  const hay = (...l) => l.map((en) => ({ en, rol: en.split(' ')[0], nombre: en.split('"')[1] })), pasos = [{ dicho: 'Pulsa «Pedir cita»', paso: { accion: 'pulsa', en: 'button "Pedir cita"' } }], r = (h, mas) => remedio({ titulo: 'Pedir cita', pasos, i: 0, hay: h, ...mas });
  assert.deepEqual(await r(hay('link "Solicitar cita"', 'button "Cancelar cita"')), { cambia: 'link "Solicitar cita"', de: 'nombre' }); assert.equal(await r(hay('button "Cancelar cita"', 'textbox "Pedir cita"')), undefined); assert.equal(await r(hay('button "Pedir cita"', 'button "Solicitar cita"')), undefined, 'si sigue ahí, lo que falla es otra cosa');
  // Aunque lo diga la IA, un paso que no borraba ni compraba no se cambia por uno que sí
  const lista = hay('button "Borrar todo"', 'button "Comprar ahora"', 'button "Citas"'); for (const n of ['Borrar todo', 'Comprar ahora']) assert.equal(await r(lista, { ia: falsa((k) => ({ numero: k(n), primero: 0 })).ia }), undefined); assert.deepEqual(await r(lista, { ia: falsa((k) => ({ numero: k('Citas'), primero: 0 })).ia }), { cambia: 'button "Citas"', de: 'ia' });
  assert.equal(await r(lista, { ia: { ...falsa(() => 0).ia, trae: async () => ({ estado: 500, texto: 'roto' }) } }), undefined, 'si la IA falla, se queda como estaba');
});

it('si la web cambia, busca qué hace ahora lo mismo, lo comprueba llegando hasta el final y pone la guía al día', async () => {
  // La primera vez se equivoca con uno que no hace nada, y la segunda con uno que lleva a otro sitio
  web = HOY; const { ia, oye } = falsa((n, t, vez) => ({ numero: n(['Avisos', 'Cómo llegar'][vez - 1] ?? 'Quiero que me vea un médico'), primero: 0 }));
  const r = await repite(carpeta, { cura: true, toca: true, ia, tope: 900 }); assert.equal(r.bien, true, r.dice); assert.match(r.dice, /La web ha cambiado y he arreglado la guía/); assert.equal(enviadas, 0); assert.match(oye[0], /link "Quiero que me vea un médico" \(dentro de un menú\)/); assert.deepEqual(oye.map((t) => [/button "Avisos"/.test(t), /link "Cómo llegar"/.test(t)]), [[true, true], [false, true], [false, false], [false, false]], 'lo que no era no se vuelve a proponer');
  assert.deepEqual(r.curados.map((x) => [x.paso, x.de, x.ahora]), [[1, 'ia', 'Pulsa «Pacientes», y luego Pulsa «Quiero que me vea un médico»'], [3, 'nombre', 'Pulsa «Continuar»']]);
  const g = await lee(); assert.deepEqual(dichos(g), ['Pulsa «Pacientes»', 'Pulsa «Quiero que me vea un médico»', 'Elige enfermería, que va más rápido', 'Pulsa «Continuar»', 'En «Nombre» escribe tu nombre', 'Pulsa «Confirmar cita»']); assert.ok(g.escenas.every((e) => e.foto && existsSync(join(carpeta, e.foto))), 'con las fotos de ahora'); assert.equal(g.escenas.at(-1).pasos.at(-1).para, true);
  // Desde entonces va sola, sin IA. Y se puede volver atrás
  const otra = await repite(carpeta, { cura: true, toca: true, ia: async () => assert.fail('no hace falta'), tope: 900 }); assert.deepEqual([otra.bien, otra.curados], [true, []], otra.dice);
  assert.equal(await comoAntes(carpeta), true); assert.deepEqual(dichos(await lee())[0], 'Pulsa «Pedir cita»'); assert.equal(await comoAntes(carpeta), false);
});

it('si no hay nada que haga lo mismo no toca la guía, y dice en qué paso se queda y qué ha probado', async () => {
  web = { ...HOY, '/': pag('Centro de salud', '<a href="/mapa">Cómo llegar</a>') }; const antes = await readFile(join(carpeta, 'guia.json'), 'utf8'), { ia } = falsa((n) => ({ numero: n('Cómo llegar'), primero: 0 }));
  const r = await repite(carpeta, { cura: true, toca: true, ia, tope: 700 }); assert.equal(r.bien, false); assert.match(r.dice, /^Se queda en el paso 1, «Pulsa «Pedir cita»»: .*\. He probado con «Cómo llegar», y no es lo mismo$/); assert.equal(await readFile(join(carpeta, 'guia.json'), 'utf8'), antes); assert.ok(r.foto.length > 3000);
  web = HOY; const sin = await repite(carpeta, { cura: true, toca: true, ia: async () => undefined, tope: 700 }); assert.equal(sin.bien, false, 'sin IA no adivina'); assert.equal(await readFile(join(carpeta, 'guia.json'), 'utf8'), antes);
});

it('al hacerla también sigue con lo que hay ahora, lo cuenta antes de enviar y la deja arreglada solo si ha salido bien', async () => {
  web = HOY; const { ia } = falsa((n) => ({ numero: n('Quiero que me vea un médico'), primero: 0 })), mas = { sinVentana: true, tope: 900, ia: async () => ia, datos: { TESTARUDO_NOMBRE: 'Ana' } };
  let r = await haz(carpeta, {}, mas); assert.deepEqual([r.estado, r.dice], ['pregunta', 'Me he parado antes de pulsar «Confirmar cita»']); assert.deepEqual(r.avisos, ['La web ha cambiado: para llegar a «Pedir cita» he pulsado antes «Pacientes».', 'La web ha cambiado: en vez de «Pedir cita» he usado «Quiero que me vea un médico».', 'La web ha cambiado: en vez de «Siguiente» he usado «Continuar».']); assert.equal(enviadas, 0); assert.equal(dichos(await lee())[0], 'Pulsa «Pedir cita»');
  r = await r.sigue(); assert.deepEqual([r.estado, enviadas], ['hecho', 1], r.dice); assert.deepEqual(dichos(await lee()).slice(0, 2), ['Pulsa «Pacientes»', 'Pulsa «Quiero que me vea un médico»']);
});

it('si la IA solo sabe en qué menú estará, lo abre y vuelve a buscar', async () => {
  web = { ...HOY, '/': pag('Centro de salud', '<nav><button onclick="setTimeout(() => { m.innerHTML = \'<a href=/cita>Solicitar cita</a>\' }, 100)">Pacientes</button> <a href="/mapa">Cómo llegar</a><div id="m"></div></nav>') }; const { ia, oye } = falsa((n) => ({ numero: 0, primero: n('Pacientes') }));
  const r = await repite(carpeta, { cura: true, toca: false, ia, tope: 900 }); assert.deepEqual([r.bien, r.dice, oye.length], [true, 'La web ha cambiado: he llegado hasta el final, pero no con los mismos botones', 1]); assert.deepEqual(r.curados.map((x) => x.ahora), ['Pulsa «Pacientes», y luego Pulsa «Pedir cita»', 'Pulsa «Solicitar cita»', 'Pulsa «Continuar»']); assert.equal(dichos(await lee())[0], 'Pulsa «Pedir cita»', 'sin permiso para tocarla, solo lo dice');
});
