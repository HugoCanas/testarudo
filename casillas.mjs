// Las casillas de una página: cuáles hay y con qué se rellena cada una. No pide nada de fuera, porque también lo usa la extensión del navegador.

/** Lo que pondría una persona, según cómo se llama el campo. Son datos de mentira: el correo es de un dominio reservado para ejemplos, y el DNI, la cuenta y la tarjeta son los que salen en todos los ejemplos. */
const SEGUN = [[/cc-number|card.?num|n[uú]mero.*tarjeta/i, '4242 4242 4242 4242'], [/cc-exp\b|caducidad|expir/i, '12/34'], [/cc-csc|\bcv[cv]\b|\bcsc\b/i, '123'], [/e-?mail|correo/i, 'prueba@example.com'], [/tel[eé]?f|m[oó]vil|phone|whatsapp|\btel\b/i, '612345678'], [/(c[oó]digo|cod\.?)[ _-]?postal|\bc\.?p\.?\b|\bzip|post.?code/i, '28001'], [/\b(dni|nif|cif|nie)\b/i, '12345678Z'], [/\biban\b|cuenta bancaria/i, 'ES9121000418450200051332'], [/apellido|last.?name|surname/i, 'Prueba Ejemplo'], [/usuario|user.?name|\bnick|alias/i, 'ana_prueba'], [/empresa|compa[nñ][ií]a|company|organi[sz]a/i, 'Empresa de prueba'], [/asunto|subject|motivo|t[ií]tulo|title/i, 'Prueba'], [/mensaje|comentario|message|comment|consulta|descripci|detalle|nota|notes|observaci|cu[eé]nta/i, 'Esto es una prueba.'], [/nombre|name\b/i, 'Ana'], [/direcci[oó]n|address|calle|street/i, 'Calle Mayor 1'], [/ciudad|localidad|poblaci[oó]n|municipio|provincia|city|town|state/i, 'Madrid'], [/pa[ií]s|country/i, 'España'], [/edad|\bage\b/i, '30'], [/cantidad|personas|comensales|unidades|cu[aá]nt|quantity|people|guests/i, '2'], [/precio|importe|price|presupuesto|budget|amount/i, '10'], [/\burl\b|p[aá]gina web|website|enlace|\blink/i, 'https://example.com'], [/fecha|\bd[ií]a\b|\bdate\b/i, 'FECHA'], [/\bhora\b|\btime\b/i, '12:00']];
/** Los botones que mandan lo escrito. */
export const ENVIA = /env[ií]|mand|a[ñn]ad|agreg|crea|guard|reserv|apunt|suscri|regist|contact|ped(ir|ido)|solicit|calcul|publica|aceptar|send|submit|\badd\b|save|create|\bbook\b|sign.?up|subscribe|\bpost\b|request|join/i;

/** Para ver qué aguanta cada casilla: textos muy largos, o con todo lo que suele romper algo. */
const PEORES = {
  largo: { text: 'María de las Mercedes Fernández de Córdoba y Rodríguez-Villanueva de la Santísima Trinidad', email: 'una.direccion.larguisima.para.ver.si.cabe.en.la.casilla@un-dominio-tambien-muy-largo.example.com', tel: '+34 612 345 678 ext. 12345', url: `https://example.com/${'una-direccion-muy-larga/'.repeat(6)}`, number: '999999999' },
  raro: { text: 'O\'Donnell & Núñez "Ñandú" <b>¿qué?</b> 你好 😀', email: 'ana+prueba_1@example.co.uk', tel: '+34 (612) 34-56-78', url: 'https://example.com/?a=1&b=%C3%B1#fin', number: '-1' },
};
/** Con qué se rellena un campo: `true` es marcarlo. undefined si es mejor dejarlo. Con `modo` 'largo' o 'raro', con lo que peor sienta. */
export function conQue({ tipo = 'text', nombre = '', auto = '', min = '', max = '', paso = '', corto = 0, largo = Infinity, patron, opciones = [], hace }, hoy = new Date(), modo = '') {
  const dos = (n) => String(n).padStart(2, '0'), cual = `${nombre} ${auto}`, dentro = (t) => (min && t < min ? min : max && t > max ? max : t), d = new Date(hoy.getTime() + 7 * 864e5), dia = `${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())}`, nacio = /nac(i|er)|birth/i.test(cual);
  if (tipo === 'checkbox') return hace || /acept|acuerdo|privacidad|condiciones|t[eé]rminos|consent|agree|accept|terms|privacy/i.test(nombre) ? true : undefined;
  if (tipo === 'radio') return true;
  if (tipo === 'select') return opciones.find((x) => x)?.toString();
  if (['date', 'month', 'week', 'datetime-local', 'time'].includes(tipo)) { const f = nacio ? '1990-05-15' : dia; return tipo === 'time' ? dentro('12:00') : tipo === 'week' ? undefined : dentro(tipo === 'date' ? f : tipo === 'month' ? f.slice(0, 7) : `${f}T12:00`); }
  const peor = !patron && PEORES[modo]?.[tipo === 'textarea' || tipo === 'search' ? 'text' : tipo]; if (peor) return tipo === 'number' ? (modo === 'largo' ? max : min) || peor : (tipo === 'textarea' && modo === 'largo' ? Array(15).fill(peor).join('. ') : peor).slice(0, largo);
  if (['number', 'range'].includes(tipo)) { const [a, b, p] = [min, max, paso].map(Number), base = Number(SEGUN.find(([r, v]) => r.test(cual) && /^\d+$/.test(v) && v.length < 4)?.[1] ?? 2); let n = min !== '' && base < a ? a : max !== '' && base > b ? b : base; if (p > 0 && min !== '') n = a + Math.ceil((n - a) / p) * p; return String(n); }
  if (tipo === 'color') return '#336699'; if (tipo === 'password') return 'Prueba-1234'.padEnd(corto, 'x').slice(0, largo);
  let t = { email: 'prueba@example.com', tel: '612345678', url: 'https://example.com' }[tipo] ?? SEGUN.find(([r]) => r.test(cual))?.[1] ?? 'Esto es una prueba'; if (t === 'FECHA') t = nacio ? '15/05/1990' : dia.split('-').reverse().join('/');
  if (patron) { let r; try { r = new RegExp(`^(?:${patron})$`, 'v'); } catch { return t; } t = [t, ...['612345678', '+34612345678', '612 345 678', '12345678Z', '28001', '1234BCD', '1234 BCD', 'ABC123', 'ABC', 'abc', 'Ana', '1', '10', '123', '1234', '12345', '123456', '1234567890', '15/05/2030', '2030-05-15', '12:00']].find((x) => r.test(x)); if (!t) return undefined; }
  while (t.length < corto) t += ` ${t}`; return t.slice(0, largo);
}

/** Va dentro de la página: qué formularios hay y qué campos se ven en cada uno. Vale también lo que hace de formulario sin serlo: unas casillas con su botón de enviar. */
export function losQueHay(ENVIA) {
  const ve = (e) => e.checkVisibility({ visibilityProperty: true, opacityProperty: true }) && e.getBoundingClientRect().width > 1, manda = new RegExp(ENVIA, 'i'), limpio = (t) => (t ?? '').replace(/\p{Co}/gu, '').replace(/\s+/g, ' ').trim(), { camino } = window.vistazo;
  const DE_ESCRIBIR = 'input:not([type=hidden],[type=button],[type=submit],[type=reset],[type=image]),textarea,select', botones = (f) => [...f.querySelectorAll('button,input[type=submit],input[type=image],[role=button]')].filter((b) => ve(b) && (b.form ?? f) === (f.tagName === 'FORM' ? f : b.form ?? f)), dice = (b) => limpio(b.innerText || b.value || b.getAttribute('aria-label') || b.title);
  const cajas = new Set(document.querySelectorAll('form'));
  for (const e of document.querySelectorAll(DE_ESCRIBIR)) if (!e.form && ve(e)) { let x = e.parentElement; while (x && x !== document.body && !botones(x).some((b) => manda.test(dice(b)))) x = x.parentElement; if (x && x !== document.body && !x.querySelector('form') && ![...cajas].some((c) => c.contains(x))) { for (const c of cajas) if (x.contains(c)) cajas.delete(c); cajas.add(x); } }
  return [...cajas].filter(ve).map((f) => {
    const rotulo = (l) => { if (!l?.querySelector('select,textarea')) return l?.innerText; const x = l.cloneNode(true); for (const s of x.querySelectorAll('select,textarea,script,style')) s.remove(); return x.textContent; }; // una lista dentro de su etiqueta no es parte del nombre
    const nombre = (e) => limpio(rotulo(e.labels?.[0]) || e.getAttribute('aria-label') || document.getElementById(e.getAttribute('aria-labelledby') ?? '')?.innerText || e.placeholder || e.name || e.id), campos = [...(f.elements ?? f.querySelectorAll(DE_ESCRIBIR))].filter((e) => e.matches(DE_ESCRIBIR) && ve(e) && !e.disabled && !e.readOnly);
    const lista = (e) => (e.tagName === 'SELECT' ? [...e.options].filter((o) => !o.disabled && o.value).slice(0, 50) : undefined);
    const l = botones(f), de = l.filter((b) => b.type === 'submit' || b.type === 'image'), b = de.find((b) => manda.test(dice(b))) ?? l.find((b) => manda.test(dice(b))) ?? de.at(-1);
    let titulo = f.getAttribute('aria-label') || f.querySelector('legend,h1,h2,h3,h4')?.innerText; for (let x = f; !titulo && x && x !== document.body; x = x.parentElement) { const h = [...(x.parentElement?.querySelectorAll('h1,h2,h3,h4') ?? [])].filter((h) => h.compareDocumentPosition(f) & Node.DOCUMENT_POSITION_FOLLOWING).at(-1); if (h) titulo = h.innerText; if (x.matches('section,main,article,footer,dialog')) break; }
    return {
      sel: camino(f), titulo: limpio(titulo).slice(0, 60), boton: b && { sel: camino(b), dice: dice(b).slice(0, 60) }, va: f.tagName === 'FORM' ? f.getAttribute('action') ?? '' : undefined, entera: f.tagName === 'FORM' ? f.action?.toString() : '', metodo: (f.method ?? '').toLowerCase(), otro: f.matches('[netlify],[data-netlify]'),
      captcha: !!f.querySelector('[data-sitekey],.g-recaptcha,.h-captcha,.cf-turnstile,iframe[src*=captcha],iframe[src*=turnstile]'), busca: f.matches('[role=search],search *') || campos.some((e) => e.type === 'search') || (campos.length === 1 && /^(q|s|query|search|busca\w*|buscar)$/i.test(campos[0].name || campos[0].id)),
      campos: campos.map((e) => ({ sel: camino(e), tipo: e.tagName === 'SELECT' ? 'select' : e.tagName === 'TEXTAREA' ? 'textarea' : e.type, nombre: nombre(e).slice(0, 80), auto: e.autocomplete || e.name || '', llave: e.name || undefined, min: e.min, max: e.max, paso: e.step, corto: Math.max(0, e.minLength ?? 0), largo: e.maxLength > 0 ? e.maxLength : undefined, patron: e.pattern || undefined, hace: e.required || e.getAttribute('aria-required') === 'true', grupo: e.type === 'radio' ? e.name : undefined, marcado: e.checked, rotulo: e.type === 'radio' ? limpio(e.closest('fieldset')?.querySelector('legend')?.innerText || e.closest('[role=radiogroup]')?.getAttribute('aria-label')).slice(0, 80) : undefined, opciones: lista(e)?.map((o) => o.value), rotulos: lista(e)?.map((o) => limpio(o.label || o.text)) })),
    };
  }).filter((f) => f.campos.length);
}

/** Va dentro de la página: pone cada valor en su casilla ([[dónde, valor]]) como si se escribiera, y dice en cuántas ha podido. Con `true` la marca. */
export function pon(valores) {
  let n = 0; window.testarudoMal = []; const avisa = (e, l) => { for (const x of l) e.dispatchEvent(new Event(x, { bubbles: true })); };
  for (const [sel, v] of valores) {
    const e = document.querySelector(sel); if (!e) continue; e.focus({ preventScroll: true });
    if (v === true) { if (!e.checked) e.click(); n++; continue; }
    // React y otros vigilan el valor a su manera: se pone con lo del propio navegador, que es lo que ellos escuchan
    Object.getOwnPropertyDescriptor(Object.getPrototypeOf(e), 'value').set.call(e, v); avisa(e, ['input', 'change']); e.blur(); if (e.value) n++; else window.testarudoMal.push(sel);
  }
  return n;
}
/** Va dentro de la página: las deja como estaban al abrirla. */
export const vacia = (sel) => { for (const s of sel) { const e = document.querySelector(s); if (!e) continue; if (['checkbox', 'radio'].includes(e.type)) { if (e.checked !== e.defaultChecked) { e.checked = e.defaultChecked; e.dispatchEvent(new Event('change', { bubbles: true })); } continue; } const v = e.tagName === 'SELECT' ? ([...e.options].find((o) => o.defaultSelected) ?? e.options[0])?.value ?? '' : e.defaultValue; Object.getOwnPropertyDescriptor(Object.getPrototypeOf(e), 'value').set.call(e, v); for (const x of ['input', 'change']) e.dispatchEvent(new Event(x, { bubbles: true })); } };
