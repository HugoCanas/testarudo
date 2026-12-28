// Lo que Testarudo oye dentro de una página: cada cosa que hace la persona, dicha con las palabras que ella ve en la pantalla.
// Va suelto, sin pedir nada de fuera, porque se mete tal cual en la ventana de Enseña, en el botón «algo no va» y en la extensión del navegador.

/** Cómo se sabe que algo es de la persona: por cómo se llama la casilla y por lo que pone. */
export function personales() {
  const DE_CAMPO = [['clave', /passw|contrase|\bclave\b|\bpin\b|current-password|new-password/i], ['codigo', /one-time-code|\botp\b|c[oó]digo.*(sms|verifica)|verification.?code/i], ['tarjeta', /cc-|card.?num|n[uú]mero.*tarjeta|\bcvv\b|\bcvc\b|\bcsc\b|caducidad|expir/i], ['iban', /iban|cuenta.*banc|bank.?account/i], ['dni', /\bdni\b|\bnif\b|\bnie\b|pasaporte|passport|national.?id/i], ['correo', /e-?mail|correo/i], ['telefono', /\btel\b|tel[eé]fono|phone|m[oó]vil|mobile/i],
    ['cp', /postal|zip/i], ['direccion', /address|direcci[oó]n|domicilio|street|\bcalle\b/i], ['nacimiento', /bday|nacimiento|birth/i], ['apellidos', /apellido|family-name|last.?name|surname/i], ['usuario', /user.?name|usuario|\blogin\b/i], ['nombre', /given-name|first.?name|full.?name|\bnombre\b(?! del? (?!pila|contacto|titular))|^name$|your.?name/i]];
  const DE_VALOR = [['correo', /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g], ['iban', /\b[A-Z]{2}\d{2}(?: ?[A-Z\d]{4}){3,7}(?: ?[A-Z\d]{1,3})?\b/g], ['tarjeta', /(?<![\d-])(?:\d[ -]?){12,18}\d(?![\d-])/g, (t) => { let s = 0, d = false; for (const c of t.replace(/\D/g, '').split('').reverse()) { let v = +c; if (d && (v *= 2) > 9) v -= 9; s += v; d = !d; } return s % 10 === 0; }],
    ['dni', /\b(?:\d{8}|[XYZ]\d{7})-?[A-HJ-NP-TV-Z]\b/gi, (t) => 'TRWAGMYFPDXBNJZSQVHLCKE'[t.toUpperCase().replace(/^[XYZ]/, (c) => 'XYZ'.indexOf(c)).replace(/\D/g, '') % 23] === t.at(-1).toUpperCase()], ['telefono', /(?<![\d.,-])(?:\+\d{1,3}[ .-]?)?(?:[6789]\d{2}(?:[ .-]?\d{3}){2}|[6789]\d{2}(?:[ .-]?\d{2}){3}|\(\d{3}\) ?\d{3}-\d{4}|\d{3}-\d{3}-\d{4})(?![\d.,-]?\d)/g]];
  return { DE_CAMPO, DE_VALOR };
}

/**
 * Llama a `cuenta` con cada paso: { que: 'paso', accion, en, texto, dato, quien, sel, momento }. `en` es «button "Guardar"», como lo entienden las manos.
 * Lo que es de la persona (su contraseña, su correo, su nombre, su tarjeta…) no se cuenta: en su lugar, `dato` dice qué es.
 * Con `fiate` valen también los toques que no son de una persona: es Testarudo el que repite los pasos. Con `opciones`, cada paso en el que se elige algo dice entre qué se ha elegido.
 * El `momento` lleva cómo estaba la pantalla justo antes: dónde estaba cada cosa y qué trozos conviene tapar en la foto, en tanto por ciento de lo que se ve.
 */
export function oye(cuenta, { mio = 'testarudo-mio', fiate, opciones } = {}) {
  if (window.testarudoOye) return window.testarudoOye;
  const limpia = (t) => (t ?? '').replace(/\s+/g, ' ').trim(), corta = (t, n) => (t.length > n ? `${t.slice(0, n)}…` : t);

  // Cómo se llama cada cosa: igual que lo diría un lector de pantalla, que es como la buscará Testarudo después
  const DE_TIPO = { checkbox: 'checkbox', radio: 'radio', submit: 'button', button: 'button', reset: 'button', image: 'button', file: 'button', search: 'searchbox', number: 'spinbutton', range: 'slider', hidden: '' };
  const rol = (e) => e.getAttribute('role')?.trim().split(/\s+/)[0] || { INPUT: () => (e.list && /^(text|search|email|tel|url)$/.test(e.type) ? 'combobox' : DE_TIPO[e.type] ?? 'textbox'), A: () => (e.hasAttribute('href') ? 'link' : ''), BUTTON: () => 'button', TEXTAREA: () => 'textbox', SELECT: () => (e.multiple || e.size > 1 ? 'listbox' : 'combobox'), OPTION: () => 'option' }[e.tagName]?.() || '';
  const seVe = (e) => e.checkVisibility({ visibilityProperty: true }), POR_DENTRO = new Set(['button', 'link', 'checkbox', 'radio', 'switch', 'tab', 'menuitem', 'menuitemcheckbox', 'menuitemradio', 'option', 'treeitem', 'gridcell', 'cell', 'heading']);
  const pegado = (e, cual) => { const c = getComputedStyle(e, cual).content; return /^"/.test(c) ? c.slice(1, c.indexOf('"', 1)) : ''; };
  function texto(n, raiz, sin) {
    if (n.nodeType === 3) return n.data;
    if (n.nodeType !== 1 || n === sin) return '';
    const s = getComputedStyle(n), junto = s.display === 'inline' || s.display === 'contents', sale = (t) => (junto ? t : ` ${t} `);
    if (!raiz) {
      if (s.display === 'none' || s.visibility === 'hidden' || n.ariaHidden === 'true') return '';
      const suyo = limpia(n.getAttribute('aria-label')); if (suyo) return sale(suyo);
      if (/^(INPUT|TEXTAREA|SELECT|SCRIPT|STYLE)$/.test(n.tagName)) return ''; // lo escrito en una caja no es su nombre, y puede ser de la persona
    }
    if (n.tagName === 'IMG') return sale(n.alt || n.title);
    if (n.tagName === 'svg') return sale(n.querySelector(':scope>title')?.textContent ?? '');
    const dentro = n.shadowRoot ? n.shadowRoot.childNodes : n.tagName === 'SLOT' && n.assignedNodes().length ? n.assignedNodes() : n.childNodes;
    return sale(pegado(n, '::before') + [...dentro].map((x) => texto(x, false, sin)).join('') + pegado(n, '::after'));
  }
  function nombre(e) {
    const de = (e.getAttribute('aria-labelledby') ?? '').split(/\s+/).map((i) => i && e.getRootNode().getElementById?.(i)).filter(Boolean), r = rol(e), boton = e.tagName === 'INPUT' && /^(submit|button|reset|image)$/.test(e.type);
    return limpia(de.map((x) => texto(x, true)).join(' ')) || limpia(e.getAttribute('aria-label')) || limpia([...(e.labels ?? [])].map((l) => texto(l, true, e)).join(' '))
      || (boton && limpia(e.value || e.alt || { submit: 'Submit', reset: 'Reset', image: 'Submit' }[e.type])) || (POR_DENTRO.has(r) && e.tagName !== 'INPUT' && limpia(texto(e, true))) || limpia(e.title) || limpia(e.placeholder ?? e.getAttribute('aria-placeholder'));
  }
  const todos = (raiz = document, l = []) => { for (const e of raiz.querySelectorAll('*')) { l.push(e); if (e.shadowRoot) todos(e.shadowRoot, l); } return l; };
  /** El control, dicho para las manos. Si hay varios que se llaman igual, con su número. */
  function dicho(e) {
    const r = rol(e), n = nombre(e);
    if (!r) return `"${corta(limpia(e.innerText), 80)}"`;
    const iguales = todos().filter((x) => rol(x) === r && seVe(x) && nombre(x) === n);
    return `${r} "${n}"${iguales.length > 1 && iguales.includes(e) ? ` #${iguales.indexOf(e) + 1}` : ''}`;
  }
  /** Otra forma de encontrarlo, por si no tiene nombre: por su sitio en el código. Con `hasta`, contado desde ahí. */
  function camino(e, hasta) {
    const l = [];
    for (let x = e; x && x !== document.documentElement && x !== hasta; x = x.parentElement) {
      if (!hasta && x.id && !/\d{3}|:/.test(x.id) && document.querySelectorAll(`#${CSS.escape(x.id)}`).length === 1) { l.unshift(`#${CSS.escape(x.id)}`); break; }
      const t = x.localName, h = [...(x.parentElement?.children ?? [])].filter((y) => y.localName === t);
      l.unshift(h.length > 1 ? `${t}:nth-of-type(${h.indexOf(x) + 1})` : t);
    }
    return l.join('>');
  }

  // Lo que es de la persona
  const { DE_CAMPO, DE_VALOR } = personales();
  const mios = new Map(); // lo que ha escrito de ella: si vuelve a salir en la pantalla («Gracias, Ana»), se tapa también
  function datoDe(e) {
    if (e.type === 'password') return 'clave';
    if (/^(email)$/.test(e.type)) return 'correo';
    if (e.type === 'tel') return 'telefono';
    if (/^(search|number|range|color|checkbox|radio)$/.test(e.type) || rol(e) === 'searchbox') return undefined;
    const pista = [e.autocomplete, e.name, e.id, nombre(e)].map((x) => limpia(x));
    for (const [d, r] of DE_CAMPO) if (pista.some((x) => r.test(x))) return d;
    const v = limpia(e.value ?? e.innerText);
    return DE_VALOR.find(([, r, vale = () => true]) => v.match(r)?.some(vale))?.[0];
  }
  /** Entre qué se ha elegido: los días libres, las tallas, los productos de una lista. Así otro día se puede elegir otro. `de` es la lista, `cada` lo que hay en ella y `dentro`, el botón de cada ficha. */
  function entre(e) {
    const linea = (x) => corta(limpia(x.getAttribute('aria-label')) || (x.innerText ?? '').split('\n').map(limpia).find((t) => /[\p{L}\d]/u.test(t)) || limpia(x.querySelector('img[alt]')?.alt), 80), DE_ESTADO = /activ|selec|current|check|press|hover|focus|open|disab/i;
    const deAlguien = (t) => DE_VALOR.some(([, r]) => t.match(r)) || [...mios.keys()].some((v) => v.length > 2 && t.includes(v)), da = (l, mas) => { const nombres = [...new Set(l)].filter((t) => t && !deAlguien(t)); return nombres.length > (mas.propuesto ? 0 : mas.pocos ? 1 : 2) && !deAlguien(mas.es) ? { es: mas.es, nombres: nombres.slice(0, 30), ...(mas.grupo && { grupo: corta(mas.grupo, 60) }), ...(mas.de && { de: mas.de, cada: mas.cada, dentro: mas.dentro }) } : undefined; };
    if (e.tagName === 'SELECT') return da([...e.options].filter((o, i) => !o.disabled && (i || (o.value && !/^\W*(el[ií][gj][ea]|selec(ciona|cione|t)|escoge|choose|pick|please)\b/i.test(o.label)))).map((o) => limpia(o.label)), { es: limpia(e.selectedOptions[0]?.label), pocos: true });
    if (e.type === 'radio') { const l = [...e.getRootNode().querySelectorAll('input[type=radio]')].filter((x) => x.name === e.name && x.form === e.form); return da(l.map((x) => nombre(x)), { es: nombre(e), pocos: true, grupo: limpia(e.closest('fieldset')?.querySelector('legend')?.innerText) }); }
    if (e.closest('nav,menu,footer,[role=navigation],[role=menubar],[role=menu],[role=tablist],[role=toolbar]') || e.getRootNode() !== document) return undefined;
    // Varias cosas iguales pueden ser un menú: ahí no se elige entre ellas, cada una hace algo distinto. Se elige si tienen un letrero encima («Cuándo»), si llevan cifras (días, precios, tallas), si se quedan marcadas o si llevan a páginas hermanas
    const deElegir = (toca, l, grupo) => { const van = toca.map((y) => y.closest('a[href]')?.href), hermanas = van.every(Boolean) && new Set(van.map((u) => { const { origin, pathname, search } = new URL(u); return search ? origin + pathname : pathname.split('/').filter(Boolean).length > 1 ? origin + pathname.replace(/[^/]+\/?$/, '') : u; })).size === 1; return !!grupo || l.length > 5 || hermanas || l.filter((y) => /\d/.test(y.innerText)).length * 2 >= l.length || toca.some((y) => y.matches('[aria-pressed],[aria-selected],[aria-checked],[role=option],[role=radio]')); };
    const clases = (x) => [...x.classList].filter((c) => !DE_ESTADO.test(c)).sort().join(' '), titulo = (x) => { const de = limpia(x.getAttribute('aria-label')) || limpia(document.getElementById(x.getAttribute('aria-labelledby') ?? '')?.innerText), p = x.previousElementSibling, t = limpia(p?.innerText); return de || (p && t.length < 50 && !p.matches(TOCA) && !p.querySelector(TOCA) ? t.replace(/\s*:$/, '') : ''); };
    // Lo que propone un buscador al escribir: vale aunque proponga una sola cosa
    const propuesto = (x) => { const t = limpia(x.innerText).toLowerCase(); return escritos.some((c) => { const v = limpia(c.value ?? c.innerText).toLowerCase(); return v.length > 1 && !c.contains(x) && t.includes(v); }); };
    for (let x = e, i = 0; i < 6 && x?.parentElement && x !== document.body; i++, x = x.parentElement) {
      const dentro = x === e ? '' : camino(e, x), tabla = x.matches('td,[role=gridcell]') && x.closest('table,[role=grid]'), de = tabla || x.parentElement, cada = tabla ? x.localName : `:scope>${x.localName}`;
      const l = [...de.querySelectorAll(cada)].filter((y) => seVe(y) && (tabla || clases(y) === clases(x)) && (!dentro || y.querySelector(`:scope>${dentro}`))), n = l.map(linea);
      if (x === e && linea(x) && propuesto(x)) return da(n, { es: linea(x), propuesto: true, de: camino(de), cada, dentro });
      if (l.length > 2 && new Set(n).size > 2 && linea(x)) return deElegir(l.map((y) => (dentro ? y.querySelector(`:scope>${dentro}`) : y)), l, titulo(de)) ? da(n, { es: linea(x), grupo: titulo(de), de: camino(de), cada, dentro }) : undefined;
    }
    return undefined;
  }
  const parte = (c) => { const x = Math.max(0, c.left), y = Math.max(0, c.top), w = Math.min(innerWidth, c.right) - x, h = Math.min(innerHeight, c.bottom) - y; return w > 1 && h > 1 ? [x / innerWidth, y / innerHeight, w / innerWidth, h / innerHeight].map((v) => Math.round(v * 1e4) / 100) : null; };
  /** Los trozos de la pantalla que enseñan algo de alguien: correos, teléfonos, tarjetas, y lo que ha escrito esta persona. */
  function tapa() {
    const salida = [], r = document.createRange(), propio = [...mios].filter(([v]) => v.length > 2).map(([v, d]) => [d, new RegExp(`(?<![\\p{L}\\d])${v.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\p{L}\\d])`, 'giu')]);
    const mira = (t, pon) => { for (const [d, regla, vale = () => true] of [...DE_VALOR, ...propio]) for (const m of t.matchAll(regla)) if (vale(m[0])) pon(d, m.index, m.index + m[0].length); };
    const nodos = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let n, i = 0; (n = nodos.nextNode()) && i < 30000 && salida.length < 60; i++) {
      if (n.data.length < 3 || !/[\d@]/.test(n.data) && !propio.length) continue;
      mira(n.data, (d, a, b) => { r.setStart(n, a); r.setEnd(n, b); for (const c of r.getClientRects()) { const x = parte(c); if (x && seVe(n.parentElement)) salida.push([...x, d]); } });
    }
    for (const e of document.querySelectorAll('input,textarea,select')) {
      if (!seVe(e) || !e.value || /^(password|checkbox|radio|submit|button|reset|hidden|file|range|color)$/.test(e.type)) continue; // la contraseña ya sale con puntos
      const d = datoDe(e), x = d && parte(e.getBoundingClientRect()); if (x) salida.push([...x, d]);
    }
    return salida;
  }

  // Dónde está cada cosa
  const ids = new WeakMap(), hoja = Math.random().toString(36).slice(2, 8); let cuantos = 0;
  const id = (e) => { if (!ids.has(e)) ids.set(e, `${hoja}-${++cuantos}`); return ids.get(e); };
  const caja = (e) => { let c = e.getBoundingClientRect(); if ((c.width < 8 || c.height < 8 || !e.checkVisibility({ opacityProperty: true })) && e.labels?.[0]) c = e.labels[0].getBoundingClientRect(); return parte(c); }; // una casilla dibujada a mano: la de verdad no se ve
  let escritos = []; // las cajas que ha rellenado desde lo último que pulsó
  function momento(e) {
    escritos = escritos.filter((x) => x.isConnected);
    return { t: Date.now(), url: location.href, titulo: document.title, vista: [innerWidth, innerHeight], caja: e ? caja(e) : null, cajas: Object.fromEntries(escritos.map((x) => [id(x), caja(x)])), tapa: tapa() };
  }

  const TOCA = 'a[href],button,summary,input,select,textarea,label,[contenteditable=""],[contenteditable=true],[contenteditable=plaintext-only],[role=button],[role=link],[role=tab],[role=menuitem],[role=menuitemcheckbox],[role=menuitemradio],[role=option],[role=checkbox],[role=radio],[role=switch],[role=treeitem],[role=combobox]';
  const DE_LETRAS = (e) => (e.isContentEditable && !/^(BUTTON|A)$/.test(e.tagName)) || e.matches('textarea,input:not([type=checkbox],[type=radio],[type=submit],[type=button],[type=reset],[type=image],[type=file])');
  const esMia = (ev) => ev.composedPath().some((x) => x.localName === mio);
  /** Lo que ha querido tocar: el control o, si es un trozo cualquiera que hace de botón, todo lo que cambia el ratón a una mano. */
  function tocado(ev) {
    const l = ev.composedPath().filter((x) => x.nodeType === 1), i = l.findIndex((x) => x.matches(TOCA));
    if (i >= 0) return l[i];
    let e; for (const x of l) { if (getComputedStyle(x).cursor !== 'pointer') break; e = x; }
    return e && limpia(l[0].innerText) && limpia(l[0].innerText).length < 80 ? l[0] : e;
  }
  /** Lo que se lee en él en grande: «Pedir cita», aunque debajo ponga «Con tu médico o con enfermería». */
  const letrero = (e) => { const l = (e.innerText ?? '').split('\n').map(limpia).filter((x) => /[\p{L}\d]/u.test(x)); return l.length > 1 && l[0].length > 1 && l[0].length < 80 ? { letrero: l[0] } : {}; };
  const di = (accion, e, m, mas) => { const eran = opciones && ['pulsa', 'doble', 'elige'].includes(accion) && e ? mas?.entre ?? entre(e) : undefined; cuenta({ que: 'paso', accion, en: e && !mas?.en ? dicho(e) : '', quien: e && id(e), sel: e ? camino(e) : '', momento: m, ...(e && !DE_LETRAS(e) && e.tagName !== 'SELECT' && letrero(e)), ...mas, entre: undefined, ...(eran && { entre: eran }) }); };
  const seguro = (f) => (ev) => { if ((!ev.isTrusted && !fiate) || esMia(ev)) return; try { f(ev); } catch (x) { cuenta({ que: 'fallo', dice: String(x?.stack ?? x).slice(0, 300) }); } }; // pase lo que pase, a la página no se le estorba
  const oyen = [], pon = (tipo, f) => { const g = seguro(f); addEventListener(tipo, g, true); oyen.push([tipo, g]); };

  let bajo, intro = 0; // cómo estaba todo al bajar el ratón, y cuándo ha dado a Intro
  // Lo que no parece un botón también puede hacer algo, como un div con su onclick. Se cuenta solo si la página cambia al tocarlo y antes estaba quieta: elegir una palabra no es un paso
  let vigia, quieta = true, ultima = 0, deUna;
  const vigila = (f) => { vigia?.disconnect(); vigia = new MutationObserver(f); vigia.observe(document.documentElement, { subtree: true, childList: true, attributes: true, characterData: true }); };
  function suelto(accion, ev, mas) {
    const e = ev.composedPath()[0], t = limpia(e.innerText); vigia?.disconnect(); if (!quieta || !t || t.length > 80 || e === document.body || e === document.documentElement) return;
    const m = momento(e), mio = { hay: false, di() { mio.hay = false; if (deUna === mio) deUna = undefined; if (accion === 'doble' && Date.now() - ultima < 400) return; ultima = Date.now(); di(accion, e, m, mas); } }; vigila(() => { mio.hay = true; }); deUna = mio;
    setTimeout(() => { if (deUna === mio) { vigia.disconnect(); deUna = undefined; } if (mio.hay) mio.di(); }, 150);
  }
  const pasaPagina = () => { if (deUna?.hay) deUna.di(); deUna = undefined; }; // si ya está con otra cosa, lo que cambie desde ahora no es por aquello
  pon('pagehide', () => deUna?.di()); // al tocarlo se ha ido a otra página
  pon('dblclick', (ev) => { if (!tocado(ev)) suelto('doble', ev); });
  pon('pointerdown', (ev) => { pasaPagina(); const e = tocado(ev); bajo = e && { e, m: momento(e), en: dicho(e.control ?? e), entre: opciones ? entre(e.control ?? e) : undefined }; if (!e) { quieta = true; vigila(() => { quieta = false; }); } }); // el nombre, de antes: al marcar una casilla puede cambiar
  pon('click', (ev) => {
    const e = tocado(ev); if (!e) return suelto('pulsa', ev, { ...(ev.detail > 1 && { otra: true }) });
    if ((e.tagName === 'LABEL' && e.control) || (DE_LETRAS(e) && !e.readOnly) || e.tagName === 'SELECT' || (ev.detail === 0 && Date.now() - intro < 150 && !e.matches(':focus'))) return; // la etiqueta avisa después a su casilla; y dar a Intro en una caja también cuenta como pulsar el botón del formulario
    const m = bajo && (bajo.e === e || bajo.e.contains(e) || bajo.e.control === e) && Date.now() - bajo.m.t < 5000 ? bajo.m : momento(e);
    escritos = [];
    di('pulsa', e, m, { ...(m === bajo?.m && { en: bajo.en, entre: bajo.entre }), ...(ev.detail > 1 && { otra: true }) });
  });
  pon('contextmenu', (ev) => { const e = tocado(ev); if (e) di('menu', e, momento(e)); });
  pon('input', (ev) => {
    const e = ev.composedPath()[0]; if (!e.matches || e.tagName === 'SELECT' || !DE_LETRAS(e)) return;
    const caja = e.isContentEditable ? e.closest('[contenteditable=""],[contenteditable=true],[contenteditable=plaintext-only]') ?? e : e, v = caja.value ?? caja.innerText, dato = datoDe(caja);
    if (dato && !['clave', 'codigo'].includes(dato)) { for (const [k, d] of mios) if (d === dato) mios.delete(k); mios.set(limpia(v), dato); cuenta({ que: 'mio', dato, valor: limpia(v) }); }
    if (!escritos.includes(caja)) escritos.push(caja);
    di('escribe', caja, momento(caja), dato ? { dato } : { texto: v.slice(0, 1000), ...(caja.type === 'range' && { hasta: true }) });
  });
  pon('change', (ev) => {
    const e = ev.composedPath()[0];
    if (e.tagName === 'SELECT') { if (!escritos.includes(e)) escritos.push(e); di('elige', e, momento(e), { texto: [...e.selectedOptions].map((o) => limpia(o.label)).join(', ') }); }
    else if (e.type === 'file') di('sube', e, bajo?.e === e ? bajo.m : momento(e), { archivo: [...e.files].map((f) => f.name).join(', ') });
  });
  pon('keydown', (ev) => {
    const e = ev.composedPath()[0]; pasaPagina(); if (!e.matches || ev.repeat) return;
    const letras = DE_LETRAS(e), tecla = (texto) => { const m = momento(e); escritos = []; di('tecla', e, m, { texto }); };
    if (ev.key === 'Enter' && letras && !ev.isComposing) {
      const larga = e.tagName === 'TEXTAREA' || e.isContentEditable, m = momento(e);
      if (!larga || ev.ctrlKey || ev.metaKey) { intro = Date.now(); escritos = []; di('tecla', e, m, { texto: ev.ctrlKey ? 'Control+Enter' : 'Enter' }); }
      else setTimeout(() => { if (ev.defaultPrevented) { escritos = []; di('tecla', e, m, { texto: 'Enter' }); } }, 0); // en un chat, Intro manda el mensaje; en una nota, solo baja de línea
    } else if (ev.key === 'Escape') tecla('Escape');
    else if (/^Arrow(Up|Down)$/.test(ev.key) && e.tagName !== 'SELECT' && /^(combobox|listbox|option|menu|menuitem|tab)$/.test(rol(e))) tecla(ev.key);
    else if ((ev.ctrlKey || ev.metaKey) && /^[a-z]$/i.test(ev.key) && !/^[acvxzyrtwn]$/i.test(ev.key)) tecla(`Control+${ev.key.toLowerCase()}`);
  });
  let coge;
  pon('dragstart', (ev) => { const e = ev.composedPath().find((x) => x.draggable); coge = e && { e, en: rol(e) ? dicho(e) : `"${corta(limpia(e.innerText), 80)}"`, m: momento(e), sel: camino(e) }; });
  pon('drop', (ev) => { if (!coge) return; const e = ev.composedPath().find((x) => x.nodeType === 1); cuenta({ que: 'paso', accion: 'arrastra', en: coge.en, a: dicho(e), quien: id(coge.e), sel: coge.sel, aSel: camino(e), momento: coge.m }); coge = undefined; });

  return (window.testarudoOye = {
    /** Apunta que aquí se pulsaría, sin pulsarlo. */
    toca: (e) => { const m = momento(e); escritos = []; di('pulsa', e, m); },
    momento: () => momento(), sabe: (l) => l.forEach(([v, d]) => mios.set(v, d)), dicho, nombre, rol, calla: () => { for (const [t, f] of oyen) removeEventListener(t, f, true); delete window.testarudoOye; },
    /** Lo que se lee ahora en grande, con los avisos lo primero: sirve para saber si otro día acaba en el mismo sitio. */
    titulares: () => [...new Set(todos().filter((e) => (/^H[1-3]$/.test(e.tagName) || /^(alert|status|heading)$/.test(e.getAttribute('role') ?? '')) && seVe(e) && !e.closest(mio)).sort((a, b) => /^(alert|status)$/.test(b.getAttribute('role') ?? '') - /^(alert|status)$/.test(a.getAttribute('role') ?? '')).map((e) => corta(limpia(e.innerText), 120)).filter(Boolean))].slice(0, 8),
  });
}

/** Todo lo que hace falta para oír, como texto: es lo que se mete en una página, y se llama igual que `oye`. */
export const OYE = `((...x) => { ${personales}\nreturn (${oye})(...x); })`;

/** Una dirección, sin lo que pueda ser de alguien: su correo, o el código con el que ha entrado. */
export const sinSuyo = (u) => { const x = new URL(u, location.href); for (const [k, v] of [...x.searchParams]) if (/token|key|pass|auth|sess|code|sig|mail|tel|user|name/i.test(k) || /@/.test(v) || v.length > 40) x.searchParams.delete(k); if (!/^#[!/]?[\w\-/.]{0,60}$/.test(x.hash)) x.hash = ''; x.username = x.password = ''; return x.href; };
/** Llama a `cuenta` con lo que falla por dentro: { que: 'error', dice, sitio }, { que: 'falla', metodo, donde, da } y, si la página manda algo, { que: 'envia' }. Tiene que ir en el mismo mundo que el código de la página. */
export function oyeErrores(cuenta, sinSuyo) {
  const corto = (u) => { const x = new URL(sinSuyo(u)); return x.origin === location.origin ? x.pathname + x.search : x.href; }, falla = (dice, sitio) => cuenta({ que: 'error', dice: String(dice).slice(0, 300), ...(sitio && { sitio }) }), mal = (metodo, donde, da) => cuenta({ que: 'falla', metodo: metodo.toUpperCase(), donde: corto(donde), da });
  const manda = (metodo, donde) => { if (!/^(GET|HEAD|OPTIONS)$/i.test(metodo) && new URL(donde, location.href).origin !== 'null') cuenta({ que: 'envia' }); };
  addEventListener('error', (ev) => { const e = ev.target; if (e && e !== window && (e.src || e.href)) return mal('GET', e.src || e.href, 0); if (ev.message && !/ResizeObserver loop|^Script error/.test(ev.message)) falla(ev.message.replace(/^Uncaught /, ''), ev.filename && `${corto(ev.filename)}:${ev.lineno}:${ev.colno}`); }, true);
  addEventListener('unhandledrejection', (ev) => falla(ev.reason?.message ?? ev.reason, /(?:https?:\/\/[^\s)]+?):(\d+):(\d+)/.exec(ev.reason?.stack ?? '')?.[0].replace(location.origin, '')));
  const pide = window.fetch, abre = XMLHttpRequest.prototype.open;
  if (pide) window.fetch = function (q, mas) { const metodo = mas?.method ?? q?.method ?? 'GET', donde = String(q?.url ?? q), r = pide.apply(this, arguments); manda(metodo, donde); r.then((x) => { if (x.status >= 400) mal(metodo, donde, x.status); }, (e) => { if (e?.name !== 'AbortError') mal(metodo, donde, 0); }); return r; };
  XMLHttpRequest.prototype.open = function (metodo, donde) { this.addEventListener('loadstart', () => manda(metodo, donde)); this.addEventListener('loadend', () => { if (this.status >= 400) mal(metodo, donde, this.status); }); this.addEventListener('error', () => mal(metodo, donde, 0)); return abre.apply(this, arguments); };
  addEventListener('submit', (ev) => { if (ev.target.method === 'post') setTimeout(() => { if (!ev.defaultPrevented) manda('POST', ev.target.action); }, 0); }, true);
  return { pide };
}
