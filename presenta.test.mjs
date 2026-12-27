// node --test presenta.test.mjs
import assert from 'node:assert/strict';
import { mkdtemp, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { it } from 'node:test';
import { pide } from './ajustes.mjs';
import { guion, NAVEGADOR, presenta } from './presenta.mjs';

const { chromium } = pide('playwright'), { PNG } = pide('playwright-core/lib/utilsBundle');
const lisa = (r, g, b) => { const p = new PNG({ width: 320, height: 200 }); for (let i = 0; i < p.data.length; i += 4) p.data.set([r, g, b, 255], i); return PNG.sync.write(p); };

it('hace un vídeo que se puede ver y que enseña cada paso cuando toca', { skip: !NAVEGADOR && 'no hay Chrome, Edge ni Brave' }, async () => {
  const d = await mkdtemp(join(tmpdir(), 'presenta-'));
  for (const [n, c] of Object.entries({ portada: [255, 255, 255], roja: [220, 0, 0], verde: [0, 160, 0], azul: [0, 0, 220] })) await writeFile(join(d, `${n}.png`), lisa(...c));
  const m = { nombre: 'Compra: 1/2', que: 'Una lista de la compra. Y más cosas.', marca: 'rgb(32 36 46)', movil: false, portada: 'portada.png', apartados: [{ titulo: 'Añadir el pan', para: '', final: 'El pan sale en la lista', foto: 'azul.png', escenas: [{ foto: 'verde.png', pasos: [
    { dicho: 'En «Cosa» escribe «Pan»', caja: [40, 40, 20, 20], antes: { foto: 'roja.png', caja: [40, 40, 20, 20], queda: true } }, { dicho: 'Pulsa «Añadir»', caja: [45, 45, 10, 10] }] }] }] };
  const g = guion(m), [, escribe, pulsa, final] = g.rotulos;
  assert.deepEqual(g.rotulos.map((r) => [r.n, r.texto]), [[undefined, 'Una lista de la compra.'], [1, 'En «Cosa» escribe «Pan»'], [2, 'Pulsa «Añadir»'], [undefined, 'El pan sale en la lista']]);
  for (const [i, r] of g.rotulos.entries()) assert.ok(r.hasta - r.t >= r.texto.length / 17 && (g.rotulos[i + 1]?.t ?? g.dura) >= r.hasta, `da tiempo a leer «${r.texto}» y no se pisa con el siguiente`);
  const largo = guion({ ...m, apartados: [m.apartados[0], { ...m.apartados[0], titulo: 'Vaciar la lista', video: true }] });
  assert.deepEqual(largo.titulos.map((x) => x.texto), ['Compra: 1/2', 'Vaciar la lista', 'Compra: 1/2'], 'si el manual es largo, solo lo elegido para el vídeo');
  await writeFile(join(d, 'manual.json'), JSON.stringify(m));
  const video = await presenta(d);
  assert.equal(video, join(d, 'Presentación de Compra 1 2.mp4'));

  const nav = await chromium.launch({ executablePath: NAVEGADOR });
  try {
    const p = await nav.newPage();
    await p.route('**/*', (r) => r.fulfill(/mp4$/.test(r.request().url()) ? { path: video } : { contentType: 'text/html', body: '<video muted></video>' }));
    await p.goto('http://localhost/');
    await p.evaluate(async () => { const v = document.querySelector('video'); v.src = URL.createObjectURL(await (await fetch('/v.mp4')).blob()); await new Promise((ok, mal) => { v.onloadeddata = ok; v.onerror = () => mal(new Error(v.error.message)); }); });
    const ve = (t) => p.evaluate(async (t) => {
      const v = document.querySelector('video');
      await new Promise((ok) => { const mira = (_, { mediaTime }) => (Math.abs(mediaTime - t) < 0.1 ? ok() : v.requestVideoFrameCallback(mira)); v.requestVideoFrameCallback(mira); v.currentTime = t; }); // el primero que llega puede ser todavía el de antes
      const c = new OffscreenCanvas(v.videoWidth, v.videoHeight).getContext('2d');
      c.drawImage(v, 0, 0);
      return { mide: [v.videoWidth, v.videoHeight], dura: v.duration, dentro: [...c.getImageData(700, 200, 1, 1).data], fuera: [...c.getImageData(60, 500, 1, 1).data] }; // dentro de la ventana, lejos del ratón; y el fondo
    }, t);
    const casi = (a, b) => assert.ok(b.every((x, i) => Math.abs(x - a[i]) < 14), `${a} y no ${b}`);
    const uno = await ve(escribe.t + 0.6);
    assert.deepEqual(uno.mide, [1920, 1080]);
    assert.ok(Math.abs(uno.dura - g.dura) < 0.1, `dura ${uno.dura} y no ${g.dura}`);
    casi(uno.fuera, [32, 36, 46]);
    casi(uno.dentro, [220, 0, 0]);
    casi((await ve(pulsa.t + 0.6)).dentro, [0, 160, 0]);
    casi((await ve(final.t + 1)).dentro, [0, 0, 220]);
    if (process.env.MIRA) console.log(video);
  } finally { await nav.close(); }
});
