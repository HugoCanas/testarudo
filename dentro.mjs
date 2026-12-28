// Lo que Vistazo mira desde dentro de una página. Cada función va suelta, sin pedir nada de fuera, porque se mete tal cual en la página: la abre el programa, o la persona con la extensión del navegador.

/** Va dentro de cada página: cómo volver a encontrar una cosa y cómo la llamaría una persona. */
export function ayudas() {
  const DE = { A: ['el enlace', 'un enlace sin texto'], BUTTON: ['el botón', 'un botón sin texto'], TABLE: ['la tabla', 'una tabla'], PRE: ['el código', 'un trozo de código'], FORM: ['el formulario', 'un formulario'], NAV: ['el menú', 'un menú'], IFRAME: ['', 'algo incrustado de otra web'], VIDEO: ['', 'un vídeo'], CANVAS: ['', 'un dibujo'], svg: ['', 'un dibujo'] }, limpio = (x) => (x ?? '').replace(/\p{Co}/gu, '').trim().replace(/\s+/g, ' '), corta = (x, n = 60) => (x.length > n ? `${x.slice(0, n)}…` : x);
  // Lo que se mueve solo mientras carga, y cuándo sale lo más grande
  const saltos = []; let grande = 0;
  try {
    new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) saltos.push([e.startTime, e.value, e.sources?.map((s) => s.node).find((n) => n?.nodeType === 1)]); }).observe({ type: 'layout-shift', buffered: true });
    new PerformanceObserver((l) => { grande = l.getEntries().at(-1).startTime; }).observe({ type: 'largest-contentful-paint', buffered: true });
  } catch { /* otro navegador */ }
  // Lo que se puede pulsar aunque no sea un botón: hay que apuntarlo según se va poniendo, que luego la página no lo dice
  const pulsables = new WeakSet(); try { const pon = EventTarget.prototype.addEventListener; EventTarget.prototype.addEventListener = function (que, ...a) { if (que === 'click' && this instanceof Element) pulsables.add(this); return pon.call(this, que, ...a); }; } catch { /* la página no se deja */ }
  window.vistazo = {
    sePulsa: (e) => pulsables.has(e) || typeof e.onclick === 'function' || typeof e.__click === 'function',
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
export async function recoge() {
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
/** Cajas que hacen de botón sin serlo: se pulsan con el ratón, pero no tienen quien las nombre ni se llega a ellas con el teclado. No cuentan las que ya llevan dentro un botón o un enlace, ni el fondo que cierra una ventana al pulsarlo. */
export function falsos() {
  const { camino, html, llama, sePulsa, ve } = window.vistazo, DE_VERDAD = 'a[href],button,input,select,textarea,summary,label,option,video,audio,iframe,area,[contenteditable],[tabindex],[role=button],[role=link],[role=menuitem],[role=tab],[role=checkbox],[role=switch],[role=option],[role=radio],[role=slider]', l = [];
  for (const e of document.body.querySelectorAll('*')) {
    if (e.matches(DE_VERDAD) || !sePulsa(e) || getComputedStyle(e).cursor !== 'pointer' || e.closest(`${DE_VERDAD},[aria-hidden=true],[inert],svg *`) || e.querySelector(DE_VERDAD) || !ve(e)) continue;
    const c = e.getBoundingClientRect(); if (c.width < 8 || c.height < 8 || c.width * c.height > innerWidth * innerHeight * 0.4) continue;
    l.push({ quien: llama(e), html: html(e), sel: camino(e) });
  }
  return l.slice(0, 12);
}
/** Lo que en un móvil se sale por la derecha: lo que asoma sin que asome la caja que lo lleva dentro, que es lo que hay que arreglar. Se mide dos veces, y por unos pocos píxeles no se dice nada. Deja marcado en rojo lo que no se ve. */
export async function sobra(ancho) {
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
