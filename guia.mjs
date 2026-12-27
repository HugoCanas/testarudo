// La guía: pinta lo que se ha enseñado una vez en una página que se puede mandar suelta, en un PDF y en un texto para pegar donde haga falta.
// Todo sale de guia.json: se puede volver a pintar con node guia.mjs CARPETA
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { realpathSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { lanza, pide } from './ajustes.mjs';
import { habla } from './idioma.mjs';
import { seguro } from './informe.mjs';
import { color, imprime } from './manual.mjs';
import { enPlaywright } from './prueba.mjs';

const { jpegjs } = pide('playwright-core/lib/utilsBundle');

/** Tapa esos trozos de la foto de verdad (lo de debajo se borra, no se difumina, para que no se pueda recuperar) y le quita lo que le sobre por abajo si está vacío. Devuelve también qué parte del alto queda. */
export function apana(foto, tapa = [], cajas = []) {
  const im = jpegjs.decode(foto, { maxMemoryUsageInMB: 1024 }), aire = Math.round(im.height / 400);
  for (const [x, y, w, h] of tapa) {
    const [x1, y1, x2, y2] = [(x / 100) * im.width - aire, (y / 100) * im.height - aire, ((x + w) / 100) * im.width + aire, ((y + h) / 100) * im.height + aire].map((v, i) => Math.round(Math.max(0, Math.min(i % 2 ? im.height : im.width, v))));
    for (let f = y1; f < y2; f++) for (let c = x1; c < x2; c++) { const i = (f * im.width + c) * 4; im.data[i] = 186; im.data[i + 1] = 192; im.data[i + 2] = 204; }
  }
  // La última fila con algo: las de debajo son todas iguales y de un solo color
  const W = im.width * 4, d = im.data, igual = (a, b) => Math.abs(d[a] - d[b]) + Math.abs(d[a + 1] - d[b + 1]) + Math.abs(d[a + 2] - d[b + 2]) < 12, fondo = (im.height - 1) * W;
  let f = im.height - 1; for (; f > 0; f--) { let c = 0; while (c < W && igual(f * W + c, fondo)) c += 4; if (c < W) break; }
  const queda = Math.min(im.height, Math.ceil(Math.max(f + im.height * 0.06, im.height * 0.3, ...cajas.filter(Boolean).map((c) => ((c[1] + c[3] + 5) / 100) * im.height))));
  if (queda > im.height * 0.94) return tapa.length ? { foto: jpegjs.encode(im, 88).data, alto: im.height, queda: 1 } : { foto, alto: im.height, queda: 1 };
  return { foto: jpegjs.encode({ data: d.subarray(0, queda * W), width: im.width, height: queda }, 90).data, alto: queda, queda: queda / im.height };
}

const ESTILO = `:root{color-scheme:light dark;--fondo:light-dark(#fff,#14161b);--tinta:light-dark(#1a1d24,#eceef2);--floja:light-dark(#555b68,#a7adba);--raya:light-dark(#d8dbe2,#30343f);--plano:light-dark(#f2f4f7,#1d2129)}
*{box-sizing:border-box}
body{margin:0;background:var(--fondo);color:var(--tinta);font:1.0625rem/1.6 "Segoe UI Variable Text","Segoe UI",system-ui,sans-serif}
header{background:var(--marca);color:#fff;padding-block:clamp(2.5rem,7vw,5rem) clamp(2rem,5vw,3.5rem)}
header>div,main{width:min(76rem,100% - 2.5rem);margin-inline:auto}
h1{font:700 clamp(2.2rem,6vw,4.25rem)/1.02 "Segoe UI Variable Display","Segoe UI",system-ui,sans-serif;letter-spacing:-.025em;text-wrap:balance;margin:0;max-width:20ch}
header p{margin:1.1rem 0 0;font-size:1.125rem;max-width:62ch;text-wrap:pretty}header a{color:inherit;text-underline-offset:.2em}
main{padding-block:clamp(2.25rem,5vw,4rem) clamp(3rem,6vw,5rem)}
.escena{display:grid;grid-template-columns:minmax(15rem,1fr) minmax(0,2.5fr);gap:1rem 2.5rem;align-items:start}
.escena+.escena{margin-top:clamp(2.5rem,5vw,4rem)}
ol{list-style:none;padding:0;margin:0;display:grid;gap:.85rem;position:sticky;top:1.5rem}
li{display:grid;grid-template-columns:2rem 1fr;gap:.75rem;font-size:1.1875rem;line-height:1.45;overflow-wrap:anywhere;text-wrap:pretty}
li::before,.marca b{content:attr(value);display:grid;place-items:center;width:2rem;height:2rem;border-radius:50%;background:var(--marca);color:#fff;font:700 1rem/1 "Segoe UI",system-ui,sans-serif;font-variant-numeric:tabular-nums}
.fin{font-size:1.1875rem;line-height:1.45;margin:0;font-weight:600;text-wrap:pretty}
figure{margin:0;border:1px solid var(--raya);border-radius:10px;overflow:hidden;background:var(--plano)}
.sitio{display:flex;gap:.6rem;align-items:center;padding:.45rem .9rem;font-size:.875rem;color:var(--floja);border-bottom:1px solid var(--raya);white-space:nowrap;overflow:hidden}
.sitio span{overflow:hidden;text-overflow:ellipsis}.sitio svg{flex:none;width:.85rem;height:.85rem;fill:none;stroke:currentColor;stroke-width:1.6}
.foto{position:relative;container-type:inline-size;display:block;width:100%;padding:0;border:0;background:none;cursor:zoom-in;font:inherit}
.foto img{display:block;width:100%;height:auto}
.marca{position:absolute;box-sizing:content-box;padding:4px;margin:-6.5px 0 0 -6.5px;border:2.5px solid var(--marca);border-radius:8px;box-shadow:0 0 0 2px #fffc}
.marca b{position:absolute;inset:0 0 auto auto;translate:55% -55%;width:clamp(1.05rem,2.6cqi,2rem);height:clamp(1.05rem,2.6cqi,2rem);font-size:clamp(.68rem,1.5cqi,1.05rem);box-shadow:0 0 0 2px #fff}
.marca.alta b{translate:55% 0}.marca.fuera b{translate:0 -55%}
dialog{border:0;padding:0;background:none;max-width:none;max-height:none;width:min(98vw,calc(96vh*var(--forma,1.6)));margin:auto}dialog::backdrop{background:#000c}dialog .foto{cursor:zoom-out;border-radius:8px;overflow:hidden}
.pie{margin-top:clamp(2.5rem,6vw,4.5rem);padding-top:1.5rem;border-top:1px solid var(--raya);display:flex;flex-wrap:wrap;gap:.75rem 1rem;align-items:center}
.pie button{font:inherit;font-weight:600;line-height:1;padding:.8rem 1.15rem;border:0;border-radius:8px;background:var(--marca);color:#fff;cursor:pointer}.pie button:hover{filter:brightness(1.12)}.pie p{margin:0;color:var(--floja)}
:focus-visible{outline:3px solid var(--marca);outline-offset:3px}header :focus-visible{outline-color:#fff}
@media (max-width:56rem){.escena{grid-template-columns:minmax(0,1fr)}ol{position:static}}
@page{size:A4;margin:15mm 15mm 17mm;@bottom-center{content:counter(page);font:9pt "Segoe UI",sans-serif;color:#555b68}}
@media print{:root{color-scheme:light}body{font-size:11pt}header{border-radius:3mm;padding:9mm 9mm 8mm}header>div,main{width:auto;margin-inline:0}header a{text-decoration:none}h1{font-size:26pt}header p{font-size:11.5pt;margin-top:3mm}main{padding:8mm 0 0}.pie,dialog{display:none}
  .escena{grid-template-columns:minmax(0,1fr);gap:3.5mm;break-inside:avoid}.escena+.escena{margin-top:9mm}ol{position:static;gap:1.8mm}li,.fin{font-size:11.5pt}li{grid-template-columns:7mm 1fr;gap:2.5mm}li::before{width:6.4mm;height:6.4mm;font-size:9.5pt}figure{border-radius:2mm;max-width:158mm}.sitio{padding:1.2mm 3mm;font-size:8.5pt}}`;
const CANDADO = '<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6.2"/><path d="M1.8 8h12.4M8 1.8c4.2 4 4.2 8.400 0 12.400M8 1.800c-4.200 4-4.200 8.400 0 12.400"/></svg>';
const sitio = (u, titulo = '') => { try { const x = new URL(u); return /^(127\.0\.0\.1|localhost)$/.test(x.hostname) ? titulo || decodeURI(x.pathname) : decodeURI(`${x.host.replace(/^www\./, '')}${x.pathname}`).replace(/\/$/, ''); } catch { return ''; } };

/** Va dentro de la guía: la foto en grande al pulsarla y el botón que la copia entera, con sus fotos, para pegarla en un documento o en un correo. */
function vida(t) {
  const d = document.querySelector('dialog');
  document.addEventListener('click', (ev) => {
    const f = ev.target.closest('.foto'); if (!f) return;
    if (d.open) return d.close();
    const im = f.querySelector('img'); d.style.setProperty('--forma', im.naturalWidth / im.naturalHeight); d.replaceChildren(f.cloneNode(true)); d.showModal();
  });
  d.addEventListener('click', (ev) => { if (ev.target === d) d.close(); });
  const b = document.querySelector('.pie button'), dice = document.querySelector('.pie p'), marca = getComputedStyle(document.body).getPropertyValue('--marca');
  /** La foto con sus marcas dibujadas encima. */
  const dibuja = async (f) => {
    const im = f.querySelector('img'); await im.decode(); const c = Object.assign(document.createElement('canvas'), { width: im.naturalWidth, height: im.naturalHeight }), x = c.getContext('2d'), u = im.naturalWidth / 100, g = im.naturalWidth / 900;
    x.drawImage(im, 0, 0);
    for (const m of f.querySelectorAll('.marca')) {
      const [l, t, w, h] = ['left', 'top', 'width', 'height'].map((k, i) => (Number.parseFloat(m.style[k]) / 100) * (i % 2 ? im.naturalHeight : im.naturalWidth)), r = 1.35 * u, n = m.querySelector('b');
      for (const [ancho, tinta] of [[6 * g, '#fff'], [3 * g, marca]]) { x.lineWidth = ancho; x.strokeStyle = tinta; x.beginPath(); x.roundRect(l - 4 * g, t - 4 * g, w + 8 * g, h + 8 * g, 7 * g); x.stroke(); }
      if (!n) continue;
      const cx = Math.min(im.naturalWidth - r, l + w + 4 * g), cy = Math.max(r, t - 4 * g);
      for (const [radio, tinta] of [[r + 2 * g, '#fff'], [r, marca]]) { x.fillStyle = tinta; x.beginPath(); x.arc(cx, cy, radio, 0, 7); x.fill(); }
      Object.assign(x, { fillStyle: '#fff', font: `700 ${1.5 * u}px "Segoe UI",system-ui,sans-serif`, textAlign: 'center', textBaseline: 'middle' }); x.fillText(n.textContent, cx, cy + g / 2);
    }
    return c;
  };
  window.conMarcas = () => Promise.all([...document.querySelectorAll('main .foto')].map(async (f) => (await dibuja(f)).toDataURL('image/jpeg', 0.88)));
  b.addEventListener('click', async () => {
    const fotos = await window.conMarcas(), limpio = (x) => { const s = document.createElement('span'); s.textContent = x; return s.innerHTML; }; let i = 0, h = `<h1>${limpio(document.querySelector('h1').textContent)}</h1><p>${document.querySelector('header p').innerHTML}</p>`, solo = `${document.querySelector('h1').textContent}\n\n`;
    for (const e of document.querySelectorAll('.escena')) {
      for (const l of e.querySelectorAll('li,.fin')) { const n = l.getAttribute('value'); h += `<p>${n ? `<b>${n}.</b> ` : ''}${limpio(l.textContent)}</p>`; solo += `${n ? `${n}. ` : ''}${l.textContent}\n`; }
      if (e.querySelector('.foto')) h += `<p><img src="${fotos[i++]}" width="640"></p>`;
    }
    try { await navigator.clipboard.write([new ClipboardItem({ 'text/html': new Blob([h], { type: 'text/html' }), 'text/plain': new Blob([solo], { type: 'text/plain' }) })]); dice.textContent = t.copiada; } catch { dice.textContent = t.mal; }
  });
}

/** Guarda en `destino` la guía, con sus fotos ya tapadas, y la pinta. */
export async function guardaGuia(destino, g) {
  await mkdir(join(destino, 'fotos'), { recursive: true });
  const pon = async (e, n) => {
    if (!e.foto) return { ...e, foto: undefined };
    const { tapa, ...x } = e, { foto, alto, queda } = apana(e.foto, tapa, e.pasos?.map((p) => p.caja)), baja = (c) => c && [c[0], c[1] / queda, c[2], c[3] / queda].map((v) => Math.round(v * 100) / 100);
    await writeFile(join(destino, 'fotos', `${n}.jpg`), foto);
    return { ...x, foto: `fotos/${n}.jpg`, mide: [e.mide[0], alto], ...(e.pasos && { pasos: e.pasos.map((p) => ({ ...p, caja: baja(p.caja) })) }) };
  };
  const l = []; for (const [i, e] of g.escenas.entries()) l.push(await pon(e, i + 1));
  await writeFile(join(destino, 'guia.json'), JSON.stringify({ ...g, escenas: l, final: await pon(g.final, 'final') }, null, 1));
  return pintaGuia(destino);
}

/** Pinta la guía de esa carpeta: una página suelta con todo dentro, el PDF y el texto con sus fotos para una wiki o un README. */
export async function pintaGuia(destino) {
  const g = JSON.parse(await readFile(join(destino, 'guia.json'), 'utf8')), { di, IDIOMA, LENGUA } = habla(g.idioma), conFoto = g.escenas.find((e) => e.foto) ?? g.final, lee = async (f) => readFile(join(destino, f)), marca = conFoto.foto ? color(await lee(conFoto.foto)) : 'rgb(32 36 46)';
  let n = 0; const total = g.escenas.flatMap((e) => e.pasos).length, donde = g.donde && sitio(g.donde), cuando = new Date(g.hecha).toLocaleDateString(LENGUA, { day: 'numeric', month: 'long', year: 'numeric' });
  const MARCA = ({ caja: c, n }) => (c ? `<i class="marca${c[1] < 3 ? ' alta' : ''}${c[0] + c[2] > 97.5 ? ' fuera' : ''}" style="left:${c[0]}%;top:${c[1]}%;width:${c[2]}%;height:${c[3]}%" aria-hidden="true">${n ? `<b>${n}</b>` : ''}</i>` : '');
  const FOTO = async (e, alt, van = []) => (e.foto ? `<figure>${sitio(e.url, e.titulo) ? `<div class="sitio">${CANDADO}<span>${seguro(sitio(e.url, e.titulo))}</span></div>` : ''}<button type="button" class="foto" aria-label="${seguro(`${alt}. ${di`Verla en grande`}`)}"><img src="data:image/jpeg;base64,${(await lee(e.foto)).toString('base64')}" alt="" width="${e.mide[0]}" height="${e.mide[1]}">${van.map(MARCA).join('')}</button></figure>` : '');
  const partes = [];
  for (const e of g.escenas) { const van = e.pasos.map((p) => ({ ...p, n: ++n })); partes.push(`<section class="escena"><ol>${van.map((p) => `<li value="${p.n}"><span>${seguro(p.dicho)}</span></li>`).join('')}</ol>${await FOTO(e, van.length > 1 ? di`La pantalla en los pasos ${van.map((p) => p.n).join(', ')}` : di`La pantalla en el paso ${van[0].n}`, van)}</section>`); }
  partes.push(`<section class="escena"><p class="fin">${seguro(g.final.dicho)}</p>${await FOTO(g.final, di`La pantalla al acabar`)}</section>`);
  const que = g.que?.trim() || di`Son ${total} pasos.`, html = join(destino, 'index.html'), pdf = join(destino, `${g.titulo.replace(/[\\/:*?"<>|\s]+/g, ' ').trim().slice(0, 80) || 'guia'}.pdf`), md = join(destino, 'guia.md');
  await writeFile(html, `<!DOCTYPE html>
<html lang="${IDIOMA}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light dark"><title>${seguro(g.titulo)}</title><style>${ESTILO}</style></head>
<body style="--marca:${marca}"><header><div><h1>${seguro(g.titulo)}</h1><p>${donde ? `${di`Empieza en ${'\u0001'}.`.replace('\u0001', `<a href="${seguro(g.donde)}">${seguro(donde)}</a>`)} ` : ''}${seguro(que)} ${di`Hecha el ${cuando}.`}</p></div></header>
<main>${partes.join('\n')}<div class="pie"><button type="button">${di`Copiar la guía entera`}</button><p role="status">${di`Para pegarla en un documento o en un correo, con sus fotos.`}</p></div></main><dialog aria-label="${di`La foto en grande`}"></dialog><script>(${vida})(${JSON.stringify({ copiada: di`Copiada. Ya la puedes pegar donde quieras.`, mal: di`No se ha podido copiar. Prueba a abrir la guía en Chrome o en Edge.` })})</script></body></html>`);
  const suyos = g.escenas.flatMap((e) => e.pasos), k = suyos.findIndex((p) => p.para); // la misma guía, como prueba de Playwright, para quien programa
  if (suyos.every((p) => p.paso)) await writeFile(join(destino, 'prueba.spec.js'), enPlaywright({ titulo: g.titulo, casa: g.donde ?? 'http://localhost:5173/', pasos: suyos.map((p) => p.paso), frases: suyos.map((p) => p.dicho), para: k < 0 ? undefined : k, pone: k < 0 ? g.final.titulares ?? [] : [] }));
  const nav = await lanza();
  try {
    const p = await nav.newPage({ colorScheme: 'light' }); await p.goto(pathToFileURL(html).href);
    const fotos = await p.evaluate(() => window.conMarcas()); let i = 0; n = 0;
    await mkdir(join(destino, 'fotos-con-marcas'), { recursive: true });
    const saca = async (e) => { if (!e.foto) return ''; const f = `fotos-con-marcas/${i + 1}.jpg`; await writeFile(join(destino, f), Buffer.from(fotos[i++].split(',')[1], 'base64')); return `\n![](${f})\n`; };
    let t = `# ${g.titulo}\n\n${donde ? `${di`Empieza en ${`[${donde}](${g.donde})`}.`} ` : ''}${que}\n`;
    for (const e of g.escenas) t += `\n${e.pasos.map((x) => `${++n}. ${x.dicho}`).join('\n')}\n${await saca(e)}`;
    await writeFile(md, `${t}\n${g.final.dicho}\n${await saca(g.final)}`);
    await imprime(p, pdf);
  } finally { await nav.close(); }
  return { html, pdf, md, carpeta: destino };
}

if (process.argv[1] && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) console.log(Object.values(await pintaGuia(resolve(process.argv[2]))).join('\n'));
