// node --test casa.test.mjs
import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdir, mkdtemp, readdir, readFile, rename, rm, stat, writeFile } from 'node:fs/promises';
import { createServer, get } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { it } from 'node:test';

process.env.TESTARUDO_CARPETA ??= await mkdtemp(join(tmpdir(), 'casa-suyo-')); // los datos guardados de prueba, aparte de los de verdad
const [{ lanza, MIO, pide }, { casa, hechos, TRABAJOS }, { guiasApuntadas, misDatos, olvida, sesionDe }, { haz }, { fotosFuera }] = await Promise.all([import('./ajustes.mjs'), import('./casa.mjs'), import('./cuentas.mjs'), import('./haz.mjs'), import('./ia.mjs')]);

const AQUI = fileURLToPath(new URL('.', import.meta.url)), orden = (...a) => spawnSync(process.execPath, [join(AQUI, 'entra.mjs'), ...a], { encoding: 'utf8' });

it('se escribe una web, se elige qué hacer y sale el resultado, sin que otra web pueda mandar nada', async () => {
  const suyo = await mkdtemp(join(tmpdir(), 'casa-')), falso = join(suyo, 'falso.mjs');
  await mkdir(join(suyo, 'guias', 'pan-1', 'fotos'), { recursive: true }); await writeFile(join(suyo, 'guias', 'pan-1', 'guia.json'), JSON.stringify({ titulo: 'Encargar pan', hecha: '2026-12-01T10:00:00Z', escenas: [2, 1].map((n) => ({ pasos: Array.from({ length: n }, () => ({ dicho: 'Pulsa «Pan»', paso: { accion: 'pulsa', en: 'button "Pan"' } })) })) })); await writeFile(join(suyo, 'guias', 'pan-1', 'index.html'), '<h1>La guía del pan</h1><iframe src="/mios" hidden></iframe><script>onload = () => { let lee = "no lo lee"; try { if (document.querySelector("iframe").contentDocument.body) lee = "lo lee"; } catch {} fetch("/para",{method:"POST"}).then(() => document.title = "ha podido", () => document.title = "no ha podido, " + lee); };</script>');
  await writeFile(falso, `import { mkdirSync, writeFileSync } from 'node:fs'; const [, , donde] = process.argv; console.log('Abriendo ' + donde); await new Promise((ok) => setTimeout(ok, 600)); if (/rota/.test(donde)) { console.log('No se puede abrir'); process.exit(1); } const d = ${JSON.stringify(suyo)} + '/vistazos/mia-2'; mkdirSync(d, { recursive: true }); writeFileSync(d + '/index.html', '<h1>Informe</h1>'); writeFileSync(d + '/vistazo.json', JSON.stringify({ nombre: 'mi-web.com', titulo: 'Hay 2 cosas rotas', rotas: 2, donde, acaba: new Date().toISOString() }));`);
  const c = await casa({ puerto: 0, suyo, trabajos: { mira: ({ donde }) => [falso, donde], ensena: ({ donde }) => [falso, donde] } }), n = await lanza();
  try {
    const p = await n.newPage(); await p.goto(c.url); await p.getByRole('link', { name: 'Encargar pan' }).waitFor(); assert.match(await p.locator('#hechos').innerText(), /Guía de 3 pasos/); await p.getByRole('button', { name: /¿Me fío de este mensaje\?/ }).waitFor();
    // Lo que no es una web lo dice, y no hace nada
    await p.getByLabel('Lo que necesitas').fill('mi web'); await p.getByRole('button', { name: 'Buscar lo que está roto' }).click(); assert.match(await p.getByRole('alert').innerText(), /No encuentro «mi web»/); assert.equal(c.cola.length, 0);
    await p.getByLabel('Lo que necesitas').fill('mira mi-web.com, por favor'); await p.getByRole('button', { name: 'Buscar lo que está roto' }).click(); // la web se saca de la frase
    await p.getByText('Buscando lo que está roto en mi-web.com').waitFor(); await p.getByText('Hay 2 cosas rotas').first().waitFor({ timeout: 8000 }); assert.equal(await p.locator('#hechos li').count(), 2);
    const [informe] = await Promise.all([p.waitForEvent('popup'), p.getByRole('button', { name: 'Ver el resultado' }).click()]); assert.equal(await informe.locator('h1').innerText(), 'Informe');
    // Una guía o un informe enseñan cosas de otras webs: desde ellos no se manda nada
    await informe.goto(`${c.url}ver/guias/pan-1/index.html`); await informe.waitForFunction(() => document.title); assert.equal(await informe.title(), 'no ha podido, no lo lee');
    await p.getByLabel('Lo que necesitas').fill('rota.com'); await p.getByRole('button', { name: 'Buscar lo que está roto' }).click(); await p.getByText('No ha salido bien').waitFor({ timeout: 8000 }); assert.match(await p.locator('.marcha pre').first().innerText(), /No se puede abrir/);
    await p.locator('#hechos li', { hasText: 'Encargar pan' }).locator('summary').click(); await p.getByRole('button', { name: 'Quitar de la lista' }).click(); await p.waitForFunction(() => document.querySelectorAll('#hechos li').length === 1); assert.ok(existsSync(join(suyo, 'papelera', 'guias-pan-1', 'guia.json')), 'no se borra: se aparta');
    const pide = (ruta, mas) => fetch(c.url + ruta, mas).then((r) => r.status);
    assert.equal(await pide('haz', { method: 'POST', headers: { origin: 'https://mala.example', 'content-type': 'application/json' }, body: '{"que":"mira","donde":"x.com"}' }), 403); assert.equal(await pide('haz', { method: 'POST', body: '{"que":"mira"}' }), 405); assert.equal(await pide('ver/guias/..%2f..%2fpackage.json'), 404);
  } finally { await n.close(); c.cierra(); }
});

it('pone el botón «Algo no va» en una web y repite el aviso que llega', async () => {
  const suyo = await mkdtemp(join(tmpdir(), 'casa-')), falso = join(suyo, 'falso.mjs'), web = join(suyo, 'mi web'); await mkdir(web); await writeFile(join(web, 'index.html'), '<body>Hola</body>');
  const aviso = JSON.stringify({ testarudo: 1, dice: 'No me deja pagar', empieza: 'https://mi-web.com/', pasos: [{ accion: 'pulsa', en: 'button "Pagar"' }] });
  await writeFile(falso, `import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'; const [, , que, donde = ''] = process.argv, d = ${JSON.stringify(join(suyo, 'fallos', 'no-1'))}, otra = que === d; mkdirSync(d, { recursive: true }); writeFileSync(d + '/index.html', '<h1>Informe</h1>'); writeFileSync(d + '/fallo.json', JSON.stringify({ fallo: otra ? JSON.parse(readFileSync(d + '/fallo.json')).fallo : JSON.parse(readFileSync(que, 'utf8')), donde, estado: otra ? 'arreglado' : 'pasa', titulo: otra ? 'Arreglado: ya no pasa' : 'Es verdad', cuando: new Date().toISOString() })); if (!otra) process.exit(1);`);
  const c = await casa({ puerto: 0, suyo, trabajos: { ...TRABAJOS, fallo: (x) => [falso, ...TRABAJOS.fallo(x).slice(1)], refallo: (x) => [falso, ...TRABAJOS.refallo(x).slice(1)] } }), n = await lanza();
  try {
    const p = await n.newPage(), d = p.getByRole('dialog'); await p.goto(c.url);
    await p.getByRole('button', { name: 'Poner el botón «Algo no va»' }).click(); await d.getByLabel('La carpeta de tu web').fill('mi-web.com'); await d.getByRole('button', { name: 'Ponerlo' }).click(); await d.getByText('hace falta la carpeta de tu web').waitFor();
    await d.getByLabel('La carpeta de tu web').fill(web); await d.getByLabel('A qué correo').fill('hola@mi-web.com'); await d.getByRole('button', { name: 'Ponerlo' }).click(); await p.locator('.marcha .bien').waitFor({ timeout: 8000 });
    assert.match(await readFile(join(web, 'index.html'), 'utf8'), /Hola<script src="algo-no-va\.js" data-correo="hola@mi-web\.com" defer><\/script>\n<\/body>/); assert.ok(existsSync(join(web, 'algo-no-va.js')));
    // Llega un aviso: se elige el archivo, sale el resultado y luego se comprueba que ya está arreglado
    await p.getByRole('button', { name: 'Repetir lo que le pasó' }).click(); await d.getByLabel('Pega el correo').fill('hola'); await d.getByRole('button', { name: 'Repetirlo' }).click(); await d.getByText('no hay ningún aviso').waitFor();
    await d.getByLabel('O elige el archivo').setInputFiles({ name: 'algo.json', mimeType: 'application/json', buffer: Buffer.from(aviso) }); await d.getByLabel('Dónde tienes esa web').fill('localhost:5173'); await d.getByRole('button', { name: 'Repetirlo' }).click();
    const suyos = p.locator('#hechos li', { hasText: 'No me deja pagar' }); await suyos.getByText('Es verdad').waitFor({ timeout: 8000 }); assert.equal(JSON.parse(await readFile(join(suyo, 'fallos', 'no-1', 'fallo.json'), 'utf8')).donde, '--donde=http://localhost:5173/');
    await suyos.getByRole('button', { name: '¿Está ya arreglado?' }).click(); await suyos.getByText('Arreglado: ya no pasa').waitFor({ timeout: 8000 }); assert.equal(await p.locator('#hechos li').count(), 1);
  } finally { await n.close(); c.cierra(); }
});

it('una IA de este ordenador usa la web, y si no hay ninguna explica cómo tenerla', async () => {
  const suyo = await mkdtemp(join(tmpdir(), 'casa-')), falso = join(suyo, 'falso.mjs'); let hay = [];
  await writeFile(falso, `import { mkdirSync, writeFileSync } from 'node:fs'; const [, , donde, vueltas, modelo = ''] = process.argv, d = ${JSON.stringify(join(suyo, 'sesiones', 'mi-web.com-1'))}; mkdirSync(d + '/copia', { recursive: true }); writeFileSync(d + '/index.html', '<h1>Sesión</h1>'); writeFileSync(d + '/sesion.json', JSON.stringify({ nombre: 'mi-web.com', carpeta: donde, acaba: new Date().toISOString(), pide: [vueltas, modelo], fallos: [{ titulo: 'Suma mal' }, { titulo: 'Era un gusto', descartado: true }] }));`);
  const c = await casa({ puerto: 0, suyo, ias: async () => hay, trabajos: { ...TRABAJOS, prueba: (x) => [falso, ...TRABAJOS.prueba(x).slice(1)] } }), n = await lanza();
  try {
    const p = await n.newPage(), d = p.getByRole('dialog'); await p.goto(c.url); await p.getByLabel('Lo que necesitas').fill('mi-web.com'); await p.getByRole('button', { name: 'Que la use una IA' }).click();
    await d.getByText('ollama pull qwen3.5:4b').waitFor(); assert.equal(await d.getByRole('button', { name: 'Empezar' }).isVisible(), false);
    hay = [{ nombre: 'Ollama', modelos: [{ id: 'nomic-embed', manos: false }, { id: 'pequeña:4b', manos: true, pesa: 3 }, { id: 'buena:9b', manos: true, pesa: 6 }] }]; await d.getByRole('button', { name: 'Ya la tengo' }).click(); await d.getByLabel('Con qué IA').locator('option').first().waitFor({ state: 'attached' });
    assert.deepEqual(await d.getByLabel('Con qué IA').locator('option').allInnerTexts(), ['pequeña:4b (Ollama)', 'buena:9b (Ollama)']); assert.equal(await d.getByLabel('Con qué IA').inputValue(), 'buena:9b'); assert.equal(await d.getByLabel('Qué web').inputValue(), 'mi-web.com');
    await d.getByLabel('Cuánto rato').selectOption('1'); await d.getByRole('button', { name: 'Empezar' }).click(); await p.locator('#hechos li').getByText('1 fallo demostrado').waitFor({ timeout: 8000 });
    assert.deepEqual(JSON.parse(await readFile(join(suyo, 'sesiones', 'mi-web.com-1', 'sesion.json'), 'utf8')).pide, ['1', '--modelo=buena:9b']); assert.equal(await p.getByRole('button', { name: '¿Están ya arreglados?' }).count(), 1);
  } finally { await n.close(); c.cierra(); }
});

it('una guía se hace desde aquí con otros datos: pregunta antes de enviar, con la foto, y si algo ya no está deja elegir otra cosa', async () => {
  const suyo = await mkdtemp(join(tmpdir(), 'casa-')), web = join(suyo, 'panes'), guia = join(suyo, 'guias', 'encargar-pan-2026-01-01-10-00'), paso = (accion, en, mas, dicho) => ({ dicho, paso: { accion, en, sel: '', ...mas }, caja: null }); await mkdir(web); await mkdir(guia, { recursive: true });
  await writeFile(join(web, 'index.html'), `<!DOCTYPE html><html lang="es"><meta charset="utf-8"><title>Panes</title><h1>Encarga tu pan</h1><form onsubmit="event.preventDefault();document.body.innerHTML='<h1>Encargo hecho</h1><p>'+q.value+' para '+m.value+'</p>'"><label>Qué pan <select id="q"><option>Hogaza</option><option>Barra</option></select></label><label>Correo <input id="m" type="email"></label><button>Encargar</button></form>`);
  await writeFile(join(guia, 'guia.json'), JSON.stringify({ titulo: 'Encargar pan', hecha: '2026-01-01T10:00:00Z', carpeta: web, escenas: [{ url: 'http://127.0.0.1/', pasos: [paso('elige', 'combobox "Qué pan"', { texto: 'Hogaza', entre: { es: 'Hogaza', nombres: ['Hogaza', 'Barra'] } }, 'En «Qué pan» elige «Hogaza»'), paso('escribe', 'textbox "Correo"', { dato: 'correo' }, 'En «Correo» escribe tu correo'), { ...paso('pulsa', 'button "Encargar"', {}, 'Pulsa «Encargar»'), envia: true, para: true }] }], final: { titulares: ['Encargo hecho'] } }));
  const c = await casa({ puerto: 0, suyo, buscaIa: async () => undefined, encarga: (d, v, mas) => haz(d, v, { ...mas, tope: 1500 }) }), n = await lanza();
  try {
    const p = await n.newPage(), d = p.getByRole('dialog'), suya = p.locator('#hechos li', { hasText: 'Guía de 3 pasos' }); await p.goto(c.url); await suya.getByRole('button', { name: 'Hacerlo' }).click();
    await d.getByText('Antes de pulsar «Encargar» me paro').waitFor(); assert.equal(await d.getByLabel('Qué pan').inputValue(), 'Hogaza'); await d.getByLabel('Qué pan').fill('bollo'); await d.getByRole('button', { name: 'Empezar' }).click(); assert.equal(await d.getByLabel('Correo').evaluate((e) => e.validity.valueMissing), true, 'el correo hay que ponerlo');
    // Pegando un correo se rellenan solas, y lo que no pone tal cual queda marcado
    await d.getByText('Rellenarlo con un correo').click(); await d.getByLabel('Pega aquí el texto').fill('Hola, soy Ana. Quería dos barras, y mi correo es ana@correo.example'); await d.getByRole('button', { name: 'Rellenar' }).click(); await d.getByText('He puesto 2 datos').waitFor(); assert.deepEqual([await d.getByLabel('Qué pan').inputValue(), await d.getByLabel('Correo').inputValue()], ['Barra', 'ana@correo.example']); assert.equal(await d.locator('label[data-mira]').count(), 1);
    await d.getByLabel('Qué pan').fill('bollo'); await d.getByLabel('Guardar mis datos').check(); await d.getByRole('button', { name: 'Empezar' }).click();
    // Pide un pan que ya no hay: se elige otro, enseña lo que va a mandar y no lo manda hasta que se le dice que sí
    await p.getByText('No está «bollo»').waitFor({ timeout: 15000 }); await p.getByLabel('¿Cuál quieres?').selectOption('Barra'); await p.getByRole('button', { name: 'Seguir con este' }).click(); await p.getByRole('button', { name: 'Sí, hazlo' }).waitFor({ timeout: 8000 });
    assert.match(await p.locator('.parado').innerText(), /Me he parado antes de pulsar «Encargar»[^]*Qué pan\s+Barra\s+Correo\s+ana@correo\.example/); assert.ok(await p.locator('.parado img').evaluate((e) => e.decode().then(() => e.naturalWidth > 600)));
    await p.getByRole('button', { name: 'Sí, hazlo' }).click(); const hecho = p.locator('#hechos li', { hasText: 'Al final pone «Encargo hecho»' }); await hecho.waitFor({ timeout: 8000 });
    // La segunda vez el correo ya no se pide, y si se dice que no, no se hace ni queda nada
    await hecho.getByRole('button', { name: 'Hacerlo otra vez' }).click(); assert.equal(await d.getByLabel('Correo').getAttribute('placeholder'), 'El que tienes guardado'); await d.getByRole('button', { name: 'Empezar' }).click(); await p.getByRole('button', { name: 'No lo hagas' }).click({ timeout: 8000 }); await p.getByText('No lo he hecho').waitFor(); assert.equal(await p.locator('#hechos li').count(), 2);
    await p.getByRole('button', { name: 'Tus datos guardados' }).click(); assert.equal(await d.getByLabel('Correo').inputValue(), 'ana@correo.example'); await d.getByLabel('Correo').fill(''); await d.getByRole('button', { name: 'Guardar' }).click(); await d.waitFor({ state: 'hidden' }); assert.equal(misDatos().correo, undefined);
  } finally { await n.close(); c.cierra(); }
});

it('una sola orden para todo, y cuando no la entiende explica las que hay', async () => {
  const [ayuda, mal, version, falta] = [orden('ayuda'), orden('patata'), orden('--version'), orden('mira')];
  assert.match(ayuda.stdout, /testarudo enseña/); assert.equal(ayuda.status, 0); assert.match(mal.stdout, /No sé qué es «patata»[^]*testarudo mira/); assert.equal(mal.status, 1); assert.match(version.stdout, /^\d+\.\d+\.\d+\n$/); assert.match(falta.stdout, /Escribe detrás la dirección/); assert.equal(falta.status, 1, 'el resultado de la herramienta llega entero');
  assert.match(orden('vigila', 'no-existe').stdout, /qué guía quieres repetir/);
});

/** Una casa con sus guías ya hechas, y un trabajo que escribe una línea cada poco. */
const conGuias = async (nombres, mas = {}) => {
  const suyo = await mkdtemp(join(tmpdir(), 'casa-')), falso = join(suyo, 'falso.mjs'), paso = (accion, en, x) => ({ dicho: en, paso: { accion, en, sel: '', ...x }, caja: null });
  for (const [i, titulo] of nombres.entries()) { const d = join(suyo, 'guias', `g-${i}`); await mkdir(d, { recursive: true }); await writeFile(join(d, 'guia.json'), JSON.stringify({ titulo, hecha: new Date(Date.UTC(2026, 0, 28 - i)).toISOString(), donde: 'http://127.0.0.1:9/', escenas: [{ url: 'http://127.0.0.1:9/', pasos: [paso('escribe', 'textbox "Qué pan"', { texto: 'Hogaza' }), paso('pulsa', 'button "Mirar"')] }], final: {} })); }
  await writeFile(falso, `for (let i = 0; i < 60; i++) { console.log('Mirando la página ' + i); await new Promise((ok) => setTimeout(ok, 500)); }`);
  return { suyo, c: await casa({ puerto: 0, suyo, ias: async () => [], buscaIa: async () => undefined, quiereSaber: () => undefined, trabajos: { mira: () => [falso], repite: () => [falso] }, ...mas }) };
};
const manda = (c, ruta, x) => fetch(c.url + ruta, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(x) }).then(async (r) => ({ estado: r.status, ...(await r.json().catch(() => ({}))) })), espera = async (que, veces = 100) => { for (let i = 0; i < veces; i++) { const x = await que(); if (x) return x; await new Promise((ok) => setTimeout(ok, 50)); } return assert.fail(`no llega: ${que}`); };

it('una petición que sale mal no cierra Testarudo', async () => {
  const { c, suyo } = await conGuias(['Encargar pan', 'Pedir cita']);
  try {
    const { origin } = new URL(c.url), sigue = async () => assert.equal((await fetch(`${c.url}estado`)).status, 200);
    for (const u of [`${origin}/%`, `${origin}//`, `${c.url}%`]) { assert.ok((await fetch(u)).status >= 400); await sigue(); }
    for (const ruta of ['para', 'movil', 'pide', 'haz', 'rutina']) { assert.deepEqual(await manda(c, ruta, null), { estado: 400, fallo: '?' }, ruta); await sigue(); }
    assert.deepEqual(await manda(c, 'abre', { id: 'guias/g-1', que: 'pdf' }), { estado: 400, fallo: 'Eso ya no está.' }); await sigue();
    await writeFile(join(suyo, 'papelera'), 'no es una carpeta'); const r = await manda(c, 'quita', { id: 'guias/g-1' }); assert.equal(r.estado, 500); assert.match(r.fallo, /^No se ha podido: /); await sigue();
    await rm(join(suyo, 'guias', 'g-0'), { recursive: true }); for (const ruta of ['hazlo', 'reparte', 'abre']) assert.deepEqual(await manda(c, ruta, { id: 'guias/g-0', texto: 'hola' }), { estado: 400, fallo: 'Eso ya no está.' }, ruta); await sigue();
  } finally { c.cierra(); }
});

it('una guía estropeada se dice cuál es y qué hacer con ella, y las demás siguen', async () => {
  const { c: antes, suyo } = await conGuias(['Encargar pan']); antes.cierra(); for (const [d, t] of [['rota', '{"titulo":"A medias"}'], ['pedir-cita-2026-12-01-10-00', '{"titulo":"Pedir ci']]) { await mkdir(join(suyo, 'guias', d)); await writeFile(join(suyo, 'guias', d, 'guia.json'), t); }
  const l = await hechos(suyo); assert.deepEqual(l.map((x) => [x.nombre, !!x.estropeada]).sort(), [['A medias', true], ['Encargar pan', false], ['pedir cita', true]]);
  const c = await casa({ puerto: 0, suyo }), n = await lanza();
  try {
    const p = await n.newPage(); await p.goto(c.url); const fila = p.locator('#hechos li', { hasText: 'A medias' }); assert.match(await fila.innerText(), /Esta guía está estropeada y no la puedo usar\. Enséñamela otra vez, y quita esta de la lista\./); assert.equal(await fila.getByRole('button', { name: 'Hacerlo' }).count(), 0);
    await p.locator('#hechos li', { hasText: 'Encargar pan' }).getByRole('button', { name: 'Hacerlo', exact: true }).waitFor(); await fila.getByRole('button', { name: 'Quitar de la lista' }).click(); await fila.waitFor({ state: 'detached' }); assert.ok(existsSync(join(suyo, 'papelera', 'guias-rota')));
  } finally { await n.close(); c.cierra(); }
});

it('con la IA del navegador, dos preguntas a la vez se contestan las dos, y la que espera se puede parar', async () => {
  const { c } = await conGuias(['Encargar pan']), estado = () => fetch(`${c.url}estado`).then((r) => r.json()), piensa = (menos) => espera(async () => { const { piensa: p } = (await estado()).charla; return p && p.id !== menos && p; }), sinIr = () => espera(async () => !(await estado()).charla.va);
  try {
    await manda(c, 'pide', { texto: 'cuéntame algo del pan de centeno', navegador: true }); const una = await piensa();
    const reparto = manda(c, 'reparte', { id: 'guias/g-0', texto: 'Quería una barra de las de siempre' }); await new Promise((ok) => setTimeout(ok, 300)); assert.equal((await piensa()).id, una.id, 'la segunda espera a que acabe la primera');
    await manda(c, 'pensado', { id: una.id, texto: 'El centeno es denso.' }); await sinIr(); assert.match(JSON.stringify((await estado()).charla.turnos), /El centeno es denso/);
    const dos = await piensa(una.id); await manda(c, 'pide', { texto: 'y del de espelta', navegador: true }); await new Promise((ok) => setTimeout(ok, 300)); await manda(c, 'calla', {}); await sinIr(); assert.equal((await piensa()).id, dos.id, 'parar la que espera no toca la otra');
    await manda(c, 'pensado', { id: dos.id, texto: '{}' }); assert.equal((await reparto).estado, 200); assert.equal((await estado()).charla.piensa, undefined);
  } finally { c.cierra(); }
});

it('sin la llave de la persona no se lee ni se manda nada, y abrirla no la enseña', async () => {
  const { c, suyo } = await conGuias(['Encargar pan']), { origin } = new URL(c.url), n = await lanza();
  try {
    for (const ruta of ['', 'mios', 'estado', 'ver/guias/g-0/guia.json', `${'a'.repeat(43)}/mios`]) assert.equal((await fetch(`${origin}/${ruta}`)).status, 403, ruta);
    assert.equal((await fetch(`${origin}/pide`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{"texto":"hola"}' })).status, 403); assert.equal((await fetch(`${c.url}mios`)).status, 200);
    // En Linux y en Mac, lo que se le pasa al sistema es un archivo que solo puede leer la persona; en Windows nadie más ve lo que se abre
    const { entrada, llave } = await import('./servidor.mjs'); assert.equal(await entrada(c.url, 'win32'), c.url); assert.equal(llave(), llave(), 'es siempre la misma: la página abierta sigue valiendo al volver');
    const f = await entrada(c.url, 'linux'); await entrada(c.url, 'linux'); assert.equal(f, join(MIO, 'abre.html'), 'va con la llave, y no con lo que se hace'); assert.ok(!existsSync(join(suyo, 'mio'))); assert.ok(!f.includes(llave())); if (process.platform !== 'win32') for (const x of [f, join(process.env.TESTARUDO_CARPETA, 'mio', 'llave')]) assert.equal((await stat(x)).mode & 0o777, 0o600);
    const p = await n.newPage(); await p.goto(`file://${f}`); await p.waitForURL(c.url); await p.getByRole('link', { name: 'Encargar pan' }).waitFor();
    // Una vez abierta, los avisos y la dirección de siempre también llevan a ella
    await p.goto(`${origin}/#espera`); await p.getByRole('link', { name: 'Encargar pan' }).waitFor(); assert.equal(p.url(), `${c.url}#espera`);
  } finally { await n.close(); c.cierra(); }
});

it('si el sitio de siempre lo tiene otro programa se abre al lado, y si es el suyo no se abre dos veces', async () => {
  const { esMia } = await import('./servidor.mjs'), { c } = await conGuias([]), { origin } = new URL(c.url);
  try { assert.equal(await esMia(`${origin}/`), true); } finally { c.cierra(); }
  const otro = createServer((q, r) => r.end('hola')); await new Promise((ok) => { otro.listen(0, '127.0.0.1', ok); }); assert.equal(await esMia(`http://127.0.0.1:${otro.address().port}/`), false); otro.close(); otro.closeAllConnections();
});

it('otro programa que pasa la pregunta al Testarudo de verdad no se hace pasar por él', async () => {
  const { esMia } = await import('./servidor.mjs'), { c } = await conGuias([]), { origin, port } = new URL(c.url), otro = createServer((q, r) => { get({ host: '127.0.0.1', port, path: q.url, headers: { host: `127.0.0.1:${port}` } }, (x) => x.pipe(r)); });
  try { await new Promise((ok) => { otro.listen(0, '127.0.0.1', ok); }); assert.equal(await esMia(`${origin}/`), true); assert.equal(await esMia(`http://127.0.0.1:${otro.address().port}/`), false); } finally { c.cierra(); otro.close(); otro.closeAllConnections(); }
});

it('la llave no llega a otro programa del mismo ordenador, y la de un sitio no abre el de al lado', async () => {
  const { llave } = await import('./servidor.mjs'), [{ c }, { c: c2 }] = await Promise.all([conGuias(['Encargar pan']), conGuias([])]), suya = (u) => new URL(u).pathname.split('/')[1], oye = [], otro = createServer((q, r) => { oye.push(`${q.url} ${JSON.stringify(q.headers)}`); r.end('hola'); }), n = await lanza();
  try {
    assert.match(suya(c.url), /^[\w-]{43}$/); assert.equal((await fetch(`${new URL(c2.url).origin}/${suya(c.url)}/estado`)).status, 403); assert.ok(!c.url.includes(llave()), 'la de verdad no sale de su archivo'); assert.equal((await fetch(c.url)).headers.get('set-cookie'), null);
    await new Promise((ok) => { otro.listen(0, '127.0.0.1', ok); }); const ctx = await n.newContext(), p = await ctx.newPage(); await p.goto(c.url); await p.getByRole('link', { name: 'Encargar pan' }).waitFor(); await p.goto(`http://127.0.0.1:${otro.address().port}/`); assert.ok(oye.length); assert.ok(!oye.join().includes(suya(c.url)), oye.join('\n')); assert.deepEqual(await ctx.cookies(), []);
    // Un navegador que no ha entrado se queda fuera
    const q = await (await n.newContext()).newPage(); await q.goto(`${new URL(c.url).origin}/#espera`); await q.getByText('Esta página solo se abre desde Testarudo').waitFor(); await q.waitForTimeout(300); assert.equal(q.url(), `${new URL(c.url).origin}/#espera`);
  } finally { await n.close(); c.cierra(); c2.cierra(); otro.close(); otro.closeAllConnections(); }
});

it('abrirlo varias veces no va dejando carpetas', { skip: process.platform !== 'linux' }, async () => {
  const d = await mkdtemp(join(tmpdir(), 'casa-')), suyo = join(d, 'suyo'), mio = join(d, 'mio'), bin = join(d, 'bin'); await mkdir(suyo); await mkdir(bin); await writeFile(join(bin, 'xdg-open'), `#!/bin/sh\necho "$1" >> '${d}/abierto'\n`, { mode: 0o755 });
  for (let i = 1; i <= 3; i++) {
    let dice = ''; const h = spawn(process.execPath, [join(AQUI, 'casa.mjs')], { env: { ...process.env, HOME: d, PATH: `${bin}:${process.env.PATH}`, TESTARUDO_CARPETA: suyo, TESTARUDO_MIO: mio, TESTARUDO_IDIOMA: 'es' } }); for (const s of [h.stdout, h.stderr]) s.on('data', (x) => { dice += x; });
    try { await espera(async () => (await readFile(join(d, 'abierto'), 'utf8').catch(() => '')).trim().split('\n').filter(Boolean).length === i, 400); assert.doesNotMatch(dice, /ENOTEMPTY|Error/); } finally { const fin = new Promise((ok) => { h.on('close', ok); }); h.kill(); await fin; }
  }
  assert.deepEqual((await readdir(suyo)).filter((x) => x.startsWith('mio')), []); assert.deepEqual([...new Set((await readFile(join(d, 'abierto'), 'utf8')).trim().split('\n'))], [join(mio, 'abre.html')]);
});

it('lo del otro sitio se aparta sin borrarlo aunque ya se apartara algo en ese minuto, y nunca se sube', async () => {
  const { traeLoViejo } = await import('./cuentas.mjs'), suyo = await mkdtemp(join(tmpdir(), 'casa-')), viejo = join(suyo, 'mio');
  for (const x of ['uno', 'dos', 'tres']) { await mkdir(viejo); await writeFile(join(viejo, 'suyo.txt'), x); traeLoViejo(viejo); }
  const l = await readdir(suyo); assert.equal(l.length, 3); assert.deepEqual((await Promise.all(l.map((x) => readFile(join(suyo, x, 'suyo.txt'), 'utf8')))).toSorted(), ['dos', 'tres', 'uno']); assert.ok(l.every((x) => x.startsWith('mio-de-antes-')));
  assert.match(await readFile(join(AQUI, '.gitignore'), 'utf8'), /^mio-de-antes-\*\/$/m);
});

it('si «Mirar ahora» o «Hacerla ahora» no se puede, se dice en su fila, y al volver a probar se quita', async () => {
  const { nuevaRutina, quitaRutina } = await import('./rutinas.mjs'), { olvidalo } = await import('./avisame.mjs'), { chromium } = pide('playwright'), { x: r } = await nuevaRutina({ que: 'cuéntame algo', hora: '8:00' }), candado = join(MIO, 'rutinas', r.id, 'haciendo'), d = join(MIO, 'pendientes', 'a1');
  await mkdir(d, { recursive: true }); await writeFile(join(d, 'aviso.json'), JSON.stringify({ id: 'a1', titulo: 'El parque', cuando: 'ponga «Abierto»', donde: 'http://127.0.0.1:9/', regla: { tipo: 'sale', texto: 'Abierto' }, cada: 60, hecha: new Date().toISOString(), activa: true, fallos: 0, veces: [], vio: 'Todavía no', miro: new Date().toISOString(), proxima: Date.now() + 9e8 }));
  const { c } = await conGuias([], { avisale: async () => {}, buscaIa: async () => undefined }), n = await lanza(), abre = chromium.launch;
  try {
    const p = await n.newPage(); await p.goto(c.url); const rutina = p.locator('#rutinas li'), parque = p.locator('#espera li'); await rutina.waitFor(); await writeFile(candado, String(process.ppid));
    await rutina.getByRole('button', { name: 'Hacerla ahora' }).click(); await rutina.getByRole('alert').getByText('Ya la está haciendo otra ventana de Testarudo.').waitFor(); assert.equal(await rutina.getByRole('button', { name: 'Hacerla ahora' }).isEnabled(), true, 'se puede volver a probar');
    await rm(candado); await rutina.getByRole('button', { name: 'Hacerla ahora' }).click(); await rutina.getByText('No ha podido ser').first().waitFor(); assert.equal(await rutina.getByRole('alert').count(), 0);
    chromium.launch = async () => { throw new Error('No encuentro el navegador'); }; await parque.getByRole('button', { name: 'Mirar ahora' }).click(); await parque.getByRole('alert').getByText('No encuentro el navegador').waitFor(); assert.equal(await parque.getByRole('button', { name: 'Mirar ahora' }).isEnabled(), true);
    chromium.launch = abre; await parque.getByRole('button', { name: 'Mirar ahora' }).click(); await parque.getByText('No he podido mirarlo').waitFor(); assert.equal(await parque.getByRole('alert').count(), 0);
    // Y si ya había pasado, «Volver a mirar» también lo cuenta
    await writeFile(join(d, 'aviso.json'), JSON.stringify({ ...JSON.parse(await readFile(join(d, 'aviso.json'), 'utf8')), mal: undefined, vio: 'Abierto', avisado: new Date().toISOString(), activa: false })); await parque.getByText('¡Ya! Abierto').waitFor(); await parque.getByRole('button', { name: 'Volver a mirar' }).click(); await parque.getByRole('alert').getByText('No he podido mirarlo').waitFor();
  } finally { chromium.launch = abre; await n.close(); c.cierra(); await olvidalo('a1'); await quitaRutina(r.id); }
});

it('mientras trabaja, la lista se puede usar: no se cierra «Más», no se pierde el foco ni lo elegido, y solo se lee lo que importa', async () => {
  let sigue; const encarga = async () => ({ estado: 'elige', dice: 'No está «bollo»', hay: ['Hogaza', 'Barra', 'Centeno'], dato: { nombre: 'Qué pan' }, sigue: async (x) => { sigue = x; return { estado: 'dejado', dice: '' }; }, deja: async () => ({ estado: 'dejado', dice: '' }) });
  const { c } = await conGuias(['Encargar pan', 'Pedir cita', 'Mirar el tiempo'], { encarga }), n = await lanza();
  try {
    const p = await n.newPage(); await p.goto(c.url); const fila = p.locator('#hechos li', { hasText: 'Pedir cita' }), mas = fila.locator('summary'), foco = () => p.evaluate(() => document.activeElement.textContent); await fila.waitFor();
    await manda(c, 'haz', { que: 'mira', donde: 'mi-web.com' }); await manda(c, 'hazlo', { id: 'guias/g-0', valores: {} }); const cual = p.getByLabel('¿Cuál quieres?'); await cual.waitFor(); await cual.selectOption('Centeno');
    await mas.focus(); await p.keyboard.press('Enter'); const pre = p.locator('.marcha pre'), antes = await pre.innerText(); await p.waitForFunction((x) => document.querySelector('.marcha pre').textContent !== x, antes); await p.waitForTimeout(2000);
    assert.equal(await cual.inputValue(), 'Centeno'); assert.equal(await fila.locator('details').evaluate((e) => e.open), true); assert.equal(await foco(), 'Más');
    const para = p.getByRole('button', { name: 'Parar' }); await para.focus(); await p.waitForTimeout(1500); assert.equal(await foco(), 'Parar');
    // Se lee que empieza y que se ha parado, no cada línea
    assert.equal(await p.locator('#marcha[aria-live], #marcha [aria-live]').count(), 0); const dice = p.locator('#dice'); assert.equal(await dice.getAttribute('role'), 'status'); assert.match(await dice.textContent(), /«Encargar pan» se ha parado: falta que contestes/);
    await p.evaluate(() => { window.leidos = 0; new MutationObserver(() => { window.leidos++; }).observe(document.querySelector('#dice'), { childList: true, characterData: true, subtree: true }); }); await p.waitForTimeout(1500); assert.equal(await p.evaluate(() => window.leidos), 0);
    await p.getByRole('button', { name: 'Seguir con este' }).click(); await p.waitForFunction(() => /Encargar pan» se queda sin hacer/.test(document.querySelector('#dice').textContent)); assert.deepEqual(sigue, { valor: 'Centeno' });
    // «Más» se cierra con Escape, y pulsando fuera
    await mas.click(); if (!(await fila.locator('details').evaluate((e) => e.open))) await mas.click(); await fila.getByRole('button', { name: 'Abrir la carpeta' }).focus(); await p.keyboard.press('Escape'); assert.equal(await fila.locator('details').evaluate((e) => e.open), false); assert.equal(await foco(), 'Más');
    await mas.click(); await p.locator('h1').click(); assert.equal(await fila.locator('details').evaluate((e) => e.open), false);
    // Al quitar una, el foco no se pierde
    await mas.focus(); await p.keyboard.press('Enter'); await fila.getByRole('button', { name: 'Quitar de la lista' }).focus(); await p.keyboard.press('Enter'); await fila.waitFor({ state: 'detached' }); assert.equal(await foco(), 'Lo que ya has hecho');
  } finally { await n.close(); c.cierra(); }
});

it('lo pendiente y las rutinas también se pueden usar mientras cambian: se queda el foco, lo abierto y lo ya leído', async () => {
  const { nuevaRutina, quitaRutina } = await import('./rutinas.mjs'), { olvidalo } = await import('./avisame.mjs'), { x: r } = await nuevaRutina({ que: 'cuéntame algo', hora: '8:00' }), rutina = join(MIO, 'rutinas', r.id, 'rutina.json'), d = (id) => join(MIO, 'pendientes', id, 'aviso.json');
  const cambia = async (f, x) => { await writeFile(`${f}.t`, JSON.stringify({ ...JSON.parse(await readFile(f, 'utf8')), ...x })); await rename(`${f}.t`, f); };
  for (const id of ['b1', 'b2']) { await mkdir(join(d(id), '..'), { recursive: true }); await writeFile(d(id), JSON.stringify({ id, titulo: `El parque ${id}`, cuando: 'ponga «Abierto»', donde: 'http://127.0.0.1:9/', regla: { tipo: 'sale', texto: 'Abierto' }, cada: 60, hecha: new Date().toISOString(), activa: true, fallos: 0, veces: [], vio: 'Todavía no', miro: new Date(Date.now() - 6e5).toISOString(), proxima: Date.now() + 9e8 })); }
  await cambia(rutina, { ultima: { cuando: new Date().toISOString(), estado: 'hecho', dice: 'Hoy hace **sol**' } });
  const { c } = await conGuias([], { avisale: async () => {}, buscaIa: async () => undefined }), n = await lanza();
  try {
    const p = await n.newPage(); await p.goto(c.url); const uno = p.locator('#espera li', { hasText: 'El parque b1' }), dos = p.locator('#espera li', { hasText: 'El parque b2' }), suya = p.locator('#rutinas li'), foco = () => p.evaluate(() => document.activeElement.textContent); await uno.waitFor(); await suya.getByText('sol').waitFor();
    // Una avisa de un fallo; la otra cambia: ni se vuelve a poner lo que ya estaba, ni se vuelve a leer
    await uno.getByRole('button', { name: 'Mirar ahora' }).focus(); await p.evaluate(() => { window.puesto = []; new MutationObserver((l) => { for (const m of l) for (const x of m.addedNodes) if (x.nodeType === 1) window.puesto.push(x.outerHTML.slice(0, 80)); }).observe(document.querySelector('main'), { childList: true, subtree: true }); for (const x of document.querySelectorAll('#espera li, #rutinas li')) x.laDeAntes = true; });
    await suya.getByText('Lo último').click(); assert.equal(await suya.locator('details').evaluate((e) => e.open), false); await uno.getByRole('button', { name: 'Ya no hace falta' }).focus();
    await cambia(d('b2'), { vio: 'Todavía cerrado' }); await cambia(d('b1'), { vio: 'Cerrado por obras' }); await cambia(rutina, { activa: false }); await uno.getByText('Ahora: Cerrado por obras (hace 10 minutos)').waitFor({ timeout: 15000 }); await dos.getByText('Todavía cerrado').waitFor(); await suya.getByText('Terminada').waitFor({ timeout: 15000 });
    assert.equal(await foco(), 'Ya no hace falta'); assert.equal(await suya.locator('details').evaluate((e) => e.open), false, 'lo que ha cerrado se queda cerrado'); assert.deepEqual(await p.evaluate(() => window.puesto), []); assert.equal(await p.evaluate(() => [...document.querySelectorAll('#espera li, #rutinas li')].every((x) => x.laDeAntes)), true);
    // Si la rutina vuelve a contar algo, eso sí se abre
    await cambia(rutina, { ultima: { cuando: new Date(Date.now() + 1000).toISOString(), estado: 'hecho', dice: 'Hoy llueve' } }); await suya.getByText('Hoy llueve').waitFor({ timeout: 15000 });
    // El tiempo que hace se pone al día solo, aunque no haya cambiado nada más
    await p.evaluate(() => { const de = Date.now; Date.now = () => de() + 5 * 60000; }); await uno.getByText('hace 15 minutos').waitFor({ timeout: 15000 });
    // Mientras mira, el botón no suelta el foco, y al quitar una el foco va al título
    const mira = uno.getByRole('button', { name: 'Mirar ahora' }); await mira.focus(); await p.keyboard.press('Enter'); await uno.getByText('No he podido mirarlo').waitFor({ timeout: 30000 }); assert.equal(await foco(), 'Mirar ahora'); assert.equal(await mira.isEnabled(), true);
    await uno.getByRole('button', { name: 'Ya no hace falta' }).focus(); await p.keyboard.press('Enter'); await uno.waitFor({ state: 'detached' }); assert.equal(await foco(), 'Pendiente de');
  } finally { await n.close(); c.cierra(); await olvidalo('b1'); await olvidalo('b2'); await quitaRutina(r.id); }
});

it('lo de manejar un programa se ofrece en Windows y con una IA, que es donde se puede', async () => {
  const una = async () => [{ nombre: 'Ollama', url: 'http://localhost:11434/v1', modelos: [{ id: 'qwen3.5:4b', manos: true }] }], n = await lanza();
  try {
    for (const [enWindows, ias, sale] of [[true, una, 1], [false, una, 0], [true, async () => [], 0]]) {
      const { c } = await conGuias([], { enWindows, ias, buscaIa: async () => undefined }), p = await n.newPage();
      try { await p.goto(c.url); await p.locator('.quien').waitFor(); await p.locator('.ejemplos button').first().waitFor(); await p.waitForTimeout(300); const b = p.getByRole('button', { name: /^Abre el Bloc de notas/ }); assert.equal(await b.count(), sale); assert.equal(await p.locator('.ejemplos button').count(), 5); if (sale) { await b.click(); assert.match(await p.getByLabel('Lo que necesitas').inputValue(), /^Abre el Bloc de notas y apunta/); } } finally { await p.close(); c.cierra(); }
    }
  } finally { await n.close(); }
});

it('antes de que una foto salga del ordenador se pregunta en la página, una vez por cada IA', async () => {
  let url = 'https://ia-1.example/v1'; const oye = [], ia = () => ({ nombre: 'Otra', modelo: 'm', url, casa: false, memoria: 16000, ojos: true, trae: async (_, b) => { oye.push(JSON.stringify(b).includes('image_url')); return { estado: 200, texto: JSON.stringify({ choices: [{ finish_reason: 'stop', message: { content: `Pone HOLA ${oye.length}.` } }] }) }; } }), { c } = await conGuias([], { ias: async () => [], buscaIa: async () => ia() }), n = await lanza(), fallos = [];
  try {
    const p = await n.newPage(); p.setDefaultTimeout(15000); p.on('pageerror', (e) => fallos.push(e.message)); let sabe; await p.route('**/ias', (r) => r.fulfill({ json: { modelos: [], fuera: new URL(url).host, ...(sabe !== undefined && { fotos: sabe }) } })); await p.goto(c.url); await p.locator('.quien').waitFor();
    const buffer = Buffer.from(await p.evaluate(() => { const x = document.createElement('canvas'); x.width = x.height = 40; return x.toDataURL('image/png').split(',')[1]; }), 'base64'), puesta = p.locator('.puesta'), caja = p.getByLabel('Lo que necesitas'), pon = async (t) => { await p.locator('.la-foto').setInputFiles({ name: 'a.png', mimeType: 'image/png', buffer }); await puesta.waitFor(); await caja.fill(t); await p.keyboard.press('Enter'); };
    await pon('¿Qué pone?'); const si = p.getByRole('button', { name: 'Sí, mándaselas' }), no = p.getByRole('button', { name: 'No se las mandes' }); await si.waitFor(); await p.getByText('La IA de ia-1.example no está en este ordenador, y para seguir').waitFor(); assert.equal(oye.length, 0, 'mientras pregunta no sale nada');
    await si.focus(); await p.keyboard.press('Enter'); await p.getByText('Pone HOLA 1.').waitFor(); assert.deepEqual(oye, [true]); await p.getByText('Le has dejado ver tus fotos a la IA de ia-1.example.').waitFor(); assert.equal(await si.count(), 0); assert.equal(await p.evaluate(() => document.activeElement.name), 'donde', 'el teclado no se queda en el aire');
    await pon('¿Y ahora?'); await p.getByText('Pone HOLA 2.').waitFor(); assert.equal(await si.count(), 0, 'ya no pregunta');
    // Otra dirección es otra pregunta. Decir que no, y cambiar de idea
    url = 'https://ia-2.example/v1'; await p.getByRole('button', { name: 'Empezar otra cosa' }).click(); await pon('¿Qué pone?'); await no.click(); await p.getByText('No le he mandado la foto a la IA de ia-2.example').waitFor(); assert.equal(oye.length, 2); await p.getByRole('button', { name: 'Dejar que vea mis fotos' }).click(); await p.getByText('Hecho. Vuelve a poner la foto').waitFor(); await pon('¿Qué pone?'); await p.getByText('Pone HOLA 3.').waitFor(); assert.equal(await si.count(), 0);
    // Pararlo mientras pregunta: ni se manda ni se apunta
    url = 'https://ia-3.example/v1'; await p.getByRole('button', { name: 'Empezar otra cosa' }).click(); await pon('¿Qué pone?'); await si.waitFor(); await p.getByRole('button', { name: 'Parar' }).click(); await p.getByText('No le he mandado ninguna foto a la IA de ia-3.example.').waitFor(); await p.getByRole('button', { name: 'Empezar otra cosa' }).waitFor(); await pon('¿Qué pone?'); await si.waitFor(); assert.equal(oye.length, 3); await no.click();
    sabe = true; await p.reload(); await p.locator('.quien').waitFor(); await p.locator('.la-foto').setInputFiles({ name: 'a.png', mimeType: 'image/png', buffer }); await puesta.getByText('se le manda, como me dijiste').waitFor(); await puesta.getByRole('button', { name: 'No mandarle más fotos' }).waitFor(); assert.deepEqual(fallos, []);
  } finally { await n.close(); c.cierra(); }
});
it('no se pone al día con una rutina a medias, y mientras se pone no empieza nada', async () => {
  const { nuevaRutina, quitaRutina } = await import('./rutinas.mjs'), { x } = await nuevaRutina({ que: 'cuéntame algo', hora: '8:00' }), sha = 'a'.repeat(40); let sueltaIa, sueltaNueva, puestas = 0; const espera2 = async (f) => { for (let i = 0; i < 100 && !(await f()); i++) await new Promise((ok) => { setTimeout(ok, 50); }); };
  const { c } = await conGuias([], { buscaIa: () => new Promise((ok) => { sueltaIa = ok; }), alDia: { hayOtra: async () => ({ estado: 'nueva', sha, dice: '' }), actualiza: () => { puestas++; return new Promise((ok) => { sueltaNueva = () => ok({ dice: 'Hecho.' }); }); } } });
  try {
    await manda(c, 'version', {}); await manda(c, 'rutina', { id: x.id }); await espera2(() => sueltaIa); assert.match((await manda(c, 'actualiza', { sha })).fallo, /Estoy haciendo algo/); assert.equal(puestas, 0); sueltaIa(undefined);
    let pone; await espera2(async () => { pone = manda(c, 'actualiza', { sha }); await Promise.race([pone, espera2(() => puestas)]); return puestas; }); assert.equal(puestas, 1); assert.match((await manda(c, 'pide', { texto: 'hola' })).fallo, /Me estoy poniendo al día/); assert.match((await manda(c, 'actualiza', { sha })).fallo, /Ya está en ello/); sueltaNueva(); assert.equal((await pone).dice, 'Hecho.');
  } finally { await quitaRutina(x.id); c.cierra(); }
});
it('«Que la use una IA» también pregunta por las fotos, ahí mismo y una sola vez, y dice cuáles piensan en Internet', async () => {
  const nube = { id: 'kimi-k2:cloud', nube: 'ollama.com', manos: true, ojos: true }, casera = { id: 'casera:4b', manos: true, ojos: true, encendido: true }, van = []; let modelos = [casera, nube];
  const { c } = await conGuias([], { ias: async () => [{ nombre: 'Ollama', url: 'http://127.0.0.1:11434/v1', modelos }], trabajos: { prueba: (x) => { van.push([x.modelo, fotosFuera({ url: 'http://127.0.0.1:11434/v1', modelo: 'kimi-k2:cloud' })]); return ['-e', '0']; } } }), n = await lanza();
  try {
    const p = await n.newPage(); p.setDefaultTimeout(15000); await p.goto(c.url); await p.getByText('Lo hace la IA de tu ordenador (casera:4b, con Ollama), sin mandar nada fuera.').waitFor(); const d = p.getByRole('dialog'), ver = d.getByRole('checkbox'), abre = async () => { await p.getByRole('button', { name: 'Que la use una IA' }).click(); await d.waitFor(); await d.getByLabel('Qué web').fill('mi-web.com'); }, cual = d.getByLabel('Con qué IA');
    await abre(); assert.deepEqual(await cual.locator('option').allTextContents(), ['casera:4b (Ollama)', 'kimi-k2:cloud (Ollama, en Internet)']); assert.equal(await ver.isVisible(), false, 'la de casa no saca nada fuera'); await cual.selectOption('kimi-k2:cloud'); await d.getByText('Mandarle también fotos de la pantalla. La IA de ollama.com no está en este ordenador').waitFor(); assert.equal(await ver.isChecked(), false);
    await d.getByRole('button', { name: 'Empezar' }).click(); await d.waitFor({ state: 'hidden' }); assert.deepEqual(van.splice(0), [['kimi-k2:cloud', undefined]], 'sin marcar, va sin fotos'); await p.waitForTimeout(500);
    await abre(); await cual.selectOption('kimi-k2:cloud'); await ver.check(); await d.getByLabel('Qué web').fill('otra-web.com'); await d.getByRole('button', { name: 'Empezar' }).click(); await d.waitFor({ state: 'hidden' }); assert.deepEqual(van.splice(0), [['kimi-k2:cloud', true]]); await abre(); await cual.selectOption('kimi-k2:cloud'); assert.equal(await ver.isVisible(), false, 'ya se sabe'); await d.getByRole('button', { name: 'Cancelar' }).click();
    modelos = [nube]; await p.reload(); await p.getByText('Lo hace la IA de ollama.com: lo que se vea en las webs se le manda.').waitFor();
  } finally { await n.close(); c.cierra(); }
});
it('desde la página se busca una versión nueva: dice de dónde viene, no hace nada sin el sí y, si falla, lo cuenta', async () => {
  const sha = 'a'.repeat(40), pide = []; let hay = { estado: 'nueva', sha, pagina: 'https://github.com/x/y/tree/z', dice: 'Hay una versión del 3 de enero.\nLa saco de github.com/x/y.' }, falla = true;
  const { c } = await conGuias([], { alDia: { hayOtra: async () => { pide.push('mira'); return hay; }, actualiza: async (x) => { pide.push(x); if (falla) throw new Error('No ha podido ser, y no he cambiado nada'); return { dice: 'Hecho. Cierra Testarudo y vuelve a abrirlo.' }; } } }), n = await lanza();
  try {
    const p = await n.newPage(); p.setDefaultTimeout(15000); await p.goto(c.url); await p.locator('.quien').waitFor(); assert.deepEqual(pide, [], 'no mira nada hasta que se lo piden'); const b = p.getByRole('button', { name: 'Buscar una versión nueva' }), [y1, y2] = await Promise.all([b, p.getByRole('button', { name: 'Cerrar Testarudo' })].map((x) => x.boundingBox())); assert.ok(y1.y >= y2.y + y2.height + 8, 'no va pegado al de cerrar'); const d = p.getByRole('dialog'), si = d.getByRole('button', { name: 'Ponerla' });
    await b.click(); await d.getByText('La saco de github.com/x/y.').waitFor(); await d.getByRole('button', { name: 'Cerrar' }).click(); await d.waitFor({ state: 'hidden' }); assert.deepEqual(pide.splice(0), ['mira']);
    await b.click(); await si.click(); await d.getByRole('alert').getByText('no he cambiado nada').waitFor(); assert.deepEqual(pide.splice(0), ['mira', { sha }]); falla = false; await si.click(); await d.getByText('Hecho. Cierra Testarudo').waitFor(); assert.equal(await si.isVisible(), false); await d.getByRole('button', { name: 'Cerrar' }).click();
    hay = { estado: 'privado', pagina: hay.pagina, dice: 'No puedo mirar si hay otra versión' }; await b.click(); await d.getByText('No puedo mirar').waitFor(); assert.equal(await si.isVisible(), false); assert.equal(await d.getByRole('link').getAttribute('href'), hay.pagina); pide.length = 0; for (const x of ['main; rm', 'f'.repeat(40), sha]) assert.ok((await manda(c, 'actualiza', { sha: x })).fallo, `${x}: no es la que se acaba de enseñar`); assert.deepEqual(pide, []);
  } finally { await n.close(); c.cierra(); }
});
it('se pone una foto eligiéndola, pegándola o arrastrándola: se dice quién la va a mirar, y si no puede, antes de pedirlo', async () => {
  const oye = [], ia = { nombre: 'Otra', modelo: 'ojitos:4b', url: 'http://localhost:1/v1', casa: true, memoria: 16000, ojos: true, trae: async (_, b) => { oye.push(b); return { estado: 200, texto: JSON.stringify({ choices: [{ finish_reason: 'stop', message: { content: 'Pone <b>HOLA</b>.' } }] }) }; } }; let modelos = [{ id: 'ojitos:4b', manos: true, ojos: true }];
  const { c } = await conGuias([], { ias: async () => [{ nombre: 'Ollama', url: ia.url, modelos }], buscaIa: async () => ia }), n = await lanza(), fallos = [];
  try {
    const p = await n.newPage(); p.setDefaultTimeout(15000); p.on('pageerror', (e) => fallos.push(e.message)); let elige; p.on('filechooser', (x) => { elige = x; }); await p.goto(c.url); await p.locator('.quien').waitFor(); const caja = p.getByLabel('Lo que necesitas'), puesta = p.locator('.puesta'), foco = () => p.evaluate(() => document.activeElement.textContent.trim() || document.activeElement.name), pinta = (w, h) => p.evaluate(([w2, h2]) => { const x = document.createElement('canvas'); x.width = w2; x.height = h2; const t = x.getContext('2d'); t.fillStyle = '#fff'; t.fillRect(0, 0, w2, h2); t.fillStyle = '#000'; t.font = '80px sans-serif'; t.fillText('HOLA', 20, 100); return x.toDataURL('image/png').split(',')[1]; }, [w, h]).then((x) => Buffer.from(x, 'base64'));
    // Elegirla, solo con el teclado. Se hace pequeña y va como JPG
    const boton = p.getByRole('button', { name: 'Añadir una foto' }); await boton.focus(); await p.keyboard.press('Enter'); await (await espera(() => elige)).setFiles({ name: 'a.png', mimeType: 'image/png', buffer: await pinta(4000, 1000) }); await puesta.waitFor(); await puesta.getByText('no sale de aquí').waitFor(); assert.match(await p.locator('#dice').textContent(), /^Foto añadida\. La mira la IA de tu ordenador/); assert.equal(await foco(), 'donde');
    await p.keyboard.press('Enter'); await p.getByRole('alert').getByText('Escribe qué quieres saber de la foto.').waitFor(); assert.equal(oye.length, 0); await p.getByRole('button', { name: '¿Qué pone aquí?' }).click(); assert.equal(await caja.inputValue(), '¿Qué pone aquí?'); await p.keyboard.press('Enter');
    await p.getByText('Pone <b>HOLA</b>.').waitFor(); const { url } = oye[0].messages[1].content[0].image_url; assert.match(url, /^data:image\/jpeg;base64,\/9j\//); const suya = p.getByRole('img', { name: 'La foto que has puesto' }); assert.equal(await suya.evaluate((e) => e.decode().then(() => `${e.naturalWidth}x${e.naturalHeight}`)), '2880x720'); assert.equal(await puesta.isVisible(), false); assert.equal(await caja.inputValue(), '');
    const foto = await suya.evaluate((e) => e.src); await p.getByRole('button', { name: 'Empezar otra cosa' }).click(); await suya.waitFor({ state: 'detached' }); assert.equal((await fetch(foto)).status, 404, 'al empezar otra cosa ya no está');
    // Pegarla. Si con ella viene texto, como al copiar de Word, vale el texto
    const suelta = (que, conTexto) => p.evaluate(async ([q, t, b]) => { const f = new File([Uint8Array.from(atob(b), (x) => x.charCodeAt(0))], 'a.png', { type: 'image/png' }), l = new DataTransfer(); l.items.add(f); if (t) l.setData('text/plain', 'hola'); const e = q === 'paste' ? new ClipboardEvent('paste', { clipboardData: l, bubbles: true, cancelable: true }) : new DragEvent(q, { dataTransfer: l, bubbles: true, cancelable: true }); document.querySelector('textarea').dispatchEvent(e); return e.defaultPrevented; }, [que, conTexto, chica]), chica = (await pinta(300, 200)).toString('base64');
    assert.equal(await suelta('paste', true), false); await p.waitForTimeout(300); assert.equal(await puesta.isVisible(), false); assert.equal(await suelta('paste'), true); await puesta.waitFor(); await p.getByRole('button', { name: 'Quitar la foto' }).click(); assert.equal(await puesta.isVisible(), false); assert.equal(await foco(), 'Añadir una foto'); assert.equal(await p.locator('#dice').textContent(), 'Foto quitada.');
    // Arrastrarla. Lo que no es una foto no se pone, ni se va la página a él
    assert.equal(await suelta('dragover'), true); assert.equal(await p.locator('form.cae').count(), 1); assert.equal(await suelta('drop'), true); await puesta.waitFor(); assert.equal(await p.locator('form.cae').count(), 0); await p.getByRole('button', { name: 'Quitar la foto' }).click();
    await p.locator('.la-foto').setInputFiles({ name: 'a.png', mimeType: 'image/png', buffer: Buffer.from('no es una foto') }); await p.getByRole('alert').getByText('No puedo abrir eso como una foto').waitFor(); assert.equal(await puesta.isVisible(), false);
    // La que hay no ve fotos: se dice al ponerla, no se manda nada y no se pierde lo escrito. Si hay otra que sí, se ofrece
    modelos = [{ id: 'ciega:9b', manos: true, ojos: false }]; await p.reload(); await p.getByText('ciega:9b').waitFor(); oye.length = 0; await suelta('paste'); await puesta.getByText('ciega:9b no ve fotos').waitFor(); await caja.fill('¿Qué es esto?'); await p.keyboard.press('Enter'); await p.getByRole('alert').getByText('No lo he pedido, porque esta IA no ve la foto').waitFor(); assert.equal(await caja.inputValue(), '¿Qué es esto?'); assert.equal(oye.length, 0); assert.equal(await puesta.isVisible(), true); assert.equal(await p.getByRole('button', { name: /que sí las ve/ }).count(), 0);
    modelos = [{ ...modelos[0], encendido: true }, { id: 'ojitos:4b', manos: true, ojos: true }]; await p.reload(); await p.locator('.quien').waitFor(); await suelta('paste'); let pide; await p.route('**/ia', async (r) => { pide = r.request().postDataJSON(); modelos = [modelos[1]]; await r.fulfill({ json: await (await fetch(`${c.url}estado`)).json() }); }); await p.getByRole('button', { name: 'Usar ojitos:4b, que sí las ve' }).click(); await puesta.getByText('no sale de aquí').waitFor(); assert.deepEqual(pide, { modelo: 'ojitos:4b' }); assert.equal(await foco(), 'donde'); // aquí no se guarda de verdad: es la de quien hace la prueba
    // Y sin pasar por la página, tampoco se cuela cualquier cosa
    const manda2 = (foto2) => manda(c, 'pide', { texto: 'mira', foto: Buffer.from(foto2).toString('base64') }); assert.match((await manda2('<svg onload=alert(1)>')).fallo, /No puedo abrir eso como una foto/); assert.match((await manda2(Buffer.alloc(8.1e6, 0xff))).fallo, /demasiado grande/); assert.deepEqual(fallos, []);
  } finally { await n.close(); c.cierra(); }
});

it('si algo falla o Testarudo está cerrado, se dice donde se mira, y al volver se quita', async () => {
  const { c, suyo } = await conGuias(Array.from({ length: 12 }, (_, i) => `Guía ${i}`)), n = await lanza(), fallos = [], CERRADO = 'Testarudo está cerrado. Vuelve a abrirlo y sigue por aquí.';
  try {
    const p = await n.newPage(); p.on('pageerror', (e) => fallos.push(e.message)); await p.goto(c.url); const fila = p.locator('#hechos li', { hasText: 'Guía 11' }), arriba = p.locator('main>form>.mal'), seVe = (l) => espera(() => l.evaluate((e) => { const r = e.getBoundingClientRect(); return r.height > 0 && r.top >= 0 && r.bottom <= innerHeight; }));
    await fila.waitFor(); await rm(join(suyo, 'guias', 'g-11'), { recursive: true }); for (const name of ['Hacerlo', 'Ver el PDF']) { await fila.getByRole('button', { name }).click(); const m = fila.getByRole('alert'); await m.getByText('Eso ya no está.').waitFor(); assert.ok(await seVe(m), name); }
    assert.equal(await arriba.isVisible(), false);
    // Cerrado: cada botón lo dice
    await p.route(/\/(estado|movil|mios|campos|haz|ias|abre)(\?|$)/, (r) => r.abort()); await p.getByRole('button', { name: 'Conectar el móvil' }).click(); await arriba.getByText(CERRADO).waitFor(); assert.ok(await seVe(arriba));
    await p.locator('#mios').click(); const m = p.locator('#hechos>div .mal'); await m.getByText(CERRADO).waitFor(); assert.ok(await seVe(m)); const otra = p.locator('#hechos li', { hasText: 'Guía 3' }); await otra.getByRole('button', { name: 'Hacerlo' }).click(); await otra.getByText(CERRADO).waitFor();
    await p.locator('#prueba').click(); const d = p.getByRole('dialog'); await d.getByText(CERRADO).waitFor(); await d.getByRole('button', { name: 'Cancelar' }).click();
    await p.getByRole('button', { name: 'Poner el botón «Algo no va»' }).click(); await d.getByLabel('La carpeta de tu web').fill('x'); await d.getByRole('button', { name: 'Ponerlo' }).click(); await d.getByText(CERRADO).waitFor(); assert.deepEqual(fallos, []);
    // Ha vuelto
    await p.unroute(/\/(estado|movil|mios|campos|haz|ias|abre)(\?|$)/); await arriba.waitFor({ state: 'hidden', timeout: 9000 }); assert.equal(await p.getByText(CERRADO).count(), 0);
  } finally { await n.close(); c.cierra(); }
});

it('las casillas se ven, y un nombre largo no ensancha la página en el móvil', async () => {
  const { c } = await conGuias(['https://unadireccionmuylargasinespacios.example.com/loquesea/masymas/esto-no-cabe-en-ningun-sitio.html']), n = await lanza();
  try {
    const p = await n.newPage({ viewport: { width: 320, height: 800 } }); await p.goto(c.url); await p.locator('#hechos li').waitFor(); await p.evaluate(() => document.querySelector('#hechos li p').append('x'.repeat(200))); assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), 320);
    for (const colorScheme of ['light', 'dark']) {
      await p.emulateMedia({ colorScheme }); const razones = await p.evaluate(() => { const luz = (c) => { const [r, g, b] = c.match(/[\d.]+/g).map((x) => { const v = x / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; }; return ['.pide textarea', '#d-pon input', '#d-prueba select', '#d-llega textarea'].map((x) => { const s = getComputedStyle(document.querySelector(x)), l = [luz(s.borderTopColor), luz(s.backgroundColor)]; return (Math.max(...l) + 0.05) / (Math.min(...l) + 0.05); }); });
      assert.ok(razones.every((x) => x >= 3), `${colorScheme}: ${razones}`);
    }
  } finally { await n.close(); c.cierra(); }
});

it('lo que se abre desde la página usa los mismos datos de la persona, y lo que se quedó en el otro sitio se trae', async () => {
  const suyo = await mkdtemp(join(tmpdir(), 'casa-')), viejo = join(suyo, 'mio'), falso = join(suyo, 'falso.mjs'), guia = join(suyo, 'guias', 'g-1'); await mkdir(join(viejo, 'cuentas'), { recursive: true }); await mkdir(guia, { recursive: true });
  await writeFile(join(guia, 'guia.json'), JSON.stringify({ titulo: 'Pan', hecha: '2026-01-01T10:00:00Z', donde: 'http://127.0.0.1:9/', escenas: [], final: {} })); await writeFile(join(viejo, 'cuentas', 'banco.example'), '{"cookies":[]}'); await writeFile(join(viejo, 'guias.json'), JSON.stringify([guia]));
  await writeFile(falso, `const { MIO, SUYO } = await import(${JSON.stringify(new URL('ajustes.mjs', import.meta.url).href)}); console.log('MIO=' + MIO); console.log('SUYO=' + SUYO);`);
  const c = await casa({ puerto: 0, suyo, ias: async () => [], buscaIa: async () => undefined, trabajos: { mira: () => [falso] } });
  try {
    assert.deepEqual([sesionDe('https://banco.example/'), guiasApuntadas().includes(guia), existsSync(viejo)], [{ cookies: [] }, true, false]); if (process.platform !== 'win32') assert.equal((await stat(join(MIO, 'cuentas', 'banco.example'))).mode & 0o777, 0o600);
    await manda(c, 'haz', { que: 'mira', donde: 'mi-web.com' }); await espera(() => c.cola[0]?.acaba); assert.deepEqual(c.cola[0].dice.trim().split('\n'), [`MIO=${MIO}`, `SUYO=${suyo}`]);
  } finally { olvida('banco.example'); c.cierra(); }
});

it('al parar un encargo que esperaba, no queda en el disco la foto con los datos', async () => {
  const hace = [], { c } = await conGuias(['Encargar pan'], { encarga: async () => ({ estado: 'pregunta', dice: 'Me he parado', pide: [], sigue: async () => {}, deja: async () => { hace.push('deja'); }, cierra: async () => { hace.push('cierra'); } }) });
  try { await manda(c, 'hazlo', { id: 'guias/g-0', valores: {} }); await espera(() => c.cola[0]?.r); await manda(c, 'para', { n: c.cola[0].n }); assert.deepEqual([hace, c.cola.length], [['deja'], 0]); } finally { c.cierra(); }
});

it('se cierra desde la propia página: si está haciendo algo pregunta antes, y al cerrarse lo dice', async () => {
  const suyo = await mkdtemp(join(tmpdir(), 'casa-')), falso = join(suyo, 'falso.mjs'); await writeFile(falso, "setTimeout(() => {}, 60000); console.log('Voy');"); let cerrada = 0;
  const c = await casa({ puerto: 0, suyo, trabajos: { mira: () => [falso] }, alCerrar: () => { cerrada++; } }), n = await lanza();
  try {
    const p = await n.newPage(), b = p.getByRole('button', { name: 'Cerrar Testarudo' }), dichos = []; let si = false; p.on('dialog', (d) => { dichos.push(d.message()); return si ? d.accept() : d.dismiss(); }); await p.goto(c.url);
    await p.getByLabel('Lo que necesitas').fill('mi-web.com'); await p.getByRole('button', { name: 'Buscar lo que está roto' }).click(); await p.locator('.marcha .gira').waitFor(); await b.click(); assert.equal(cerrada, 0); assert.match(dichos[0], /se quedará a medias/); assert.equal(await fetch(`${c.url}estado`).then((r) => r.status), 200);
    if (process.env.TESTARUDO_FOTOS) await p.screenshot({ path: join(process.env.TESTARUDO_FOTOS, 'cerrar.png'), fullPage: true });
    si = true; await b.click(); await p.getByText('Testarudo está cerrado').waitFor(); assert.equal(cerrada, 1); assert.equal(c.s.listening, false); assert.ok(c.cola.every((t) => t.h.killed || t.h.exitCode !== null || t.h.signalCode), 'lo que estaba haciendo también se para');
  } finally { await n.close(); c.cierra(); }
});

it('lo hallado se ve con sus precios y sus fuentes antes de que conteste la IA, se puede parar, y los números llevan a su fuente', async () => {
  const precios = [['Kit barato <img src=x onerror=alert(1)>', 64.9, 'https://uno.example/a'], ['Otro kit', 71.5, 'javascript:alert(1)']].map(([nombre, precio, url]) => ({ nombre, precio, moneda: '€', url, sitio: 'uno.example' }));
  const h = { precios, citas: [{ n: 1, texto: 'Desde 64,90 €', titulo: 'Memorias', url: 'https://uno.example/x', sitio: 'uno.example' }], fuentes: [{ n: 1, titulo: 'Memorias', url: 'https://uno.example/x', sitio: 'uno.example' }], fallos: ['dos.example no deja leer'], buscar: 'https://busca.example/?q=ram' };
  let contesta; const ia = { nombre: 'Prueba', modelo: 'm', url: 'http://localhost', casa: true, memoria: 16000, trae: () => new Promise((ok) => { contesta = (content) => ok({ estado: 200, texto: JSON.stringify({ choices: [{ finish_reason: 'stop', message: { content } }] }) }); }) };
  const c = await casa({ puerto: 0, suyo: await mkdtemp(join(tmpdir(), 'casa-')), buscaIa: async () => ia, quiereSaber: () => ({ que: 'ram', precio: true }), halla: async () => h }), n = await lanza();
  try {
    const p = await n.newPage({ viewport: { width: 360, height: 700 } }), pide = async (t) => { await p.getByLabel('Lo que necesitas').fill(t); await p.getByLabel('Lo que necesitas').press('Enter'); }; await p.goto(c.url);
    await pide('precio de la ram'); await p.locator('.precios .barato', { hasText: '64,90' }).waitFor(); await p.getByRole('button', { name: 'Parar' }).click(); await p.getByText('Parado.').waitFor(); // la IA no contesta nunca, y aun así se para
    await p.getByRole('button', { name: 'Empezar otra cosa' }).click(); await p.locator('.turno').waitFor({ state: 'detached' });
    contesta = undefined; await pide('precio de la ram'); await p.locator('.ahora .rato').waitFor(); while (!contesta) await new Promise((ok) => { setTimeout(ok, 20); }); contesta('Cuesta 64,90 € [1].');
    await p.locator('.turno a.cita').click(); assert.equal(await p.locator('.fuentes li:target').count(), 1); assert.equal(await p.locator('.fuentes q').isVisible(), false);
    assert.deepEqual(await p.locator('.hallado a').evaluateAll((l) => l.map((a) => [a.getAttribute('href'), a.rel])), ['https://uno.example/a', 'https://uno.example/x', 'https://busca.example/?q=ram'].map((u) => [u, 'noopener noreferrer'])); assert.equal(await p.locator('.hallado img').count(), 0);
    assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= 360));
  } finally { await n.close(); c.cierra(); }
});
