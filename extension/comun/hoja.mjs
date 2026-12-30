// La página de una guía o de un aviso, con sus fotos y sus marcas, lista para mandarla suelta. Sin pedir nada de fuera, porque la usan el programa y la extensión del navegador.
import { seguro } from './frases.mjs';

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
dialog{border:0;background:#0b0d12;color:#fff;width:100vw;height:100dvh;max-width:none;max-height:none;margin:0;padding:clamp(.75rem,2vw,1.5rem)}dialog[open]{display:grid;grid-template-rows:minmax(0,1fr) auto;gap:1rem}
.grande{display:grid;place-items:center;container-type:size}.grande .foto{cursor:zoom-out;border-radius:8px;overflow:hidden;width:min(100cqw,100cqh*var(--forma,1.6))}
.lee{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:.75rem 1.5rem;align-items:end;min-height:3.5rem}.lee ol{position:static;gap:.35rem}.lee nav{display:flex;gap:.5rem}
.boton{font:inherit;font-weight:600;line-height:1;padding:.8rem 1.15rem;border:0;border-radius:8px;background:var(--marca);color:#fff;cursor:pointer}.boton:hover{filter:brightness(1.12)}.boton:disabled{opacity:.4;cursor:default;filter:none}.boton.otro{background:light-dark(#e6e9ee,#2a303b);color:var(--tinta)}
header .boton{margin-top:1.5rem;background:#fff;color:var(--marca)}
.dato{max-width:62ch;margin:0 0 1.75rem;display:grid;gap:.35rem}.dato h2,.dentro h2{font-size:1rem;font-weight:700;color:var(--floja);margin:0}.dato p{margin:0;font-size:1.25rem;line-height:1.45;white-space:pre-line;text-wrap:pretty}
.dentro{margin-top:clamp(2.5rem,5vw,4rem);display:grid;gap:.5rem}.dentro h2:not(:first-child){margin-top:1.25rem}.dentro ul{margin:0;padding:0;list-style:none;display:grid;gap:.35rem}.dentro li{display:block;font-size:1rem;overflow-wrap:anywhere}.dentro li::before{content:none}.dentro p{margin:0}
.pie{margin-top:clamp(2.5rem,6vw,4.5rem);padding-top:1.5rem;border-top:1px solid var(--raya);display:flex;flex-wrap:wrap;gap:.75rem 1rem;align-items:center}
.pie p{flex-basis:100%;margin:0;color:var(--floja)}
:focus-visible{outline:3px solid var(--marca);outline-offset:3px}header :focus-visible{outline-color:#fff}
@media (max-width:56rem){.escena{grid-template-columns:minmax(0,1fr)}ol{position:static}}
@media (max-width:40rem){.lee{grid-template-columns:minmax(0,1fr)}.lee nav{justify-content:space-between}}
@page{size:A4;margin:15mm 15mm 17mm;@bottom-center{content:counter(page);font:9pt "Segoe UI",sans-serif;color:#555b68}}
@media print{:root{color-scheme:light}body{font-size:11pt}header{border-radius:3mm;padding:9mm 9mm 8mm}header>div,main{width:auto;margin-inline:0}header a{text-decoration:none}h1{font-size:26pt}header p{font-size:11.5pt;margin-top:3mm}main{padding:8mm 0 0}.pie,dialog,header .boton{display:none}
  .escena{grid-template-columns:minmax(0,1fr);gap:3.5mm;break-inside:avoid}.escena+.escena{margin-top:9mm}ol{position:static;gap:1.8mm}li,.fin{font-size:11.5pt}li{grid-template-columns:7mm 1fr;gap:2.5mm}li::before{width:6.4mm;height:6.4mm;font-size:9.5pt}figure{border-radius:2mm;max-width:158mm}.sitio{padding:1.2mm 3mm;font-size:8.5pt}}`;
const CANDADO = '<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6.2"/><path d="M1.8 8h12.4M8 1.8c4.2 4 4.2 8.400 0 12.400M8 1.800c-4.200 4-4.200 8.400 0 12.400"/></svg>';
/** Una dirección, como se le dice a una persona: sin https ni www. */
export const sitio = (u, titulo = '') => { try { const x = new URL(u); return /^(127\.0\.0\.1|localhost)$/.test(x.hostname) ? titulo || (x.pathname === '/' ? x.host : decodeURI(x.pathname)) : decodeURI(`${x.host.replace(/^www\./, '')}${x.pathname}`).replace(/\/$/, ''); } catch { return ''; } };

/** De una foto en puntos (cuatro números cada uno): tapa esos trozos de verdad, que lo de debajo se borra y no se puede recuperar, y dice hasta qué fila llega lo que se ve, sin lo vacío de abajo. */
export function recorta(d, ancho, alto, tapa = [], cajas = []) {
  const aire = Math.round(alto / 400);
  for (const [x, y, w, h] of tapa) {
    const [x1, y1, x2, y2] = [(x / 100) * ancho - aire, (y / 100) * alto - aire, ((x + w) / 100) * ancho + aire, ((y + h) / 100) * alto + aire].map((v, i) => Math.round(Math.max(0, Math.min(i % 2 ? alto : ancho, v))));
    for (let f = y1; f < y2; f++) for (let c = x1; c < x2; c++) { const i = (f * ancho + c) * 4; d[i] = 186; d[i + 1] = 192; d[i + 2] = 204; }
  }
  // La última fila con algo: las de debajo son todas iguales y de un solo color
  const W = ancho * 4, igual = (a, b) => Math.abs(d[a] - d[b]) + Math.abs(d[a + 1] - d[b + 1]) + Math.abs(d[a + 2] - d[b + 2]) < 12, fondo = (alto - 1) * W;
  let f = alto - 1; for (; f > 0; f--) { let c = 0; while (c < W && igual(f * W + c, fondo)) c += 4; if (c < W) break; }
  const queda = Math.min(alto, Math.ceil(Math.max(f + alto * 0.06, alto * 0.3, ...cajas.filter(Boolean).map((c) => ((c[1] + c[3] + 5) / 100) * alto))));
  return queda > alto * 0.94 ? alto : queda;
}
/** El color de una web, sacado de una foto: el más vivo, oscurecido hasta que encima se lean bien las letras blancas. */
export function colorDe(data) {
  const suma = new Map();
  for (let i = 0; i < data.length; i += 28) { const v = [data[i], data[i + 1], data[i + 2]], vivo = (Math.max(...v) - Math.min(...v)) / 255, k = v.map((x) => x >> 4).join(); if (vivo > 0.25) { const s = suma.get(k) ?? [0, v]; s[0] += vivo ** 2; suma.set(k, s); } }
  let [, v] = [...suma.values()].sort((a, b) => b[0] - a[0])[0] ?? [0, [32, 36, 46]];
  const luz = (c) => c.map((x) => ((x / 255) <= 0.04045 ? x / 255 / 12.92 : ((x / 255 + 0.055) / 1.055) ** 2.4)).reduce((s, x, i) => s + x * [0.2126, 0.7152, 0.0722][i], 0);
  while (1.05 / (luz(v) + 0.05) < 5.5) v = v.map((x) => x * 0.94);
  return `rgb(${v.map(Math.round).join(' ')})`;
}

/** Va dentro de la guía: verla de paso en paso, con la foto en grande, y el botón que la copia entera, con sus fotos, para pegarla en un documento o en un correo. */
export function vida(t) {
  const d = document.querySelector('dialog'), pone = (s) => d.querySelector(s), [antes, luego] = d.querySelectorAll('nav button'); let va = 0, junta = [];
  // Lo que no tiene foto («Entra en…») se lee con la siguiente
  const hojas = [...document.querySelectorAll('.escena')].flatMap((e) => { junta.push(...e.querySelectorAll('li,.fin')); if (!e.querySelector('.foto')) return []; const h = { foto: e.querySelector('.foto'), textos: junta }; junta = []; return [h]; });
  function ve(i) {
    va = Math.max(0, Math.min(hojas.length - 1, i)); const { foto, textos } = hojas[va], im = foto.querySelector('img'), copia = foto.cloneNode(true);
    d.style.setProperty('--forma', im.naturalWidth / im.naturalHeight); copia.setAttribute('aria-label', t.cierra); pone('.grande').replaceChildren(copia); pone('ol').replaceChildren(...textos.filter((x) => x.matches('li')).map((x) => x.cloneNode(true))); pone('.fin').textContent = textos.filter((x) => x.matches('.fin')).map((x) => x.textContent).join(' ');
    antes.disabled = !va; luego.textContent = va === hojas.length - 1 ? t.cierra : t.sigue; if (!d.open) d.showModal(); luego.focus({ preventScroll: true });
  }
  document.addEventListener('click', (ev) => {
    if (ev.target.closest('.empieza')) return ve(0);
    const f = ev.target.closest('.foto'); if (f) return d.open ? d.close() : ve(hojas.findIndex((h) => h.foto === f));
  });
  antes.addEventListener('click', () => ve(va - 1)); luego.addEventListener('click', () => (va === hojas.length - 1 ? d.close() : ve(va + 1)));
  d.addEventListener('keydown', (ev) => { if (ev.key === 'ArrowRight' && va < hojas.length - 1) ve(va + 1); if (ev.key === 'ArrowLeft') ve(va - 1); });
  d.addEventListener('click', (ev) => { if (ev.target === d) d.close(); });
  document.querySelector('.imprime').addEventListener('click', () => window.print());
  const b = document.querySelector('.copia'), dice = document.querySelector('.pie p'), marca = getComputedStyle(document.body).getPropertyValue('--marca');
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
    for (const e of document.querySelectorAll('.dato,.escena,.dentro')) {
      if (!e.matches('.escena')) { for (const x of e.children) { h += x.matches('h2') ? `<p><b>${limpio(x.textContent)}</b></p>` : `<p>${[...(x.matches('ul') ? x.children : [x])].map((y) => limpio(y.textContent).replaceAll('\n', '<br>')).join('<br>')}</p>`; solo += `${x.innerText}\n`; } solo += '\n'; continue; }
      for (const l of e.querySelectorAll('li,.fin')) { const n = l.getAttribute('value'); h += `<p>${n ? `<b>${n}.</b> ` : ''}${limpio(l.textContent)}</p>`; solo += `${n ? `${n}. ` : ''}${l.textContent}\n`; }
      if (e.querySelector('.foto')) h += `<p><img src="${fotos[i++]}" width="640"></p>`;
    }
    try { await navigator.clipboard.write([new ClipboardItem({ 'text/html': new Blob([h], { type: 'text/html' }), 'text/plain': new Blob([solo], { type: 'text/plain' }) })]); dice.textContent = t.copiada; } catch { dice.textContent = t.mal; }
  });
}


/** Lo que dice la página mientras se usa. */
export const textosDe = (di) => ({ copiada: di`Copiada. Ya la puedes pegar donde quieras.`, mal: di`No se ha podido copiar. Prueba a abrir la guía en Chrome o en Edge.`, sigue: di`Siguiente`, cierra: di`Cerrar` });
/**
 * La página entera de la guía `g`, en el idioma de `di`. `foto(e)` da la dirección de la foto de una escena, y `marca` es el color de la web.
 * Si `g.fallo` está, no es una guía sino un aviso: lleva delante lo que pasa y lo que tendría que pasar, detrás lo que ha dado error por dentro y, sin que se vea, lo que Testarudo necesita para repetirlo.
 */
export function paginaGuia(g, { di, IDIOMA, LENGUA, marca, foto }) {
  let n = 0; const total = g.escenas.flatMap((e) => e.pasos).length, donde = g.donde && sitio(g.donde), cuando = new Date(g.hecha).toLocaleDateString(LENGUA, { day: 'numeric', month: 'long', year: 'numeric' }), que = g.que?.trim() || di`Son ${total} pasos.`, f = g.fallo;
  const MARCA = ({ caja: c, n }) => (c ? `<i class="marca${c[1] < 3 ? ' alta' : ''}${c[0] + c[2] > 97.5 ? ' fuera' : ''}" style="left:${c[0]}%;top:${c[1]}%;width:${c[2]}%;height:${c[3]}%" aria-hidden="true">${n ? `<b>${n}</b>` : ''}</i>` : '');
  const FOTO = (e, alt, van = []) => (e.foto ? `<figure>${sitio(e.url, e.titulo) ? `<div class="sitio">${CANDADO}<span>${seguro(sitio(e.url, e.titulo))}</span></div>` : ''}<button type="button" class="foto" aria-label="${seguro(`${alt}. ${di`Verla en grande`}`)}"><img src="${foto(e)}" alt="" width="${e.mide[0]}" height="${e.mide[1]}">${van.map(MARCA).join('')}</button></figure>` : '');
  const partes = g.escenas.map((e) => { const van = e.pasos.map((p) => ({ ...p, n: ++n })); return `<section class="escena"><ol>${van.map((p) => `<li value="${p.n}"><span>${seguro(p.dicho)}</span></li>`).join('')}</ol>${FOTO(e, van.length > 1 ? di`La pantalla en los pasos ${van.map((p) => p.n).join(', ')}` : di`La pantalla en el paso ${van[0].n}`, van)}</section>`; });
  partes.push(`<section class="escena"><p class="fin">${seguro(g.final.dicho)}</p>${FOTO(g.final, di`La pantalla al acabar`)}</section>`);
  const DATO = (que, t) => (t?.trim() ? `<div class="dato"><h2>${que}</h2><p>${seguro(t.trim())}</p></div>` : ''), LISTA = (l) => `<ul>${l.map((x) => `<li>${seguro(x)}</li>`).join('')}</ul>`;
  const dentro = f ? `<section class="dentro">${f.malos?.length ? `<h2>${di`Lo que ha dado error por dentro`}</h2>${LISTA(f.malos)}` : ''}<h2>${di`Con qué se ha visto`}</h2><p>${seguro(f.equipo)}</p></section>` : '';
  const T = textosDe(di), hayFotos = [...g.escenas, g.final].some((e) => e.foto);
  return `<!DOCTYPE html>
<html lang="${IDIOMA}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light dark"><title>${seguro(g.titulo)}</title><style>${ESTILO}</style></head>
<body style="--marca:${marca}"><header><div><h1>${seguro(g.titulo)}</h1><p>${donde ? `${di`Empieza en ${'\u0001'}.`.replace('\u0001', () => `<a href="${seguro(g.donde)}">${seguro(donde)}</a>`)} ` : g.programas?.length ? `${seguro(di`Se hace con ${new Intl.ListFormat(LENGUA).format(g.programas)}.`)} ` : ''}${seguro(que)} ${f ? di`Visto el ${cuando}.` : di`Hecha el ${cuando}.`}</p>${hayFotos ? `<button type="button" class="boton empieza">${di`Verla paso a paso`}</button>` : ''}</div></header>
<main>${f ? DATO(di`Qué pasa`, f.pasa) + DATO(di`Qué tendría que pasar`, f.espera) : ''}${partes.join('\n')}${dentro}<div class="pie"><button type="button" class="boton copia">${f ? di`Copiar el aviso entero` : di`Copiar la guía entera`}</button><button type="button" class="boton otro imprime">${di`Imprimir o guardar en PDF`}</button><p role="status">${di`Al copiarla se puede pegar en un documento o en un correo, con sus fotos.`}</p></div></main><dialog aria-label="${di`La foto en grande`}"><div class="grande"></div><div class="lee"><div><ol></ol><p class="fin"></p></div><nav><button type="button" class="boton otro">${di`Anterior`}</button><button type="button" class="boton">${T.sigue}</button></nav></div></dialog>${f?.repite ? `<script type="application/json" id="testarudo">${JSON.stringify(f.repite).replaceAll('<', '\\u003c')}</script>` : ''}<script>(${vida})(${JSON.stringify(T)})</script></body></html>`;
}
