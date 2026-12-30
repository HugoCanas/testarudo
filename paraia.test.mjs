// node --test paraia.test.mjs
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { mkdir, mkdtemp, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { it } from 'node:test';
import { lanza } from './ajustes.mjs';
import { conHerramienta, noLee, ofrecidas, paraOfrecer, queOfrece, quienEntra, ROBOTS } from './paraia.mjs';
import { revisa } from './vistazo.mjs';

it('dice qué IA pueden leer la web para contestar y cuáles para aprender, según su robots.txt', () => {
  const de = (t) => { const l = quienEntra(t), n = (k) => l.filter((x) => x[k]).map((x) => x.ia).join(' '); return [n('contesta'), n('aprende')]; }, todas = 'ChatGPT Claude Gemini Copilot Perplexity';
  assert.deepEqual(de(''), [todas, 'ChatGPT Claude Gemini']); assert.deepEqual(de('User-agent: *\nDisallow: /'), ['', '']); assert.deepEqual(de(ROBOTS), ['ChatGPT Claude Copilot Perplexity', '']);
  // Lo que ponen algunos alojamientos sin avisar, y nombrar a una: si se la nombra, para ella vale solo lo suyo
  assert.deepEqual(de('User-Agent: *\nContent-Signal: search=yes,ai-train=no\nAllow: /'), [todas, '']); assert.deepEqual(de('User-agent: *\nDisallow: /\n\nUser-agent: GPTBot\nUser-agent: oai-searchbot\nAllow: /\nDisallow: /privado'), ['ChatGPT', 'ChatGPT']);
  assert.deepEqual(de('User-agent: Claude-User\nDisallow: /'), [todas, 'ChatGPT Claude Gemini']); // todavía le queda la otra puerta
});

it('compara lo que se ve con lo que llega escrito, y no se queja si llega de otra manera', () => {
  const texto = `La panadería de Ana\n${'Encarga tu hogaza por la mañana y recógela en la tienda cuando salgas del trabajo, recién hecha y todavía caliente, igual que las hacía nuestra abuela Mercedes en aquel horno de leña junto al río Tormes desde 1950 hasta hoy'}`;
  const nada = noLee('<div id="root"></div><script src="/a.js"></script>', texto); assert.deepEqual([nada.casiNada, nada.lee, nada.faltan.length], [true, 0, 1]); assert.ok(nada.faltan.every((x) => x.length <= 90));
  for (const html of [`<p>${texto}</p>`, `<p>${texto.replaceAll('í', '&iacute;').replaceAll('ñ', '&#241;')}</p>`, `<script type="application/json">${JSON.stringify(texto).replaceAll('é', '\\u00e9')}</script>`]) assert.deepEqual([noLee(html, texto).casiNada, noLee(html, texto).faltan], [false, []], html.slice(0, 40));
  assert.equal(noLee('<p>&constructor; &toString;</p>', 'function native').lee, 0); // no son letras raras: se quedan como están
  assert.equal(noLee('<p></p>', 'Una página con cuatro cosas').casiNada, false); // tan poco texto no dice nada
});

it('da el código para que la IA del navegador rellene un formulario, pero no los de contraseñas o tarjetas', () => {
  const f = (x) => ({ sel: '#f', va: '/x', titulo: 'Pide tu cita', boton: { dice: 'Confirmar' }, campos: [{ sel: '#a', nombre: 'Nombre *', llave: 'nombre', tipo: 'text', auto: '' }], ...x });
  assert.deepEqual(conHerramienta(f({ campos: [...f().campos, { sel: '#b', nombre: 'Correo "del trabajo"', tipo: 'email' }] })), { sel: '#f', que: 'Pide tu cita', codigo: '<form toolname="pide-tu-cita" tooldescription="Pide tu cita (Nombre, Correo &quot;del trabajo&quot;)">', faltan: [{ sel: '#b', codigo: 'name="correo-del-trabajo"', nombre: 'Correo "del trabajo"' }] });
  assert.equal(paraOfrecer([f(), f({ captcha: true }), f({ boton: undefined }), f({ campos: [{ tipo: 'password', nombre: 'Clave' }] }), f({ campos: [{ tipo: 'text', nombre: 'Número de la tarjeta', auto: '' }] })]).length, 1);
});

it('una web que se pinta sola sale en blanco para las IA: lo enseña al lado de la buena, con lo que hay que pegar', async () => {
  const D = await mkdtemp(join(tmpdir(), 'paraia-')), web = join(D, 'libros'); await mkdir(web);
  await writeFile(join(web, 'index.html'), '<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Librería La Plaza</title><style>.carta{cursor:pointer;padding:1rem}</style></head><body><div id="root"></div><script src="app.js"></script></body></html>'); await writeFile(join(web, 'robots.txt'), 'User-agent: OAI-SearchBot\nDisallow: /\n');
  await writeFile(join(web, 'app.js'), `document.getElementById('root').innerHTML = '<h1>Librería La Plaza</h1><p>Somos una librería de barrio desde 1987. Abrimos de lunes a sábado, de diez a dos y de cinco a ocho y media.</p><div class="carta">El invierno en Lisboa</div><div class="carta"><button>Los pilares</button></div><p>Reserva tu ejemplar y recógelo mañana en la tienda, sin gastos de envío ni compromiso.</p><h2>Reservar un libro</h2><form action="/reservar"><label>Título <input name="titulo"></label><label>Tu correo <input type="email"></label><button>Reservar</button></form>';
    for (const x of document.querySelectorAll('.carta')) x.addEventListener('click', () => { x.style.background = '#dfe'; });
    document.modelContext?.registerTool({ name: 'buscar-libros', description: 'Busca libros por <título>', inputSchema: { type: 'object' }, execute: async () => 'Nada' });`);
  const { destino } = await revisa(web, { avisa() {}, carpetas: join(D, 'vistazos') }), j = JSON.parse(await readFile(join(destino, 'vistazo.json'), 'utf8')), de = (t) => j.avisos.find((a) => a.tipo === t)?.sitios, html = await readFile(join(destino, 'index.html'), 'utf8');
  assert.match(de('sinjs')[0].dice, /^De \d+ palabras distintas lee \d$/); assert.equal(de('sinjs')[0].foto, undefined); assert.ok(existsSync(join(destino, 'sinjs-1.jpg'))); assert.equal(de('cerrada')[0].dice, 'ChatGPT'); assert.deepEqual(de('falso').map((x) => x.quien), ['«El invierno en Lisboa»'], 'la que lleva un botón dentro no cuenta');
  assert.deepEqual(j.paraIa.herramientas.map((x) => [x.nombre, x.que]), [['buscar-libros', 'Busca libros por <título>']]); assert.match(html, /Lo que les llega a ellas<\/figcaption><img src="sinjs-1\.jpg"/); assert.match(html, /Claude, Gemini, Copilot y Perplexity\./); assert.match(html, /toolname=&#34;reservar-un-libro&#34;/); assert.match(html, /Tu correo, <code>name=&#34;tu-correo&#34;<\/code>/); assert.ok(!html.includes('por <título>'));
});

it('entiende todas las maneras que ha tenido WebMCP de ofrecer algo, y deja en paz a la que ya trae el navegador', async () => {
  const b = await lanza();
  try {
    const p = await b.newPage(); await p.addInitScript(() => { window.suyas = []; Object.defineProperty(window, 'toolManager', { value: { registerTool: async (t) => { window.suyas.push(t.name); } } }); }); await p.addInitScript(ofrecidas);
    await p.goto('data:text/html,<form toolname="pedir" tooldescription="Pedir cita"></form>'); const l = await p.evaluate(async () => {
      const execute = async () => 'ya', c = new AbortController(); await document.modelContext.registerTool({ name: 'una', description: 'La de antes', annotations: { readOnlyHint: true }, execute }); await window.toolManager.registerTool({ name: 'dos', naturalLanguageProperties: { title: 'La de ahora', description: 'Borra', annotations: { effectHint: 'consequential' } }, execute }); await document.modelContext.registerTool({ name: 'fuera', execute }, { signal: c.signal }); c.abort();
      return { mal: await document.modelContext.registerTool({ name: 'x' }).then(() => 'vale', (e) => e.name), suyas: window.suyas };
    }); assert.deepEqual(l, { mal: 'TypeError', suyas: ['dos'] }); assert.deepEqual(await p.evaluate(queOfrece), [{ nombre: 'una', titulo: '', que: 'La de antes', notas: { readOnlyHint: true } }, { nombre: 'dos', titulo: 'La de ahora', que: 'Borra', notas: { effectHint: 'consequential' } }, { nombre: 'pedir', que: 'Pedir cita', formulario: true }]);
  } finally { await b.close(); }
});
