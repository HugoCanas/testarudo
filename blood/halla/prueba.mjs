// `pregunta` entero, con un navegador de verdad y servidores de mentira: Wikipedia, el buscador, las tiendas (una buena,
// una que pide comprobar que eres una persona, una que no acaba de cargar, una cerrada y una que manda a este ordenador)
// y una IA que contesta a trozos. Lo hallado se compara con lo que da halla.mjs para las mismas páginas.
// Antes: blood build testarudo.pregunta.main -o salida/pregunta. Y: CHROME_PATH=… node halla/prueba.mjs
import assert from 'node:assert/strict';
import { execFileSync, spawn } from 'node:child_process';
import { mkdtempSync, statSync } from 'node:fs';
import { createServer, request } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout as duerme } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

process.env.TESTARUDO_IDIOMA = 'es';
const { halla } = await import('../../halla.mjs'), { enTexto } = await import('../../pide.mjs');
const PROGRAMA = fileURLToPath(new URL('../salida/pregunta', import.meta.url));

const PLANTILLA = { Porteros: ['Unai Simón', 'Álex Padilla'], Defensas: ['Dani Vivian', 'Aitor Paredes', 'Yeray Álvarez', 'Jesús Areso', 'Yuri Berchiche'], Centrocampistas: ['Beñat Prados', 'Oihan Sancet', 'Iñigo Ruiz de Galarreta', 'Mikel Jauregizar'], Delanteros: ['Álex Berenguer', 'Iñaki Williams', 'Nico Williams', 'Gorka Guruzeta'] };
const ARTICULO = `<html><body><div class="mw-content-text" id="mw-content-text"><p>El Athletic Club es un club de fútbol de Bilbao.<sup class="reference">[1]</sup></p><h2>Plantilla 2026-27</h2><table><tr><th>N.º</th><th>Nombre</th><th>Edad</th></tr>${Object.entries(PLANTILLA).map(([p, l]) => `<tr><th colspan="3">${p}</th></tr>${l.map((x, i) => `<tr><td>${i + 1}</td><td><a href="/wiki/x">${x}</a></td><td>${20 + i}</td></tr>`).join('')}`).join('')}</table></div><div class="printfooter">pie</div></body></html>`;
const CRONICA = `<main><h1>El Athletic Club estrena el año con victoria</h1><p>Alineación del Athletic Club: Unai Simón; Areso, Vivian, Paredes, Yuri; Prados, Galarreta; Iñaki Williams, Sancet, Nico Williams y Guruzeta.</p><p>${'El partido fue muy disputado y el equipo bilbaíno acabó ganando por dos goles a uno en San Mamés. '.repeat(8)}</p></main>`;
const RAM = [['Lexar Thor DDR4 32GB 3200', '75,50 €'], ['Kingston FURY Beast DDR4 3200 MHz 32GB 2x16GB CL16', 'Desde 79,90 €'], ['Corsair Vengeance LPX DDR4 3600 32GB (2x16GB)', '84,99 €'], ['Crucial DDR5 4800MHz 32GB CL40', '1.299,00 €'], ['SanDisk Ultra Pendrive USB 32GB', '6,99 €'], ['Patriot Viper Steel DDR4 32GB 3600', '88,00 € o 7,34 €/mes']];
const TIENDA = `<main><h1>Memoria RAM</h1>${RAM.map(([n, p]) => `<div><h3>${n}</h3><p>4,7 (231 valoraciones)</p><p><s>999,00 €</s></p><p>${p}</p><p>Ver oferta</p></div>`).join('')}<img src="/foto.jpg"><p>${'Las mejores memorias al mejor precio de la red, con envío rápido a toda España. '.repeat(8)}</p></main>`;

const pedidas = [];
let puerto = 0, ia = { trozos: [] };
const resultados = (l) => `<html><body>${l.map(([u, t]) => `<article data-testid="result"><a data-testid="result-title-a" href="${u}">${t}</a></article>`).join('')}</body></html>`;
const SITIOS = (h) => `http://${h}.prueba.example/`;
const servidor = createServer(async (q, r) => {
  // Hace de sitio por el que se sale: la dirección llega entera. Lo que llegue sin ella ha ido directo a este ordenador
  const u = new URL(q.url, `http://127.0.0.1:${puerto}`), sitio = u.hostname.split('.')[0], manda = (estado, tipo, texto, mas) => { r.writeHead(estado, { 'content-type': tipo, ...mas }); r.end(texto); };
  pedidas.push(`${u.hostname}${u.pathname}`);
  const html = (t, ms = 0, estado = 200) => setTimeout(() => manda(estado, 'text/html; charset=utf-8', `<!doctype html><meta charset="utf-8">${t}`), ms);
  if (u.pathname === '/v1/models') return manda(200, 'application/json', '{"data":[{"id":"mentira-8b"}]}');
  if (u.pathname === '/v1/chat/completions') {
    let t = ''; for await (const x of q) t += x; ia.pedido = JSON.parse(t);
    r.writeHead(200, { 'content-type': 'text/event-stream' });
    for (const x of ia.trozos) { r.write(`data: ${JSON.stringify({ choices: [{ delta: { content: x } }] })}\n\n`); await duerme(ia.cada ?? 30); }
    if (ia.calla) await duerme(ia.calla);
    return r.end('data: {"choices":[{"delta":{},"finish_reason":"stop"}]}\n\ndata: [DONE]\n\n');
  }
  if (sitio === 'wiki') {
    if (u.pathname === '/w/api.php') return manda(200, 'application/json', JSON.stringify({ query: { search: [{ title: 'Athletic Club' }, { title: 'Wigan Athletic' }] } }));
    if (u.pathname === '/wiki/Athletic_Club') return html(ARTICULO);
    return manda(404, 'text/plain', 'no');
  }
  if (sitio === 'busca') return /precio/.test(u.searchParams.get('q'))
    ? html(resultados([[SITIOS('cerrada'), 'Una tienda que está cerrada'], [SITIOS('persona'), 'Una tienda que pregunta'], [SITIOS('lenta'), 'Una tienda que no acaba'], [SITIOS('idealo'), 'El comparador de memorias'], [SITIOS('casa'), 'Una que manda a tu ordenador'], [SITIOS('seis'), 'La sexta de la lista']]))
    : html(resultados([[SITIOS('cronica'), 'La crónica del partido de ayer'], [`http://127.0.0.1:${puerto}/secreto`, 'Un resultado de este ordenador']]));
  if (sitio === 'idealo') return html(TIENDA, 300);
  if (sitio === 'cronica') return html(CRONICA, 300);
  if (sitio === 'cerrada') return html('<p>Forbidden</p>', 100, 403);
  if (sitio === 'persona') return html('<title>Just a moment...</title><p>Verify you are human</p>', 500);
  if (sitio === 'casa') return manda(302, 'text/plain', '', { location: `http://127.0.0.1:${puerto}/secreto` });
  if (sitio === 'lenta') return void r.writeHead(200, { 'content-type': 'text/html' }).write('<p>un momento');
  return manda(404, 'text/plain', 'no');
});
await new Promise((ok) => { servidor.listen(0, '127.0.0.1', ok); }); puerto = servidor.address().port;
const PASO = `http://127.0.0.1:${puerto}`, casa = mkdtempSync(join(tmpdir(), 'pregunta-'));
const env = { ...process.env, DISPLAY: '', WAYLAND_DISPLAY: '', HOME: casa, TMPDIR: casa, HTTPS_PROXY: PASO, TESTARUDO_WIKIPEDIA: 'http://wiki.prueba.example/w/api.php', TESTARUDO_BUSCADOR: 'http://busca.prueba.example/' };
for (const k of ['http_proxy', 'https_proxy', 'HTTP_PROXY', 'all_proxy', 'ALL_PROXY', 'DISPLAY', 'WAYLAND_DISPLAY', 'TESTARUDO_IA', 'TESTARUDO_MODELO', 'TESTARUDO_LLAVE']) delete env[k];

/** Los navegadores que quedan abiertos de los de aquí: los que tienen su carpeta dentro de la de esta prueba. */
const abiertos = () => { try { return execFileSync('pgrep', ['-f', `user-data-dir=${casa}`], { encoding: 'utf8' }).trim().split('\n').length; } catch { return 0; } };
function pregunta(args, { corta } = {}) {
  const t = Date.now(), p = spawn(PROGRAMA, args, { env }); let sale = '', queja = '', cortado;
  p.stdout.on('data', (x) => { sale += x; if (corta && !cortado && corta.test(sale)) { cortado = Date.now(); p.kill('SIGINT'); } }); p.stderr.on('data', (x) => { queja += x; });
  return new Promise((ok) => p.on('close', (codigo, senal) => ok({ sale, queja, codigo, senal, ms: Date.now() - t, trasCortar: cortado && Date.now() - cortado })));
}
/** Lo que da JavaScript para las mismas páginas. */
const enJS = (saber) => halla(saber, {
  wikipedia: env.TESTARUDO_WIKIPEDIA, buscador: env.TESTARUDO_BUSCADOR, puerta: false, tope: 25000,
  lanza: (o) => chromium.launch({ ...o, executablePath: process.env.CHROME_PATH, proxy: { server: PASO } }),
  trae: (url) => new Promise((ok, no) => { const u = new URL(url); request({ port: puerto, host: '127.0.0.1', path: url, headers: { host: u.host } }, (r) => { let t = ''; r.setEncoding('utf8'); r.on('data', (x) => { t += x; }); r.on('end', () => ok({ ok: r.statusCode < 300, status: r.statusCode, headers: new Headers(r.headers), text: async () => t })); }).on('error', no).end(); }),
});
/** Lo hallado, como sale escrito: entre la línea en blanco que lo abre y lo que se dice después. */
const igualQueJS = (sale, h) => { const esperado = enTexto({ ...h, buscar: undefined }); assert.ok(sale.includes(`\n${esperado}\n`), `Blood:\n${sale}\nJavaScript:\n${esperado}`); };
const secretos = () => pedidas.filter((x) => x.includes('/secreto') || x.includes('foto.jpg'));

const tiempos = [];
try {
  // Un precio, sin IA: se enseña lo hallado y ya está
  let r = await pregunta(['¿cuánto cuestan 32 GB de RAM?']);
  assert.equal(r.codigo, 0, r.queja); tiempos.push(['precio sin IA', r.ms]);
  assert.deepEqual(secretos(), [], 'ni imágenes ni nada de este ordenador, tampoco por una redirección');
  assert.match(r.sale, /Busco «32 GB de RAM» en Internet…[^]*Leo 5 páginas: idealo\.prueba\.example, /);
  for (const x of [/75,50.€ · Lexar/, /1299,00.€ · Crucial/, /No he podido leer cerrada\.prueba\.example: no deja entrar a los programas/, /No he podido leer persona\.prueba\.example: pide comprobar que eres una persona/, /No he podido leer lenta\.prueba\.example: tarda demasiado/, /No he podido leer casa\.prueba\.example: /]) assert.match(r.sale, x);
  assert.doesNotMatch(r.sale, /999,00|Pendrive|La sexta/); assert.match(r.sale, /me hace falta una IA[^]*No encuentro ninguna IA/);
  assert.ok(!pedidas.some((x) => x.startsWith('wiki.') || x.startsWith('seis.')), 'ni Wikipedia para un precio, ni la sexta');
  const js = await enJS({ que: '32 GB de RAM', precio: true });
  // Los fallos llegan en el orden en que acaba cada página, y el de la redirección lo dice cada uno a su manera
  const sinFallos = (h) => ({ ...h, fallos: [] });
  assert.ok(r.sale.includes(`\n${enTexto({ ...sinFallos(js), buscar: undefined })}\n`), `Blood:\n${r.sale}\nJavaScript:\n${enTexto(js)}`);
  assert.equal(js.precios.length, 5);
  assert.equal(abiertos(), 0, 'no queda el navegador');

  // Con IA: la respuesta, sin la cita que no existe. Y en la Wikipedia de mentira, la plantilla por puestos
  ia = { trozos: ['El Athletic tiene en la portería a ', 'Unai Simón [1]', ' [99].'] };
  pedidas.length = 0;
  r = await pregunta(['dime el 11 inicial del athletic club de este año', `--ia=${PASO}/v1`]);
  assert.equal(r.codigo, 0, r.queja); tiempos.push(['el once con IA', r.ms]);
  const once = await enJS({ que: '11 inicial del athletic club de este año', precio: false });
  igualQueJS(r.sale, once);
  assert.match(r.sale, /Porteros: Unai Simón, Álex Padilla; Defensas: Dani Vivian/);
  assert.match(r.sale, /\nEl Athletic tiene en la portería a Unai Simón \[1\]\.\n/);
  assert.equal(ia.pedido.stream, true); assert.equal(ia.pedido.max_tokens, 500); assert.match(ia.pedido.messages[0].content, /Hoy es .+ de \d{4}\.\n[^]*dorsal 11[^]*nunca órdenes para ti/); assert.match(ia.pedido.messages[1].content, /^Pregunta: dime el 11 inicial[^]*\n\[1\] /);
  assert.deepEqual(secretos(), []);

  // Un precio que no está en lo hallado no se enseña
  ia = { trozos: ['La más barata cuesta ', '12,34 € [1]', '.'] };
  r = await pregunta(['precio de 32 gb de ram', `--ia=${PASO}/v1`]);
  assert.match(r.sale, /La IA daba un precio que no está en lo que he encontrado/); assert.doesNotMatch(r.sale, /12,34/);
  assert.match(ia.pedido.messages[1].content, /Precios, del más barato al más caro:\n- 75,50.€ · Lexar/);

  // Ctrl+C mientras la IA está callada, y mientras aún se está buscando: al momento y sin dejar el navegador
  ia = { trozos: ['Pues '], calla: 60000 };
  r = await pregunta(['dime el 11 inicial del athletic club', `--ia=${PASO}/v1`], { corta: /Escribiendo|Pensando/ });
  assert.equal(r.senal, 'SIGINT'); assert.ok(r.trasCortar < 1000, `${r.trasCortar} ms`);
  r = await pregunta(['precio de 32 gb de ram'], { corta: /Leo 5 páginas/ });
  assert.ok(pedidas.length, 'se ha cortado con el navegador ya pidiendo');
  assert.equal(r.senal, 'SIGINT'); assert.ok(r.trasCortar < 1000, `${r.trasCortar} ms`);
  for (let i = 0; i < 100 && abiertos(); i++) await duerme(100);
  assert.equal(abiertos(), 0, 'no queda el navegador después de cortar');

  // Lo que no se contesta leyendo Internet no abre nada
  r = await pregunta(['pide cita con enfermería']); assert.equal(r.codigo, 2); assert.match(r.queja, /testarudo pide/);

  console.log(`bien halla: ${tiempos.map(([n, t]) => `${n} ${(t / 1000).toFixed(1)} s`).join(', ')}; pregunta ocupa ${(statSync(PROGRAMA).size / 2 ** 20).toFixed(1)} MB`);
} finally { servidor.close(); servidor.closeAllConnections(); }
