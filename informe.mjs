// El resultado de una sesión: un vídeo de cada fallo, con sus pasos, y el mapa de las pantallas por las que ha pasado.
// Los datos quedan en sesion.json y la página sale solo de ahí: para quitar un aviso falso se le pone "descartado": "por qué" y se vuelve a pintar.
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { basename, join } from 'node:path';
import { pide } from './ajustes.mjs';
import { esDireccion } from './direcciones.mjs';
import { BASE, CARNERO } from './estilo.mjs';
import { seguro } from './frases.mjs';
import { di, IDIOMA, LENGUA } from './idioma.mjs';
import { VE } from './juzga.mjs';
import { ROBOTS } from './paraia.mjs';

export { seguro };
const { jpegjs } = pide('playwright-core/lib/utilsBundle');

const fecha = (iso, lengua = 'es-ES') => new Date(iso).toLocaleDateString(lengua, { day: 'numeric', month: 'long' });
/** «Desde el 3 de mayo» o, si ha sido hoy mismo, «desde las 10:30». */
const desde = (iso, y = '') => (fecha(iso) === fecha(y || new Date()) ? di`las ${new Date(iso).toLocaleTimeString(LENGUA, { hour: 'numeric', minute: '2-digit' })}` : di`el ${fecha(iso, LENGUA)}`);
export const cuantos = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;
const ESTILO = `${BASE}:root{--azul:var(--marca)}
*{box-sizing:border-box}
body{margin:0;background:var(--fondo);color:var(--tinta);font:1.0625rem/1.55 var(--texto)}
header{background:#bd2015;color:#fff;padding-block:clamp(2.5rem,7vw,5.5rem) clamp(2rem,4vw,3.25rem)}
header>div,main,footer{width:min(84rem,100% - 2.5rem);margin-inline:auto}
h1,h2{font-family:var(--titulos);text-wrap:balance;margin:0;letter-spacing:-.015em}
h1{font-size:clamp(2.1rem,5.4vw,4.5rem);line-height:1;font-weight:800;letter-spacing:-.03em}header>div{display:flow-root}header .carnero{float:inline-end;width:clamp(6rem,21vw,17rem);margin:0 0 1rem 2rem}header .ca{fill:#ffbe1a}header .cu{fill:#fff}header .mo{fill:#ffe09a}.bien header .tr{d:path("M163 207Q168 212 170 217M197 207Q192 212 190 217M156 226Q180 246 204 226")}.bien header .ce{display:none}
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
.otras{margin-top:1.75rem}.otras h4{font-size:1.125rem;margin:0 0 .35rem}.otras h5{font-size:1rem;font-weight:600;margin:1.5rem 0 .6rem}.otras p{max-width:65ch}.otras img{display:block;width:100%;height:auto;border-radius:8px;outline:1px solid var(--raya)}.otras details{margin-top:.75rem}
.lineas{padding:0;margin:0;list-style:none}.lineas li{border-top:1px solid var(--raya);padding:.55rem 0;display:grid;grid-template-columns:minmax(0,16rem) minmax(0,1fr);gap:.2rem 1.5rem}.lineas span{overflow-wrap:anywhere}.lineas code{font:.875rem/1.5 "Cascadia Code",Consolas,monospace;color:var(--floja);overflow-wrap:anywhere}@media(max-width:40rem){.lineas li{grid-template-columns:1fr}}
.bien header{background:#17663a}header a{color:inherit;text-underline-offset:.2em}
.estado{display:inline-block;margin:0 0 1rem;padding:.2rem .75rem;border-radius:99px;font-weight:600;background:light-dark(#fdeceb,#46201d)}.estado.ok{background:light-dark(#e2f4e8,#173a26)}.estado.duda{background:light-dark(#fbf0d2,#40340f)}
.par{display:grid;grid-template-columns:1fr 1fr;gap:1.25rem}.par figure{position:static}.par figcaption{height:auto;padding-bottom:.5rem}
.par.de-pie{grid-template-columns:repeat(2,minmax(0,19rem))}
.debajo{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.2fr);gap:1.25rem 2.5rem;margin-top:1.25rem;align-items:start}.debajo .pasos ol{max-height:22rem}
.fallo h3{font:600 clamp(1.2rem,1.9vw,1.5rem)/1.25 var(--titulos);margin:0 0 .75rem;text-wrap:balance}
summary{cursor:pointer;font-weight:600}details dl{margin-top:.9rem;font-size:.9375rem}
dl{margin:0;display:grid;gap:.9rem}dt{font-weight:600;color:var(--floja)}dd{margin:0;white-space:pre-line;overflow-wrap:anywhere}
.punto{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.3fr);gap:1.25rem 2.5rem;align-items:start}.punto.de-pie{grid-template-columns:minmax(0,1fr) minmax(0,19rem)}.punto img{display:block;width:100%;height:auto;border-radius:8px;outline:1px solid var(--raya)}.punto ol{margin:0;padding-inline-start:1.3rem}
pre{margin:0;padding:1rem;background:var(--plano);border-radius:8px;overflow:auto;font:.875rem/1.5 "Cascadia Code",Consolas,monospace}.punto img+pre{margin-top:1rem}
.solo{max-width:65ch}.parche{margin-top:1.5rem}.parche ins,.parche del{text-decoration:none;display:inline-block;min-width:100%}.parche ins{background:light-dark(#dff3e5,#173a26)}.parche del{background:light-dark(#fbe3e1,#46201d)}.orden{display:flex;flex-wrap:wrap;gap:.75rem 1.25rem;align-items:center}.orden code{overflow-wrap:anywhere}.orden .juntos{margin:0}
.juntos{font:inherit;font-weight:600;color:inherit;margin-top:1rem;padding:.55rem 1.1rem;border:1.5px solid currentColor;border-radius:8px;background:none;cursor:pointer}.juntos:hover{background:var(--plano)}
.api header{background:#2a2387}.llamada{padding-block:1.15rem;border-top:1px solid var(--raya)}.llamada h3{font:600 1.0625rem/1.4 "Cascadia Code",Consolas,monospace;display:grid;grid-template-columns:5rem minmax(0,1fr);margin:0;overflow-wrap:anywhere}.llamada h3 span{color:var(--azul)}
.llamada p{margin:.35rem 0 .6rem;max-width:none}.llamada code,.choques code{font:.9em "Cascadia Code",Consolas,monospace;overflow-wrap:anywhere}.llamada>:not(h3){margin-inline-start:5rem}.llamada details+details{margin-top:.6rem}.llamada pre{margin-top:.7rem;max-height:26rem}.choques{margin-top:0}
.cosas{gap:1.75rem;max-width:75ch}.cosas>li>b{font-size:1.1875rem;line-height:1.3;margin-bottom:.2rem}.cosas ul{list-style:none;margin:.5rem 0 0;padding:0}.cosas code{font:.9063rem/1.6 "Cascadia Code",Consolas,monospace;color:var(--floja);overflow-wrap:anywhere}.cosas pre{margin-top:.75rem;white-space:pre-wrap;overflow-wrap:anywhere;max-height:22rem}
main>section:first-child{margin-top:0}main>section>h2{margin-bottom:1.5rem}.prueba{display:grid;grid-template-columns:minmax(0,1.2fr) minmax(0,1fr);gap:1.5rem 3rem;align-items:start;margin-bottom:2.5rem}.prueba.sola{grid-template-columns:minmax(0,48rem)}.prueba h3{font:600 1.375rem/1.25 var(--titulos);margin:0 0 .75rem}.prueba img{display:block;width:100%;height:auto;border-radius:8px;outline:1px solid var(--raya)}.prueba .estado{margin:0 .5rem 0 0}.prueba .lineas li{grid-template-columns:minmax(0,1fr) auto;align-items:center}
.indices{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,22rem),1fr));gap:1.5rem 3rem;margin-top:2.25rem}.indices h2{font-size:1.25rem}.indices .indice{margin-top:.5rem}.aviso{scroll-margin-top:1rem}
.vistas{display:grid;grid-template-columns:minmax(0,3.46fr) minmax(0,1fr);gap:1.25rem;align-items:start}.vistas img,.aqui img{display:block;width:100%;height:auto;border-radius:8px;outline:1px solid var(--raya)}
.aviso{display:grid;grid-template-columns:minmax(0,1.15fr) minmax(0,1fr);gap:1.25rem 3rem;align-items:start;padding-block:2rem;border-top:1px solid var(--raya)}.aviso.sola{grid-template-columns:minmax(0,48rem)}.aviso h3{font:600 1.375rem/1.25 var(--titulos);margin:0 0 .5rem;text-wrap:balance}.aviso p{margin:0 0 .9rem}.aviso b{color:var(--tinta);font-weight:600}.aviso .lineas{margin-top:1.1rem}.aviso .lineas li{grid-template-columns:minmax(0,1fr) minmax(0,11rem)}.aviso .lineas small{display:block;font-size:.9375rem;color:var(--floja)}.aqui{display:grid;gap:.9rem;justify-items:start}.aqui img{width:auto;max-width:100%}
.ias>details{margin-top:1.25rem;max-width:65ch}.ias details p{margin:.75rem 0}.ias h3{font:600 1.0625rem/1.35 inherit;margin:1.25rem 0 .5rem}.ias h3 small{font-weight:400;color:var(--floja)}.ias .par{margin-bottom:1.75rem}.ias figcaption{height:auto;margin-bottom:.4rem}.ias .par img{display:block;width:100%;height:auto;border-radius:8px;outline:1px solid var(--raya)}
.tuia pre,.ias pre{flex:1 1 100%;max-height:22rem;white-space:pre-wrap;overflow-wrap:anywhere}
footer{padding-block:2rem 3rem;color:var(--floja);border-top:1px solid var(--raya)}
@media (max-width:60rem){.cine,.web,.debajo,.punto,.prueba,.aviso{grid-template-columns:minmax(0,1fr)}.pasos ol{max-height:none}}
@media (max-width:40rem){.aviso .lineas li{grid-template-columns:minmax(0,1fr)}.llamada>:not(h3){margin-inline-start:0}.par:not(.de-pie){grid-template-columns:minmax(0,1fr)}}
@media (forced-colors:active){.pasos button[aria-current]{outline:2px solid Highlight}.foto i{background:Highlight;forced-color-adjust:none}}
`;
/** `idioma`, el de lo que lleva dentro: las páginas que todavía no se traducen se quedan en español. */
export const pagina = (titulo, cuerpo, clase = '', idioma = 'es') => `<!DOCTYPE html>
<html lang="${idioma}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light dark"><title>${titulo}</title>
<style>
${ESTILO}</style></head><body${clase && ` class="${clase}"`}>
${cuerpo.replace('<header><div>', () => `<header><div>${CARNERO}`)}</body></html>`;

const FALLO = (f, i, s) => `
<article class="fallo" id="fallo-${i + 1}">
  <h2><span class="num">${i + 1}</span>${seguro(f.titulo)}</h2>
  ${f.ahora ? `<a class="estado ${ESTADO[f.ahora.estado][1]}" href="../repaso.html#${encodeURIComponent(s)}-${f.archivo}">${ESTADO[f.ahora.estado][0]} el ${fecha(f.ahora.cuando)}: ver el antes y el después</a>` : f.arreglo?.estado === 'arreglado' ? `<a class="estado ok" href="${f.arreglo.pagina}">Hermes lo ha arreglado en una copia: ver el arreglo</a>` : ''}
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

/** Qué parte de su código se ha ejecutado, en una frase. */
const NADIE = ({ funciones, usadas, faltan }) => {
  const sueltas = funciones - usadas, enteros = faltan.filter((x) => x.entero).length;
  if (!faltan.length) return `Nada: las ${funciones} funciones tuyas que hay en ella se han ejecutado al menos una vez.`;
  return `${[sueltas && `De las ${funciones} funciones tuyas que se han cargado, ${sueltas === 1 ? 'una no se ha ejecutado' : `${sueltas} no se han ejecutado`} ni una vez`, enteros && `${enteros === 1 ? 'un archivo no se ha llegado' : `${enteros} archivos no se han llegado`} ni a cargar`].filter(Boolean).join(', y ').replace(/^u/, 'U')}. O Testarudo no ha llegado hasta ahí, y entonces de eso no puede decir nada, o ya no lo usa nadie y sobra.`;
};
/** Lo que se ha comprobado promesa a promesa: lo que va bien, lo que solo le parece a la IA y lo que no se ha podido saber. Lo que falla ya sale arriba, con su vídeo. */
function PROMESAS(l = []) {
  const suelto = (x) => seguro(x.promesa.replace(/[.:]$/, '')), pon = (titulo, dice, cuales) => (cuales.length ? `<section><h2>${titulo}</h2><p>${dice}</p><ul class="fuera">${cuales.map((x) => `<li>${suelto(x)}${x.sospecha ? `. <b>Le parece que:</b> ${seguro(x.sospecha)}` : ''}</li>`).join('')}</ul></section>` : ''), bien = l.filter((x) => x.cumple), mirar = l.filter((x) => x.cumple === undefined);
  return `${pon('Lo que va bien', 'Lo ha probado y ha salido lo que tenía que salir.', bien.filter((x) => !x.opina))}${pon('Lo que parece que va bien', 'Esto no se puede medir: es lo que opina la IA después de probarlo.', bien.filter((x) => x.opina))}${pon('Míralo tú', 'La IA cree que aquí puede fallar algo, pero no está demostrado y se equivoca a menudo.', mirar.filter((x) => x.sospecha))}${pon('Lo que no ha podido saber', 'Lo ha intentado y no ha quedado claro.', mirar.filter((x) => !x.sospecha))}`;
}
/** Escribe index.html con lo que dice sesion.json. */
export async function pinta(destino) {
  const s = JSON.parse(await readFile(join(destino, 'sesion.json'), 'utf8')), fallos = s.fallos.filter((f) => !f.descartado), fuera = s.fallos.filter((f) => f.descartado);
  const titular = fallos.length ? `Ha encontrado ${cuantos(fallos.length, 'fallo', 'fallos')}` : 'No ha encontrado nada que falle';
  await writeFile(join(destino, 'index.html'), pagina(`${seguro(s.nombre)}: ${titular.toLowerCase()} · Testarudo`, `<header><div><h1>${titular} en ${seguro(s.nombre)}</h1>
<p>Testarudo ha usado ${s.cosa} durante ${Math.round(s.minutos)} minutos: la ha abierto ${s.pasadas === 1 ? 'una vez' : `${s.pasadas} veces`} y ha dado ${s.pasos} pasos.${fallos.length ? ' Cada fallo se ha repetido después dos veces sin IA, y las dos ha vuelto a salir.' : ''}</p>
${s.corte ? `<p><b>Está incompleto:</b> solo acabó ${s.hechas} de las ${s.vueltas} vueltas, porque ${seguro(s.corte)}. Puede haber fallos que no ha llegado a ver. Para que siga por donde iba, pulsa «Seguir» en el Taller.</p>` : ''}
${fallos.length ? `<ol class="indice">${fallos.map((f, i) => `<li><a href="#fallo-${i + 1}"><span>${i + 1}</span><span>${seguro(f.titulo)}</span></a></li>`).join('')}</ol>` : ''}</div></header>
<main>${fallos.map((f, i) => FALLO(f, i, basename(destino))).join('')}
${fuera.length ? `<section><h2>Descartado al revisarlo</h2><p>También apuntó esto, pero no es un fallo.</p><ul class="fuera">${fuera.map((f) => `<li><b>${seguro(f.titulo)}</b> ${seguro(f.descartado)}</li>`).join('')}</ul></section>` : ''}
${PROMESAS(s.comprobado)}
<section><h2>Por dónde ha pasado</h2><p>Cada punto azul es un sitio donde ha pulsado o escrito. Las flechas dicen desde qué pantalla llegó a cada una.</p>${mapa(s.zonas, s.cosa)}</section>
<section><h2>Lo que no ha tocado</h2><p>${s.faltan.length ? 'Estos controles los ha visto pero no los ha usado, así que de ellos no puede decir nada.' : 'Nada: ha usado todos los controles que ha visto.'}</p>${s.faltan.length ? `<ul class="sueltos">${s.faltan.slice(0, 60).map((t) => `<li>${seguro(t.replace(/^\w+ "(.*)"$/s, '$1') || t)}</li>`).join('')}</ul>` : ''}</section>${s.codigo ? `
<section><h2>El código que no se ha ejecutado</h2><p>${NADIE(s.codigo)}</p>${s.codigo.faltan.length ? `<ul class="lineas">${s.codigo.faltan.slice(0, 40).map((x) => `<li><span>${seguro(x.archivo)}${x.entero ? '' : `:${x.linea}`}</span>${x.entero ? '<span>El archivo entero: no se ha llegado a cargar.</span>' : `<code>${seguro(x.codigo)}</code>`}</li>`).join('')}</ul>${s.codigo.faltan.length > 40 ? `<p>Y ${s.codigo.faltan.length - 40} más, en sesion.json.</p>` : ''}` : ''}</section>` : ''}</main>
<footer>Hecho en este PC con ${seguro(s.quien ?? 'Hermes y Qwen4')}.</footer>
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

export async function informe({ c, destino, nombre, carpeta, donde, minutos, vueltas, hechas, corte, tiempos, codigo, quien, comprobado }) {
  await mkdir(destino, { recursive: true });
  const fallos = [], era = await readFile(join(destino, 'sesion.json'), 'utf8').then(JSON.parse, () => ({ fallos: [] })), marca = (f) => { const { descartado } = era.fallos.find((x) => x.titulo === f.titulo) ?? {}; return descartado ? { descartado } : {}; }; // si se ha seguido otro día, lo que ya habías descartado sigue descartado
  for (let i = 0; i < c.fallos.length; i += 3) fallos.push(...(await Promise.all(c.fallos.slice(i, i + 3).map(async (f, k) => { const archivo = `fallo-${i + k + 1}`; await writeFile(join(destino, `${archivo}.png`), f.foto); return { titulo: f.titulo, promesa: f.promesa, esperado: f.esperado, obtenido: f.obtenido, archivo, pasos: f.hechos.map((h) => h.paso), frases: f.hechos.map((h) => c.manos.dicho(h.paso)), ...(esDireccion(carpeta ?? '') && { como: c.como?.(f) }), ...marca(f), ...(await c.manos.graba(donde, f, destino, archivo)) }; }))));
  const zonas = await Promise.all([...c.zonas].slice(0, 14).map(async ([z, { foto, toques, desde, pasos }], i) => { await writeFile(join(destino, `zona-${i + 1}.jpg`), foto); const { width: w, height: h } = jpegjs.decode(foto); return { z, desde, pasos, toques, w, h }; }));
  await writeFile(join(destino, 'sesion.json'), JSON.stringify({ nombre, carpeta, quien, cosa: c.manos.COSA.la, acaba: new Date().toISOString(), minutos, vueltas, hechas, corte, tiempos, pasadas: c.pasadas.length, pasos: c.pasadas.reduce((s, p) => s + p.hechos.length, 0), faltan: c.sinTocar(), codigo, ...(comprobado?.length && { comprobado }), fallos, zonas }, null, 1));
  await pinta(destino);
  return fallos;
}

/** Todas las sesiones acabadas, de la más vieja a la más nueva, sin los avisos descartados. Las copias rotas del examen no salen. */
export const leidas = async (sesiones) => (await Promise.all((await readdir(sesiones)).map(async (d) => ({ d, ...JSON.parse(await readFile(join(sesiones, d, 'sesion.json'), 'utf8').catch(() => '{}')) })))).filter((s) => s.acaba && !/[\\/]examen[\\/]/.test(s.carpeta)).sort((a, b) => a.acaba.localeCompare(b.acaba)).map((s) => ({ ...s, fallos: s.fallos.filter((f) => !f.descartado) }));

/** Cómo está ahora un fallo que ya se ha repasado: qué se dice de él y de qué color. */
const ESTADO = { sigue: ['Sigue saliendo', ''], 'ya no': ['Ya no sale', 'ok'], mira: ['Ha cambiado algo: hay que mirarlo', 'duda'], corta: ['Sus pasos ya no se pueden dar', 'duda'] };
/** Lo que dice el repaso de esos fallos, en una frase. Nada si no se han repasado. */
function balance(fallos) {
  const de = (e) => fallos.filter((f) => f.ahora?.estado === e).length, [no, si] = [de('ya no'), de('sigue')], duda = de('mira') + de('corta');
  return [no && `${no} ya no ${no === 1 ? 'sale' : 'salen'}`, si && `${si} ${si === 1 ? 'sigue' : 'siguen'} saliendo`, duda && `${duda} hay que mirarl${duda === 1 ? 'o' : 'os'}`].filter(Boolean).join(' · ');
}
/** De lo que dijo un paso antes y ahora, solo lo que no es igual en los dos. */
function distintos(antes, ahora) {
  const [x, y] = [antes, ahora].map((t) => t.split('\n').map((l) => l.trim()).filter(Boolean)), solo = (a, b) => { const l = a.filter((t) => !b.includes(t)); return (l.length ? l.slice(0, 6) : a.slice(0, 6)).join('\n') + (l.length > 6 ? `\ny ${l.length - 6} cosas más` : ''); };
  return [solo(x, y), solo(y, x)];
}

/** Los dos vídeos de los mismos pasos, uno al lado del otro, y sus pasos, que mueven los dos. `uno` y `otro` son sus archivos, sin la extensión. Hace falta JUNTOS en la página. */
const pareja = (f, uno, ahora, otro) => {
  const cinta = (archivo, que) => `<figure><figcaption>${que}</figcaption><video src="${archivo}.webm" poster="${archivo}.png" width="${f.ancho}" height="${f.alto}" style="aspect-ratio:${f.ancho}/${f.alto}" controls muted playsinline preload="metadata" loading="lazy" aria-label="${que}: ${seguro(f.titulo)}"></video></figure>`;
  return `<div class="par${f.alto > f.ancho ? ' de-pie' : ''}">${cinta(uno, 'Antes')}${ahora.video ? cinta(otro, 'Ahora') : ''}</div>
${ahora.video ? '<button type="button" class="juntos">Ver los dos a la vez</button>' : ''}
<div class="debajo"><div class="pasos"><ol>${f.frases.map((p, k) => `<li><button type="button" data-t="${f.tiempos[k]?.toFixed(2) ?? 0}" data-ahora="${ahora.tiempos?.[k]?.toFixed(2) ?? ahora.tiempos?.at(-1).toFixed(2) ?? 0}">${seguro(p)}</button></li>`).join('')}</ol></div>`;
};
const JUNTOS = `<script type="module">
for (const f of document.querySelectorAll('.fallo:has(video)')) {
  const [antes, ahora] = f.querySelectorAll('video'), bs = [...f.querySelectorAll('[data-t]')];
  const pon = (b) => { antes.currentTime = b ? Number(b.dataset.t) : 0; antes.play(); if (ahora) { ahora.currentTime = b ? Number(b.dataset.ahora) : 0; ahora.play(); } };
  bs.forEach((b) => b.addEventListener('click', () => pon(b)));
  f.querySelector('.juntos')?.addEventListener('click', () => pon());
  antes.addEventListener('timeupdate', () => { const i = bs.findLastIndex((b) => Number(b.dataset.t) <= antes.currentTime + 0.05); bs.forEach((b, k) => (k === i ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current'))); });
}
</script>`;

/** La página del repaso: cada fallo en la versión de entonces y en la de ahora. */
export async function pintaRepaso(sesiones) {
  const todas = (await leidas(sesiones)).map((s) => ({ ...s, fallos: s.fallos.filter((f) => f.ahora) })).filter((s) => s.fallos.length), fallos = todas.flatMap((s) => s.fallos), quedan = fallos.filter((f) => f.ahora.estado !== 'ya no').length;
  await writeFile(join(sesiones, 'repaso.html'), pagina('Antes y después · Testarudo', `<header><div><h1>${!fallos.length ? 'Todavía no se ha repasado nada' : quedan ? `De ${cuantos(fallos.length, 'fallo', 'fallos')}, ${balance(fallos)}` : fallos.length === 1 ? 'El fallo ya no sale' : `Ya no sale ninguno de los ${fallos.length} fallos`}</h1>
<p>Un programa sin IA ha repetido los mismos pasos en la versión de entonces y en la de ahora. Pulsa un paso para verlo en los dos vídeos a la vez.</p>
<ol class="indice">${todas.map((s) => `<li><a href="#${encodeURIComponent(s.d)}"><span>${s.fallos.length}</span><span>${seguro(s.nombre)}: ${balance(s.fallos)}</span></a></li>`).join('')}</ol></div></header>
<main>${todas.map((s) => `<section id="${seguro(s.d)}"><h2>${seguro(s.nombre)}</h2><p>Encontrados el ${fecha(s.acaba)}, repetidos el ${fecha(s.fallos[0].ahora.cuando)}.</p>
${s.fallos.map((f) => { const a = f.ahora, [dice, color] = ESTADO[a.estado]; return `<article class="fallo" id="${seguro(s.d)}-${f.archivo}"><h3>${seguro(f.titulo)}</h3><span class="estado ${color}">${dice}</span>
${pareja(f, `${s.d}/${f.archivo}`, a, `${s.d}/${f.archivo.replace('fallo', 'ahora')}`)}
<dl><div><dt>Tendría que pasar</dt><dd>${seguro(f.esperado)}</dd></div><div><dt>Pasaba</dt><dd>${seguro(f.obtenido)}</dd></div>
<div><dt>Ahora</dt><dd>${seguro(a.porque ?? (a.estado === 'sigue' ? 'Exactamente lo mismo: el texto y la imagen salen iguales.' : a.cambian.length ? 'Los pasos ya no hacen lo mismo.' : `Los pasos cuentan lo mismo, pero la pantalla del final no es igual${a.foto > 0.001 ? `: cambia un ${(a.foto * 100).toFixed(1).replace('.', ',')} % de la imagen` : ''}.`))}</dd></div>
${a.cambian.length ? `<div><details><summary>Lo que cuenta cada paso, antes y ahora</summary><dl>${a.cambian.map((c) => { const [x, y] = distintos(c.antes, c.ahora); return `<div><dt>${seguro(c.dicho)}</dt><dd>Antes: ${seguro(x)}\nAhora: ${seguro(y)}</dd></div>`; }).join('')}</dl></details></div>` : ''}</dl></div></article>`; }).join('')}</section>`).join('')}</main>
<footer>Repetido en este PC${fallos.some((f) => f.ahora.porque) ? '. Donde un programa no puede decidir, Qwen4 ha comparado los dos finales' : ', sin IA'}.</footer>
${JUNTOS}`, fallos.length && !quedan ? 'bien' : ''));
  return join(sesiones, 'repaso.html');
}

/** La lista de todo lo probado, con la última sesión de cada cosa. */
export async function portada(sesiones) {
  const webs = [...new Map((await leidas(sesiones)).map((s) => [s.carpeta, s])).values()].sort((a, b) => b.fallos.length - a.fallos.length), malas = webs.filter((w) => w.fallos.length), suyos = malas.flatMap((w) => w.fallos), n = suyos.length, ya = balance(suyos), que = webs.some((w) => w.cosa === 'la app') ? ['programa', 'programas'] : ['web', 'webs'];
  await writeFile(join(sesiones, 'index.html'), pagina('Testarudo', `<header><div><h1>${n ? `${cuantos(n, 'fallo', 'fallos')} en ${cuantos(malas.length, ...que)}` : webs.length ? 'Nada que falle' : 'Todavía no ha probado nada'}</h1>
<p>${webs.length ? `Testarudo ha usado ${cuantos(webs.length, ...que)} como una persona, durante ${Math.round(webs.reduce((x, w) => x + w.minutos, 0))} minutos en total. De cada fallo hay un vídeo y los pasos para repetirlo.` : 'Arrastra una carpeta encima de testarudo.bat.'}</p>${ya && `<p>Al repetir sus pasos en la versión de ahora: ${ya}. <a href="repaso.html">Ver el antes y el después</a></p>`}</div></header>
<main>${malas.map((w) => `<article class="web"><a class="foto-web" href="${w.d}/index.html" tabindex="-1" aria-hidden="true"><img src="${w.d}/${w.fallos[0].archivo}.png" alt="" width="1280" height="800" loading="lazy"></a>
<div><h2><a href="${w.d}/index.html">${seguro(w.nombre)}</a></h2><p>${cuantos(w.fallos.length, 'fallo', 'fallos')} · ${Math.round(w.minutos)} min · ${fecha(w.acaba)}${w.corte ? ' · incompleto' : ''}</p><ol>${w.fallos.map((f, i) => `<li><a href="${w.d}/index.html#fallo-${i + 1}">${seguro(f.titulo)}</a>${f.ahora ? ` <small>(${ESTADO[f.ahora.estado][0].toLowerCase()})</small>` : f.arreglo?.estado === 'arreglado' ? ` <small>(<a href="${w.d}/${f.arreglo.pagina}">hay un arreglo hecho</a>)</small>` : ''}</li>`).join('')}</ol></div></article>`).join('\n')}
${webs.length > malas.length ? `<section><h2>Sin fallos</h2><p>En estas no ha encontrado nada. No quiere decir que no lo haya.</p><ul class="sueltos">${webs.filter((w) => !w.fallos.length).map((w) => `<li><a href="${w.d}/index.html">${seguro(w.nombre)}</a>${w.corte ? ' (incompleto)' : ''}</li>`).join('')}</ul></section>` : ''}</main>
<footer>Hecho en este PC, repitiendo los pasos de cada fallo.</footer>`, suyos.length && suyos.every((f) => f.ahora?.estado === 'ya no') ? 'bien' : ''));
  return join(sesiones, 'index.html');
}

const NOTA = { cumple: ['ok', 'Cumple'], 'a medias': ['duda', 'A medias'], falta: ['', 'Falta'], dudoso: ['duda', 'No se sabe'] };
/** Los puntos que lleva: lo que está a medias vale la mitad. Sin puntos en el enunciado, nada. */
export const nota = (puntos) => (puntos.every((p) => p.vale) ? puntos.reduce((s, p) => s + p.vale * ({ cumple: 1, 'a medias': 0.5 }[p.resultado] ?? 0), 0) : undefined);
/** La corrección de un programa, punto por punto: sale entera de examen.json. */
export async function pintaExamen(destino) {
  const { nombre, puntos, alto, minutos } = JSON.parse(await readFile(join(destino, 'examen.json'), 'utf8')), van = (r) => puntos.filter((p) => p.resultado === r).length, seguros = puntos.map((p) => ({ ...p, duda: p.revisado && p.revisado.veredicto !== 'demostrado' }));
  const sale = nota(puntos), n = (x) => x.toLocaleString('es-ES', { maximumFractionDigits: 2 });
  const cuerpo = `<header><div><h1>${sale !== undefined ? `${n(sale)} de ${n(puntos.reduce((s, p) => s + p.vale, 0))} puntos` : `Cumple ${van('cumple')} de ${puntos.length}`}</h1><p>${seguro(nombre)}, comparado con su enunciado usándolo de verdad. ${['a medias', 'falta', 'dudoso'].filter(van).map((r) => `${van(r)} ${{ 'a medias': 'a medias', falta: van(r) === 1 ? 'falta' : 'faltan', dudoso: 'sin poder comprobar' }[r]}`).join(', ') || 'No falta nada'}.</p>
<ol class="indice">${puntos.map((p, i) => `<li><a href="#p${i + 1}"><span>${i + 1}</span><span>${NOTA[p.resultado][1]}: ${seguro(p.que)}</span></a></li>`).join('')}</ol></div></header><main>${seguros.map((p, i) => `<article class="fallo" id="p${i + 1}"><h3>${i + 1}. ${seguro(p.que)}</h3><span class="estado ${NOTA[p.resultado][0]}">${NOTA[p.resultado][1]}${p.vale ? ` · vale ${n(p.vale)}` : ''}</span>
<div class="punto${alto === 'movil' ? ' de-pie' : ''}"><dl><div><dt>El enunciado</dt><dd>«${seguro(p.cita)}»</dd></div><div><dt>Lo que hace</dt><dd>${seguro(p.porque)}</dd></div>${p.duda ? `<div><dt>Ojo</dt><dd>Al revisarlo no quedó demostrado: ${seguro(p.revisado.porque)}</dd></div>` : ''}${p.prueba.pasos?.length ? `<div><dt>Los pasos</dt><dd><ol>${p.prueba.pasos.map((x) => `<li>${seguro(x.dicho)}</li>`).join('')}</ol></dd></div>` : ''}${p.prueba.busca ? `<div><dt>En el código</dt><dd>${seguro(p.prueba.busca)}</dd></div>` : ''}</dl>
<div>${p.prueba.foto ? `<img src="${p.prueba.foto}" alt="La pantalla al acabar esos pasos" loading="lazy">` : ''}${p.prueba.codigo ? `<pre>${seguro(p.prueba.codigo)}</pre>` : ''}</div></div></article>`).join('')}</main><footer>Lo ha corregido una IA en este PC en ${Math.round(minutos)} minutos. Puede equivocarse: cada punto lleva su prueba para que lo compruebes.</footer>`;
  const f = join(destino, 'index.html');
  await writeFile(f, pagina(`${nombre}: corrección`, cuerpo, van('cumple') === puntos.length ? 'bien' : ''));
  return f;
}

/** La orden para quedarse un cambio, con su botón de copiar. Si el proyecto es una carpeta de un repositorio más grande hay que decirle cuál: si no, git se salta el parche y no avisa. */
export function orden(carpeta, parche) {
  let dentro = ''; try { dentro = execFileSync('git', ['-C', carpeta, 'rev-parse', '--show-prefix'], { encoding: 'utf8', windowsHide: true, stdio: ['ignore', 'pipe', 'ignore'] }).trim(); } catch { /* no usa git, y vale igual */ }
  return `<p class="orden"><code>git -C "${seguro(carpeta)}" apply ${dentro && `--directory="${seguro(dentro)}" `}"${seguro(parche)}"</code> <button type="button" class="juntos">Copiar la orden</button></p>`;
}
export const COPIA = `<script type="module">for (const b of document.querySelectorAll('.orden button')) b.addEventListener('click', async () => { await navigator.clipboard.writeText(b.previousElementSibling.textContent); b.textContent = '${di`Copiado`}'; });</script>`;

const COMO = { arreglado: ['Arreglado', 'ok'], sigue: ['Lo ha cambiado, pero sigue fallando', ''], dudoso: ['Ha cambiado algo, pero no está claro que lo arregle', 'duda'], 'no compila': ['Lo que hizo no compila', ''], 'rompe pruebas': ['Lo que hizo rompe otras cosas', ''], 'no cambia nada': ['Lo que hizo no cambia nada', ''], 'sin cambios': ['No ha encontrado la causa', ''] };
/** Qué cambia ese arreglo en las demás pantallas: un trozo de cada una, antes y ahora. */
const OTRAS = ({ numero, otras: { miradas, cambian } }) => (!miradas ? '' : !cambian.length ? `<p class="otras">${miradas === 1 ? 'En la otra pantalla que se conoce' : `En las otras ${miradas} pantallas que se conocen`} no cambia nada.</p>` : `<div class="otras"><h4>También cambia ${cambian.length === 1 ? 'algo en otra pantalla' : `en otras ${cambian.length} pantallas`}</h4><p>De las otras ${miradas} que se conocen. Puede ser a propósito o un descuido: míralo antes de quedarte el arreglo.</p>
${cambian.map((x, k) => `<h5>${x.pasos.length ? seguro(x.pasos.join(' · ')) : 'Al abrir'}</h5>${x.error ? `<p>Ya no se llega con los mismos pasos: ${seguro(x.error)}</p>` : ''}${x.pega.length ? `<p><b>Ahora salen pegados:</b> ${x.pega.slice(0, 5).map((t) => `«${seguro(t)}»`).join(', ')}</p>` : ''}${x.fotos ? `<div class="par">${[['antes', 'Antes'], ['ahora', 'Ahora']].map(([a, que]) => `<figure><figcaption>${que}</figcaption><img src="otra-${numero}-${k + 1}-${a}.png" alt="${que} del arreglo" width="${x.ancho}" height="${x.alto}" loading="lazy"></figure>`).join('')}</div>` : ''}${x.cambia.length ? `<details><summary>Los textos que cambian</summary><pre>${seguro(x.cambia.slice(0, 20).join('\n'))}</pre></details>` : ''}`).join('\n')}</div>`);
/** Lo que propone el Arreglador: sale de arreglos.json. */
export async function pintaArreglos(destino) {
  const { nombre, carpeta, arreglos } = JSON.parse(await readFile(join(destino, 'arreglos.json'), 'utf8')), bien = arreglos.filter((a) => a.estado === 'arreglado');
  const parche = (t) => t.split('\n').filter((l) => !/^(index |diff --git |--- |new file)/.test(l)).map((l) => (l.startsWith('+++ ') ? `<b>${seguro(l.slice(6))}</b>` : l.startsWith('@@') ? '<span>…</span>' : l.startsWith('+') ? `<ins>${seguro(l)}</ins>` : l.startsWith('-') ? `<del>${seguro(l)}</del>` : seguro(l))).join('\n').trim();
  const f = join(destino, 'index.html');
  await writeFile(f, pagina(`${nombre}: arreglos`, `<header><div><h1>${bien.length ? `Arreglados ${bien.length} de ${arreglos.length}` : 'No ha podido arreglar nada'}</h1>
<p>${seguro(nombre)} sigue como estaba: la IA lo ha arreglado en una copia. Cada arreglo compila, pasa las pruebas del proyecto y, al repetir los pasos, el fallo ya no sale. Míralo y, si te convence, copia la orden y pégala en una terminal.</p>
<ol class="indice">${arreglos.map((a) => `<li><a href="#a${a.numero}"><span>${a.numero}</span><span>${COMO[a.estado][0]}: ${seguro(a.titulo)}</span></a></li>`).join('')}</ol></div></header>
<main>${arreglos.map((a) => `<article class="fallo" id="a${a.numero}"><h3>${seguro(a.titulo)}</h3><span class="estado ${COMO[a.estado][1]}">${COMO[a.estado][0]}</span>
${a.antes ? pareja({ ...a, ...a.antes }, `antes-${a.numero}`, a.ahora, `ahora-${a.numero}`) : ''}<dl${a.antes ? '' : ' class="solo"'}><div><dt>Tendría que pasar</dt><dd>${seguro(a.esperado)}</dd></div>
${a.explica ? `<div><dt>Qué ha hecho</dt><dd>${seguro(a.explica)}</dd></div>` : ''}${a.juez ? `<div><dt>${a.antes ? 'Cómo queda' : 'Por qué no vale'}</dt><dd>${seguro(a.juez)}</dd></div>` : ''}${a.antes ? `<div><dt>Comprobado</dt><dd>Compila${a.pasan ? ` y pasan las ${a.pasan} pruebas del proyecto` : '; el proyecto no tiene pruebas'}.</dd></div></dl></div>
<pre class="parche">${parche(a.parche)}</pre>${a.otras ? OTRAS(a) : ''}${orden(carpeta, join(destino, `arreglo-${a.numero}.patch`))}` : `</dl>${a.otras?.cambian.length ? OTRAS(a) : ''}`}</article>`).join('')}</main>
<footer>Hecho por una IA en este PC. Los arreglos están hechos uno encima de otro: si quieres varios, aplícalos en orden.</footer>
${JUNTOS}${COPIA}`, bien.length === arreglos.length ? 'bien' : ''));
  return f;
}

/** Lo que ocupa algo, para una persona. */
export const peso = (b, lengua = 'es-ES') => { const [n, u] = b >= 1e9 ? [b / 1e9, 'GB'] : b >= 1e6 ? [b / 1e6, 'MB'] : [Math.max(b / 1e3, b ? 1 : 0), 'KB']; return `${n.toLocaleString(lengua, { maximumFractionDigits: n < 10 && u !== 'KB' ? 1 : 0 })} ${u}`; };
const COSAS = (l) => `<ul class="fuera cosas">${l.map((x) => `<li><b>${seguro(x.que)}</b>${x.consejo ? seguro(x.consejo) : ''}${x.donde?.length ? `<ul>${x.donde.slice(0, 6).map((d) => `<li><code>${seguro(d)}</code></li>`).join('')}${x.donde.length > 6 ? `<li>y ${x.donde.length - 6} más</li>` : ''}</ul>` : ''}${x.dice ? `<pre>${seguro(x.dice)}</pre>` : ''}</li>`).join('')}</ul>`;
/** Lo que puede salir al usarlo: si hay que arreglarlo sí o sí, cómo se llama y qué hacer. */
const SALE = {
  vacia: [true, 'Se abre en blanco'], abrir: [true, 'Sale un error nada más abrir'], pulsar: [true, 'Sale un error al pulsar'], falta: [true, 'Pide un archivo que no está'],
  consola: [false, 'Se queja la consola del navegador', 'Para verlo, pulsa F12 y mira en Consola.'], tapado: [false, 'No se puede pulsar, porque algo lo tapa'], enlace: [false, 'Enlaces que no llevan a ningún sitio'],
  nada: [false, 'Al pulsarlo no se nota que haga nada', 'Puede ser a propósito, por ejemplo si todavía no hay nada que guardar.'], letras: [false, 'Las eñes y las tildes no están guardadas en UTF-8', 'En otro ordenador pueden salir mal, o no compilar. Ábrelo y vuelve a guardarlo en UTF-8.'],
  libreria: [false, 'Necesita librerías que no van en el ZIP', 'Di en el README cuáles son y cómo se ponen, o mete los .jar en la carpeta. Lo que las usa no lo he podido comprobar.'],
};
/** Si un trabajo está listo para entregar, con lo que hay que arreglar delante: sale entera de entrega.json. */
export async function pintaEntrega(destino) {
  const datos = join(destino, 'entrega.json'), j = JSON.parse(await readFile(datos, 'utf8')), { nombre, archivo, pesa, pesaba, cuantos: n, grandes, fuera, avisos, pruebas, sinProbar, segundos } = j, de = (p, x) => (pruebas.length > 1 ? `${p.titulo}: ${x[0].toLowerCase()}${x.slice(1)}` : x);
  const cosas = pruebas.flatMap((p) => [
    ...p.pasos.filter((x) => x.bien === false || (x.bien && x.dice)).map((x) => (x.bien ? { que: de(p, x.que), consejo: x.dice } : { grave: true, que: de(p, `No sale bien: ${x.que[0].toLowerCase()}${x.que.slice(1)}`), dice: x.dice })),
    ...Object.entries(SALE).flatMap(([tipo, [grave, que, consejo]]) => {
      const l = p.salen.filter((x) => x.tipo === tipo && !(tipo === 'falta' && avisos.some((a) => a.donde.some((d) => d.includes(x.dice.split('/').at(-1)))))); // si ya se ha visto leyendo el código, no se repite
      return l.length ? [{ grave, que: de(p, que), consejo, donde: Object.values(Object.groupBy(l, (x) => `${x.pagina}|${x.dice}`)).map((g) => `${g[0].pagina ? `${g[0].pagina}: ` : ''}${[[...new Set(g.map((x) => x.quien).filter(Boolean))].join(', '), g[0].dice].filter(Boolean).join(' → ')}`) }] : [];
    })]).concat(avisos), mal = cosas.filter((x) => x.grave), mira = cosas.filter((x) => !x.grave);
  const probado = pruebas.some((p) => p.abierta), entero = pruebas.every((p) => p.abierta) && !sinProbar.length, noSe = pruebas.flatMap((p) => [...(p.noSe ? [de(p, p.noSe)] : []), ...p.pasos.filter((x) => x.bien === undefined).map((x) => de(p, `${x.que}: no se ha podido comprobar. ${x.dice}`))]);
  const titulo = mal.length ? `Todavía no: ${mal.length === 1 ? 'hay una cosa' : `hay ${mal.length} cosas`} que arreglar` : !probado ? 'El ZIP está hecho, pero sin probar' : entero ? 'Listo para entregar' : 'Lo que sé probar funciona', ruta = join(destino, archivo), f = join(destino, 'index.html');
  await writeFile(datos, JSON.stringify({ ...j, titulo }, null, 1)); // lo enseña el Taller
  const COMO_VA = (x) => (x.bien ? ['ok', 'Bien'] : x.bien === undefined ? ['duda', 'No se sabe'] : ['', 'Mal']);
  await writeFile(f, pagina(`${nombre}: para entregar`, `<header><div><h1>${titulo}</h1><p><a href="${encodeURIComponent(archivo)}">${seguro(archivo)}</a> lleva ${cuantos(n, 'archivo', 'archivos')} y pesa ${peso(pesa)}. Tu carpeta ocupa ${peso(pesaba)}: lo que falta se vuelve a generar solo, o es solo para ti.${mira.length ? ` ${mal.length ? 'Además, hay' : 'Hay'} ${cuantos(mira.length, 'cosa', 'cosas')} que conviene mirar.` : ''}</p></div></header>
<main>${mal.length ? `<section><h2>Hay que arreglarlo</h2>${COSAS(mal)}</section>` : ''}${mira.length ? `<section><h2>Míralo antes de entregar</h2>${COSAS(mira)}</section>` : ''}
${pruebas.length || sinProbar.length ? `<section><h2>Lo que he hecho con el ZIP</h2><p>Lo he descomprimido en una carpeta vacía, sin nada de lo que hay en la tuya, y he hecho lo mismo que quien lo reciba. Ha tardado ${segundos < 90 ? cuantos(segundos, 'segundo', 'segundos') : `${Math.round(segundos / 60)} minutos`}.</p>
${pruebas.map((p) => `<div class="prueba${p.foto ? '' : ' sola'}"><div><h3>${seguro(p.titulo)}</h3><ul class="lineas">${p.pasos.map((x) => `<li><span>${seguro(x.que)}</span><span><b class="estado ${COMO_VA(x)[0]}">${COMO_VA(x)[1]}</b> ${x.segundos < 1 ? 'menos de 1 s' : `${x.segundos} s`}</span></li>`).join('')}</ul></div>${p.foto ? `<img src="${p.foto}" alt="Cómo se ve al abrirla" loading="lazy">` : ''}</div>`).join('')}
${noSe.map((x) => `<p>${seguro(x)}</p>`).join('')}${sinProbar.length ? `<p>Esto va en el ZIP, pero no lo sé probar: ${sinProbar.join(', ')}. Descomprímelo tú en otra carpeta y ábrelo desde ahí.</p>` : ''}</section>` : ''}
<section><h2>Lo que se queda fuera</h2>${fuera.length ? `<ul class="lineas">${fuera.toSorted((a, b) => b.ocupa - a.ocupa).slice(0, 40).map((x) => `<li><code>${seguro(x.nombre)}</code><span>${x.motivo[0].toUpperCase()}${x.motivo.slice(1)}${x.ocupa ? `. Ocupa ${peso(x.ocupa)}` : ''}</span></li>`).join('')}</ul>${fuera.length > 40 ? `<p>Y ${fuera.length - 40} más.</p>` : ''}` : '<p>Nada: va la carpeta entera.</p>'}</section>
${pesa > 5e6 ? `<section><h2>Lo que más pesa de lo que va</h2><ul class="lineas">${grandes.map((x) => `<li><code>${seguro(x.nombre)}</code><span>${peso(x.ocupa)}</span></li>`).join('')}</ul></section>` : ''}</main>
<footer><p class="orden"><code>${seguro(ruta)}</code> <button type="button" class="juntos">Copiar la ruta</button></p>Hecho sin IA, en este ordenador. Tu carpeta no se ha tocado.</footer>${COPIA}`, mal.length || !probado ? '' : 'bien'));
  return { pagina: f, titulo };
}

/** Todo lo que se mira hoy: para no decir que algo es nuevo cuando lo nuevo es mirarlo. */
export const MIRADO = Object.keys(VE);
const lista2 = new Intl.ListFormat(LENGUA), copiable = (t) => `<div class="orden"><pre tabindex="0">${seguro(t)}</pre><button type="button" class="juntos">${di`Copiar`}</button></div>`;
/** «Esto, esto otro y lo de más allá». */
const yy = (l) => l.filter(Boolean).join(` ${di`y`} `);
/** Lo que encuentra ahí una IA: si la puede leer, qué lee y qué puede hacer. Y lo que hay que pegar para que la use bien. */
function comoLaVen({ lee, entra = [], herramientas = [], formularios = [] }, avisos, { foto, sola }) {
  const de = (t) => avisos.find((a) => a.tipo === t)?.todos.length ?? 0, si = (l) => (l.length === entra.length ? di`Todas` : l.length ? lista2.format(l.map((x) => x.ia)) : di`Ninguna`), aprende = entra.filter((x) => x.aprende !== undefined), dejan = aprende.filter((x) => x.aprende), sinNombre = de('nombre'), falsos = de('falso');
  const leen = !lee?.de ? di`La portada no tiene nada escrito.` : lee.lee >= lee.de * 0.95 ? di`La portada entera, igual que tú.` : [lee.casiNada ? di`Casi nada: ${lee.lee} de las ${lee.de} palabras distintas de la portada.` : di`${lee.lee} de las ${lee.de} palabras distintas de la portada.`, lee.faltan.length && di`No les llega, por ejemplo: ${lee.faltan.map((x) => di`«${seguro(x)}»`).join(', ')}.`].filter(Boolean).join(' ');
  return `<section class="ias" id="ias"><h2>${di`Cómo la ven las IA`}</h2><p>${di`Mucha gente ya no busca: le pregunta a ChatGPT, a Claude o a Gemini. Esto es lo que encuentran aquí.`}</p>
${foto ? `<div class="par"><figure><figcaption>${di`Lo que ves tú`}</figcaption><img src="pc.jpg" alt="${di`La portada, como se ve en el navegador`}" width="1280" height="800"></figure><figure><figcaption>${di`Lo que les llega a ellas`}</figcaption><img src="${foto}" alt="${di`La misma portada sin encender sus programas`}" width="1280" height="800"></figure></div>` : ''}
<ul class="lineas"><li><span>${di`Lo que leen`}</span><span>${leen}</span></li>
<li><span>${di`Quién la puede leer para contestar`}</span><span>${si(entra.filter((x) => x.contesta))}.</span></li>
<li><span>${di`Quién se la puede quedar para aprender`}</span><span>${dejan.length ? lista2.format(dejan.map((x) => x.ia)) : di`Nadie`}.</span></li>
<li><span>${di`Lo que pueden pulsar`}</span><span>${sinNombre || falsos ? di`Hay ${yy([sinNombre && cuantos(sinNombre, di`cosa sin nombre`, di`cosas sin nombre`), falsos && cuantos(falsos, di`botón que solo va con el ratón`, di`botones que solo van con el ratón`)])}: ahí se pierden.` : di`Todo tiene su nombre, así que saben para qué sirve cada cosa.`}</span></li>
<li><span>${di`Lo que les ofreces hacer`}</span><span>${herramientas.length ? herramientas.map((x) => `<b>${seguro(x.nombre)}</b>${x.que ? `: ${seguro(x.que)}` : ''}`).join('<br>') : di`Nada en especial. Tienen que apañarse con la página, como una persona.`}</span></li></ul>
${formularios.length && !herramientas.some((x) => x.formulario) ? `<details><summary>${formularios.length === 1 ? di`Que una IA sepa rellenar tu formulario` : di`Que una IA sepa rellenar tus formularios`}</summary><p>${di`Es algo de este año y se llama WebMCP: ya lo entienden ChatGPT en el ordenador y Opera, y Chrome y Edge lo están probando. Se cambia la etiqueta <code>&lt;form</code> por esta, dejando lo demás como está. La IA lo rellena y se para: quien lo envía es la persona.`}</p>${formularios.map((f) => { const cuales = f.faltan.map((c) => `${seguro(c.nombre || c.sel)}, <code>${seguro(c.codigo)}</code>`).join('; '); return `<h3>${seguro(f.que)} <small>${di`en ${seguro(sola(f.pagina))}`}</small></h3>${copiable(f.codigo)}${f.faltan.length ? `<p>${f.faltan.length === 1 ? di`A esta casilla le falta el name, y sin él la IA no la puede rellenar: ${cuales}.` : di`A estas casillas les falta el name, y sin él la IA no las puede rellenar: ${cuales}.`}</p>` : ''}`; }).join('')}</details>` : ''}
<details><summary>${di`Un robots.txt para salir en las respuestas sin que aprendan de tu web`}</summary><p>${di`Se guarda como <code>robots.txt</code> al lado de la portada. Si ya tienes uno, añádele esto. Las IA serias lo respetan, pero es una petición, no un candado. Gemini usa el mismo permiso para las dos cosas: con esto tampoco contesta.`}</p>${copiable(ROBOTS)}</details></section>`;
}
/** Una web vista por fuera, con lo roto delante y una foto de cada sitio: sale entera de vistazo.json. */
export async function pintaVistazo(destino) {
  const datos = join(destino, 'vistazo.json'), j = JSON.parse(await readFile(datos, 'utf8')), { nombre, donde, paginas, enlaces, noLlegan = [], sinRed, salen, formularios, pulsados, copia, conAxe, clave, segundos, acaba, antes, paraIa } = j, n = paginas.length;
  // Lo mismo en varias páginas, como un enlace del pie, se cuenta una vez
  const avisos = Object.entries(VE).flatMap(([tipo, [grave, ...suyo]]) => { const [que, importa, arreglo] = suyo.map((t) => di(t)), l = salen.filter((x) => x.tipo === tipo); const junta = (l, de) => Object.values(Object.groupBy(l, de)).map((g) => ({ ...g[0], paginas: [...new Set(g.map((x) => x.pagina))], veces: new Set(g.map((x) => x.sel)).size, nuevo: g.every((x) => x.nuevo) }));
    return l.length ? [{ tipo, grave, que, importa, arreglo, sitios: tipo === 'accesible' ? junta(l, (x) => x.dice ?? '').map((g) => { const son = [...new Set(l.filter((x) => (x.dice ?? '') === (g.dice ?? '')).map((x) => x.quien).filter(Boolean))], tres = son.slice(0, 3).join(', '); return { ...g, quien: undefined, dice: `${g.dice ?? ''}${son.length ? `: ${son.length > 3 ? di`${tres} y ${son.length - 3} más` : tres}` : ''}` }; }) : junta(l, (x) => `${x.quien ?? ''}|${x.dice ?? ''}`), nuevo: l.every((x) => x.nuevo), todos: junta(l, (x) => `${x.quien ?? ''}|${x.dice ?? ''}|${x.sel ?? ''}`), fotos: l.filter((x) => x.foto && tipo !== 'sinjs') }] : []; }); // la de lo que ven las IA suele salir en blanco: sola parece que falta, y se enseña al lado de la buena
  const mal = avisos.filter((x) => x.grave), mira = avisos.filter((x) => !x.grave), titulo = mal.length ? di`Hay ${cuantos(mal.length, di`cosa rota`, di`cosas rotas`)}` : di`No he encontrado nada roto`;
  const nuevas = avisos.flatMap((a) => a.sitios).filter((x) => x.nuevo).length, arreglado = Object.entries(Object.groupBy(antes?.arreglado ?? [], (x) => x.tipo)).filter(([t]) => VE[t]), arregladas = arreglado.reduce((s, [, l]) => s + l.length, 0);
  await writeFile(datos, JSON.stringify({ ...j, titulo, rotas: mal.length, avisos: avisos.map((a) => ({ tipo: a.tipo, roto: a.grave, que: a.que, porque: a.importa, arreglo: a.arreglo, sitios: a.todos.map(({ pagina, quien, dice, sel, html, foto, nuevo }) => ({ pagina, quien, dice, selector: sel, html, foto: a.fotos.length ? foto?.archivo : undefined, ...(nuevo && { nuevo }) })) })) }, null, 1)); // lo enseña el Taller, y sirve para otros programas
  const sola = (p) => (p === '/' ? di`la portada` : p), EN = (l) => { const tres = l.slice(0, 3).map(sola).join(', '); return n > 2 && l.length >= n ? di`En todas las páginas` : l.length > 3 ? di`En ${tres} y ${l.length - 3} más` : di`En ${tres}`; };
  const mide = (x) => (x.pesa ? di`${x.dice}: pesa ${peso(x.pesa, LENGUA)} y tiene ${x.mide} px de ancho, pero se ve a ${x.seVe}` : [x.quien, x.dice].filter(Boolean).join(': ').replace(/^(el|la|un|una|the|an?) /, (t) => t[0].toUpperCase() + t.slice(1)));
  const AVISO = (a) => `<article class="aviso${a.fotos.length ? '' : ' sola'}" id="${a.tipo}"><div><h3>${seguro(a.que)}${a.nuevo ? ` <span class="estado duda">${di`Nuevo`}</span>` : ''}</h3><p>${seguro(a.importa)}</p><p><b>${di`Cómo se arregla.`}</b> ${seguro(a.arreglo)}</p>${['sinjs', 'cerrada', 'falso'].includes(a.tipo) ? `<p><a href="#ias">${di`Cómo la ven las IA`}</a></p>` : ''}
<ul class="lineas">${a.sitios.slice(0, 8).map((x) => `<li><span>${mide(x) ? seguro(x.veces > 1 && x.quien && !x.dice ? di`${mide(x)}, ${x.veces} veces` : mide(x)) : seguro(EN(x.paginas))}${x.nuevo && !a.nuevo ? ` <b>(${di`nuevo`})</b>` : ''}</span>${mide(x) ? `<small>${seguro(EN(x.paginas))}</small>` : ''}</li>`).join('')}${a.sitios.length > 8 ? `<li><span>${di`Y ${a.sitios.length - 8} más: están en la lista de abajo`}</span></li>` : ''}</ul></div>
${a.fotos.length ? `<div class="aqui">${a.fotos.map((x) => `<img src="${x.foto.archivo}" width="${x.foto.ancho}" height="${x.foto.alto}" alt="${seguro(x.quien ? di`Dónde está, rodeado en rojo: ${x.quien}, en ${sola(x.pagina)}` : di`Dónde está, rodeado en rojo, en ${sola(x.pagina)}`)}" loading="lazy">`).join('')}</div>` : ''}</article>`;
  const UNO = (a, i) => `${i + 1}. ${a.que}${a.grave ? ` (${di`está roto`})` : ''}\n${a.todos.slice(0, 25).map((x) => `   - ${[EN(x.paginas), mide(x)].filter(Boolean).join('. ')}${x.sel ? `. ${di`Selector: ${x.sel}`}` : ''}${x.html ? `. ${di`Código: ${x.html}`}` : ''}`).join('\n')}${a.todos.length > 25 ? `\n   - ${di`y ${a.todos.length - 25} más como estos`}` : ''}\n   ${di`Cómo: ${a.arreglo}`}`;
  const lista = `${di`Arregla esto en ${donde ? di`mi web, ${donde}` : di`esta web`}. Lo ha encontrado un programa que la ha abierto en un navegador de verdad, en un PC (1280 px de ancho) y en un móvil (390 px).\nVe de uno en uno, busca la causa antes de cambiar nada, no toques lo que no esté en la lista y al acabar dime qué has cambiado y dónde.`}\n\n${[...mal, ...mira].map(UNO).join('\n\n')}\n`;
  if (avisos.length) await writeFile(join(destino, 'para-tu-ia.txt'), lista);
  const f = join(destino, 'index.html'), sinMirar = [...(conAxe ? [] : [di`si la puede usar quien no ve o ve poco, porque falta una librería: escribe npm install en la carpeta de Testarudo`]), ...(pulsados ? [] : [di`qué hace cada botón`]), ...(clave ? [di`lo que hay detrás de un usuario y una contraseña`] : []), ...(sinRed ? [di`los enlaces a otras webs, porque no hay Internet`] : []), ...(formularios ? [di`lo que hace tu servidor con lo que recibe`] : [di`lo que pasa al enviar un formulario`]), di`si lo que cuenta es verdad`];
  const suya = donde ? `<a href="${seguro(donde)}">${seguro(nombre)}</a>` : seguro(nombre), hecho = [n === 1 ? di`He abierto la portada de ${suya} en un PC y en un móvil` : di`He abierto ${n} páginas de ${suya} en un PC y en un móvil`, pulsados && di`he pulsado cada botón de la portada`, formularios && di`he rellenado ${cuantos(formularios, di`formulario`, di`formularios`)}`].filter(Boolean).join(', ');
  const mejorar = mira.length && (mal.length ? di`Además, hay ${cuantos(mira.length, di`cosa que se puede`, di`cosas que se pueden`)} mejorar.` : di`Hay ${cuantos(mira.length, di`cosa que se puede`, di`cosas que se pueden`)} mejorar.`), haceDe = antes && desde(antes.cuando, acaba);
  const cambios = antes && (arregladas || nuevas ? di`Desde ${haceDe}: ${yy([arregladas && cuantos(arregladas, di`cosa arreglada`, di`cosas arregladas`), nuevas && cuantos(nuevas, di`cosa nueva`, di`cosas nuevas`)])}.` : di`Todo sigue igual que ${haceDe.replace(/^las /, 'a las ')}.`);
  const perdidos = noLlegan.length && (noLlegan.length > 1 ? di`Ojo: no ha llegado ${seguro(noLlegan[0])} ni ${cuantos(noLlegan.length - 1, di`archivo más`, di`archivos más`)}, que la web pide a otro sitio. Puede ser la conexión, y lo que salga mal puede ser por eso.` : di`Ojo: no ha llegado ${seguro(noLlegan[0])}, que la web pide a otro sitio. Puede ser la conexión, y lo que salga mal puede ser por eso.`);
  await writeFile(f, pagina(di`${seguro(nombre)}: un vistazo`, `<header><div><h1>${titulo}</h1><p>${[di`${hecho} y he comprobado ${cuantos(enlaces, di`enlace`, di`enlaces`)}.`, di`Ha tardado ${segundos < 90 ? cuantos(segundos, di`segundo`, di`segundos`) : di`${Math.round(segundos / 60)} minutos`}.`, mejorar].filter(Boolean).join(' ')}</p>${antes ? `<p>${cambios}</p>` : ''}${perdidos ? `<p>${perdidos}</p>` : ''}
${avisos.length ? `<div class="indices">${[[di`Está roto`, mal], [di`Se puede mejorar`, mira]].filter(([, l]) => l.length).map(([que, l]) => `<div><h2>${que}</h2><ol class="indice">${l.map((a) => `<li><a href="#${a.tipo}"><span>${a.sitios.length}</span><span>${seguro(a.que)}</span></a></li>`).join('')}</ol></div>`).join('')}</div>` : ''}</div></header>
<main><div class="vistas"><img src="pc.jpg" alt="${di`Cómo se ve en un PC`}" width="1280" height="800"><img src="movil.jpg" alt="${di`Cómo se ve en un móvil`}" width="390" height="844"></div>
${mal.length ? `<section><h2>${di`Está roto`}</h2>${mal.map(AVISO).join('')}</section>` : ''}${mira.length ? `<section><h2>${di`Se puede mejorar`}</h2>${mira.map(AVISO).join('')}</section>` : ''}
${paraIa ? comoLaVen(paraIa, avisos, { foto: salen.find((x) => x.tipo === 'sinjs' && x.foto)?.foto.archivo, sola }) : ''}
${avisos.length ? `<section class="tuia"><h2>${di`Para que lo arregle tu IA`}</h2><p>${di`Si la web te la ha hecho una IA, copia esto y pégaselo. Lleva cada fallo con su sitio exacto.`}</p><div class="orden"><pre tabindex="0">${seguro(lista)}</pre><button type="button" class="juntos">${di`Copiar la lista`}</button></div></section>` : ''}
${arregladas ? `<section><h2>${di`Arreglado desde ${haceDe}`}</h2><ul class="lineas">${arreglado.map(([t, l]) => `<li><span>${seguro(di(VE[t][1]))}</span><span>${l.slice(0, 5).map((x) => seguro(mide(x) || EN([x.pagina]))).join('<br>')}${l.length > 5 ? `<br>${di`y ${l.length - 5} más`}` : ''}</span></li>`).join('')}</ul></section>` : ''}
<section><h2>${di`Lo que he mirado`}</h2><ul class="lineas">${paginas.map((p) => `<li><span>${seguro(p.titulo || di`Sin nombre`)}</span><span><code>${seguro(p.url)}</code></span></li>`).join('')}</ul><p>${sinMirar.length > 1 ? di`No he mirado ${sinMirar.slice(0, -1).join('; ')} ni ${sinMirar.at(-1)}.` : di`No he mirado ${sinMirar[0]}.`}${copia ? '' : ` ${di`No he enviado ni he cambiado nada en la web.`}`}</p></section></main>
<footer>${di`Hecho sin IA el ${fecha(acaba, LENGUA)}. Cada aviso se ha comprobado abriendo la web; si alguno es a propósito, no le hagas caso.`}</footer>${COPIA}`, mal.length ? '' : 'bien', IDIOMA));
  return { pagina: f, titulo, rotas: mal.length, avisos: avisos.map((a) => a.tipo), nuevas, arregladas };
}

/** La API de una app, sacada por el Doble: cada petición con un ejemplo de verdad, y dónde no se entienden la app y su servidor. Sale de doble.json. */
export async function pintaDoble(destino) {
  const { nombre, bases, entra, grupos, choques, dudas } = JSON.parse(await readFile(join(destino, 'doble.json'), 'utf8')), prefijo = new URL(bases[0]).pathname.replace(/\/$/, ''), n = grupos.reduce((s, g) => s + g.llamadas.length, 0);
  const breve = (x) => (Array.isArray(x) ? [...x.slice(0, 1).map(breve), ...(x.length > 1 ? [`… y ${x.length - 1} más`] : [])] : x && typeof x === 'object' ? Object.fromEntries(Object.entries(x).map(([k, v]) => [k, breve(v)])) : x);
  const json = (x) => seguro(bases.reduce((t, b) => t.replaceAll(new URL(b).origin, ''), JSON.stringify(breve(x), null, 2) ?? '')), titulo = (g) => seguro(g.titulo[0].toUpperCase() + g.titulo.slice(1));
  const LLAMADA = (l, suyos) => `<article class="llamada"><h3><span>${l.metodo}</span>${seguro(l.ruta)}</h3>
<p>${l.manda ? `Manda <code>${seguro(l.manda)}</code>. ` : ''}${l.tipo === 'unknown' ? '' : `Devuelve <code>${seguro(l.tipo)}</code>. `}${suyos[0]?.sesion ? 'Hay que haber entrado.' : ''}</p>
${suyos.map((e) => `<details><summary>Ejemplo: ${seguro(e.ruta)}</summary><pre tabindex="0">${l.metodo} ${seguro(prefijo + e.ruta)}${Object.keys(e.manda ?? {}).length ? `\n${json(e.manda)}` : ''}\n\n${e.codigo}${e.json === undefined ? '' : `\n${json(e.json)}`}</pre></details>`).join('')}</article>`;
  const f = join(destino, 'index.html');
  await writeFile(f, pagina(`${nombre}: su API`, `<header><div><h1>Lo que ${seguro(nombre)} le pide a su servidor</h1><p>${cuantos(n, 'petición, sacada', 'peticiones, sacadas')} del código. Los ejemplos son respuestas de su doble, un servidor de mentira que contesta como el de verdad: para usar la app con él, entra con ${seguro(entra.usuario)} y la contraseña ${seguro(entra.clave)}. Para tenerla en Postman o en Swagger, importa <a href="openapi.json">openapi.json</a>.</p>
<ol class="indice">${grupos.map((g) => `<li><a href="#${g.nombre}"><span>${g.llamadas.length}</span><span>${titulo(g)}</span></a></li>`).join('')}</ol></div></header>
<main>${choques.length ? `<section class="choques"><h2>Donde la app y el servidor no se entienden</h2><p>Los tipos que tiene escritos la app no son lo que contesta el servidor. TypeScript no lo puede avisar, porque se fía de lo que dice la app.</p><ul class="fuera">${choques.map((c) => `<li><b>${seguro(c.que)}</b><code>${seguro(c.donde)}</code></li>`).join('')}</ul></section>` : ''}
${grupos.map((g) => `<section id="${g.nombre}"><h2>${titulo(g)}</h2>${g.llamadas.map((l) => LLAMADA(l, g.ejemplos.filter((e) => e.llamada === l.clave).slice(0, 2))).join('')}</section>`).join('')}</main>
<footer>Lo ha escrito una IA en este PC leyendo el código${dudas.length ? `. Esto no lo ha sabido hacer bien: ${seguro(dudas.join(' · ')).slice(0, 900)}` : ' y puede equivocarse'}.</footer>`, 'api'));
  return f;
}
