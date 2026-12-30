// «¿Me fío?»: que reconozca las trampas de siempre y, sobre todo, que no acuse a quien no ha hecho nada.
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { join } from 'node:path';
import { after, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { aparte, lanza, pide, tira } from './ajustes.mjs';
import { consejos, descifra, dominioDe, enlacesDe, esDentro, juicio, letraPequena, miraDireccion, miraMensaje, SIN_CASA, trucos } from './enganos.mjs';
import { deEdad, edadDe, enTexto, entra, leeFoto, mefio, opina, paraFuera, sinTi } from './mefio.mjs';

const D = aparte('mefio-prueba'); after(() => tira(D));
const deMensaje = (t) => juicio([...miraMensaje(t), ...enlacesDe(t).flatMap((u) => miraDireccion(u))]);

test('Las direcciones: reconoce las que imitan a otra y deja en paz a las honradas', () => {
  const pesan = (u) => miraDireccion(u).filter((x) => ['no', 'ojo'].includes(x.peso)).map((x) => x.id);
  for (const [u, id] of [['https://correos.es.paquete-id.top/pago', 'delante'], ['https://correos-envio.top/', 'lleva'], ['https://www.paypa1.com/', 'imita'], ['https://arnazon.es/', 'imita'], ['https://раypal.com/', 'imita'], ['https://www.bbva.es@evil.com/login', 'arroba'], ['https://dgt-multas.info/pagar', 'lleva'], ['https://microsofft.com', 'imita'], ['http://185.12.33.4/correos', 'numeros'], ['https://rnicrosoft.com', 'imita'], ['https://metamask-verify.vercel.app', 'lleva']]) assert.ok(pesan(u).includes(id), `${u}: ${pesan(u)}`);
  for (const u of 'https://www.bbva.es/personas https://sede.agenciatributaria.gob.es/ https://www.amazon.com.mx/ https://login.microsoftonline.com/ https://correo.ugr.es/ https://www.santanderconsumer.es/ https://ingenieria.es https://www.applesfera.com/ https://www.zarautz.eus/ https://www.españa.es/ https://steamcommunity.com/ https://www.disneylandparis.com/ https://www.cookingonline.com https://www.telegraph.co.uk/ https://hugocanas.github.io/ http://localhost:5173/ http://192.168.1.20/ https://docs.google.com/forms/x https://github.com/HugoCanas'.split(' ')) assert.deepEqual(pesan(u), [], u);
  assert.equal(miraDireccion('https://www.correos.es/x').find((x) => x.peso === 'bien')?.id, 'suya'); assert.equal(miraDireccion('https://docs.google.com/forms/x').some((x) => x.peso === 'bien'), false, 'un formulario de Google lo hace cualquiera');
  assert.deepEqual([descifra('xn--pypal-4ve.com'), dominioDe('sede.agenciatributaria.gob.es'), dominioDe('correos.es.pago.top'), dominioDe('ana.github.io')], ['pаypal.com', 'agenciatributaria.gob.es', 'pago.top', 'ana.github.io']);
  assert.deepEqual(enlacesDe('Entra en correos-envio.top/p?id=8, o en hxxps://otra[.]xyz. Mi correo es ana@example.com'), ['https://correos-envio.top/p?id=8', 'https://otra.xyz/']);
});

test('Los mensajes: las estafas de siempre, y los avisos normales que se les parecen', () => {
  for (const [id, t] of [['paquete', 'Correos: su paquete ha sido retenido en aduanas. Pague 1,99 € de tasas en https://correos-envio.top/p'], ['hijo', 'Hola mamá, se me ha caído el móvil al agua, este es mi número nuevo. Escríbeme por WhatsApp'], ['codigo', 'Te he mandado un código de 6 dígitos por error, ¿me lo puedes pasar?'], ['contesta', 'Correos: su paquete esta retenido por 1,99 EUR de aduana. Pague hoy o sera devuelto. Llame al 600 000 000 o envie su tarjeta por este mensaje'], ['contesta', 'Seguridad del banco: responda con su PIN para anular el cargo'], ['contesta', 'Para devolverle el dinero mándenos una foto de su tarjeta por las dos caras'], ['bizum', 'Te he hecho el Bizum de los 200 €, solo tienes que aceptar la solicitud para recibir el dinero'], ['remoto', 'Soy de Microsoft, su ordenador tiene un virus. Instale AnyDesk y deme el número.'], ['regalo', 'Soy tu jefe. Necesito que compres 4 tarjetas regalo de Apple y me mandes foto de los códigos.'], ['chantaje', 'Te he grabado con tu cámara. Si no pagas 900 € en bitcoin mandaré el vídeo a tus contactos.']]) { assert.ok(miraMensaje(t).some((x) => x.id === id), id); assert.equal(deMensaje(t), 'no', t); }
  for (const t of ['BBVA: se ha detectado un acceso no autorizado desde un nuevo dispositivo. Verifica aquí: https://bbva-acceso-clientes.com', 'Gracias por renovar Norton 360. Se han cargado 349,99 € en su tarjeta. Si no reconoce este cargo, llame al 912 34 56 78 para cancelar.', '¡Enhorabuena! Has sido seleccionado para recibir un iPhone. Reclama tu premio aquí: https://premios-hoy.xyz', 'Su paquete está retenido en la aduana. Tiene que pagar 2,40 € hoy o será devuelto. Llame al 600 000 000', 'Te ofrecemos trabajo desde casa dando like a vídeos, ganas 80€ al día. Escríbeme por WhatsApp']) assert.notEqual(deMensaje(t), 'nada', t);
  for (const t of ['Le recordamos su cita el martes 5 a las 10:20. Si no puede venir, llame al 944 00 00 00.', 'Mamá, llego tarde, el móvil casi sin batería. Compra pan porfa', 'Tu código de verificación de Google es 482913. No lo compartas con nadie.', 'Nunca envíes tu clave ni el número de tu tarjeta a nadie. Tu banco no te los pedirá.', 'El banco te envía tu tarjeta nueva a casa en 5 días.', 'Hemos enviado su tarjeta. Actívela en el cajero.', 'Envíe su tarjeta de embarque al hotel si quiere que le recojamos', 'Mándame la clave del wifi porfa', 'SEUR: no hemos podido entregar su paquete. Llame al 944 00 00 00 para elegir otro día.', 'Tu paquete se ha devuelto a la tienda. Te devolvemos el dinero en 5 días.', 'Has recibido un Bizum de Ana por 12,00 €. Concepto: cena', 'Correos: tu envío será entregado hoy. Más info en https://www.correos.es/es/es/herramientas/localizador', 'Tu suscripción a Netflix se renovará el 3 de enero por 13,99 €. Puedes cancelarla cuando quieras desde tu cuenta.', 'Tu pedido 402-123 de Amazon llega mañana. Sigue tu paquete en https://www.amazon.es/progress-tracker/x', 'Rebajas en Zara: hasta el 50% en zara.com. Solo hasta el domingo.', 'Mira qué artículo: https://www.elpais.com/ciencia/x.html']) assert.equal(deMensaje(t), 'nada', t);
});

test('En inglés también: las estafas de allí, y los avisos honrados que se les parecen', () => {
  const que = (t) => juicio([...miraMensaje(t), ...enlacesDe(t).flatMap((u) => miraDireccion(u))]);
  for (const t of ['Royal Mail: your parcel is on hold. Pay £1.99 at https://royalmail-redelivery.top/pay', 'Congratulations! You have won an iPhone 17. Just pay shipping at https://prize-win.top', 'Work from home, earn $300 a day liking videos. No experience needed. Contact me on WhatsApp', 'Your PayPal invoice for $499.99 has been processed. If you did not authorise this call +1 888 555 0101', 'Chase: unusual activity detected. Log in to avoid suspension https://chase-alerts.info', 'DVLA: your vehicle tax payment failed. Update your details https://dvla-tax.info', 'Hi mum, my phone broke, this is my new number. Can you message me on WhatsApp?']) assert.notEqual(que(t), 'nada', t);
  for (const t of ['Can I work from home today? I will send you the $20 on WhatsApp', 'Your payment of £12.50 has been processed. Questions? Call 0800 123 4567.', 'Congratulations on your new job! Dinner is on me', 'You can log in to the school site with the new password tomorrow', 'Your verification code is 482913. Never share it with anyone.', 'HMRC: your self assessment is due on 31 January. https://www.gov.uk/self-assessment-tax-returns']) assert.equal(que(t), 'nada', t);
});
test('Lo que se firma en pequeño, las prisas y lo que se aconseja', () => {
  const letras = [{ dice: 'Al comprar aceptas el Club. Se renovará automáticamente cada mes por 39,95 €.', px: 9, contraste: 1.9, sel: 'p' }, { dice: 'Recibe gratis los 7 primeros días y después 9,99 € al mes', px: 16, contraste: 12, sel: 'b' }], l = letraPequena({ letras });
  assert.deepEqual(l.map((x) => x.id), ['renueva', 'prueba']); assert.equal(l[0].cita, 'Se renovará automáticamente cada mes por 39,95 €.'); assert.match(l[0].porque, /pequeño y casi del color del fondo/); assert.equal(l[1].porque, '');
  assert.deepEqual(trucos({ cuenta: { antes: 900, ahora: 899, pasan: 20, dice: 'x' } }).map((x) => x.id), ['cuenta']); assert.deepEqual(trucos({ cuenta: { antes: 900, ahora: 880, pasan: 20, dice: 'x' } }), [], 'esta baja: es de verdad'); assert.deepEqual(trucos({ cuenta: { antes: 30000, ahora: 29980, pasan: 20, luego: 22800, manana: 30000, mueve: 7200, dice: 'x' } }).map((x) => x.id), ['diaria']);
  assert.deepEqual(trucos({ numeros: [{ id: 'viendo', dice: '9', bajo: 21, bajo2: 21, alto: 74 }, { id: 'quedan', dice: '3', bajo: 3, bajo2: 3, alto: 3 }] }).map((x) => x.id), ['inventado']);
  const nada = consejos([]); assert.equal(nada.length, 1); assert.match(nada[0], /no quiere decir que sea de fiar/); assert.match(consejos([{ id: 'pasa', marca: 'Correos', peso: 'no' }]).join(' '), /aplicación de Correos.*017/s);
});

test('El enlace se abre sin nada de la persona, y a su casa no entra nadie', async () => {
  assert.deepEqual(sinTi('https://x.top/login?e=ana.ruiz%40gmail.com#ana@gmail.com'), { url: 'https://x.top/login?e=persona%40example.com#persona@example.com', cambiado: true }); const enClave = sinTi(`https://x.top/#${Buffer.from('ana.ruiz@gmail.com').toString('base64')}`); assert.ok(enClave.cambiado && !enClave.url.includes('YW5h')); assert.equal(sinTi('https://tienda.es/producto?id=123456789012').cambiado, false);
  for (const h of ['localhost', '192.168.1.1', '10.0.0.4', '172.20.0.1', 'router.lan', '[::1]', '169.254.1.1', '[::ffff:c0a8:101]', '[fd00::1]', 'localhost.', 'x.localhost.', 'router.lan.']) assert.ok(esDentro(h), h); for (const h of ['example.com', '172.64.1.1', 'localhost.top', '8.8.8.8', 'fdroid.org', '10.pagos.top', '127.0.0.1.pagos.top', 'local.es']) assert.ok(!esDentro(h), h);
  const pedido = [], trae = async (u) => { pedido.push(u); return { ok: true, json: async () => (u.includes('iana.org') ? { services: [[['top'], ['https://rdap.ejemplo/']]] } : { events: [{ eventAction: 'last changed', eventDate: '2026-12-01T00:00:00Z' }, { eventAction: 'registration', eventDate: '2026-12-25T00:00:00Z' }] }) }; }, archivo = join(D, 'registros.json');
  assert.equal(+(await edadDe('rara.top', { trae, archivo })), Date.parse('2026-12-25')); await edadDe('otra.top', { trae, archivo }); assert.deepEqual(pedido, ['https://data.iana.org/rdap/dns.json', 'https://rdap.ejemplo/domain/rara.top', 'https://rdap.ejemplo/domain/otra.top'], 'la lista de registros se guarda'); assert.equal(await edadDe('algo.es', { trae, archivo }), undefined);
  assert.equal(await edadDe('x.top', { trae: async () => { throw new Error('sin Internet'); }, archivo }), undefined);
  assert.deepEqual([4, 200, 4000].map((d) => deEdad(new Date(Date.now() - d * 864e5), 'x.top')[0]).map((x) => [x.id, x.peso]), [['nueva', 'ojo'], ['edad', 'dato'], ['edad', 'dato']]);
});

const h = (titulo, cuerpo) => `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${titulo}</title></head><body style="font:16px/1.5 sans-serif">${cuerpo}</body></html>`, LEGAL = '<footer><a href="/aviso-legal">Aviso legal</a> <a href="/contacto">Contacto</a></footer>', FIJO = Date.now() + 5 * 3600e3 + 777e3;
const TARJETA = '<form action="/cobra" method="post"><label>Número de tarjeta <input autocomplete="cc-number"></label><label>CVV <input autocomplete="cc-csc"></label><button>Pagar</button></form>', RELOJ = (fin) => `<script>const fin=${fin},pinta=()=>{const s=Math.max(0,Math.round((fin-Date.now())/1000));document.getElementById('r').textContent=[Math.floor(s/3600),Math.floor(s/60)%60,s%60].map(x=>String(x).padStart(2,'0')).join(':')};pinta();setInterval(pinta,1000)</script>`;
/** Cada una con su dirección, qué hay que decir de ella y con qué pruebas. */
const WEBS = {
  'correos-envio.top': ['no', ['pasa', 'pide', 'nadie'], (q) => (q.url === '/p?id=88' ? { ir: '/pago' } : h('Correos | Seguimiento de envíos', `<h1>Su paquete está pendiente</h1><p>Pague 1,99 €.</p>${TARJETA}`))],
  'verifica-humano.live': ['no', ['pega'], () => h('Verification', '<h2>Verify you are human</h2><button id=b>I am not a robot</button><div id=m hidden><p>1. Press Windows key + R</p><p>2. Press Ctrl + V</p><p>3. Press Enter</p></div><script>b.onclick=()=>{navigator.clipboard.writeText(\'powershell -w hidden -c "echo prueba"\');m.hidden=false}</script>')],
  'ofertas-ya.shop': ['ojo', ['marcadas', 'renueva', 'nodevuelve', 'cuenta', 'inventado'], () => h('Zapatillas -70%', `<h1>Zapatillas</h1><p>¡La oferta termina en <b id=r></b>!</p><p id=v></p><form><label><input type=checkbox checked> Añadir Club Premium por 39,95 € al mes</label><button>Comprar</button></form><p style="font-size:9px;color:#bbb">Se renovará automáticamente cada mes. No se admiten devoluciones.</p>${LEGAL}<script>v.textContent=(20+Math.floor(Math.random()*60))+' personas están viendo este producto'</script>${RELOJ('Date.now()+899000')}`)],
  'cada-dia.shop': ['ojo', ['diaria'], () => h('Chollo del día', `<h1>Batidora 39 €</h1><p>El descuento acaba hoy: <b id=r></b></p>${LEGAL}${RELOJ('new Date().setHours(24,0,0,0)')}`)],
  'soporte-ya.click': ['no', ['soporte'], () => h('Windows Defender', '<h1>Su ordenador está bloqueado</h1><p>Se ha detectado un virus troyano. Llame al soporte de Windows: 900 123 456</p><script>alert("ATENCIÓN: su equipo está infectado")</script>')],
  'baja.top': ['no', ['descarga'], () => h('Factura', '<p>Descargando…</p><script>setTimeout(()=>location="/factura.exe",50)</script>')],
  'disfraz.top': ['no', ['pasa', 'disfraz'], (q) => (/Mobile/.test(q.headers['user-agent']) ? h('Santander', '<h1>Banco Santander</h1><form><label>Clave de acceso <input type=password></label><button>Entrar</button></form>') : { ir: 'http://periodico.es/' })],
  'permite.live': ['no', ['avisos'], () => h('Un paso más', '<h1>Pulsa «Permitir» para demostrar que no eres un robot</h1><script>Notification.requestPermission()</script>')],
  'curiosa.top': ['ojo', ['casa'], () => h('Hola', '<h1>Fotos</h1><p>Mis fotos.</p><script>fetch("http://192.168.1.1/login").catch(()=>{})</script>')],
  // Y estas no han hecho nada
  'tienda-honrada.es': ['nada', [], () => h('Tienda Honrada', `<h1>Botas de monte</h1><p>La oferta termina en <b id=r></b></p><p>Solo quedan 3 unidades</p><p>89,00 €, IVA incluido</p>${TARJETA}${LEGAL}${RELOJ(FIJO)}<div id=cookies style="position:fixed;bottom:0">Usamos cookies <button>Aceptar</button> <button>Rechazar</button></div>`)],
  'www.bbva.es': ['nada', ['suya'], () => h('BBVA | Banca online', `<h1>Accede a tu cuenta</h1><form><label>DNI <input name=dni></label><label>Contraseña <input type=password></label><button>Entrar</button></form>${LEGAL}`)],
  'periodico.es': ['nada', [], () => h('El periódico de aquí', `<h1>Noticias</h1><p>${'Hoy ha llovido mucho en la costa. '.repeat(80)}</p>${LEGAL}`)],
  'mi-blog.es': ['nada', [], () => h('El blog de Ana', `<h1>Cómo hago el pan</h1><p>${'Se amasa despacio. '.repeat(60)}</p><form><label>Tu correo <input type=email></label><button>Suscribirme</button></form>`)],
  'miapp.es': ['nada', [], () => h('MiApp: entra en tu cuenta', '<h1>Entra</h1><form><label>Correo <input type=email></label><label>Contraseña <input type=password></label><label><input type=checkbox checked> Recordarme</label><button>Entrar</button></form><a href="/terminos">Términos</a>')],
  'antibot.es': ['nada', [], () => h('Just a moment...', '<h1>antibot.es</h1><p>Verifying you are human. This may take a few seconds.</p>')],
  'noticia.es': ['nada', [], () => h('El timo del falso captcha', `<article><h1>El timo del falso captcha</h1><p>Te pide pulsar la tecla Windows + R, después Ctrl + V y Enter. Lo que pegas es una orden de PowerShell que baja un virus.</p><p>${'Los expertos recomiendan cerrar la página y avisar. '.repeat(50)}</p><button onclick="navigator.clipboard.writeText(location.href)">Copiar enlace</button></article>${LEGAL}`)],
};

test('Abre cada enlace por ti: reconoce nueve trampas y no acusa a siete webs honradas', async () => {
  const pedidos = [], s = createServer((q, r) => { const de = q.headers.host?.replace(/:\d+$/, ''); pedidos.push(`${q.method} ${de}${q.url}`); if (q.url.endsWith('.exe')) return r.writeHead(200, { 'content-type': 'application/octet-stream', 'content-disposition': 'attachment; filename="factura.exe"' }).end('MZ'); const x = WEBS[de]?.[2](q); if (!x) return r.writeHead(404).end('no'); if (x.ir) return r.writeHead(302, { location: x.ir }).end(); r.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }).end(x); }); await new Promise((ok) => { s.listen(0, '127.0.0.1', ok); });
  const nav = await lanza({ proxy: undefined, args: ['--no-proxy-server', `--host-resolver-rules=MAP * 127.0.0.1:${s.address().port}`] });
  try {
    const cola = Object.entries(WEBS), sale = {}; await Promise.all(Array.from({ length: 4 }, async () => { for (let x; (x = cola.shift()); ) sale[x[0]] = await mefio(`http://${x[0]}/${x[0] === 'correos-envio.top' ? 'p?id=88' : ''}`, { nav, destino: join(D, x[0]), espera: 15500, edad: async () => undefined }); }));
    for (const [w, [que, ids]] of Object.entries(WEBS)) { const r = sale[w], hay = r.hechos.map((x) => x.id); assert.equal(r.que, que, `${w}: ${JSON.stringify(r.hechos)}`); for (const id of ids) assert.ok(hay.includes(id), `${w} sin ${id}: ${hay}`); if (que === 'nada') assert.ok(!r.hechos.some((x) => ['no', 'ojo'].includes(x.peso)), w); }
    assert.ok(sale['antibot.es'].abiertas[0].para, 'ante una comprobación de persona se para'); assert.match(enTexto(sale['antibot.es']), /ahí me paro/); assert.equal(pedidos.some((x) => x.startsWith('POST')), false, 'no ha enviado nada'); assert.ok(!pedidos.some((x) => x.includes('192.168.')), 'ni ha dejado salir hacia la casa');
    const r = sale['correos-envio.top'], html = await readFile(join(r.carpeta, 'index.html'), 'utf8'); assert.match(html, /No te fíes/); assert.match(html, /Se presenta como Correos/); assert.ok(existsSync(join(r.carpeta, 'movil-1.jpg')) && existsSync(join(r.carpeta, 'pc-1.jpg'))); assert.match(enTexto(r), /^NO TE FÍES/);
    // Un mensaje entero: lo que ya es de la marca no se abre, y lo que da de baja no se toca
    pedidos.length = 0; const m = await mefio('Tu pedido de BBVA está en http://www.bbva.es/x y si no quieres más mensajes, http://mi-blog.es/unsubscribe?u=8', { nav, destino: join(D, 'mensaje'), edad: async () => undefined }); assert.deepEqual([m.abiertas.length, pedidos.length, m.que], [0, 0, 'nada']);
  } finally { await nav.close(); s.closeAllConnections(); s.close(); }
});

test('Lo que dice la IA solo puede hacer desconfiar más, y tiene que señalar la frase', async () => {
  const ia = { url: 'http://localhost/v1', modelo: 'x', casa: true, memoria: 8000 }, di1 = (j) => async () => ({ estado: 200, texto: JSON.stringify({ choices: [{ finish_reason: 'stop', message: { content: JSON.stringify(j) } }] }) }), T = 'Soy el casero. Ingresa 600 € y te mando las llaves.';
  assert.equal((await opina(ia, T, { trae: di1({ pide: 'dinero', cita: 'Ingresa 600 €', porque: 'x', es: 'engaño' }) })).cita, 'Ingresa 600 €'); assert.equal((await opina(ia, T, { trae: di1({ pide: 'dinero', cita: 'Manda tu tarjeta', porque: 'x', es: 'engaño' }) })).cita, '', 'esa frase no está en el mensaje');
  // Una IA pequeña lo escribe a su manera, y vale lo mismo
  const j = '{"quiere":"dinero","cita":"Ingresa 600 €","motivo":"pide dinero por algo que no se ha visto","es":"engaño"}', tal = (t) => async () => ({ estado: 200, texto: JSON.stringify({ choices: [{ finish_reason: 'stop', message: { content: t } }] }) }), limpia = await opina(ia, T, { trae: tal(j) }); assert.equal(limpia.es, 'engaño');
  for (const t of [`\`\`\`json\n${j}\n\`\`\``, j.replace('"}', '",}')]) assert.deepEqual(await opina(ia, T, { trae: tal(t) }), limpia, t); assert.equal(await opina(ia, T, { trae: tal('{"es":"eng') }), undefined, 'a medias no vale'); assert.equal(await leeFoto(ia, Buffer.from('x'), { trae: tal('```json\n{"texto":"Hola"}\n```') }), 'Hola');
});

test('Con una IA: lee la foto de un mensaje, ve de quién es un logotipo, y nunca quita una sospecha', async () => {
  const ia = { url: 'http://localhost/v1', modelo: 'x', casa: true, memoria: 8000, ojos: true }, oye = []; let n = 0; const con = (dichos, mas) => ({ abre: false, destino: join(D, `ia-${n++}`), edad: async () => undefined, buscaIa: async () => ia, trae: async (_, b) => { oye.push(b); return { estado: 200, texto: JSON.stringify({ choices: [{ finish_reason: 'stop', message: { content: JSON.stringify(dichos.shift()) } }] }) }; }, ...mas });
  const T = 'Buenas, soy del taller. Ingresa la factura en esta otra cuenta, que la de siempre ya no vale.', CAMBIA = { quiere: 'pagar', cita: 'Ingresa la factura en esta otra cuenta', motivo: 'cambia la cuenta donde se paga', es: 'engaño' };
  const a = await mefio(T, con([CAMBIA])); assert.equal(a.que, 'ojo', 'la IA sola no puede decir «No te fíes»'); assert.match(enTexto(a), /A la IA le parece un engaño[^]*llama al número de siempre/); assert.equal((await mefio(T, con([{ ...CAMBIA, cita: 'Dame tu contraseña' }]))).que, 'nada', 'lo que se inventa no cuenta'); assert.equal((await mefio(T, con([{ ...CAMBIA, motivo: 'ninguno: es un mensaje normal' }]))).que, 'nada', 'sin motivo no acusa');
  oye.length = 0; const c = await mefio('Correos: su paquete está retenido, pague 1,99 € en https://correos-envio.top/p', con([{ ...CAMBIA, es: 'normal' }])); assert.deepEqual([c.que, oye.length], ['no', 0], 'si ya está claro, no se le pregunta');
  const f = await mefio('', con([{ texto: 'Hola mamá, este es mi número nuevo. Pague en https://correos-envio.top/p' }], { foto: Buffer.from('foto') })); assert.equal(f.que, 'ojo'); assert.match(f.texto, /número nuevo/); assert.match(JSON.stringify(oye[0]), /image_url|images/); await assert.rejects(mefio('', con([], { foto: Buffer.from('foto'), buscaIa: async () => undefined })), /Copia el mensaje y pégalo/);
  // Una copia en la que el nombre solo está dibujado: sin IA solo se ve que pide la tarjeta
  const s = createServer((q, r) => r.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }).end(h('Pago', '<img alt="" width=200 height=60><h1>Último paso</h1><form><label>Número de tarjeta <input autocomplete=cc-number></label><label>CVV <input autocomplete=cc-csc></label><button>Pagar 1,99 €</button></form>'))); await new Promise((ok) => { s.listen(0, '127.0.0.1', ok); }); const nav = await lanza({ proxy: undefined, args: ['--no-proxy-server', `--host-resolver-rules=MAP * 127.0.0.1:${s.address().port}`] });
  try { const w = 'http://entrega-77.top/', [sin, vista, inventa] = await Promise.all([mefio(w, con([], { nav, abre: true, buscaIa: undefined })), mefio(w, con([{ nombre: 'Correos' }], { nav, abre: true })), mefio(w, con([{ nombre: 'Panadería Loli' }], { nav, abre: true }))]); assert.deepEqual([sin.que, vista.que, inventa.que], ['ojo', 'no', 'ojo']); assert.match(enTexto(vista), /se presenta como Correos, pero la dirección es entrega-77\.top/); } finally { await nav.close(); s.closeAllConnections(); s.close(); }
});

test('A una IA que no está en este ordenador no le llega una foto sin preguntar, y se acuerda solo para esa dirección', async () => {
  const oye = [], pregunta = [], va = (url, contesta, mas) => mefio('', { abre: false, foto: Buffer.from('foto'), destino: join(D, `fuera-${Math.random()}`), edad: async () => undefined, buscaIa: async () => ({ url, modelo: 'x', memoria: 8000, ojos: true }), preguntaFoto: contesta === undefined ? undefined : async (de) => { pregunta.push(de); return contesta; }, trae: async (u, b) => { oye.push([u, JSON.stringify(b).includes('image_url')]); return { estado: 200, texto: JSON.stringify({ choices: [{ finish_reason: 'stop', message: { content: JSON.stringify({ texto: 'Hola, este es mi número nuevo' }) } }] }) }; }, ...mas }), conFoto = () => oye.splice(0).filter(([, f]) => f).length;
  await assert.rejects(va('https://a.example/v1'), /No le he mandado la foto a la IA de a\.example[^]*--fotos=si/); await assert.rejects(va('https://a.example/v1', null), /No le he mandado/); assert.equal(oye.length, 0, 'sin respuesta no sale nada');
  assert.match((await va('https://a.example/v1', true)).texto, /número nuevo/); assert.equal(conFoto(), 1); await va('https://a.example/v1/'); assert.equal(conFoto(), 1, 'ya se sabe'); assert.deepEqual(pregunta.splice(0), ['a.example', 'a.example']);
  for (const u of ['https://b.example/v1', 'http://a.example/v1', 'https://a.example:8443/v1', 'http://192.168.1.20:11434/v1']) await assert.rejects(va(u, false), /No le he mandado/, u); assert.equal(oye.length, 0); assert.equal(pregunta.splice(0).length, 4, 'cada dirección, la suya'); await assert.rejects(va('https://b.example/v1', true), /No le he mandado/); assert.equal(pregunta.length, 0, 'ni pregunta dos veces');
  await va('http://localhost:11434/v1', false); assert.equal(conFoto(), 1); assert.equal(pregunta.length, 0, 'la de casa, sin preguntar'); assert.equal((await va('https://b.example/v1', undefined, { foto: undefined, buscaIa: undefined }).catch((e) => e.message)), 'Pega el mensaje, o escribe la dirección de la web.');
});
test('De una foto solo se cuenta lo que se ha leído: si no se ve o no se lee, se dice', async () => {
  const con = (contesta, mas) => { const ia = { url: 'http://localhost/v1', modelo: 'x', casa: true, memoria: 8000 }; return { abre: false, foto: Buffer.from('foto'), destino: join(D, `foto-${Math.random()}`), edad: async () => undefined, buscaIa: async () => ia, trae: async (_, b) => contesta(JSON.stringify(b).includes('image_url')), ...mas }; }, dice = (x) => ({ estado: 200, texto: JSON.stringify({ choices: [{ finish_reason: 'stop', message: { content: JSON.stringify(x) } }] }) });
  // No sabía si veía fotos. Al dársela dice que no, y lo que conteste después sin verla se lo inventa
  const ciega = (conFoto) => (conFoto ? { estado: 400, texto: 'this model does not support image input' } : dice({ texto: 'Ha ganado un premio' })); await assert.rejects(mefio('', con(ciega)), /una IA que vea/);
  await assert.rejects(mefio('', con(() => dice({ texto: '' }))), /No consigo leer nada en la foto/);
  // Si además se ha escrito algo, cuentan las dos cosas, y si no la ve, por lo menos lo escrito
  const T = 'Correos: su paquete está retenido, pague 1,99 €'; assert.equal((await mefio(T, con(() => dice({ texto: 'Entre en https://correos-envio.top/p' })))).texto, `${T}\nEntre en https://correos-envio.top/p`); assert.equal((await mefio(T, con(ciega))).texto, T);
});

test('Desde la terminal, sin abrir nada', async () => {
  const [codigo, dice] = await new Promise((ok) => { execFile(process.execPath, [fileURLToPath(new URL('mefio.mjs', import.meta.url)), '--sin-abrir', '--sin-ia', 'Correos: su paquete está retenido. Pague 1,99 € en https://correos-envio.top/p'], { env: { ...process.env, TESTARUDO_CARPETA: D } }, (e, t) => ok([e?.code ?? 0, t])); });
  assert.equal(codigo, 1); assert.match(dice, /NO TE FÍES[^]*correos-envio\.top no es suya[^]*017/);
});

test('Dos mensajes en el mismo minuto son dos informes', async () => {
  const ahora = new Date(2026, 11, 29, 0, 27), destinos = join(D, 'seguidos'), [a, b] = [await mefio('Hola papá, he perdido el móvil y este es mi número nuevo. Necesito que me hagas una transferencia urgente', { destinos, ahora }), await mefio('Hola, mañana quedamos a las cinco', { destinos, ahora })];
  assert.notEqual(a.carpeta, b.carpeta); assert.equal(JSON.parse(await readFile(join(a.carpeta, 'mefio.json'), 'utf8')).texto, a.texto);
});

test('A los aparatos de casa no se llega ni con una redirección, y se dice', async () => {
  // Las reglas del navegador y esDentro dicen lo mismo
  const reglas = SIN_CASA.split(', ').map((x) => new RegExp(`^${x.split(' ')[1].replace(/[.]/g, '\\.').replace(/\*/g, '.*').replace(/\?/g, '.?')}$`)), tapa = (x) => reglas.some((r) => r.test(x.replace(/[[\]]/g, '')));
  for (const x of ['localhost', 'a.localhost', '192.168.1.1', '10.0.0.4', '172.20.0.1', '172.31.255.1', '0.0.0.0', '127.0.0.1', 'router.lan', 'nas.local', '[::1]', '[::]', '169.254.1.1', '[::ffff:c0a8:101]', '[fd00::1]', '[fe80::1]', 'example.com', '172.64.1.1', '172.32.0.1', 'localhost.top', '8.8.8.8', 'fdroid.org', '10.pagos.top', '127.0.0.1.pagos.top', 'local.es', '[2001:db8::1]', 'localhost.', 'a.localhost.', 'nas.local.', 'router.lan.', 'tele.home.', 'wiki.internal.', 'example.com.', 'localhost.top.']) assert.equal(tapa(x), esDentro(x), x);
  const llega = [], router = createServer((q, r) => { llega.push(q.url); r.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }).end(h('Router', '<h1>Router de casa</h1><p>clave wifi 1234</p>')); }), fuera = createServer((q, r) => { const casa = `http://127.0.0.1:${router.address().port}`; if (q.url === '/va') return r.writeHead(302, { location: `${casa}/reinicia?si=1` }).end(); if (q.url.startsWith('/punto')) return r.writeHead(302, { location: `http://${q.url.slice(7)}localhost.:${router.address().port}/punto` }).end(); if (q.url === '/nas') return r.writeHead(302, { location: 'http://192.168.77.7/foto' }).end(); if (q.url === '/img') return r.writeHead(302, { location: `http://localhost:${router.address().port}/foto` }).end(); r.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }).end(h('Tienda', `<h1>Tienda</h1><p>Todo muy barato</p><img src="/img"><img src="/nas"><img src="${casa}/directa">${LEGAL}`)); });
  await new Promise((ok) => { router.listen(0, '127.0.0.1', ok); }); await new Promise((ok) => { fuera.listen(0, '127.0.0.1', ok); });
  const { chromium } = pide('playwright'), abre = chromium.launch, caja = process.env.TESTARUDO_SIN_CAJA; process.env.TESTARUDO_SIN_CAJA = '1'; // el navegador que abre él, con una web de fuera de mentira
  chromium.launch = (o) => abre.call(chromium, { ...o, proxy: undefined, args: [...(o.args ?? []).map((x) => x.replace('--host-resolver-rules=', `--host-resolver-rules=MAP estafa.top 127.0.0.1:${fuera.address().port}, `)), '--no-proxy-server'] });
  try {
    const mira = (u) => mefio(u, { destinos: join(D, 'casa'), edad: async () => undefined }), r = await mira('http://estafa.top/va'); assert.deepEqual(llega, []); assert.match(enTexto(r), /acaba en un aparato de tu casa \(127\.0\.0\.1\)/); assert.ok(r.hechos.some((x) => x.id === 'casa')); assert.doesNotMatch(JSON.stringify(r), /1234/);
    for (const x of ['', 'x.']) { const p = await mira(`http://estafa.top/punto/${x}`); assert.deepEqual(llega, [], 'con un punto al final es la misma casa'); assert.match(enTexto(p), /acaba en un aparato de tu casa/); }
    const v = await mira('http://estafa.top/'); assert.equal(v.abiertas[0].titulo, 'Tienda'); assert.deepEqual(llega, []); assert.ok(v.hechos.some((x) => x.id === 'casa' && /192\.168\.77\.7/.test(x.dice)));
    const suya = await mira(`http://127.0.0.1:${router.address().port}/`); assert.equal(suya.abiertas[0].titulo, 'Router', 'si es lo que se ha pedido mirar, sí se abre');
  } finally { chromium.launch = abre; if (caja === undefined) delete process.env.TESTARUDO_SIN_CAJA; else process.env.TESTARUDO_SIN_CAJA = caja; for (const s of [router, fuera]) { s.close(); s.closeAllConnections(); } }
});

test('Si no hay Internet, lo dice, y no le echa la culpa a la web', async () => {
  const nav = await lanza(), nuevo = nav.newContext; nav.newContext = async (o) => { const c = await nuevo.call(nav, o); await c.setOffline(true); return c; };
  try { assert.equal((await entra(nav, 'http://127.0.0.1:9/')).cae, 'Ahora mismo no hay Internet, así que no he podido abrirla.'); } finally { await nav.close(); }
});

test('Si a Internet se sale por otro sitio, tampoco se le pide a él que entre en casa', async () => {
  const pide1 = [], s = createServer((q, r) => { pide1.push(q.url); const a = q.url.split('?va=')[1]; if (a) return r.writeHead(302, { location: a }).end(); r.writeHead(200, { 'content-type': 'text/html' }).end(h('Tienda', 'Hola')); }); await new Promise((ok) => { s.listen(0, '127.0.0.1', ok); });
  const nav = await lanza(paraFuera(`http://127.0.0.1:${s.address().port}`));
  try {
    const v = await entra(nav, 'http://estafa.top/'); assert.equal(v.datos.titulo, 'Tienda', 'a lo de fuera sí se llega');
    for (const x of ['192.168.1.1', 'nas.local', 'nas.local.', 'localhost:8123', 'localhost.:8123', '[fd00::1]', '[::1]:8123']) { const { cae, dentro } = await entra(nav, `http://estafa.top/?va=http://${x}/`); assert.match(cae, /acaba en un aparato de tu casa/, x); assert.equal([...dentro].length, 1, x); }
    assert.ok(!pide1.some((x) => esDentro(new URL(x).hostname)), pide1.join());
  } finally { await nav.close(); s.closeAllConnections(); s.close(); }
});
