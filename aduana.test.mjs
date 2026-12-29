// La aduana: un nombre de fuera que lleva a casa no se abre, ni a la primera, ni redirigido, ni si la segunda vez lleva a otro sitio.
import assert from 'node:assert/strict';
import { createSocket } from 'node:dgram';
import { createServer } from 'node:http';
import { connect } from 'node:net';
import { join } from 'node:path';
import { after, test } from 'node:test';
import { aduana, deQuien, llegaA, porOtro } from './aduana.mjs';
import { aparte, lanza, tira } from './ajustes.mjs';
import { enTexto, entra, mefio, paraFuera } from './mefio.mjs';

const D = aparte('aduana-prueba'); after(() => tira(D));
const abre = async (f) => { const s = createServer(f); await new Promise((ok) => { s.listen(0, '127.0.0.1', ok); }); return s; }, cierra = (s) => { s.close(); s.closeAllConnections(); }, h = (t, c) => `<!doctype html><html lang="es"><meta charset="utf-8"><title>${t}</title><h1>${t}</h1>${c}</html>`;

test('sabe de quién es cada dirección de números, se escriba como se escriba', () => {
  for (const [es, l] of Object.entries({ casa: ['192.168.1.1', '10.0.0.4', '172.31.255.1', '169.254.169.254', '100.100.100.200', '224.0.0.251', 'fd00::1', 'fc12::1', 'fe80::1%eth0', '[fe80::1]', '::ffff:192.168.1.1', '::ffff:a00:4', '64:ff9b::c0a8:101', '2002:c0a8:101::1'], propia: ['127.0.0.1', '127.8.8.8', '::1', '[::1]', '::ffff:127.0.0.1', '64:ff9b::7f00:1'], nada: ['0.0.0.0', '::'] })) for (const x of l) assert.equal(deQuien(x), es, x);
  for (const x of ['8.8.8.8', '172.64.1.1', '172.15.0.1', '192.169.1.1', '100.63.0.1', '100.128.0.1', '2606:4700::1111', '::ffff:8.8.8.8', '64:ff9b::808:808', '2002:808:808::1', 'example.com', '198.18.0.7']) assert.equal(deQuien(x), undefined, x); // con 198.18 contestan algunos programas para navegar por otro sitio: no es la casa de nadie
});

test('llama a la dirección que se ha mirado, sin volver a buscar el nombre', async () => {
  const s = await abre((q, r) => r.end('hola')); try { for (const ips of [['127.0.0.1'], ['::1', '127.0.0.1']]) { const x = llegaA({ ips, puerto: s.address().port }); await new Promise((ok, no) => { x.once('connect', ok).once('error', no); }); assert.equal(x.remoteAddress, '127.0.0.1'); x.destroy(); } } finally { cierra(s); }
});

test('sabe si el ordenador sale a Internet por otro', async () => {
  const reg = (x) => `\r\nHKEY_CURRENT_USER\\Software\\Microsoft\\Windows\\CurrentVersion\\Internet Settings\r\n    ${x}\r\n`;
  for (const [sistema, dice, es] of [['win32', reg('ProxyEnable    REG_DWORD    0x1'), true], ['win32', reg('ProxyEnable    REG_DWORD    0x0\r\n    ProxyServer    REG_SZ    10.0.0.1:80'), false], ['win32', reg('AutoConfigURL    REG_SZ    http://empresa/proxy.pac'), true], ['darwin', '<dictionary> {\n  HTTPEnable : 0\n  HTTPSEnable : 1\n}', true], ['darwin', '<dictionary> {\n  HTTPEnable : 0\n}', false], ['linux', "'none'\n", false], ['linux', "'manual'\n", true], ['linux', '', false]]) assert.equal(await porOtro(sistema, async () => dice), es, `${sistema}: ${dice}`);
});

test('un nombre de fuera que lleva a casa no se abre: ni a la primera, ni redirigido, ni desde dentro de una página, ni si cambia a mitad', async () => {
  const pedidas = [], web = await abre((q, r) => { pedidas.push(`${q.headers.host}${q.url}`); if (q.url === '/va') return r.writeHead(302, { location: 'http://router.top/reinicia' }).end(); if (q.url === '/img') return r.writeHead(302, { location: 'http://nas.top/foto' }).end();
    r.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }).end(h('Tienda', '<p>Todo muy barato</p><img src="/img"><img src="http://anuncios.top/a.gif"><script>fetch("http://cambia.top/lee").catch(() => {}); new WebSocket("ws://camara.top/ve"); new WebSocket("ws://chat.top/habla");</script>')); });
  const llamadas = []; web.on('upgrade', (q, x) => { llamadas.push(q.headers.host); x.destroy(); });
  let veces = 0; const DNS = { 'example.com': ['93.184.216.34'], 'tienda.top': ['93.184.216.34'], 'chat.top': ['93.184.216.35', '2606:4700::1111'], 'router.top': ['192.168.1.1'], 'nas.top': ['::ffff:10.0.0.4'], 'camara.top': ['93.184.216.36', 'fd00::7'], 'anuncios.top': ['127.0.0.1'], 'filtrada.top': ['0.0.0.0'], 'mia.top': ['::1'], 'aws.top': ['169.254.169.254'], 'cambia.top': () => (veces++ ? ['127.0.0.1'] : ['93.184.216.37']) };
  const van = [], puerta = await aduana({ paso: '', delSistema: async () => false, busca: async (n) => { const x = DNS[n]; if (!x) throw new Error('ENOTFOUND'); return typeof x === 'function' ? x() : x; }, llega: ({ ips, nombre }) => { van.push(...ips.map((ip) => `${nombre} ${ip}`)); return connect(web.address().port, '127.0.0.1'); } }), nav = await lanza(paraFuera(puerta.url));
  try {
    const mira = (u) => entra(nav, u, { puerta }), a = await mira('http://tienda.top/'); assert.equal(a.datos.titulo, 'Tienda'); assert.deepEqual([a.dentro.toSorted(), llamadas], [['camara.top', 'nas.top'], ['chat.top']], 'lo que un filtro manda a este ordenador no es hablar con tu casa');
    for (const x of ['router.top', 'aws.top', 'mia.top']) assert.match((await mira(`http://${x}/`)).cae, new RegExp(`acaba en un aparato de tu casa \\(${x} → `), x);
    assert.match((await mira('http://tienda.top/va')).cae, /tu casa \(router\.top → 192\.168\.1\.1\)/); assert.match((await mira('https://router.top/')).cae, /tu casa \(router\.top/); assert.match((await mira('http://filtrada.top/')).cae, /filtro de anuncios/); assert.match((await mira('http://noexiste.top/')).cae, /ya no lleva a ningún sitio/);
    // La primera vez era de fuera. La segunda ya no, y el navegador no lo ha buscado por su cuenta
    assert.ok(veces > 0); assert.match((await mira('http://cambia.top/')).cae, /tu casa \(cambia\.top → 127\.0\.0\.1\)/);
    assert.ok(van.length); assert.deepEqual(van.filter((x) => deQuien(x.split(' ')[1])), [], 'no se ha llegado a ninguna de casa'); assert.ok(!pedidas.some((x) => /router|nas|camara|anuncios|filtrada|mia\.top|aws|cambia\.top\/$/.test(x)), pedidas.join());
    const r = await mefio('http://tienda.top/va', { nav, puerta, destino: join(D, 'va'), edad: async () => undefined }); assert.match(enTexto(r), /Intenta hablar con los aparatos de tu casa \(router\.top\)[^]*192\.168\.1\.1/);
  } finally { await nav.close(); await puerta.cierra(); cierra(web); }
});

test('por debajo tampoco: una página no manda nada a la casa por la vía de las videollamadas', async () => {
  const llega = [], s = createSocket('udp4').on('message', (m) => llega.push(m)); await new Promise((ok) => { s.bind(0, '127.0.0.1', ok); });
  const web = await abre((q, r) => r.writeHead(200, { 'content-type': 'text/html' }).end(h('Hola', `<script>(async () => { const a = new RTCPeerConnection({ iceServers: [{ urls: 'stun:127.0.0.1:${s.address().port}' }] }); a.createDataChannel('x'); await a.setLocalDescription(await a.createOffer()); })()</script>`)));
  const mide = async (opciones) => { llega.length = 0; const nav = await lanza(opciones); try { const p = await nav.newPage(); await p.goto(`http://127.0.0.1:${web.address().port}/`).catch(() => {}); await p.waitForTimeout(1500); return llega.length; } finally { await nav.close(); } };
  try { assert.ok((await mide({ proxy: undefined })) > 0, 'sin cuidado, sí llega'); const { args } = paraFuera('http://127.0.0.1:9'); assert.equal(await mide({ proxy: undefined, args: args.filter((x) => !x.includes('resolver')) }), 0); } finally { s.close(); cierra(web); }
});

test('si se sale por el de la empresa, busca él: se le pasa el nombre, y lo que aquí se ve que es de casa ni se le pide', async () => {
  const pide = [], empresa = await abre((q, r) => { pide.push([q.url, q.headers['proxy-authorization']]); r.writeHead(200, { 'content-type': 'text/html' }).end(h('Tienda', 'Hola')); }); empresa.on('connect', (q, x) => { pide.push([q.url, q.headers['proxy-authorization']]); x.end('HTTP/1.1 502 No\r\n\r\n'); });
  const DNS = { 'nas.top': ['192.168.1.9'], 'deaqui.top': ['93.184.216.34'] }, puerta = await aduana({ paso: `http://ana:cl%C3%A1ve@127.0.0.1:${empresa.address().port}`, busca: async (n) => { if (!DNS[n]) throw new Error('ENOTFOUND'); return DNS[n]; } }), nav = await lanza(paraFuera(puerta.url)), llave = `Basic ${Buffer.from('ana:cláve').toString('base64')}`;
  try {
    assert.equal((await entra(nav, 'http://deaqui.top/', { puerta })).datos.titulo, 'Tienda'); assert.equal(puerta.aCiegas, false);
    const r = await mefio('http://tienda.top/', { nav, puerta, destino: join(D, 'empresa'), edad: async () => undefined }); assert.equal(r.abiertas[0].titulo, 'Tienda'); assert.equal(puerta.aCiegas, true); assert.match(enTexto(r), /a través de otro ordenador/, 'no presume de haber mirado lo que no ha podido');
    assert.match((await entra(nav, 'http://nas.top/', { puerta })).cae, /tu casa \(nas\.top/); assert.match((await entra(nav, 'https://segura.top/', { puerta })).cae, /no contesta/);
    assert.ok(pide.every(([, x]) => x === llave)); const urls = pide.map(([x]) => x); assert.ok(urls.includes('http://tienda.top/') && urls.includes('segura.top:443')); assert.ok(!urls.some((x) => x.includes('nas.top')), urls.join());
  } finally { await nav.close(); await puerta.cierra(); cierra(empresa); }
});

test('si no se puede poner la aduana, por lo menos se mira cada nombre antes de abrirlo', async () => {
  const pedidas = [], web = await abre((q, r) => { pedidas.push(q.headers.host.split(':')[0]); r.writeHead(200, { 'content-type': 'text/html' }).end(h('Tienda', '<img src="http://nas.top/x"><script>new WebSocket("ws://tele.top/x")</script>')); }), DNS = { 'nas.top': ['10.0.0.4'], 'tele.top': ['10.0.0.5'], 'tienda.top': ['93.184.216.34'] };
  web.on('upgrade', (q, x) => { pedidas.push(q.headers.host.split(':')[0]); x.destroy(); }); const puerta = await aduana({ paso: '', delSistema: async () => true, busca: async (n) => { if (!DNS[n]) throw new Error('ENOTFOUND'); return DNS[n]; } }), nav = await lanza({ proxy: undefined, args: ['--no-proxy-server', `--host-resolver-rules=MAP * 127.0.0.1:${web.address().port}`] });
  try {
    assert.deepEqual([puerta.url, puerta.aCiegas], [undefined, true]); const v = await entra(nav, 'http://tienda.top/', { puerta }); assert.deepEqual([v.datos.titulo, v.dentro.toSorted()], ['Tienda', ['nas.top', 'tele.top']]);
    assert.match((await entra(nav, 'http://nas.top/', { puerta })).cae, /tu casa \(nas\.top → 10\.0\.0\.4\)/); assert.equal((await entra(nav, 'http://otra.top/', { puerta })).datos.titulo, 'Tienda', 'lo que aquí no sale, que lo busque el navegador'); assert.ok(!pedidas.some((x) => /nas|tele/.test(x)), pedidas.join());
  } finally { await nav.close(); await puerta.cierra(); cierra(web); }
});
