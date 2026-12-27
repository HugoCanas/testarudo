// Vistazo: mira una web entera en un minuto y dice lo que está roto, con una foto de cada cosa. Sin IA, sin tarjeta gráfica y en cualquier ordenador.
// node vistazo.mjs mi-web.com [--pulsa] [--paginas=15] [--exige]   ·   node vistazo.mjs CARPETA
import { lookup } from 'node:dns/promises';
import { existsSync, readdirSync, readFileSync, realpathSync } from 'node:fs';
import { appendFile, mkdir, readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { abreFuera, aparte, guardaEn, hoy, lanza, pide, tira } from './ajustes.mjs';
import { secretos } from './codigo.mjs';
import { claveDe, deCasa, direccionDe, esDireccion } from './direcciones.mjs';
import { DICHO, ENVIA, envia, losQueHay, probables } from './formularios.mjs';
import { cuantos, MIRADO, pintaVistazo, seguro } from './informe.mjs';
import { prepara } from './manos-web.mjs';
import { corta, sinCifras } from './pantalla.mjs';
import { cuaderno } from './testarudo.mjs';

export { claveDe, deCasa, direccionDe, esDireccion };

const TOPE = 15, MOVIL = 390, FOTOS = 3; // páginas que se abren, ancho del móvil y fotos de cada clase de fallo
const NO_TOCAR = /log.?out|sign.?out|salir|cerrar.?sesi|delete|remove|borrar|eliminar|unsubscribe|de.baja/i; // ni se abren ni se pulsan, por si hacen algo
const INOCENTES = /ResizeObserver loop|play\(\)|AbortError|NotAllowedError|^Script error/; // salen en webs que van bien, y quien las usa no nota nada
/** A quién se le cuenta que alguien ha entrado, por la dirección a la que se avisa. Con gcs=G100 Google dice que la persona todavía no ha dicho que sí, y no la sigue. */
const AVISADOS = [['Google Analytics', /(google-analytics|analytics\.google)\.com\/([gjr]\/)?collect\b(?!.*gcs=G100)/], ['Google Ads', /(doubleclick\.net|googleadservices\.com|googlesyndication\.com)\//], ['Facebook', /facebook\.com\/tr\b/], ['TikTok', /analytics\.tiktok\.com/], ['Microsoft Clarity', /clarity\.ms/], ['Hotjar', /hotjar\.(com|io)/], ['LinkedIn', /px\.ads\.linkedin\.com|snap\.licdn\.com/], ['X (Twitter)', /ads-twitter\.com|analytics\.twitter\.com|t\.co\/i\/adsct/], ['Bing', /bat\.bing\.com/], ['Yandex', /mc\.yandex\./], ['Pinterest', /ct\.pinterest\.com/], ['Criteo', /criteo\.(com|net)/], ['Segment', /api\.segment\.(io|com)/], ['Mixpanel', /mixpanel\.com/], ['FullStory', /fullstory\.com/], ['Amplitude', /amplitude\.com/]];
/** A qué empresa avisa esa petición, si avisa a alguna. */
export const aQuien = (u) => AVISADOS.find(([, r]) => r.test(u))?.[0];
const NO_ESTA = /\b404\b|not found|no encontrad|no existe/i, NO_ENTRA = /just a moment|attention required|access denied|un momento…|verify you are human|captcha/i;
const sinAlmohadilla = (u) => { const x = new URL(u); if (!x.hash.startsWith('#/')) x.hash = ''; return x.href; }, sinIndice = (u) => sinAlmohadilla(u).replace(/\/index\.html?$/i, '/');
const DE_ROL = { button: ['el botón', 'un botón sin texto'], link: ['el enlace', 'un enlace sin texto'], tab: ['la pestaña', 'una pestaña sin texto'], switch: ['el interruptor', 'un interruptor sin nombre'], checkbox: ['la casilla', 'una casilla sin nombre'] };
/** Si en esa carpeta hay una web de varias páginas, y no una app que las pinta todas desde la misma. */
export const sonVarias = (raiz) => readdirSync(raiz, { recursive: true }).filter((f) => /\.html?$/i.test(f) && !/(^|[\\/])(404|200|offline)\.html?$/i.test(f)).length > 1;

/** axe-core es la librería libre con la que se mira si una web la puede usar todo el mundo. Si no está instalada, se mira todo lo demás. */
const AXE = (() => { for (const r of [createRequire(import.meta.url), pide]) { try { return [readFileSync(r.resolve('axe-core/axe.min.js'), 'utf8'), JSON.parse(readFileSync(r.resolve('axe-core/locales/es.json'), 'utf8'))]; } catch { /* se busca en el otro sitio */ } } })();
const DE_AXE = { 'color-contrast': 'contraste', 'image-alt': 'alt', 'role-img-alt': 'alt', 'svg-img-alt': 'alt', 'input-image-alt': 'alt', 'button-name': 'nombre', 'link-name': 'nombre', label: 'nombre', 'select-name': 'nombre', 'input-button-name': 'nombre', 'aria-input-field-name': 'nombre', 'aria-command-name': 'nombre', 'aria-toggle-field-name': 'nombre', 'aria-progressbar-name': 'nombre', 'aria-meter-name': 'nombre', 'aria-dialog-name': 'nombre', 'frame-title': 'nombre', 'html-has-lang': 'lengua', 'html-lang-valid': 'lengua', 'document-title': '', 'meta-viewport': 'zoom' }; // lo del título lo miramos aquí

/** Va dentro de cada página: cómo volver a encontrar una cosa y cómo la llamaría una persona. */
function ayudas() {
  const DE = { A: ['el enlace', 'un enlace sin texto'], BUTTON: ['el botón', 'un botón sin texto'], TABLE: ['la tabla', 'una tabla'], PRE: ['el código', 'un trozo de código'], FORM: ['el formulario', 'un formulario'], NAV: ['el menú', 'un menú'], IFRAME: ['', 'algo incrustado de otra web'], VIDEO: ['', 'un vídeo'], CANVAS: ['', 'un dibujo'], svg: ['', 'un dibujo'] }, limpio = (x) => (x ?? '').replace(/\p{Co}/gu, '').trim().replace(/\s+/g, ' '), corta = (x, n = 60) => (x.length > n ? `${x.slice(0, n)}…` : x);
  // Lo que se mueve solo mientras carga, y cuándo sale lo más grande
  const saltos = []; let grande = 0;
  try {
    new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) saltos.push([e.startTime, e.value, e.sources?.map((s) => s.node).find((n) => n?.nodeType === 1)]); }).observe({ type: 'layout-shift', buffered: true });
    new PerformanceObserver((l) => { grande = l.getEntries().at(-1).startTime; }).observe({ type: 'largest-contentful-paint', buffered: true });
  } catch { /* otro navegador */ }
  window.vistazo = {
    /** Cuánto ha saltado en el peor momento, como lo mide Google: seguidos, sin parar un segundo y durante cinco como mucho. */
    salta() { let peor = [0], va = [0], de = -1e9, antes = -1e9; for (const [t, v, e] of saltos) { if (t - antes > 1000 || t - de > 5000) { va = [0]; de = t; } antes = t; va[0] += v; if (e?.isConnected && !(va[2] > v)) { va[1] = e; va[2] = v; } if (va[0] > peor[0]) peor = [...va]; } return { cuanto: Math.round(peor[0] * 100) / 100, quien: peor[1] && window.vistazo.llama(peor[1]), sel: peor[1] && window.vistazo.camino(peor[1]) }; },
    grande: () => Math.round(grande),
    ve: (e) => e.checkVisibility({ visibilityProperty: true, opacityProperty: true }),
    camino(e) { const l = []; for (let x = e; x && x !== document.documentElement; x = x.parentElement) { if (x.id && document.querySelectorAll(`#${CSS.escape(x.id)}`).length === 1) { l.unshift(`#${CSS.escape(x.id)}`); break; } const t = x.tagName.toLowerCase(), h = [...(x.parentElement?.children ?? [])].filter((y) => y.tagName === x.tagName); l.unshift(h.length > 1 ? `${t}:nth-of-type(${h.indexOf(x) + 1})` : t); } return l.join('>'); },
    llama(e) {
      const c = corta(limpio(e.innerText || e.getAttribute('aria-label') || e.title)), [con, sin] = DE[e.tagName] ?? ['', `una caja <${e.tagName.toLowerCase()}${e.id ? ` id="${e.id}"` : e.classList[0] ? ` class="${e.classList[0]}"` : ''}>`];
      if (e.tagName === 'IMG') return /^data:/.test(e.src) && !limpio(e.alt) ? 'una foto incrustada en la página' : `la foto «${corta(limpio(e.alt) || decodeURI((e.currentSrc || e.src).split(/[?#]/)[0].split('/').at(-1)))}»`;
      if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.tagName)) { const n = c || limpio(e.placeholder) || e.name || e.id; return n ? `la casilla «${corta(n)}»` : 'una casilla'; }
      return c ? `${con} «${c}»`.trim() : sin;
    },
    html: (e) => corta(e.outerHTML.slice(0, e.outerHTML.indexOf('>') + 1), 200),
  };
}
/** Lo que se lee en la página abierta. Va dentro del navegador, así que no puede usar nada de fuera. */
async function recoge() {
  const { ve, camino, llama } = window.vistazo, dato = (n) => document.querySelector(`meta[name="${n}" i],meta[property="${n}" i]`)?.content?.trim() ?? '';
  // «undefined» suelto, al lado de un precio, contando algo («undefined km») o en un saludo es un fallo; en una frase, o en una página con trozos de código, es que habla de programación
  const deCodigo = [...document.querySelectorAll('pre,code')].some(ve), RESTO = /\[object Object\]|\bInvalid Date\b|\{\{\s*[\w.]+\s*\}\}|\$\{[\w.]+\}|(?:^|[:,$€£(#·|/-]\s*|\d\s*)(?:undefined|null|NaN)(?=\s*(?:$|[€$£%.!?)·|/-]|\d|undefined|null|NaN))/, CUENTA = /(?:^|\P{L})(?:undefined|null|NaN)\s+(?:[kcm]?m|[km]?g|m?l|h|s|min|seg|[kmg]b|px|euros?|eur|usd|horas?|minutos?|segundos?|d[ií]as?|semanas?|mes(?:es)?|años?|personas?|plazas?|puntos?|unidades|uds?|productos?|art[ií]culos?|resultados?|comentarios?|votos?|reseñas?|opiniones|visitas?|hours?|minutes?|seconds?|days?|weeks?|months?|years?|people|points?|items?|products?|results?|comments?|votes?|reviews?|likes?|views?)(?!\p{L})/iu, SALUDO = /(?:^|\P{L})(?:hola|bienvenid[oa]|gracias|hello|hi|hey|welcome|thanks)\s+(?:undefined|null)(?=\s*(?:$|[,.!)]))/iu, sueltos = [], nodos = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n; (n = nodos.nextNode()); ) {
    const t = n.data.trim(), e = n.parentElement;
    if (!t || e.closest('code,pre,samp,kbd,textarea,script,style,noscript') || !ve(e)) continue;
    const suya = e.closest('p,li,td,th,dd,dt,label,button,a,h1,h2,h3,h4,h5,h6,div')?.innerText.trim() ?? '', linea = suya && suya.length < 80 && !suya.includes('\n') ? suya : t; // «Total: » y «NaN» suelen ir en dos trozos
    if ((!deCodigo && linea.length < 80 && (RESTO.test(linea) || CUENTA.test(linea) || SALUDO.test(linea)) && /undefined|null|NaN|object|Invalid|[{]/.test(t)) || /\blorem ipsum\b/i.test(t)) sueltos.push({ texto: linea.replace(/\s+/g, ' ').slice(0, 80), sel: camino(e) });
  }
  const texto = document.body.innerText, veces = (r) => texto.match(r)?.length ?? 0, imagenes = [], es = veces(/(?<!\p{L})(de|la|que|el|en|los|las|del|una|por|con|para|más|está)(?!\p{L})/giu), en = veces(/(?<!\p{L})(the|of|and|to|in|is|you|that|for|with|are|this|your)(?!\p{L})/giu);
  // Faltas que lo son siempre: ninguna de estas palabras existe escrita así. En mayúsculas no se miran, que ahí mucha gente no pone las tildes
  const lengua = es > en * 4 && es > 15 ? 'es' : en > es * 4 && en > 15 ? 'en' : '', faltas = [], MAL = lengua && new Map((lengua === 'es' ? 'también después además teléfono teléfonos electrónico electrónica electrónicos página páginas artículo artículos número números código códigos rápido rápida rápidos rápidas rápidamente fácil fáciles fácilmente difícil difíciles móvil móviles música fotografía fotografías categoría categorías garantía garantías economía envío envíos día días así aquí allí quizás jamás detrás atrás través según ningún algún crédito créditos médico médicos médica clínica clínicas jamón autobús inglés francés japonés alemán máquina máquinas análisis básico básica básicos clásico clásica clásicos único única únicos técnico técnica técnicos tecnología tecnologías política políticas próximo próxima próximos próximas mínimo máximo batería baterías compañía compañías carácter vehículo vehículos jóvenes exámenes imágenes márgenes volúmenes países raíz anónimo automático automática automáticamente sesión conexión reflexión profesión impresión expresión ocasión español española españoles contraseña contraseñas mañana sábado miércoles señor señora diseño diseños pequeño pequeña pequeños' : 'recieve:receive recieved:received seperate:separate seperately:separately definately:definitely occured:occurred untill:until wich:which adress:address adresses:addresses succesful:successful succesfully:successfully sucess:success neccessary:necessary accomodation:accommodation begining:beginning beleive:believe concious:conscious enviroment:environment goverment:government independant:independent maintainance:maintenance occassion:occasion publically:publicly recomend:recommend recomended:recommended refered:referred relevent:relevant tommorow:tomorrow tommorrow:tomorrow truely:truly wierd:weird comming:coming developement:development excercise:exercise foward:forward guarentee:guarantee immediatly:immediately lenght:length noticable:noticeable priviledge:privilege reciept:receipt thier:their writting:writing').split(' ').map((x) => (x.includes(':') ? x.split(':') : [x.normalize('NFD').replace(/\p{M}/gu, ''), x])));
  if (lengua) for (let n, vistas = new Set(), l = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); (n = l.nextNode()) && faltas.length < 20; ) for (const [p] of n.data.matchAll(/(?<![\p{L}\d@#/._-])\p{L}{3,}(?![\p{L}\d@/_]|[.-]\p{L})/gu)) {
    const m = p.toLowerCase(), bien = MAL.get(m) ?? (lengua === 'es' && /..cion$/.test(m) ? m.replace(/ion$/, 'ión') : ''); if (!bien || vistas.has(m) || (p.length > 1 && p === p.toUpperCase()) || n.parentElement.closest('code,pre,samp,kbd,script,style,noscript,textarea,[translate=no],[lang]:not(html,body)') || !ve(n.parentElement)) continue;
    vistas.add(m); faltas.push({ mal: p, bien: p[0] === m[0] ? bien : bien[0].toUpperCase() + bien.slice(1), sel: camino(n.parentElement) });
  }
  for (const e of document.images) {
    const src = e.currentSrc || e.src, c = e.getBoundingClientRect(); if (!src) continue;
    const rota = e.complete && !e.naturalWidth && ve(e) && (c.width > 2 || c.height > 2) && (await e.decode().then(() => false, () => true));
    imagenes.push({ src, sel: camino(e), rota, mide: e.naturalWidth, seVe: Math.round(c.width) });
  }
  return {
    titulo: document.title.trim(), descripcion: dato('description'), lengua: document.documentElement.lang, foto: dato('og:image'), noindex: /noindex/i.test(dato('robots')), icono: document.querySelector('link[rel~="icon" i]')?.href ?? '', movil: !!dato('viewport'), raro: document.compatMode === 'BackCompat',
    es, en, faltas, anio: Number(/(?:©|\bcopyright\b|\(c\))\D{0,12}(?:(?:19|20)\d\d\s*[-–—]\s*)?(20\d\d)(?!\s*[-–—]\s*(?:20|\p{L}))/iu.exec(texto)?.[1]) || undefined,
    texto: texto.replace(/\s+/g, ' ').trim(), vacia: !texto.trim() && ![...document.querySelectorAll('img,svg,canvas,video,iframe,input')].some(ve), clave: !!document.querySelector('input[type=password]'), dice: (document.querySelector('h1')?.innerText || document.title).replace(/\s+/g, ' ').slice(0, 200), sueltos: sueltos.slice(0, 20), imagenes,
    enlaces: [...document.querySelectorAll('a[href]')].map((e) => ({ href: e.href, crudo: e.getAttribute('href').trim(), nombre: llama(e), sel: camino(e), ve: ve(e), suyo: !!e.getAttribute('role') || e.hasAttribute('onclick') || !!e.closest('[aria-current],[aria-disabled="true"],.active,.current,.selected,.disabled') })), // el «1» de la página 1 no tiene que hacer nada
  };
}
/** Lo que en un móvil se sale por la derecha: lo que asoma sin que asome la caja que lo lleva dentro, que es lo que hay que arreglar. Se mide dos veces, y por unos pocos píxeles no se dice nada. Deja marcado en rojo lo que no se ve. */
async function sobra(ancho) {
  const r = document.documentElement, POCO = 12, tapa = (e) => /hidden|clip|auto|scroll/.test(getComputedStyle(e).overflowX), pasa = (c) => c.right + scrollX > ancho + POCO, asoma = (e) => pasa(e.getBoundingClientRect()), mide = () => ([r, document.body].some((e) => /hidden|clip/.test(getComputedStyle(e).overflowX)) ? 0 : r.scrollWidth);
  if (mide() <= ancho + POCO) return null;
  await new Promise((ok) => setTimeout(ok, 800)); const total = mide(); if (total <= ancho + POCO) return null;
  const dentro = (e) => { for (let x = e.parentElement; x && x !== document.body; x = x.parentElement) if (tapa(x)) return true; return false; }; // lo de dentro de una caja que se desliza, o que lo recorta, no empuja
  const fuera = [...document.querySelectorAll('body *')].filter((e) => { if (!asoma(e) || !window.vistazo.ve(e) || e.getBoundingClientRect().width < 2 || dentro(e)) return false; for (let x = e.parentElement; x && x !== document.body; x = x.parentElement) if (asoma(x)) return false; return true; });
  if (!fuera.length) { const n = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT), g = document.createRange(); while (n.nextNode()) { const e = n.currentNode.parentElement; g.selectNodeContents(n.currentNode); if (pasa(g.getBoundingClientRect()) && window.vistazo.ve(e) && !tapa(e) && !dentro(e)) fuera.push(e); } } // una palabra larguísima se sale sin que se salga su caja
  const l = [...new Set(fuera)].sort((a, b) => b.getBoundingClientRect().right - a.getBoundingClientRect().right).slice(0, 3), y = (l[0]?.getBoundingClientRect().top ?? 0) + scrollY, raya = document.createElement('div');
  raya.style.cssText = `position:absolute;top:0;left:${ancho}px;width:${total - ancho}px;height:${r.scrollHeight}px;background:rgb(229 35 26/.16);border-left:3px dashed #e5231a;z-index:2147483647;pointer-events:none`; r.append(raya);
  return { px: total - ancho, total, y, alto: Math.min(r.scrollHeight, 1e4), quien: l.map(window.vistazo.llama), html: l[0] && window.vistazo.html(l[0]), sel: l[0] && window.vistazo.camino(l[0]) };
}

/** Si es verdad que ese control no va bien, visto otra vez en su sitio: no cuenta el que está apagado a propósito, el que no se ve por estar en un menú plegado, el que lleva a la página en la que ya estás, ni el que solo estaba tapado de paso. */
async function esVerdad(e, tipo) {
  e.scrollIntoView({ block: 'center', behavior: 'instant' });
  if (getComputedStyle(e).pointerEvents === 'none' || e.closest('[aria-disabled="true"],.disabled')) return false;
  if (tipo === 'nada' && e.href && !new URL(e.href).hash && new URL(e.href).pathname === location.pathname) return false;
  if (!(await new Promise((ok) => { new IntersectionObserver(([x]) => ok(x.intersectionRatio > 0.3)).observe(e); }))) return false;
  const c = e.getBoundingClientRect(), encima = document.elementFromPoint(c.x + c.width / 2, c.y + c.height / 2);
  return tipo !== 'tapado' || (!!encima && !e.contains(encima) && !encima.contains(e));
}

/** Lo que pide robots.txt que no abran los programas. Gana la regla más larga. */
export function vetos(texto) {
  const reglas = []; let nuestras = false, seguida = false;
  for (const x of texto.split('\n')) {
    const [, k, v = ''] = /^\s*([\w-]+)\s*:\s*([^#\r]*)/.exec(x) ?? [];
    if (!k) continue;
    if (/^user-agent$/i.test(k)) { nuestras = v.trim() === '*' || (seguida && nuestras); seguida = true; continue; }
    seguida = false;
    if (nuestras && /^(dis)?allow$/i.test(k) && v.trim()) reglas.push([/^dis/i.test(k), v.trim().length, new RegExp(`^${v.trim().replace(/[.+?^{}()|[\]\\]|\$(?!$)/g, '\\$&').replaceAll('*', '.*')}`)]);
  }
  return (ruta) => reglas.filter(([, , r]) => r.test(ruta)).sort((a, b) => b[1] - a[1] || a[0] - b[0])[0]?.[0] ?? false;
}

/** Para saber si algo ya salía la otra vez. Las cifras no cuentan: «sobran 12 px» y «sobran 14 px» son lo mismo. */
const quees = (x) => [x.tipo, x.tipo === 'foco' ? '' : x.quien ?? '', x.tipo === 'foco' ? '' : sinCifras(x.dice ?? ''), x.pagina].join('|');
/** Marca lo que es nuevo desde la otra vez y devuelve lo que ya no sale. Solo se compara lo que se miró las dos veces. */
export function compara(antes, { salen, paginas, pulsados, conAxe }) {
  const AL_PULSAR = ['nada', 'pulsar', 'tapado'], DE_AXE = ['contraste', 'oscuro', 'dedo', 'alt', 'nombre', 'accesible', 'zoom', 'lengua'], igual = (t) => antes.tipos.includes(t) && (!AL_PULSAR.includes(t) || (antes.pulsados && pulsados)) && (!DE_AXE.includes(t) || (antes.conAxe && conAxe)), ya = new Set(antes.salen.map(quees)), ahora = new Set(salen.map(quees)), [vistas, estaban] = [paginas, antes.paginas].map((l) => new Set(l.map((x) => x.pagina)));
  for (const x of salen) if (igual(x.tipo) && estaban.has(x.pagina) && !ya.has(quees(x))) x.nuevo = true;
  return { cuando: antes.acaba, arreglado: [...new Map(antes.salen.filter((x) => igual(x.tipo) && vistas.has(x.pagina) && !ahora.has(quees(x))).map((x) => [quees(x), { tipo: x.tipo, quien: x.quien, dice: x.dice, pagina: x.pagina }])).values()] };
}

/** Mira la web de `donde` y deja en `destino` una página que lo cuenta. Con `pulsa` toca también cada botón. Si no es una `copia` hecha para esto, no envía nada ni sigue los enlaces al pulsarlos: podría haber datos de verdad detrás. `varias` dice que es una carpeta con varias páginas, y no una app que las pinta todas desde la misma. Con `publica` hace como si no estuviera en este ordenador. `antes` es lo que dejó guardado la otra vez, para decir qué ha cambiado. */
export async function vistazo({ donde, nombre, destino, pulsa, copia, varias, publica, antes, carpeta, avisado = aQuien, avisa = console.log, tope = TOPE, plazo = 45000 }) {
  const t0 = Date.now(), salen = [], paginas = [], enlaces = new Map(), pesos = new Map(), codigos = new Map(), fotos = {}, retratos = new Set(), fallan = new Map(), noLlegan = new Set(), formularios = new Map(); // los del pie salen en todas las páginas: basta con probarlos una vez
  let inicio = new URL(donde).href, casa, casera;
  const corto = (u) => { const x = new URL(u, inicio); if (x.origin !== casa) return corta(x.href, 90); try { return decodeURIComponent(x.pathname + x.search + (x.hash.startsWith('#/') ? x.hash : '')); } catch { return x.pathname; } }, sale = (tipo, x) => { salen.push({ tipo, ...x }); return salen.at(-1); }, noVa = (texto) => Object.assign(new Error(texto), { portada: true });
  await mkdir(destino, { recursive: true });
  const nav = await lanza({ args: ['--disable-lcd-text'] }), comun = { locale: 'es-ES', reducedMotion: 'reduce', serviceWorkers: 'block' };
  try {
    const [pc, movil] = await Promise.all([nav.newContext({ ...comun, viewport: { width: 1280, height: 800 } }), nav.newContext({ ...comun, viewport: { width: MOVIL, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 })]), api = pc.request;
    await Promise.all([pc, movil].map((c) => c.addInitScript(ayudas)));
    inicio = await api.get(inicio, { timeout: 15000 }).then((r) => (r.ok() ? r.url() : inicio), () => inicio); // mi-web.com suele llevar a www.mi-web.com
    casa = new URL(inicio).origin; casera = !publica && deCasa(inicio);
    const vetada = casera ? () => false : vetos(await api.get(`${casa}/robots.txt`, { timeout: 8000 }).then((r) => (r.ok() && /text\/plain/.test(r.headers()['content-type'] ?? '') ? r.text() : ''), () => ''));
    /** Una foto de ese sitio de la página, con lo que falla rodeado en rojo. De lo mismo en varias páginas basta una. */
    const retrata = async (p, x, sel) => {
      const cual = `${x.tipo}|${x.quien ?? ''}|${x.dice ?? ''}`; if ((fotos[x.tipo] ??= 0) >= FOTOS || retratos.has(cual)) return;
      const n = ++fotos[x.tipo], archivo = `${x.tipo}-${n}.jpg`, l = typeof sel === 'string' ? p.locator(sel).first() : sel; retratos.add(cual);
      try {
        await l.scrollIntoViewIfNeeded({ timeout: 1000 });
        const c = await l.evaluate((e) => {
          let c = e.getBoundingClientRect(); const g = document.createRange(); g.selectNodeContents(e); const d = g.getBoundingClientRect();
          if (d.width > 4 && d.height > 4 && d.width < c.width && !/^(A|BUTTON)$/.test(e.tagName)) c = d; // un párrafo ocupa todo el ancho, y lo que falla es lo escrito
          const [x, y, a, b] = [Math.max(2, c.left - 5), Math.max(2, c.top - 5), Math.min(innerWidth - 2, c.right + 5), Math.min(innerHeight - 2, c.bottom + 5)]; if (a - x < 8 || b - y < 8) return null;
          const m = document.createElement('div'); m.id = 'vistazo-marca'; m.style.cssText = `position:fixed;left:${x}px;top:${y}px;width:${a - x}px;height:${b - y}px;border:3px solid #e5231a;border-radius:4px;box-sizing:border-box;z-index:2147483647;pointer-events:none`; document.documentElement.append(m);
          return { x, y, width: a - x, height: b - y };
        }, undefined, { timeout: 1500 }), v = p.viewportSize(); if (!c) throw new Error('no se ve');
        const ancho = Math.round(Math.min(v.width, Math.max(c.width + 120, 460))), alto = Math.round(Math.min(v.height, Math.max(c.height + 80, 170))), a = Math.max(0, Math.min(v.width - ancho, c.x + c.width / 2 - ancho / 2)), b = Math.max(0, Math.min(v.height - alto, c.y + c.height / 2 - alto / 2));
        await writeFile(join(destino, archivo), await p.screenshot({ type: 'jpeg', quality: 82, animations: 'disabled', clip: { x: a, y: b, width: ancho, height: alto } }));
        x.foto = { archivo, ancho, alto };
      } catch { fotos[x.tipo]--; } // si no se ve, no hay nada que enseñar
      await p.evaluate(() => document.getElementById('vistazo-marca')?.remove()).catch(() => {});
    };
    const tranquila = (p) => p.waitForLoadState('networkidle', { timeout: 4000 }).catch(() => {}); // hay webs que nunca paran de pedir cosas
    const falla = (u, tipo, pagina, dice) => { if (!fallan.has(u)) fallan.set(u, { tipo, dice, paginas: new Set() }); fallan.get(u).paginas.add(pagina); };
    let portada;

    /** Lo que basta con mirar en una: a quién avisa, cuánto pesa, si salta, cómo queda en oscuro y si con el teclado se sabe dónde se está. */
    const deLaPortada = async (p, { pagina, avisados, todos, suyos }) => {
      if (avisados.size) sale('rastrea', { pagina, dice: [...avisados].join(', ') });
      const pesan = (await Promise.all(todos)).sort((a, b) => b[1] - a[1]), total = pesan.reduce((s, x) => s + x[1], 0), megas = (n) => `${(n / 1e6).toLocaleString('es-ES', { maximumFractionDigits: 1 })} MB`;
      if (total > 6e6) sale('kilos', { pagina, dice: `Son ${megas(total)}. Lo que más: ${pesan.slice(0, 3).filter((x) => x[1] > 5e5).map(([u, n]) => `${corto(u)} (${megas(n)})`).join(', ')}` });
      const { salta: s, grande } = await p.evaluate(() => ({ salta: window.vistazo.salta(), grande: window.vistazo.grande() })).catch(() => ({ salta: {} }));
      if (s.cuanto > 0.25) await retrata(p, sale('salta', { pagina, quien: s.quien || undefined, dice: `se mueve ${s.cuanto > 0.6 ? 'muchísimo' : 'bastante'} (${String(s.cuanto).replace('.', ',')}; lo normal es menos de 0,1)`, sel: s.sel || undefined }), s.sel || 'body');
      if (!casera && grande > 5000) sale('lenta', { pagina, dice: `Lo más grande de la portada ha tardado ${(grande / 1000).toLocaleString('es-ES', { maximumFractionDigits: 1 })} segundos en salir` });
      if (AXE) try { // en oscuro, solo lo que en claro se leía bien
        await p.emulateMedia({ colorScheme: 'dark' }); await p.waitForTimeout(350);
        const { violations = [] } = await p.evaluate(() => axe.run(document, { resultTypes: ['violations'], iframes: false, runOnly: { type: 'rule', values: ['color-contrast'] } }));
        for (const n of (violations[0]?.nodes ?? []).filter((n) => !suyos.includes(n.target.flat().at(-1)) && n.any[0]?.data?.contrastRatio < 3).slice(0, 6)) { const sel = n.target.flat().at(-1), quien = await p.locator(sel).first().evaluate((e) => window.vistazo.llama(e), undefined, { timeout: 1000 }).catch(() => ''); await retrata(p, sale('oscuro', { pagina, quien: quien || undefined, dice: `se lee a ${String(n.any[0].data.contrastRatio).replace('.', ',')}`, sel }), sel); }
      } catch { /* se queda sin mirar */ } finally { await p.emulateMedia({ colorScheme: 'light' }).catch(() => {}); }
      // Con el tabulador, de uno en uno: si al llegar a cada cosa no cambia ni un punto de la pantalla, no se sabe dónde se está
      try {
        await p.evaluate(() => { document.activeElement?.blur?.(); scrollTo({ top: 0, behavior: 'instant' }); }); let mirados = 0; const ciegos = [];
        for (let i = 0; i < 8; i++) {
          await p.keyboard.press('Tab'); const c = await p.evaluate(() => { const e = document.activeElement, c = e?.getBoundingClientRect(); return e && e !== document.body && c.width && c.height ? { quien: window.vistazo.llama(e), sel: window.vistazo.camino(e), c: [c.x - 8, c.y - 8, c.right + 8, c.bottom + 8] } : null; }); if (!c) break;
          const [a, b, x, y] = [Math.max(0, c.c[0]), Math.max(0, c.c[1]), Math.min(1280, c.c[2]), Math.min(800, c.c[3])]; if (x - a < 4 || y - b < 4) continue;
          const foto = () => p.screenshot({ clip: { x: a, y: b, width: x - a, height: y - b }, animations: 'disabled', caret: 'initial' }), con = await foto(); await p.evaluate(() => { window.vistazoFoco = document.activeElement; window.vistazoFoco.blur(); }); const sin = await foto(); await p.evaluate(() => window.vistazoFoco.focus({ preventScroll: true })); mirados++;
          if (con.equals(sin)) ciegos.push(c);
        }
        if (mirados > 2 && ciegos.length > mirados / 2) sale('foco', { pagina, quien: ciegos[0].quien, dice: `y otros ${ciegos.length - 1} de los ${mirados} primeros`, sel: ciegos[0].sel });
      } catch { /* se queda sin mirar */ }
    };

    const mira = async (url) => {
      const p = await pc.newPage(), pagina = corto(url), quejas = [], pendientes = [], caen = [], avisados = new Set(), todos = []; let esta = false; // lo que falle en una página que no existe no cuenta
      p.on('dialog', (d) => d.dismiss().catch(() => {}));
      p.on('pageerror', (e) => {
        const texto = String(e.message ?? e), [, de, linea] = /(https?:\/\/[^\s)]+?):(\d+):\d+/.exec(e.stack ?? '') ?? [];
        if ((de && new URL(de).origin !== casa) || INOCENTES.test(texto)) return;
        quejas.push(['abrir', { dice: `${corta(texto, 200)}${de ? ` (${de === p.url() ? 'en la propia página' : corto(de)}, línea ${linea})` : ''}` }]);
      });
      p.on('console', (m) => { if (m.type() === 'error' && !/^Failed to load resource|ERR_/.test(m.text()) && (!m.location().url || new URL(m.location().url, casa).origin === casa)) quejas.push(['consola', { dice: corta(m.text().replace(/\s+/g, ' '), 200) }]); });
      p.on('request', (q) => { const a = avisado(q.url()); if (a) avisados.add(a); });
      if (url === inicio) p.on('requestfinished', (q) => { if (/^https?:/.test(q.url())) todos.push(q.sizes().then((s) => [q.url(), s.responseBodySize], () => ['', 0])); });
      p.on('request', (q) => { if (!casera && deCasa(q.url()) && !q.url().startsWith(casa)) quejas.push(['local', { dice: corta(q.url(), 90) }]); });
      p.on('requestfailed', (q) => { const u = q.url(), mal = q.failure()?.errorText ?? ''; if (!/^https?:/.test(u) || q.isNavigationRequest() || (!casera && deCasa(u) && !u.startsWith(casa))) return; if (/NAME_NOT_RESOLVED/.test(mal)) caen.push([u, q.resourceType()]); else if (new URL(u).origin !== casa && ['script', 'stylesheet'].includes(q.resourceType()) && !/ABORTED|BLOCKED_BY/.test(mal)) noLlegan.add(u); else if (/CONNECTION_REFUSED/.test(mal) && ['xhr', 'fetch'].includes(q.resourceType())) quejas.push(['servidor', { dice: `${corto(u)}: no contesta nadie` }]); });
      p.on('response', (r) => {
        const q = r.request(), tipo = q.resourceType(), u = r.url();
        if (q.isNavigationRequest() || !/^https?:/.test(u)) return;
        if (r.status() >= 500 && new URL(u).origin === casa) quejas.push(['servidor', { dice: `${corto(u)}: contesta con un error (${r.status()})` }]);
        else if (r.status() >= 400 && ['script', 'stylesheet', 'font', 'media', 'image'].includes(tipo)) caen.push([u, tipo]);
        if (r.ok() && tipo === 'image') pendientes.push(q.sizes().then((s) => pesos.set(u, s.responseBodySize), () => {}));
        if (r.ok() && tipo === 'script' && new URL(u).origin === casa && !codigos.has(u)) { codigos.set(u, ''); pendientes.push(r.text().then((t) => codigos.set(u, t), () => {})); }
      });
      try {
        const r = await p.goto(url, { waitUntil: 'load', timeout: 20000 }).catch((e) => ({ mal: /Timeout/.test(e.message) ? 'tarda más de 20 segundos' : /NAME_NOT_RESOLVED/.test(e.message) ? 'esa dirección no existe' : /CONNECTION_REFUSED/.test(e.message) ? 'no hay nada en marcha en esa dirección' : /HTTP_RESPONSE_CODE/.test(e.message) ? 'contesta con un error, sin nada que enseñar' : corta(e.message.split('\n')[0].replace(/^page\.goto: /, ''), 140) }));
        if (!r || /Download is starting/.test(r.mal)) return; // era una descarga
        if (/^contesta con un error/.test(r.mal) && url !== inicio) { falla(url, 'pagina', pagina, ''); return; } // según la versión del navegador, un 404 vacío no se abre: se cuenta como los demás, por su enlace
        if (r.mal) { if (url === inicio) throw noVa(`No se puede abrir ${donde}: ${r.mal}.`); sale('pagina', { pagina, dice: r.mal }); return; }
        const estado = r.status(); await tranquila(p);
        if (url === inicio && estado >= 400 && (NO_ENTRA.test(await p.title()) || [401, 403, 429].includes(estado))) throw noVa(`${new URL(url).host} no deja entrar a los programas automáticos (contesta ${estado}). Si es tuya, ábrela desde su carpeta o en localhost.`);
        if (new URL(p.url()).origin !== casa) { if (url === inicio) throw noVa(`${donde} lleva a ${new URL(p.url()).origin}. Míralo con esa dirección.`); return; }
        // Baja hasta el final, para que salga lo que solo se carga al llegar
        await p.evaluate(async () => { for (let y = 0; y < Math.min(document.documentElement.scrollHeight, 15000); y += innerHeight * 0.8) { scrollTo({ top: y, behavior: 'instant' }); await new Promise((ok) => setTimeout(ok, 60)); } scrollTo({ top: 0, behavior: 'instant' }); });
        await tranquila(p); await Promise.all(pendientes);
        const { imagenes, enlaces: suyos, sueltos, faltas, ...d } = await p.evaluate(recoge);
        // No está si lo dice el servidor, si lo dice la propia página (en una app el servidor siempre contesta que bien) o si, en una carpeta con varias páginas, vuelve a salir la portada
        const noEsta = NO_ESTA.test(d.dice), falta = url === inicio ? '' : estado >= 400 && (d.texto.length < 400 || noEsta) ? ' ' : noEsta && d.texto.length < 600 ? `lleva a una página que dice «${corta(d.dice.trim(), 40)}»` : varias && d.texto === portada?.texto ? 'no existe: sale otra vez la portada' : '';
        if (falta) { falla(url, 'pagina', pagina, falta.trim()); return; }
        esta = true; for (const [u, tipo] of caen) falla(u, tipo, pagina);
        if (url === inicio) await writeFile(join(destino, 'pc.jpg'), await p.screenshot({ type: 'jpeg', quality: 82, animations: 'disabled' }));
        for (const [tipo, x] of quejas) if (!salen.some((y) => y.tipo === tipo && y.dice === x.dice && y.pagina === pagina)) sale(tipo, { pagina, ...x });
        const ficha = { url, pagina, ...d }; paginas.push(ficha); if (url === inicio) portada = ficha;
        if (d.vacia) await retrata(p, sale('vacia', { pagina }), 'body');
        for (const x of sueltos) await retrata(p, sale('relleno', { pagina, quien: `«${x.texto}»`, sel: x.sel }), x.sel);
        for (const x of faltas) await retrata(p, sale('faltas', { pagina, quien: `«${x.mal}»`, dice: `se escribe «${x.bien}»`, sel: x.sel }), x.sel);
        for (const x of imagenes.filter((x) => x.rota)) { fallan.delete(x.src); await retrata(p, sale('imagen', { pagina, dice: /^(data|blob):/.test(x.src) ? 'Una foto incrustada en la página' : corto(x.src), sel: x.sel }), x.sel); }
        for (const x of imagenes) { const b = pesos.get(x.src); if (b > 4e5 && x.seVe > 0 && x.mide > x.seVe * 2.4) sale('pesada', { pagina, dice: corto(x.src), pesa: b, mide: x.mide, seVe: x.seVe, sel: x.sel }); }
        for (const x of secretos(await p.content())) sale('clave', { pagina, dice: `Una clave ${x.de} (${x.clave.slice(0, 6)}…)` });
        if (AXE) {
          await p.evaluate(AXE[0]); await p.evaluate((l) => axe.configure({ locale: l }), AXE[1]);
          const { violations = [] } = await p.evaluate(() => axe.run(document, { resultTypes: ['violations'], iframes: false, runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] })).catch(() => ({}));
          for (const v of violations.filter((v) => ['critical', 'serious'].includes(v.impact) && DE_AXE[v.id] !== '')) for (const n of v.nodes.filter((n) => v.id !== 'color-contrast' || n.any[0]?.data?.contrastRatio < parseFloat(n.any[0]?.data?.expectedContrastRatio) * 0.9).slice(0, 8)) { // si casi llega, no se nota
            const sel = n.target.flat().at(-1), tipo = DE_AXE[v.id] ?? 'accesible', c = v.id === 'color-contrast' && n.any[0].data, e = await p.locator(sel).first().evaluate((e) => [window.vistazo.llama(e), window.vistazo.html(e)], undefined, { timeout: 1000 }).catch(() => ['', corta(n.html, 200)]);
            await retrata(p, sale(tipo, { pagina, quien: /^html/.test(sel) ? undefined : e[0] || undefined, dice: c ? `se lee a ${String(c.contrastRatio).replace('.', ',')} y hace falta ${String(c.expectedContrastRatio).replace(':1', '').replace('.', ',')}` : tipo === 'accesible' ? v.help : undefined, html: e[1], sel }), sel);
          }
        }
        for (const x of probables(await p.evaluate(losQueHay, ENVIA.source).catch(() => []), { suya: casera })) { const k = JSON.stringify([x.va, x.boton.dice, x.campos.map((c) => c.nombre)]); if (!NO_TOCAR.test(x.boton.dice) && !formularios.has(k)) formularios.set(k, { url, pagina, x }); }
        if (url === inicio) await deLaPortada(p, { pagina, avisados, todos, suyos: salen.filter((x) => x.tipo === 'contraste').map((x) => x.sel) });
        for (const x of suyos) { if (!/^https?:/.test(x.href)) continue; if (!casera && deCasa(x.href) && !x.href.startsWith(casa)) { sale('local', { pagina, quien: x.nombre, dice: corta(x.href, 90), sel: x.sel }); continue; } const k = sinAlmohadilla(x.href); if (!enlaces.has(k)) enlaces.set(k, []); if (enlaces.get(k).length < 4) enlaces.get(k).push({ pagina, nombre: x.nombre, sel: x.sel }); }
        // Enlaces a un sitio de la misma página que no existe. Se pulsan, por si los lleva un programa, y mientras tanto no sale nada de aquí: si uno pide algo, es que hace algo
        const dudosos = suyos.filter((x) => x.ve && !x.suyo && /^#(?!!?\/)/.test(x.crudo) && !NO_TOCAR.test(x.nombre)).slice(0, 12); let pide = 0;
        if (dudosos.length) { await p.route('**/*', (r) => { pide++; return r.abort(); }); p.on('popup', (o) => { pide++; o.close().catch(() => {}); }); p.on('dialog', () => pide++); }
        for (const x of dudosos) {
          if (await p.evaluate((h) => h.length > 1 && (h === '#top' || !!document.getElementById(decodeURIComponent(h.slice(1))) || !!document.getElementsByName(decodeURIComponent(h.slice(1)))[0]), x.crudo).catch(() => true)) continue;
          const [y, ruta] = await p.evaluate(() => { window.vistazoVeces = 0; (window.vistazoOjo ??= new MutationObserver((l) => { window.vistazoVeces += l.length; })).observe(document, { subtree: true, childList: true, attributes: true, characterData: true }); return [scrollY, location.pathname]; }), van = pide;
          if (!(await p.locator(x.sel).first().click({ timeout: 1000 }).then(() => true, () => false))) continue;
          await p.waitForTimeout(350);
          const ya = await p.evaluate(() => [scrollY, location.pathname, window.vistazoVeces]).catch(() => null);
          if (ya && pide === van && ya[1] === ruta && !ya[2] && (Math.abs(ya[0] - y) < 40 || /^#!?$/.test(x.crudo))) await retrata(p, sale('ancla', { pagina, quien: x.nombre, dice: /^#!?$/.test(x.crudo) ? undefined : `lleva a ${x.crudo}, que no está en la página`, sel: x.sel }), x.sel);
        }
      } finally { await p.close().catch(() => {}); }
      if (!esta) return;
      // Lo mismo en un móvil, solo para ver si cabe
      const m = await movil.newPage();
      try {
        m.on('dialog', (d) => d.dismiss().catch(() => {}));
        await m.goto(url, { waitUntil: 'load', timeout: 20000 }); await tranquila(m);
        if (url === inicio) await writeFile(join(destino, 'movil.jpg'), await m.screenshot({ type: 'jpeg', quality: 80, animations: 'disabled', scale: 'css' }));
        if (url === inicio && AXE) {
          await m.evaluate(AXE[0]); const { violations = [] } = await m.evaluate(() => axe.run(document, { resultTypes: ['violations'], iframes: false, runOnly: { type: 'rule', values: ['target-size'] } })).catch(() => ({}));
          for (const n of (violations[0]?.nodes ?? []).slice(0, 8)) { const sel = n.target.flat().at(-1), e = await m.locator(sel).first().evaluate((e) => { const c = e.getBoundingClientRect(); return [window.vistazo.llama(e), Math.round(c.width), Math.round(c.height)]; }, undefined, { timeout: 1000 }).catch(() => null); if (e && Math.min(e[1], e[2]) < 20) await retrata(m, sale('dedo', { pagina, quien: e[0], dice: `mide ${e[1]}x${e[2]} px y está pegado a otro`, sel }), sel); }
        }
        const s = paginas.find((x) => x.url === url)?.movil && (await m.evaluate(sobra, MOVIL)); if (!s) return;
        const x = sale('ancho', { pagina, quien: s.quien.join(', ') || undefined, dice: `${s.quien.length ? 'sobran' : 'Sobran'} ${s.px} px`, html: s.html, sel: s.sel }), cual = s.quien.join(); if (retratos.has(cual) || (fotos.ancho ??= 0) >= FOTOS) return;
        retratos.add(cual); const archivo = `ancho-${++fotos.ancho}.jpg`, ancho = Math.min(s.total, 900), y = Math.max(0, Math.min(s.y - 90, s.alto - 340)), alto = Math.round(Math.min(340, s.alto - y));
        await writeFile(join(destino, archivo), await m.screenshot({ type: 'jpeg', quality: 82, animations: 'disabled', fullPage: true, clip: { x: 0, y, width: ancho, height: alto } })); x.foto = { archivo, ancho, alto };
      } catch { /* si en el móvil tarda demasiado, vale lo que se ha visto en el PC */ } finally { await m.close().catch(() => {}); }
    };

    // Va de enlace en enlace. De las que son iguales con otro número (/juego/1, /juego/2) bastan dos, y de cada apartado, cuatro
    const cola = [], vistas = new Set([sinIndice(inicio)]), formas = new Map(); let abiertas = 0, mal;
    const apunta = () => {
      for (const u of enlaces.keys()) {
        const x = new URL(u), una = sinIndice(u), forma = x.pathname.replace(/\d+/g, '#').replace(/^(\/[^/]+\/).*$/, '$1…') + x.hash.replace(/\d+/g, '#').replace(/^(#\/[^/]+\/).*$/, '$1…');
        if (x.origin !== casa || vistas.has(una) || NO_TOCAR.test(u) || /\.(pdf|zip|rar|7z|docx?|xlsx?|pptx?|odt|csv|mp[34]|jpe?g|png|gif|webp|avif|svg|exe|msi|apk|dmg|xml|txt|json)$/i.test(x.pathname) || vetada(x.pathname + x.search) || (formas.get(forma) ?? 0) >= (forma.includes('#…') || /\d/.test(x.pathname + x.hash) ? 2 : 4)) continue;
        if (vistas.size >= tope) break;
        formas.set(forma, (formas.get(forma) ?? 0) + 1); vistas.add(una); cola.push(u);
      }
    };
    avisa('Abrir la portada, en un PC y en un móvil…');
    await mira(inicio); apunta();
    if (cola.length) avisa(`Abrir las páginas a las que lleva (${cola.length} por ahora)…`);
    await Promise.all([1, 2, 3].map(async () => { for (;;) { const u = cola.shift(); if (!u) { if (!abiertas) return; await new Promise((ok) => setTimeout(ok, 80)); continue; } abiertas++; try { await mira(u); apunta(); } catch (e) { mal ??= e; } finally { abiertas--; } } }));
    if (mal && !paginas.length) throw mal;

    // Los enlaces que no se han abierto: se pregunta si están, sin abrirlos. Solo cuenta como roto lo que falla dos veces
    const vistasYa = new Set(paginas.map((x) => sinIndice(x.url))), sigue = [...enlaces.keys()].filter((u) => !vistasYa.has(sinIndice(u)) && !fallan.has(u) && !NO_TOCAR.test(u) && !new URL(u).hash.startsWith('#/')), dentro = sigue.filter((u) => new URL(u).origin === casa && !vetada(new URL(u).pathname + new URL(u).search)).slice(0, 80), fuera = sigue.filter((u) => new URL(u).origin !== casa).slice(0, 40);
    let sinRed; // sin Internet no se puede decir que otra web ya no exista
    const pregunta = async (u) => { const r = await api.get(u, { timeout: 8000, maxRedirects: 8 }).catch((e) => ({ mal: /ENOTFOUND/.test(e.message) })); if (!r.status) return r.mal && !(sinRed ??= await lookup('example.com').then(() => false, () => true)) ? 'esa dirección ya no existe' : ''; const n = r.status(); await r.dispose(); return [404, 410].includes(n) ? `no existe (${n})` : n >= 500 && new URL(u).origin === casa ? `el servidor falla (${n})` : ''; };
    if (sigue.length || fallan.size) avisa(`Comprobar ${cuantos(dentro.length + fuera.length + fallan.size, 'enlace o archivo más', 'enlaces y archivos más')}…`);
    const porVer = [...dentro.map((u) => [u, 'pagina']), ...fuera.map((u) => [u, 'fuera']), ...[...fallan].map(([u, x]) => [u, x.tipo])];
    await Promise.all([1, 2, 3, 4, 5, 6].map(async () => { for (let x; (x = porVer.shift()); ) {
      const [u, tipo] = x, n = fallan.get(u)?.dice || ((await pregunta(u)) && (await pregunta(u))); if (!n) continue;
      if (['pagina', 'fuera'].includes(tipo)) for (const e of enlaces.get(u) ?? []) sale(tipo, { pagina: e.pagina, quien: e.nombre, dice: `${corto(u)} ${n}`, sel: e.sel });
      else for (const pagina of fallan.get(u).paginas) sale(tipo === 'image' ? 'fondo' : 'falta', { pagina, dice: `${corto(u)} ${n}` });
    } }));
    for (const [u, t] of codigos) for (const x of secretos(t)) sale('clave', { pagina: corto(u), dice: `Una clave ${x.de} (${x.clave.slice(0, 6)}…)` });

    // Lo que dice de sí misma: el nombre de la pestaña, cómo sale al compartirla y en qué idioma está
    const sin = paginas.filter((x) => !x.titulo || /^(vite( ?\+ ?\w+)*|react app|document|documento|untitled.*|sin t[ií]tulo|index|webpack app|ionic app|create next app|new project|my app)$/i.test(x.titulo)), hola = portada?.pagina ?? '/';
    for (const x of sin) sale('titulo', { pagina: x.pagina, dice: x.titulo ? `Se llama «${x.titulo}»` : 'No tiene nombre' });
    if (!sin.length && paginas.length > 2 && new Set(paginas.map((x) => x.titulo)).size === 1) sale('titulo', { pagina: hola, dice: `Las ${paginas.length} páginas se llaman «${paginas[0].titulo}»` });
    for (const x of paginas) {
      const [es, en] = [x.es, x.en], hay = es > en * 4 && es > 25 ? 'es' : en > es * 4 && en > 25 ? 'en' : '', dice = x.lengua.slice(0, 2).toLowerCase();
      if (!x.movil) sale('movil', { pagina: x.pagina });
      if (x.raro) sale('doctype', { pagina: x.pagina });
      if (x.noindex && !casera) sale('noindex', { pagina: x.pagina });
      if (hay && ['es', 'en'].includes(dice) && dice !== hay) sale('idioma', { pagina: x.pagina, dice: `Pone lang="${x.lengua}" y está en ${hay === 'es' ? 'español' : 'inglés'}` });
    }
    const hoyEs = new Date(), viejo = portada?.anio && portada.anio < hoyEs.getFullYear() - (hoyEs.getMonth() < 2 ? 1 : 0) && portada.anio; if (viejo) sale('viejo', { pagina: hola, dice: `Pone ${viejo}` });
    if (portada && !portada.descripcion) sale('descripcion', { pagina: hola });
    if (portada && !portada.foto) sale('compartir', { pagina: hola });
    if (/\/vite\.svg$/.test(portada?.icono)) sale('icono', { pagina: hola, dice: 'Es el que trae Vite' }); else if (portada && !portada.icono && (await pregunta(`${casa}/favicon.ico`))) sale('icono', { pagina: hola });
    if (!casera && inicio.startsWith('http:')) sale('insegura', { pagina: hola });

    // Los formularios se rellenan y se envían, pero de aquí no sale nada: solo se mira a dónde iban
    const porProbar = [...formularios.values()].slice(0, 6), probados = []; if (porProbar.length) avisa(`Rellenar ${cuantos(porProbar.length, 'formulario', 'formularios')}, sin que salga nada de este ordenador…`);
    await Promise.all([1, 2, 3].map(async () => { for (let y; (y = porProbar.shift()); ) {
      const { url, pagina, x } = y; let r = await envia(pc, url, x, { cuenta: avisado, estatica: varias || /\.github\.io$/.test(new URL(casa).hostname) }).catch(() => ({ que: 'no se ha podido' }));
      if (r.que === 'sale' && r.va && /\.(php|aspx?|cgi|pl|jsp)$/i.test(new URL(r.a).pathname) && (await pregunta(r.a))) r = { ...r, que: 'noexiste' };
      const quien = x.titulo ? `el formulario «${x.titulo}»` : `el formulario del botón «${x.boton.dice}»`; if (!/^(no se ha podido|el botón sigue)/.test(r.que)) probados.push(quien);
      if (r.que === 'error') sale('pulsar', { pagina, quien: `${quien}, al enviarlo relleno`, dice: r.dice, sel: x.sel }); else if (DICHO[r.que]) sale('formulario', { pagina, quien, dice: DICHO[r.que](r, x.boton.dice), sel: x.sel });
    } }));

    let pulsados;
    if (pulsa) {
      avisa(`Pulsar cada botón de la portada, en el PC y en el móvil${copia ? '' : ', sin enviar nada'}…`);
      const abre = salen.filter((x) => ['abrir', 'consola'].includes(x.tipo)), ERROR = /^ERROR de la página: /; pulsados = true;
      await cuaderno(inicio).barre(({ en, movil, hecho, dice }) => {
        if (hecho.sucesos.some((x) => /^BLOQUEADO/.test(x))) return; // lo que no ha podido enviar no es culpa suya
        const [, rol, texto = '', n] = /^(\S+) "(.*)"(?: #(\d+))?$/s.exec(en) ?? [], [con, sin] = DE_ROL[rol] ?? ['', 'algo sin nombre'], solo = texto.replace(/\p{Co}/gu, '').trim(), quien = `${solo ? `${con} «${corta(solo, 60)}»`.trim() : sin}${movil ? ', en el móvil' : ''}`;
        const error = hecho.sucesos.find((x) => ERROR.test(x) && !INOCENTES.test(x.replace(ERROR, '')) && !abre.some((y) => y.dice.startsWith(x.replace(ERROR, '')))), pon = (tipo, dice) => sale(tipo, { pagina: hola, quien, dice, en: [rol, texto, n], enMovil: movil });
        if (error) pon('pulsar', error.replace(ERROR, ''));
        else if (/lo tapa/.test(dice)) pon('tapado', /lo tapa <[^>]*>/.exec(dice)?.[0]);
        else if (salen.some((x) => x.tipo === 'ancla' && quien.toLowerCase().startsWith(x.quien.toLowerCase()))) return;
        else if (/no lleva a ningún sitio/.test(dice)) pon('ancla'); else if (/^NO CAMBIA NADA/m.test(dice)) pon('nada');
      }, { hasta: Date.now() + plazo, mas: { sinEnviar: !copia }, directo: true, salta: (e) => !copia && (e.rol === 'link' || NO_TOCAR.test(e.nombre)) }).catch((e) => { pulsados = false; avisa(`No he podido pulsar los botones: ${e.message.split('\n')[0]}`); });
    }

    // Los enlaces rotos y los botones que fallan se enseñan en su sitio: se vuelve a abrir la página en la que están. Y se comprueba otra vez
    const faltan = salen.filter((x) => !x.foto && (x.en || (x.sel && ['pagina', 'fuera', 'formulario', 'pulsar'].includes(x.tipo)))), noCuentan = new Set();
    await Promise.all(Object.values(Object.groupBy(faltan, (x) => `${x.pagina}|${!!x.enMovil}`)).slice(0, 4).map(async (l) => {
      const p = await (l[0].enMovil ? movil : pc).newPage();
      try {
        await p.goto(new URL(l[0].pagina, casa).href, { timeout: 15000 }); await tranquila(p);
        for (const x of l) {
          const sitio = x.en ? p.getByRole(x.en[0], { name: x.en[1], exact: true }).nth((x.en[2] ?? 1) - 1) : x.sel;
          if (x.en && !(await sitio.evaluate(esVerdad, x.tipo, { timeout: 1500 }).catch(() => true))) noCuentan.add(x); else await retrata(p, x, sitio);
        }
      } catch { /* sin foto también se entiende */ } finally { await p.close(); }
    }));
    const quedan = salen.filter((x) => !noCuentan.has(x)), otra = antes?.tipos && compara(antes, { salen: quedan, paginas, pulsados, conAxe: !!AXE });
    await writeFile(join(destino, 'vistazo.json'), JSON.stringify({ nombre: nombre ?? claveDe(inicio), donde: nombre ? undefined : inicio, carpeta, tipos: MIRADO, antes: otra, paginas: paginas.map(({ url, pagina, titulo }) => ({ url: nombre ? pagina : url, pagina, titulo })), enlaces: enlaces.size, noLlegan: [...noLlegan], sinRed, formularios: probados.length, salen: quedan.map(({ en, enMovil, ...x }) => ({ ...x, ...(x.html && { html: secretos(x.html).reduce((t, s) => t.replaceAll(s.clave, `${s.clave.slice(0, 6)}…`), x.html) }) })), pulsados, copia, conAxe: !!AXE, clave: paginas.some((x) => x.clave), segundos: Math.round((Date.now() - t0) / 1000), acaba: new Date().toISOString() }, null, 1));
  } finally { await nav.close(); }
  return pintaVistazo(destino);
}

/** Lo que salió la última vez que se miró lo mismo. */
async function ultima(carpetas, clave) {
  const l = existsSync(carpetas) ? readdirSync(carpetas).filter((d) => d.startsWith(`${clave}-`) && /^\d{4}(-\d\d){4}$/.test(d.slice(clave.length + 1)) && existsSync(join(carpetas, d, 'vistazo.json'))).sort() : [];
  return l.length ? JSON.parse(await readFile(join(carpetas, l.at(-1), 'vistazo.json'), 'utf8')) : undefined;
}
/** Revisa lo que se le diga, la dirección de una web o la carpeta de un proyecto, y lo deja guardado con su fecha. Una carpeta se compila aparte: la suya no se toca. */
export async function revisa(que, { pulsa, tope, avisa = console.log, carpetas = guardaEn('vistazos') } = {}) {
  const clave = claveDe(que), destino = join(carpetas, `${clave}-${hoy()}`), antes = await ultima(carpetas, clave); let copia, casa;
  try {
    if (!esDireccion(que)) { avisa('Preparar una copia de la web…'); copia = aparte('vistazo'); casa = await prepara(que, copia); }
    return { destino, ...(await vistazo({ donde: casa?.donde ?? que, nombre: casa && clave, carpeta: casa && resolve(que), antes, copia: !!casa, destino, pulsa: !!casa || deCasa(que) || pulsa, varias: !!casa && sonVarias(join(copia, 'dist')), tope, avisa })) };
  } finally { casa?.cierra(); await tira(copia); }
}

/** Lo mismo que enseña la página, en datos: para otro programa. */
export async function enDatos(destino) {
  const { nombre, donde, titulo, rotas, avisos, paginas, antes, segundos, acaba } = JSON.parse(await readFile(join(destino, 'vistazo.json'), 'utf8'));
  return { nombre, donde, titulo, rotas, avisos, arreglado: antes?.arreglado, paginas, segundos, acaba, pagina: join(destino, 'index.html') };
}
/** El resumen que sale en GitHub al acabar. */
export function resumen({ nombre, titulo, avisos }) {
  const s = (t) => seguro(t).replaceAll('@', '@&#8203;'); // sin esto, si en la web pone «@ana», GitHub avisaría a esa persona
  return `## ${s(nombre)}: ${titulo}\n\n${avisos.map((a) => `<details${a.roto ? ' open' : ''}><summary><b>${a.roto ? '✘' : '•'} ${s(a.que)}</b></summary><p>${a.porque}</p><ul>${a.sitios.slice(0, 20).map((x) => `<li>${s([x.quien, x.dice].filter(Boolean).join(': ') || x.pagina)} <code>${s(x.pagina)}</code></li>`).join('')}</ul><p>${s(a.arreglo)}</p></details>`).join('\n')}\n\n`;
}

if (process.argv[1] && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) {
  const [que] = process.argv.slice(2).filter((x) => !x.startsWith('--')), tiene = (x) => process.argv.includes(`--${x}`), donde = que && (existsSync(que) ? resolve(que) : direccionDe(que));
  if (!donde) { console.log(que ? `No encuentro ${que}. Pon la dirección de una web (mi-web.com) o la carpeta de un proyecto.` : 'Escribe detrás la dirección de una web, o arrastra su carpeta encima de vistazo.bat.'); process.exit(1); }
  try {
    const avisa = tiene('json') ? console.error : console.log, { destino, pagina, titulo, rotas, nuevas, arregladas } = await revisa(donde, { pulsa: tiene('pulsa'), avisa, tope: Number(process.argv.find((x) => /^--paginas=\d+$/.test(x))?.split('=')[1]) || undefined });
    if (tiene('json')) console.log(JSON.stringify(await enDatos(destino), null, 1)); // para otro programa: por aquí sale solo eso
    else console.log(`\n${titulo}${arregladas || nuevas ? `\nDesde la otra vez: ${[arregladas && cuantos(arregladas, 'cosa arreglada', 'cosas arregladas'), nuevas && cuantos(nuevas, 'nueva', 'nuevas')].filter(Boolean).join(' y ')}` : ''}\n${pagina}`);
    if (process.env.GITHUB_STEP_SUMMARY) await appendFile(process.env.GITHUB_STEP_SUMMARY, resumen(await enDatos(destino)));
    if (tiene('abre')) abreFuera(pagina);
    if (tiene('exige') && rotas) process.exitCode = 1; // para usarlo en un programa que no deja publicar si algo está roto
  } catch (e) { (tiene('json') ? console.error : console.log)(`\n${e.message}`); process.exitCode = 1; }
}
