// node --test manual.test.mjs
import assert from 'node:assert/strict';
import { mkdir, mkdtemp, readFile, stat, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { it } from 'node:test';
import { createRequire } from 'node:module';
import { prepara } from './manos-web.mjs';
import { color, libro, pintaManual } from './manual.mjs';
import { cuaderno } from './testarudo.mjs';

const { PNG } = createRequire('D:/IA/agentes/navegador/package.json')('playwright-core/lib/utilsBundle');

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
    await l.usar({ pasos: añade });
    await l.usar({ desde: 1, pasos: [{ accion: 'pulsa', en: 'Vaciar' }] });
    await l.usar({ pasos: [{ accion: 'pulsa', en: 'No está' }] });
    await l.usar({ pasos: [{ accion: 'ventana', texto: '390x800' }] });
    const guarda = async (pasada, titulo) => (await l.apartado({ pasada, titulo, para: 'Para la lista', final: 'Sale en la lista' })).texto;
    assert.match(await guarda(3, 'Mal'), /no se pudo hacer/);
    assert.match(await guarda(4, 'Mal'), /no es algo que haga/);
    assert.match(await guarda(9, 'Mal'), /no existe/);
    assert.match(await guarda(1, 'Añadir una cosa'), /Guardado\. Van 1[^]*no sale en ningún apartado \(1\): button "Vaciar"/);
    assert.match(await guarda(2, 'Vaciar la lista'), /Guardado\. Van 2/);
    const [uno, dos] = l.apartados;
    assert.equal(uno.escenas.length, 1, 'lo que se escribe y el botón, en la misma foto');
    const [precio, cosa, boton] = uno.escenas[0].pasos.map((p) => p.caja);
    assert.ok(Math.abs(precio[1] - (500 / 800) * 100) < 1.5 && Math.abs(precio[2] - 10) < 0.6 && Math.abs(precio[3] - 5) < 0.6, `la caja del precio, donde ha quedado: ${precio}`);
    assert.ok(cosa[1] > precio[1] && boton[0] > cosa[0]);
    assert.deepEqual(dos.escenas.map((e) => e.pasos.map((p) => p.dicho)), [['Pulsa «Vaciar»']], 'lo que solo prepara no sale');
    assert.match(color(dos.foto), /^rgb\(\d\d? \d+ \d+\)$/);
    assert.deepEqual(color(PNG.sync.write(Object.assign(new PNG({ width: 40, height: 40 }), { data: Buffer.alloc(6400, 255) }))), 'rgb(32 36 46)');
    for (const [i, a] of l.apartados.entries()) { await writeFile(join(d, `${i}.png`), a.foto); for (const [k, e] of a.escenas.entries()) await writeFile(join(d, `${i}-${k}.png`), e.foto); }
    await writeFile(join(d, 'portada.png'), uno.foto);
    await writeFile(join(d, 'manual.json'), JSON.stringify({ nombre: 'Compra: 1/2', que: 'Una lista', marca: color(dos.foto), apartados: l.apartados.map((a, i) => ({ ...a, foto: `${i}.png`, escenas: a.escenas.map((e, k) => ({ ...e, foto: `${i}-${k}.png` })) })) }));
    const { html, pdf } = await pintaManual(d), t = await readFile(html, 'utf8');
    assert.match(t, /En «Cosa» escribe «Pan &#60;de&#62; molde»/);
    assert.ok((await stat(pdf)).size > 20000);
    if (process.env.MIRA) console.log(html, pdf);
  } finally { cierra(); }
});
