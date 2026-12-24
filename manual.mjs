// El Manual: usa un programa y escribe su manual de usuario, con fotos de cada paso, en una página, en PDF y en vídeo. El programa no se toca.
// node manual.mjs CARPETA [--abre]
import { spawn } from 'node:child_process';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { nombreDe } from './codigo.mjs';
import { seguro } from './informe.mjs';
import { apaga, esApp } from './manos-android.mjs';
import { mismo } from './pantalla.mjs';
import { presenta } from './presenta.mjs';
import { cuaderno, cuenta, enciende, hermes, manosDe, ofrece, paraHermes, pregunta } from './testarudo.mjs';

const pide = createRequire('D:/IA/agentes/navegador/package.json'), { chromium } = pide('playwright'), { PNG, jpegjs } = pide('playwright-core/lib/utilsBundle');

const sinTildes = (t) => t.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
/** El paso, dicho para una persona. Con `oculto` si lo que se toca no lleva escrito ese nombre, como un icono: habrá que decirlo de otra manera. */
function comoSeDice(manos, { paso, letrero }) {
  // El nombre de un botón con foto lleva también lo que dice la foto: «Elden Ring Elden Ring 49,99 €»
  const dicho = manos.dicho(paso).replace(/(?<=[\s«])(\S.{2,}?) \1(?=[\s»])/gu, '$1');
  if (letrero === undefined) return { dicho };
  const l = letrero.split('\n').map((x) => x.trim()).filter(Boolean), nombre = /«([^»]*)»/.exec(dicho)?.[1] ?? '', cuantos = l.length > 1 && /^\d+$/.test(l.at(-1)) && nombre.endsWith(` ${l.at(-1)}`) ? l.at(-1).length + 1 : 0;
  return { dicho: dicho.replace(`«${nombre}»`, () => `«${nombre.slice(0, nombre.length - cuantos)}»`), ...(!sinTildes(l.join(' ')).includes(sinTildes(nombre)) && { oculto: true }) }; // sin la bolita que dice cuántos hay
}

const MUCHOS = 10, ESCRIBIR = new Set(['escribe', 'teclea', 'elige']), CALLADOS = new Set(['lee', 'espera']);
/** Repite los pasos y hace una foto por escena: lo que se va escribiendo y el botón que se pulsa después salen juntos, cada uno con su número. Los primeros `previos` solo preparan y no salen. */
async function escenas(c, r, previos) {
  const l = [];
  let abierta, final;
  const otra = await c.manos.pasada(c.donde, r.hechos.map((h) => h.paso), { sabidos: previos, solos: r.solos, async mira(p, momento, { i, paso, hecho }) {
    if (momento === 'fin') final = (await c.manos.enfoca(p, [])).foto;
    if (momento !== 'antes' || i < previos || CALLADOS.has(paso.accion)) return;
    const uno = { i, hecho }, juntos = [...(abierta?.hechos ?? []), uno], e = await c.manos.enfoca(p, juntos);
    uno.antes = { foto: e.foto, caja: e.cajas.at(-1) }; // el vídeo enseña la pantalla de antes de cada paso
    if (abierta && e.cajas.every((x, k) => x || !juntos[k].hecho.toque)) Object.assign(abierta, e, { hechos: juntos });
    else l.push((abierta = { foto: e.foto, cajas: [uno.antes.caja], hechos: [uno] })); // lo de antes ya no se ve entero: otra foto
    if (!ESCRIBIR.has(paso.accion)) abierta = undefined; // lo que se pulsa cambia la pantalla
  } });
  const sitio = ({ zona }) => zona.split(' | ')[0];
  return { otra, final, ruta: sitio(otra), l: l.map(({ foto, cajas, hechos }) => ({ foto, ruta: sitio(hechos[0].hecho), pasos: hechos.map(({ hecho, antes }, k) => ({ ...comoSeDice(c.manos, hecho), caja: cajas[k], ...(k < hechos.length - 1 && { antes: { ...antes, queda: !!antes.caja?.every((v, x) => Math.abs(v - cajas[k][x]) < 0.5) } }) })) })) };
}

/** Las herramientas para escribir el manual: usar el programa y guardar apartados. */
export function libro(c) {
  const apartados = [], cual = c.herramientas.find((h) => h.name === 'usar'), { dicho } = c.manos;
  const pasosDe = (hechos) => hechos.filter((h) => !CALLADOS.has(h.paso.accion)).map((h) => dicho(h.paso)), DE_FUERA = (h) => ['ventana', 'aspecto', 'conexion', 'ubicacion', 'reloj'].includes(h.paso.accion);
  let sueltas = 0;
  return {
    apartados, prisa: 'Guarda ya los apartados que te falten.',
    async usar(a) {
      const r = await c.usar(a);
      return ++sueltas % 4 ? r : { ...r, texto: `${r.texto}\n\nLlevas ${sueltas} pasadas sin guardar nada. Si alguna ya consigue algo que querría hacer una persona, guárdala ahora con apartado: no hace falta repetirla.` };
    },
    /** Las pasadas que han salido bien y no están en ningún apartado, para no tener que repetirlas. */
    pendientes: () => c.pasadas.flatMap((r, i) => (pasosDe(r.hechos).length && !r.hechos.some((h) => h.error || DE_FUERA(h)) && !apartados.some((a) => a.pasada === i + 1) ? [`${i + 1}: ${pasosDe(r.hechos).join(' · ')}`] : [])),
    herramientas: [cual, { name: 'apartado', description: 'Guarda un apartado del manual. Un programa repite los pasos de esa pasada, hace las fotos y escribe los pasos: tú pones el título, para qué sirve y qué se ve al acabar.', inputSchema: { type: 'object', required: ['titulo', 'para', 'pasada', 'final'], properties: {
      titulo: { type: 'string', description: 'Lo que se consigue, empezando por un verbo: Añadir una tarjeta' }, para: { type: 'string', description: 'Para qué sirve y cuándo se usa, en una o dos frases' }, pasada: { type: 'integer', description: 'La pasada más corta que lo consigue. Salen todos sus pasos desde que se abre, menos los que ya cuente entero otro apartado' }, final: { type: 'string', description: 'Qué se ve en la pantalla al acabar, en una frase corta: 20 palabras como mucho' }, sustituye: { type: 'integer', description: 'El número de un apartado ya guardado que este mejora' } } } }],
    async apartado({ titulo, para, final, pasada: n, sustituye }) {
      const r = c.pasadas[n - 1], viejo = apartados[sustituye - 1];
      if (!titulo || !para || !final) return { texto: 'Faltan datos: titulo, para y final.' };
      if (final.length > 160) return { texto: `Lo de «final» tiene que ser más corto: una frase de 20 palabras como mucho, con lo que más importa de lo que se ve. Son ${final.split(/\s+/).length}.` };
      if (sustituye && !viejo) return { texto: `No hay ningún apartado ${sustituye}.` };
      if (!r?.hechos.length) return { texto: `La pasada ${n} no existe o no tiene pasos.` };
      const mal = r.hechos.find((h) => h.error), sobra = r.hechos.find(DE_FUERA), todos = pasosDe(r.hechos);
      if (mal) return { texto: `En la pasada ${n} hay un paso que no se pudo hacer (${dicho(mal.paso)}): repítela bien.` };
      if (sobra) return { texto: `«${dicho(sobra.paso)}» no es algo que haga quien usa el programa: repite la pasada sin eso.` };
      // Si empieza igual que un apartado entero (entrar, por ejemplo), sigue donde acaba ese y no lo repite
      const tras = apartados.filter((a) => a !== viejo && a.todos.length < todos.length && a.todos.every((x, i) => x === todos[i])).sort((a, b) => b.todos.length - a.todos.length)[0], suyos = todos.slice(tras?.todos.length ?? 0);
      if (suyos.length > MUCHOS) return { texto: `Son ${suyos.length} pasos y un apartado tiene como mucho ${MUCHOS}. Guarda antes los primeros como otro apartado, y entonces aquí solo saldrán los que siguen.` };
      let previos = 0;
      for (let van = todos.length - suyos.length; van; previos++) if (!CALLADOS.has(r.hechos[previos].paso.accion)) van--;
      const { otra, final: foto, ruta, l } = await escenas(c, r, previos);
      if (!mismo(otra, r)) return { texto: `Al repetir la pasada ${n} no ha salido lo mismo. Haz otra que salga siempre igual.` };
      const a = { titulo, para, final, pasada: n, todos, tras, escenas: l, foto, ruta, vista: otra.foto, paso: r.hechos.slice(previos).map((h) => `${dicho(h.paso)} → ${cuenta(h)}`), controles: r.hechos.map((h) => h.control) };
      if (viejo) for (const x of apartados) if (x.tras === viejo) x.tras = a;
      apartados.splice(viejo ? sustituye - 1 : apartados.length, viejo ? 1 : 0, a);
      sueltas = 0;
      return { texto: `Guardado. Van ${apartados.length}:\n${apartados.map((x, i) => `${i + 1}. ${x.titulo}`).join('\n')}\nEste ${tras ? `sigue donde acaba «${tras.titulo}» y sale con estos pasos` : 'sale con estos pasos'}: ${suyos.map((x, i) => `${i + 1}. ${x}`).join(' · ')}. Si sobra o falta alguno, haz otra pasada y usa sustituye.${this.faltan()}` };
    },
    /** Lo que se ha visto y no se usa en ningún apartado. */
    faltan() {
      const usados = new Set(apartados.flatMap((x) => x.controles)), l = [...c.vistos].filter(([k]) => !usados.has(k) && !k.startsWith('option ')).map(([, e]) => `${e.rol} "${e.nombre}"`);
      return l.length ? `\nLo que has visto y no sale en ningún apartado (${l.length}): ${l.slice(0, 14).join(', ')}` : '';
    },
  };
}

const encargo = ({ COSA }, nombre, promesas, nota, l, c) => `Escribes el manual de usuario de ${COSA.nombre} que se llama ${nombre}. Lo va a leer quien no la ha visto nunca. Tienes dos herramientas: usar (abre ${COSA.la} desde cero, hace los pasos y te cuenta qué cambia en cada uno) y apartado (guarda un apartado del manual). Sus nombres enteros son mcp__testarudo__usar y mcp__testarudo__apartado.

${promesas ? `Esto es lo que pidió su dueño, para que sepas qué hace. Lo que habla de código no va en el manual:\n<<<\n${promesas}\n>>>` : 'No hay nada escrito sobre ella: fíjate en sus propios textos.'}

Cómo trabajar:
- Empieza con usar sin pasos, para ver la pantalla entera.
- Piensa qué querría hacer una persona con ${COSA.la}. Cada una de esas cosas es un apartado: algo que se consigue («Añadir una tarjeta», «Buscar un curso»), no un botón. Suelen salir entre 4 y 12.
- Para cada apartado, haz con usar la pasada más corta que lo consigue y guárdala enseguida con apartado, antes de mirar otra cosa. Los pasos y las fotos los pone un programa: tú escribes para qué sirve y qué se ve al acabar.
- En cada apartado salen todos los pasos desde que se abre ${COSA.la}, menos los que ya cuente entero otro apartado. Por eso guarda primero lo que hace falta para lo demás (entrar, añadir una tarjeta) y sigue desde esa misma pasada con desde.
- Escribe datos que parezcan de verdad y sin faltas: «Comprar el pan», no «prueba 1». Salen en las fotos.
- Guárdalos en el orden en que los iría necesitando quien empieza.
- Cuenta solo lo que has hecho tú con usar. Nada de fallos, opiniones ni cosas del código.${nota ? `\n- ${nota}` : ''}
${c.pasadas.length ? `
Ya hay una parte hecha. Los apartados guardados:
${l.apartados.map((a, i) => `${i + 1}. ${a.titulo}`).join('\n') || 'ninguno'}
${l.pendientes().length ? `\nLas pasadas que ya hiciste y no están en ningún apartado. Las que consigan algo útil guárdalas con apartado y su número, sin repetirlas:\n${l.pendientes().slice(-30).join('\n')}\n` : ''}${l.faltan()}
` : ''}
Cuando esté todo lo que se puede hacer, responde solo FIN.`;

const TEXTO = (description) => ({ type: 'string', description });
/** Otra mirada a cada apartado, con lo que pasó de verdad y la foto del final delante: corrige lo que no sea cierto o no se entienda. */
const corrige = (a, nombre) => pregunta(`Este es un apartado del manual de usuario de «${nombre}»:
Título: ${a.titulo}
Para qué sirve: ${a.para}
Al acabar: ${a.final}

Esto es lo que pasó de verdad al hacer sus pasos:
${a.paso.map((x, i) => `${i + 1}. ${x}`).join('\n')}

La foto es la pantalla al acabar. Escribe las tres cosas para quien no ha visto nunca el programa. Lo que ya sea verdad y se entienda, déjalo igual. Lo que no se vea en la foto ni en los pasos, quítalo. Trata de tú a quien lee.`, [a.vista], { type: 'object', additionalProperties: false, required: ['titulo', 'para', 'final'], properties: { titulo: TEXTO('Lo que se consigue, empezando por un verbo en infinitivo, sin punto final'), para: TEXTO('Para qué sirve, en una o dos frases'), final: TEXTO('Qué se ve al acabar, en una frase corta: 20 palabras como mucho') } });

/** Si son la misma palabra con las tildes cambiadas o con una sola letra distinta. */
function parecidas(x, y) {
  const [a, b] = [x, y].map(sinTildes), corta = Math.min(a.length, b.length);
  let i = 0, j = 0;
  while (i < corta && a[i] === b[i]) i++;
  while (j < corta - i && a.at(-1 - j) === b.at(-1 - j)) j++;
  return Math.max(a.length, b.length) - i - j <= 1;
}
/** Cambia en ese texto las faltas señaladas ({ mal, bien }). Lo que va entre «» es lo que pone en un botón y no se toca; cambiar una palabra por otra, tampoco. */
export const corrigeFaltas = (texto, faltas) => texto.split(/(«[^»]*»)/).map((t, i) => (i % 2 ? t : faltas.reduce((s, { mal, bien }) => {
  const [x, y] = [mal, bien].map((z) => z.trim().split(/\s+/));
  return mal.trim() && x.length === y.length && x.every((p, k) => parecidas(p, y[k])) ? s.replace(new RegExp(`(?<!\\p{L})${mal.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?!\\p{L})`, 'gu'), () => bien.trim()) : s;
}, t))).join('');
/** Qwen4 busca las faltas de ortografía de un apartado o de la primera página. De uno en uno: con el manual entero delante se le escapan. */
async function sinFaltas(a) {
  const campos = ['que', 'titulo', 'para', 'final'].filter((k) => a[k]), { faltas } = await pregunta(`Lee palabra por palabra este texto de un manual y busca faltas de ortografía. Fíjate en las tildes: las de los verbos con pronombres detrás («cómpralo», «guardándola», «enviártelo») y las de «más», «está», «cuánto». No cambies una palabra por otra que te guste más.\n\n${campos.map((k) => a[k]).join('\n')}`, [], { type: 'object', additionalProperties: false, required: ['faltas'], properties: { faltas: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['mal', 'bien'], properties: { mal: TEXTO('La palabra tal como está, con la de delante y la de detrás'), bien: TEXTO('Lo mismo, bien escrito') } } } } });
  return Object.fromEntries(campos.map((k) => [k, corrigeFaltas(a[k], faltas)]));
}

const tapa = (l, foto, promesas, nombre) => pregunta(`Escribes la primera página del manual de usuario de un programa. La foto es su pantalla al abrirlo.
${promesas ? `\nLo que pidió su dueño:\n<<<\n${promesas.slice(0, 4000)}\n>>>\n` : ''}
Los apartados del manual:
${l.map((a, i) => `${i + 1}. ${a.titulo}: ${a.para}`).join('\n')}

Di cómo se llama el programa (tal y como sale en su pantalla; si no sale, ${nombre}) y qué es, para alguien que no lo conoce: qué hace y para qué le sirve. Nada de cómo está programado.`, [foto], { type: 'object', additionalProperties: false, required: ['nombre', 'que'], properties: { nombre: TEXTO('Solo el nombre'), que: TEXTO('Dos o tres frases, sin repetir el nombre al empezar') } });

/** La foto con un recuadro rojo alrededor de `caja` (en tantos por ciento). */
export function marcada(foto, caja) {
  const f = foto[0] === 0xff ? jpegjs.decode(foto) : PNG.sync.read(foto), { data, width: w, height: h } = f, g = Math.ceil(w / 130), [x, y, x2, y2] = [caja[0] * w, caja[1] * h, (caja[0] + caja[2]) * w, (caja[1] + caja[3]) * h].map((v) => Math.round(v / 100));
  for (let j = Math.max(0, y - g); j < Math.min(h, y2 + g); j++) for (let i = Math.max(0, x - g); i < Math.min(w, x2 + g); i++) if (i < x || i >= x2 || j < y || j >= y2) data.set([255, 0, 0, 255], (j * w + i) * 4);
  return jpegjs.encode(f, 85).data;
}
/** Dice de otra manera lo que no se encuentra por su nombre: un icono sin letrero, o algo que se llama igual que lo que se acaba de pulsar. */
async function nombra(apartados, nombre) {
  const dichos = new Map(); // el mismo icono, siempre con las mismas palabras
  let ultimo;
  for (const a of apartados) for (const e of a.escenas) for (const p of e.pasos) {
    const suyo = /«[^»]*»/.exec(p.dicho)?.[0], caja = p.antes?.caja ?? p.caja, igual = p.dicho === ultimo, escribe = /^En /.test(p.dicho), clave = `${igual}${suyo}${caja?.map(Math.round)}`;
    ultimo = p.dicho;
    if (!suyo || !caja || !(p.oculto || igual)) continue;
    if (!dichos.has(clave)) dichos.set(clave, (await pregunta(`La foto es la pantalla de «${nombre}», con un recuadro rojo alrededor de algo que hay que ${escribe ? 'rellenar' : 'tocar'}. ${igual ? `Pone ${suyo}, igual que lo que se acaba de tocar: hay que decir dónde está este` : `No lleva ningún letrero: por dentro se llama ${suyo}, pero eso no se ve`}.\n\nDile a quien no ha visto nunca el programa cómo encontrarlo.`, [marcada(p.antes?.foto ?? e.foto, caja)], { type: 'object', additionalProperties: false, required: ['cosa'], properties: { cosa: TEXTO(igual ? 'Dónde está, como se le diría a alguien, en minúscula, sin repetir su nombre y con ocho palabras como mucho. Por ejemplo: en el aviso que acaba de salir; abajo a la derecha, junto al total' : `Qué es, qué dibujo tiene y en qué parte de la pantalla está: lo que va detrás de «${escribe ? 'Escribe en' : 'Pulsa'}», con su artículo y en minúscula, diez palabras como mucho. Por ejemplo: el icono del sobre, abajo a la derecha`) } })).cosa.trim().replace(/^(pulsa|toca|escribe en|en(?= (el|la|los|las) (caja|barra|icono)))\s+/i, '').replace(/\.$/, ''));
    const cosa = `${igual ? `${suyo}, ` : ''}${dichos.get(clave)}`;
    p.dicho = p.dicho.replace(suyo, () => (escribe && cosa.includes(',') ? `${cosa},` : cosa));
  }
}

const lista = (l) => l.map((a) => `- ${a.titulo}: ${a.para}`).join('\n');
/** Pone los apartados por capítulos y en orden: cada uno una sola vez y nunca antes que el que le hace falta. Los que no estén en ninguno van con el suyo, o al final. */
export function ordena(apartados, capitulos) {
  const van = [], mete = (a, capitulo) => { if (!a || van.includes(a)) return; mete(a.tras, capitulo); van.push(Object.assign(a, { capitulo })); };
  for (const c of capitulos) for (const t of c.apartados) mete(apartados.find((a) => a.titulo === t && !van.includes(a)), c.titulo);
  for (const a of apartados) mete(a, a.tras?.capitulo ?? capitulos.at(-1).titulo);
  return capitulos.flatMap((c) => van.filter((a) => a.capitulo === c.titulo));
}
const capitulos = async (l, nombre) => (await pregunta(`Este es el manual de usuario de «${nombre}». Estos son sus apartados, sin ordenar:\n${lista(l)}\n\nRepártelos en capítulos, entre tres y siete, según para qué se usan. Primero el capítulo de lo que hace falta para empezar, y al final el de lo que menos se usa. Dentro de cada capítulo, en el orden en que se necesitan: antes darse de alta que entrar, antes ver algo que cambiarlo, y lo de anular o salir al final. Cada apartado va en un solo capítulo y no puede faltar ninguno.`, [], { type: 'object', additionalProperties: false, required: ['capitulos'], properties: { capitulos: { type: 'array', minItems: 3, maxItems: 7, items: { type: 'object', additionalProperties: false, required: ['titulo', 'apartados'], properties: { titulo: TEXTO('De una a tres palabras: Comprar, Tu cuenta'), apartados: { type: 'array', minItems: 1, items: { enum: l.map((a) => a.titulo) } } } } } } })).capitulos;
/** Con un manual largo, el vídeo solo enseña lo que mejor cuenta para qué sirve el programa. */
const paraVideo = async (l, nombre) => (await pregunta(`Un vídeo de dos minutos va a enseñar «${nombre}» a gente que no lo conoce. Estas son las cosas que se pueden enseñar:\n${lista(l)}\n\nElige entre cinco y siete: las que mejor cuentan para qué sirve y por qué merece la pena, y que cada una enseñe algo distinto. Mejor hacer algo que solo mirar. Entrar, salir o darse de alta no le interesa a nadie en un vídeo.`, [], { type: 'object', additionalProperties: false, required: ['elegidos'], properties: { elegidos: { type: 'array', minItems: 5, maxItems: 7, items: { enum: l.map((a) => a.titulo) } } } })).elegidos;

/** El color que manda en la foto, oscurecido lo justo para que se lean encima letras blancas. Si todo es gris, casi negro. */
export function color(foto) {
  const { data } = foto[0] === 0xff ? jpegjs.decode(foto) : PNG.sync.read(foto), suma = new Map();
  for (let i = 0; i < data.length; i += 28) { const v = [data[i], data[i + 1], data[i + 2]], vivo = (Math.max(...v) - Math.min(...v)) / 255, k = v.map((x) => x >> 4).join(); if (vivo > 0.25) { const s = suma.get(k) ?? [0, v]; s[0] += vivo ** 2; suma.set(k, s); } }
  let [, v] = [...suma.values()].sort((a, b) => b[0] - a[0])[0] ?? [0, [32, 36, 46]];
  const luz = (c) => c.map((x) => ((x / 255) <= 0.04045 ? x / 255 / 12.92 : ((x / 255 + 0.055) / 1.055) ** 2.4)).reduce((s, x, i) => s + x * [0.2126, 0.7152, 0.0722][i], 0);
  while (1.05 / (luz(v) + 0.05) < 5.5) v = v.map((x) => x * 0.94);
  return `rgb(${v.map(Math.round).join(' ')})`;
}

/** La portada, el índice y las letras: lo que comparten el manual y la memoria. */
export const TAPA = `:root{color-scheme:light dark;--fondo:light-dark(#fff,#14161b);--tinta:light-dark(#1a1d24,#eceef2);--floja:light-dark(#555b68,#a7adba);--raya:light-dark(#d8dbe2,#30343f)}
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
.indice ol{list-style:none;padding:0;margin:0}.indice>li:has(ol){break-inside:avoid;padding-bottom:1.75rem}.indice b{font-weight:650}
.indice a{display:grid;grid-template-columns:2.25rem 1fr;color:inherit;text-decoration:none;padding:.5rem 0;break-inside:avoid;border-bottom:1px solid var(--raya)}
.indice a:hover{text-decoration:underline;text-underline-offset:.2em}
.indice span:first-child,section>.n span{color:light-dark(var(--marca),color-mix(in oklch,var(--marca),#fff 55%));font-variant-numeric:tabular-nums;font-weight:700}
:focus-visible{outline:3px solid var(--marca);outline-offset:3px}
/* en papel, la portada llena la primera hoja */
@page{size:A4;margin:17mm 15mm 18mm;@bottom-center{content:counter(page);font:9pt "Segoe UI",sans-serif;color:#555b68}}
@page:first{margin:0;@bottom-center{content:none}}
@media print{
  body{font-size:10.5pt}.tapa{height:297mm;padding-top:38mm;break-after:page}.tapa>div{width:auto;margin-inline:18mm}.tapa img{margin-top:24mm;width:100%;aspect-ratio:auto}.movil .tapa img{width:88mm}h1{font-size:50pt}.tapa p{font-size:18pt}.indice:has(ol){columns:2;column-gap:10mm}.indice>li:has(ol){padding-bottom:6mm}.indice a{grid-template-columns:2.25rem 1fr auto}.indice a::after{content:attr(data-hoja);color:var(--floja);font-variant-numeric:tabular-nums}
}`;
const ESTILO = `${TAPA}
video{display:block;width:100%;height:auto;margin:0 0 3rem;border-radius:8px;background:var(--marca)}
section{margin-top:clamp(4rem,9vw,7rem);scroll-margin-top:1.5rem}
section>.n{font:650 clamp(1.65rem,3.4vw,2.35rem)/1.12 "Segoe UI Variable Display","Segoe UI",system-ui,sans-serif;letter-spacing:-.025em;text-wrap:balance;margin:0;display:grid;grid-template-columns:auto 1fr;gap:.65em}
.capitulo{font-size:clamp(2.4rem,6vw,4rem);line-height:1;font-weight:700;padding-top:clamp(1.5rem,3vw,2.25rem);border-top:3px solid var(--marca)}.capitulo+.n{margin-top:clamp(2rem,4vw,3rem)}
section>p a{color:inherit;text-underline-offset:.2em}section>p{max-width:65ch;margin:.75rem 0 1.75rem;color:var(--floja);font-size:1.125rem;text-wrap:pretty}
.escena{display:grid;grid-template-columns:minmax(14rem,1fr) minmax(0,2.4fr);gap:1rem 2.25rem;align-items:start}
.escena+.escena,.final{margin-top:2.25rem}
ol.pasos{list-style:none;padding:0;margin:0;display:grid;gap:.7rem}
.pasos li{display:grid;grid-template-columns:1.8rem 1fr;gap:.7rem;overflow-wrap:anywhere}
.pasos li::before,.foto b{content:attr(value);display:grid;place-items:center;width:1.8rem;height:1.8rem;border-radius:50%;background:var(--marca);color:#fff;font-weight:700;font-size:1rem;line-height:1;font-variant-numeric:tabular-nums}
.foto{position:relative;container-type:inline-size}
.foto img,.final img{display:block;width:100%;height:auto;border-radius:8px;box-shadow:0 0 0 1px var(--raya)}
.foto i{position:absolute;box-sizing:content-box;padding:4px;margin:-6.5px 0 0 -6.5px;border:2.5px solid var(--marca);border-radius:7px;box-shadow:0 0 0 2px #fffc;font-style:normal}
.foto b{position:absolute;inset:0 0 auto auto;translate:55% -55%;width:clamp(1.05rem,2.5cqi,1.8rem);height:clamp(1.05rem,2.5cqi,1.8rem);font-size:clamp(.68rem,1.45cqi,1rem);box-shadow:0 0 0 2px #fff}
.final{margin-inline:0}.final figcaption{margin-bottom:.8rem;font-weight:600;max-width:65ch;text-wrap:pretty}
section:not(.de-pie) .final{display:grid;grid-template-columns:minmax(14rem,1fr) minmax(0,2.4fr);gap:1rem 2.25rem}
.movil .fila{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,15rem),1fr));gap:2.25rem 2rem}
.movil .escena,.movil .final{display:grid!important;grid-template-columns:none!important;grid-template-rows:subgrid;grid-row:span 2;margin:0;gap:.9rem}.movil .foto b{width:1.6rem;height:1.6rem;font-size:.95rem}
@media (max-width:52rem){.escena,section:not(.de-pie) .final{grid-template-columns:minmax(0,1fr)}}
@media print{
  video{display:none}main{width:auto;padding:0}.que{font-size:13pt}section{margin-top:12mm;break-inside:avoid}section>.n{font-size:17pt}.capitulo{font-size:30pt;padding-top:5mm;border-top-width:1.5pt;break-after:avoid}.capitulo+.n{margin-top:7mm}section>p{font-size:11pt;margin:2mm 0 5mm}
  .foto img,.final img{box-shadow:none;border:1px solid var(--raya)}section>.n,section>p,.final figcaption,.pasos{break-after:avoid}.escena,.final{break-inside:avoid}
  .escena{grid-template-columns:minmax(0,1fr);gap:3.5mm}section:not(.de-pie) .final{grid-template-columns:1fr 2.1fr;gap:6mm}.escena+.escena,.final{margin-top:6mm}.pasos{gap:1.6mm}.pasos li{grid-template-columns:6mm 1fr;gap:2.5mm}.pasos li::before{width:6mm;height:6mm;font-size:9.5pt}
  .movil .fila{grid-template-columns:repeat(4,1fr);gap:6mm 5mm}.movil .escena,.movil .final{font-size:9.5pt;line-height:1.45}
  .movil .foto i{border-width:1.4px;padding:1.5px;margin:-2.9px 0 0 -2.9px;border-radius:4px;box-shadow:0 0 0 1px #fffc}.movil .foto b{width:4.1mm;height:4.1mm;font-size:7.5pt;box-shadow:0 0 0 1px #fff}
  .movil .fila:has(>:nth-child(5)):not(:has(>:nth-child(6))){grid-template-columns:repeat(5,1fr);column-gap:3.5mm}
  /* con pocas fotos, los pasos van al lado y no encima: así caben dos apartados en cada hoja. Chromium parte las rejillas aunque se le pida que no; un inline-block, nunca */
  .movil section:not(:has(.fila>:nth-child(4))){display:inline-block;width:100%;margin:0 0 12mm;.fila{grid-template:auto auto 1fr/1fr;grid-auto-columns:39mm;gap:0 5mm;
    >*{display:contents!important;>:is(.pasos,figcaption){grid-column:1;margin:0 0 2mm;font-size:10pt}>:is(.foto,img){grid-row:1/-1;align-self:start}}
    >:nth-child(1)>:is(.foto,img){grid-column:2}>:nth-child(2)>:is(.foto,img){grid-column:3}>:nth-child(3)>:is(.foto,img){grid-column:4}}}
}`;

/** Imprime la página en un PDF con el número de hoja de cada cosa en su índice: Chromium no sabe ponerlo, pero deja apuntado dentro del PDF a qué hoja va cada enlace. */
export async function imprime(p, path) {
  const como = { preferCSSPageSize: true, printBackground: true, tagged: true, outline: true }, t = (await p.pdf(como)).toString('latin1'), hojas = [...t.matchAll(/(\d+) 0 obj\n<<\/Type \/Page\n/g)].map((m) => m[1]);
  const van = Object.fromEntries([...t.matchAll(/\/([\w-]+) \[(\d+) 0 R \/XYZ/g)].map(([, id, hoja]) => [id, hojas.indexOf(hoja) + 1]));
  await p.evaluate((v) => { for (const a of document.querySelectorAll('.indice a')) a.dataset.hoja = v[a.hash.slice(1)] ?? ''; }, van);
  await p.pdf({ ...como, path });
}

/** Guarda en `destino` lo que se ha escrito, con sus fotos, y saca de ahí la página, el PDF y el vídeo. */
export async function guarda(destino, { foto, apartados, ...m }, avisa = console.log) {
  const pon = async (f, n) => { const a = `${n}.${f[0] === 0xff ? 'jpg' : 'png'}`; await writeFile(join(destino, a), f); return a; };
  const l = await Promise.all(apartados.map(async ({ titulo, para, final, tras, foto, ruta, escenas, capitulo, video }, i) => ({ titulo, para, final, ruta, ...(capitulo && { capitulo }), ...(video && { video }), ...(tras && { tras: apartados.indexOf(tras) }), foto: await pon(foto, `${i + 1}-final`), escenas: await Promise.all(escenas.map(async (e, k) => ({
    ruta: e.ruta, foto: await pon(e.foto, `${i + 1}-${k + 1}`), pasos: await Promise.all(e.pasos.map(async ({ antes, ...p }, j) => (antes ? { ...p, antes: { ...antes, foto: await pon(antes.foto, `${i + 1}-${k + 1}-antes-${j + 1}`) } } : p))) }))) })));
  await writeFile(join(destino, 'manual.json'), JSON.stringify({ ...m, portada: await pon(foto, 'portada'), apartados: l }, null, 1));
  const video = await presenta(destino).catch((e) => avisa(`   Se queda sin vídeo: ${e.message.split('\n')[0]}`));
  return pintaManual(destino, video);
}

/** Pinta el manual de esa carpeta (sale entero de manual.json) en una página y en un PDF para imprimir o entregar. */
export async function pintaManual(destino, video) {
  const { nombre, que, marca, mide: [w, h], movil, portada, apartados } = JSON.parse(await readFile(join(destino, 'manual.json'), 'utf8')), html = join(destino, 'index.html'), pdf = join(destino, `Manual de ${nombre.replace(/[\\/:*?"<>|\s]+/g, ' ').trim()}.pdf`);
  const img = (f, alt) => `<img src="${f}" alt="${seguro(alt)}" width="${w}" height="${h}">`;
  const EMPIEZA = (a, i) => a.capitulo && a.capitulo !== apartados[i - 1]?.capitulo, H = apartados[0].capitulo ? 'h3' : 'h2';
  const SECCION = (a, i) => { let n = 0; return `<section id="a${i + 1}"${movil ? ' class="de-pie"' : ''}>${EMPIEZA(a, i) ? `<h2 class="capitulo">${seguro(a.capitulo)}</h2>` : ''}<${H} class="n"><span>${i + 1}</span>${seguro(a.titulo)}</${H}><p>${seguro(a.para)}${a.tras >= 0 ? ` Sigue donde acaba <a href="#a${a.tras + 1}">${seguro(apartados[a.tras].titulo)}</a>.` : ''}</p><div class="fila">
${a.escenas.map((e) => { const van = e.pasos.map((p) => ({ ...p, n: ++n })); return `<div class="escena"><ol class="pasos">${van.map((p) => `<li value="${p.n}"><span>${seguro(p.dicho)}</span></li>`).join('')}</ol><div class="foto">${img(e.foto, `La pantalla en el paso ${van.map((p) => p.n).join(', ')}`)}${van.map((p) => (p.caja ? `<i style="left:${p.caja[0]}%;top:${p.caja[1]}%;width:${p.caja[2]}%;height:${p.caja[3]}%" aria-hidden="true"><b>${p.n}</b></i>` : '')).join('')}</div></div>`; }).join('\n')}
<figure class="final"><figcaption>${seguro(a.final)}</figcaption>${img(a.foto, 'La pantalla al acabar')}</figure></div></section>`; };
  await writeFile(html, `<!DOCTYPE html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light dark"><title>${seguro(nombre)}: manual de usuario</title><style>${ESTILO}</style></head>
<body style="--marca:${marca}"${movil ? ' class="movil"' : ''}><header class="tapa"><div><h1>${seguro(nombre)}</h1><p>Manual de usuario</p>${img(portada, `${nombre} al abrirlo`)}</div></header>
<main><p class="que">${seguro(que)}</p>${video ? `<video src="${encodeURIComponent(basename(video))}" controls preload="metadata" width="1920" height="1080" aria-label="${seguro(nombre)}, paso a paso, en vídeo y sin sonido. Todo lo que sale está en los apartados de abajo"></video>` : ''}<nav aria-label="Índice"><ol class="indice">${apartados.map((a, i) => `${EMPIEZA(a, i) ? `${i ? '</ol></li>' : ''}<li><b>${seguro(a.capitulo)}</b><ol>` : ''}<li><a href="#a${i + 1}"><span>${i + 1}</span><span>${seguro(a.titulo)}</span></a></li>`).join('')}${apartados[0].capitulo ? '</ol></li>' : ''}</ol></nav>
${apartados.map(SECCION).join('\n')}</main></body></html>`);
  const nav = await chromium.launch();
  try { const p = await nav.newPage({ colorScheme: 'light' }); await p.goto(pathToFileURL(html).href); await imprime(p, pdf); } finally { await nav.close(); }
  return { html, pdf, video };
}

const LARGO = 8; // con más apartados que estos hacen falta capítulos, y el vídeo se haría eterno
/** Lo último antes de pintarlo: los iconos dichos para que se encuentren y, si es largo, capítulos y lo que sale en el vídeo. */
export async function arregla(apartados, nombre) {
  await nombra(apartados, nombre).catch(() => {});
  if (apartados.length <= LARGO) return apartados;
  const l = await capitulos(apartados, nombre).then((c) => ordena(apartados, c)).catch(() => apartados), van = await paraVideo(l, nombre).catch(() => []);
  for (const a of l) a.video = van.includes(a.titulo);
  return l;
}

const TURNOS = 40, VUELTAS = 3; // más vueltas y cortas: con una larga se le llenaba la memoria y no llegaba a guardar
export async function manual({ carpeta, destino, avisa = console.log }) {
  carpeta = resolve(carpeta);
  const manos = manosDe(carpeta), nombre = nombreDe(carpeta);
  await mkdir(destino, { recursive: true });
  const { donde, promesas, nota, cierra } = await manos.prepara(carpeta, join(destino, 'copia')), c = Object.assign(cuaderno(donde, manos, promesas), { donde }), l = libro(c);
  try {
    let h, van;
    for (let vez = 1; vez <= VUELTAS && (vez < 3 || l.apartados.length > van); vez++) {
      van = l.apartados.length; l.quedan = TURNOS;
      const mcp = await ofrece(l, (que, a, t) => avisa(que === 'apartado' ? `   ${/^Guardado/.test(t) ? '✔ apartado' : '– no vale'}: ${a.titulo}${/^Guardado/.test(t) ? '' : ` (${t})`}` : `   ${a.pasos?.map(manos.dicho).join(' · ').slice(0, 150) || 'mira la pantalla'}`));
      await paraHermes();
      h = await hermes(destino, `manual-${vez}`, encargo(manos, nombre, promesas, nota, l, c), TURNOS).finally(async () => { await paraHermes(); mcp.close(); mcp.closeAllConnections(); });
      if (!h.medias && !h.corte) break; // ha dicho FIN
      avisa(`   Vuelta ${vez}: ${h.corte || 'se queda sin turnos'}. Van ${l.apartados.length} apartados`);
    }
    if (!l.apartados.length) throw new Error(h.corte || 'Hermes no ha escrito ningún apartado');
    let nitida;
    const { foto } = await manos.pasada(donde, [], { async mira(p, momento) { if (momento === 'fin') nitida = (await manos.enfoca(p, [])).foto; } });
    if (manos.apaga) await manos.apaga(); // sin el emulador, Qwen4 tiene más memoria para repasarlo
    for (const a of l.apartados) Object.assign(a, await corrige(a, nombre).catch(() => ({})));
    const primera = await tapa(l.apartados, foto, promesas, nombre);
    for (const x of [primera, ...l.apartados]) Object.assign(x, await sinFaltas(x).catch(() => ({})));
    const mide = [16, 20].map((x) => foto.readUInt32BE(x)); // lo dice el propio PNG
    return await guarda(destino, { ...primera, carpeta, foto: nitida, marca: color(foto), mide, movil: mide[1] > mide[0], apartados: await arregla(l.apartados, primera.nombre) }, avisa);
  } finally { cierra(); }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const carpeta = process.argv.slice(2).find((x) => !x.startsWith('--'));
  if (!carpeta) { console.log('Falta la carpeta de la web o la app.'); process.exit(1); }
  await enciende(esApp(resolve(carpeta)));
  const { html, pdf, video } = await manual({ carpeta, destino: join(dirname(fileURLToPath(import.meta.url)), 'manuales', `${nombreDe(resolve(carpeta))}-${new Date().toLocaleString('sv-SE').replace(/[ :]/g, '-').slice(0, 16)}`) });
  await apaga();
  console.log(['', html, pdf, video].filter((x) => x !== undefined).join('\n'));
  if (process.argv.includes('--abre')) spawn('explorer.exe', [html]);
}
