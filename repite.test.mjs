// node --test repite.test.mjs
import assert from 'node:assert/strict';
import { mkdir, mkdtemp, readFile, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, beforeEach, it } from 'node:test';

process.env.TESTARUDO_CARPETA = await mkdtemp(join(tmpdir(), 'repite-suyo-'));
const [{ enGitHub, repite }, { haz }, { pasosDe }, { porQueNoAbre }] = await Promise.all([import('./repite.mjs'), import('./haz.mjs'), import('./paradas.mjs'), import('./direcciones.mjs')]);

const pag = (t, c) => `<!DOCTYPE html><html lang="es"><meta charset="utf-8"><title>${t}</title><style>body{font:18px/1.6 sans-serif;margin:30px}</style><h1>${t}</h1>${c}</html>`;
let boton, s, url, enviadas, llegan;
before(async () => {
  s = createServer((q, r) => { if (q.method === 'POST') enviadas++; const { pathname } = new URL(q.url, 'http://x'); llegan.push(pathname); r.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }).end(pathname === '/fin' ? pag('Recibido', '') : pag('Contacto', `<form method="post" action="/fin"><label>Mensaje <input id="m" name="m"></label><label>Archivo <input id="a" type="file" name="a"></label><button id="g" type="button" onclick="fetch('/borrador')">${boton}</button><button id="b">Listo</button></form>`)); });
  await new Promise((ok) => { s.listen(0, '127.0.0.1', ok); }); url = `http://127.0.0.1:${s.address().port}/`;
});
after(() => { s.close(); s.closeAllConnections(); });
beforeEach(() => { boton = 'Guardar borrador'; enviadas = 0; llegan = []; });

const paso = (dicho, x, mas) => ({ dicho, paso: x, ...mas }), escribe = (mas, deMas) => paso(`En «Mensaje» escribe «hola»${mas?.intro ? ' y pulsa Intro' : ''}`, { accion: 'escribe', en: 'textbox "Mensaje"', texto: 'hola', sel: '#m', ...mas }, deMas), listo = paso('Pulsa «Listo»', { accion: 'pulsa', en: 'button "Listo"', sel: '#b' }, { envia: true });
const guia = async (...pasos) => { const d = join(await mkdtemp(join(tmpdir(), 'repite-')), 'Escribirles'); await mkdir(d); await writeFile(join(d, 'guia.json'), JSON.stringify({ titulo: 'Escribirles', donde: url, hecha: '2026-12-01T10:00:00Z', escenas: [{ url, titulo: 'Contacto', pasos }], final: { url: `${url}fin`, titulo: 'Recibido', titulares: ['Recibido'], dicho: 'Al acabar pone «Recibido».' } })); return d; };
const lee = async (d) => JSON.parse(await readFile(join(d, 'guia.json'), 'utf8')).escenas.flatMap((e) => e.pasos);

/** Cada manera de enviar algo sin que el botón suene a enviar, y antes de qué paso hay que pararse. */
const FORMAS = {
  'con Intro al escribir': [[escribe({ intro: true }, { envia: true })], 1], 'con un botón «Listo»': [[escribe(), listo], 2], 'con la tecla Intro aparte': [[escribe(), paso('Pulsa la tecla Intro', { accion: 'tecla', en: '', texto: 'Enter' }, { envia: true })], 2],
  'subiendo un archivo': [[paso('Sube un archivo', { accion: 'sube', en: 'button "Archivo"', archivo: 'yo.png', sel: '#a' }), listo], 1],
};
for (const [como, [pasos, donde]] of Object.entries(FORMAS)) it(`${como}: no lo envía al repetirla, ni después de hacer las fotos otra vez`, async () => {
  const d = await guia(...pasos), v = await haz(d, pasos[0].paso.accion === 'sube' ? { archivo: join(d, 'guia.json') } : {}, { sinVentana: true, tope: 1500 }); assert.equal(v.estado, 'pregunta', v.dice); await v.deja();
  const r = await repite(d, { tope: 1500 }); assert.deepEqual([r.bien, r.hasta, enviadas], [true, donde, 0], r.dice); assert.ok(r.dice.includes(`Me he parado antes de «${pasos[donde - 1].dicho}»`), r.dice);
  const antes = await lee(d), f = await repite(d, { tope: 1500, alDia: true }); assert.deepEqual([f.bien, enviadas], [true, 0], f.dice); const ahora = await lee(d);
  assert.deepEqual(ahora.map((x) => [x.dicho, x.paso.accion, x.paso.texto, x.paso.intro, x.envia]), antes.map((x) => [x.dicho, x.paso.accion, x.paso.texto, x.paso.intro, x.envia]), 'la guía dice lo mismo');
  assert.deepEqual([(await repite(d, { tope: 1500 })).hasta, enviadas], [donde, 0]);
});

it('si cambia un botón por otro que suena a enviar, se para ahí, y otro día también', async () => {
  const d = await guia(paso('Pulsa «Guardar borrador»', { accion: 'pulsa', en: 'button "Guardar borrador"', sel: '#no' }), escribe(), listo); boton = 'Save el borrador';
  const r = await repite(d, { cura: true, toca: true, ia: async () => undefined, tope: 900 }); assert.deepEqual([r.bien, r.hasta, r.curados.length], [true, 1, 1], r.dice); assert.ok(!llegan.includes('/borrador'));
  assert.equal((await lee(d))[0].dicho, 'Pulsa «Save el borrador»'); const otra = await repite(d, { tope: 900 }); assert.equal(otra.hasta, 1, otra.dice); assert.ok(!llegan.includes('/borrador')); assert.equal(enviadas, 0);
});

it('si lo cura al hacerla y la persona dice que sí, otro día vuelve a preguntar, y el vigilante tampoco lo hace', async () => {
  const d = await guia(paso('Pulsa «Guardar borrador»', { accion: 'pulsa', en: 'button "Guardar borrador"', sel: '#no' }), paso('Pulsa «Listo»', { accion: 'pulsa', en: 'button "Listo"', sel: '#b' })), mas = { sinVentana: true, tope: 900, ia: async () => undefined }; boton = 'Save el borrador';
  let r = await haz(d, {}, mas); assert.deepEqual([r.estado, r.dice], ['pregunta', 'Me he parado antes de pulsar «Save el borrador»']); while (r.estado === 'pregunta') r = await r.sigue(); assert.equal(r.estado, 'hecho', r.dice); assert.ok(llegan.includes('/borrador')); assert.equal((await lee(d))[0].dicho, 'Pulsa «Save el borrador»');
  llegan = []; enviadas = 0; r = await haz(d, {}, mas); assert.deepEqual([r.estado, r.dice], ['pregunta', 'Me he parado antes de pulsar «Save el borrador»']); await r.deja();
  const v = await repite(d, { tope: 900 }); assert.deepEqual([v.hasta, llegan.includes('/borrador'), enviadas], [1, false, 0], v.dice);
});

it('buscar y entrar con la cuenta sí se repiten', () => {
  const { paran } = pasosDe({ escenas: [{ url, pasos: [paso('', { accion: 'escribe', en: 'searchbox "Buscar"', texto: 'pan', intro: true }, { envia: true }), paso('', { accion: 'escribe', en: 'textbox "Clave"', dato: 'clave', intro: true }, { envia: true })] }] }); assert.deepEqual([...paran], []);
});

it('lo que deja en GitHub solo puede leer, y no guarda la llave', async () => {
  const repo = await mkdtemp(join(tmpdir(), 'repo-')); await writeFile(join(repo, '.git'), ''); const [flujo] = await enGitHub(await guia(escribe()), repo), t = await readFile(flujo, 'utf8');
  assert.match(t, /^permissions:\n {2}contents: read\njobs:/m); assert.match(t, /uses: actions\/checkout@v5\n {8}with:\n {10}persist-credentials: false\n/);
});

it('si la web no se abre lo dice con palabras corrientes, y el código solo si no lo conoce', async () => {
  for (const [e, dice] of [['ERR_NAME_NOT_RESOLVED', /no existe ninguna web con esa dirección/], ['ERR_INTERNET_DISCONNECTED', /no hay Internet/], ['ERR_CONNECTION_REFUSED', /no contesta/], ['ERR_CONNECTION_TIMED_OUT', /tarda demasiado/], ['ERR_CERT_DATE_INVALID', /certificado/], ['ERR_SSL_PROTOCOL_ERROR', /certificado/]]) { const t = porQueNoAbre(new Error(`page.goto: net::${e} at https://x.example/\nCall log:`)); assert.match(t, dice); assert.doesNotMatch(t, /ERR_/); }
  assert.match(porQueNoAbre(new Error('page.goto: Timeout 30000ms exceeded.\nCall log:')), /tarda demasiado/); assert.equal(porQueNoAbre(new Error('page.goto: net::ERR_UNSAFE_PORT at http://x/')), 'ERR_UNSAFE_PORT'); assert.equal(porQueNoAbre(new Error('otra cosa\nmás')), 'otra cosa');
  const libre = createServer(); await new Promise((ok) => { libre.listen(0, '127.0.0.1', ok); }); const donde = `http://127.0.0.1:${libre.address().port}/`; await new Promise((ok) => { libre.close(ok); });
  const r = await repite(await guia(escribe()), { donde, tope: 500 }); assert.equal(r.bien, false); assert.match(r.dice, /^No se puede abrir http.*: no contesta/); assert.doesNotMatch(r.dice, /ERR_/);
});
