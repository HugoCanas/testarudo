// El resultado de una sesión: un vídeo de cada fallo, con sus pasos, y el mapa de las pantallas por las que ha pasado.
// Los datos quedan en sesion.json y la página sale solo de ahí: para quitar un aviso falso se le pone "descartado": "por qué" y se vuelve a pintar.
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { join } from 'node:path';

const { jpegjs } = createRequire('D:/IA/agentes/navegador/package.json')('playwright-core/lib/utilsBundle');
const seguro = (t) => String(t).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

const fecha = (iso) => new Date(iso).toLocaleDateString('es-ES', { day: 'numeric', month: 'long' }), cuantos = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;
const ESTILO = `:root{color-scheme:light dark;--fondo:light-dark(#fff,#12151b);--tinta:light-dark(#171a21,#eceef2);--floja:light-dark(#565d6b,#a4abb9);--raya:light-dark(#d9dce3,#2d323d);--plano:light-dark(#f1f3f6,#1b1f28);--rojo:light-dark(#c4231a,#ff7d72);--azul:light-dark(#1d4fd8,#8fb0ff);--titulos:Bahnschrift,"DIN Alternate","Segoe UI Variable Display","Segoe UI",system-ui,sans-serif}
*{box-sizing:border-box}
body{margin:0;background:var(--fondo);color:var(--tinta);font:1.0625rem/1.55 "Segoe UI Variable Text","Segoe UI",system-ui,sans-serif}
header{background:#c4231a;color:#fff;padding-block:clamp(2.5rem,7vw,5.5rem) clamp(2rem,4vw,3.25rem)}
header>div,main,footer{width:min(84rem,100% - 2.5rem);margin-inline:auto}
h1,h2{font-family:var(--titulos);text-wrap:balance;margin:0;letter-spacing:-.015em}
h1{font-size:clamp(2.4rem,6.4vw,5rem);line-height:1.02;font-weight:700}
header p{max-width:62ch;margin:1.25rem 0 0;font-size:1.1875rem;text-wrap:pretty}
.indice{list-style:none;padding:0;margin:2rem 0 0;display:grid;gap:.15rem;max-width:62rem}
.indice a{color:inherit;display:grid;grid-template-columns:2.2rem 1fr;padding:.35rem 0;text-decoration-color:#fff6;text-underline-offset:.22em}
.indice a:hover{text-decoration-color:#fff}
main{padding-block:clamp(2.5rem,5vw,4.5rem)}
.fallo{scroll-margin-top:1.5rem}
.fallo+.fallo{margin-top:clamp(3.5rem,7vw,6rem)}
h2{font-size:clamp(1.5rem,2.9vw,2.25rem);line-height:1.15;font-weight:600}
.fallo h2{display:grid;grid-template-columns:auto 1fr;gap:.9rem;align-items:baseline;margin-bottom:1.25rem}
.num{color:var(--rojo);font-variant-numeric:tabular-nums}
.cine{display:grid;grid-template-columns:minmax(0,1.75fr) minmax(17rem,1fr);gap:1.75rem;align-items:start}
video{display:block;width:100%;height:auto;background:#000;border-radius:8px}
.cinta{position:relative}.dedo{position:absolute;width:2.75rem;aspect-ratio:1;translate:-50% -50%;border-radius:50%;border:3px solid #fff;background:#1d4fd866;outline:2px solid #1d4fd8;pointer-events:none}
.de-pie{grid-template-columns:minmax(0,21rem) minmax(17rem,1fr)}
.pasos ol{margin:0;padding:0;list-style:none;counter-reset:p;max-height:34rem;overflow:auto;overscroll-behavior:contain}
.pasos li{counter-increment:p}
.pasos button{font:inherit;color:inherit;text-align:start;width:100%;border:0;background:none;border-radius:6px;cursor:pointer;overflow-wrap:anywhere}
.pasos li button{display:grid;grid-template-columns:2rem 1fr;padding:.4rem .6rem}
.pasos li button::before{content:counter(p);color:var(--floja);font-variant-numeric:tabular-nums}
.pasos button:hover{background:var(--plano)}
.pasos button[aria-current]{background:light-dark(#e3eaff,#22304f)}
:focus-visible{outline:3px solid var(--azul);outline-offset:2px}
header :focus-visible{outline-color:#fff}
.final{display:grid;gap:.85rem;margin-top:.9rem;padding:1rem .6rem 1rem;border-top:1px solid var(--raya)!important;border-radius:0 0 6px 6px!important}
.final span{display:block}.final b{display:block;font-weight:600;color:var(--floja)}.final span:last-child b{color:var(--rojo)}
.ojo{color:var(--floja);margin:.75rem .6rem 0;font-size:.9375rem}
section{margin-top:clamp(4rem,8vw,7rem)}
section p{max-width:65ch;color:var(--floja);margin:.6rem 0 1.5rem}
.mapa{overflow:auto;overscroll-behavior-inline:contain;padding:1.25rem;background:var(--plano);border-radius:8px}
.lienzo{position:relative}.lienzo svg{position:absolute;inset:0}.lienzo path{fill:none;stroke:var(--floja);stroke-width:1.75}.lienzo marker path{fill:var(--floja);stroke:none}
figure{position:absolute;margin:0}
figcaption{height:2.5rem;display:flex;gap:.75rem;align-items:center;justify-content:space-between;font-weight:600;white-space:nowrap}
figcaption small{font-weight:400;color:var(--floja);flex:none}
.foto{overflow:auto;border-radius:5px;outline:1px solid var(--raya)}
.foto div{position:relative}.foto img{display:block;width:100%;height:100%}
.foto i{position:absolute;width:11px;height:11px;margin:-5.5px;border-radius:50%;background:#1d4fd880;border:1px solid #fff}
.web{display:grid;grid-template-columns:minmax(0,22rem) minmax(0,1fr);gap:1rem 2.5rem;align-items:start;padding-block:2.25rem;border-top:1px solid var(--raya)}
.web:first-child{border-top:0;padding-top:0}
.web h2 a,.web ol a,.sueltos a{color:inherit;text-decoration-color:var(--raya);text-underline-offset:.2em}.web a:hover{text-decoration-color:currentColor}
.web p{margin:.35rem 0 1rem;color:var(--floja)}.web ol{margin:0;padding-inline-start:1.4rem}.web li{padding-block:.2rem}.web li::marker{color:var(--rojo);font-variant-numeric:tabular-nums}
.foto-web img{display:block;width:100%;height:auto;aspect-ratio:8/5;object-fit:cover;object-position:top;border-radius:6px;outline:1px solid var(--raya)}
.fuera{padding:0;margin:0;list-style:none;display:grid;gap:.75rem;max-width:65ch}.fuera b{display:block;font-weight:600}
.sueltos{display:flex;flex-wrap:wrap;gap:.4rem 1.4rem;padding:0;margin:0;list-style:none}
footer{padding-block:2rem 3rem;color:var(--floja);border-top:1px solid var(--raya)}
@media (max-width:60rem){.cine,.web{grid-template-columns:minmax(0,1fr)}.pasos ol{max-height:none}}
@media (forced-colors:active){.pasos button[aria-current]{outline:2px solid Highlight}.foto i{background:Highlight;forced-color-adjust:none}}
`;
const pagina = (titulo, cuerpo) => `<!DOCTYPE html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light dark"><title>${titulo}</title>
<style>
${ESTILO}</style></head><body>
${cuerpo}</body></html>`;

const FALLO = (f, i) => `
<article class="fallo" id="fallo-${i + 1}">
  <h2><span class="num">${i + 1}</span>${seguro(f.titulo)}</h2>
  <div class="cine${f.alto > f.ancho ? ' de-pie' : ''}">
    <div class="cinta"><video src="${f.video}" poster="${f.archivo}.png" width="${f.ancho}" height="${f.alto}" style="aspect-ratio:${f.ancho}/${f.alto}" controls muted playsinline preload="metadata"${i ? ' loading="lazy"' : ''} aria-label="Vídeo del fallo ${i + 1}: ${seguro(f.titulo)}"></video>${f.toques ? '<i class="dedo" hidden></i>' : ''}</div>
    <div class="pasos">
      <ol>${f.frases.map((p, k) => `<li><button type="button" data-t="${f.tiempos[k]?.toFixed(2) ?? 0}"${f.toques?.[k] ? ` data-toque="${f.toques[k]}"` : ''}>${seguro(p)}</button></li>`).join('')}</ol>
      <button type="button" class="final" data-t="${f.tiempos.at(-1)?.toFixed(2) ?? 0}">${f.promesa ? `<span class="promesa"><b>Lo que promete</b>«${seguro(f.promesa)}»</span>` : ''}<span><b>Tendría que pasar</b>${seguro(f.esperado)}</span><span><b>Pasa</b>${seguro(f.obtenido)}</span></button>
      ${f.igual ? '' : '<p class="ojo">En el vídeo los pasos van más despacio y la pantalla no acaba igual. A velocidad normal el fallo sale siempre.</p>'}
    </div>
  </div>
</article>`;

/** Las pantallas en columnas, según desde cuál se llegó a cada una. */
function mapa(nodos, cosa) {
  const de = new Map(nodos.map((n) => [n.z, n])), hondo = (n, v = 0) => (v < 9 && de.get(n.desde) && n.desde !== n.z ? 1 + hondo(de.get(n.desde), v + 1) : 0);
  const ANCHO = 300, HUECO = 90, alto = (n) => Math.min((ANCHO * n.h) / n.w, 420), pilas = [];
  for (const n of nodos) { const c = hondo(n); n.x = c * (ANCHO + HUECO); n.y = pilas[c] ?? 0; n.alto = alto(n); pilas[c] = n.y + n.alto + 70; }
  const nombre = (n) => {
    const padre = new Set((n.desde ?? '').split(' | ')), nuevo = n.z.split(' | ').filter((t) => !padre.has(t));
    return !de.get(n.desde) ? `Al abrir ${cosa}` : nuevo.map((t) => /"(.+)"/s.exec(t)?.[1] ?? t).join(', ') || 'Con menos cosas en pantalla';
  };
  const flecha = (n) => { const p = de.get(n.desde); if (!p || p === n) return ''; const x1 = p.x + ANCHO, y1 = p.y + 40 + Math.min(p.alto / 2, 90), y2 = n.y + 40 + Math.min(n.alto / 2, 90), x2 = n.x - 7; return `<path d="M${x1} ${y1}C${x1 + HUECO / 2} ${y1} ${x2 - HUECO / 2} ${y2} ${x2} ${y2}" marker-end="url(#punta)"/>`; };
  const W = Math.max(...nodos.map((n) => n.x + ANCHO)), H = Math.max(...pilas.filter(Boolean));
  return `<div class="mapa" tabindex="0" role="group" aria-label="Mapa de las pantallas"><div class="lienzo" style="width:${W}px;height:${H}px">
<svg width="${W}" height="${H}" aria-hidden="true"><defs><marker id="punta" viewBox="0 0 8 8" refX="6" refY="4" markerWidth="8" markerHeight="8" orient="auto"><path d="M0 0l8 4-8 4z"/></marker></defs>${nodos.map(flecha).join('')}</svg>
${nodos.map((n, i) => `<figure style="left:${n.x}px;top:${n.y}px;width:${ANCHO}px"><figcaption>${seguro(nombre(n))}<small>${n.toques.length} ${n.toques.length === 1 ? 'toque' : 'toques'}</small></figcaption><div class="foto" style="height:${n.alto}px"><div style="aspect-ratio:${n.w}/${n.h}"><img src="zona-${i + 1}.jpg" alt="" loading="lazy" width="${n.w}" height="${n.h}">${n.toques.map((t) => `<i style="left:${(((t.x + t.w / 2) / n.w) * 100).toFixed(2)}%;top:${(((t.y + t.h / 2) / n.h) * 100).toFixed(2)}%"></i>`).join('')}</div></div></figure>`).join('\n')}
</div></div>`;
}

/** Escribe index.html con lo que dice sesion.json. */
export async function pinta(destino) {
  const s = JSON.parse(await readFile(join(destino, 'sesion.json'), 'utf8')), fallos = s.fallos.filter((f) => !f.descartado), fuera = s.fallos.filter((f) => f.descartado);
  const titular = fallos.length ? `Ha encontrado ${cuantos(fallos.length, 'fallo', 'fallos')}` : 'No ha encontrado nada que falle';
  await writeFile(join(destino, 'index.html'), pagina(`${seguro(s.nombre)}: ${titular.toLowerCase()} · Testarudo`, `<header><div><h1>${titular} en ${seguro(s.nombre)}</h1>
<p>Testarudo ha usado ${s.cosa} durante ${Math.round(s.minutos)} minutos: la ha abierto ${s.pasadas === 1 ? 'una vez' : `${s.pasadas} veces`} y ha dado ${s.pasos} pasos.${fallos.length ? ' Cada fallo se ha repetido después dos veces sin IA, y las dos ha vuelto a salir.' : ''}</p>
${s.corte ? `<p><b>Está incompleto:</b> solo acabó ${s.hechas} de las ${s.vueltas} vueltas, porque ${seguro(s.corte)}. Puede haber fallos que no ha llegado a ver.</p>` : ''}
${fallos.length ? `<ol class="indice">${fallos.map((f, i) => `<li><a href="#fallo-${i + 1}"><span>${i + 1}</span><span>${seguro(f.titulo)}</span></a></li>`).join('')}</ol>` : ''}</div></header>
<main>${fallos.map(FALLO).join('')}
${fuera.length ? `<section><h2>Descartado al revisarlo</h2><p>También apuntó esto, pero no es un fallo.</p><ul class="fuera">${fuera.map((f) => `<li><b>${seguro(f.titulo)}</b> ${seguro(f.descartado)}</li>`).join('')}</ul></section>` : ''}
<section><h2>Por dónde ha pasado</h2><p>Cada punto azul es un sitio donde ha pulsado o escrito. Las flechas dicen desde qué pantalla llegó a cada una.</p>${mapa(s.zonas, s.cosa)}</section>
<section><h2>Lo que no ha tocado</h2><p>${s.faltan.length ? 'Estos controles los ha visto pero no los ha usado, así que de ellos no puede decir nada.' : 'Nada: ha usado todos los controles que ha visto.'}</p>${s.faltan.length ? `<ul class="sueltos">${s.faltan.slice(0, 60).map((t) => `<li>${seguro(t.replace(/^\w+ "(.*)"$/s, '$1') || t)}</li>`).join('')}</ul>` : ''}</section></main>
<footer>Hecho en este PC con Hermes y Qwen4.</footer>
<script type="module">
const quieto = matchMedia('(prefers-reduced-motion: reduce)');
for (const f of document.querySelectorAll('.fallo')) {
  const v = f.querySelector('video'), bs = [...f.querySelectorAll('[data-t]')], dedo = f.querySelector('.dedo');
  bs.forEach((b) => b.addEventListener('click', () => { v.currentTime = Number(b.dataset.t); v.play(); }));
  v.addEventListener('timeupdate', () => { const i = bs.findLastIndex((b) => Number(b.dataset.t) <= v.currentTime + 0.05), { t, toque } = bs[i]?.dataset ?? {}; if (dedo) { dedo.hidden = !toque || v.currentTime > Number(t) + 1.4; if (toque) [dedo.style.left, dedo.style.top] = toque.split(',').map((x) => x + '%'); } bs.forEach((b, k) => { if (k !== i) return b.removeAttribute('aria-current'); if (b.ariaCurrent) return; b.setAttribute('aria-current', 'step'); const l = b.closest('ol'); if (l) l.scrollTop = b.offsetTop - l.offsetTop - l.clientHeight / 2; }); });
}
// Cada vídeo empieza solo la primera vez que se ve entero; si tú lo paras, se queda parado.
const vigia = new IntersectionObserver((es) => es.forEach(({ isIntersecting, target }) => { if (isIntersecting && !quieto.matches && !target.dataset.visto) { target.dataset.visto = 1; target.play().catch(() => {}); } else if (!isIntersecting) target.pause(); }), { threshold: 0.7 });
document.querySelectorAll('video').forEach((v) => vigia.observe(v));
</script>`));
}

export async function informe({ c, destino, nombre, carpeta, donde, minutos, vueltas, hechas, corte }) {
  await mkdir(destino, { recursive: true });
  const fallos = [];
  for (let i = 0; i < c.fallos.length; i += 3) fallos.push(...(await Promise.all(c.fallos.slice(i, i + 3).map(async (f, k) => { const archivo = `fallo-${i + k + 1}`; await writeFile(join(destino, `${archivo}.png`), f.foto); return { titulo: f.titulo, promesa: f.promesa, esperado: f.esperado, obtenido: f.obtenido, archivo, pasos: f.hechos.map((h) => h.paso), frases: f.hechos.map((h) => c.manos.dicho(h.paso)), ...(await c.manos.graba(donde, f, destino, archivo)) }; }))));
  const zonas = await Promise.all([...c.zonas].slice(0, 14).map(async ([z, { foto, toques, desde }], i) => { await writeFile(join(destino, `zona-${i + 1}.jpg`), foto); const { width: w, height: h } = jpegjs.decode(foto); return { z, desde, toques, w, h }; }));
  await writeFile(join(destino, 'sesion.json'), JSON.stringify({ nombre, carpeta, cosa: c.manos.COSA.la, acaba: new Date().toISOString(), minutos, vueltas, hechas, corte, pasadas: c.pasadas.length, pasos: c.pasadas.reduce((s, p) => s + p.hechos.length, 0), faltan: c.sinTocar(), fallos, zonas }, null, 1));
  await pinta(destino);
  return fallos;
}

/** La lista de todo lo probado, con la última sesión de cada cosa. Las copias rotas del examen no salen. */
export async function portada(sesiones) {
  const todas = (await Promise.all((await readdir(sesiones)).map(async (d) => ({ d, ...JSON.parse(await readFile(join(sesiones, d, 'sesion.json'), 'utf8').catch(() => '{}')) })))).filter((s) => s.acaba && !/[\\/]examen[\\/]/.test(s.carpeta)).sort((a, b) => a.acaba.localeCompare(b.acaba));
  const webs = [...new Map(todas.map((s) => [s.carpeta, { ...s, fallos: s.fallos.filter((f) => !f.descartado) }])).values()].sort((a, b) => b.fallos.length - a.fallos.length), malas = webs.filter((w) => w.fallos.length), n = malas.reduce((x, w) => x + w.fallos.length, 0), que = webs.some((w) => w.cosa === 'la app') ? ['programa', 'programas'] : ['web', 'webs'];
  await writeFile(join(sesiones, 'index.html'), pagina('Testarudo', `<header><div><h1>${n ? `${cuantos(n, 'fallo', 'fallos')} en ${cuantos(malas.length, ...que)}` : webs.length ? 'Nada que falle' : 'Todavía no ha probado nada'}</h1>
<p>${webs.length ? `Testarudo ha usado ${cuantos(webs.length, ...que)} como una persona, durante ${Math.round(webs.reduce((x, w) => x + w.minutos, 0))} minutos en total. De cada fallo hay un vídeo y los pasos para repetirlo.` : 'Arrastra una carpeta encima de testarudo.bat.'}</p></div></header>
<main>${malas.map((w) => `<article class="web"><a class="foto-web" href="${w.d}/index.html" tabindex="-1" aria-hidden="true"><img src="${w.d}/${w.fallos[0].archivo}.png" alt="" width="1280" height="800" loading="lazy"></a>
<div><h2><a href="${w.d}/index.html">${seguro(w.nombre)}</a></h2><p>${cuantos(w.fallos.length, 'fallo', 'fallos')} · ${Math.round(w.minutos)} min · ${fecha(w.acaba)}${w.corte ? ' · incompleto' : ''}</p><ol>${w.fallos.map((f, i) => `<li><a href="${w.d}/index.html#fallo-${i + 1}">${seguro(f.titulo)}</a></li>`).join('')}</ol></div></article>`).join('\n')}
${webs.length > malas.length ? `<section><h2>Sin fallos</h2><p>En estas no ha encontrado nada. No quiere decir que no lo haya.</p><ul class="sueltos">${webs.filter((w) => !w.fallos.length).map((w) => `<li><a href="${w.d}/index.html">${seguro(w.nombre)}</a>${w.corte ? ' (incompleto)' : ''}</li>`).join('')}</ul></section>` : ''}</main>
<footer>Hecho en este PC con Hermes y Qwen4.</footer>`));
  return join(sesiones, 'index.html');
}
