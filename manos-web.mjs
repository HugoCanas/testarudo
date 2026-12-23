// Las manos de Testarudo en una web, sin IA: abre la página desde cero, hace los pasos como una persona y cuenta qué cambia en cada uno.
// Para probar otra cosa (un móvil, un programa de Windows) hacen falta otras manos con esta misma función `pasada`.
import { createRequire } from 'node:module';
import { readFile } from 'node:fs/promises';

const pide = createRequire('D:/IA/agentes/navegador/package.json'); // el Playwright de los agentes, para no instalar otro
const { chromium } = pide('playwright');
const { PNG } = pide('playwright-core/lib/utilsBundle');

export const TOCABLES = new Set(['button', 'link', 'textbox', 'searchbox', 'combobox', 'checkbox', 'radio', 'switch', 'tab', 'menuitem', 'menuitemcheckbox', 'menuitemradio', 'option', 'spinbutton', 'slider', 'gridcell', 'treeitem']);
const LUGARES = new Set(['region', 'article', 'form', 'dialog', 'alertdialog', 'navigation', 'complementary', 'group', 'tabpanel', 'table', 'grid', 'figure', 'listitem', 'search', 'menu', 'list']);
const MUDOS = new Set(['row', 'rowgroup', 'generic', 'list', 'listitem', 'main', 'banner', 'contentinfo', 'document']); // solo cuentan por lo que llevan dentro
const TECLAS = { ctrl: 'Control', control: 'Control', mayús: 'Shift', mayus: 'Shift', shift: 'Shift', alt: 'Alt', intro: 'Enter', espacio: 'Space', suprimir: 'Delete', supr: 'Delete', retroceso: 'Backspace', esc: 'Escape', tabulador: 'Tab', izquierda: 'ArrowLeft', derecha: 'ArrowRight', arriba: 'ArrowUp', abajo: 'ArrowDown', inicio: 'Home', fin: 'End' };
const corta = (s, n) => (s.length > n ? `${s.slice(0, n)}…` : s);

/** La pantalla como la oiría alguien que no ve: una entrada por línea, con el lugar donde está. */
function lineas(aria) {
  const pila = [], salida = [];
  for (const linea of aria.split('\n')) {
    const m = /^(\s*)- (.*)$/.exec(linea);
    if (!m) continue;
    const texto = m[2].replace(/^'((?:[^']|'')*)'/, (_, k) => k.replaceAll("''", "'"));
    const [, rol = 'text', nombre = '""', estado = '', valor = ''] = /^([\w/-]+)(?: ("(?:[^"\\]|\\.)*"))?((?: \[[^\]]*\])*)(?::(?: (.*))?)?$/s.exec(texto) ?? [];
    const limpio = (t) => { try { return t.startsWith('"') ? JSON.parse(t) : t; } catch { return t; } };
    const nivel = m[1].length / 2;
    pila.length = nivel;
    if (rol.startsWith('/')) { if (rol === '/placeholder' && pila[nivel - 1]) pila[nivel - 1].pista = limpio(valor); continue; }
    if (rol === 'text' && ['textbox', 'searchbox', 'combobox', 'spinbutton'].includes(pila[nivel - 1]?.rol)) { pila[nivel - 1].valor = limpio(valor); continue; }
    const e = { nivel, rol, nombre: limpio(nombre), estado: estado.match(/[^[\] ]+/g)?.filter((x) => !x.startsWith('level')) ?? [], valor: limpio(valor),
      lugar: pila.filter((a) => a && a.nombre && LUGARES.has(a.rol)).map((a) => `${a.rol} "${corta(a.nombre, 60)}"`).join(' › ') };
    pila[nivel] = e;
    salida.push(e);
  }
  // El texto de una etiqueta repite el nombre de su control: sobra.
  const nombres = new Set(salida.filter((e) => e.nombre).map((e) => `${e.lugar}|${e.nombre}`));
  return salida.filter((e) => !(e.rol === 'text' && nombres.has(`${e.lugar}|${e.valor}`)));
}

const como = (e) => [e.estado.length ? `[${e.estado.join(', ')}]` : '', corta(e.valor, 200)].filter(Boolean).join(' ');
const quien = (e) => e.rol + (e.nombre ? ` "${corta(e.nombre, 90)}"` : '');
const frase = (e) => quien(e) + (como(e) ? `: ${como(e)}` : '') + (e.pista ? ` (pista: ${e.pista})` : '');

/** Qué aparece (+), desaparece (−) o cambia (→) entre dos momentos. */
function cambios(antes, despues) {
  const cuenta = (e) => e.valor || (e.nombre && !MUDOS.has(e.rol)) || TOCABLES.has(e.rol);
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

/** Encuentra lo que una persona llamaría así: 'Guardar', 'button "Guardar"' o 'Prioridad #2' si hay varios. */
async function busca(p, en, entradas) {
  en = en.split(' › ').at(-1); // a veces copia la ruta entera: region "Notas" › button "Borrar"
  let [, rol, resto, n] = /^\s*(?:([a-z]+)(?=\s+["«]|\s*#\d|\s*$)\s*)?["«]?(.*?)["»]?\s*(?:#(\d+))?\s*$/s.exec(en);
  if (rol && !TOCABLES.has(rol) && !entradas.some((e) => e.rol === rol)) [rol, resto] = [undefined, `${rol} ${resto}`]; // «guardar» es un nombre, no un tipo de control
  const nombre = resto.trim(), igual = (a, b) => a.toLowerCase() === b.toLowerCase();
  const conRol = entradas.filter((e) => !rol || e.rol === rol);
  let hay = nombre ? conRol.filter((e) => e.nombre === nombre) : conRol;
  if (!hay.length) hay = conRol.filter((e) => igual(e.nombre, nombre) || (e.pista && igual(e.pista, nombre)));
  if (!hay.length) hay = conRol.filter((e) => TOCABLES.has(e.rol) && e.nombre.toLowerCase().includes(nombre.toLowerCase()));
  if (!rol && hay.some((e) => TOCABLES.has(e.rol))) hay = hay.filter((e) => TOCABLES.has(e.rol));
  if (hay.length > 1 && !n) throw new Error(`Hay ${hay.length} «${nombre || rol}»: ${hay.slice(0, 6).map((e, i) => `#${i + 1} ${e.rol} en ${e.lugar || 'la página'}`).join('; ')}. Pon el número detrás: ${en.trim()} #1`);
  const e = hay[(n ?? 1) - 1];
  if (e) {
    const iguales = entradas.filter((x) => x.rol === e.rol && x.nombre === e.nombre);
    return [p.getByRole(e.rol, e.nombre ? { name: e.nombre, exact: true } : {}).nth(e.nombre ? iguales.indexOf(e) : entradas.filter((x) => x.rol === e.rol).indexOf(e)), e];
  }
  const texto = p.getByText(nombre || en, { exact: true }).filter({ visible: true });
  if (await texto.count()) return [texto.nth((n ?? 1) - 1)];
  const palabras = nombre.toLowerCase().split(/\s+/), parecidos = [...new Set(entradas.filter((x) => TOCABLES.has(x.rol) && x.nombre && (rol ? x.rol === rol : palabras.some((w) => w.length > 2 && x.nombre.toLowerCase().includes(w)))).map(quien))];
  throw new Error(`No está «${en}» en la pantalla. ${parecidos.length ? `Parecidos: ${parecidos.slice(0, 8).join(', ')}` : `Lo que se puede tocar: ${[...new Set(entradas.filter((x) => TOCABLES.has(x.rol)).map(quien))].slice(0, 14).join(', ')}`}`);
}

const porque = (error) => {
  const t = String(error.message ?? error);
  if (/not enabled/.test(t)) return 'no se puede: está desactivado';
  const tapa = /<([^>]{1,120})>[^<]*(?:<\/\w+>)?[^\n]*intercepts pointer events/.exec(t);
  if (tapa) return `no se puede pulsar: lo tapa <${tapa[1]}>`;
  if (/not visible|outside of the viewport/.test(t)) return 'no se puede: no se ve en la pantalla';
  if (/Malformed value/.test(t)) return 'esa caja no admite ese texto: las fechas se escriben 2027-03-15 y las horas 18:30';
  if (/^(locator|page|elementHandle)?\.?\w*:? ?Timeout \d+ms/.test(t)) return 'no responde: puede que ya no esté en la pantalla. Pide la pantalla para verlo';
  return t.split('\n')[0].replace(/^(locator|page|keyboard)\.\w+: /, '');
};

const tecla = (t) => TECLAS[t.trim().toLowerCase()] ?? t.trim();
const conTecla = (texto = '') => texto.split('+').map(tecla).filter((t) => ['Shift', 'Control', 'Alt'].includes(t));
const distancia = (a = '') => /^\s*([+-]?\d+)\s*[,;]\s*([+-]?\d+)\s*$/.exec(a)?.slice(1).map(Number);
const hacia = ([x, y]) => [x && `${Math.abs(x)} px a la ${x > 0 ? 'derecha' : 'izquierda'}`, y && `${Math.abs(y)} px hacia ${y > 0 ? 'abajo' : 'arriba'}`].filter(Boolean).join(' y ');

export const ACCIONES = {
  pulsa: (p, l, { texto }) => l.click({ modifiers: conTecla(texto) }),
  doble: (p, l) => l.dblclick(),
  menu: (p, l) => l.click({ button: 'right' }),
  pasa: (p, l) => l.hover(),
  async rueda(p, l, { texto = '' }) { await l?.hover(); await p.mouse.wheel(0, (/\d+/.exec(texto)?.[0] ?? 300) * (/arriba/i.test(texto) ? -1 : 1)); },
  async escribe(p, l, { texto = '' }) {
    if (/^(date|time|month|week|datetime-local|color|range)$/.test(await l.evaluate((e) => e.type ?? ''))) return l.fill(texto);
    await l.click(); await p.keyboard.press('Control+a');
    await (texto ? p.keyboard.type(texto) : p.keyboard.press('Delete'));
  },
  teclea: (p, _, { texto = '' }) => p.keyboard.type(texto),
  tecla: (p, _, { texto = '' }) => p.keyboard.press(texto.split('+').map((t) => (/\+/.test(texto) && t.trim().length === 1 ? t.trim().toLowerCase() : tecla(t))).join('+')),
  elige: (p, l, { texto = '' }) => l.selectOption({ label: texto }).catch((e) => { if (/not a <select>/.test(e.message)) throw new Error('no es una lista desplegable: usa pulsa'); throw new Error(`no tiene la opción «${texto}»`); }),
  async arrastra(p, l, { a, texto }, encuentra) {
    const centro = async (x) => { const b = await x.boundingBox(); return [b.x + b.width / 2, b.y + b.height / 2]; };
    const [x, y] = await centro(l), d = distancia(a), [hx, hy] = d ? [x + d[0], y + d[1]] : await centro((await encuentra(a))[0]), teclas = conTecla(texto);
    for (const t of teclas) await p.keyboard.down(t);
    await p.mouse.move(x, y); await p.mouse.down();
    await p.mouse.move(x + Math.sign(hx - x) * 12, y + Math.sign(hy - y) * 8, { steps: 4 });
    await p.mouse.move(hx, hy, { steps: 15 }); await p.waitForTimeout(200); await p.mouse.up();
    for (const t of teclas) await p.keyboard.up(t);
  },
  async sube(p, l, { texto = '', archivo = 'datos.csv' }) {
    const [caja] = await Promise.all([p.waitForEvent('filechooser', { timeout: 2000 }), l.click()]).catch(() => { throw new Error('no se ha abierto la ventana para elegir archivo'); });
    await caja.setFiles({ name: archivo, mimeType: 'text/plain', buffer: Buffer.from(texto) });
  },
  recarga: (p) => p.reload(),
  atras: (p) => p.goBack({ timeout: 3000 }),
  espera: (p, _, { texto = '1' }) => p.waitForTimeout(Math.min(Number.parseFloat(texto) || 1, 10) * 1000),
  async ventana(p, _, { texto = '' }) { const [w, h] = texto.match(/\d+/g)?.map(Number) ?? []; await p.setViewportSize({ width: Math.max(w || 390, 200), height: Math.max(h || 800, 200) }); },
  lee: () => {},
};
const SIN_SITIO = new Set(['teclea', 'tecla', 'recarga', 'atras', 'espera', 'ventana']);

/** Lo que quería decir: la tecla puesta en «en», el botón puesto en «texto», o escribir sin decir dónde (va a donde esté el foco). */
const derecho = (p) => {
  if (SIN_SITIO.has(p.accion) && !p.texto && p.en) return { accion: p.accion, texto: p.en };
  if (p.accion === 'escribe' && !p.en) return { accion: 'teclea', texto: p.texto };
  if (['pulsa', 'doble', 'menu', 'pasa', 'lee'].includes(p.accion) && !p.en && p.texto) return { accion: p.accion, en: p.texto };
  return p;
};

/** El paso, dicho para una persona. */
export function dicho({ accion, en = '', texto = '', a = '', archivo }) {
  const limpio = (t) => t.replace(/^[a-z]+\s+(?=")/, '').replace(/^"(.*)"/s, '$1');
  const e = `«${limpio(en)}»`, t = `«${texto}»`;
  const con = conTecla(texto).length ? ` con ${texto} pulsada` : '', d = distancia(a);
  return { pulsa: `Pulsa ${e}${con}`, menu: `Haz clic derecho en ${e}`, pasa: `Pasa el ratón por encima de ${e}`, rueda: `Gira la rueda hacia ${/arriba/i.test(texto) ? 'arriba' : 'abajo'}${en ? ` sobre ${e}` : ''}`, doble: `Haz doble clic en ${e}`, escribe: texto ? `En ${e} escribe ${t}` : `Borra lo que pone en ${e}`, teclea: `Teclea ${t}`, tecla: `Pulsa la tecla ${texto}`, elige: `En ${e} elige ${t}`,
    arrastra: `Arrastra ${e} ${d ? hacia(d) : `hasta «${limpio(a)}»`}${con}`, sube: `Pulsa ${e} y elige un archivo ${archivo ?? 'datos.csv'} con ${t}`, recarga: 'Recarga la página', atras: 'Vuelve atrás en el navegador', espera: `Espera ${texto || 1} s`, ventana: `Pon la ventana a ${texto}`, lee: `Mira ${e}` }[accion] ?? accion;
}

const sinCifras = (t) => t.replace(/\d+/g, '#'), molde = (e) => `${e.lugar}|${e.rol}|${sinCifras(e.nombre)}|${sinCifras(e.valor)}`;
const aria = async (p, solos) => lineas(await p.locator('body').ariaSnapshot().catch(() => '')).map((e) => (solos?.has(molde(e)) ? { ...e, nombre: sinCifras(e.nombre), valor: sinCifras(e.valor) } : e));
const firma = (l) => l.map((e) => `${e.nivel}${frase(e)}`).join('\n');
/** Espera a que la pantalla lleve un rato sin cambiar: lo que se va con una animación tarda dos o tres décimas en irse. */
async function quieta(p, solos) {
  let a = await aria(p, solos), iguales = 0;
  for (let i = 0; i < 14 && iguales < 3; i++) { await p.waitForTimeout(90); const b = await aria(p, solos); iguales = firma(a) === firma(b) ? iguales + 1 : 0; a = b; }
  return a;
}
/** Qué cambia sin que nadie toque nada, como un reloj o una cuenta atrás: se mira tres veces. */
// shortcut: solo cifras; un carrusel que cambia de texto solo sigue pareciendo un cambio. Si molesta, guardar también esos textos.
async function vivos(p) {
  const fotos = [await retrato(p)], l = [await aria(p)];
  for (const i of [1, 2]) { await p.waitForTimeout(1100); l[i] = await aria(p); fotos[i] = await retrato(p); }
  const faltan = (x, y) => { const hay = new Set(y.map((e) => `${e.lugar}|${frase(e)}`)); return new Set(x.filter((e) => !hay.has(`${e.lugar}|${frase(e)}`)).map(molde)); };
  return { solos: faltan(l[0], l[1]).intersection(faltan(l[1], l[0])).intersection(faltan(l[1], l[2])).intersection(faltan(l[2], l[1])), vaiven: Math.max(distinta(fotos[0], fotos[1]), distinta(fotos[1], fotos[2])) };
}
/** Lo que tiene que volver a salir para que un fallo cuente: la pantalla del final y lo que pasó en el último paso. La hora y los códigos inventados cambian siempre. */
export const huella = (r) => JSON.stringify([r.texto, ...['error', 'cambios', 'sucesos', 'leido'].map((k) => r.hechos.at(-1)?.[k])]).replace(/\b\d{1,2}:\d{2}(:\d{2})?\b/g, 'hora').replace(/\b(?=[\w-]*\d)(?=[\w-]*[a-z])[\w-]{8,}\b/gi, 'código');
/** Dónde está quien usa la página: dirección, altura, si cabe de ancho y dónde caería lo que teclee. */
const donde = (p) => p.evaluate(() => {
  const a = document.activeElement, c = a?.getBoundingClientRect() ?? { x: 0, y: 0 }, n = a?.getAttribute('aria-label') || a?.labels?.[0]?.textContent || a?.textContent || '';
  const r = document.documentElement, tapado = [r, document.body].some((e) => /hidden|clip/.test(getComputedStyle(e).overflowX)); // si lo que sobra se recorta, no hay que mover nada
  return { ruta: location.pathname + location.search + location.hash, y: scrollY, sobra: tapado ? 0 : r.scrollWidth - r.clientWidth, caja: [c.x + scrollX, c.y + scrollY], foco: !a || a === document.body ? 'en ningún control' : `en ${a.getAttribute('role') ?? a.tagName.toLowerCase()} "${n.trim().slice(0, 60)}"` };
}).catch(() => ({ ruta: '', y: 0, sobra: 0, foco: '', caja: [0, 0] }));
const noCabe = ({ sobra }) => `La página no cabe de ancho: hay que moverla de lado para verla entera (sobran ${sobra} px)`;
const retrato = (p, mas) => p.screenshot({ animations: 'disabled', caret: 'hide', ...mas }).catch(() => null);
/** Parte de la imagen que cambia, de 0 a 1. Con `caja`, solo dentro de ella. */
const distinta = (a, b) => (!a || !b || a.equals(b) ? 0 : cambiada(PNG.sync.read(a), PNG.sync.read(b)));
function cambiada(x, y, [izquierda, arriba, derecha, abajo] = [0, 0, x.width, x.height]) {
  if (x.width !== y.width || x.height !== y.height) return 1;
  let n = 0;
  for (let f = arriba; f < abajo; f++) for (let i = (f * x.width + izquierda) * 4, fin = (f * x.width + derecha) * 4; i < fin; i += 4) if (Math.abs(x.data[i] - y.data[i]) + Math.abs(x.data[i + 1] - y.data[i + 1]) + Math.abs(x.data[i + 2] - y.data[i + 2]) > 24) n++;
  return n / ((derecha - izquierda) * (abajo - arriba));
}
const SIN_LETRAS = '*,*::before,*::after{color:transparent!important;-webkit-text-fill-color:transparent!important;-webkit-text-stroke-color:transparent!important;text-shadow:none!important;background-clip:border-box!important;transition:none!important}svg text,svg tspan{fill:transparent!important;stroke:transparent!important}';
/** Textos que están pero no se ven: si al volver transparentes las letras su trozo de imagen se queda igual, es que ya no se veían. Con `entera`, baja mirando toda la página. */
// shortcut: solo texto normal y de SVG. Lo escrito en las cajas y lo dibujado en un canvas no se mira.
async function invisibles(p, entera) {
  const mira = async () => {
    const textos = await p.evaluate(() => {
      const salida = [], nodos = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT), r = document.createRange();
      for (let n; (n = nodos.nextNode()); ) {
        const e = n.parentElement, texto = n.data.trim();
        if (texto.length < 3 || !e.checkVisibility({ visibilityProperty: true })) continue;
        r.selectNodeContents(n);
        const c = r.getBoundingClientRect(), caja = [Math.max(0, c.left), Math.max(0, c.top), Math.min(innerWidth, c.right), Math.min(innerHeight, c.bottom)].map(Math.round), [x, y] = [(caja[0] + caja[2]) / 2, (caja[1] + caja[3]) / 2];
        if (caja[2] - caja[0] > 8 && caja[3] - caja[1] > 8 && e.contains(document.elementFromPoint(x, y))) salida.push({ texto, caja, x, y }); // si ahí hay otra cosa, está tapado o recortado a propósito
      }
      return salida;
    });
    const con = await retrato(p), capa = await p.addStyleTag({ content: SIN_LETRAS }), sin = await retrato(p);
    await capa.evaluate((e) => e.remove());
    const [a, b] = [PNG.sync.read(con), PNG.sync.read(sin)];
    return textos.filter((t) => cambiada(a, b, t.caja) < 0.003);
  };
  const salida = new Set(), alto = await p.evaluate(() => [innerHeight, document.documentElement.scrollHeight]);
  for (let y = 0; y < (entera ? Math.min(alto[1], alto[0] * 25) : 1); y += alto[0] * 0.8) {
    if (entera) { await p.evaluate((y) => scrollTo({ top: y, behavior: 'instant' }), y); await p.waitForTimeout(250); }
    // Puede que tarde en salir, o que salga al pasar el ratón: se vuelve a mirar con el ratón encima.
    for (const t of (await mira()).slice(0, 5)) { await p.mouse.move(t.x, t.y); await p.waitForTimeout(700); if ((await mira()).some((x) => x.texto === t.texto && Math.hypot(x.x - t.x, x.y - t.y) < 30)) salida.add(corta(t.texto, 90)); }
  }
  return [...salida];
}
/** Qué pantalla es: la dirección y las zonas con nombre. Lo que ha escrito la IA no cuenta. */
const zona = (p, l, escrito) => {
  const sin = (t) => escrito.reduce((s, x) => s.replaceAll(x, '…'), t);
  const u = new URL(p.url());
  return [u.pathname + (u.hash.startsWith('#/') ? u.hash : ''), ...new Set(l.filter((e) => e.nombre && ['dialog', 'alertdialog', 'form', 'region', 'tabpanel'].includes(e.rol)).map((e) => sin(quien(e))))].join(' | ');
};

/**
 * Abre `url` en un navegador nuevo, sin nada guardado, y hace los pasos. Los primeros `sabidos` ya se vieron: se hacen deprisa y sin contarlos.
 * `mira(p, momento, datos)` deja asomarse a quien graba el vídeo. `solos` es lo que se sabe que cambia solo; si no se da, se averigua al abrir.
 * Con `repasa` busca al acabar textos que no se ven: en lo que haya en pantalla o, si no hay pasos, en la página entera.
 */
export async function pasada(url, pasos, { sabidos = 0, mira, solos, repasa } = {}) {
  const nav = await chromium.launch(), sucesos = [], esperando = [], casa = new URL(url).origin;
  try {
    // Sin animaciones: un contador que sube despacio, o que espera a que bajes hasta él, se leería a medias y nunca saldría igual dos veces.
    // shortcut: lo que solo falla con las animaciones puestas no se ve. Si hace falta, repetir cada pasada con ellas y comparar el final.
    const ctx = await nav.newContext({ viewport: { width: 1280, height: 800 }, locale: 'es-ES', reducedMotion: 'reduce', serviceWorkers: 'block', permissions: ['clipboard-read', 'clipboard-write'] });
    // De casa no sale nada: ni páginas de fuera ni envíos a otros servidores (un formulario de contacto mandaría mensajes de verdad).
    await ctx.route((u) => u.origin !== casa && /^https?:$/.test(u.protocol), (r) => {
      const q = r.request();
      if (q.method() === 'GET' && !q.isNavigationRequest()) return r.continue();
      sucesos.push(`BLOQUEADO por Testarudo: la página quería ${q.isNavigationRequest() ? 'ir' : 'enviar datos'} a ${corta(q.url(), 90)}`);
      return r.abort();
    });
    await ctx.routeWebSocket((u) => u.host !== new URL(casa).host, (ws) => ws.close());
    const p = await ctx.newPage();
    p.setDefaultTimeout(2500);
    p.on('pageerror', (e) => sucesos.push(`ERROR de la página: ${corta(String(e.message ?? e), 200)}`));
    p.on('console', (m) => m.type() === 'error' && !/ERR_FAILED|ERR_BLOCKED/.test(m.text()) && sucesos.push(`Error en la consola: ${corta(m.text(), 200)}`));
    p.on('dialog', (d) => { sucesos.push(`La página pregunta «${corta(d.message(), 160)}» y se le dice que sí`); return d.accept(); });
    p.on('download', (d) => esperando.push(d.path().then((r) => readFile(r, 'utf8')).then((t) => sucesos.push(`DESCARGA «${d.suggestedFilename()}» con: ${corta(JSON.stringify(t), 400)}`), () => sucesos.push(`La descarga «${d.suggestedFilename()}» ha fallado`))));
    ctx.on('page', (o) => { if (o !== p) { sucesos.push(`Se abre otra pestaña: ${corta(o.url(), 90)}`); esperando.push(o.close().catch(() => {})); } });
    await p.goto(url, { waitUntil: 'load', timeout: 15000 });

    let vaiven = 0;
    await quieta(p);
    if (!solos) ({ solos, vaiven } = await vivos(p));
    let antes = await quieta(p, solos), imagen = await retrato(p), escrito = [];
    const hechos = [], zonas = new Map([[zona(p, antes, escrito), await retrato(p, { fullPage: true, type: 'jpeg', quality: 60 })]]), alAbrir = sucesos.splice(0), tocables = new Map();
    let sobraba = (await donde(p)).sobra > 1;
    if (sobraba) alAbrir.push(noCabe(await donde(p)));
    const apunta = (l) => l.filter((e) => TOCABLES.has(e.rol)).forEach((e) => tocables.set(control(e, escrito), e));
    apunta(antes);
    await mira?.(p, 'abierta', {});
    for (const [i, crudo] of pasos.entries()) {
      const paso = derecho(crudo), deprisa = i < sabidos, hecho = { paso, cambios: [], sucesos: [], zona: zona(p, antes, escrito) };
      hechos.push(hecho);
      try {
        const hazlo = ACCIONES[paso.accion];
        if (!hazlo) throw new Error(`no conozco la acción «${paso.accion}». Hay: ${Object.keys(ACCIONES).join(', ')}`);
        if (!SIN_SITIO.has(paso.accion) && paso.accion !== 'rueda' && !paso.en) throw new Error('falta decir dónde, en «en»');
        if (paso.accion === 'arrastra' && !paso.a) throw new Error('falta decir hasta dónde, en «a»: otro control, o una distancia como +200,-50');
        const encuentra = async (en) => { try { return await busca(p, en, antes); } catch { return busca(p, en, (antes = await quieta(p, solos))); } };
        const [l, e] = paso.en && !SIN_SITIO.has(paso.accion) ? await encuentra(paso.en) : [];
        if (e) hecho.control = control(e, escrito);
        if (l) {
          await l.scrollIntoViewIfNeeded().catch(() => {});
          const c = await l.boundingBox().catch(() => null), s = await p.evaluate(() => [scrollX, scrollY]);
          if (c) hecho.toque = { x: c.x + s[0], y: c.y + s[1], w: c.width, h: c.height, vx: c.x + c.width / 2, vy: c.y + c.height / 2 };
        }
        await mira?.(p, 'antes', { i, paso, hecho });
        if (paso.accion === 'lee') hecho.leido = (await l.ariaSnapshot()).slice(0, 1500);
        const sitio = await donde(p), fuera = paso.accion === 'pulsa' && (await l.evaluate((n) => /^(mailto|tel|sms|whatsapp):/.exec(n.closest('a')?.href ?? '') && n.closest('a').href));
        const lugar = async () => { const b = await l.boundingBox({ timeout: 500 }).catch(() => null); return b && [b.x, b.y]; }, estaba = paso.accion === 'arrastra' && (await lugar());
        await hazlo(p, l, paso, encuentra);
        if (estaba) hecho.movido = [estaba, lugar];
        if (fuera) hecho.sucesos.push(`Abriría otro programa: ${corta(fuera, 120)}`);
        hecho.sitio = sitio;
      } catch (e) { hecho.error = porque(e); }
      if (paso.texto && ['escribe', 'teclea'].includes(paso.accion) && paso.texto.length > 2) escrito = [...escrito, paso.texto].sort((a, b) => b.length - a.length);
      let ahora = deprisa ? await aria(p, solos) : await quieta(p, solos);
      const visto = () => { hecho.cambios = cambios(antes, ahora); hecho.sucesos.push(...sucesos.splice(0)); };
      visto();
      if (!deprisa) {
        // Antes de decir que no pasa nada, medio segundo más por si la página contesta tarde.
        if (!hecho.cambios.length && !hecho.sucesos.length && !hecho.error && !['espera', 'lee'].includes(paso.accion)) { await p.waitForTimeout(500); await Promise.all(esperando); ahora = await quieta(p, solos); visto(); }
        const ya = await donde(p), va = (a, b) => { const d = [Math.round(b[0] - a[0]), Math.round(b[1] - a[1])]; return Math.hypot(...d) > 2 && hacia(d); };
        // En un lienzo el texto no dice dónde está cada cosa: si algo se mueve, se cuenta cuánto.
        if (hecho.movido) { const [antes, lugar] = hecho.movido, ahora = await lugar(), d = ahora && va(antes, ahora); if (d) hecho.sucesos.push(`Lo arrastrado queda ${d}`); delete hecho.movido; }
        if (paso.accion === 'tecla' && hecho.sitio?.foco === ya.foco && !/ningún/.test(ya.foco)) { const d = va(hecho.sitio.caja, ya.caja); if (d) hecho.sucesos.push(`Lo que tiene el foco se mueve ${d}`); }
        if (hecho.sitio && ya.ruta !== hecho.sitio.ruta) hecho.sucesos.push(`La dirección pasa a ser ${ya.ruta}`);
        if (hecho.sitio && Math.abs(ya.y - hecho.sitio.y) > 40) hecho.sucesos.push(`La página se desplaza hacia ${ya.y > hecho.sitio.y ? 'abajo' : 'arriba'}`);
        if (ya.sobra > 1 && !sobraba) hecho.sucesos.push(noCabe(ya));
        sobraba = ya.sobra > 1;
        hecho.foco = ya.foco;
        const nueva = await retrato(p);
        hecho.imagen = distinta(imagen, nueva); imagen = nueva;
      }
      antes = ahora;
      apunta(antes);
      const z = zona(p, antes, escrito);
      if (!zonas.has(z)) zonas.set(z, await retrato(p, { fullPage: true, type: 'jpeg', quality: 60 }));
      await mira?.(p, 'despues', { i, paso, hecho });
      if (hecho.error) break;
    }
    await Promise.all(esperando);
    if (sucesos.length) (hechos.at(-1)?.sucesos ?? alAbrir).push(...sucesos.splice(0));
    const final = { hechos, alAbrir, pantalla: antes, foto: await retrato(p), zonas, zona: zona(p, antes, escrito), tocables, escrito, texto: firma(antes), solos, vaiven };
    await mira?.(p, 'fin', final);
    if (repasa) final.invisibles = await invisibles(p, !pasos.length).catch(() => []);
    return final;
  } finally { await nav.close(); }
}

/** El nombre de un control sin lo que haya escrito la IA ni los números: «Editar tarjeta Una» y «Editar tarjeta Dos» son el mismo. */
export const control = (e, escrito = []) => `${e.rol} "${escrito.reduce((s, x) => s.replaceAll(x, '…'), e.nombre).replace(/\b[A-Z]{1,2}\d+\b|\d+/g, '#')}"`;
