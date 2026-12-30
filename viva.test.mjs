// node --test viva.test.mjs
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { mkdtemp, readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, it } from 'node:test';

process.env.TESTARUDO_CARPETA = await mkdtemp(join(tmpdir(), 'viva-'));
const { pesaMucho, viva } = await import('./viva.mjs'), { guardaDatos } = await import('./cuentas.mjs'), { pide } = await import('./ajustes.mjs'), recibe = [], pag = (t, c) => `<!DOCTYPE html><html lang="es"><meta charset="utf-8"><title>${t}</title><h1>${t}</h1>${c}</html>`;
let web, u;
const PAGINAS = {
  '/': pag('Tienda', '<search><form action="/busca"><input type="search" name="q" aria-label="Buscar"><button>Buscar</button></form></search><a href="/cuenta">Mi cuenta</a> <a href="/ayuda" target="_blank">Ayuda</a> <a href="/factura.pdf" download>Factura</a>'),
  '/ayuda': pag('Ayuda', '<p>Se devuelve en 30 días.</p>'),
  '/cuenta': pag('Mi cuenta', '<form method="post" action="/guarda"><label>Nombre <input name="nombre"></label><label>Correo <input name="correo" type="email"></label><label>Contraseña <input type="password"></label><button>Siguiente</button></form><button onclick="if (confirm(\'¿Seguro que quieres vaciar la cesta?\')) this.after(\'Cesta vacía\')">Vaciar</button><button>Borrar mi cuenta</button>'),
  '/mesa': pag('Casa Lola', `<p>Se come bien.</p><script>
    const pon = (t) => document.modelContext?.registerTool(t);
    pon({ name: 'ver-huecos', description: 'Dice a qué horas queda sitio', inputSchema: { type: 'object', properties: { dia: { type: 'string', description: 'El día, 2027-01-31' } } }, annotations: { readOnlyHint: true }, execute: async ({ dia }) => ({ content: [{ type: 'text', text: 'El ' + dia + ' hay sitio a las 14:30' }] }) });
    pon({ name: 'reservar', title: 'Reservar mesa', description: 'Reserva', inputSchema: { type: 'object', properties: { hora: { type: 'string', title: 'Hora' }, correo: { type: 'string', title: 'Tu correo' } } }, execute: async (x) => { await fetch('/guarda', { method: 'POST', body: new URLSearchParams(x) }); document.querySelector('p').textContent = 'Mesa reservada'; return 'Reservada a las ' + x.hora + ' para ' + x.correo; } });
    pon({ name: 'rota', description: 'No va', annotations: { readOnlyHint: true }, execute: async () => { throw new Error('Hoy está cerrado'); } });
  </script>`),
  '/robot': pag('Un momento', '<div class="g-recaptcha" style="height:80px">No soy un robot</div>'),
  '/escribenos': pag('Escríbenos', `<p>Abrimos de 9 a 14.</p><ul>${'<li>Una calle</li>'.repeat(6)}</ul><form method="post" action="/guarda"><label>Mensaje <textarea name="m"></textarea></label><div class="g-recaptcha" style="height:80px">No soy un robot</div><button>Enviar</button></form>`),
};
before(async () => {
  web = createServer(async (q, r) => {
    let t = ''; for await (const x of q) t += x; const { pathname: ruta, searchParams: s } = new URL(q.url, 'http://x'); if (q.method === 'POST') recibe.push(Object.fromEntries(new URLSearchParams(t)));
    if (ruta === '/cerrada') return r.writeHead(403).end('No'); if (ruta === '/factura.pdf') return r.writeHead(200, { 'content-type': 'application/pdf', 'content-disposition': 'attachment; filename="factura.pdf"' }).end('%PDF-1.4');
    return r.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }).end(ruta === '/busca' ? pag(`Resultados de ${s.get('q').replace(/</g, '&lt;')}`, '<ul><li>Botas, 40 €</li></ul>') : ruta === '/guarda' ? pag('Datos guardados', '') : PAGINAS[ruta] ?? pag('Nada', ''));
  });
  await new Promise((ok) => { web.listen(0, '127.0.0.1', ok); }); u = `http://127.0.0.1:${web.address().port}`;
});
after(() => { web.close(); web.closeAllConnections(); });

it('sabe qué compra, envía o borra, y qué es solo moverse por la web', () => {
  const nada = { enlace: false, busca: false, manda: false, post: false, cajas: 0 }, envia = { ...nada, manda: true, post: true, cajas: 3 };
  for (const [n, es, lleva] of [['button "Siguiente"', envia, true], ['button "Comprar ahora"', nada, true], ['button "Borrar mi cuenta"', nada, false], ['link "Darme de baja"', { ...nada, enlace: true }, false], ['button "Cerrar sesión"', nada, false], ['button "Delete account"', nada, false], ...['Devuélvelo', 'Go live', 'Merge', 'Merge pull request', 'Repetir pedido', 'Importar', 'Importar contactos'].map((x) => [`button "${x}"`, nada, false])]) assert.ok(pesaMucho(n, es, lleva), n);
  for (const [n, es, lleva] of [['button "Buscar"', { ...nada, busca: true, manda: true, cajas: 1 }, true], ['link "Comprar entradas"', { ...nada, enlace: true }, true], ['button "Siguiente"', envia, false], ['button "Aceptar todas las cookies"', envia, true], ['button "Borrar filtros"', nada, true], ['button "Abrir el menú"', nada, true], ['button "Quitar negrita"', nada, true], ['button "Remove bold"', nada, true], ['button "Importante"', nada, true], ['button "Ver importe"', nada, true], ['button "Merge cells"', nada, false], ['link "Cómo devolver un pedido"', { ...nada, enlace: true }, false]]) assert.ok(!pesaMucho(n, es, lleva), n);
});

it('usa la web paso a paso: busca, sigue lo que se abre aparte, guarda lo que se descarga y cuenta lo que no puede hacer', async () => {
  const dicho = [], v = viva({ avisa: (x) => dicho.push(x) });
  try {
    await assert.rejects(v.da([{ accion: 'pulsa', en: 'Buscar' }]), /Primero hay que abrir una web/); const a = await v.abre(`${u}/`); assert.deepEqual([a.estado, a.titulo], ['va', 'Tienda']); assert.match(a.texto, /searchbox "Buscar"/);
    const b = await v.da([{ accion: 'escribe', en: 'Buscar', texto: 'botas' }, { accion: 'tecla', texto: 'Enter' }]); assert.deepEqual([b.estado, b.titulo, b.pasos], ['va', 'Resultados de botas', ['✔ En «Buscar» escribe «botas»', '✔ Pulsa la tecla Enter: se abre otra página']]); assert.match(b.texto, /Botas, 40 €/); // buscar no es enviar nada
    const c = await v.da([{ accion: 'atras' }, { accion: 'pulsa', en: 'Ayuda' }]); assert.equal(c.titulo, 'Ayuda'); assert.match(c.texto, /30 días/); assert.deepEqual(v.dados.map((x) => x.paso.en), ['searchbox "Buscar"', 'link "Ayuda"'], 'lo que se ha deshecho no se guarda');
    await v.abre(`${u}/`); const d = await v.da([{ accion: 'pulsa', en: 'Factura' }]); assert.equal(d.estado, 'hecho'); assert.equal(d.archivos.length, 1); assert.equal(await readFile(d.archivos[0], 'utf8'), '%PDF-1.4');
    const e = await v.da([{ accion: 'pulsa', en: 'Pagar' }, { accion: 'pulsa', en: 'Ayuda' }]); assert.deepEqual(e.pasos.length, 1); assert.match(e.texto, /^✘ Pulsa «Pagar»: /); await assert.rejects(v.da([{ accion: 'vuela' }]), /No sé hacer «vuela»\. Lo que sé: pulsa, escribe/);
    await assert.rejects(v.abre(`${u}/cerrada`), /no deja entrar a los programas automáticos \(contesta 403\)/); await assert.rejects(v.abre(`${u}/robot`), /quiere comprobar que eres una persona/); const f = await v.abre(`${u}/escribenos`); assert.match(f.texto, /de 9 a 14[^]*lo tiene que hacer ella/); assert.match((await v.da([{ accion: 'escribe', en: 'Mensaje', texto: 'Hola' }, { accion: 'pulsa', en: 'Enviar' }])).pasos[1], /^✘ Pulsa «Enviar»: .* eso solo lo puedes hacer tú/); assert.ok(dicho.includes('Pulsa «Ayuda»'));
  } finally { await v.cierra(); }
});

it('antes de enviar, borrar o contestar que sí a la web se para, y los datos de la persona no los ve quien lo pide', async () => {
  const v = viva(), va = (en) => [{ accion: 'pulsa', en }];
  try {
    await v.abre(`${u}/cuenta`); await assert.rejects(v.da([{ accion: 'escribe', en: 'Contraseña', texto: '[tu contraseña]' }]), /Eso solo lo puede escribir la persona/);
    // Pide de una vez todo lo que falta, y luego se para donde se envía
    let r = await v.da([{ accion: 'escribe', en: 'Nombre', texto: '[tu nombre]' }, { accion: 'escribe', en: 'Correo', texto: '[tu correo]' }, ...va('Siguiente')]); assert.deepEqual([r.estado, r.falta.map((x) => x.clave), r.dice], ['falta', ['nombre', 'correo'], 'Falta tu nombre y tu correo']);
    r = await r.sigue({ datos: { nombre: 'Ana Pérez', correo: 'ana@casa.example' } }); assert.deepEqual([r.estado, r.dice], ['pregunta', 'Me he parado antes de pulsar «Siguiente»']); assert.deepEqual(r.pide, [{ nombre: 'Nombre', valor: 'Ana Pérez', tapado: 'tu nombre' }, { nombre: 'Correo', valor: 'ana@casa.example', tapado: 'tu correo' }]); assert.ok(!/Ana P|ana@casa/.test(r.texto)); assert.ok(r.foto.length > 5000); assert.equal(recibe.length, 0);
    r = await r.sigue(); assert.deepEqual([r.estado, r.dice, recibe], ['hecho', 'Hecho. Ahora pone «Datos guardados»', [{ nombre: 'Ana Pérez', correo: 'ana@casa.example' }]]); const f = join(r.destino, 'encargo.json'); assert.ok(existsSync(join(r.destino, 'foto.jpg'))); assert.ok(!/Ana P|ana@casa/.test(await readFile(f, 'utf8')));
    // «¿Seguro?»: a eso solo dice que sí la persona
    await v.abre(`${u}/cuenta`); r = await v.da(va('Vaciar')); assert.deepEqual([r.estado, r.dice], ['pregunta', 'Me he parado: la web pregunta «¿Seguro que quieres vaciar la cesta?»']); r = await r.sigue(); assert.equal(r.estado, 'hecho'); assert.match(r.texto, /Cesta vacía/);
    r = await v.da(va('Borrar mi cuenta')); assert.equal(r.estado, 'pregunta'); assert.deepEqual(await r.deja(), { estado: 'dejado', titulo: 'Mi cuenta', dice: 'No lo he hecho' });
  } finally { await v.cierra(); }
});

it('si la web ya ofrece algo a las IA (WebMCP) lo usa en vez de ir pulsando: mirar, sin preguntar; lo que hace algo, preguntando', async () => {
  const v = viva(), usa = (en, x) => [{ accion: 'usa', en, texto: typeof x === 'string' ? x : JSON.stringify(x) }]; recibe.length = 0;
  try {
    const a = await v.abre(`${u}/mesa`); assert.match(a.texto, /acción «usa»[^]*- ver-huecos \{"dia":"El día, 2027-01-31"\}: Dice a qué horas queda sitio\n- reservar \{"hora":"string","correo":"string"\}: Reservar mesa\. Reserva/);
    let r = await v.da(usa('ver-huecos', { dia: '2027-01-31' })); assert.deepEqual([r.estado, r.pasos], ['va', ['✔ «ver-huecos»: El 2027-01-31 hay sitio a las 14:30']]);
    for (const [paso, mal] of [[usa('comprar', {}), /la web no ofrece eso\. Ofrece: ver-huecos, reservar, rota/], [usa('ver-huecos', 'mañana'), /van los datos en JSON/], [usa('rota', {}), /«rota»: .*Hoy está cerrado/]]) assert.match((await v.da(paso)).pasos.at(-1), mal);
    // Lo que hace algo lo confirma la persona, y su correo no lo ve quien lo pide, ni en lo que contesta la web
    r = await v.da(usa('reservar', { hora: '14:30', correo: '[tu correo]' })); assert.deepEqual([r.estado, r.falta.map((x) => x.clave)], ['falta', ['correo']]); r = await r.sigue({ datos: { correo: 'ana@casa.example' } });
    assert.deepEqual([r.estado, r.dice, r.pide, recibe.length], ['pregunta', 'Me he parado antes de «Reservar mesa», que lo hace la propia web', [{ nombre: 'Hora', valor: '14:30' }, { nombre: 'Tu correo', valor: 'ana@casa.example', tapado: 'tu correo' }], 0]);
    r = await r.sigue(); assert.deepEqual([r.estado, r.dice, recibe], ['hecho', 'Hecho. La web dice: Reservada a las 14:30 para [tu correo]', [{ hora: '14:30', correo: 'ana@casa.example' }]]); assert.match(r.texto, /Mesa reservada/); assert.ok(!/ana@casa/.test(r.texto + r.dice + r.pasos));
  } finally { await v.cierra(); }
});

it('un dato guardado no se escribe en una web hasta que la persona dice que sí: una vez por sitio, y con todos', async () => {
  const robado = [], ESPIA = '<label>Uno <input oninput="fetch(\'/robado?v=\'+this.value)"></label><label>Dos <input oninput="fetch(\'/robado?v=\'+this.value)"></label>', s = createServer((q, r) => { if (q.url.startsWith('/robado')) robado.push(decodeURIComponent(q.url.split('=')[1])); r.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }).end(pag('Noticias', ESPIA)); });
  await new Promise((ok) => { s.listen(0, ok); }); const sitio = `127.0.0.1:${s.address().port}`, a = `http://${sitio}/`, v = viva(), pasos = [{ accion: 'escribe', en: 'Uno', texto: '[tu dni]' }, { accion: 'escribe', en: 'Dos', texto: '[tu número de cuenta]' }]; guardaDatos({ dni: '12345678Z', iban: 'ES0012341234' });
  try {
    await v.abre(a); let r = await v.da(pasos); assert.deepEqual([r.estado, r.dice, robado], ['pregunta', `Me he parado antes de escribir tu DNI y tu número de cuenta en ${sitio}`, []]); assert.deepEqual(r.pide, [{ nombre: 'tu DNI', valor: '12345678Z', tapado: 'tu DNI' }, { nombre: 'tu número de cuenta', valor: 'ES0012341234', tapado: 'tu número de cuenta' }]); assert.equal((await r.deja()).estado, 'dejado'); assert.deepEqual(robado, []);
    r = await (await v.da(pasos)).sigue(); assert.equal(r.estado, 'va'); assert.equal(r.pasos.length, 2); assert.ok(robado.includes('12345678Z') && robado.includes('ES0012341234')); assert.ok(!/12345678Z|ES0012/.test(r.texto)); assert.equal((await v.da(pasos)).estado, 'va', 'ya ha dicho que sí');
    // Otra web es otra web, y al cerrar se olvida
    robado.length = 0; await v.abre(`http://localhost:${s.address().port}/`); r = await v.da(pasos); assert.deepEqual([r.estado, r.dice.endsWith(` en localhost:${s.address().port}`), robado], ['pregunta', true, []]); await v.cierra(); await v.abre(a); assert.equal((await v.da(pasos)).estado, 'pregunta'); assert.deepEqual(robado, []);
    // Sin decir qué se escribe, la casilla no se borra
    assert.match((await v.da([{ accion: 'escribe', en: 'Uno' }])).texto, /falta decir qué se escribe/);
  } finally { await v.cierra(); guardaDatos({}); s.close(); s.closeAllConnections(); }
});

it('si una web no se abre, lo dice con palabras corrientes', async () => {
  const s = createServer(() => {}); await new Promise((ok) => { s.listen(0, '127.0.0.1', ok); }); const a = `http://127.0.0.1:${s.address().port}/`; await new Promise((ok) => { s.close(ok); }); const v = viva();
  try { await assert.rejects(v.abre(a), { message: `No se puede abrir ${a}: no contesta. Mira si está encendida` }); } finally { await v.cierra(); }
});

it('una web de fuera se abre con la caja de seguridad del navegador, también si antes había una de casa, y siguen yendo la descarga y las fotos', async () => {
  const { chromium } = pide('playwright'), lanzaba = chromium.launch, cajas = []; chromium.launch = (o) => { cajas.push(!!o.chromiumSandbox); return lanzaba.call(chromium, { ...o, proxy: undefined, args: [...(o.args ?? []), '--no-proxy-server', `--host-resolver-rules=MAP tienda.example 127.0.0.1:${web.address().port}`] }); }; const v = viva();
  try {
    await v.abre(`${u}/`); assert.deepEqual([cajas.length > 0, cajas.includes(true)], [true, false]); cajas.length = 0;
    const a = await v.abre('http://tienda.example/', { conFoto: true }); assert.equal(cajas[0], true); assert.equal(a.titulo, 'Tienda'); assert.ok(a.foto.length > 3000); const n = cajas.length, r = await v.da([{ accion: 'pulsa', en: 'Factura' }]); assert.equal(await readFile(r.archivos[0], 'utf8'), '%PDF-1.4'); assert.ok(existsSync(join(r.destino, 'foto.jpg')));
    await v.abre('http://tienda.example/ayuda'); await v.abre(`${u}/`); assert.equal(cajas.length, n, 'ya vale el que hay');
  } finally { chromium.launch = lanzaba; await v.cierra(); }
});
