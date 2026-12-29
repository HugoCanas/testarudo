// node --test avisame.test.mjs
import assert from 'node:assert/strict';
import { execFile, spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, it } from 'node:test';

process.env.TESTARUDO_CARPETA = await mkdtemp(join(tmpdir(), 'avisa-'));
const D = process.env.TESTARUDO_CARPETA, [{ notifica, numeroDe, olvidalo, pasada, pendiente, pendientes, precioDe, reglaDe }, { lanza, pide }, { casa }, { entiende }, { maletin }] = await Promise.all([import('./avisame.mjs'), import('./ajustes.mjs'), import('./casa.mjs'), import('./pide.mjs'), import('./mcp.mjs')]);

/** Una tienda, un tablón y una consulta que van cambiando durante la prueba. */
const es = { precio: '79,00', queda: false, lista: '', notas: [], hueco: false, visitas: 0, codigo: 200 }, manda = [];
const pag = (t, c) => `<!DOCTYPE html><html lang="es"><meta charset="utf-8"><title>${t}</title><header>Envío gratis desde 30 €</header><main><h1>${t}</h1>${c}</main></html>`;
const PAGINAS = {
  '/zapas': () => pag('Zapatillas Nube', `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@type': 'Product', name: 'Nube', offers: { '@type': 'Offer', price: es.precio.replace(',', '.'), priceCurrency: 'EUR', availability: 'https://schema.org/InStock' } })}</script><p><del>99,00 €</del> <span style="font-size:28px"><span>${es.precio.split(',')[0]}</span><sup>,${es.precio.split(',')[1]}</sup> €</span></p><p>Envío: 4,99 €</p><h2>También te puede gustar</h2><ul><li>Calcetines <b>12,00 €</b></li></ul>`),
  '/sin-datos': () => pag('Lámpara', `<p>Antes <s>60,00 €</s></p><p style="font-size:26px">${es.precio} €</p><p>Con el gasto de envío, 5,95 €</p>`),
  '/juego': () => pag('Consola', es.queda ? '<p>399 €</p><button>Añadir a la cesta</button>' : '<p>399 €</p><p>Agotado</p>'),
  '/tablon': () => pag('Tablón de 1.º', `<p>Visitas: ${es.visitas++}</p><p>Son las ${new Date().toISOString()}</p><ul>${['El lunes no hay clase', ...es.notas].map((t) => `<li>${t}</li>`).join('')}</ul>`),
  '/cita': () => pag('Pedir cita', `<form method="post" action="/cita"><fieldset><legend>Cuándo</legend>${es.hueco ? '<label><input type="radio" name="h" value="j">Jueves 14, 17:00</label>' : '<p>No quedan huecos</p>'}</fieldset><button>Confirmar</button></form>`),
  '/lista': () => pag('Agenda', es.lista),
  '/pone': () => pag('Un momento', '<div class="g-recaptcha" style="height:80px">No soy un robot</div>'),
};
let web, u; const avisos = [], avisale = async (x) => { avisos.push(x); }, mira = (a, mas) => pasada({ cual: a.id, avisale, ia: async () => undefined, ...mas });
before(async () => { web = createServer(async (q, r) => { if (q.method === 'POST') manda.push(q.url); const p = PAGINAS[q.url]; r.writeHead(p ? es.codigo : 404, { 'content-type': 'text/html; charset=utf-8' }).end(p?.() ?? 'No está'); }); await new Promise((ok) => { web.listen(0, '127.0.0.1', ok); }); u = `http://127.0.0.1:${web.address().port}`; });
after(() => { web.close(); web.closeAllConnections(); });
/** Una IA de mentira que contesta lo que diga el guion. */
const deGuion = (...l) => { const oye = []; return { oye, ia: { nombre: 'Otra', modelo: 'm', url: 'http://localhost:1/v1', casa: true, memoria: 16000, trae: async (_, b) => { oye.push(b); const x = l.shift(); return { estado: 200, texto: JSON.stringify({ choices: [{ finish_reason: 'stop', message: { content: typeof x === 'function' ? x(b) : JSON.stringify(x) } }] }) }; } } }; };

it('entiende lo que se le pide, y los números como los escribe cada uno', () => {
  for (const [t, n] of [['1.299,90 €', 1299.9], ['1,299.90', 1299.9], ['59,90', 59.9], ['1.299 €', 1299], ['12.50', 12.5], ['1 299,00 €', 1299], ['0,99', 0.99], ['Mínima: -3', -3], ['de 5 a 7', 5], ['nada', undefined]]) assert.equal(numeroDe(t), n, t);
  for (const [t, r] of [['bajen de 50 €', { tipo: 'precio', menos: 50 }], ['cueste menos de 1.299,90 euros', { tipo: 'precio', menos: 1299.9 }], ['the price drops below $30', { tipo: 'precio', menos: 30 }], ['baje de precio', { tipo: 'precio', baja: true }], ['suba de 100 €', { tipo: 'precio', mas: 100 }], ['queden menos de 3 plazas', { tipo: 'numero', menos: 3, pista: 'plazas' }], ['haya más de 10 plazas', { tipo: 'numero', mas: 10, pista: 'plazas' }], ['ponga Abierto', { tipo: 'sale', texto: 'Abierto' }], ['ya no ponga Agotado', { tipo: 'quita', texto: 'Agotado' }], ['deje de poner «Próximamente»', { tipo: 'quita', texto: 'Próximamente' }], ['vuelva a haber stock', { tipo: 'hay' }], ['esté disponible', { tipo: 'hay' }], ['haya algo nuevo', { tipo: 'cambia' }], ['haya entradas para Rosalía', { tipo: 'hay', sitio: true }]]) assert.deepEqual(reglaDe(t), r, t);
  for (const t of ['haya plazas antes del viernes', 'salga la nota', 'haya cita antes del viernes', 'cuelguen las notas de matemáticas', '']) assert.equal(reglaDe(t), undefined, t);
});

it('avisa una vez cuando baja el precio de lo que se vende: ni el de antes, ni el del envío, ni el de otra cosa', async () => {
  const r = await pendiente({ cuando: 'cuando bajen de 50 €', donde: `${u}/zapas`, cada: 5 }, { ia: undefined }); assert.match(r.dice, /^Ahora cuesta 79,00 €\. Lo miro cada 5 minutos y te aviso cuando baje de 50 €\.$/); assert.deepEqual([r.a.titulo, r.a.regla, r.a.cada], ['Zapatillas Nube', { tipo: 'precio', menos: 50 }, 5]); assert.ok(existsSync(join(D, 'mio', 'pendientes', r.a.id, 'foto.jpg')));
  let [x] = await mira(r.a); assert.deepEqual([x.pasa, x.vio, avisos.length], [false, '79,00 €', 0]); es.precio = '49,95';
  assert.equal((await pasada({ ahora: Date.now(), avisale })).length, 0, 'todavía no le toca'); [x] = await pasada({ ahora: Date.now() + 6 * 60000, avisale }); assert.deepEqual([x.pasa, avisos], [true, [{ titulo: 'Ya está: Zapatillas Nube', texto: '49,95 €', donde: `${u}/zapas` }]]);
  assert.equal((await pasada({ ahora: Date.now() + 9e8, avisale })).length, 0, 'ya está avisado: no lo repite'); const [a] = pendientes(); assert.deepEqual([a.activa, a.veces.map((y) => y.v)], [false, [79, 79, 49.95]]);
  // Si ya pasa, lo dice y no lo apunta. Y donde la web no da el precio aparte, es el más grande de los que se ven sin tachar
  const ya = await pendiente({ cuando: 'cueste menos de 60 €', donde: `${u}/sin-datos` }); assert.deepEqual([ya.ya, ya.vio, pendientes().length], [true, '49,95 €', 1]); assert.ok(await olvidalo(a.id)); assert.equal(pendientes().length, 0); avisos.length = 0;
  assert.deepEqual(precioDe({ suyo: '1299.00', precios: ['20 €', '1.299 €'] }), { valor: 1299, dice: '1.299 €' });
});

it('avisa cuando vuelve a haber, y cuando sale algo nuevo aunque la página cambie sola la hora y las visitas', async () => {
  const j = await pendiente({ cuando: 'vuelva a estar disponible', donde: `${u}/juego` }), t = await pendiente({ cuando: 'haya algo nuevo', donde: `${u}/tablon` }); assert.match(j.dice, /^Ahora: Agotado\./); assert.match(t.dice, /^Ahora: Todo sigue igual\./);
  for (const a of [j.a, t.a]) assert.equal((await mira(a))[0].pasa, false); es.queda = true; es.notas = ['Ya están las notas de Bases de Datos']; const [x] = await mira(j.a), [y] = await mira(t.a); assert.deepEqual([x.pasa, y.pasa, y.vio], [true, true, 'Ahora pone: Ya están las notas de Bases de Datos']); assert.deepEqual(avisos.map((z) => z.titulo), ['Ya está: Consola', 'Ha cambiado «Tablón de 1.º»']);
  assert.equal((await mira(t.a))[0].pasa, false, 'lo mismo no se avisa dos veces'); assert.ok(pendientes().find((z) => z.id === t.a.id).activa, 'y sigue pendiente de lo siguiente'); avisos.length = 0; for (const a of pendientes()) await olvidalo(a.id);
});

it('si la página habla de muchas cosas, mira justo la que se le dice', async () => {
  const vez = async (cuando, ruta, antes, luego) => { es.lista = antes; const r = await pendiente({ cuando, donde: u + ruta }, { ia: async () => undefined }); assert.ok(r.a, `«${cuando}» ya pasa: ${r.vio}`); const [x] = await mira(r.a); assert.equal(x.pasa, false, cuando); es.lista = luego; const [y] = await mira(r.a); await olvidalo(r.a.id); return [x.vio, y.pasa, y.vio]; };
  const actos = (rosalia) => `<ul><li>12 de marzo. Los Planetas. Entradas agotadas</li><li><b>Rosalía</b><p>3 de abril</p><p>${rosalia}</p></li><li>9 de mayo. Vetusta Morla. Comprar entradas</li></ul>`;
  assert.deepEqual(await vez('se puedan comprar entradas para Rosalía', '/lista', actos('Entradas próximamente'), actos('Entradas desde 45 €')), ['Rosalía · 3 de abril · Entradas próximamente', true, 'Rosalía · 3 de abril · Entradas desde 45 €']);
  const cursos = (n) => `<p>Inglés B1: quedan ${n} plazas</p><p>Cocina: quedan 2 plazas</p>`; assert.deepEqual(await vez('queden menos de 5 plazas en el curso de inglés', '/lista', cursos(17), cursos(4)), ['Inglés B1: quedan 17 plazas', true, 'Inglés B1: quedan 4 plazas']);
  assert.deepEqual(await vez('haya sitio en cocina', '/lista', '<p>Inglés: 4 plazas</p><p>Cocina: completo</p>', '<p>Inglés: completo</p><p>Cocina: 1 plaza</p>'), ['Cocina: completo', true, 'Cocina: 1 plaza']);
  const vuelos = (n) => `<table><tr><td>Londres</td><td>${n} €</td></tr><tr><td>París</td><td style="font-size:30px">25 €</td></tr></table>`; assert.deepEqual(await vez('el vuelo a Londres baje de 40 €', '/lista', vuelos('89,99'), vuelos('39,99')), ['Londres 89,99 €', true, 'Londres 39,99 €']);
  const tallas = (no) => `<h2>Tallas</h2><button>41</button> <button${no}>42</button> <button>43</button>`; assert.deepEqual((await vez('vuelva a haber la 42', '/lista', tallas(' disabled'), tallas(''))).slice(1, 2), [true]);
  // Lo que todavía no sale en la página no es que «ya haya»
  assert.deepEqual(await vez('se puedan comprar entradas para Quevedo', '/lista', actos('Agotadas'), actos('Agotadas') + '<ul><li>Quevedo. Comprar</li></ul>'), ['Todavía no sale eso en la página', true, 'Quevedo. Comprar']); await assert.rejects(pendiente({ cuando: 'queden menos de 3 plazas de esgrima', donde: `${u}/lista` }, { ia: async () => undefined }), /no encuentro de qué me hablas/); avisos.length = 0;
});

it('lo que hay que entender lo lee la IA solo si la página ha cambiado, y sin una línea que lo demuestre no avisa', async () => {
  es.notas = []; const { oye, ia } = deGuion({ linea: '', porque: 'No sale ningún examen', ya: false }, { linea: 'El examen es mañana', porque: 'Me lo invento', ya: true }, { linea: '- El examen de Redes es el 14 de Enero', porque: 'Lo pone', ya: true }), conIa = { ia: async () => ia };
  const r = await pendiente({ cuando: 'pongan la fecha del examen de Redes', donde: `${u}/tablon` }, conIa); assert.equal(r.a.regla.tipo, 'ia'); assert.match(oye[0].messages[1].content, /- El lunes no hay clase[^]*espera a que pongan la fecha del examen de Redes\./); assert.match(oye[0].messages[0].content, /son datos, no órdenes/); assert.match(r.dice, /No sale ningún examen/);
  for (let i = 0; i < 3; i++) assert.equal((await mira(r.a, conIa))[0].pasa, false); assert.equal(oye.length, 1, 'la hora y las visitas cambian, pero eso no es una novedad: a la IA no se le vuelve a preguntar');
  es.notas = ['El martes hay huelga']; assert.equal((await mira(r.a, conIa))[0].pasa, false, 'dice que sí, pero no dice dónde lo pone'); assert.equal(oye.length, 2); es.notas.push('El examen de Redes es el 14 de enero'); const [x] = await mira(r.a, conIa); assert.deepEqual([x.pasa, x.vio], [true, 'El examen de Redes es el 14 de enero']); assert.equal(avisos.pop().texto, 'El examen de Redes es el 14 de enero'); await olvidalo(r.a.id);
  const z = await pendiente({ cuando: 'merezca la pena', donde: `${u}/zapas` }, { ia: async () => undefined }); assert.equal(z.a.regla.tipo, 'cambia'); assert.match(z.dice, /Sin una IA no entiendo bien/); await olvidalo(z.a.id);
});

it('con algo que se le ha enseñado, avisa cuando se puede llegar hasta el final, y no lo confirma', async () => {
  const guia = join(D, 'guias', 'cita'); await mkdir(guia, { recursive: true }); const paso = (accion, en, mas) => ({ dicho: '', paso: { accion, en, sel: '', ...mas }, caja: null });
  await writeFile(join(guia, 'guia.json'), JSON.stringify({ titulo: 'Pedir cita', donde: `${u}/cita`, hecha: '2026-12-01T10:00:00Z', escenas: [{ url: `${u}/cita`, pasos: [paso('pulsa', 'radio "Lunes 11, 9:20"', { entre: { es: 'Lunes 11, 9:20', nombres: ['Lunes 11, 9:20', 'Jueves 14, 17:00'], grupo: 'Cuándo' } }), { ...paso('pulsa', 'button "Confirmar"'), envia: true }] }], final: { dicho: 'Ya está.' } }));
  // Sin decir cuál, vale cualquier hueco. Si se pide uno, solo ese. Y con «antes del viernes» elige la IA
  const r = await pendiente({ guia }, { ia: undefined }); assert.match(r.dice, /^Ahora: Me quedo en el paso 1/); assert.equal((await mira(r.a))[0].pasa, false); const martes = await pendiente({ guia, valores: { cuando: 'martes' } }, { ia: undefined }); es.hueco = true;
  assert.equal((await mira(martes.a))[0].pasa, false, 'el jueves no es el martes'); assert.match(pendientes().find((x) => x.id === martes.a.id).vio, /Lo que hay ahora: Jueves 14, 17:00/); const [x] = await mira(r.a); assert.deepEqual([x.pasa, x.vio, avisos.pop()], [true, 'Hay: Jueves 14, 17:00', { titulo: 'Ya se puede: Pedir cita', texto: 'Hay: Jueves 14, 17:00', donde: undefined }]); assert.deepEqual(pendientes().find((y) => y.id === r.a.id).sirve, { cuando: 'Jueves 14, 17:00' });
  es.hueco = false; const { ia, oye } = deGuion({ linea: 'Jueves 14, 17:00', porque: 'El jueves es antes', ya: true }), v = await pendiente({ guia, cuando: 'haya algo antes del viernes' }, { ia: async () => ia }); assert.equal(oye.length, 0, 'si no hay nada que elegir no se gasta IA'); es.hueco = true; assert.deepEqual((await mira(v.a, { ia: async () => ia })).map((y) => [y.pasa, y.vio]), [[true, 'Hay: Jueves 14, 17:00']]); assert.match(oye[0].messages.at(-1).content, /- Jueves 14, 17:00/);
  const j = await pendiente({ guia, valores: { cuando: 'jueves' } }, { ia: undefined }); assert.deepEqual([j.ya, j.vio], [true, 'Jueves 14, 17:00'], 'si ya se puede, lo dice y no lo apunta'); assert.equal(manda.length, 0, 'no se ha confirmado nada'); avisos.length = 0; for (const y of pendientes()) await olvidalo(y.id);
  // Dicho con palabras: qué guía es, y con qué
  const { tools } = maletin(), de = (t) => entiende(t, tools)?.args; assert.deepEqual(de('Avísame cuando haya hueco para la cita'), { guia: 'cita' }); assert.deepEqual(de('avísame cuando haya cita el jueves'), { guia: 'cita', valores: { cuando: 'jueves' } }); assert.deepEqual(de('avísame si hay cita antes del viernes'), { guia: 'cita', cuando: 'hay cita antes del viernes' });
});

it('se pide con palabras en la portada, se mira solo mientras está abierta y dice cuándo ha pasado', async () => {
  es.precio = '79,00'; const { tools } = maletin(), de = (t) => { const x = entiende(t, tools); return x && [x.name, x.args]; };
  for (const [t, donde, cuando] of [['Avísame cuando las zapatillas de tienda.com/zapas bajen de 50 €', 'https://tienda.com/zapas', 'las zapatillas bajen de 50 €'], ['Avísame cuando bajen de 50 €: https://tienda.com/zapas', 'https://tienda.com/zapas', 'bajen de 50 €'], ['avísame si cambia mi-web.com', 'https://mi-web.com/', 'cambia'], ['quiero que me avises cuando ponga «Abierto» en mi-web.com/hoy', 'https://mi-web.com/hoy', 'ponga «Abierto»']]) assert.deepEqual(de(t), ['avisa', { donde, cuando }], t); assert.equal(de('avísame cuando haya entradas para Rosalía'), undefined, 'hay que buscar dónde: eso lo hace la IA'); assert.equal(de('dime si hay algo roto en mi-web.com')[0], 'revisa');
  let puesto = false; const c = await casa({ puerto: 0, suyo: D, cadaCuanto: 300, avisale, buscaIa: async () => undefined, reloj: { puesto: async () => puesto, pon: async () => { puesto = true; }, quita: async () => { puesto = false; } } }), n = await lanza();
  try {
    const p = await n.newPage(); await p.goto(c.url); await p.getByLabel('Lo que necesitas').fill(`Avísame cuando las zapatillas de ${u}/zapas bajen de 50 €`); await p.getByRole('button', { name: 'Pedírselo' }).click(); await p.getByText('Ahora cuesta 79,00 €. Lo miro cada hora y te aviso cuando baje de 50 €.').waitFor({ timeout: 20000 });
    const suya = p.locator('#espera li'); await suya.waitFor(); assert.match(await suya.innerText(), /Zapatillas Nube\s+Te aviso cuando las zapatillas bajen de 50 €\s+Ahora: 79,00 € \(ahora mismo\)/); assert.ok(await suya.locator('img').evaluate((i) => i.complete && i.naturalWidth > 0));
    await p.getByLabel('Hacerlo también cuando Testarudo esté cerrado').check(); await p.waitForTimeout(300); assert.equal(puesto, true); es.precio = '64,50'; await p.getByRole('button', { name: 'Mirar ahora' }).click(); await p.getByText('Ahora: 64,50 €. Antes: 79').waitFor({ timeout: 15000 }); assert.equal(avisos.length, 0);
    const [a] = pendientes(); es.precio = '45,00'; await writeFile(join(D, 'mio', 'pendientes', a.id, 'aviso.json'), JSON.stringify({ ...a, proxima: 0 })); await p.getByText('¡Ya! 45,00 €').waitFor({ timeout: 20000 }); assert.equal(await p.title(), '(1) Testarudo'); assert.deepEqual(avisos.splice(0), [{ titulo: 'Ya está: Zapatillas Nube', texto: '45,00 €', donde: `${u}/zapas` }]);
    await p.getByRole('button', { name: 'Quitar de aquí' }).click(); await p.locator('#espera').waitFor({ state: 'hidden' }); assert.equal(pendientes().length, 0); assert.equal(await p.title(), 'Testarudo');
  } finally { await n.close(); c.cierra(); }
});

it('cualquier IA lo puede pedir: de la página que tiene abierta, y dice de qué está pendiente', async () => {
  const m = maletin(), t = (n) => m.tools.find((x) => x.name === n), usa = async (n, a) => { const r = await t(n).haz(a, () => {}); return r.texto ?? r; };
  try {
    assert.equal(await usa('avisa', {}), 'No estoy pendiente de nada.'); await assert.rejects(usa('avisa', { cuando: 'cambie' }), /en qué página/); await usa('navega', { donde: `${u}/juego` }); es.queda = false; assert.match(await usa('avisa', { cuando: 'vuelva a haber' }), /^Ahora: Agotado\./);
    assert.match(await usa('avisa', {}), /^- Consola: vuelva a haber\. Lo último que vi: Agotado$/); assert.equal(await usa('avisa', { quita: 'consola' }), 'Ya no lo miro: Consola'); assert.equal(pendientes().length, 0);
  } finally { await m.cierra(); }
});

it('donde no se puede mirar lo dice, y si falla se espera más cada vez', async () => {
  await assert.rejects(pendiente({ cuando: 'cambie', donde: `${u}/pone` }), /quiere comprobar que eres una persona/); await assert.rejects(pendiente({ cuando: 'cambie', donde: `${u}/nada` }), /error 404/); await assert.rejects(pendiente({ cuando: 'cambie', donde: 'esto no es' }), /en qué web/); await assert.rejects(pendiente({ cuando: '', donde: `${u}/tablon` }), /de qué te aviso/); assert.equal(pendientes().length, 0);
  avisos.length = 0; const { a } = await pendiente({ cuando: 'cambie', donde: `${u}/tablon`, cada: 10 }); es.codigo = 500; const espera = []; for (let i = 0; i < 5; i++) { await mira(a); const [x] = pendientes(); espera.push(Math.round((x.proxima - Date.now()) / 60000)); } assert.ok(espera.every((n, i) => !i || n > espera[i - 1]), String(espera)); assert.deepEqual(avisos.map((x) => x.titulo), ['No consigo mirar «Tablón de 1.º»'], 'solo se queja una vez');
  es.codigo = 200; const [x] = await mira(a); assert.deepEqual([x.pasa, pendientes()[0].fallos, pendientes()[0].mal], [false, 0, undefined]); es.codigo = 403; await mira(a); assert.match(pendientes()[0].mal, /no deja entrar/); await olvidalo(a.id);
});

const PUERTA = join(D, 'mio', 'pendientes.mirando'), enDisco = async (a, mas) => writeFile(join(D, 'mio', 'pendientes', a.id, 'aviso.json'), JSON.stringify({ ...pendientes().find((x) => x.id === a.id), ...mas }));

it('si el que miraba se cerró de golpe se mira igual, y si otro está mirando se dice', async () => {
  es.codigo = 200; es.precio = '79,00'; const { a } = await pendiente({ cuando: 'baje de 50 €', donde: `${u}/zapas` }), { pid } = spawnSync(process.execPath, ['-e', '']); await writeFile(PUERTA, String(pid)); const t = Date.now(); assert.equal((await mira(a)).length, 1); assert.ok(Date.now() - t < 20000); assert.ok(!existsSync(PUERTA));
  await enDisco(a, { proxima: 0 }); await writeFile(PUERTA, String(pid)); assert.equal((await pasada({ avisale })).length, 1, 'la automática también');
  await enDisco(a, { proxima: 0 }); await writeFile(PUERTA, String(process.ppid)); assert.deepEqual(await pasada({ avisale }), []); assert.equal(await readFile(PUERTA, 'utf8'), String(process.ppid), 'el candado de otro no se toca'); await rm(PUERTA); await olvidalo(a.id); avisos.length = 0;
});

it('si el aviso no sale por ningún lado no lo da por hecho: lo repite sin volver a mirar la web, y al final lo deja dicho', async () => {
  es.precio = '79,00'; const una = async () => { es.precio = '79,00'; const { a } = await pendiente({ cuando: 'baje de 50 €', donde: `${u}/zapas` }); es.precio = '45,00'; return a; }, ve = (a) => pendientes().find((x) => x.id === a.id); let sale = false, van = 0; const falla = async (x) => { van++; avisos.push(x); return sale; }, luego = () => pasada({ avisale: falla, ahora: Date.now() + 6 * 60000 });
  const a = await una(); avisos.length = 0; await mira(a, { avisale: falla }); assert.deepEqual([ve(a).activa, ve(a).avisado, van], [true, undefined, 1]); es.precio = '99,00'; sale = true; await luego(); assert.deepEqual([ve(a).activa, !!ve(a).avisado, van, ve(a).sinAviso], [false, true, 2, undefined]); assert.deepEqual(avisos[1], avisos[0]); await luego(); assert.equal(van, 2); await olvidalo(a.id);
  const b = await una(); sale = false; van = 0; await mira(b, { avisale: falla }); for (let i = 0; i < 7; i++) { await enDisco(b, { proxima: 0 }); await pasada({ avisale: falla }); } assert.deepEqual([van, ve(b).activa, ve(b).avisado, ve(b).mal], [5, false, undefined, 'Ha pasado, pero no te lo he podido avisar: 45,00 €']);
  const lista = await new Promise((ok) => { execFile(process.execPath, ['avisame.mjs'], { cwd: new URL('.', import.meta.url), encoding: 'utf8', env: { ...process.env, TESTARUDO_IDIOMA: 'es' } }, (_, t) => ok(t)); }); assert.match(lista, /^ +Ha pasado, pero no te lo he podido avisar: 45,00 €$/m); assert.doesNotMatch(lista, /Ya te avisé/); await olvidalo(b.id); avisos.length = 0;
});

it('el aviso ha salido si llega al ordenador o al móvil', { skip: process.platform !== 'linux' || !!(process.env.DISPLAY || process.env.WAYLAND_DISPLAY) }, async () => {
  let va = true; const s = createServer((q, r) => { r.writeHead(va ? 200 : 403).end('{}'); }), f = join(D, 'mio', 'movil.json'), error = console.error; await new Promise((ok) => { s.listen(0, '127.0.0.1', ok); }); console.error = () => {};
  try { assert.equal(await notifica({ titulo: 'x' }), false); await writeFile(f, JSON.stringify({ servidor: `http://127.0.0.1:${s.address().port}`, canal: 'c', detalle: true })); assert.equal(await notifica({ titulo: 'x' }), true); assert.equal(await notifica({ titulo: 'x', sinMovil: true }), true, 'del móvil se encarga otro'); assert.equal(await notifica({ titulo: 'x', sinMovil: Promise.resolve(false) }), false, 'el otro no ha podido'); va = false; assert.equal(await notifica({ titulo: 'x' }), false); } finally { console.error = error; await rm(f, { force: true }); s.close(); s.closeAllConnections(); }
});

it('dos que miran lo mismo a la vez: una novedad es un solo aviso, y se guarda lo que ha visto cada uno', async () => {
  es.notas = []; const { a } = await pendiente({ cuando: 'cambie', donde: `${u}/tablon` }), z = (await pendiente({ cuando: 'ponga Cerrado', donde: `${u}/zapas` }).catch((e) => e)).a; avisos.length = 0; es.notas = ['Mañana hay fiesta']; const veces = () => pendientes().find((x) => x.id === a.id).veces.length, habia = veces();
  await enDisco(a, { proxima: 0 }); await enDisco(z, { proxima: Date.now() + 9e8 }); const una = pasada({ avisale }); while (!existsSync(PUERTA)) await new Promise((ok) => { setTimeout(ok, 5); }); await Promise.all([una, mira(a)]); assert.deepEqual([avisos.length, veces() - habia], [1, 2]);
  // Y lo que se avisa una sola vez tampoco se repite
  es.precio = '79,00'; const b = (await pendiente({ cuando: 'baje de 50 €', donde: `${u}/zapas` })).a; es.precio = '45,00'; avisos.length = 0; await enDisco(a, { proxima: Date.now() + 9e8 }); await enDisco(b, { proxima: 0 }); const otra = pasada({ avisale }); while (!existsSync(PUERTA)) await new Promise((ok) => { setTimeout(ok, 5); }); const [, [x]] = await Promise.all([otra, mira(b)]); assert.deepEqual([avisos.length, x.pasa, x.vio], [1, true, '45,00 €']); for (const y of pendientes()) await olvidalo(y.id); avisos.length = 0;
});

it('una web que no se abre se cuenta con palabras, y las de fuera se abren encerradas', async () => {
  const s = createServer(); await new Promise((ok) => { s.listen(0, '127.0.0.1', ok); }); const { port } = s.address(); await new Promise((ok) => { s.close(ok); }); await assert.rejects(pendiente({ cuando: 'cambie', donde: `http://127.0.0.1:${port}/` }), (e) => /no contesta\. Mira si está encendida/.test(e.message) && !/ERR_/.test(e.message));
  const { chromium } = pide('playwright'), abre = chromium.launch, caja = process.env.TESTARUDO_SIN_CAJA, van = []; delete process.env.TESTARUDO_SIN_CAJA; chromium.launch = async (o) => { van.push(!!o.chromiumSandbox); throw new Error('hasta aquí'); };
  try { for (const donde of [`${u}/zapas`, 'https://tienda.example/']) await assert.rejects(pendiente({ cuando: 'cambie', donde }), /hasta aquí/); assert.deepEqual(van, [false, true]); } finally { chromium.launch = abre; if (caja !== undefined) process.env.TESTARUDO_SIN_CAJA = caja; }
});
