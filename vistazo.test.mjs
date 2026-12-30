// node --test vistazo.test.mjs
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdir, mkdtemp, readdir, readFile, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, it as prueba } from 'node:test';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { pide } from './ajustes.mjs';
import { secretos } from './codigo.mjs';
import { sirve } from './manos-web.mjs';
import { aQuien, claveDe, deCasa, direccionDe, enDatos, resumen, revisa, sonVarias, vetos, vistazo } from './vistazo.mjs';

const van = [], it = (...a) => van.push(a); // se apuntan aquí y al final se hacen de dos en dos, que casi todo es esperar al navegador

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

it('se fija también en lo que cansa: faltas, modo oscuro, el teclado, el dedo, lo que salta y a quién avisa', async () => {
  const { titulo, rotas, de, j } = await mira({ 'index.html': `<!doctype html><html lang="es"><head>${CABEZA}<title>Tienda</title><meta name="description" content="x"><meta property="og:image" content="/f.png"><link rel="icon" href="${FOTO}">
<style>body{font:18px/1.5 sans-serif}*{outline:none}.nota{color:#222}@media(prefers-color-scheme:dark){body{background:#111;color:#eee}}.x{font-size:9px;padding:0;margin:0;width:14px;height:14px;border:0}</style></head><body><h1>Tienda</h1><div id="hueco"></div><p>${FRASE.repeat(12)}</p><p>Escribe tu direccion y te la llevamos tambien el sabado. INFORMACION. Escribe a info@direccion.es o mira <code>accion</code>.</p><p class="nota">Una nota que en oscuro no se ve</p>
<a href="#a" id="a">Uno</a> <a href="#b" id="b">Dos</a> <a href="#c" id="c">Tres</a> <span><button class="x">a</button><button class="x">b</button></span><footer>© 2019-2021 Tienda</footer>
<script>for (const x of ['ga', 'fb']) fetch('/rastro-' + x).catch(() => {}); setTimeout(() => { document.querySelector('#hueco').style.height = '450px'; }, 150);</script></body></html>` }, { avisado: (u) => /rastro-ga/.test(u) ? 'Google Analytics' : /rastro-fb/.test(u) ? 'Facebook' : undefined });
  assert.deepEqual(['https://region1.google-analytics.com/g/collect?v=2&gcs=G111', 'https://www.google-analytics.com/g/collect?v=2&gcs=G100', 'https://www.googletagmanager.com/gtag/js?id=G-1', 'https://www.facebook.com/tr/?id=1&ev=PageView', 'https://www.facebook.com/mi-tienda', 'https://www.clarity.ms/tag/abc'].map(aQuien), ['Google Analytics', undefined, undefined, 'Facebook', undefined, 'Microsoft Clarity']);
  assert.deepEqual([titulo, rotas], ['No he encontrado nada roto', 0], JSON.stringify(j.salen)); assert.deepEqual(de('faltas'), ['/ | «direccion» | se escribe «dirección»', '/ | «tambien» | se escribe «también»', '/ | «sabado» | se escribe «sábado»']);
  assert.deepEqual([de('rastrea'), de('viejo')], [['/ | Google Analytics, Facebook'], ['/ | Pone 2021']]); assert.match(de('salta')[0], /se mueve bastante/);
  if (j.conAxe) { assert.match(de('oscuro').join(), /Una nota que en oscuro no se ve.*se lee a 1,/); assert.equal(de('contraste').length, 0); assert.match(de('dedo').join(), /mide 14x14 px/); } assert.match(de('foco')[0], /el enlace «Uno» \| y otros 4 de los 5 primeros/);
});

it('se acuerda de la otra vez: dice qué se ha arreglado y qué es nuevo, y se lo da en datos a otro programa', async () => {
  const d = await mkdtemp(join(tmpdir(), 'testarudo-')), web = join(d, 'mi-web'), carpetas = join(d, 'vistazos'), pon = (t) => writeFile(join(web, 'index.html'), `<!doctype html><html lang="es"><head>${CABEZA}<title>Tienda</title><meta name="description" content="x"><meta property="og:image" content="/f.png"><link rel="icon" href="${FOTO}"></head><body style="font:18px sans-serif"><h1>Tienda</h1><p>${FRASE}</p>${t}</body></html>`);
  await mkdir(join(carpetas, 'mi-web-2026-01-02-10-00'), { recursive: true }); await mkdir(web); await pon('<a href="/no.html">Rebajas</a>');
  const antes = await vistazo({ donde: (await (async () => { const s = await sirve(web); van.casa = s; return `http://127.0.0.1:${s.address().port}/`; })()), nombre: 'mi-web', destino: join(carpetas, 'mi-web-2026-01-02-10-00'), copia: true, avisa: () => {} }); van.casa.close(); van.casa.closeAllConnections();
  assert.deepEqual([antes.rotas, antes.nuevas, antes.arregladas], [1, 0, 0]); await pon('<p>Precio: undefined €</p>');
  const r = await revisa(web, { carpetas, avisa: () => {} }), datos = await enDatos(r.destino), html = await readFile(r.pagina, 'utf8');
  assert.deepEqual([r.rotas, r.nuevas, r.arregladas], [1, 1, 1]); assert.match(html, /1 cosa arreglada y 1 cosa nueva/); assert.match(html, /Se leen cosas que no tendrían que salir <span class="estado duda">Nuevo/); assert.match(html, /<h2>Arreglado desde (el|las) [^]*El enlace «Rebajas»: \/no\.html no existe/);
  assert.deepEqual([datos.arreglado.map((x) => x.tipo), datos.avisos.map((x) => [x.tipo, x.roto, x.sitios[0].quien, x.sitios[0].nuevo])], [['pagina'], [['relleno', true, '«Precio: undefined €»', true]]]);
  assert.match(resumen({ ...datos, nombre: '<b>x' }), /^## &#60;b&#62;x: Hay 1 cosa rota\n\n<details open><summary><b>✘ Se leen cosas/);
});

it('si la otra vez se miró en el otro idioma, lo de siempre no sale como nuevo, y lo arreglado se cuenta en el de ahora', async () => {
  const d = await mkdtemp(join(tmpdir(), 'idiomas-')), web = join(d, 'mi-web'), pon = (t) => writeFile(join(web, 'index.html'), `<!doctype html><html lang="es"><head><meta charset="utf-8"><title>Vite App</title></head><body style="font:18px sans-serif"><h1>Tienda</h1><p>${FRASE}</p><button class="x"></button><p style="color:#bbb">Casi no se lee</p><ul><div>Mal puesto</div></ul><div style="width:1500px">Ancha</div>
<form action="#"><h2>Escríbenos</h2><label>Correo <input type="email" name="c"></label><button>Mandar</button></form><img src="no.png" width="90" height="90"><button onclick="noHay()">Pagar</button><footer>© 2019 Tienda</footer><script>otraCosa.sale()</script>${t}</body></html>`);
  await mkdir(web); await pon('<a href="/no.html">Rebajas</a>'); const mira = async (idioma) => { const { stdout } = await promisify(execFile)(process.execPath, [fileURLToPath(new URL('vistazo.mjs', import.meta.url)), web, '--json', `--idioma=${idioma}`], { env: { ...process.env, TESTARUDO_CARPETA: d }, maxBuffer: 1e8 }), datos = JSON.parse(stdout), f = join(datos.pagina, '..', 'vistazo.json'), j = JSON.parse(await readFile(f, 'utf8')); return { f, j, nuevas: j.salen.filter((x) => x.nuevo).map((x) => `${x.tipo} ${x.quien} ${x.dice}`) }; };
  const a = await mira('en'); assert.ok(new Set(a.j.salen.map((x) => x.tipo)).size > 9, [...new Set(a.j.salen.map((x) => x.tipo))].join()); assert.match(JSON.stringify(a.j.salen), /The link “Rebajas”/i);
  // Una memoria de antes no decía en qué idioma estaba, ni la regla de axe
  await writeFile(a.f, JSON.stringify({ ...a.j, idioma: undefined, salen: a.j.salen.map(({ otro, regla, ...x }) => x) })); const b = await mira('es'); assert.deepEqual([b.nuevas, b.j.antes.arreglado], [[], []]);
  await pon('<p>Precio: undefined €</p>'); const c = await mira('en'); assert.deepEqual(c.nuevas.map((x) => x.split(' ')[0]), ['relleno']); assert.equal(c.j.antes.arreglado.length, 1); assert.match(c.j.antes.arreglado[0].quien, /^the link “Rebajas”$/i); assert.doesNotMatch(c.j.antes.arreglado[0].dice, /no existe/);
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
<button onclick="fetch('/borra', { method: 'POST' })">Borrar todo</button><form method="post" action="/enviar"><button>Enviar</button></form><script>for (const x of ['localhost:9/api', 'localhost.:9/a', 'datos.localhost:9/b', '0.0.0.0:9/c', '[::1]:9/d']) fetch('http://' + x).catch(() => {});</script></body></html>`;
  const casa = createServer((q, r) => { pedidas.push(`${q.method} ${q.url}`); if (q.url === '/robots.txt') return r.writeHead(200, { 'content-type': 'text/plain' }).end('User-agent: *\nDisallow: /privado/'); r.writeHead(q.url === '/' ? 200 : 500, { 'content-type': 'text/html' }).end(q.url === '/' ? PAGINA : ''); });
  await new Promise((ok) => casa.listen(0, '127.0.0.1', ok));
  try {
    const destino = join(await mkdtemp(join(tmpdir(), 'testarudo-')), 'sale'); await vistazo({ donde: `http://127.0.0.1:${casa.address().port}/`, destino, avisa: () => {}, pulsa: true, publica: true });
    const j = JSON.parse(await readFile(join(destino, 'vistazo.json'), 'utf8')), de = (tipo) => j.salen.filter((x) => x.tipo === tipo).map((x) => [x.quien, x.dice].filter(Boolean).join(' | '));
    assert.deepEqual(pedidas.filter((x) => !x.startsWith('GET ') || /privado|sesion/.test(x)), [], 'nada enviado, ni páginas vetadas, ni la de salir');
    assert.deepEqual([de('local').sort(), de('pagina'), de('noindex').length, de('insegura').length, de('nada')], [['el enlace «Panel» | http://localhost:5173/admin', 'http://0.0.0.0:9/c', 'http://[::1]:9/d', 'http://datos.localhost:9/b', 'http://localhost.:9/a', 'http://localhost:9/api'], ['el enlace «Falla» | /falla el servidor falla (500)'], 1, 1, []], 'lo que no ha podido enviar no es culpa suya');
  } finally { casa.close(); casa.closeAllConnections(); }
});

it('si no se puede abrir, dice por qué', async () => {
  const casa = createServer((q, r) => r.writeHead(403).end('Access denied')); await new Promise((ok) => casa.listen(0, '127.0.0.1', ok)); const suya = `http://127.0.0.1:${casa.address().port}/`, destino = await mkdtemp(join(tmpdir(), 'testarudo-'));
  await assert.rejects(vistazo({ donde: suya, destino, avisa: () => {} }), /no deja entrar a los programas automáticos \(contesta 403\)/);
  await new Promise((ok) => { casa.close(ok); casa.closeAllConnections(); });
  await assert.rejects(vistazo({ donde: suya, destino, avisa: () => {} }), /No se puede abrir http.*: no hay nada en marcha en esa dirección/);
});

/** Una web con muchas páginas y botones. `quien` son los que han pedido algo: el que mira las páginas y el que pulsa los botones. */
async function grande(f) {
  const pedidas = []; let n = 0; const s = createServer((q, r) => { pedidas.push(q.headers['x-pasada'] ? 'pulsa' : 'mira'); setTimeout(() => r.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }).end(`<!doctype html><html lang="es"><head>${CABEZA}<title>Grande</title></head><body><h1>Página</h1><p>${FRASE}</p>${Array.from({ length: 14 }, () => `<a href="/p${n++}x">p</a> `).join('')}${Array.from({ length: 12 }, (_, i) => `<button>Botón ${'abcdefghijkl'[i]}</button>`).join('')}</body></html>`), 150); });
  await new Promise((ok) => { s.listen(0, '127.0.0.1', ok); }); try { await f(`http://127.0.0.1:${s.address().port}/`, pedidas); } finally { s.close(); s.closeAllConnections(); }
}
for (const [cuando, tope, quien, cuantas] of [['va por las páginas', 15, 'mira', 8], ['pulsa los botones', 1, 'pulsa', 6]]) it(`si se cancela mientras ${cuando}, no pide nada más ni deja el informe a medias`, () => grande(async (donde, pedidas) => {
  const carpetas = await mkdtemp(join(tmpdir(), 'cancela-')), senal = new AbortController(), acaba = revisa(donde, { tope, avisa: () => {}, carpetas, senal: senal.signal }).then(() => 'entera', (e) => e.message);
  while (pedidas.filter((x) => x === quien).length < cuantas) await new Promise((ok) => { setTimeout(ok, 20); }); senal.abort(); await new Promise((ok) => { setTimeout(ok, 300); }); const van = pedidas.length;
  assert.equal(await Promise.race([acaba, new Promise((ok) => { setTimeout(() => ok('sigue'), 8000); })]), 'Parado.'); await new Promise((ok) => { setTimeout(ok, 3000); }); assert.equal(pedidas.length, van); assert.deepEqual(await readdir(carpetas), []);
}));
it('una web de fuera se abre con la caja de seguridad del navegador, y salen sus fotos', async () => {
  const s = createServer((q, r) => r.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }).end(`<!doctype html><html lang="es"><head>${CABEZA}<title>Tienda</title></head><body><h1>Tienda</h1><p>${FRASE}</p></body></html>`)); await new Promise((ok) => { s.listen(0, '127.0.0.1', ok); });
  const { chromium } = pide('playwright'), lanzaba = chromium.launch, cajas = [], destino = await mkdtemp(join(tmpdir(), 'fuera-')); chromium.launch = (o) => { const fuera = !!o.chromiumSandbox; if (fuera) cajas.push(fuera); return lanzaba.call(chromium, { ...o, ...(o.args && { proxy: undefined, args: [...o.args, '--no-proxy-server', `--host-resolver-rules=MAP tienda.example 127.0.0.1:${s.address().port}`] }) }); };
  try { await vistazo({ donde: 'http://tienda.example/', destino, avisa: () => {} }); assert.ok(cajas.length > 0); for (const f of ['pc.jpg', 'movil.jpg']) assert.ok((await readFile(join(destino, f))).length > 3000); } finally { chromium.launch = lanzaba; s.close(); s.closeAllConnections(); }
});

it('sabe qué direcciones son de este ordenador, se escriban como se escriban, y no confunde las que se le parecen', () => {
  for (const x of ['localhost', 'localhost.', 'LOCALHOST:5173', 'mi-web.localhost', 'mi-web.localhost.', '127.0.0.1', '127.0.0.1.', '127.1', '127.8.8.8', '0.0.0.0', '0', '[::1]', '[::]', '[0:0:0:0:0:0:0:1]', '[::ffff:127.0.0.1]']) assert.equal(deCasa(`http://${x}/`), true, x);
  for (const x of ['localhost.top', 'milocalhost', 'localhost.com.', '127.0.0.1.pagos.top', '128.0.0.1', '192.168.1.1', '10.0.0.1', '[::2]', '[::ffff:8.8.8.8]', '[fd00::1]', 'mi-web.com']) assert.equal(deCasa(`http://${x}/`), false, x);
  assert.deepEqual(['mi-web.localhost:3000/a', '0.0.0.0:3000', 'localhost.top'].map(direccionDe), ['http://mi-web.localhost:3000/a', 'http://0.0.0.0:3000/', 'https://localhost.top/']);
});

describe('Vistazo', { concurrency: 2 }, () => { for (const x of van) prueba(...x); });
