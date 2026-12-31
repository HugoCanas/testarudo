// node --test ensena.test.mjs
import assert from 'node:assert/strict';
import { viste } from './estilo.mjs';
import { mkdtemp, readdir, readFile, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, it } from 'node:test';
import { lanza, pide } from './ajustes.mjs';
import { carpetaGuia, dondePara, ensena, frasea } from './ensena.mjs';
import { enGitHub, guiasDe, repite } from './repite.mjs';
import { sirve } from './manos-web.mjs';

const { jpegjs } = pide('playwright-core/lib/utilsBundle');
const CABEZA = '<!DOCTYPE html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Panadería Lola</title><style>body{font:18px/1.6 sans-serif;margin:30px;max-width:900px}label{display:block;margin:12px 0}input,select{font:inherit}nav ul{display:none;position:absolute;background:#eee;margin:0;padding:10px}nav li:hover ul{display:block}nav li{display:inline-block;padding:8px}.casilla input{position:absolute;opacity:0;width:0;height:0}.casilla span::before{content:"☐ "}.casilla :checked+span::before{content:"☑ "}.ficha{cursor:pointer;border:1px solid #999;padding:12px;width:260px;margin:8px 0}</style>';
const WEB = {
  'index.html': `${CABEZA}<nav><ul style="display:block;position:static"><li>Tienda<ul><li><a href="panes.html">Panes de hoy</a></li></ul></li></ul></nav><h1>Panadería Lola</h1><p>Escríbenos a lola@panaderia.example o llama al 944 123 456.</p>`,
  'panes.html': `${CABEZA}<h1>Panes</h1><form onsubmit="event.preventDefault();lista.hidden=false"><input type="search" placeholder="Buscar pan"></form><div id="lista" hidden><div class="ficha" onclick="cuanto.hidden=false"><b>Hogaza de centeno</b><br><span>3,20 €</span></div><p id="cuanto" hidden><button aria-label="Uno más" onclick="n.textContent=+n.textContent+1">+</button> <b id="n">1</b> <a href="datos.html" id="sigue">Seguir</a></p></div>`,
  'datos.html': `${CABEZA}<h1>Tus datos</h1><form id="f"><label>Nombre<input name="nombre"></label><label>Correo<input type="email" name="mail"></label><label>Contraseña<input type="password" name="c"></label><label>Recogida<select><option>Por la mañana</option><option>Por la tarde</option></select></label><label class="casilla"><input type="checkbox"><span>Avísame cuando esté</span></label><label>Una nota<textarea></textarea></label><button>Comprar</button></form><script>f.onsubmit = async (e) => { e.preventDefault(); const d = f.nombre.value; await fetch('/pedido', { method: 'POST', body: '{}' }).catch(() => {}); document.body.innerHTML = '<h1>Pedido hecho</h1><p>Gracias, ' + d + '. Te espera en la tienda.</p>'; };</script>`,
};
const web = async (mas = {}) => { const d = await mkdtemp(join(tmpdir(), 'panaderia-')); for (const [n, t] of Object.entries({ ...WEB, ...mas })) await writeFile(join(d, n), t); const s = await sirve(d); return { d, s, url: `http://127.0.0.1:${s.address().port}/` }; };
const color = (f, x, y) => { const i = jpegjs.decode(f), k = (Math.round((y / 100) * i.height) * i.width + Math.round((x / 100) * i.width)) * 4; return [...i.data.subarray(k, k + 3)]; }, TAPADO = (c) => c.every((v, i) => Math.abs(v - [186, 192, 204][i]) < 12);

let w, carpetas, r;
before(async () => { w = await web(); carpetas = await mkdtemp(join(tmpdir(), 'guias-')); });
after(() => { w.s.close(); w.s.closeAllConnections(); });

it('de hacerlo una vez sale la guía, con lo de la persona tapado y sin su contraseña en ningún sitio', async () => {
  let editor;
  r = await ensena({ donde: w.url, titulo: 'Encargar una hogaza', carpetas, sinVentana: true, avisa: () => {},
    async alGrabar(p, ctx, hace) {
      const clic = (l) => l.click({ delay: 40 }), escribe = async (n, t) => { await clic(p.getByLabel(n)); await p.keyboard.type(t, { delay: 8 }); };
      await p.waitForTimeout(250); await p.getByText('Tienda').hover(); await p.waitForTimeout(150); await clic(p.getByRole('link', { name: 'Panes de hoy' })); await p.waitForURL(/panes/); await p.waitForTimeout(250);
      await clic(p.getByPlaceholder('Buscar pan')); await p.keyboard.type('hogaza', { delay: 8 }); await p.waitForTimeout(120); await p.keyboard.press('Enter'); await p.waitForTimeout(250);
      await clic(p.getByText('Hogaza de centeno')); await p.waitForTimeout(250);
      for (let i = 0; i < 3; i++) { await clic(p.getByLabel('Uno más')); await p.waitForTimeout(90); }
      await clic(p.locator('h1')); // pulsar en un sitio cualquiera no es un paso
      await clic(p.getByRole('link', { name: 'Seguir' })); await p.waitForURL(/datos/); await p.waitForTimeout(250);
      await escribe('Nombre', 'Ana García'); await escribe('Correo', 'ana.garcia@correo.example'); await escribe('Contraseña', 'secretisima99');
      await p.getByLabel('Recogida').focus(); await p.keyboard.type('Por la t'); await p.waitForTimeout(60); // con las flechas no vale: en un Mac despliegan la lista en vez de elegir
      await clic(p.getByText('Avísame cuando esté')); await p.waitForTimeout(150);
      await escribe('Una nota', 'Bien hecha'); await p.keyboard.press('Enter'); await p.keyboard.type('por favor', { delay: 8 }); await p.waitForTimeout(350);
      await clic(p.getByRole('button', { name: 'Comprar' })); await p.getByRole('heading', { name: 'Pedido hecho' }).waitFor(); await p.waitForTimeout(250); await hace.acaba();
    },
    async alEditar(m, hace) {
      editor = await m.evaluate(() => document.querySelector('#edita').innerText);
      const antes = JSON.parse(await readFile(join(carpetas, (await readdir(carpetas))[0], 'guia.json'), 'utf8'));
      assert.deepEqual(antes.escenas.flatMap((e) => e.pasos.map((p) => p.dicho)), ['Pulsa «Panes de hoy»', 'En «Buscar pan» escribe «hogaza» y pulsa Intro', 'Pulsa «Hogaza de centeno»', 'Pulsa «Uno más» 3 veces', 'Pulsa «Seguir»', 'En «Nombre» escribe tu nombre', 'En «Correo» escribe tu correo', 'En «Contraseña» escribe tu contraseña', 'En «Recogida» elige «Por la tarde»', 'Marca o desmarca «Avísame cuando esté»', 'En «Una nota» escribe «Bien hecha por favor»', 'Pulsa «Comprar»']);
      assert.equal(antes.final.dicho, 'Al acabar pone «Pedido hecho».');
      // Lo que se rellena y el botón que se pulsa después van en la misma foto
      assert.deepEqual(antes.escenas.map((e) => e.pasos.length), [1, 1, 1, 1, 1, 5, 2]);
      assert.ok(antes.escenas.every((e) => e.pasos.every((p) => p.caja?.every((v) => v >= 0 && v <= 101))), 'cada paso sabe dónde se toca');
      // Se retoca: otro título, un texto, un paso menos y un trozo tapado a mano
      await m.locator('.titulo').fill('Encargar pan'); await m.locator('.pasos textarea').nth(2).fill('Elige el pan que quieras'); await m.locator('.pasos .quita').nth(3).click();
      const foto = m.locator('.foto').first(); await foto.scrollIntoViewIfNeeded(); const c = await foto.boundingBox();
      await m.mouse.move(c.x + c.width * 0.5, c.y + c.height * 0.1); await m.mouse.down(); await m.mouse.move(c.x + c.width * 0.7, c.y + c.height * 0.2, { steps: 4 }); await m.mouse.up();
      assert.equal(await m.locator('#dice').innerText(), 'Tienes cambios sin guardar.');
      await m.click('#guarda'); await m.waitForFunction(() => document.querySelector('#dice').textContent === 'Guardada.', undefined, { timeout: 20000 }); hace.cierra();
    } });
  assert.match(editor, /Ya está guardada/);
  const g = JSON.parse(await readFile(join(r.destino, 'guia.json'), 'utf8')), [html, md] = await Promise.all([r.html, r.md].map((f) => readFile(f, 'utf8'))), lee = (e) => readFile(join(r.destino, e.foto));
  assert.equal(g.titulo, 'Encargar pan'); assert.equal(g.escenas.flatMap((e) => e.pasos).length, 11); assert.equal(g.escenas[2].pasos[0].dicho, 'Elige el pan que quieras');
  assert.match(md, /3\. Elige el pan que quieras/); assert.match(html, /<h1>Encargar pan<\/h1>/); assert.equal((await readFile(r.pdf)).subarray(0, 5).toString(), '%PDF-');
  // Ni en los textos ni en las fotos sale nada suyo
  for (const t of [JSON.stringify(g), html, md]) assert.doesNotMatch(t, /secretisima|ana\.garcia|Ana García/);
  const datos = g.escenas.find((e) => e.pasos.some((p) => p.paso.dato === 'correo')), [nombre, correo] = datos.pasos.map((p) => p.caja);
  for (const c of [nombre, correo]) assert.ok(TAPADO(color(await lee(datos), c[0] + c[2] / 4, c[1] + c[3] / 2)), 'lo que ha escrito en su nombre y en su correo sale tapado');
  assert.ok(TAPADO(color(await lee(g.escenas[0]), 60, (15 * 800) / g.escenas[0].mide[1])), 'y lo que se ha tapado a mano');
  assert.ok(g.final.mide[1] < 500, 'lo que sobra por abajo se recorta');
});

const datos = { TESTARUDO_CLAVE: 'otra' }, pon = (n, f) => writeFile(join(w.d, n), f(WEB[n]));
it('otro día la repite sola, se para antes de comprar y dice qué ha cambiado', async () => {
  let pedidos = 0; w.s.on('request', (q) => { if (q.method === 'POST') pedidos++; });
  const bien = await repite(r.destino, { datos, tope: 2500 }); assert.equal(bien.bien, true, bien.dice); assert.match(bien.dice, /Me he parado antes de «Pulsa «Comprar»»/); assert.equal(bien.hasta, 11); assert.equal(pedidos, 0, 'no encarga pan cada mañana');
  assert.match((await repite(r.destino, { datos: {}, tope: 2500 })).dice, /hace falta tu contraseña. Se le da en la variable TESTARUDO_CLAVE/);
  // Un botón que ahora se llama de otra manera: sigue, y lo dice
  await pon('panes.html', (t) => t.replace('>Seguir<', '>Continuar<'));
  const otro = await repite(r.destino, { datos, tope: 2500 }); assert.equal(otro.bien, true, otro.dice); assert.deepEqual(otro.cambiados, [{ paso: 4, antes: 'Pulsa «Seguir»', ahora: 'Pulsa «Continuar»' }]);
  // Y uno que ya no está, o que no se puede pulsar
  await pon('datos.html', (t) => t.replace('<button>Comprar', '<button disabled>Comprar'));
  const mal = await repite(r.destino, { datos, tope: 1500 }); assert.equal(mal.bien, false); assert.match(mal.dice, /Se queda en el paso 11, «Pulsa «Comprar»»: está desactivado/); assert.ok(mal.foto.length > 5000);
  await pon('panes.html', (t) => t.replace('ficha', 'ficha" hidden data-x="').replace('id="lista"', 'id="otra"')); assert.match((await repite(r.destino, { datos, tope: 1500 })).dice, /Se queda en el paso 2|Se queda en el paso 3/);
});

it('la pone al día: fotos nuevas, y los textos que retocó la persona se quedan', async () => {
  await pon('panes.html', (t) => t.replace('<h1>Panes', '<h1 style="background:#0a7d32;color:#fff;padding:40px">Panes')); await pon('datos.html', (t) => t);
  const lee = async () => JSON.parse(await readFile(join(r.destino, 'guia.json'), 'utf8')), antes = await lee(), foto = () => readFile(join(r.destino, 'fotos', '2.jpg')), vieja = await foto(), R = await repite(r.destino, { datos, alDia: true, tope: 2500 }), g = await lee();
  assert.equal(R.bien, true, R.dice); assert.deepEqual(g.escenas.flatMap((e) => e.pasos.map((p) => p.dicho)), antes.escenas.flatMap((e) => e.pasos.map((p) => p.dicho)));
  assert.ok(!vieja.equals(await foto())); const [x, y] = [50, (8 * 800) / g.escenas[1].mide[1]]; assert.ok(color(await foto(), x, y)[1] > 90 && color(await foto(), x, y)[0] < 60, 'sale la cabecera verde de ahora');
  assert.equal(g.escenas.at(-1).pasos.at(-1).para, true); assert.ok(g.escenas.at(-1).pasos.at(-1).caja, 'el botón que no pulsa también sale marcado');
  assert.doesNotMatch(JSON.stringify(g), /prueba@example|otra"/);
});

it('si la web no se abre, lo dice con palabras corrientes', async () => {
  const s = createServer(); await new Promise((ok) => { s.listen(0, '127.0.0.1', ok); }); const donde = `http://127.0.0.1:${s.address().port}/`; await new Promise((ok) => { s.close(ok); }); // ahí ya no hay nadie
  const { chromium } = pide('playwright'), lanzaba = chromium.launch; let nav; chromium.launch = async (...x) => { nav = await lanzaba.apply(chromium, x); return nav; };
  try {
    const acaba = ensena({ donde, titulo: 'x', carpetas, sinVentana: true, avisa: () => {}, alGrabar: async () => {} }); let m; for (let i = 0; !(m = nav?.contexts()[0]?.pages()[0]) && i < 100; i++) await new Promise((ok) => { setTimeout(ok, 100); });
    const mal = m.locator('.mal'); await mal.waitFor({ timeout: 20000 }); const dicho = await mal.innerText(); await m.close(); await acaba; assert.match(dicho, /^No se puede abrir http.*: no contesta/); assert.doesNotMatch(dicho, /ERR_/);
  } finally { chromium.launch = lanzaba; }
});
it('si se cancela mientras se graba, se cierra la ventana y no queda ninguna guía a medias', async () => {
  const { chromium } = pide('playwright'), lanzaba = chromium.launch, navs = [], senal = new AbortController(), suyas = await mkdtemp(join(tmpdir(), 'cancela-')); chromium.launch = async (...x) => { const n = await lanzaba.apply(chromium, x); navs.push(n); return n; };
  try {
    await assert.rejects(ensena({ donde: w.url, titulo: 'x', carpetas: suyas, sinVentana: true, avisa: () => {}, senal: senal.signal, async alGrabar(p) { await p.waitForTimeout(250); await p.locator('nav a').first().evaluate((e) => { e.closest('ul').style.display = 'block'; }); await p.getByRole('link', { name: 'Panes de hoy' }).click({ delay: 40 }); await p.waitForTimeout(400); senal.abort(); } }), /^Error: Parado\.$/);
    await new Promise((ok) => { setTimeout(ok, 1500); }); assert.deepEqual([navs.length, navs[0].isConnected(), await readdir(suyas)], [1, false, []]); await assert.rejects(ensena({ sinVentana: true, senal: senal.signal }), /Parado/); assert.ok(navs.every((n) => !n.isConnected()));
  } finally { chromium.launch = lanzaba; }
});
it('si cierra la ventana de Testarudo mientras graba, lo que ya había hecho se guarda como guía', async () => {
  const suyas = await mkdtemp(join(tmpdir(), 'cierra-')), x = await ensena({ donde: w.url, titulo: 'x', carpetas: suyas, sinVentana: true, avisa: () => {}, async alGrabar(p) { await p.waitForTimeout(250); await p.getByText('Tienda').hover(); await p.getByRole('link', { name: 'Panes de hoy' }).click({ delay: 40 }); await p.waitForTimeout(400); p.context().browser().contexts()[0].pages()[0].close(); } });
  assert.deepEqual(JSON.parse(await readFile(join(x.destino, 'guia.json'), 'utf8')).escenas.flatMap((e) => e.pasos.map((y) => y.dicho)), ['Pulsa «Panes de hoy»']);
});
it('dos guías que se llaman igual no van a la misma carpeta, aunque se pidan a la vez', () => { const [a, b] = [1, 2].map(() => carpetaGuia('Pedir pan', carpetas)); assert.equal(b, `${a}-2`); });
it('se ve dónde se escribe, y con el teclado no se pierde el sitio al pausar', async () => {
  const nav = await lanza({ headless: true }); try {
    for (const colorScheme of ['light', 'dark']) {
      const p = await (await nav.newContext({ colorScheme })).newPage(), html = viste(await readFile(new URL('ensena.html', import.meta.url), 'utf8')).replace(/\{\{(.+?)\}\}/g, '$1').replace('/*DI*/', 'const di = (t, ...v) => t.raw.reduce((s, x, i) => s + v[i - 1] + x);');
      await p.route('https://testarudo.local/**', (r) => r.fulfill(r.request().url().endsWith('.mjs') ? { contentType: 'text/javascript', body: 'export const retoca = () => {};' } : { contentType: 'text/html; charset=utf-8', body: html })); await p.goto('https://testarudo.local/');
      const contraste = await p.locator('[name=titulo]').evaluate((e) => { const s = getComputedStyle(e), luz = (c) => c.match(/[\d.]+/g).slice(0, 3).map((v) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4)).reduce((t, v, i) => t + v * [0.2126, 0.7152, 0.0722][i], 0), [a, b] = [luz(s.borderTopColor), luz(s.backgroundColor)].sort((x, y) => y - x); return (a + 0.05) / (b + 0.05); });
      assert.ok(contraste >= 3, `el borde de la casilla, en ${colorScheme}: ${contraste.toFixed(2)} a 1`);
      const foco = () => p.evaluate(() => document.activeElement.textContent), pinta = (mas) => p.evaluate((x) => window.pinta(x), { fase: 'graba', titulo: 'x', donde: '', dichos: ['Pulsa «Uno»'], ...mas });
      await p.evaluate(() => { window.testarudoPide = async () => {}; }); await pinta(); await p.locator('.mandos button', { hasText: 'Pausa' }).focus(); await pinta({ pausado: true }); assert.equal(await foco(), 'Seguir'); await pinta({ dichos: ['Pulsa «Uno»', 'Pulsa «Dos»'] }); assert.equal(await foco(), 'Pausa'); assert.deepEqual(await p.locator('.dichos li').allInnerTexts(), ['Pulsa «Uno»', 'Pulsa «Dos»']);
      await p.locator('.mandos button', { hasText: 'Quitar' }).focus(); await pinta({ dichos: [] }); assert.equal(await foco(), 'Pausa'); assert.ok(await p.getByText('Todavía no has hecho nada.').isVisible());
    }
  } finally { await nav.close(); }
});

it('se puede dejar en GitHub para que la repita cada mañana', async () => {
  const repo = await mkdtemp(join(tmpdir(), 'repo-')); await assert.rejects(enGitHub(r.destino, repo), /un proyecto que esté en GitHub/);
  await writeFile(join(repo, '.git'), ''); const [flujo, suya] = await enGitHub(r.destino, repo), t = await readFile(flujo, 'utf8');
  assert.match(t, /cron: '17 6 \* \* \*'/); assert.match(t, /vigila \.testarudo/); assert.match(t, /\$\{\{ secrets\.TESTARUDO_CLAVE \}\}/); assert.deepEqual(guiasDe(join(repo, '.testarudo')), [suya]); assert.deepEqual(await readdir(suya), ['guia.json'], 'las fotos no hacen falta');
});

it('lo cuenta como una persona', () => {
  for (const [paso, dicho] of [[{ accion: 'pulsa', en: 'button "☰"' }, 'Pulsa aquí'], [{ accion: 'pulsa', en: 'button "★ Favorito" #2' }, 'Pulsa «Favorito»'], [{ accion: 'pulsa', en: 'option "Bilbao"' }, 'Elige «Bilbao»'], [{ accion: 'pulsa', en: 'button "+"', veces: 2 }, 'Pulsa aquí dos veces'], [{ accion: 'escribe', en: 'slider "Volumen"', texto: '70', hasta: true }, 'Mueve «Volumen» hasta «70»'],
    [{ accion: 'escribe', en: 'textbox ""', dato: 'telefono' }, 'Escribe aquí tu teléfono'], [{ accion: 've', texto: 'https://www.mi-web.com/ayuda/' }, 'Entra en mi-web.com/ayuda'], [{ accion: 'pulsa', en: 'link "Factura"', baja: 'enero.pdf' }, 'Pulsa «Factura». Se descarga «enero.pdf»'], [{ accion: 'arrastra', en: '"Tarea"', a: '"Hecho"' }, 'Arrastra «Tarea» hasta «Hecho»']]) assert.equal(frasea(paso), dicho);
  const p = (en, envia, dato) => ({ paso: { accion: 'pulsa', en, dato }, envia });
  assert.equal(dondePara([{ pasos: [p('button "Buscar"', true), p('button "Pagar ahora"', true)] }]), 1); assert.equal(dondePara([{ pasos: [p('textbox "Clave"', false, 'clave'), p('button "Enviar"', true)] }]), undefined, 'entrar con la cuenta sí se repite');
});
