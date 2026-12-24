// node --test manual.test.mjs
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { mkdir, mkdtemp, readFile, stat, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { it } from 'node:test';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { prepara } from './manos-web.mjs';
import { color, corrigeFaltas, guarda, libro, ordena } from './manual.mjs';
import { cuaderno } from './testarudo.mjs';

const { PNG, jpegjs } = createRequire('D:/IA/agentes/navegador/package.json')('playwright-core/lib/utilsBundle');

it('guarda apartados que se pueden repetir, con lo que se escribe y el botón en la misma foto', async () => {
  const d = await mkdtemp(join(tmpdir(), 'testarudo-')), web = join(d, 'web');
  await mkdir(web);
  // La caja del precio baja 200 px en cuanto se escribe el nombre: el número tiene que seguirla
  await writeFile(join(web, 'index.html'), `<!doctype html><title>x</title><body style="margin:0"><h1 style="background:#1d6b45;color:#fff;margin:0;height:300px">Compra</h1>
<div id="hueco"></div><label>Precio <input id="b" style="box-sizing:border-box;width:128px;height:40px"></label><br><label>Cosa <input id="a" oninput="hueco.style.height='200px'" style="box-sizing:border-box;width:128px;height:40px"></label>
<button onclick="l.append(Object.assign(document.createElement('li'),{textContent:a.value+' '+b.value}));this.nextElementSibling.disabled=false">Añadir</button><button disabled onclick="l.replaceChildren()">Vaciar</button><ul id="l"></ul>`);
  const { donde, cierra } = await prepara(web, join(d, 'copia'));
  try {
    const c = Object.assign(cuaderno(donde), { donde }), l = libro(c), añade = [{ accion: 'escribe', en: 'Precio', texto: '1,20' }, { accion: 'escribe', en: 'Cosa', texto: 'Pan <de> molde' }, { accion: 'pulsa', en: 'Añadir' }];
    const dice = [];
    for (const a of [{ pasos: añade }, { desde: 1, pasos: [{ accion: 'espera', texto: '0.1' }, { accion: 'pulsa', en: 'Vaciar' }] }, { pasos: [{ accion: 'pulsa', en: 'No está' }] }, { pasos: [{ accion: 'ventana', texto: '390x800' }] }, { pasos: [añade[1], añade[0], añade[2]] }]) dice.push((await l.usar(a)).texto);
    assert.deepEqual(dice.map((x) => /Llevas 4 pasadas sin guardar/.test(x)), [false, false, false, true, false], 'si solo mira y no guarda nada, se le recuerda');
    assert.deepEqual(l.pendientes().map((x) => x.split(':')[0]), ['1', '2', '5'], 'las que se pueden guardar sin repetirlas');
    const otro = libro(c), apunta = async (pasada, titulo) => (await l.apartado({ pasada, titulo, para: 'Para la lista', final: 'Sale en la lista' })).texto;
    assert.match((await otro.apartado({ pasada: 2, titulo: 'Vaciar', para: 'x', final: 'x'.repeat(200) })).texto, /más corto/);
    assert.match((await otro.apartado({ pasada: 2, titulo: 'Vaciar', para: 'x', final: 'x' })).texto, /1\. En «Precio» escribe «1,20»[^]*4\. Pulsa «Vaciar»/, 'nadie ha contado antes cómo se añade: salen todos los pasos');
    assert.match(await apunta(3, 'Mal'), /no se pudo hacer/);
    assert.match(await apunta(4, 'Mal'), /no es algo que haga/);
    assert.match(await apunta(9, 'Mal'), /no existe/);
    assert.match(await apunta(1, 'Añadir una cosa'), /Guardado\. Van 1[^]*no sale en ningún apartado \(1\): button "Vaciar"/);
    assert.match(await apunta(2, 'Vaciar la lista'), /Guardado\. Van 2[^]*sigue donde acaba «Añadir una cosa»[^]*: 1\. Pulsa «Vaciar»/);
    assert.match(await apunta(5, 'Añadir al revés'), /Guardado\. Van 3/);
    assert.deepEqual(l.pendientes(), []);
    const [uno, dos, tres] = l.apartados;
    assert.equal(uno.escenas.length, 1, 'lo que se escribe y el botón, en la misma foto');
    const [precio, cosa, boton] = uno.escenas[0].pasos.map((p) => p.caja);
    assert.ok(Math.abs(precio[1] - (500 / 800) * 100) < 1.5 && Math.abs(precio[2] - 10) < 0.6 && Math.abs(precio[3] - 5) < 0.6, `la caja del precio, donde ha quedado: ${precio}`);
    assert.ok(cosa[1] > precio[1] && boton[0] > cosa[0]);
    // Para el vídeo, cada paso guarda además cómo estaba la pantalla justo antes de darlo
    const [a, b, f] = uno.escenas[0].pasos.map((p) => p.antes);
    assert.ok(Math.abs(a.caja[1] - (300 / 800) * 100) < 1.5 && !a.queda, `el precio, antes de que baje: ${a.caja}`);
    assert.ok(!a.foto.equals(b.foto) && !f, 'la del último paso es la de la escena');
    assert.deepEqual(tres.escenas[0].pasos.map((p) => p.antes?.queda), [false, true, undefined], 'al escribir el precio ya no se mueve nada');
    assert.deepEqual([1280, 800].map((x) => x * 2), ((j) => { let i = 2; while (j[i + 1] < 0xc0 || j[i + 1] > 0xc3) i += 2 + j.readUInt16BE(i + 2); return [j.readUInt16BE(i + 7), j.readUInt16BE(i + 5)]; })(uno.foto), 'al doble de resolución, para que se pueda acercar');
    assert.deepEqual(dos.escenas.map((e) => e.pasos.map((p) => p.dicho)), [['Pulsa «Vaciar»']], 'lo que ya cuenta otro apartado no se repite');
    assert.match(color(dos.vista), /^rgb\(\d\d? \d+ \d+\)$/);
    assert.deepEqual(color(PNG.sync.write(Object.assign(new PNG({ width: 40, height: 40 }), { data: Buffer.alloc(6400, 255) }))), 'rgb(32 36 46)');
    const { html, pdf, video } = await guarda(d, { nombre: 'Compra: 1/2', que: 'Una lista', marca: color(dos.vista), mide: [1280, 800], foto: uno.foto, apartados: l.apartados }), t = await readFile(html, 'utf8');
    assert.match(t, /En «Cosa» escribe «Pan &#60;de&#62; molde»/);
    assert.deepEqual(JSON.parse(await readFile(join(d, 'manual.json'), 'utf8')).apartados.map((a) => [a.ruta, ...a.escenas.map((e) => e.ruta)].join()), ['/,/', '/,/', '/,/'], 'de qué pantalla es cada foto: la Memoria las usa');
    assert.deepEqual(t.match(/Sigue donde acaba [^.]*/g), ['Sigue donde acaba <a href="#a1">Añadir una cosa</a>']);
    assert.ok((await stat(pdf)).size > 20000);
    assert.equal(/<video src="Presentaci%C3%B3n%20de%20Compra%201%202\.mp4"/.test(t), !!video, 'el vídeo, en la página');
    if (process.env.MIRA) console.log(html, pdf, video);
  } finally { cierra(); }
});

it('espera a que se vean las imágenes y no repite el nombre que ya dice la foto', async () => {
  const d = await mkdtemp(join(tmpdir(), 'testarudo-')), web = join(d, 'web'), roja = new PNG({ width: 40, height: 40 });
  for (let i = 0; i < roja.data.length; i += 4) roja.data.set([220, 0, 0, 255], i);
  await mkdir(web);
  // La foto no se pide hasta que se baja hasta ella, y tarda, como en una tienda
  const lento = createServer((_, r) => setTimeout(() => r.end(PNG.sync.write(roja)), 700)).listen(0, '127.0.0.1');
  await once(lento, 'listening');
  await writeFile(join(web, 'index.html'), `<!doctype html><title>x</title><body style="margin:0"><div style="height:4000px">Arriba</div><button aria-label="Pan de molde Pan de molde 1,20 €" onclick="l.textContent=1"><img src="http://127.0.0.1:${lento.address().port}/roja.png" loading="lazy" width="400" height="400" alt=""></button><p id="l">0</p>
<button onclick="l.textContent=2">Mis pedidos <b style="display:block">4</b></button><label>Talla <input id="t" oninput="l.textContent=this.value"></label>`);
  const { donde, cierra } = await prepara(web, join(d, 'copia'));
  try {
    const c = Object.assign(cuaderno(donde), { donde }), l = libro(c);
    await l.usar({ pasos: [{ accion: 'pulsa', en: 'button "Pan de molde Pan de molde 1,20 €"' }] });
    await l.apartado({ pasada: 1, titulo: 'Elegir el pan', para: 'x', final: 'x' });
    const [{ foto, pasos: [{ dicho, caja: [x, y, w, h] }] }] = l.apartados[0].escenas, { data, width, height } = jpegjs.decode(foto), i = (Math.round(((y + h / 2) / 100) * height) * width + Math.round(((x + w / 2) / 100) * width)) * 4;
    assert.ok(data[i] > 200 && data[i + 1] < 30, `en medio del botón está la foto: ${data.subarray(i, i + 3).join()}`);
    assert.equal(dicho, 'Pulsa «Pan de molde 1,20 €»');
    // Lo que no lleva letrero se marca para decirlo de otra manera, y la bolita con cuántos hay no es parte del nombre
    await l.usar({ pasos: [{ accion: 'escribe', en: 'Talla', texto: 'M' }, { accion: 'pulsa', en: 'button "Mis pedidos 4"' }, { accion: 'pulsa', en: 'Pan de molde' }] });
    await l.apartado({ pasada: 2, titulo: 'Ver los pedidos', para: 'x', final: 'x' });
    assert.deepEqual(l.apartados[1].escenas.flatMap((e) => e.pasos.map((p) => [p.dicho, !!p.oculto])), [['En «Talla» escribe «M»', false], ['Pulsa «Mis pedidos»', false], ['Pulsa «Pan de molde»', true]]);
  } finally { cierra(); lento.close(); lento.closeAllConnections(); }
});

it('pone los apartados por capítulos, cada uno una vez y nunca antes del que le hace falta', () => {
  const entrar = { titulo: 'Entrar' }, ver = { titulo: 'Ver un juego', tras: entrar }, pagar = { titulo: 'Pagar', tras: ver }, pedidos = { titulo: 'Tus pedidos', tras: entrar }, cancelar = { titulo: 'Cancelar', tras: pedidos }, cuenta = { titulo: 'Crear una cuenta' };
  const l = ordena([entrar, ver, pagar, pedidos, cancelar, cuenta], [{ titulo: 'Empezar', apartados: ['Crear una cuenta', 'Entrar'] }, { titulo: 'Comprar', apartados: ['Pagar', 'Ver un juego', 'Entrar', 'Uno que no existe'] }, { titulo: 'Nada', apartados: [] }, { titulo: 'Tu cuenta', apartados: ['Tus pedidos'] }]);
  assert.deepEqual(l.map((a) => [a.capitulo, a.titulo]), [['Empezar', 'Crear una cuenta'], ['Empezar', 'Entrar'], ['Comprar', 'Ver un juego'], ['Comprar', 'Pagar'], ['Tu cuenta', 'Tus pedidos'], ['Tu cuenta', 'Cancelar']]);
});

it('corrige las faltas que le señalan, pero no deja cambiar una palabra por otra ni lo que pone en un botón', () => {
  const faltas = [{ mal: 'para llevartelos por', bien: 'para llevártelos por' }, { mal: 'un mensage', bien: 'un mensaje' }, { mal: 'se an ido', bien: 'se han ido' }, { mal: 'la web', bien: 'la página' }, { mal: 'Guardar mas', bien: 'Guardar más' }, { mal: 'mas', bien: 'más' }, { mal: 'dos cosas', bien: 'cosas' }, { mal: '', bien: 'x' }];
  assert.equal(corrigeFaltas('Pulsa «Guardar mas» en la web para llevartelos por dos cosas. Sale un mensage mas abajo y las demas se an ido.', faltas), 'Pulsa «Guardar mas» en la web para llevártelos por dos cosas. Sale un mensaje más abajo y las demas se han ido.');
});
