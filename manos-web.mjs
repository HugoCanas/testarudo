// Las manos de Testarudo en una web, sin IA: abre la página desde cero, hace los pasos como una persona y cuenta qué cambia en cada uno.
// Para probar otra cosa (un móvil, un programa de Windows) hacen falta otras manos con esta misma función `pasada`.
import { execFile } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { existsSync, readdirSync } from 'node:fs';
import { cp, readFile, rm, symlink, unlink } from 'node:fs/promises';
import { basename, extname, join, parse, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { lanza, pide } from './ajustes.mjs';
import { nombreDe } from './codigo.mjs';
import { traductor } from './frases.mjs';
import { motor } from './motor.mjs';
import { cambiada, cambios, control, corta, distancia, distinta, firma, frase, fueraDe, hacia, llamado, localiza, LUGARES, molde, salto, sinCifras, TOCABLES, zona } from './pantalla.mjs';
import { servidor } from './servidor.mjs';
import { saltarina, sinUsar, vigila } from './usado.mjs';
import { LENGUA_WEB } from './idioma.mjs';

const moviles = new Map(), saltarinas = new Set(), cabeceras = new WeakMap(); // dónde hay una app de móvil hecha como web, y la carpeta con sus archivos; dónde hay una web de varias páginas; y lo que manda cada navegador en sus peticiones
const PERMISOS = ['clipboard-read', 'clipboard-write'], DE_MOVIL = (u) => moviles.has(u.origin);
const { PNG } = pide('playwright-core/lib/utilsBundle');

const TECLAS = { ctrl: 'Control', control: 'Control', mayús: 'Shift', mayus: 'Shift', shift: 'Shift', alt: 'Alt', intro: 'Enter', espacio: 'Space', suprimir: 'Delete', supr: 'Delete', retroceso: 'Backspace', esc: 'Escape', tabulador: 'Tab', izquierda: 'ArrowLeft', derecha: 'ArrowRight', arriba: 'ArrowUp', abajo: 'ArrowDown', inicio: 'Home', fin: 'End' };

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

/** El control con ese nombre o, si no hay, el texto que diga eso. */
export async function busca(p, en, entradas, accion) {
  const { e, nombre, n, nada } = localiza(en, entradas, accion);
  if (e) {
    const iguales = entradas.filter((x) => x.rol === e.rol && x.nombre === e.nombre);
    return [p.getByRole(e.rol, e.nombre ? { name: e.nombre, exact: true } : {}).nth(e.nombre ? iguales.indexOf(e) : entradas.filter((x) => x.rol === e.rol).indexOf(e)), e];
  }
  const texto = p.getByText(nombre, { exact: true }).filter({ visible: true });
  if (await texto.count()) return [texto.nth(n - 1)];
  throw nada;
}

const TAL_CUAL = traductor({}); // la prueba larga y Vistazo leen estas frases en español; quien las enseña, las pide en su idioma
export const porque = (error, di = TAL_CUAL) => {
  const t = String(error.message ?? error);
  if (/not enabled/.test(t)) return di`no se puede: está desactivado`;
  const tapa = /^[^<\n]*<([^>\n]{1,120})>[^\n]*intercepts pointer events/m.exec(t);
  if (tapa) return di`no se puede pulsar: lo tapa <${tapa[1]}>`;
  if (/not visible|outside of the viewport/.test(t)) return di`no se puede: no se ve en la pantalla`;
  if (/Malformed value/.test(t)) return di`esa caja no admite ese texto: las fechas se escriben 2027-03-15 y las horas 18:30`;
  if (/ERR_INTERNET_DISCONNECTED/.test(t)) return di`sin conexión no se puede abrir la página`;
  if (/^(locator|page|elementHandle)?\.?\w*:? ?Timeout \d+ms/.test(t)) return di`no responde: puede que ya no esté en la pantalla. Pide la pantalla para verlo`;
  return t.split('\n')[0].replace(/^(locator|page|keyboard)\.\w+: /, '');
};

const tecla = (t) => TECLAS[t.trim().toLowerCase()] ?? t.trim();
const conTecla = (texto = '') => texto.split('+').map(tecla).filter((t) => ['Shift', 'Control', 'Alt'].includes(t));

/** Un botón hecho como componente web (los de Ionic) lleva el icono fuera de él en el código, o los clics los recoge su componente: Playwright cree que está tapado. */
const deComponente = (l) => l.scrollIntoViewIfNeeded({ timeout: 800 }).then(() => l.evaluate((e) => {
  const c = e.getBoundingClientRect(), punto = [c.x + c.width / 2, c.y + c.height / 2]; let x = document.elementFromPoint(...punto), dentro, hueco = false;
  while ((dentro = x?.shadowRoot?.elementFromPoint(...punto)) && dentro !== x) x = dentro;
  if (!x || e.disabled || e.ariaDisabled === 'true') return false;
  if (x === e.getRootNode().host) return true;
  for (; x && x !== e; x = x.assignedSlot ?? x.parentElement ?? x.getRootNode().host) hueco ||= !!x.assignedSlot;
  return !!x && hueco;
})).catch(() => false);
const DE_LADO = /izquierda|derecha/i;
export const ACCIONES = {
  pulsa: async (p, l, { texto }) => l.click({ modifiers: conTecla(texto), force: await deComponente(l) }),
  doble: async (p, l) => l.dblclick({ force: await deComponente(l) }),
  menu: async (p, l) => l.click({ button: 'right', force: await deComponente(l) }),
  pasa: async (p, l) => l.hover({ force: await deComponente(l) }),
  async rueda(p, l, { texto = '' }) { const n = (/\d+/.exec(texto)?.[0] ?? 300) * (/arriba|izquierda/i.test(texto) ? -1 : 1); await (l ? l.hover() : p.mouse.move(p.viewportSize().width / 2, p.viewportSize().height / 2)); await p.mouse.wheel(...(DE_LADO.test(texto) ? [n, 0] : [0, n])); },
  async escribe(p, l, { texto = '' }) {
    if (/^(date|time|month|week|datetime-local|color|range)$/.test(await l.evaluate((e) => e.type ?? ''))) return l.fill(texto);
    await l.click(); await p.keyboard.press('ControlOrMeta+a'); // en un Mac es la tecla cmd
    await (texto ? p.keyboard.type(texto) : p.keyboard.press('Delete'));
    // La coma de los decimales solo vale si el navegador está en español: en los demás se la come, y 1,50 se queda en 150
    if (/^-?\d+,\d+$/.test(texto) && (await l.evaluate((e) => e.type === 'number' && e.value).catch(() => false)) === texto.replace(',', '')) await l.fill(texto.replace(',', '.'));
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
  async conexion(p, _, { texto = '' }) {
    const c = p.context(), raiz = moviles.get(new URL(p.url()).origin), cortada = CORTADA.test(texto);
    await c.unroute(DE_MOVIL);
    // Los archivos de una app están en el móvil: sin conexión se abre igual, y lo que no llega es lo que pide a su servidor.
    if (cortada && raiz) await c.route(DE_MOVIL, async (r) => { const q = r.request(); return q.isNavigationRequest() || existsSync(join(raiz, decodeURIComponent(new URL(q.url()).pathname))) ? r.fulfill({ response: await r.fetch() }) : r.abort('internetdisconnected'); });
    await c.setOffline(cortada);
  },
  async ubicacion(p, _, { texto = '' }) {
    const c = p.context(), [latitude, longitude] = texto.match(/-?\d+(\.\d+)?/g)?.map(Number) ?? [], da = longitude !== undefined;
    await c.clearPermissions(); await c.grantPermissions([...PERMISOS, ...(da ? ['geolocation'] : [])]);
    if (da) await c.setGeolocation({ latitude, longitude, accuracy: 10 });
  },
  async reloj(p, _, { texto }) {
    const c = p.context(), seran = (await p.evaluate(() => Date.now())) + salto(texto);
    await c.clock.setSystemTime(seran);
    await c.setExtraHTTPHeaders({ ...cabeceras.get(c), 'x-adelanto': `${seran - Date.now()}` }); // para su doble pasa el mismo tiempo
  },
  agita: (p) => p.evaluate(async () => { for (let i = 0; i < 8; i++) { const v = i % 2 ? -25 : 25, acceleration = { x: v, y: v, z: v }; dispatchEvent(new DeviceMotionEvent('devicemotion', { acceleration, accelerationIncludingGravity: acceleration })); await new Promise((ok) => setTimeout(ok, 60)); } }),
  lee: () => {},
};
const CORTADA = /cort|sin/i, SIN_SITIO = new Set(['teclea', 'tecla', 'recarga', 'atras', 'espera', 'ventana', 'conexion', 'ubicacion', 'reloj', 'agita']);

const ES_TECLA = /^(arrow(up|down|left|right)|enter|tab|escape|backspace|delete|home|end|page(up|down)|f\d{1,2}|(ctrl|control|shift|may[uú]s|alt)\+\S+)$/i;
/** Lo que quería decir: la tecla puesta en «en» o como si fueran letras, el botón puesto en «texto», o escribir sin decir dónde (va a donde esté el foco). */
const derecho = (p) => {
  if (SIN_SITIO.has(p.accion) && !p.texto && p.en) return derecho({ accion: p.accion, texto: p.en });
  if (p.accion === 'teclea' && ES_TECLA.test(p.texto?.trim())) return { accion: 'tecla', texto: p.texto };
  if (p.accion === 'escribe' && !p.en) return { accion: 'teclea', texto: p.texto };
  if (['pulsa', 'doble', 'menu', 'pasa', 'lee'].includes(p.accion) && !p.en && p.texto) return { accion: p.accion, en: p.texto };
  return p;
};

/** El paso, dicho para una persona. */
export function dicho({ accion, en = '', texto = '', a = '', archivo }, di = TAL_CUAL) {
  const e = llamado(en, di), t = di`«${texto}»`;
  const con = conTecla(texto).length ? di` con ${texto} pulsada` : '', d = distancia(a);
  return { pulsa: di`Pulsa ${e}${con}`, menu: di`Haz clic derecho en ${e}`, pasa: di`Pasa el ratón por encima de ${e}`, rueda: DE_LADO.test(texto) ? `Desliza de lado${en ? ` ${e}` : ''} para ver lo de la ${DE_LADO.exec(texto)[0].toLowerCase()}` : `Gira la rueda hacia ${/arriba/i.test(texto) ? 'arriba' : 'abajo'}${en ? ` sobre ${e}` : ''}`, doble: di`Haz doble clic en ${e}`, escribe: texto ? di`En ${e} escribe ${t}` : di`Borra lo que pone en ${e}`, teclea: di`Teclea ${t}`, tecla: di`Pulsa la tecla ${texto}`, elige: di`En ${e} elige ${t}`,
    arrastra: d ? `Arrastra ${e} ${hacia(d)}${con}` : di`Arrastra ${e} hasta ${llamado(a, di)}${con}`, sube: di`Pulsa ${e} y elige un archivo ${archivo ?? 'datos.csv'} con ${t}`, recarga: di`Recarga la página`, atras: di`Vuelve atrás en el navegador`, espera: di`Espera ${texto || 1} s`, ventana: di`Pon la ventana a ${texto}`, conexion: CORTADA.test(texto) ? 'Quita la conexión a Internet' : 'Vuelve a poner la conexión a Internet', ubicacion: /\d/.test(texto) ? `Ponte en ${texto}` : 'No des permiso para saber dónde estás', reloj: `Adelanta el reloj ${texto}`, agita: 'Agita el móvil', lee: di`Mira ${e}` }[accion] ?? accion;
}

export const aria = async (p, solos) => lineas(await p.locator('body').ariaSnapshot().catch(() => '')).map((e) => (solos?.has(molde(e)) ? { ...e, nombre: sinCifras(e.nombre), valor: sinCifras(e.valor) } : e));
/** Espera a que la pantalla lleve un rato sin cambiar: lo que se va con una animación tarda dos o tres décimas en irse. */
async function quieta(p, solos) {
  let a = await aria(p, solos), iguales = 0;
  for (let i = 0; i < 14 && iguales < 3; i++) { await p.waitForTimeout(90); const b = await aria(p, solos); iguales = firma(a) === firma(b) ? iguales + 1 : 0; a = b; }
  return Object.assign(a, { viva: iguales < 3 }); // sigue cambiando: hay algo en marcha. shortcut: lo que cambia más despacio, como un reloj, solo se nota si algún paso espera
}
/** Qué cambia sin que nadie toque nada, como un reloj o una cuenta atrás: se mira tres veces. */
// shortcut: solo cifras; un carrusel que cambia de texto solo sigue pareciendo un cambio. Si molesta, guardar también esos textos.
async function vivos(p) {
  const fotos = [await retrato(p)], l = [await aria(p)];
  for (const i of [1, 2]) { await p.waitForTimeout(1100); l[i] = await aria(p); fotos[i] = await retrato(p); }
  const faltan = (x, y) => { const hay = new Set(y.map((e) => `${e.lugar}|${frase(e)}`)); return new Set(x.filter((e) => !hay.has(`${e.lugar}|${frase(e)}`)).map(molde)); };
  return { solos: faltan(l[0], l[1]).intersection(faltan(l[1], l[0])).intersection(faltan(l[1], l[2])).intersection(faltan(l[2], l[1])), vaiven: Math.max(distinta(fotos[0], fotos[1]), distinta(fotos[1], fotos[2])) };
}
/** Los controles que cambian cómo se ve o se calcula otra cosa. */
// shortcut: las opciones de un grupo (radio) no, porque elegir una cambia también las otras. Si hace falta, contar el grupo entero como un control.
const AJUSTES = new Set(['combobox', 'listbox', 'slider', 'spinbutton', 'checkbox', 'switch']);
const pagina = (p) => { const u = new URL(p.url()); return u.pathname + (u.hash.startsWith('#/') ? u.hash : ''); };
const MAL = '[aria-invalid]:not([aria-invalid="false"],[aria-invalid=""])';
/** Dónde está quien usa la página: dirección, altura, si cabe de ancho, dónde caería lo que teclee, qué controles están marcados como no válidos y qué le ha dicho el propio navegador al enviar («Rellena este campo»), que sale en un globo que no está en la página ni en las fotos. */
const donde = (p) => p.evaluate((MAL) => {
  const nombre = (e) => (e?.getAttribute('aria-label') || e?.labels?.[0]?.textContent || e?.textContent || '').trim().slice(0, 60);
  const YO = Symbol.for('testarudo'), nota = (window[YO] ??= (() => { const l = []; addEventListener('invalid', (e) => l.push(e), true); return l; })()), [mal] = nota.splice(0).filter((e) => !e.defaultPrevented), c1 = mal?.target, v = c1?.validity;
  const globo = !c1 || document.activeElement !== c1 || !v || v.valid ? '' : `«${nombre(c1) || c1.placeholder || c1.name || c1.type}» ${v.customError ? `da este aviso: ${c1.validationMessage}` : v.valueMissing ? (/checkbox|radio/.test(c1.type) ? 'hay que marcarlo' : /^select/.test(c1.type) ? 'hay que elegirlo' : 'está sin rellenar, y es obligatorio') : v.badInput ? 'no es un número' : v.typeMismatch ? (c1.type === 'url' ? 'no es una dirección web' : 'no es un correo') : v.patternMismatch ? `no está escrito como pide${c1.title ? `: ${c1.title}` : ''}` : v.tooShort ? `es corto: pide ${c1.minLength} letras o más` : v.tooLong ? `es largo: caben ${c1.maxLength} letras` : v.rangeUnderflow ? `es menos de ${c1.min}` : v.rangeOverflow ? `es más de ${c1.max}` : v.stepMismatch ? `no vale: va de ${c1.step || 1} en ${c1.step || 1}` : 'no vale'}`;
  const a = document.activeElement, c = a?.getBoundingClientRect() ?? { x: 0, y: 0, width: 0, height: 0 }, n = nombre(a);
  const r = document.documentElement, tapado = [r, document.body].some((e) => /hidden|clip/.test(getComputedStyle(e).overflowX)); // si lo que sobra se recorta, no hay que mover nada
  return { ruta: location.pathname + location.search + location.hash, hueco: !/^(#(top)?)?$/i.test(location.hash) && !document.querySelector(':target') && !document.getElementById(location.hash.slice(1)), aqui: ((b) => !!b && b.top > -1 && b.top < innerHeight)((document.querySelector(':target') ?? document.getElementById(location.hash.slice(1)))?.getBoundingClientRect()), y: scrollY, sobra: tapado ? 0 : r.scrollWidth - r.clientWidth, caja: [c.x + scrollX, c.y + scrollY, c.width, c.height], foco: !a || a === document.body ? 'en ningún control' : `en ${a.getAttribute('role') ?? a.tagName.toLowerCase()} "${n}"${/^(date|time|month|week|datetime-local)$/.test(a.type) ? ', que tiene varias partes (día, mes, año, calendario): Tab pasa por todas antes de salir' : ''}`, malos: [...document.querySelectorAll(MAL)].map(nombre), globo };
}, MAL).catch(() => ({ ruta: '', y: 0, sobra: 0, foco: '', caja: [0, 0, 0, 0], malos: [], globo: '' }));
/** Lo que no cabe de ancho pero se desliza con el dedo: menús, pestañas, tablas. En la foto parece cortado, y arrastrando con el ratón no se mueve. */
const deLado = async (p) => (await p.evaluate(() => [...document.querySelectorAll('body *')].filter((e) => e.scrollWidth - e.clientWidth > 8 && e.clientWidth > 40 && /auto|scroll/.test(getComputedStyle(e).overflowX) && e.checkVisibility({ visibilityProperty: true })).map((e) => e.innerText.trim() || e.getAttribute('aria-label') || e.tagName)).catch(() => [])).slice(0, 4).map((t) => `Se desliza de lado, como con el dedo: «${corta(t.replace(/\s+/g, ' '), 60)}». Usa rueda con texto derecha sobre algo de ahí`);
/** El sitio de cada control con nombre, contado desde el principio de la página. */
const sitios = async (p) => new Map(await p.evaluate(() => { const veces = {}; return [...document.querySelectorAll('[aria-label],button,a[href],[role]')].slice(0, 500).map((e) => { const c = e.getBoundingClientRect(), n = (e.getAttribute('aria-label') || e.textContent).trim().slice(0, 60); veces[n] = (veces[n] ?? 0) + 1; return [`${n}#${veces[n]}`, [c.x + scrollX, c.y + scrollY]]; }); }).catch(() => []));
/** Qué se ha movido entre dos momentos: lo que se mueve igual va junto. */
function movidos(antes, ahora) {
  const juntos = new Map();
  for (const [k, b] of ahora) { const a = antes.get(k), n = k.replace(/#\d+$/, ''), d = a && [Math.round(b[0] - a[0]), Math.round(b[1] - a[1])]; if (n && d && Math.hypot(...d) > 2) juntos.set(hacia(d), [...(juntos.get(hacia(d)) ?? []), `«${n}»`]); }
  return [...juntos].slice(0, 4).map(([d, l]) => `Se mueve ${d}: ${l.slice(0, 5).join(', ')}${l.length > 5 ? ` y ${l.length - 5} más` : ''}`);
}
const noCabe = ({ sobra }) => `La página no cabe de ancho: hay que moverla de lado para verla entera (sobran ${sobra} px)`;
const retrato = (p, mas) => p.screenshot({ animations: 'disabled', caret: 'hide', ...mas }).catch(() => null);
const SIN_LETRAS = '*,*::before,*::after{color:transparent!important;-webkit-text-fill-color:transparent!important;-webkit-text-stroke-color:transparent!important;text-shadow:none!important;background-clip:border-box!important;transition:none!important}svg text,svg tspan{fill:transparent!important;stroke:transparent!important}';
/** Textos de sitios distintos que salen uno detrás de otro sin hueco: «Forza Horizon 5» y «39,99 €» se leen «Forza Horizon 539,99 €». */
const pegados = (p) => p.evaluate(() => {
  const salida = new Set(), nodos = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT), r = document.createRange(), PALABRA = /\p{L}{3}/u;
  const letra = (n, i) => { r.setStart(n, i); r.setEnd(n, i + 1); return r.getBoundingClientRect(); };
  let a;
  for (let n; (n = nodos.nextNode()); ) {
    const texto = n.data.trim(), e = n.parentElement;
    if (!texto || e.closest('pre,code,sup,sub,svg,script,style,noscript') || !e.checkVisibility({ visibilityProperty: true, opacityProperty: true })) continue;
    const b = { texto, control: e.closest('a,button,li,td,th'), empieza: letra(n, n.data.search(/\S/)), acaba: letra(n, n.data.trimEnd().length - 1) }, x = a?.acaba, y = b.empieza;
    if (a && Math.abs(y.left - x.right) < 1.5 && Math.min(x.bottom, y.bottom) - Math.max(x.top, y.top) > 0.6 * Math.min(x.height, y.height)) {
      const letras = /\p{L}$/u.test(a.texto) && PALABRA.test(a.texto), nombre = a.control === b.control && !/\s/.test(a.texto + b.texto); // «Jueg» y «Almi», de dos colores, es un nombre
      if (/^\d/.test(texto) ? /[\p{L}\d€$%]$/u.test(a.texto) && PALABRA.test(a.texto) : /^\p{Lu}/u.test(texto) && PALABRA.test(texto) && (letras ? !nombre : /[\d€$%]$/.test(a.texto))) salida.add(`${a.texto.slice(-40)}${texto.slice(0, 40)}`);
    }
    a = b;
  }
  return [...salida];
});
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
/**
 * Abre `url` en un navegador nuevo, sin nada guardado, y hace los pasos. Los primeros `sabidos` ya se vieron: se hacen deprisa y sin contarlos.
 * `mira(p, momento, datos)` deja asomarse a quien graba el vídeo. `solos` es lo que se sabe que cambia solo; si no se da, se averigua al abrir.
 * Con `repasa` busca al acabar textos que no se ven: en lo que haya en pantalla o, si no hay pasos, en la página entera.
 * Con `sinEnviar` tampoco se manda nada a su propio servidor ni se pasa a otra página: es para mirar una web que está en marcha de verdad. Con `callada` sí se pasa de página, pero tampoco se manda nada. Con `movil` se abre ya con el tamaño de un móvil, que no es lo mismo que encoger la ventana.
 */
export async function pasada(url, pasos, { sabidos = 0, mira, solos, repasa, movimiento, codigo, sinEnviar, callada, movil } = {}) {
  // Sin eso suaviza las letras de dos maneras, según el momento, y parece que cambia la imagen.
  const nav = await lanza({ args: ['--disable-lcd-text'] }), sucesos = [], esperando = [], casa = new URL(url).origin, suya = { 'x-pasada': randomUUID() }; let dentro = false;
  try {
    // Sin animaciones: un contador que sube despacio, o que espera a que bajes hasta él, se leería a medias y nunca saldría igual dos veces.
    // shortcut: lo que solo falla con las animaciones puestas no se ve. Al repasar un fallo sí se prueba con ellas (`movimiento`).
    const ctx = await nav.newContext({ viewport: movil || moviles.has(casa) ? { width: 390, height: 844 } : { width: 1280, height: 800 }, locale: LENGUA_WEB, reducedMotion: movimiento ? 'no-preference' : 'reduce', serviceWorkers: 'block', extraHTTPHeaders: suya, permissions: PERMISOS });
    cabeceras.set(ctx, suya);
    // De casa no sale nada: ni páginas de fuera ni envíos a otros servidores (un formulario de contacto mandaría mensajes de verdad).
    await ctx.route((u) => (sinEnviar || callada || u.origin !== casa) && /^https?:$/.test(u.protocol), (r) => {
      const q = r.request(), lee = /^(GET|HEAD|OPTIONS)$/.test(q.method());
      if (lee && (!q.isNavigationRequest() || (new URL(q.url()).origin === casa && (callada || !dentro || q.frame().parentFrame())))) return r.continue();
      sucesos.push(`BLOQUEADO por Testarudo: la página quería ${lee ? 'ir' : 'enviar datos'} a ${corta(q.url(), 90)}`);
      return r.abort();
    });
    await ctx.routeWebSocket((u) => u.host !== new URL(casa).host, (ws) => ws.close());
    const p = await ctx.newPage();
    p.setDefaultTimeout(2500);
    p.on('pageerror', (e) => sucesos.push(`ERROR de la página: ${corta(String(e.message ?? e), 200)}`));
    p.on('console', (m) => m.type() === 'error' && !/ERR_FAILED|ERR_BLOCKED|ERR_INTERNET_DISCONNECTED/.test(m.text()) && sucesos.push(`Error en la consola: ${corta(m.text(), 200)}${/^Failed to load resource/.test(m.text()) && m.location().url?.startsWith(`${casa}/`) ? `: ${corta(new URL(m.location().url).pathname, 120)}` : ''}`)); // el navegador dice que falta algo, pero no qué. De otros servidores no se dice cuál es
    p.on('dialog', (d) => { sucesos.push(`La página pregunta «${corta(d.message(), 160)}» y se le dice que sí`); return d.accept(); });
    p.on('download', (d) => esperando.push(d.path().then((r) => readFile(r, 'utf8')).then((t) => sucesos.push(`DESCARGA «${d.suggestedFilename()}» con: ${corta(JSON.stringify(t), 400)}`), () => sucesos.push(`La descarga «${d.suggestedFilename()}» ha fallado`))));
    ctx.on('page', (o) => { if (o !== p) { sucesos.push(`Se abre otra pestaña: ${corta(o.url(), 90)}`); esperando.push(o.close().catch(() => {})); } });
    const toma = codigo ? await vigila(p, saltarinas.has(casa)).catch(() => undefined) : undefined;
    await p.goto(url, { waitUntil: 'load', timeout: 15000 }); dentro = true;

    let vaiven = 0;
    await quieta(p);
    if (!solos) ({ solos, vaiven } = await vivos(p));
    let antes = await quieta(p, solos), imagen = await retrato(p), puestos = await sitios(p), escrito = [];
    const hechos = [], zonas = new Map([[zona(pagina(p), antes, escrito), await retrato(p, { fullPage: true, type: 'jpeg', quality: 60 })]]), alAbrir = sucesos.splice(0), tocables = new Map();
    let sobraba = (await donde(p)).sobra > 1;
    if (sobraba) alAbrir.push(noCabe(await donde(p)));
    alAbrir.push(...(await deLado(p)));
    const apunta = (l) => l.filter((e) => TOCABLES.has(e.rol)).forEach((e) => tocables.set(control(e, escrito), e));
    apunta(antes);
    const juntos = new Set(await pegados(p).catch(() => []));
    await mira?.(p, 'abierta', {});
    await toma?.().catch(() => {}); // si el primer paso se va a otra página, ya se sabe lo que hay en esta
    for (const [i, crudo] of pasos.entries()) {
      const paso = derecho(crudo), deprisa = i < sabidos - 1, hecho = { paso, cambios: [], sucesos: [], zona: zona(pagina(p), antes, escrito) };
      hechos.push(hecho);
      let entera, ajuste;
      try {
        const hazlo = ACCIONES[paso.accion];
        if (!hazlo) throw new Error(`no conozco la acción «${paso.accion}». Hay: ${Object.keys(ACCIONES).join(', ')}`);
        if (!SIN_SITIO.has(paso.accion) && paso.accion !== 'rueda' && !paso.en) throw new Error('falta decir dónde, en «en»');
        if (paso.accion === 'arrastra' && !paso.a) throw new Error('falta decir hasta dónde, en «a»: otro control, o una distancia como +200,-50');
        const encuentra = async (en, accion) => { try { return await busca(p, en, antes, accion); } catch { return busca(p, en, (antes = await quieta(p, solos)), accion); } };
        const [l, e] = paso.en && !SIN_SITIO.has(paso.accion) ? await encuentra(paso.en, paso.accion) : [];
        if (e) hecho.control = control(e, escrito);
        if (e && !deprisa && AJUSTES.has(e.rol)) { ajuste = e; entera = await retrato(p, { fullPage: true }); }
        if (l) {
          const caja = () => l.boundingBox().catch(() => null), lejos = await caja();
          await l.scrollIntoViewIfNeeded().catch(() => {});
          const c = await caja(), s = await p.evaluate(() => [scrollX, scrollY]);
          if (!deprisa && lejos && c && (lejos.x !== c.x || lejos.y !== c.y)) { imagen = await retrato(p); puestos = await sitios(p); } // bajar hasta el botón no es algo que haga el botón
          hecho.letrero = await l.evaluate((e) => [...(e.labels ?? []), ...(e.getAttribute('aria-labelledby') ?? '').split(/\s+/).map((id) => document.getElementById(id)), e].map((x) => x?.innerText ?? '').concat(e.placeholder ?? '', /^(submit|button|reset)$/.test(e.type) ? e.value : '').join('\n')).catch(() => undefined); // lo que se lee en él, sin lo que solo oye quien no ve
          if (c) hecho.toque = { x: c.x + s[0], y: c.y + s[1], w: c.width, h: c.height, vx: c.x + c.width / 2, vy: c.y + c.height / 2 };
        }
        await mira?.(p, 'antes', { i, paso, hecho });
        if (paso.accion === 'lee') hecho.leido = (await l.ariaSnapshot()).slice(0, 1500) + ((await l.evaluate((e, MAL) => e.matches(MAL), MAL)) ? ' [marcado como no válido]' : '') + (hecho.toque ? ` [mide ${Math.round(hecho.toque.w)}x${Math.round(hecho.toque.h)} px]` : '');
        const sitio = await donde(p), fuera = paso.accion === 'pulsa' && (await l.evaluate((n) => /^(mailto|tel|sms|whatsapp):/.exec(n.closest('a')?.href ?? '') && n.closest('a').href));
        const lugar = async () => { const b = await l.boundingBox({ timeout: 500 }).catch(() => null); return b && [b.x, b.y]; }, estaba = paso.accion === 'arrastra' && (await lugar());
        await hazlo(p, l, paso, encuentra);
        if (paso.accion === 'conexion') await toma?.red(CORTADA.test(paso.texto));
        if (estaba && !deprisa) hecho.movido = [estaba, lugar];
        if (fuera) hecho.sucesos.push(`Abriría otro programa: ${corta(fuera, 120)}`);
        hecho.sitio = sitio;
      } catch (e) { hecho.error = porque(e); }
      if (paso.texto && ['escribe', 'teclea'].includes(paso.accion) && paso.texto.length > 2) escrito = [...escrito, paso.texto].sort((a, b) => b.length - a.length);
      let ahora = deprisa ? await aria(p, solos) : await quieta(p, solos);
      const visto = () => { hecho.cambios = cambios(antes, ahora); hecho.viva = ahora.viva || (paso.accion === 'espera' && hecho.cambios.length > 0); hecho.sucesos.push(...sucesos.splice(0)); };
      visto();
      if (!deprisa) {
        // Antes de decir que no pasa nada, medio segundo más por si la página contesta tarde.
        if (!hecho.cambios.length && !hecho.sucesos.length && !hecho.error && !['espera', 'lee'].includes(paso.accion)) { await p.waitForTimeout(500); await Promise.all(esperando); ahora = await quieta(p, solos); visto(); }
        const ya = await donde(p), va = (a, b) => { const d = [Math.round(b[0] - a[0]), Math.round(b[1] - a[1])]; return Math.hypot(...d) > 2 && hacia(d); };
        // En un lienzo el texto no dice dónde está cada cosa: si algo se mueve, se cuenta cuánto.
        if (hecho.movido) { const [antes, lugar] = hecho.movido, ahora = await lugar(), d = ahora && va(antes, ahora); if (d) hecho.sucesos.push(`Lo arrastrado queda ${d}`); delete hecho.movido; }
        if (paso.accion === 'tecla' && hecho.sitio?.foco === ya.foco && !/ningún/.test(ya.foco)) { const d = va(hecho.sitio.caja, ya.caja); if (d) hecho.sucesos.push(`Lo que tiene el foco se mueve ${d}`); }
        if (hecho.sitio && ya.ruta !== hecho.sitio.ruta) hecho.sucesos.push(`La dirección pasa a ser ${ya.ruta}${hecho.cambios.length || Math.abs(ya.y - hecho.sitio.y) > 40 ? '' : ya.hueco ? ', pero en la página no hay nada que se llame así: ese enlace no lleva a ningún sitio' : ya.aqui ? ', y a lo que lleva ya estaba a la vista' : ''}`);
        if (hecho.sitio && Math.abs(ya.y - hecho.sitio.y) > 40) hecho.sucesos.push(`La página se desplaza hacia ${ya.y > hecho.sitio.y ? 'abajo' : 'arriba'}`);
        if (ya.sobra > 1 && !sobraba) hecho.sucesos.push(noCabe(ya));
        if (paso.accion === 'ventana') hecho.sucesos.push(...(ya.sobra > 1 ? [] : ['La página cabe entera de ancho']), ...(await deLado(p)));
        if (ya.globo) hecho.sucesos.push(`El navegador no deja enviarlo, y lo dice al lado: ${ya.globo}`);
        const malos = hecho.sitio?.malos ?? ya.malos;
        for (const x of ya.malos.filter((x) => !malos.includes(x))) hecho.sucesos.push(`«${x}» queda marcado como no válido`);
        for (const x of malos.filter((x) => !ya.malos.includes(x))) hecho.sucesos.push(`«${x}» ya no está marcado como no válido`);
        sobraba = ya.sobra > 1;
        hecho.foco = ya.foco;
        const nueva = await retrato(p), otros = await sitios(p);
        hecho.imagen = distinta(imagen, nueva); imagen = nueva;
        if (!hecho.cambios.length && !hecho.sucesos.length && !hecho.error) hecho.sucesos.push(...movidos(puestos, otros));
        puestos = otros;
        if (ajuste && hecho.toque && hecho.cambios.length && !hecho.sucesos.length && !hecho.error) { const t = hecho.toque; hecho.fuera = fueraDe(ajuste, antes, ahora, entera, await retrato(p, { fullPage: true }), [[t.x, t.y, t.w, t.h], ...(/ningún/.test(hecho.sitio.foco) ? [] : [hecho.sitio.caja])]); }
      }
      antes = ahora;
      apunta(antes);
      for (const x of await pegados(p).catch(() => [])) juntos.add(x);
      const z = zona(pagina(p), antes, escrito);
      if (!zonas.has(z)) zonas.set(z, await retrato(p, { fullPage: true, type: 'jpeg', quality: 60 }));
      await mira?.(p, 'despues', { i, paso, hecho });
      if (!deprisa) await toma?.().catch(() => {});
      if (hecho.error) break;
    }
    await Promise.all(esperando);
    if (sucesos.length) (hechos.at(-1)?.sucesos ?? alAbrir).push(...sucesos.splice(0));
    const final = { hechos, alAbrir, pantalla: antes, foto: await retrato(p), zonas, zona: zona(pagina(p), antes, escrito), tocables, escrito, texto: firma(antes), solos, vaiven, pegados: [...juntos], ...(callada && { callada }) };
    await mira?.(p, 'fin', final);
    if (repasa) final.invisibles = await invisibles(p, !pasos.length).catch(() => []);
    if (toma) final.codigo = await toma().catch(() => undefined);
    return final;
  } finally { await nav.close(); }
}

/** Una foto de ahora y en qué parte de ella está lo que toca cada uno de esos pasos, en tanto por ciento: [x, y, ancho, alto], o nada si no se ve. El último es el que se va a dar; los otros ya se dieron y pueden haberse movido. */
export async function enfoca(p, hechos) {
  const cajas = await p.evaluate((l) => {
    const marcas = (window.testarudoMarcas ??= {}), u = l.at(-1);
    if (u?.t) { const e = document.elementFromPoint(u.t.vx, u.t.vy), c = e?.getBoundingClientRect(); if (e) marcas[u.i] = [e, u.t.vx - u.t.w / 2 - c.x, u.t.vy - u.t.h / 2 - c.y]; }
    return l.map(({ i, t }) => {
      const [e, dx, dy] = (t && marcas[i]) || [], c = e?.isConnected && e.getBoundingClientRect();
      if (!c) return null;
      const [x, y, b, d] = [Math.max(0, c.x + dx), Math.max(0, c.y + dy), Math.min(innerWidth, c.x + dx + t.w), Math.min(innerHeight, c.y + dy + t.h)];
      return (b - x) * (d - y) > (t.w * t.h) / 2 ? [x / innerWidth, y / innerHeight, (b - x) / innerWidth, (d - y) / innerHeight].map((v) => Math.round(v * 1e4) / 100) : null;
    });
  }, hechos.map(({ i, hecho }) => ({ i, t: hecho.toque })));
  // Al bajar, las fotos tardan en llegar, y en abrirse
  await p.evaluate(() => {
    const seven = [...document.images].filter((e) => { const c = e.getBoundingClientRect(); return c.bottom > 0 && c.right > 0 && c.top < innerHeight && c.left < innerWidth; });
    return Promise.race([new Promise((ok) => setTimeout(ok, 3000)), Promise.all(seven.map((e) => e.decode().catch(() => {}))).then(() => new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok))))]);
  });
  const cdp = await p.context().newCDPSession(p), { width, height } = p.viewportSize(), [x, y] = await p.evaluate(() => [scrollX, scrollY]);
  const { data } = await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: 88, clip: { x, y, width, height, scale: 2 } }); // al doble, para imprimirla y acercarse
  await cdp.detach();
  return { foto: Buffer.from(data, 'base64'), cajas };
}

/** Lo que cambia en lo que se le dice a Hermes según lo que se pruebe. */
export const COSA = {
  nombre: 'una web', la: 'la web', vuelve: 'recarga',
  raros: 'Antes de empezar, un programa ha tocado una vez cada botón y cada enlace que sale al abrir la web. Estos no responden. Empieza por ellos: si uno promete algo y no lo hace, compruébalo con usar y apúntalo.',
  usar: 'Abre la web desde cero en un navegador limpio, hace los pasos en orden como una persona y cuenta qué ha cambiado en cada uno. Sin pasos, enseña la pantalla entera. pulsa y doble son clics, menu es clic derecho y pasa es dejar el ratón encima; escribe cambia lo que pone en una caja; teclea y tecla van a donde esté el foco; lee enseña cómo está una cosa y cuánto mide.',
  texto: 'escribe/teclea: lo que se escribe (las fechas, 2027-03-15). tecla: Enter, Ctrl+Z, Flecha abajo como ArrowDown. elige: la opción. sube: el contenido del archivo. espera: segundos. ventana: 390x800. conexion: cortada o normal, para usarla sin Internet. ubicacion: dónde está la persona, 43.263,-2.935, o denegada si no da permiso para saberlo, que es como empieza. reloj: cuánto se adelanta, +2 días o +3 horas. rueda: arriba o abajo; derecha o izquierda es deslizar de lado con el dedo una tira o una tabla que no cabe. pulsa/arrastra: una tecla que se mantiene pulsada, como Mayús o Ctrl',
  a: 'arrastra: hasta dónde. Otro control, o una distancia en píxeles: +200,-50 es 200 a la derecha y 50 hacia arriba',
  archivo: true, anima: true,
};
export const FOCOS = [
  'Recorre la web entera como quien la abre por primera vez: usa cada cosa al menos una vez, con datos normales.',
  'Coge una por una las promesas de la web (las de su encargo y las de sus propios textos) y comprueba cada una con números o datos que puedas calcular tú.',
  'Usa solo el teclado un rato. Después pon la ventana de un móvil (accion ventana, texto 390x800) y mira fotos de cada pantalla: textos cortados, cosas montadas unas encima de otras, botones que se salen. Si algo sigue hacia un lado, deslízalo antes de darlo por cortado, y para saber cuánto mide un botón usa lee, no la foto.',
  'Eres una persona descuidada: te equivocas y deshaces, cancelas a medias, recargas, vuelves atrás, dejas campos vacíos, escribes textos larguísimos, tildes, números negativos y decimales con coma.',
  'Mezcla cosas: haz seguidas dos o tres acciones que se puedan estorbar (filtrar y luego crear, editar y luego borrar, copiar y luego cambiar el original, repetir lo mismo dos veces).',
];

/** Sirve una carpeta ya compilada, solo en este PC. Con un doble del servidor de la app, contesta él a lo que le pida. */
export function sirve(raiz, { doble, puerto = 0 } = {}) {
  const mio = doble && motor(doble);
  const TIPOS = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.json': 'application/json', '.txt': 'text/plain; charset=utf-8', '.md': 'text/markdown; charset=utf-8', '.xml': 'application/xml', '.webmanifest': 'application/manifest+json', '.pdf': 'application/pdf', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.avif': 'image/avif', '.woff2': 'font/woff2', '.ico': 'image/x-icon', '.wasm': 'application/wasm', '.mp3': 'audio/mpeg', '.mp4': 'video/mp4', '.webm': 'video/webm' };
  const s = servidor(async (q, r) => {
    const aqui = `http://${q.headers.host}`; // desde el emulador, este PC se llama 10.0.2.2
    if (mio && !existsSync(join(raiz, new URL(q.url, aqui).pathname.slice(1) || 'index.html')) && (await mio.atiende(q, r, aqui))) return;
    const ruta = decodeURIComponent(new URL(q.url, 'http://x').pathname), archivo = resolve(raiz, `.${ruta.endsWith('/') ? `${ruta}index.html` : ruta}`);
    const cuerpo = (archivo.startsWith(raiz + sep) && (await readFile(archivo).catch(() => null))) || (extname(ruta) ? null : await readFile(join(raiz, 'index.html')).catch(() => null)); // la carpeta de una app de Android no tiene
    if (mio && cuerpo && /^(\.m?js|\.html|)$/.test(extname(ruta))) return r.writeHead(200, { 'content-type': TIPOS[extname(ruta)] ?? TIPOS['.html'] }).end(mio.traduce(cuerpo.toString(), aqui)); // la app compilada llama al servidor de verdad: que llame aquí
    r.writeHead(cuerpo ? 200 : 404, { 'content-type': TIPOS[extname(archivo)] ?? (cuerpo && !extname(ruta) ? TIPOS['.html'] : 'application/octet-stream') }).end(cuerpo ?? '');
  });
  return new Promise((listo, mal) => s.on('error', mal).listen(puerto, '127.0.0.1', () => listo(Object.assign(s, { adelanta: mio?.adelanta }))));
}

export const NG = '@angular/cli/bin/ng.js', DE_ANGULAR = ['www', '.angular', 'android', 'ios']; // lo segundo lo generan Angular, Ionic y Capacitor
export const VITE = 'vite/bin/vite.js';
/** Dónde deja la web compilada cada herramienta: dist (Vite), build, www (Ionic) o dist\NOMBRE\browser (Angular). */
export const hecha = (d) => ['dist', 'build', 'www', 'www/browser', ...(existsSync(join(d, 'dist')) ? readdirSync(join(d, 'dist')).map((x) => `dist/${x}/browser`) : [])].map((x) => join(d, x)).find((x) => existsSync(join(x, 'index.html')));

/** Compila esa copia con la herramienta del proyecto, que está en sus módulos, y la deja en dist. Con `mapa`, dejando dicho de qué línea sale cada cosa. Si no compila, lanza lo que dice la herramienta. */
export async function compila(copia, modulos, mapa) {
  const angular = existsSync(join(copia, 'angular.json')), dist = join(copia, 'dist');
  if (angular) await rm(dist, { recursive: true, force: true }); // si queda la de antes, parecería la de ahora
  const lejos = parse(modulos).root !== parse(resolve(copia)).root; // con los módulos en otro disco, Angular no encuentra sus archivos si no se le dice esto
  try { await promisify(execFile)(process.execPath, [join(modulos, angular ? NG : VITE), 'build', ...(angular ? [...(lejos ? ['--preserve-symlinks'] : []), ...(mapa ? ['--source-map'] : [])] : ['--base', '/', '--outDir', 'dist', '--emptyOutDir', ...(mapa ? ['--sourcemap', 'hidden'] : [])])], { cwd: copia, windowsHide: true, maxBuffer: 2 ** 26, env: { ...process.env, NO_COLOR: '1', NG_CLI_ANALYTICS: 'false' } }); }
  catch (e) { throw new Error((e.stderr || e.message).trim()); }
  const raiz = hecha(copia);
  if (raiz && raiz !== dist) await cp(raiz, dist, { recursive: true });
}

/** Deja en `salida`\dist la web compilada y dice qué se pidió al hacerla. Si usa Vite o Angular (también con Ionic), compila una copia del código de ahora: lo que haya en dist puede ser viejo, y hay webs que al compilar escriben en su propia carpeta. */
export async function web(carpeta, salida) {
  const modulos = join(carpeta, 'node_modules'), angular = existsSync(join(carpeta, 'angular.json')), dist = join(salida, 'dist');
  if (existsSync(join(modulos, angular ? NG : VITE))) {
    const sobra = new Set(['node_modules', 'dist', '.git', ...(angular ? DE_ANGULAR : [])].map((d) => join(carpeta, d))), enlace = join(salida, 'node_modules');
    await cp(carpeta, salida, { recursive: true, filter: (r) => !sobra.has(r) });
    await symlink(modulos, enlace, 'junction');
    try { await compila(salida, modulos, true); }
    catch (e) { throw new Error(`${basename(carpeta)} no compila:\n${e.message.slice(0, 1500)}`); }
    finally { await unlink(enlace); } // si se queda, quien borre la copia podría llevarse por delante los módulos de verdad
  } else {
    const suya = hecha(carpeta) ?? (existsSync(join(carpeta, 'index.html')) && !existsSync(join(carpeta, 'package.json')) && carpeta);
    if (suya) await cp(suya, dist, { recursive: true, filter: (r) => !/[\\/](node_modules|\.git)$/.test(r) });
  }
  if (!existsSync(join(dist, 'index.html'))) throw new Error(`En ${carpeta} no hay una web compilada (dist\\index.html). Antes hay que hacer: npm run build`);
  const promesas = await readFile(join(carpeta, '.agentes', 'TAREA.md'), 'utf8').catch(() => readFile(join(carpeta, 'README.md'), 'utf8')).catch(() => '');
  return { raiz: resolve(dist), promesas: promesas.slice(0, 7000) };
}

export const notaDoble = (doble, la) => `Lo que ${la} pide a su servidor se lo da uno de mentira con datos de ejemplo, que en cada pasada empiezan igual. Para entrar: ${doble.entra.usuario} con la contraseña ${doble.entra.clave}. Si algo falla porque ese servidor no sabe contestar (lo dice «El doble no tiene» o «Fallo del doble»), no es un fallo de ${la}; que una foto no pegue con su nombre, tampoco.`;

/** Abre la copia que dejó `prepara`: la web tal como estaba entonces. */
export async function abre(salida) {
  const doble = await readFile(join(salida, 'doble.json'), 'utf8').then(JSON.parse, () => undefined), casa = await sirve(join(salida, 'dist'), { doble });
  if (saltarina(join(salida, 'dist'))) saltarinas.add(`http://127.0.0.1:${casa.address().port}`);
  if (existsSync(join(salida, 'ionic.config.json'))) moviles.set(`http://127.0.0.1:${casa.address().port}`, join(salida, 'dist'));
  return { nota: doble && notaDoble(doble, COSA.la), donde: `http://127.0.0.1:${casa.address().port}/`, codigo: (cuentas) => sinUsar(salida, cuentas, `http://127.0.0.1:${casa.address().port}`), cierra() { casa.close(); casa.closeAllConnections(); } };
}

/** Dónde está el servidor de mentira de esa app, si lo tiene. */
export const dobleDe = (carpeta, dobles = fileURLToPath(new URL('dobles', import.meta.url))) => join(dobles, nombreDe(resolve(carpeta)), 'doble.json');
/** Deja la web lista para probarla: dónde está, qué prometió su encargo y cómo se recoge al acabar. */
export async function prepara(carpeta, salida, dobles) {
  const { promesas } = await web(carpeta, salida), suyo = dobleDe(carpeta, dobles);
  if (existsSync(suyo)) await cp(suyo, join(salida, 'doble.json'));
  return { promesas, ...(await abre(salida)) };
}
