// Lo que vale para cualquier pantalla, sea de una web o de un móvil: decirla con palabras, comparar dos y encontrar un control por su nombre.
// Una pantalla es una lista de { nivel, rol, nombre, estado, valor, lugar, pista }. Cada juego de manos la saca a su manera.
import { pide } from './ajustes.mjs';
import { di } from './idioma.mjs';

const { PNG } = pide('playwright-core/lib/utilsBundle');

export const TOCABLES = new Set(['button', 'link', 'textbox', 'searchbox', 'combobox', 'checkbox', 'radio', 'switch', 'tab', 'menuitem', 'menuitemcheckbox', 'menuitemradio', 'option', 'spinbutton', 'slider', 'gridcell', 'treeitem']);
export const LUGARES = new Set(['region', 'article', 'form', 'dialog', 'alertdialog', 'navigation', 'complementary', 'group', 'tabpanel', 'table', 'grid', 'figure', 'listitem', 'search', 'menu', 'list']);
const MUDOS = new Set(['row', 'rowgroup', 'generic', 'list', 'listitem', 'main', 'banner', 'contentinfo', 'document']); // solo cuentan por lo que llevan dentro

export const corta = (s, n) => (s.length > n ? `${s.slice(0, n)}…` : s);

const como = (e) => [e.estado.length ? `[${e.estado.join(', ')}]` : '', corta(e.valor, 200)].filter(Boolean).join(' ');
export const quien = (e) => e.rol + (e.nombre ? ` "${corta(e.nombre, 90)}"` : '');
export const frase = (e) => quien(e) + (como(e) ? `: ${como(e)}` : '') + (e.pista ? ` (pista: ${e.pista})` : '');

/** Qué aparece (+), desaparece (−) o cambia (→) entre dos momentos. Lo que no tiene nombre ni se puede tocar solo sale con `todos`: una imagen sin `alt`, por ejemplo. */
export function cambios(antes, despues, todos = false) {
  const cuenta = (e) => e.valor || ((e.nombre || todos) && !MUDOS.has(e.rol)) || TOCABLES.has(e.rol);
  const quedan = new Map();
  for (const e of antes.filter(cuenta)) { const k = `${e.lugar}|${frase(e)}`; quedan.set(k, [...(quedan.get(k) ?? []), e]); }
  const mas = despues.filter(cuenta).filter((e) => !quedan.get(`${e.lugar}|${frase(e)}`)?.shift());
  const porLugar = new Map();
  const pon = (e, t) => porLugar.set(e.lugar, [...(porLugar.get(e.lugar) ?? []), t]);
  const menos = [...quedan.values()].flat();
  const idas = menos.filter((e) => e.nombre && LUGARES.has(e.rol)).map((e) => `${e.lugar ? `${e.lugar} › ` : ''}${e.rol} "${corta(e.nombre, 60)}"`);
  for (const e of menos) {
    if (idas.some((z) => e.lugar === z || e.lugar.startsWith(`${z} › `))) continue;
    const i = mas.findIndex((d) => d.lugar === e.lugar && quien(d) === quien(e));
    if (i < 0) pon(e, `− ${frase(e)}`);
    else pon(e, `${quien(e)}: ${como(e) || 'vacío'} → ${como(mas.splice(i, 1)[0]) || 'vacío'}`);
  }
  for (const e of mas) pon(e, `+ ${frase(e)}`);
  const todo = [...porLugar].flatMap(([lugar, l]) => [...(lugar ? [`en ${lugar}:`] : []), ...l.map((t) => (lugar ? `  ${t}` : t))]);
  return todo.length > 45 ? [...todo.slice(0, 44), `… y ${todo.length - 44} cambios más`] : todo;
}

/** La pantalla entera en pocas letras: de una fila larga de iguales enseña las primeras, la última y las que llevan algo. */
export function resumen(entradas) {
  const salida = [];
  const pinta = (desde, hasta) => {
    let i = desde;
    while (i < hasta) {
      const { rol, nivel } = entradas[i], grupo = [];
      while (i < hasta && entradas[i].rol === rol && entradas[i].nivel === nivel) { let j = i + 1; while (j < hasta && entradas[j].nivel > nivel) j++; grupo.push([i, j]); i = j; }
      let ocultas = 0;
      grupo.forEach(([a, b], k) => {
        const lleno = b === a + 1 && como(entradas[a]) && !entradas[a].nombre.endsWith(entradas[a].valor || '\0');
        if (grupo.length > 8 && k > 2 && k < grupo.length - 1 && !lleno) { ocultas++; return; }
        if (ocultas) { salida.push(`${'  '.repeat(nivel)}(… ${ocultas} ${rol} más)`); ocultas = 0; }
        if (!(entradas[a].rol === 'row' && b > a + 1)) salida.push('  '.repeat(nivel) + frase(entradas[a]));
        pinta(a + 1, b);
      });
    }
  };
  pinta(0, entradas.length);
  return corta(salida.join('\n'), 7000);
}

const SIRVE = { escribe: new Set(['textbox', 'searchbox', 'combobox', 'spinbutton', 'slider']), elige: new Set(['combobox', 'listbox']) }; // donde se puede hacer eso
/** Encuentra lo que una persona llamaría así: 'Guardar', 'button "Guardar"' o 'Prioridad #2' si hay varios. Si se dice qué se va a hacer, no duda entre la caja «Buscar» y el botón «Buscar» para escribir. */
export function localiza(en, entradas, accion) {
  en = en.split(' › ').at(-1); // a veces copia la ruta entera: region "Notas" › button "Borrar"
  let [, rol, resto, n] = /^\s*(?:([a-z]+)(?=\s+["«]|\s*#\d|\s*$)\s*)?["«]?(.*?)["»]?\s*(?:#(\d+))?\s*$/s.exec(en);
  if (rol && !TOCABLES.has(rol) && !entradas.some((e) => e.rol === rol)) [rol, resto] = [undefined, `${rol} ${resto}`]; // «guardar» es un nombre, no un tipo de control
  const nombre = resto.trim(), igual = (a, b) => a.toLowerCase() === b.toLowerCase();
  const conRol = entradas.filter((e) => !rol || e.rol === rol);
  let hay = conRol.filter((e) => (nombre || /""|«»/.test(en) ? e.nombre === nombre : true)); // button "" es el que no tiene nombre; button #2, el segundo que haya
  if (!hay.length && nombre) hay = conRol.filter((e) => [e.nombre, e.pista, e.id].some((x) => x && igual(x, nombre)));
  if (!hay.length && nombre) hay = conRol.filter((e) => TOCABLES.has(e.rol) && e.nombre.toLowerCase().includes(nombre.toLowerCase()));
  if (!rol && hay.some((e) => TOCABLES.has(e.rol))) hay = hay.filter((e) => TOCABLES.has(e.rol));
  if (hay.length > 1 && !n && SIRVE[accion]) { const l = hay.filter((e) => SIRVE[accion].has(e.rol)); if (l.length) hay = l; }
  if (hay.length > 1 && !n) throw new Error(di`Hay ${hay.length} «${nombre || rol}»: ${hay.slice(0, 6).map((e, i) => di`#${i + 1} ${e.rol} en ${e.lugar || di`la página`}`).join('; ')}. Pon el número detrás: ${en.trim()} #1`);
  const e = hay[(n ?? 1) - 1];
  if (e) return { e };
  const palabras = nombre.toLowerCase().split(/\s+/), parecidos = [...new Set(entradas.filter((x) => TOCABLES.has(x.rol) && x.nombre && (rol ? x.rol === rol : palabras.some((w) => w.length > 2 && x.nombre.toLowerCase().includes(w)))).map(quien))];
  const valen = [...new Set(entradas.filter((x) => (SIRVE[accion] ?? TOCABLES).has(x.rol)).map(quien))], cajas = SIRVE[accion] && valen.length; // si iba a escribir, solo se le enseñan las cajas, con un ejemplo: hay quien pone en «en» lo que quiere escribir
  return { nombre: nombre || en, n: n ?? 1, nada: new Error(`${di`No está «${en}» en la pantalla.`} ${parecidos.length ? `${di`Parecidos`}: ${parecidos.slice(0, 8).join(', ')}` : `${cajas ? accion === 'elige' ? di`Donde se puede elegir` : di`Donde se puede escribir` : di`Lo que se puede tocar`}: ${(cajas ? valen : [...new Set(entradas.filter((x) => TOCABLES.has(x.rol)).map(quien))]).slice(0, 14).join(', ')}`}${cajas ? `. ${di`En «en» va el nombre de la caja y en «texto» lo que se pone en ella`}: ${JSON.stringify({ accion, en: (parecidos[0] ?? valen[0]).replace(/^\w+ "(.*)"$/s, '$1'), texto: en })}` : ''}`) };
}

/** Cómo se llama en una frase lo que Hermes ha señalado: button "Guardar" es «Guardar». */
export const llamado = (en, di = (t, ...v) => String.raw({ raw: t }, ...v)) => { const t = en.split(' › ').at(-1).replace(/^[a-z]+\s+(?=")/, '').replace(/^"(.*)"/s, '$1').trim(); return t && !/^#\d+$/.test(t) ? di`«${t}»` : `${di`uno que no tiene nombre`}${t && ` (${t})`}`; };

/** «+200,-50» como [200, -50]. */
export const distancia = (a = '') => /^\s*([+-]?\d+)\s*[,;]\s*([+-]?\d+)\s*$/.exec(a)?.slice(1).map(Number);
/** Cuánto se adelanta el reloj con «+2 días» o «3 horas», en milisegundos. */
export function salto(texto) {
  const [, n, que] = /([+-]?\d+)\s*(d[ií]a|hora|minuto)/i.exec(texto) ?? [];
  if (!n) throw new Error('falta decir cuánto: +2 días, +3 horas');
  return n * { d: 864e5, h: 36e5, m: 6e4 }[que[0].toLowerCase()];
}
export const hacia = ([x, y]) => [x && `${Math.abs(x)} px a la ${x > 0 ? 'derecha' : 'izquierda'}`, y && `${Math.abs(y)} px hacia ${y > 0 ? 'abajo' : 'arriba'}`].filter(Boolean).join(' y ');

export const sinCifras = (t) => t.replace(/\d+/g, '#');
export const molde = (e) => `${e.lugar}|${e.rol}|${sinCifras(e.nombre)}|${sinCifras(e.valor)}`;
export const firma = (l) => l.map((e) => `${e.nivel}${frase(e)}`).join('\n');
/** Lo que tiene que volver a salir para que un fallo cuente: la pantalla del final y lo que pasó en el último paso. La hora y los códigos inventados cambian siempre. */
export const huella = (r) => JSON.stringify([r.texto, ...['error', 'cambios', 'sucesos', 'leido'].map((k) => r.hechos.at(-1)?.[k])]).replace(/\b\d{1,2}:\d{2}(:\d{2})?\b/g, 'hora').replace(/\b(?=[\w-]*\d)(?=[\w-]*[a-z])[\w-]{8,}\b/gi, 'código');
/** Si dos pasadas dan lo mismo. Con algo en marcha en la primera (un contador, un entrenamiento) los números salen distintos cada vez: entonces cuenta todo menos ellos. `saca` dice qué se compara. */
export const mismo = (a, b, saca = huella) => { const [x, y] = [saca(a), saca(b)], sin = (t) => t.replace(/\d[\d.,]*/g, '#'); return x === y || (a.hechos.some((h) => h.viva) && sin(x) === sin(y)); };

/** Parte de la imagen que cambia, de 0 a 1. Con `caja`, solo dentro de ella. */
export const distinta = (a, b) => (!a || !b || a.equals(b) ? 0 : cambiada(PNG.sync.read(a), PNG.sync.read(b)));
export function cambiada(x, y, [izquierda, arriba, derecha, abajo] = [0, 0, x.width, x.height]) {
  if (x.width !== y.width || x.height !== y.height) return 1;
  let n = 0;
  for (let f = arriba; f < abajo; f++) for (let i = (f * x.width + izquierda) * 4, fin = (f * x.width + derecha) * 4; i < fin; i += 4) if (Math.abs(x.data[i] - y.data[i]) + Math.abs(x.data[i + 1] - y.data[i + 1]) + Math.abs(x.data[i + 2] - y.data[i + 2]) > 24) n++;
  return n / ((derecha - izquierda) * (abajo - arriba));
}

/** Cuánta imagen cambia fuera de esas `cajas` ([x, y, ancho, alto]), en partes de una ventana de 1280x800. No dice nada si también cambia el texto de fuera del control `e`. */
export function fueraDe(e, antes, ahora, foto, nueva, cajas) {
  const i = antes.indexOf(e), sin = (l) => { let j = i + 1; while (l[j]?.nivel > e.nivel) j++; return firma(l.toSpliced(i, j - i)); };
  if (i < 0 || !foto || !nueva || sin(antes) !== sin(ahora)) return undefined;
  const a = PNG.sync.read(foto), b = PNG.sync.read(nueva), n = ([x, y, x2, y2]) => (x2 > x && y2 > y ? cambiada(a, b, [x, y, x2, y2]) * (x2 - x) * (y2 - y) : 0), borde = 8; // el resalte del foco se sale un poco
  return Math.max(0, n([0, 0, a.width, a.height]) - cajas.reduce((s, [x, y, w, h]) => s + n([Math.max(0, x - borde), Math.max(0, y - borde), Math.min(a.width, x + w + borde), Math.min(a.height, y + h + borde)].map(Math.round)), 0)) / (1280 * 800);
}

/** Qué pantalla es: el sitio (la dirección, la actividad) y las zonas con nombre. Lo que ha escrito la IA no cuenta. */
export const zona = (sitio, l, escrito) => {
  const sin = (t) => escrito.reduce((s, x) => s.replaceAll(x, '…'), t);
  return [sitio, ...new Set(l.filter((e) => e.nombre && ['dialog', 'alertdialog', 'form', 'region', 'tabpanel'].includes(e.rol)).map((e) => sin(quien(e))))].join(' | ');
};

/** El nombre de un control sin lo que haya escrito la IA ni los números: «Editar tarjeta Una» y «Editar tarjeta Dos» son el mismo. */
export const control = (e, escrito = []) => `${e.rol} "${escrito.reduce((s, x) => s.replaceAll(x, '…'), e.nombre).replace(/\b[A-Z]{1,2}\d+\b|\d+/g, '#')}"`;
