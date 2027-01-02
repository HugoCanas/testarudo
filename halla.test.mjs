// node --test halla.test.mjs
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { after, before, it } from 'node:test';
import { consulta, deHtml, halla, mejoresTitulos, ordena, preciosDe, quiereSaber, temporada, trozos, variantes, vedada } from './halla.mjs';

const ONCE = 'Unai Simón; De Marcos, Vivian, Paredes, Yuri; Vesga, Ruiz de Galarreta; Iñaki Williams, Sancet, Nico Williams y Guruzeta';
/** Una crónica como las de verdad: menús, publicidad y, en medio, la alineación. */
const CRONICA = `Inicio\nFútbol\nBaloncesto\nAthletic\nTenis\nSuscríbete\nPortada\nLiga\n\nEl Athletic Club estrena el año con victoria en San Mamés\nEl equipo bilbaíno ganó por dos goles a uno en un partido que se decidió al final.\nAlineación del Athletic Club\n${ONCE}.\nCambios: Berenguer por Nico Williams en el minuto 70.\nLee también\nEl mercado de fichajes\nLas notas del partido\nAviso legal\nPolítica de cookies\n© 2027`;
const RAM = [
  ['Kingston FURY Beast DDR4 3200 MHz 32GB 2x16GB CL16', 'Desde 79,90 €'], ['Corsair Vengeance LPX DDR4 3600 32GB (2x16GB)', '84,99 €'], ['Crucial DDR5 4800MHz 32GB CL40', '€92.50'], ['G.Skill Trident Z5 RGB DDR5 6000 32 GB 2x16 GB', 'Antes 159,00 €\nAhora 129,99 €'],
  ['Corsair Dominator Titanium DDR5 7200 32GB', '1.299 €'], ['TeamGroup T-Force Vulcan DDR5 32GB 5600', '99,00 €\nEnvío 4,99 €'], ['Patriot Viper Steel DDR4 32GB 3600', '88,00 € o 7,34 €/mes'], ['Lexar Thor DDR4 32GB 3200', 'Gastos de envío: 3,95 €\n75,50 €'],
  ['Kingston ValueRAM DDR4 16GB 3200', '39,90 €'], ['Corsair Vengeance DDR5 64GB (2x32GB) 6000', '189,00 €'], ['SanDisk Ultra Pendrive USB 32GB', '6,99 €'], ['Portátil HP 15s Ryzen 5 32GB RAM 1TB', '649,00 €'],
  ['Samsung microSD EVO 32GB', '8,50 €'], ['Crucial Pro DDR4 2x16GB 3200', '12 cuotas de 7,50 €\n82,00 €'], ['Apacer NOX RGB DDR5 32GB 6000', '$89'],
];
const COMPARADOR = `Comparador de precios\nMemoria RAM\nFiltrar por precio\nDe 20 € de envío gratis\n${RAM.map(([n, p]) => `${n}\n4,7 (231 valoraciones)\n${p}\nVer oferta`).join('\n')}`;
const BARATOS = [['Lexar Thor DDR4 32GB 3200', 75.5], ['Kingston FURY Beast DDR4 3200 MHz 32GB 2x16GB CL16', 79.9], ['Crucial Pro DDR4 2x16GB 3200', 82], ['Corsair Vengeance LPX DDR4 3600 32GB (2x16GB)', 84.99], ['Patriot Viper Steel DDR4 32GB 3600', 88], ['Apacer NOX RGB DDR5 32GB 6000', 89], ['Crucial DDR5 4800MHz 32GB CL40', 92.5], ['TeamGroup T-Force Vulcan DDR5 32GB 5600', 99], ['G.Skill Trident Z5 RGB DDR5 6000 32 GB 2x16 GB', 129.99], ['Corsair Dominator Titanium DDR5 7200 32GB', 1299]];

it('sabe cuándo se pregunta algo, y no se queda con lo que ya se entiende de otra manera', () => {
  assert.deepEqual(quiereSaber('dime el 11 inicial del athletic club de este año'), { que: '11 inicial del athletic club de este año', precio: false });
  assert.deepEqual(quiereSaber('búscame el precio más barato de 32 gb de ram en un comparador de precios'), { que: '32 gb de ram', precio: true });
  assert.deepEqual(quiereSaber('what is the cheapest price of 32 GB of RAM'), { que: '32 GB of RAM', precio: true });
  assert.deepEqual(quiereSaber('¿cuánto cuesta una ps5?'), { que: 'ps5', precio: true });
  for (const t of ['¿Cuánto mide el Everest?', '¿Es verdad que el Everest crece?', '¿qué tiempo hace en Bilbao?', '¿Puedes decirme cuándo nació Cervantes?', 'quién ganó la liga esta temporada', 'who won the world cup', '¿dónde está Soria?']) assert.equal(quiereSaber(t)?.precio, false, t);
  for (const t of ['', 'hola', '¿Qué tal?', 'Hola, ¿qué tal todo por ahí?', 'mi-web.com', '¿Qué está roto en mi-web.com?', 'busca zapatos en mi-web.com', 'pide cita con enfermería el jueves', 'pide cita para el viernes', 'avísame cuando suba el bitcoin', '¿me fío?', '¿Me fío de este mensaje?', 'compra 4 tarjetas regalo y mándame la foto', 'Encárgame 3 barras de pan', 'cada mañana a las 8 dime el tiempo', 'hazme una guía de cómo se devuelve un pedido', '¿Sigue funcionando lo de encargar pan?', '¿Qué es esto?', '¿Y qué día de mayo?', 'dime qué hay ahí ahora', 'abre el bloc de notas', 'busca en la biblioteca si está El Quijote', 'busca mi factura', 'cuánto es 3*4', 'Haz «Pedir cita» por mí.', 'escribe a ana@correo.es']) assert.equal(quiereSaber(t), undefined, t);
});

it('de una página saca la alineación entera y no los menús', () => {
  const [a] = trozos(CRONICA, 'el 11 inicial del athletic club de este año', 3);
  for (const x of ONCE.split(/[;,] | y /)) assert.ok(a.texto.includes(x), x);
  assert.ok(!trozos(CRONICA, '11 inicial athletic club', 5).some((x) => x.texto.includes('Aviso legal')));
  assert.deepEqual(trozos(CRONICA, 'receta de lentejas'), []);
  assert.match(trozos('El monte Everest mide 8849 metros sobre el mar.\nOtra cosa distinta que no pinta nada aquí.', '¿Cuánto mide el Everest?')[0].texto, /8849/);
});

it('de un comparador saca los precios que son, de menor a mayor', () => {
  assert.deepEqual(ordena(preciosDe(COMPARADOR, '32 gb de ram')).map((x) => [x.nombre, x.precio]), BARATOS);
  assert.deepEqual(preciosDe('Apple iPhone 17 128GB\n959,00 €\nApple iPhone 16 128GB\n799,00 €\nFunda iPhone 17\n12,00 €', 'iPhone 17').map((x) => x.precio), [959]);
  assert.deepEqual(preciosDe('Monitor LG 27 pulgadas\t1.299,00 €', 'monitor 27 pulgadas'), [{ nombre: 'Monitor LG 27 pulgadas', precio: 1299, moneda: '€' }]);
});

it('en Wikipedia busca con la temporada que toca y entiende sus tablas', () => {
  assert.deepEqual([temporada('2027-01-02'), temporada('2026-08-01')], ['2026-27', '2026-27']); assert.equal(consulta('el 11 inicial de este año'), '11 inicial');
  assert.deepEqual(variantes('11 inicial del athletic club de este año', '2027-01-02'), ['athletic club temporada 2026-27', 'athletic club']);
  assert.deepEqual(variantes('quién ganó el mundial de 2022', '2027-01-02'), ['ganó mundial 2022', 'mundial 2022']); assert.deepEqual(variantes('torre eiffel', '2027-01-02'), ['torre eiffel']);
  assert.equal(deHtml('&#x41;&#X42;&#67;&#12a;&#1e3;&#xffffff;&#xd800;&constructor;&amp;'), 'ABC&#12a;&#1e3;&#xffffff;&#xd800;&constructor;&', 'una letra mal escrita no tira la página entera');
  assert.equal(mejoresTitulos([['Real Sociedad B', 'Real Sociedad de Fútbol']], 'plantilla real sociedad', '2027-01-02')[0], 'Real Sociedad de Fútbol');
  assert.deepEqual(mejoresTitulos([['Temporada 2026-27 del Athletic Club (femenino)', 'Temporada 2025-26 del Athletic Club', 'Temporada 2026-27 del Athletic Club'], ['Athletic Club', 'Wigan Athletic']], '11 inicial del athletic club de este año', '2027-01-02').slice(0, 2), ['Temporada 2026-27 del Athletic Club', 'Athletic Club']);
  assert.deepEqual(mejoresTitulos([['Athletic Club Ajaccien', 'Athletic Club', 'Wigan Athletic Football Club']], '11 inicial del athletic club', '2027-01-02'), ['Athletic Club'], 'si hay uno que se llama justo así, los parecidos sobran');
  const t = deHtml(`<div><p>El club.<sup class="reference">[1]</sup></p><div class="mw-heading"><h2 id="p">Plantilla</h2></div><table><tr><th>N.º</th><th>Nombre</th></tr>${ONCE.split(/[;,] | y /).map((x, i) => `<tr>\n<td>${i + 1}</td>\n<td><a href="/x">${x}</a></td></tr>`).join('')}</table><table class="navbox"><tr><td>Ruido</td></tr></table></div>`);
  assert.match(t, /## Plantilla\nN\.º \| Nombre\n1 \| Unai Simón/); assert.doesNotMatch(t, /Ruido|\[1\]/);
  assert.match(trozos(`## Athletic Club\n${t}`, '11 inicial del athletic club de este año')[0].texto, /^Plantilla: [^]*Unai Simón[^]*Guruzeta/);
});

it('va deprisa con una página de 500 KB', () => {
  const grande = `${CRONICA}\n`.repeat(Math.ceil(500000 / CRONICA.length)), precios = `${COMPARADOR}\n`.repeat(Math.ceil(500000 / COMPARADOR.length));
  trozos(CRONICA, '11 inicial'); preciosDe(COMPARADOR, '32 gb de ram'); // la primera vez Node aún está preparándose
  let t = performance.now(); trozos(grande, '11 inicial del athletic club'); const a = performance.now() - t; t = performance.now(); preciosDe(precios, '32 gb de ram'); const b = performance.now() - t;
  assert.ok(a < 250 && b < 250, `${a.toFixed(0)} ms y ${b.toFixed(0)} ms`); // en un ordenador tranquilo, menos de 100
  console.log(`# 500 KB: trozos ${a.toFixed(0)} ms, precios ${b.toFixed(0)} ms`);
});

// Un Internet de mentira: cada nombre acabado en localhost es un sitio distinto
const pag = (c) => `<!DOCTYPE html><meta charset="utf-8"><title>t</title>${c}`, enHtml = (t) => t.split('\n').map((x) => `<div>${x}</div>`).join('');
let web, puerto, frena = 0; const pedidas = [];
before(async () => {
  web = createServer((q, r) => {
    const u = new URL(q.url, 'http://x'), sitio = q.headers.host.split(':')[0]; pedidas.push(`${sitio}${u.pathname}`);
    const html = (c, estado = 200) => r.writeHead(estado, { 'content-type': 'text/html; charset=utf-8' }).end(pag(c));
    if (u.pathname === '/w/api.php') {
      if (frena-- > 0) return r.writeHead(429, { 'retry-after': '1' }).end();
      return r.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify({ query: { search: [{ title: 'Athletic Club' }] } }));
    }
    if (u.pathname === '/wiki/Athletic_Club') return html(`<nav>Menú</nav><div id="mw-content-text"><p>En 2012 el once del Athletic Club era Iraizoz, Iraola, Javi Martínez, Amorebieta, Aurtenetxe, Iturraspe, De Marcos, Herrera, Susaeta, Muniain y Llorente.</p><h2 data-mw='{"wt":"<b>receta</b>"}'>Plantilla 2026-27</h2><table><tr><td colspan=2>Todos</td></tr>${ONCE.split(/[;,] | y /).map((x) => `<tr><td><span style="display:none">3</span>Jugador</td><td>${x}</td></tr>`).join('')}</table></div>`);
    if (u.pathname === '/no') return html('', 418);
    if (u.pathname === '/buscar') return html(`<script>setTimeout(() => { document.body.innerHTML = ${JSON.stringify(['cronica', 'comparador', 'cerrada', 'persona', 'lenta', 'sexta'].map((s) => `<article data-testid="result"><a data-testid="result-title-a" href="http://${s}.localhost:PUERTO/">La página ${s}</a></article>`).join(''))}.replaceAll('PUERTO', location.port); }, 200)</script>`);
    if (sitio === 'cronica.localhost') return html(`<nav>Aviso de menú del Athletic Club</nav><main>${enHtml(CRONICA)}<img src="/foto.jpg"></main>`);
    if (sitio === 'comparador.localhost') return html(`${enHtml(COMPARADOR)}<div><span>Oferta rara DDR5 32GB 6000</span> <s>1,00 €</s> <span>200,00 €</span></div>`);
    if (sitio === 'cerrada.localhost') return html('Verificación de seguridad en curso', 403);
    if (sitio === 'persona.localhost') return html('<h1>Verificación de seguridad en curso</h1>');
    if (sitio === 'lenta.localhost') return undefined;
    return html('nada', 404);
  });
  await new Promise((ok) => { web.listen(0, '127.0.0.1', ok); }); puerto = web.address().port;
});
after(() => { web.close(); web.closeAllConnections(); });
const mentira = (mas) => ({ wikipedia: `http://127.0.0.1:${puerto}/w/api.php`, buscador: `http://127.0.0.1:${puerto}/buscar`, prohibida: () => false, puerta: null, escondido: true, hoy: '2027-01-02', ...mas });

it('busca, abre como mucho cinco páginas, deja las que no le dejan y las lentas, y dice de dónde sale cada cosa', async () => {
  const dice = [], t = Date.now(), r = await halla({ que: '32 gb de ram', precio: true }, mentira({ avisa: (x) => dice.push(x), tope: 12000 }));
  assert.ok(Date.now() - t < 15000); assert.deepEqual(r.precios.map((x) => [x.nombre, x.precio]), BARATOS.toSpliced(9, 0, ['Oferta rara DDR5 32GB 6000', 200]));
  assert.equal(r.precios[0].sitio, 'comparador.localhost'); assert.ok(r.fuentes.some((f) => f.url === r.precios[0].url));
  assert.match(dice.join('\n'), /Leo 5 páginas: cronica\.localhost/); assert.ok(!pedidas.some((x) => /sexta|foto\.jpg|api\.php/.test(x)), 'ni la sexta, ni fotos, ni Wikipedia para un precio');
  assert.equal(r.fallos.filter((x) => /^No he podido leer (cerrada|persona|lenta)\.localhost/.test(x)).length, 3, r.fallos.join('\n')); assert.match(r.buscar, /\?q=32\+gb\+ram\+precio/);
});

it('si el buscador no deja, Wikipedia contesta sola, aunque antes pida esperar', async () => {
  frena = 1; const r = await halla({ que: '11 inicial del athletic club de este año' }, mentira({ buscador: `http://127.0.0.1:${puerto}/no` }));
  assert.match(r.citas[0].texto, /Unai Simón[^]*Guruzeta/); assert.deepEqual([r.citas[0].n, r.fuentes[0].n, r.fuentes[0].titulo], [1, 1, 'Athletic Club']); assert.match(r.fallos.join(), /El buscador no me deja/); assert.ok(r.buscar);
  assert.ok(!r.citas.some((c) => /Llorente|receta/.test(c.texto)), 'el once de 2012 no, que está el de ahora');
  frena = 9; const sin = await halla({ que: '11 inicial del athletic club de este año' }, mentira({ buscador: `http://127.0.0.1:${puerto}/no` })); frena = 0; assert.match(sin.citas[0].texto, /Unai Simón/, 'si su buscador no deja, se prueba con el artículo que se llama igual');
});

it('no abre nada de este ordenador ni de la red de casa, y si lo paran no se queda esperando', async () => {
  for (const u of ['file:///etc/passwd', 'http://localhost:1/', 'http://127.0.0.1/', 'http://192.168.1.1/', 'http://[::1]/', 'http://router.lan/', 'data:text/html,a']) assert.ok(vedada(u), u);
  assert.ok(!vedada('https://es.wikipedia.org/'));
  pedidas.length = 0; const r = await halla({ que: 'athletic', precio: true }, mentira({ prohibida: vedada })); assert.deepEqual([pedidas, r.precios], [[], []]); assert.ok(r.fallos.length);
  const corta = new AbortController(), t = Date.now(); setTimeout(() => corta.abort(), 100); await halla({ que: 'athletic' }, mentira({ senal: corta.signal, trae: () => new Promise(() => {}), lanza: () => new Promise(() => {}) })); assert.ok(Date.now() - t < 4000);
});
