// El Manual: usa un programa y escribe su manual de usuario, con fotos de cada paso, en una página y en PDF. El programa no se toca.
// node manual.mjs CARPETA [--abre]
import { spawn } from 'node:child_process';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { nombreDe } from './codigo.mjs';
import { seguro } from './informe.mjs';
import { apaga, esApp } from './manos-android.mjs';
import { mismo } from './pantalla.mjs';
import { cuaderno, cuenta, enciende, hermes, manosDe, ofrece, paraHermes, pregunta } from './testarudo.mjs';

const pide = createRequire('D:/IA/agentes/navegador/package.json'), { chromium } = pide('playwright'), { PNG } = pide('playwright-core/lib/utilsBundle');

const MUCHOS = 10, ESCRIBIR = new Set(['escribe', 'teclea', 'elige']), CALLADOS = new Set(['lee', 'espera']);
/** Repite los pasos y hace una foto por escena: lo que se va escribiendo y el botón que se pulsa después salen juntos, cada uno con su número. Los primeros `previos` solo preparan y no salen. */
async function escenas(c, r, previos) {
  const l = [];
  let abierta;
  const otra = await c.manos.pasada(c.donde, r.hechos.map((h) => h.paso), { sabidos: previos, solos: r.solos, async mira(p, momento, { i, paso, hecho }) {
    if (momento !== 'antes' || i < previos || CALLADOS.has(paso.accion)) return;
    const juntos = abierta && [...abierta.hechos, { i, hecho }], e = juntos && (await c.manos.enfoca(p, juntos));
    if (e?.cajas.every((x, k) => x || !juntos[k].hecho.toque)) Object.assign(abierta, e, { hechos: juntos });
    else l.push((abierta = { hechos: [{ i, hecho }], ...(await c.manos.enfoca(p, [{ i, hecho }])) })); // lo de antes ya no se ve entero: otra foto
    if (!ESCRIBIR.has(paso.accion)) abierta = undefined; // lo que se pulsa cambia la pantalla
  } });
  return { otra, l: l.map(({ foto, cajas, hechos }) => ({ foto, pasos: hechos.map(({ hecho }, k) => ({ dicho: c.manos.dicho(hecho.paso), caja: cajas[k] })) })) };
}

/** Las herramientas para escribir el manual: usar el programa y guardar apartados. */
export function libro(c) {
  const apartados = [], cual = c.herramientas.find((h) => h.name === 'usar');
  return {
    apartados, quedan: Infinity, prisa: 'Guarda ya los apartados que te falten.', usar: (a) => c.usar(a),
    herramientas: [cual, { name: 'apartado', description: 'Guarda un apartado del manual. Un programa repite los pasos de esa pasada, hace las fotos y escribe los pasos: tú pones el título, para qué sirve y qué se ve al acabar.', inputSchema: { type: 'object', required: ['titulo', 'para', 'pasada', 'final'], properties: {
      titulo: { type: 'string', description: 'Lo que se consigue, empezando por un verbo: Añadir una tarjeta' }, para: { type: 'string', description: 'Para qué sirve y cuándo se usa, en una o dos frases' }, pasada: { type: 'integer', description: 'La pasada más corta que lo consigue. Si seguía desde otra, los pasos de la otra no salen' }, final: { type: 'string', description: 'Qué se ve en la pantalla al acabar, en una frase' }, sustituye: { type: 'integer', description: 'El número de un apartado ya guardado que este mejora' } } } }],
    async apartado({ titulo, para, final, pasada: n, sustituye }) {
      const r = c.pasadas[n - 1], suyos = r?.hechos.slice(r.previos) ?? [], { dicho } = c.manos;
      if (!titulo || !para || !final) return { texto: 'Faltan datos: titulo, para y final.' };
      if (sustituye && !apartados[sustituye - 1]) return { texto: `No hay ningún apartado ${sustituye}.` };
      if (!suyos.length) return { texto: `La pasada ${n} no existe o no tiene pasos.` };
      const mal = r.hechos.find((h) => h.error), sobra = suyos.find((h) => ['ventana', 'aspecto'].includes(h.paso.accion));
      if (mal) return { texto: `En la pasada ${n} hay un paso que no se pudo hacer (${dicho(mal.paso)}): repítela bien.` };
      if (sobra) return { texto: `«${dicho(sobra.paso)}» no es algo que haga quien usa el programa: repite la pasada sin eso.` };
      if (suyos.length > MUCHOS) return { texto: `Son ${suyos.length} pasos y un apartado tiene como mucho ${MUCHOS}. Si los primeros solo preparan, hazlos en otra pasada y sigue desde ella con desde.` };
      const { otra, l } = await escenas(c, r, r.previos);
      if (!mismo(otra, r)) return { texto: `Al repetir la pasada ${n} no ha salido lo mismo. Haz otra que salga siempre igual.` };
      const a = { titulo, para, final, escenas: l, foto: otra.foto, paso: suyos.map((h) => `${dicho(h.paso)} → ${cuenta(h)}`), controles: r.hechos.map((h) => h.control) };
      apartados.splice(sustituye ? sustituye - 1 : apartados.length, sustituye ? 1 : 0, a);
      const usados = new Set(apartados.flatMap((x) => x.controles)), faltan = [...c.vistos].filter(([k]) => !usados.has(k) && !k.startsWith('option ')).map(([, e]) => `${e.rol} "${e.nombre}"`);
      return { texto: `Guardado. Van ${apartados.length}:\n${apartados.map((x, i) => `${i + 1}. ${x.titulo}`).join('\n')}${faltan.length ? `\nLo que has visto y no sale en ningún apartado (${faltan.length}): ${faltan.slice(0, 14).join(', ')}` : ''}` };
    },
  };
}

const encargo = ({ COSA }, nombre, promesas, nota) => `Escribes el manual de usuario de ${COSA.nombre} que se llama ${nombre}. Lo va a leer quien no la ha visto nunca. Tienes dos herramientas: usar (abre ${COSA.la} desde cero, hace los pasos y te cuenta qué cambia en cada uno) y apartado (guarda un apartado del manual). Sus nombres enteros son mcp__testarudo__usar y mcp__testarudo__apartado.

${promesas ? `Esto es lo que pidió su dueño, para que sepas qué hace. Lo que habla de código no va en el manual:\n<<<\n${promesas}\n>>>` : 'No hay nada escrito sobre ella: fíjate en sus propios textos.'}

Cómo trabajar:
- Empieza con usar sin pasos, para ver la pantalla entera.
- Piensa qué querría hacer una persona con ${COSA.la}. Cada una de esas cosas es un apartado: algo que se consigue («Añadir una tarjeta», «Buscar un curso»), no un botón. Suelen salir entre 4 y 12.
- Para cada apartado, haz con usar la pasada más corta que lo consigue y guárdala enseguida con apartado. Los pasos y las fotos los pone un programa: tú escribes para qué sirve y qué se ve al acabar.
- Si antes hace falta tener algo (una tarjeta, para poder borrarla), prepáralo en una pasada y sigue desde ella con desde: en el manual solo salen los pasos de la última.
- Escribe datos que parezcan de verdad y sin faltas: «Comprar el pan», no «prueba 1». Salen en las fotos.
- Guárdalos en el orden en que los iría necesitando quien empieza.
- Cuenta solo lo que has hecho tú con usar. Nada de fallos, opiniones ni cosas del código.${nota ? `\n- ${nota}` : ''}

Cuando esté todo lo que se puede hacer, responde solo FIN.`;

const TEXTO = (description) => ({ type: 'string', description });
/** Otra mirada a cada apartado, con lo que pasó de verdad y la foto del final delante: corrige lo que no sea cierto o no se entienda. */
const corrige = (a, nombre) => pregunta(`Este es un apartado del manual de usuario de «${nombre}»:
Título: ${a.titulo}
Para qué sirve: ${a.para}
Al acabar: ${a.final}

Esto es lo que pasó de verdad al hacer sus pasos:
${a.paso.map((x, i) => `${i + 1}. ${x}`).join('\n')}

La foto es la pantalla al acabar. Escribe las tres cosas para quien no ha visto nunca el programa. Lo que ya sea verdad y se entienda, déjalo igual. Lo que no se vea en la foto ni en los pasos, quítalo. Trata de tú a quien lee.`, [a.foto], { type: 'object', additionalProperties: false, required: ['titulo', 'para', 'final'], properties: { titulo: TEXTO('Lo que se consigue, empezando por un verbo en infinitivo, sin punto final'), para: TEXTO('Para qué sirve, en una o dos frases'), final: TEXTO('Qué se ve al acabar, en una frase') } });

const presenta = (l, foto, promesas, nombre) => pregunta(`Escribes la primera página del manual de usuario de un programa. La foto es su pantalla al abrirlo.
${promesas ? `\nLo que pidió su dueño:\n<<<\n${promesas.slice(0, 4000)}\n>>>\n` : ''}
Los apartados del manual:
${l.map((a, i) => `${i + 1}. ${a.titulo}: ${a.para}`).join('\n')}

Di cómo se llama el programa (tal y como sale en su pantalla; si no sale, ${nombre}) y qué es, para alguien que no lo conoce: qué hace y para qué le sirve. Nada de cómo está programado.`, [foto], { type: 'object', additionalProperties: false, required: ['nombre', 'que'], properties: { nombre: TEXTO('Solo el nombre'), que: TEXTO('Dos o tres frases, sin repetir el nombre al empezar') } });

/** El color que manda en la foto, oscurecido lo justo para que se lean encima letras blancas. Si todo es gris, casi negro. */
export function color(foto) {
  const { data } = PNG.sync.read(foto), suma = new Map();
  for (let i = 0; i < data.length; i += 28) { const v = [data[i], data[i + 1], data[i + 2]], vivo = (Math.max(...v) - Math.min(...v)) / 255, k = v.map((x) => x >> 4).join(); if (vivo > 0.25) { const s = suma.get(k) ?? [0, v]; s[0] += vivo ** 2; suma.set(k, s); } }
  let [, v] = [...suma.values()].sort((a, b) => b[0] - a[0])[0] ?? [0, [32, 36, 46]];
  const luz = (c) => c.map((x) => ((x / 255) <= 0.04045 ? x / 255 / 12.92 : ((x / 255 + 0.055) / 1.055) ** 2.4)).reduce((s, x, i) => s + x * [0.2126, 0.7152, 0.0722][i], 0);
  while (1.05 / (luz(v) + 0.05) < 5.5) v = v.map((x) => x * 0.94);
  return `rgb(${v.map(Math.round).join(' ')})`;
}

const ESTILO = `:root{color-scheme:light dark;--fondo:light-dark(#fff,#14161b);--tinta:light-dark(#1a1d24,#eceef2);--floja:light-dark(#555b68,#a7adba);--raya:light-dark(#d8dbe2,#30343f)}
*{box-sizing:border-box}
body{margin:0;background:var(--fondo);color:var(--tinta);font:1.0625rem/1.6 "Segoe UI Variable Text","Segoe UI",system-ui,sans-serif}
.tapa{background:var(--marca);color:#fff;padding-top:clamp(3rem,9vw,7rem);overflow:hidden}
.tapa>div,main{width:min(72rem,100% - 2.5rem);margin-inline:auto}
h1,h2{font-family:"Segoe UI Variable Display","Segoe UI",system-ui,sans-serif;text-wrap:balance;margin:0;letter-spacing:-.025em}
h1{font-size:clamp(3rem,9vw,6rem);line-height:.98;font-weight:700}
.tapa p{margin:1rem 0 0;font-size:clamp(1.25rem,2.4vw,1.75rem)}
.tapa img{display:block;width:min(100%,62rem);height:auto;margin:clamp(2.5rem,6vw,5rem) auto 0;border-radius:10px 10px 0 0;outline:1px solid #fff6;aspect-ratio:16/8.2;object-fit:cover;object-position:top}
.movil .tapa img{width:min(70%,19rem);aspect-ratio:9/14;border-radius:22px 22px 0 0}
main{padding-block:clamp(2.5rem,6vw,5rem)}
.que{font-size:clamp(1.2rem,2vw,1.45rem);line-height:1.5;max-width:60ch;margin:0 0 2.5rem;text-wrap:pretty}
.indice{list-style:none;padding:0;margin:0;columns:2 22rem;column-gap:3rem}
.indice a{display:grid;grid-template-columns:2.25rem 1fr;color:inherit;text-decoration:none;padding:.5rem 0;break-inside:avoid;border-bottom:1px solid var(--raya)}
.indice a:hover{text-decoration:underline;text-underline-offset:.2em}
.indice span:first-child,h2 span{color:light-dark(var(--marca),color-mix(in oklch,var(--marca),#fff 55%));font-variant-numeric:tabular-nums;font-weight:700}
section{margin-top:clamp(4rem,9vw,7rem);scroll-margin-top:1.5rem}
h2{font-size:clamp(1.65rem,3.4vw,2.35rem);line-height:1.12;font-weight:650;display:grid;grid-template-columns:auto 1fr;gap:.65em}
section>p{max-width:65ch;margin:.75rem 0 1.75rem;color:var(--floja);font-size:1.125rem;text-wrap:pretty}
.escena{display:grid;grid-template-columns:minmax(14rem,1fr) minmax(0,2.4fr);gap:1rem 2.25rem;align-items:start}
.escena+.escena,.final{margin-top:2.25rem}
ol.pasos{list-style:none;padding:0;margin:0;display:grid;gap:.7rem}
.pasos li{display:grid;grid-template-columns:1.8rem 1fr;gap:.7rem;overflow-wrap:anywhere}
.pasos li::before,.foto b{content:attr(value);display:grid;place-items:center;width:1.8rem;height:1.8rem;border-radius:50%;background:var(--marca);color:#fff;font-weight:700;font-size:1rem;line-height:1;font-variant-numeric:tabular-nums}
.foto{position:relative;container-type:inline-size}
.foto img,.final img{display:block;width:100%;height:auto;border-radius:8px;box-shadow:0 0 0 1px var(--raya)}
.foto i{position:absolute;border:2.5px solid var(--marca);border-radius:7px;box-shadow:0 0 0 2px #fffc;font-style:normal}
.foto b{position:absolute;inset:0 0 auto auto;translate:55% -55%;width:clamp(1.05rem,2.5cqi,1.8rem);height:clamp(1.05rem,2.5cqi,1.8rem);font-size:clamp(.68rem,1.45cqi,1rem);box-shadow:0 0 0 2px #fff}
.final{margin-inline:0}.final figcaption{margin-bottom:.8rem;font-weight:600;max-width:65ch;text-wrap:pretty}
section:not(.de-pie) .final{display:grid;grid-template-columns:minmax(14rem,1fr) minmax(0,2.4fr);gap:1rem 2.25rem}
.movil .fila{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,15rem),1fr));gap:2.25rem 2rem}
.movil .escena,.movil .final{display:grid!important;grid-template-columns:none!important;grid-template-rows:subgrid;grid-row:span 2;margin:0;gap:.9rem}.movil .foto b{width:1.6rem;height:1.6rem;font-size:.95rem}
:focus-visible{outline:3px solid var(--marca);outline-offset:3px}
@media (max-width:52rem){.escena,section:not(.de-pie) .final{grid-template-columns:minmax(0,1fr)}}
@page{size:A4;margin:17mm 15mm 18mm;@bottom-center{content:counter(page);font:9pt "Segoe UI",sans-serif;color:#555b68}}
@page:first{margin:0;@bottom-center{content:none}}
@media print{
  body{font-size:10.5pt}.tapa{height:297mm;padding-top:38mm;break-after:page}.tapa>div{width:auto;margin-inline:18mm}.tapa img{margin-top:24mm;width:100%;aspect-ratio:auto}.movil .tapa img{width:88mm}h1{font-size:50pt}.tapa p{font-size:18pt}
  main{width:auto;padding:0}.que{font-size:13pt}section{margin-top:14mm}h2{font-size:19pt}section>p{font-size:11pt;margin:2mm 0 5mm}
  .foto img,.final img{box-shadow:none;border:1px solid var(--raya)}h2,section>p,.final figcaption,.pasos{break-after:avoid}.escena,.final{break-inside:avoid}
  .escena{grid-template-columns:minmax(0,1fr);gap:3.5mm}section:not(.de-pie) .final{grid-template-columns:1fr 2.1fr;gap:6mm}.escena+.escena,.final{margin-top:6mm}.pasos{gap:1.6mm}.pasos li{grid-template-columns:6mm 1fr;gap:2.5mm}.pasos li::before{width:6mm;height:6mm;font-size:9.5pt}
  .movil .fila{grid-template-columns:repeat(3,1fr);gap:7mm 6mm}
}`;

/** Pinta el manual de esa carpeta (sale entero de manual.json) en una página y en un PDF para imprimir o entregar. */
export async function pintaManual(destino) {
  const { nombre, que, marca, movil, apartados } = JSON.parse(await readFile(join(destino, 'manual.json'), 'utf8')), html = join(destino, 'index.html'), pdf = join(destino, `Manual de ${nombre.replace(/[\\/:*?"<>|\s]+/g, ' ').trim()}.pdf`);
  const [w, h] = movil ? [1080, 2400] : [1280, 800], img = (f, alt) => `<img src="${f}" alt="${seguro(alt)}" width="${w}" height="${h}">`;
  const SECCION = (a, i) => { let n = 0; return `<section id="a${i + 1}"${movil ? ' class="de-pie"' : ''}><h2><span>${i + 1}</span>${seguro(a.titulo)}</h2><p>${seguro(a.para)}</p><div class="fila">
${a.escenas.map((e) => { const van = e.pasos.map((p) => ({ ...p, n: ++n })); return `<div class="escena"><ol class="pasos">${van.map((p) => `<li value="${p.n}"><span>${seguro(p.dicho)}</span></li>`).join('')}</ol><div class="foto">${img(e.foto, `La pantalla en el paso ${van.map((p) => p.n).join(', ')}`)}${van.map((p) => (p.caja ? `<i style="left:${p.caja[0]}%;top:${p.caja[1]}%;width:${p.caja[2]}%;height:${p.caja[3]}%" aria-hidden="true"><b>${p.n}</b></i>` : '')).join('')}</div></div>`; }).join('\n')}
<figure class="final"><figcaption>${seguro(a.final)}</figcaption>${img(a.foto, 'La pantalla al acabar')}</figure></div></section>`; };
  await writeFile(html, `<!DOCTYPE html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light dark"><title>${seguro(nombre)}: manual de usuario</title><style>${ESTILO}</style></head>
<body style="--marca:${marca}"${movil ? ' class="movil"' : ''}><header class="tapa"><div><h1>${seguro(nombre)}</h1><p>Manual de usuario</p>${img('portada.png', `${nombre} al abrirlo`)}</div></header>
<main><p class="que">${seguro(que)}</p><nav aria-label="Índice"><ol class="indice">${apartados.map((a, i) => `<li><a href="#a${i + 1}"><span>${i + 1}</span><span>${seguro(a.titulo)}</span></a></li>`).join('')}</ol></nav>
${apartados.map(SECCION).join('\n')}</main></body></html>`);
  const nav = await chromium.launch();
  try { const p = await nav.newPage({ colorScheme: 'light' }); await p.goto(pathToFileURL(html).href); await p.pdf({ path: pdf, preferCSSPageSize: true, printBackground: true, tagged: true, outline: true }); } finally { await nav.close(); }
  return { html, pdf };
}

const TURNOS = 60;
export async function manual({ carpeta, destino, avisa = console.log }) {
  carpeta = resolve(carpeta);
  const manos = manosDe(carpeta), nombre = nombreDe(carpeta);
  await mkdir(destino, { recursive: true });
  const { donde, promesas, nota, cierra } = await manos.prepara(carpeta, join(destino, 'copia')), c = Object.assign(cuaderno(donde, manos, promesas), { donde }), l = Object.assign(libro(c), { quedan: TURNOS });
  try {
    const mcp = await ofrece(l, (que, a, t) => avisa(que === 'apartado' ? `   ${/^Guardado/.test(t) ? '✔ apartado' : '– no vale'}: ${a.titulo}${/^Guardado/.test(t) ? '' : ` (${t})`}` : `   ${a.pasos?.map(manos.dicho).join(' · ').slice(0, 150) || 'mira la pantalla'}`));
    await paraHermes();
    const h = await hermes(destino, 'manual', encargo(manos, nombre, promesas, nota), TURNOS).finally(async () => { await paraHermes(); mcp.close(); mcp.closeAllConnections(); });
    if (!l.apartados.length) throw new Error(h.corte || 'Hermes no ha escrito ningún apartado');
    if (h.corte) avisa(`   Se ha cortado: ${h.corte}. Sigo con los ${l.apartados.length} apartados que hay`);
    const { foto } = await c.repite([]);
    if (manos.apaga) await manos.apaga(); // sin el emulador, Qwen4 tiene más memoria para repasarlo
    for (const a of l.apartados) Object.assign(a, await corrige(a, nombre).catch(() => ({})));
    const tapa = await presenta(l.apartados, foto, promesas, nombre);
    await writeFile(join(destino, 'portada.png'), foto);
    const apartados = await Promise.all(l.apartados.map(async (a, i) => {
      const guarda = async (f, n) => (await writeFile(join(destino, n), f), n);
      return { titulo: a.titulo, para: a.para, final: a.final, foto: await guarda(a.foto, `${i + 1}-final.png`), escenas: await Promise.all(a.escenas.map(async (e, k) => ({ pasos: e.pasos, foto: await guarda(e.foto, `${i + 1}-${k + 1}.png`) }))) };
    }));
    await writeFile(join(destino, 'manual.json'), JSON.stringify({ ...tapa, marca: color(foto), movil: !manos.COSA.anima, apartados }, null, 1));
  } finally { cierra(); }
  return pintaManual(destino);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const carpeta = process.argv.slice(2).find((x) => !x.startsWith('--'));
  if (!carpeta) { console.log('Falta la carpeta de la web o la app.'); process.exit(1); }
  await enciende(esApp(resolve(carpeta)));
  const { html, pdf } = await manual({ carpeta, destino: join(dirname(fileURLToPath(import.meta.url)), 'manuales', `${nombreDe(resolve(carpeta))}-${new Date().toLocaleString('sv-SE').replace(/[ :]/g, '-').slice(0, 16)}`) });
  await apaga();
  console.log(`\n${html}\n${pdf}`);
  if (process.argv.includes('--abre')) spawn('explorer.exe', [html]);
}
