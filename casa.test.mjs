// node --test casa.test.mjs
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdir, mkdtemp, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { it } from 'node:test';

process.env.TESTARUDO_CARPETA ??= await mkdtemp(join(tmpdir(), 'casa-suyo-')); // los datos guardados de prueba, aparte de los de verdad
const [{ lanza }, { casa, TRABAJOS }, { misDatos }, { haz }] = await Promise.all([import('./ajustes.mjs'), import('./casa.mjs'), import('./cuentas.mjs'), import('./haz.mjs')]);

const AQUI = fileURLToPath(new URL('.', import.meta.url)), orden = (...a) => spawnSync(process.execPath, [join(AQUI, 'entra.mjs'), ...a], { encoding: 'utf8' });

it('se escribe una web, se elige qué hacer y sale el resultado, sin que otra web pueda mandar nada', async () => {
  const suyo = await mkdtemp(join(tmpdir(), 'casa-')), falso = join(suyo, 'falso.mjs');
  await mkdir(join(suyo, 'guias', 'pan-1', 'fotos'), { recursive: true }); await writeFile(join(suyo, 'guias', 'pan-1', 'guia.json'), JSON.stringify({ titulo: 'Encargar pan', hecha: '2026-12-01T10:00:00Z', escenas: [{ pasos: [1, 2] }, { pasos: [3] }] })); await writeFile(join(suyo, 'guias', 'pan-1', 'index.html'), '<h1>La guía del pan</h1><iframe src="/mios" hidden></iframe><script>onload = () => { let lee = "no lo lee"; try { if (document.querySelector("iframe").contentDocument.body) lee = "lo lee"; } catch {} fetch("/para",{method:"POST"}).then(() => document.title = "ha podido", () => document.title = "no ha podido, " + lee); };</script>');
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
