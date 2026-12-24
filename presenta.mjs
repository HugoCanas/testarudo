// La presentación: convierte un manual en un vídeo (mp4, 1920×1080) que enseña el programa paso a paso, con el cursor y acercándose a lo que se toca.
// No usa la IA ni abre el programa: sale de lo que guardó el Manual. node presenta.mjs CARPETA-DEL-MANUAL [--abre]
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { basename, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const { chromium } = createRequire('D:/IA/agentes/navegador/package.json')('playwright');
const W = 1920, H = 1080, FPS = 60;

/** Un navegador que sepa hacer mp4: el de Playwright no trae ese formato. Se abre vacío, sin tocar el del usuario. */
export const NAVEGADOR = ['Google/Chrome/Application/chrome.exe', 'Microsoft/Edge/Application/msedge.exe', 'BraveSoftware/Brave-Browser/Application/brave.exe']
  .flatMap((x) => ['ProgramFiles', 'ProgramFiles(x86)', 'LOCALAPPDATA'].map((d) => join(process.env[d] ?? '', x))).find(existsSync);

const lee = (t) => Math.max(1.4, t.length / 16); // lo que se tarda en leerlo, en segundos

/** Qué se ve en cada segundo. Los movimientos (`ventana`, `camara`, `raton`) son listas de {t, d, v}: desde `t` y durante `d` segundos, hasta llegar a `v`. */
export function guion({ nombre, que, movil, portada, apartados }) {
  const g = { fotos: [], ventana: [], camara: [{ t: 0, d: 0, v: [0.5, 0.5, 1] }], raton: [{ t: 0, d: 0, v: [0.6, 0.75, 0] }], cajas: [], toques: [], titulos: [], rotulos: [] };
  const TODA = [0.5, 0.5, 1], va = (que, t, d, v) => g[que].push({ t, d, v }), ahora = (que) => g[que].at(-1).v;
  const acerca = ([x, y, w, h]) => {
    if (movil) return TODA; // el móvil ya sale entero y grande
    const s = Math.max(1, Math.min(1.8, 0.5 / w, 0.45 / h)), dentro = (c) => Math.min(Math.max(c, 0.5 / s), 1 - 0.5 / s), [cx, cy, z] = ahora('camara');
    if (z > 1 && z <= s && Math.abs(x + w / 2 - cx) + w / 2 < 0.45 / z && Math.abs(y + h / 2 - cy) + h / 2 < 0.45 / z) return ahora('camara'); // ya se ve bien: la cámara, quieta
    return [dentro(x + w / 2), dentro(y + h / 2), s];
  };
  const frase = que.split(/(?<=[.!?])\s/)[0];
  let t = Math.max(3.2, lee(nombre + frase) + 0.8);
  g.fotos.push({ t: 0, d: 0, f: portada });
  va('ventana', 0, 0, [movil ? 0 : 0.62]); // en la portada, la ventana asoma por abajo
  g.titulos.push({ t: 0, hasta: t, texto: nombre, nombre: true });
  g.rotulos.push({ t: 0, hasta: t, texto: frase });
  const elegidos = apartados.filter((a) => a.video);
  for (const a of elegidos.length ? elegidos : apartados) {
    const pasos = a.escenas.flatMap((e) => e.pasos.map(({ dicho, caja, antes }) => ({ dicho, f: antes?.foto ?? e.foto, caja: (antes ?? { caja }).caja?.map((v) => v / 100), queda: antes?.queda }))), titulo = { t: t + 0.3, texto: a.titulo }, primera = pasos[0]?.f ?? a.foto;
    g.titulos.push(titulo);
    if (movil) { g.fotos.push({ t: t + 0.1, d: 0.4, f: primera }); t += 0.3 + lee(a.titulo); }
    else {
      va('ventana', t, 0.6, [1]);
      g.fotos.push({ t: t + 0.6, d: 0, f: primera });
      va('camara', t + 0.6, 0, TODA);
      t = titulo.hasta = t + 0.6 + lee(a.titulo);
      va('ventana', t - 0.15, 0.8, [0]);
      t += 0.55;
    }
    for (const [k, p] of pasos.entries()) {
      const toca = t + lee(p.dicho), letras = p.queda && /escribe «(.*)»$/.exec(p.dicho)?.[1].length, d = letras ? Math.min(1.6, Math.max(0.5, letras * 0.06)) : 0.3;
      if (p.caja) {
        const [x, y, w, h] = p.caja, punto = [x + w / 2, y + h / 2], c = acerca(p.caja);
        if (c !== ahora('camara')) va('camara', t, 0.9, c);
        va('raton', t + 0.2, 0.8, [...punto, 1]);
        g.cajas.push({ t: t + 0.55, hasta: toca + 0.25, v: p.caja });
        g.toques.push({ t: toca, v: punto });
      }
      g.fotos.push({ t: toca + 0.12, d, f: pasos[k + 1]?.f ?? a.foto, ...(letras && { letras, caja: p.caja }) });
      g.rotulos.push({ t, hasta: (t = toca + d + 0.35), n: k + 1, texto: p.dicho });
    }
    if (ahora('camara')[2] > 1) va('camara', t, 0.9, TODA);
    va('raton', t, 0.4, [...ahora('raton').slice(0, 2), 0]);
    g.rotulos.push({ t, hasta: (t += lee(a.final) + 1.2), texto: a.final });
    titulo.hasta ??= t;
  }
  if (movil) g.fotos.push({ t: t + 0.1, d: 0.4, f: portada }); else va('ventana', t, 0.6, [1]);
  g.titulos.push({ t: t + 0.3, hasta: t + 4, texto: nombre, nombre: true, fin: true });
  return Object.assign(g, { dura: t + 3.2 }); // acaba con el nombre puesto
}

/** Va dentro del navegador: pinta cada imagen del vídeo y la comprime. */
async function pinta({ g, marca, movil, W, H, FPS }) {
  const c = new OffscreenCanvas(W, H).getContext('2d', { alpha: false }), fotos = new Map(), sombras = new Map(), escritos = new Map();
  c.imageSmoothingQuality = 'high';
  const trae = async (f) => { if (!fotos.has(f)) fotos.set(f, await createImageBitmap(await (await fetch(f)).blob())); return fotos.get(f); };
  const suave = (k) => (k < 0.5 ? 4 * k ** 3 : 1 - (2 - 2 * k) ** 3 / 2), entre = (k) => Math.max(0, Math.min(1, k));
  const sitio = (l, t) => { let { v } = l[0]; for (const m of l) { if (m.t > t) break; const k = m.d ? suave(entre((t - m.t) / m.d)) : 1; v = v.map((x, i) => x + (m.v[i] - x) * k); } return v; };
  const visto = ({ t: de, hasta }, t, tarda = 0.22) => entre(Math.min(de ? (t - de) / tarda : 1, (hasta - t) / tarda)); // lo del segundo 0 ya está puesto: es la imagen que sale al compartirlo

  /** El texto partido en líneas, con la letra más grande que quepa. `lineas`: cuántas como mucho, o una cantidad para cada tamaño. */
  const parte = (texto, ancho, tams, lineas, peso) => {
    const clave = `${texto}|${tams}`;
    if (escritos.has(clave)) return escritos.get(clave);
    const corta = (a) => { const l = []; for (const x of texto.split(' ')) { if (l.length && c.measureText(`${l.at(-1)} ${x}`).width <= a) l[l.length - 1] += ` ${x}`; else l.push(x); } return l; };
    let r, max;
    for (const [i, tam] of tams.entries()) {
      Object.assign(c, { font: `${peso} ${tam}px "Segoe UI Variable Display", "Segoe UI", sans-serif`, letterSpacing: peso === 700 ? `${-0.025 * tam}px` : '0px' });
      max = lineas[i] ?? lineas;
      let l = corta(ancho);
      if (peso === 700) for (let a = ancho - 20, otra; a > ancho / 2 && (otra = corta(a)).length === l.length && otra.every((x) => c.measureText(x).width <= a); a -= 20) l = otra; // un título, con las líneas parecidas de largas
      r = { font: c.font, letterSpacing: c.letterSpacing, tam, l };
      if (l.length <= max && l.every((x) => c.measureText(x).width <= ancho)) break;
    }
    if (r.l.length > max) { r.l.length = max; r.l[max - 1] += '…'; }
    escritos.set(clave, r);
    return r;
  };
  const escribe = ({ font, letterSpacing, tam, l }, x, y, alto) => { Object.assign(c, { font, letterSpacing, fillStyle: '#fff', textAlign: 'left', textBaseline: 'alphabetic' }); l.forEach((s, i) => c.fillText(s, x, y + tam * 0.79 + i * tam * alto)); };

  const hueco = (im) => { const [x, y, w, h] = movil ? [1000, 40, 800, 1000] : [240, 40, 1440, 900], k = Math.min(w / im.width, h / im.height); return [x + (w - im.width * k) / 2, y + (h - im.height * k) / 2, im.width * k, im.height * k]; };
  const BORDE = movil ? 13 : 0, R = movil ? 46 : 14;
  /** La ventana (o el móvil) con su foto. [cx, cy, z] es a dónde mira la cámara y cuánto se acerca. */
  const ventana = (im, [cx, cy, z], { alfa = 1, sombra, solo }) => {
    const [x, y, w, h] = hueco(im), k = `${w}x${h}`;
    if (!sombras.has(k)) { const s = new OffscreenCanvas(w + 240, h + 240).getContext('2d'); Object.assign(s, { shadowColor: 'rgb(0 0 0 / .42)', shadowBlur: 70, shadowOffsetY: 26, fillStyle: '#0c0e12' }); s.beginPath(); s.roundRect(120 - BORDE, 120 - BORDE, w + BORDE * 2, h + BORDE * 2, R + BORDE); s.fill(); sombras.set(k, s.canvas); }
    c.save();
    c.globalAlpha = alfa;
    if (sombra) c.drawImage(sombras.get(k), x - 120, y - 120);
    c.beginPath(); c.roundRect(x, y, w, h, R); c.clip();
    if (solo) { const [a, b, d, e] = solo; c.beginPath(); c.rect(x + ((a - cx) * z + 0.5) * w, y + ((b - cy) * z + 0.5) * h, d * z * w, e * z * h); c.clip(); }
    c.drawImage(im, (cx - 0.5 / z) * im.width, (cy - 0.5 / z) * im.height, im.width / z, im.height / z, x, y, w, h);
    c.restore();
  };
  const FLECHA = new Path2D('M2 1.5v18l4.6-4.3 3 7 3.3-1.4-3-6.9h6.4z');

  async function cuadro(t) {
    const vista = sitio(g.camara, t), [baja] = sitio(g.ventana, t), n = g.fotos.findLastIndex((f) => f.t <= t), foto = g.fotos[n], im = await trae(foto.f), k = foto.d ? entre((t - foto.t) / foto.d) : 1;
    Object.assign(c, { fillStyle: marca, globalAlpha: 1 });
    c.fillRect(0, 0, W, H);
    c.save();
    c.translate(0, baja * H);
    if (k < 1) {
      const otra = await trae(g.fotos[n - 1].f), gira = (otra.width > otra.height) !== (im.width > im.height);
      ventana(otra, vista, { sombra: true, alfa: gira ? 1 - k : 1 });
      if (foto.letras) { // lo escrito sale de izquierda a derecha, y al final lo demás que haya cambiado
        const [x, y, w, h] = foto.caja;
        if (k > 0.8) ventana(im, vista, { alfa: (k - 0.8) / 0.2 });
        ventana(im, vista, { solo: [x, y, w * entre(k / 0.8), h] });
      } else ventana(im, vista, { alfa: k, sombra: gira });
    } else ventana(im, vista, { sombra: true });
    const [x, y, w, h] = hueco(im), en = ([a, b]) => [x + ((a - vista[0]) * vista[2] + 0.5) * w, y + ((b - vista[1]) * vista[2] + 0.5) * h];
    c.save();
    c.beginPath(); c.roundRect(x, y, w, h, R); c.clip();
    for (const m of g.cajas) if (t >= m.t && t < m.hasta) {
      const [a, b] = en(m.v), ancho = m.v[2] * vista[2] * w, alto = m.v[3] * vista[2] * h, aire = 7;
      c.globalAlpha = visto(m, t);
      for (const [lineWidth, strokeStyle] of [[9, '#fffc'], [5, marca]]) { Object.assign(c, { lineWidth, strokeStyle }); c.beginPath(); c.roundRect(a - aire, b - aire, ancho + aire * 2, alto + aire * 2, 12); c.stroke(); }
    }
    c.restore();
    for (const m of g.toques) {
      const u = (t - m.t) / 0.5;
      if (u < 0 || u >= 1) continue;
      c.globalAlpha = (1 - u) ** 1.5;
      c.beginPath(); c.arc(...en(m.v), 14 + 52 * (1 - (1 - u) ** 3), 0, 7);
      for (const [lineWidth, strokeStyle] of [[7, marca], [3, '#fff']]) { Object.assign(c, { lineWidth, strokeStyle }); c.stroke(); }
    }
    const [ra, rb, se] = sitio(g.raton, t), aprieta = g.toques.some((m) => Math.abs(t - m.t) < 0.09) ? 0.86 : 1;
    if (se > 0) {
      c.save();
      c.globalAlpha = se;
      c.translate(...en([ra, rb]));
      if (movil) { c.beginPath(); c.arc(0, 0, 27 * aprieta, 0, 7); Object.assign(c, { fillStyle: 'rgb(255 255 255 / .72)', strokeStyle: 'rgb(12 14 18 / .55)', lineWidth: 3 }); c.fill(); c.stroke(); }
      else { c.scale(2.1 * aprieta, 2.1 * aprieta); c.translate(-2, -1.5); Object.assign(c, { fillStyle: '#14181f', strokeStyle: '#fff', lineWidth: 1.6, lineJoin: 'round', shadowColor: '#0007', shadowBlur: 8, shadowOffsetY: 3 }); c.stroke(FLECHA); c.shadowColor = 'transparent'; c.fill(FLECHA); }
      c.restore();
    }
    c.restore();

    for (const m of g.titulos) if (t >= m.t && t < m.hasta) {
      const sube = (1 - suave(entre(m.t ? (t - m.t) / 0.5 : 1))) * 34;
      c.globalAlpha = visto(m, t, 0.35);
      const q = movil ? parte(m.texto, 780, m.nombre ? [150, 128, 108, 92, 78] : [88, 78, 70, 62], m.nombre ? 2 : 4, 700) : parte(m.texto, 1440, m.nombre ? [190, 160, 130, 104] : [120, 104, 92, 80], m.nombre ? [1, 1, 1, 2] : 3, 700), alto = q.l.length * q.tam * 1.06;
      escribe(q, movil ? 140 : 240, (movil ? 500 - alto : m.nombre && !m.fin ? 385 - alto : (H - alto) / 2) + sube, 1.06);
    }
    for (const m of g.rotulos) if (t >= m.t && t < m.hasta) {
      const sube = (1 - suave(entre(m.t ? (t - m.t) / 0.35 : 1))) * 16, portada = !m.t;
      c.globalAlpha = visto(m, t);
      const q = movil ? parte(m.texto, 700, [46, 42, 38, 34], 7, 500) : parte(m.texto, portada ? 1300 : 1360, portada ? [50, 46, 42] : [42, 38, 34], 2, 500);
      const [px, py] = movil ? [140, 580] : portada ? [240, 440] : [240, 1010 - (q.l.length * q.tam * 1.25) / 2];
      if (m.n) {
        const r = 25, cy = py + q.tam * 0.53 + sube;
        c.fillStyle = '#fff'; c.beginPath(); c.arc(px + r, cy, r, 0, 7); c.fill();
        Object.assign(c, { fillStyle: marca, font: '700 30px "Segoe UI Variable Display", "Segoe UI", sans-serif', letterSpacing: '0px', textAlign: 'center', textBaseline: 'middle' });
        c.fillText(m.n, px + r, cy + 1);
      }
      escribe(q, px + (m.n ? 72 : 0), py + sube, 1.25);
    }
    for (const f of fotos.keys()) if (!g.fotos.slice(Math.max(0, n - 1), n + 2).some((x) => x.f === f)) { fotos.get(f).close(); fotos.delete(f); } // cada foto abierta ocupa 16 MB
  }

  const trozos = [], tams = [], claves = [];
  let avcC, mal;
  const codifica = new VideoEncoder({ error: (e) => { mal = e; }, output(k, { decoderConfig: d } = {}) { const b = new Uint8Array(k.byteLength); k.copyTo(b); trozos.push(b); tams.push(b.length); if (k.type === 'key') claves.push(tams.length); if (d?.description) avcC ??= new Uint8Array(d.description).toBase64(); } });
  codifica.configure({ codec: 'avc1.64002a', width: W, height: H, framerate: FPS, bitrate: 12e6, avc: { format: 'avc' } });
  for (let i = 0; i < g.dura * FPS; i++) {
    await cuadro(i / FPS);
    const f = new VideoFrame(c.canvas, { timestamp: Math.round((i * 1e6) / FPS), duration: Math.round(1e6 / FPS) });
    codifica.encode(f, { keyFrame: i % (FPS * 2) === 0 });
    f.close();
    while (codifica.encodeQueueSize > 8 && !mal) await new Promise((ok) => setTimeout(ok, 1));
    if (mal) throw mal;
  }
  await codifica.flush();
  return { avcC, tams, claves, datos: new Uint8Array(await new Blob(trozos).arrayBuffer()).toBase64() };
}

/** El archivo mp4: solo vídeo, con el índice delante para que se pueda ir viendo mientras se descarga. */
function mp4({ avcC, tams, claves, datos }) {
  const numeros = (bytes, l) => { const b = Buffer.alloc(l.length * bytes); l.forEach((v, i) => b.writeUIntBE(v, i * bytes, bytes)); return b; }, n16 = (...l) => numeros(2, l), n32 = (...l) => numeros(4, l);
  const caja = (tipo, ...l) => { const b = Buffer.concat(l.map((x) => (typeof x === 'string' ? Buffer.from(x, 'latin1') : x))); return Buffer.concat([n32(b.length + 8), Buffer.from(tipo, 'latin1'), b]); };
  const escala = FPS * 1000, dura = tams.length * 1000, MATRIZ = n32(0x10000, 0, 0, 0, 0x10000, 0, 0, 0, 0x40000000);
  const ftyp = caja('ftyp', 'isom', n32(512), 'isomiso2avc1mp41');
  const moov = (empieza) => caja('moov',
    caja('mvhd', n32(0, 0, 0, escala, dura, 0x10000), n16(0x100, 0), n32(0, 0), MATRIZ, n32(0, 0, 0, 0, 0, 0, 2)),
    caja('trak', caja('tkhd', n32(3, 0, 0, 1, 0, dura, 0, 0), n16(0, 0, 0, 0), MATRIZ, n32(W * 65536, H * 65536)),
      caja('mdia', caja('mdhd', n32(0, 0, 0, escala, dura), n16(0x55c4, 0)), caja('hdlr', n32(0, 0), 'vide', n32(0, 0, 0), 'Video\0'),
        caja('minf', caja('vmhd', n32(1), n16(0, 0, 0, 0)), caja('dinf', caja('dref', n32(0, 1), caja('url ', n32(1)))),
          caja('stbl',
            caja('stsd', n32(0, 1), caja('avc1', n32(0), n16(0, 1, 0, 0), n32(0, 0, 0), n16(W, H), n32(0x480000, 0x480000, 0), n16(1), Buffer.alloc(32), n16(24, 0xffff), caja('avcC', avcC), caja('colr', 'nclx', n16(1, 1, 1), Buffer.alloc(1)))),
            caja('stts', n32(0, 1, tams.length, 1000)), caja('stss', n32(0, claves.length, ...claves)), caja('stsc', n32(0, 1, 1, tams.length, 1)), caja('stsz', n32(0, 0, tams.length, ...tams)), caja('stco', n32(0, 1, empieza)))))));
  return Buffer.concat([ftyp, moov(ftyp.length + moov(0).length + 8), n32(datos.length + 8), Buffer.from('mdat'), datos]);
}

/** Hace el vídeo de un manual ya escrito y devuelve dónde está. */
export async function presenta(carpeta) {
  if (!NAVEGADOR) throw new Error('para el vídeo hace falta Chrome, Edge o Brave');
  const m = JSON.parse(await readFile(join(carpeta, 'manual.json'), 'utf8')), nav = await chromium.launch({ executablePath: NAVEGADOR });
  try {
    const p = await nav.newPage();
    await p.route('**/*', (r) => { const n = basename(new URL(r.request().url()).pathname); return r.fulfill(n ? { path: join(carpeta, n) } : { contentType: 'text/html', body: '<!doctype html><title>Presentación</title>' }); });
    await p.goto('http://localhost/'); // comprimir vídeo solo se permite en una página segura
    const v = await p.evaluate(pinta, { g: guion(m), marca: m.marca, movil: m.movil, W, H, FPS }), archivo = join(carpeta, `Presentación de ${m.nombre.replace(/[\\/:*?"<>|\s]+/g, ' ').trim()}.mp4`);
    await writeFile(archivo, mp4({ ...v, avcC: Buffer.from(v.avcC, 'base64'), datos: Buffer.from(v.datos, 'base64') }));
    return archivo;
  } finally { await nav.close(); }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const carpeta = process.argv.slice(2).find((x) => !x.startsWith('--'));
  if (!carpeta) { console.log('Falta la carpeta de un manual ya escrito.'); process.exit(1); }
  const video = await presenta(resolve(carpeta));
  console.log(video);
  if (process.argv.includes('--abre')) spawn('explorer.exe', [video]);
}
