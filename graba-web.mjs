// Graba el vídeo de un fallo en una web: repite sus pasos despacio, con el cursor, el clic y un rótulo pintados encima.
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { dicho, pasada } from './manos-web.mjs';
import { mismo } from './pantalla.mjs';

const NAVEGADORES = join(process.env.LOCALAPPDATA, 'ms-playwright'), FFMPEG = join(NAVEGADORES, readdirSync(NAVEGADORES).find((d) => d.startsWith('ffmpeg-')), 'ffmpeg-win64.exe'); // el que trae Playwright

// Va dentro de la página que se graba: un cursor, el aro del clic y el rótulo. No se puede tocar ni la oye quien describe la pantalla.
const CAPA = ({ rotulo, tecla, x, y, clic, fin }) => {
  let h = document.querySelector('testarudo-capa');
  if (!h) {
    h = document.createElement('testarudo-capa');
    h.popover = 'manual'; h.ariaHidden = 'true';
    h.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;margin:0;border:0;padding:0;background:none;pointer-events:none;overflow:hidden';
    h.attachShadow({ mode: 'open' }).innerHTML = `<style>
      #c{position:absolute;left:0;top:0;transform:translate(50vw,50vh);transition:transform .42s cubic-bezier(.22,1,.36,1);filter:drop-shadow(0 1px 2px #0008)}
      #o{position:absolute;left:0;top:0;width:44px;height:44px;margin:-22px;border-radius:50%;border:4px solid #e5352b;opacity:0}
      #r{position:absolute;inset-inline:0;bottom:22px;margin-inline:auto;width:fit-content;max-width:min(1000px,94%);box-sizing:border-box;padding:11px 20px;border-radius:10px;background:#14181fee;color:#fff;font:600 clamp(15px,2.4vw,21px)/1.35 "Segoe UI",system-ui,sans-serif;text-align:center;text-wrap:balance}
      #r.arriba{bottom:auto;top:22px} #r b{color:#ff8a80} #r kbd{font:inherit;padding:1px 9px;border-radius:5px;background:#fff;color:#14181f}
    </style><div id="o"></div><svg id="c" width="30" height="36" viewBox="0 0 20 24"><path d="M2 1.5v18l4.6-4.3 3 7 3.3-1.4-3-6.9h6.4z" fill="#14181f" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/></svg><div id="r"></div>`;
    document.documentElement.append(h);
  }
  try { h.hidePopover(); h.showPopover(); } catch {}
  const $ = (id) => h.shadowRoot.getElementById(id);
  if (rotulo !== undefined) { $('r').textContent = rotulo; if (tecla) { const k = document.createElement('kbd'); k.textContent = tecla; $('r').append(' ', k); } }
  if (fin) { $('r').textContent = ''; for (const [q, t] of fin) { const d = document.createElement('div'), b = document.createElement('b'); b.textContent = q; d.append(b, ' ', t); $('r').append(d); } }
  $('r').classList.toggle('arriba', y !== undefined && y > innerHeight - 170);
  if (x !== undefined) { $('c').style.transform = `translate(${x}px,${y}px)`; $('o').style.transform = `translate(${x}px,${y}px)`; }
  if (clic) $('o').animate([{ opacity: 1, scale: 0.4 }, { opacity: 0, scale: 1.7 }], { duration: 520, easing: 'ease-out' });
};

/** Graba la página. No vale el vídeo de Playwright: alarga las animaciones y luego los pasos no cuadran con la imagen. */
async function filma(p) {
  const cdp = await p.context().newCDPSession(p), fotos = [], { width: w, height: h } = p.viewportSize();
  cdp.on('Page.screencastFrame', ({ data, metadata: { timestamp }, sessionId }) => {
    const t = timestamp * 1000, u = fotos.at(-1);
    if (u && t - u.t < 30) u.data = data; else fotos.push({ t, data }); // salen 25 por segundo: de las que llegan juntas vale la última
    cdp.send('Page.screencastFrameAck', { sessionId }).catch(() => {});
  });
  await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 90, maxWidth: w, maxHeight: h });
  return async (archivo, acaba) => {
    const ff = spawn(FFMPEG, [...`-loglevel error -f image2pipe -c:v mjpeg -i pipe:0 -y -an -r 25 -c:v vp8 -qmin 0 -qmax 50 -crf 8 -deadline realtime -speed 8 -b:v 1M -vf pad=${w}:${h}:(ow-iw)/2:(oh-ih)/2:0x14181f`.split(' '), archivo], { windowsHide: true, stdio: ['pipe', 'ignore', 'inherit'] });
    for (let t = fotos[0].t, i = 0; t < acaba; t += 40) { while (fotos[i + 1]?.t <= t) i++; if (!ff.stdin.write(Buffer.from(fotos[i].data, 'base64'))) await once(ff.stdin, 'drain'); }
    ff.stdin.end();
    const [salida] = await once(ff, 'close');
    if (salida) throw new Error(`No se ha podido hacer el vídeo ${archivo}`);
    return fotos[0].t;
  };
}

/** Repite los pasos de un fallo despacio y los graba. Devuelve en qué segundo empieza cada paso. */
export async function graba(url, f, carpeta, nombre) {
  const n = f.hechos.length, lenta = Math.max(260, Math.min(850, 15000 / n)), capa = (p, d) => p.evaluate(CAPA, d).catch(() => {});
  let v;
  // Si despacio no sale igual, es que algo no espera (un aviso que se va solo a los dos segundos): se graba otra vez casi sin pausas, y vale esa si así sí sale.
  for (const [pausa, raton] of [[lenta, Math.max(lenta, 460)], [90, 90]]) {
    const tiempos = [];
    let guarda, mide;
    const r = await pasada(url, f.hechos.map((h) => h.paso), { solos: f.solos, movimiento: f.movimiento, async mira(p, momento, { i, paso, hecho }) {
      if (momento === 'abierta') { mide = p.viewportSize(); guarda = await filma(p); await capa(p, { rotulo: f.titulo }); await p.waitForTimeout(1500); }
      if (momento === 'antes') {
        tiempos.push(Date.now());
        const tecla = paso.accion === 'tecla' && paso.texto, t = hecho.toque;
        await capa(p, { rotulo: `${i + 1}/${n}  ${tecla ? 'Pulsa' : dicho(paso)}`, tecla, x: t?.vx, y: t?.vy });
        await p.waitForTimeout(t ? raton : pausa);
        if (t) await capa(p, { x: t.vx, y: t.vy, clic: true });
      }
      if (momento === 'despues') await p.waitForTimeout(pausa * 0.6);
      if (momento === 'fin') { tiempos.push(Date.now()); await capa(p, { fin: [[f.pedido ? 'Se pedía:' : 'Tendría que pasar:', f.esperado], ...(f.obtenido ? [['Pasa:', f.obtenido]] : [])] }); await p.waitForTimeout(4200); tiempos.acaba = Date.now(); }
    } }), igual = mismo(r, f);
    if (!v || igual) { const empieza = await guarda(join(carpeta, `${nombre}.webm`), tiempos.acaba); v = { tiempos: tiempos.map((t) => (t - empieza) / 1000), igual, video: `${nombre}.webm`, ancho: mide.width, alto: mide.height }; }
    if (igual) break;
  }
  return v;
}
