import assert from 'node:assert/strict';
import { mkdir, mkdtemp, readFile, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { deflateRawSync } from 'node:zlib';
import { after, before, test } from 'node:test';
import { lanza, tira } from './ajustes.mjs';
import { guion, poneBoton } from './boton.mjs';
import { lee, repiteFallo, respuesta, trae } from './fallo.mjs';
import { pasa } from './prueba.mjs';

// Una panadería con tres cosas mal: al pagar salta un error, el cupón da un 500 y «Vaciar» no hace nada. Se puede arreglar a mitad de la prueba
const CABEZA = '<!DOCTYPE html><html lang="es"><meta name="viewport" content="width=device-width"><title>La Espiga</title><body><h1>La Espiga</h1>';
let arreglada = false; const llegan = [], ventas = [];
const PAGINAS = {
  '/': () => `${CABEZA}<a href="/cesta?correo=ana@casa.es&pag=2">Ver la cesta</a><script src="/algo-no-va.js" data-envia="/avisos" defer></script>`,
  '/cesta': () => `${CABEZA}<h2>Tu cesta</h2><label>Nombre <input name="nombre"></label><label>Correo <input type="email"></label><label>Nota <input id="nota"></label><button id="pagar">Pagar</button><button id="cupon">Usar cupón</button><button>Vaciar</button><p role="status"></p>
<script>const dice = (t) => { document.querySelector('[role=status]').textContent = t; };
document.querySelector('#pagar').onclick = () => { ${arreglada ? '' : "document.querySelector('#total').textContent;"} dice('Pagado'); fetch('/pagar', { method: 'POST' }); };
document.querySelector('#cupon').onclick = async () => { dice((await fetch('/cupon')).ok ? 'Descuento puesto' : ''); };</script><script src="/algo-no-va.js" data-envia="/avisos" defer></script>`,
};
let s, web, nav, d;
before(async () => {
  s = createServer(async (q, r) => {
    const { pathname } = new URL(q.url, 'http://x'); let cuerpo = ''; for await (const x of q) cuerpo += x;
    if (pathname === '/algo-no-va.js') return r.writeHead(200, { 'content-type': 'text/javascript; charset=utf-8' }).end(guion());
    if (pathname === '/avisos') { llegan.push(JSON.parse(cuerpo)); return r.end('{}'); }
    if (pathname === '/pagar') { ventas.push(1); return r.end('{}'); }
    if (pathname === '/cupon') return r.writeHead(arreglada ? 200 : 500).end('{}');
    return PAGINAS[pathname] ? r.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }).end(PAGINAS[pathname]()) : r.writeHead(404).end();
  });
  await new Promise((ok) => { s.listen(0, '127.0.0.1', ok); }); web = `http://127.0.0.1:${s.address().port}`; nav = await lanza(); d = await mkdtemp(join(tmpdir(), 'fallos-'));
});
after(async () => { await nav?.close(); s?.close(); s?.closeAllConnections(); await tira(d); });

/** Alguien usa la web, se topa con el fallo y lo cuenta. */
async function avisa(usa, dice, { contexto, antes } = {}) {
  const ctx = await nav.newContext({ viewport: { width: 420, height: 760 }, ...contexto }), p = await ctx.newPage();
  await p.goto(web); await p.getByRole('link', { name: 'Ver la cesta' }).click(); await usa(p); await p.waitForTimeout(250);
  await p.getByRole('button', { name: 'Algo no va' }).click(); await p.getByLabel('¿Qué esperabas y qué ha pasado?').fill(dice); await antes?.(p);
  await p.getByRole('button', { name: 'Enviar' }).click(); await p.getByText('Enviado. Gracias.').waitFor({ timeout: 5000 }); await ctx.close();
  return llegan.findLast((x) => x.fallo.dice === dice);
}

test('quien usa la web cuenta el fallo, y Testarudo lo repite y dice si es verdad y cuándo está arreglado', async () => {
  let visto; const { fallo, texto } = await avisa(async (p) => { await p.getByLabel('Nombre').fill('Ana Etxeberria'); await p.getByLabel('Correo').fill('ana@casa.es'); await p.getByLabel('Nota').fill('sin sal'); await p.getByRole('button', { name: 'Pagar' }).click(); }, 'No me deja pagar', { async antes(p) { await p.getByText('Se manda también').click(); visto = await p.getByRole('dialog').innerText(); } });
  // Lo suyo no sale de su pestaña, y lo que se manda se ve entero antes
  assert.doesNotMatch(JSON.stringify({ fallo, texto, visto }), /Etxeberria|ana@casa/); assert.equal(new URL(fallo.pasos.at(-1).url).search, '?pag=2');
  for (const x of ['Pulsa «Ver la cesta»', 'En «Nombre» escribe tu nombre', 'En «Nota» escribe «sin sal»', 'Pulsa «Pagar»', "reading 'textContent'"]) assert.ok(visto.includes(x) && texto.includes(x), x);
  const avisos = [], r = await repiteFallo({ fallo: lee(JSON.stringify(fallo)) }, { donde: web, carpetas: d, avisa: (x) => avisos.push(x) });
  assert.deepEqual([r.estado, r.titulo], ['pasa', 'Es verdad: al pulsar «Pagar» la web da un error']); assert.match(r.visto.errores[0].sitio, /^\/cesta\?.*:\d+:\d+$/);
  const html = await readFile(r.pagina, 'utf8'), prueba = await readFile(r.prueba, 'utf8');
  assert.match(html, /No me deja pagar/); assert.match(html, /paso-5\.jpg/); assert.match(prueba, /getByRole\('button', \{ name: 'Pagar', exact: true \}\)\.click\(\)/); assert.match(prueba, /TESTARUDO_CORREO \?\? 'prueba@example\.com'/);
  const [mal, dice] = await pasa(r.prueba); assert.equal(mal, 1, dice); assert.match(dice, /La web no tiene que dar errores/);
  // Lo arregla y lo vuelve a comprobar con la misma carpeta
  arreglada = true; try {
    const [bien, sale] = await pasa(r.prueba); assert.equal(bien, 0, sale); ventas.length = 0;
    const otra = await repiteFallo(await trae(r.destino), { carpetas: d }); assert.deepEqual([otra.estado, otra.destino, ventas.length], ['arreglado', r.destino, 1]); } finally { arreglada = false; }
});

test('distingue un botón que no hace nada, un servidor que falla y algo que aquí va bien', async () => {
  const tres = [[(p) => p.getByRole('button', { name: 'Vaciar' }).click(), ['pasa', 'Es verdad: «Vaciar» no hace nada']], [(p) => p.getByRole('button', { name: 'Usar cupón' }).click(), ['pasa', 'Es verdad: al pulsar «Usar cupón» la web pide algo y le contestan mal']], [(p) => p.getByLabel('Nota').fill('hola'), ['limpio', 'He hecho lo mismo y aquí no ha fallado nada']]];
  await Promise.all(tres.map(async ([usa, sale], i) => { const { fallo } = await avisa(usa, `Caso ${i}`), r = await repiteFallo({ fallo: lee(JSON.stringify(fallo)) }, { donde: web, carpetas: d }); assert.deepEqual([r.estado, r.titulo], sale); }));
});

test('entiende el aviso venga como venga, y no se fía de lo que llega de fuera', async () => {
  const bueno = { testarudo: 1, dice: 'x', empieza: 'https://mi-web.com/a', pasos: [{ accion: 'pulsa', en: 'button "Ya"', raro: 1, veces: 900 }], equipo: { vista: [1e9, 5] } }, letras = (x) => `[testarudo:${deflateRawSync(JSON.stringify(x)).toString('base64url')}]`;
  const uno = lee(`Hola:\n\n${letras(bueno).replace(/(.{40})/g, '$1\n')}\n\nUn saludo`);
  assert.deepEqual([uno.dice, uno.pasos, uno.equipo.vista], ['x', [{ accion: 'pulsa', en: 'button "Ya"', veces: 20 }], [3000, 200]]);
  await writeFile(join(d, 'a.json'), JSON.stringify({ texto: '…', fallo: bueno })); assert.equal((await trae(join(d, 'a.json'))).fallo.empieza, 'https://mi-web.com/a');
  assert.equal((await trae('https://github.com/a/b/issues/7', { llave: '', pide: async (u) => { assert.equal(u, 'https://api.github.com/repos/a/b/issues/7'); return Response.json({ body: letras(bueno) }); } })).fallo.dice, 'x');
  for (const malo of ['hola', '{}', letras({ ...bueno, empieza: 'javascript:alert(1)' }), letras({ ...bueno, pasos: [{ accion: 've', texto: 'https://otra.com' }] }), letras({ ...bueno, pasos: [{ accion: 'borra' }] })]) assert.throws(() => lee(malo), /ningún aviso/, malo.slice(0, 30));
  assert.throws(() => lee(letras({ ...bueno, dice: 'a'.repeat(3e6) })), /a medias/); assert.throws(() => lee(`${letras(bueno).slice(0, 60)}]`), /a medias/);
  for (const donde of ['http://localhost:3000/', 'http://192.168.1.1/', 'http://[::1]/', 'file:///etc/passwd']) await assert.rejects(repiteFallo({ fallo: lee(letras({ ...bueno, empieza: donde })) }, { carpetas: d }), /Si es la tuya, dilo/);
});

test('el botón se pone solo en las páginas, y a GitHub se le contesta sin dejar que nadie cuele nada', async () => {
  const web2 = join(d, 'web'); await mkdir(join(web2, 'node_modules', 'x'), { recursive: true }); await mkdir(join(web2, 'sub'));
  for (const f of ['index.html', 'sub/otra.html', 'node_modules/x/no.html']) await writeFile(join(web2, f), '<body>Hola</body>');
  const r = await poneBoton(web2, { pon: true, github: 'ana/pan', web: 'https://pan.example' }), otra = await poneBoton(web2, { pon: true });
  assert.deepEqual([r.puesta.map((x) => x.replace('\\', '/')).sort(), otra.puesta], [['index.html', 'sub/otra.html'], []], 'una sola vez, y solo en lo suyo'); assert.match(await readFile(join(web2, 'sub', 'otra.html'), 'utf8'), /Hola<script src="\.\.\/algo-no-va\.js" data-github="ana\/pan" defer>/);
  assert.match(await readFile(r.flujo, 'utf8'), /fallo "\$\{\{ github\.repository \}\}#\$\{\{ github\.event\.issue\.number \}\}" --donde=https:\/\/pan\.example --comenta/);
  await mkdir(join(web2, 'public')); await writeFile(join(web2, 'package.json'), '{}'); assert.match((await poneBoton(web2)).linea, /src="\/algo-no-va\.js"/, 'en Vite y parecidos va en public');
  for (const malo of [{ correo: 'a"b@c.es' }, { github: 'uno' }, { envia: 'javascript:1' }, { github: 'a/b', web: 'https://x.es/$(rm)' }]) await assert.rejects(poneBoton(web2, malo), /no vale para/);
  const texto = respuesta({ pasos: [{ accion: 'pulsa', en: 'button "@todos ```` ![](https://mala.example/x.png)"' }] }, { estado: 'pasa', titulo: 'Es verdad', visto: { errores: [{ dice: 'x is not defined', tras: 1 }], fallan: [] } });
  assert.match(texto, /^Lo he repetido en un navegador y es verdad[^\n`]*\n\n(`{5})text\n[^]*@todos[^]*\n\1\n/); assert.doesNotMatch(texto.replace(/(`{5})text[^]*\1/, ''), /@|!\[|x is not/);
});
