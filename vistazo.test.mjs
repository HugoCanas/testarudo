// node --test vistazo.test.mjs
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { mkdir, mkdtemp, readFile, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { it } from 'node:test';
import { secretos } from './codigo.mjs';
import { sirve } from './manos-web.mjs';
import { claveDe, direccionDe, sonVarias, vetos, vistazo } from './vistazo.mjs';

const CABEZA = '<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">', FOTO = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg"/>')}`;
const FRASE = 'Esta es la web de la tienda de la esquina, que está en la calle de siempre y abre por la mañana y por la tarde para que la gente compre los juegos y las consolas que quiera con calma.';
/** Mira esa web, hecha con esos archivos, y dice lo que sale: por tipo, y lo que queda guardado. */
async function mira(archivos, mas) {
  const d = await mkdtemp(join(tmpdir(), 'testarudo-')), raiz = join(d, 'web'), destino = join(d, 'sale');
  for (const [f, t] of Object.entries(archivos)) { await mkdir(join(raiz, f, '..'), { recursive: true }); await writeFile(join(raiz, f), t); }
  const casa = await sirve(raiz);
  try { const r = await vistazo({ donde: `http://127.0.0.1:${casa.address().port}/`, nombre: 'prueba', destino, avisa: () => {}, copia: true, varias: sonVarias(raiz), ...mas }), j = JSON.parse(await readFile(join(destino, 'vistazo.json'), 'utf8')); return { ...r, j, destino, de: (tipo) => j.salen.filter((x) => x.tipo === tipo).map((x) => [x.pagina, x.quien, x.dice].filter(Boolean).join(' | ')) }; }
  finally { casa.close(); casa.closeAllConnections(); }
}

it('entiende direcciones, robots.txt y claves', () => {
  assert.deepEqual(['mi-web.com', 'https://www.mi-web.com/tienda', 'localhost:5173', 'D:\\IA\\algo', 'una frase', 'ftp://x.com', undefined].map((x) => direccionDe(x)), ['https://mi-web.com/', 'https://www.mi-web.com/tienda', 'http://localhost:5173/', undefined, undefined, undefined, undefined]);
  assert.equal(claveDe('https://www.mi-web.com/tienda/?a=1'), 'mi-web.com-tienda');
  const veta = vetos('User-agent: Otro\nDisallow: /\n\nUser-agent: *\nDisallow: /privado/\nAllow: /privado/foto\nDisallow: /*.pdf$ # los papeles');
  assert.deepEqual(['/', '/privado/a', '/privado/foto', '/a.pdf', '/a.pdf.html'].map(veta), [false, true, false, true, false]);
  const jwt = (rol) => ['{"alg":"HS256"}', JSON.stringify({ role: rol })].map((x) => Buffer.from(x).toString('base64url')).join('.') + '.0123456789abcdef';
  assert.deepEqual(secretos(`sk-loading-spinner-animation-2 ghp_${'a1B2'.repeat(9)} ${jwt('anon')} ${jwt('service_role')}`).map((x) => x.de), ['de GitHub', 'de administrador de Supabase'], 'una clase de CSS no es una clave, y la de Supabase para el navegador se puede ver');
});

it('encuentra lo que está roto y lo enseña en su sitio', async () => {
  const CLAVE = 'sk_live_51HabcdefghijklmnopQRST';
  const { titulo, rotas, pagina, de, j, destino } = await mira({
    'index.html': `<!doctype html><html lang="en"><head>${CABEZA}<title>Vite + React</title><link rel="stylesheet" href="/estilos.css"><style>#fondo{height:60px;background:url(/fondo.png)}</style></head><body><h1>Tienda</h1><p>${FRASE} ${FRASE}</p>
<a href="/ofertas.html">Ofertas</a> <a href="/contacto.html">Contacto</a> <a href="#">Ayuda</a> <a href="#preguntas">Preguntas</a>
<p style="color:#bbb">Un texto gris que casi no se lee</p><p>Precio: undefined €</p><p>Total: <b>NaN</b></p><img src="/no-esta.png" width="200" height="90"><div id="fondo"></div>
<button data-clave="${CLAVE}"><svg width="20" height="20"><circle cx="9" cy="9" r="8"/></svg></button><button onclick="noExiste()">Comprar</button><button>Avisar</button><table style="width:900px"><tr><td>Zelda</td></tr></table>
<script>document.querySelector('#carrito').textContent = '0';</script></body></html>`,
    'contacto.html': `<html lang="es"><head><meta charset="utf-8"><title>Contacto</title></head><body><h1>Contacto</h1><p>Hola, undefined</p><p>Hola undefined</p><p>Distancia: undefined km</p><p>Quedan NaN plazas</p><!-- aquí no se mira si cabe: sin la etiqueta de los móviles sale todo pequeño --><div style="width:2000px">Ancho</div><input name="correo"></body></html>`,
  }, { pulsa: true });
  assert.equal(titulo, `Hay ${rotas} cosas rotas`);
  assert.deepEqual(de('pagina').map((x) => x.replace(/^.*? \| /, '')), ['el enlace «Ofertas» | /ofertas.html no existe (404)']);
  assert.match(de('abrir')[0], /Cannot set properties of null.*en la propia página, línea \d/); assert.deepEqual(de('pulsar'), ['/ | el botón «Comprar» | noExiste is not defined']);
  assert.deepEqual([de('falta'), de('fondo'), de('imagen')], [['/ | /estilos.css no existe (404)'], ['/ | /fondo.png no existe (404)'], ['/ | /no-esta.png']]);
  assert.deepEqual(de('relleno').sort(), ['/ | «Precio: undefined €»', '/ | «Total: NaN»', '/contacto.html | «Distancia: undefined km»', '/contacto.html | «Hola undefined»', '/contacto.html | «Hola, undefined»', '/contacto.html | «Quedan NaN plazas»']);
  assert.deepEqual(de('ancla'), ['/ | el enlace «Ayuda»', '/ | el enlace «Preguntas» | lleva a #preguntas, que no está en la página']);
  assert.deepEqual(de('ancho'), [`/ | la tabla «Zelda» | sobran ${/\d+/.exec(de('ancho')[0].split('sobran')[1])[0]} px`], 'la tabla, no la casilla de dentro');
  assert.deepEqual(de('nada'), ['/ | un botón sin texto', '/ | el botón «Avisar»'], 'el enlace que no hace nada ya está dicho');
  assert.deepEqual([de('clave'), de('movil'), de('doctype'), de('idioma'), de('titulo')], [['/ | Una clave de Stripe (sk_liv…)'], ['/contacto.html'], ['/contacto.html'], ['/ | Pone lang="en" y está en español'], ['/ | Se llama «Vite + React»']]);
  if (j.conAxe) assert.deepEqual([de('contraste').length, de('alt'), de('nombre')], [1, ['/ | la foto «no-esta.png»'], ['/ | un botón sin texto', '/contacto.html | la casilla «correo»']]);
  for (const tipo of ['pagina', 'pulsar', 'imagen', 'relleno', 'ancla', 'ancho', 'nada']) { const l = j.salen.filter((x) => x.tipo === tipo); assert.equal(l.filter((x) => x.foto && existsSync(join(destino, x.foto.archivo))).length, Math.min(3, l.length), `faltan fotos de ${tipo}`); } // de cada clase, tres como mucho
  const lista = await readFile(join(destino, 'para-tu-ia.txt'), 'utf8'), html = await readFile(pagina, 'utf8');
  assert.match(lista, /Selector: body>table\. Código: <table style="width:900px">/); assert.match(html, /Hay una clave secreta a la vista/);
  for (const t of [lista, html, JSON.stringify(j)]) assert.ok(!t.includes(CLAVE), 'la clave entera no sale en ningún sitio');
});

it('de una web que está bien no dice nada, aunque lleve cosas que lo parecen', async () => {
  const cabeza = (t) => `<!doctype html><html lang="es"><head>${CABEZA}<title>${t}</title><meta name="description" content="Pan de leña"><meta property="og:image" content="/foto.png"><link rel="icon" href="${FOTO}"></head><body style="font:18px/1.5 sans-serif">`;
  const { titulo, avisos, j } = await mira({
    'index.html': `${cabeza('Panadería')}<main><h1>Panadería</h1><nav><a href="/">Inicio</a> · <a href="index.html">Portada</a> · <a href="/horario.html">Horario</a> · <a href="#panes">Panes</a> · <a href="#" id="menu">Menú</a> · <a href="#" aria-current="page">1</a> · <a href="mailto:a@b.es">Escríbenos</a></nav>
<div style="height:0;overflow:hidden"><a href="/horario.html">Plegado</a></div><p>${FRASE}</p><p>En Java un int no puede ser null, y NaN sale al dividir cero entre cero: se explica en undefined, null y NaN.</p><h3>undefined behavior</h3><p>Kotlin tiene null safety</p><p>El valor null minimiza los avisos</p>
<img src="${FOTO}" alt="Un dibujo sin medidas" width="80" height="40"><img src="${FOTO}" alt="Más abajo" loading="lazy" width="80" height="40"><div style="overflow-x:auto" tabindex="0" role="region" aria-label="Precios"><table style="width:900px"><tr><td>Barra</td></tr></table></div><div style="width:calc(100% + 9px)">Se sale tan poco que no se nota</div>
<button onclick="document.querySelector('#dice').textContent = 'Encargado'">Encargar</button> <button aria-disabled="true">Agotado</button><p id="dice" role="status"></p><h2 id="panes">Panes</h2></main>
<script>document.querySelector('#menu').addEventListener('click', (e) => { e.preventDefault(); document.querySelector('#dice').textContent = 'El menú'; }); Promise.reject(new Error('The play() request was interrupted'));</script></body></html>`,
    'horario.html': `${cabeza('Horario')}<main><h1>Horario</h1><p>De lunes a sábado.</p><a href="/">Volver</a></main></body></html>`,
  }, { pulsa: true });
  assert.deepEqual([titulo, avisos, j.paginas.length], ['No he encontrado nada roto', [], 2], JSON.stringify(j.salen));
});

it('en una app que pinta todas las páginas desde la misma, encuentra la que no existe y no se lía con las demás', async () => {
  const { de, j } = await mira({ 'index.html': `<!doctype html><html lang="es"><head>${CABEZA}<title>Juegos</title><link rel="icon" href="${FOTO}"></head><body><div id="app"></div><script>
const HAY = { '/': 'Juegos', '/inicio': 'Juegos', '/juego/1': 'Zelda', '/juego/2': 'Mario', '/juego/3': 'Sonic' }, pinta = () => { const t = HAY[location.pathname] ?? '404: página no encontrada'; document.title = t; document.querySelector('#app').innerHTML = '<h1>' + t + '</h1>' + [...Object.keys(HAY), '/ofertas'].map((r) => '<a href="' + r + '">Ir a ' + r + '</a> ').join(''); };
addEventListener('click', (e) => { const a = e.target.closest('a'); if (a) { e.preventDefault(); history.pushState(null, '', a.href); pinta(); } }); pinta();</script></body></html>` });
  assert.deepEqual([...new Set(de('pagina').map((x) => x.replace(/^\S+ \| /, '')))], ['el enlace «Ir a /ofertas» | /ofertas lleva a una página que dice «404: página no encontrada»']);
  assert.deepEqual(j.paginas.map((x) => x.url).sort(), ['/', '/inicio', '/juego/1', '/juego/2'], 'de las que solo cambian en el número, con dos vale');
});

it('en una web publicada solo mira: no envía nada, no entra donde no debe y avisa si depende de tu ordenador', async () => {
  const pedidas = [], PAGINA = `<!doctype html><html lang="es"><head>${CABEZA}<meta name="robots" content="noindex"><title>Notas</title></head><body><h1>Notas</h1><p>${FRASE}</p><a href="/privado/a">Privado</a><a href="/cerrar-sesion">Cerrar sesión</a><a href="/falla">Falla</a><a href="http://localhost:5173/admin">Panel</a>
<button onclick="fetch('/borra', { method: 'POST' })">Borrar todo</button><form method="post" action="/enviar"><button>Enviar</button></form><script>fetch('http://localhost:9/api').catch(() => {});</script></body></html>`;
  const casa = createServer((q, r) => { pedidas.push(`${q.method} ${q.url}`); if (q.url === '/robots.txt') return r.writeHead(200, { 'content-type': 'text/plain' }).end('User-agent: *\nDisallow: /privado/'); r.writeHead(q.url === '/' ? 200 : 500, { 'content-type': 'text/html' }).end(q.url === '/' ? PAGINA : ''); });
  await new Promise((ok) => casa.listen(0, '127.0.0.1', ok));
  try {
    const destino = join(await mkdtemp(join(tmpdir(), 'testarudo-')), 'sale'); await vistazo({ donde: `http://127.0.0.1:${casa.address().port}/`, destino, avisa: () => {}, pulsa: true, publica: true });
    const j = JSON.parse(await readFile(join(destino, 'vistazo.json'), 'utf8')), de = (tipo) => j.salen.filter((x) => x.tipo === tipo).map((x) => [x.quien, x.dice].filter(Boolean).join(' | '));
    assert.deepEqual(pedidas.filter((x) => !x.startsWith('GET ') || /privado|sesion/.test(x)), [], 'nada enviado, ni páginas vetadas, ni la de salir');
    assert.deepEqual([de('local').sort(), de('pagina'), de('noindex').length, de('insegura').length, de('nada')], [['el enlace «Panel» | http://localhost:5173/admin', 'http://localhost:9/api'], ['el enlace «Falla» | /falla el servidor falla (500)'], 1, 1, []], 'lo que no ha podido enviar no es culpa suya');
  } finally { casa.close(); casa.closeAllConnections(); }
});

it('si no se puede abrir, dice por qué', async () => {
  const casa = createServer((q, r) => r.writeHead(403).end('Access denied')); await new Promise((ok) => casa.listen(0, '127.0.0.1', ok)); const suya = `http://127.0.0.1:${casa.address().port}/`, destino = await mkdtemp(join(tmpdir(), 'testarudo-'));
  await assert.rejects(vistazo({ donde: suya, destino, avisa: () => {} }), /no deja entrar a los programas automáticos \(contesta 403\)/);
  await new Promise((ok) => { casa.close(ok); casa.closeAllConnections(); });
  await assert.rejects(vistazo({ donde: suya, destino, avisa: () => {} }), /No se puede abrir http.*: no hay nada en marcha en esa dirección/);
});
