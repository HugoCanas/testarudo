// Los formularios: rellena cada uno como lo haría una persona, lo envía sin dejar que salga nada del navegador y dice si lo que se escribe llega a algún sitio.
import { corta, distinta } from './pantalla.mjs';

/** Lo que pondría una persona, según cómo se llama el campo. Son datos de mentira: el correo es de un dominio reservado para ejemplos, y el DNI y la cuenta son los que salen en todos los ejemplos. */
const SEGUN = [[/e-?mail|correo/i, 'prueba@example.com'], [/tel[eé]?f|m[oó]vil|phone|whatsapp|\btel\b/i, '612345678'], [/(c[oó]digo|cod\.?)[ _-]?postal|\bc\.?p\.?\b|\bzip|post.?code/i, '28001'], [/\b(dni|nif|cif|nie)\b/i, '12345678Z'], [/\biban\b|cuenta bancaria/i, 'ES9121000418450200051332'], [/apellido|last.?name|surname/i, 'Prueba Ejemplo'], [/usuario|user.?name|\bnick|alias/i, 'ana_prueba'], [/empresa|compa[nñ][ií]a|company|organi[sz]a/i, 'Empresa de prueba'], [/asunto|subject|motivo|t[ií]tulo|title/i, 'Prueba'], [/mensaje|comentario|message|comment|consulta|descripci|detalle|nota|notes|observaci|cu[eé]nta/i, 'Esto es una prueba.'], [/nombre|name\b/i, 'Ana'], [/direcci[oó]n|address|calle|street/i, 'Calle Mayor 1'], [/ciudad|localidad|poblaci[oó]n|municipio|provincia|city|town|state/i, 'Madrid'], [/pa[ií]s|country/i, 'España'], [/edad|\bage\b/i, '30'], [/cantidad|personas|comensales|unidades|cu[aá]nt|quantity|people|guests/i, '2'], [/precio|importe|price|presupuesto|budget|amount/i, '10'], [/\burl\b|p[aá]gina web|website|enlace|\blink/i, 'https://example.com'], [/fecha|\bd[ií]a\b|\bdate\b/i, 'FECHA'], [/\bhora\b|\btime\b/i, '12:00']];
/** Los botones que mandan lo escrito. */
export const ENVIA = /env[ií]|mand|a[ñn]ad|agreg|crea|guard|reserv|apunt|suscri|regist|contact|ped(ir|ido)|solicit|calcul|publica|aceptar|send|submit|\badd\b|save|create|\bbook\b|sign.?up|subscribe|\bpost\b|request|join/i;
/** Lo que se dice cuando algo ya se ha enviado, y lo que se dice cuando solo se ha hecho. */
const ENVIADO = /enviad[oa]|hemos recibido|te (contestar|responder|llamar)emos|nos pondremos|en contacto contigo|message (has been )?sent|sent successfully|get back to you|we.ll be in touch|we received/i, HECHO = /graci?as|recibid[oa]|suscrit[oa]|registrad[oa]|confirmad[oa]|thank you|thanks|subscribed|registered|confirmed|received/i;

/** Con qué se rellena un campo: `true` es marcarlo. undefined si es mejor dejarlo. */
export function conQue({ tipo = 'text', nombre = '', auto = '', min = '', max = '', paso = '', corto = 0, largo = Infinity, patron, opciones = [], hace }, hoy = new Date()) {
  const dos = (n) => String(n).padStart(2, '0'), cual = `${nombre} ${auto}`, dentro = (t) => (min && t < min ? min : max && t > max ? max : t), d = new Date(hoy.getTime() + 7 * 864e5), dia = `${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())}`, nacio = /nac(i|er)|birth/i.test(cual);
  if (tipo === 'checkbox') return hace || /acept|acuerdo|privacidad|condiciones|t[eé]rminos|consent|agree|accept|terms|privacy/i.test(nombre) ? true : undefined;
  if (tipo === 'radio') return true;
  if (tipo === 'select') return opciones.find((x) => x)?.toString();
  if (['date', 'month', 'week', 'datetime-local', 'time'].includes(tipo)) { const f = nacio ? '1990-05-15' : dia; return tipo === 'time' ? dentro('12:00') : tipo === 'week' ? undefined : dentro(tipo === 'date' ? f : tipo === 'month' ? f.slice(0, 7) : `${f}T12:00`); }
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
    const nombre = (e) => limpio(e.labels?.[0]?.innerText || e.getAttribute('aria-label') || document.getElementById(e.getAttribute('aria-labelledby') ?? '')?.innerText || e.placeholder || e.name || e.id), campos = [...(f.elements ?? f.querySelectorAll(DE_ESCRIBIR))].filter((e) => e.matches(DE_ESCRIBIR) && ve(e) && !e.disabled && !e.readOnly);
    const l = botones(f), de = l.filter((b) => b.type === 'submit' || b.type === 'image'), b = de.find((b) => manda.test(dice(b))) ?? l.find((b) => manda.test(dice(b))) ?? de.at(-1);
    let titulo = f.getAttribute('aria-label') || f.querySelector('legend,h1,h2,h3,h4')?.innerText; for (let x = f; !titulo && x && x !== document.body; x = x.parentElement) { const h = [...(x.parentElement?.querySelectorAll('h1,h2,h3,h4') ?? [])].filter((h) => h.compareDocumentPosition(f) & Node.DOCUMENT_POSITION_FOLLOWING).at(-1); if (h) titulo = h.innerText; if (x.matches('section,main,article,footer,dialog')) break; }
    return {
      sel: camino(f), titulo: limpio(titulo).slice(0, 60), boton: b && { sel: camino(b), dice: dice(b).slice(0, 60) }, va: f.tagName === 'FORM' ? f.getAttribute('action') ?? '' : undefined, entera: f.tagName === 'FORM' ? f.action?.toString() : '', metodo: (f.method ?? '').toLowerCase(), otro: f.matches('[netlify],[data-netlify]'),
      captcha: !!f.querySelector('[data-sitekey],.g-recaptcha,.h-captcha,.cf-turnstile,iframe[src*=captcha],iframe[src*=turnstile]'), busca: f.matches('[role=search],search *') || campos.some((e) => e.type === 'search') || (campos.length === 1 && /^(q|s|query|search|busca\w*|buscar)$/i.test(campos[0].name || campos[0].id)),
      campos: campos.map((e) => ({ sel: camino(e), tipo: e.tagName === 'SELECT' ? 'select' : e.tagName === 'TEXTAREA' ? 'textarea' : e.type, nombre: nombre(e).slice(0, 80), auto: e.autocomplete || e.name || '', min: e.min, max: e.max, paso: e.step, corto: Math.max(0, e.minLength ?? 0), largo: e.maxLength > 0 ? e.maxLength : undefined, patron: e.pattern || undefined, hace: e.required || e.getAttribute('aria-required') === 'true', grupo: e.type === 'radio' ? e.name : undefined, marcado: e.checked, opciones: e.tagName === 'SELECT' ? [...e.options].filter((o) => !o.disabled && o.value).map((o) => o.value).slice(0, 50) : undefined })),
    };
  }).filter((f) => f.campos.length);
}
/** Los que merece la pena probar. No se tocan los que piden una tarjeta, los que comprueban que eres una persona, los de buscar ni, en una web publicada, los de contraseñas. */
export const probables = (l, { suya } = {}) => l.filter((f) => f.boton && !f.captcha && !f.busca && !f.otro && !/^mailto:/i.test(f.va ?? '') && f.campos.some((c) => ['text', 'email', 'tel', 'textarea', 'url', 'number', 'date'].includes(c.tipo)) && !f.campos.some((c) => /^cc-|card.?num|tarjeta|\bcv[cv]\b/i.test(`${c.auto} ${c.nombre}`) || (!suya && c.tipo === 'password')));

const FOTO = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
/** Rellena el formulario. Devuelve false si se queda algo sin poder rellenar. */
export async function rellena(p, f) {
  const grupos = new Set();
  for (const c of f.campos) {
    const l = p.locator(c.sel).first(), v = conQue(c), op = { timeout: 2000 };
    if (c.tipo === 'file') { if (c.hace) await l.setInputFiles({ name: 'prueba.png', mimeType: 'image/png', buffer: FOTO }, op); continue; }
    if (v === undefined || (c.grupo !== undefined && (grupos.has(c.grupo) || f.campos.some((x) => x.grupo === c.grupo && x.marcado)))) continue;
    if (c.tipo === 'radio' || c.tipo === 'checkbox') { grupos.add(c.grupo); if (!c.marcado) await l.check({ ...op, force: true }); } else if (c.tipo === 'select') await l.selectOption(v, op); else await l.fill(v, op);
  }
  return p.locator(f.sel).first().evaluate((e) => ![...e.querySelectorAll('input,select,textarea')].some((x) => x.willValidate && !x.checkValidity()), undefined, { timeout: 2000 });
}

/** Lo que se cuenta de cada uno, si no va bien. */
export const DICHO = {
  nada: (r, b) => `al pulsar «${b}» no pasa nada${r.consola ? ': lo escrito sale en la consola del navegador y ahí se queda' : ': ni cambia la página ni sale ningún dato'}`, vacia: (r, b) => `al pulsar «${b}» se borra lo escrito, pero no sale ningún dato`,
  recarga: (r, b) => `al pulsar «${b}» solo se vuelve a cargar la página y lo escrito se pierde${r.aLaVista ? ', y se queda a la vista en la dirección' : ''}`, mentira: (r) => `dice «${r.dice}», pero ${r.guardado ? 'no sale del navegador de quien lo escribe' : 'no ha salido ningún dato'}`,
  ejemplo: (r) => `se envía a una dirección de ejemplo, sin cambiar: ${corta(r.a.replace(/^https?:\/\//, ''), 90)}`, noexiste: (r) => `se envía a ${new URL(r.a).pathname}, que no existe`,
};

const MIRONES = /\/_vercel\/|plausible|umami|matomo|posthog|sentry|\/cdn-cgi\/|\/collect\b|\/rum\b/i; // los que cuentan visitas no son a quien se le escribe
/** Rellena ese formulario de una página recién abierta, lo envía y dice qué ha pasado. Desde que se empieza a escribir no sale nada del navegador: se apunta a dónde iba y se para. `cuenta` dice si esa dirección es de las que siguen a la gente. */
export async function envia(contexto, url, f, { cuenta = () => false, estatica, espera = 5000 } = {}) {
  const p = await contexto.newPage(), sale = [], errores = []; let cerrado = false, avisos = '', consola;
  try {
    await p.route('**/*', (r) => { const q = r.request(), u = q.url(); if (!cerrado || !/^https?:/.test(u)) return r.continue(); if (!MIRONES.test(u) && !cuenta(u)) sale.push({ u, metodo: q.method(), va: q.isNavigationRequest() && !q.frame().parentFrame(), lleva: q.postData() ?? '' }); return r.abort('aborted'); });
    await p.routeWebSocket?.(/./, (w) => { const s = w.connectToServer(); w.onMessage((m) => (cerrado ? sale.push({ u: w.url(), metodo: 'WS' }) : s.send(m))); });
    p.on('console', (m) => { if (cerrado && /prueba@example\.com|Esto es una prueba/.test(m.text())) consola = true; });
    p.on('dialog', (d) => { avisos += ` ${d.message()}`; d.accept().catch(() => {}); }); p.on('popup', (o) => { sale.push({ u: o.url(), metodo: 'VENTANA' }); o.close().catch(() => {}); });
    await p.addInitScript(() => { let n = 0; for (const [de, l] of [[Storage.prototype, ['setItem']], [IDBObjectStore.prototype, ['add', 'put']]]) for (const k of l) { const suya = de[k]; de[k] = function (...a) { n++; return suya.apply(this, a); }; } window.vistazoGuarda = () => n; });
    await p.goto(url, { waitUntil: 'load', timeout: 20000 }); await p.waitForLoadState('networkidle', { timeout: 4000 }).catch(() => {});
    cerrado = true; if (!(await rellena(p, f))) return { que: 'no se ha podido rellenar' };
    const boton = p.locator(f.boton.sel).first(); if (!(await boton.isEnabled({ timeout: 1000 }).catch(() => false))) return { que: 'el botón sigue apagado' };
    p.on('pageerror', (e) => { if (!sale.length) errores.push(String(e.message ?? e)); });
    const mira = () => p.evaluate(() => ({ t: document.body.innerText, n: window.vistazoGuarda(), d: location.href, h: [...document.querySelectorAll('input,textarea')].map((e) => e.value).join('|') })), antes = await mira(), llano = (t) => t.replace(/\s+/g, ' ').trim();
    await boton.focus({ timeout: 1000 }).catch(() => {}); await boton.hover({ timeout: 2000 }).catch(() => {}); await p.waitForTimeout(400); const foto = () => p.screenshot({ animations: 'disabled', caret: 'hide' }), sinPulsar = await foto(); // con el ratón ya encima, para que no cuente el cambio de color del botón
    let ya = antes; const nuevo = () => { const viejas = new Set(antes.t.split('\n').map(llano)); return llano(`${ya.t.split('\n').filter((x) => x.trim() && !viejas.has(llano(x))).join(' · ')} ${avisos}`); };
    for (let vez = 0; vez < 2; vez++) {
      await boton.click({ timeout: 2000 }); const desde = Date.now(); let quieto = desde; // si no pasa nada, tres segundos; si algo cambia, hasta que pare
      while (Date.now() - quieto < (ya.t === antes.t ? (vez ? 2000 : 3000) : /…|\.\.\.|enviando|cargando|sending|loading/i.test(nuevo()) ? espera : 1300) && Date.now() - desde < espera * 1.6 && !sale.length && !errores.length) { await p.waitForTimeout(200); const otra = await mira().catch(() => ya); if (otra.t !== ya.t) quieto = Date.now(); ya = otra; }
      if (sale.length || errores.length || avisos || nuevo() || ya.h !== antes.h || ya.d !== antes.d || ya.n > antes.n) break; // si no se ha notado nada, se pulsa otra vez: puede que aún no estuviera lista
    }
    const dice = nuevo(), guardado = ya.n > antes.n, va = sale.find((x) => x.va), aqui = va && new URL(va.u).origin + new URL(va.u).pathname === new URL(url).origin + new URL(url).pathname;
    if (errores.length) return { que: 'error', dice: corta(errores[0], 200) };
    if (sale.some((x) => /(your|tu|my|mi)[_-]?(form|id|clave|key|correo|email)|x{4,}|[{}]|%7B/i.test(new URL(x.u, url).pathname + (x.u.includes('formspree') ? '' : new URL(x.u, url).search)))) return { que: 'ejemplo', a: sale[0].u };
    if (va && aqui && (va.metodo === 'GET' || estatica) && f.campos.some((c) => ['email', 'tel', 'textarea', 'password'].includes(c.tipo) || /correo|mail|mensaje|message/i.test(c.nombre))) return { que: 'recarga', aLaVista: va.metodo === 'GET' && !!new URL(va.u).search };
    if (sale.length) return { que: 'sale', a: sale[0].u, metodo: sale[0].metodo, va: !!va };
    if (ENVIADO.test(dice) || (HECHO.test(dice) && !guardado)) return { que: 'mentira', dice: corta(dice.split(' · ').find((x) => ENVIADO.test(x) || HECHO.test(x)) ?? dice, 90), guardado };
    if (ya.d === antes.d && llano(ya.t) === llano(antes.t) && !guardado && !avisos) {
      if (ya.h !== antes.h) return { que: 'vacia', consola };
      if (distinta(sinPulsar, await foto()) < 0.004) return { que: 'nada', consola };
    }
    return { que: 'cambia', dice: corta(dice, 120), guardado };
  } finally { await p.close().catch(() => {}); }
}
