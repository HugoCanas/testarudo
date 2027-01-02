// Los formularios: rellena cada uno como lo haría una persona, lo envía sin dejar que salga nada del navegador y dice si lo que se escribe llega a algún sitio.
import { conQue, ENVIA, losQueHay } from './casillas.mjs';
import { corta, distinta } from './pantalla.mjs';

export { conQue, ENVIA, losQueHay };

/** Lo que se dice cuando algo ya se ha enviado, y lo que se dice cuando solo se ha hecho. */
const ENVIADO = /enviad[oa]|hemos recibido|te (contestar|responder|llamar)emos|nos pondremos|en contacto contigo|message (has been )?sent|sent successfully|get back to you|we.ll be in touch|we received/i, HECHO = /graci?as|recibid[oa]|suscrit[oa]|registrad[oa]|confirmad[oa]|thank you|thanks|subscribed|registered|confirmed|received/i;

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
export const DICHO = (di) => ({
  nada: (r, b) => (r.consola ? di`al pulsar «${b}» no pasa nada: lo escrito sale en la consola del navegador y ahí se queda` : di`al pulsar «${b}» no pasa nada: ni cambia la página ni sale ningún dato`), vacia: (r, b) => di`al pulsar «${b}» se borra lo escrito, pero no sale ningún dato`,
  recarga: (r, b) => (r.aLaVista ? di`al pulsar «${b}» solo se vuelve a cargar la página y lo escrito se pierde, y se queda a la vista en la dirección` : di`al pulsar «${b}» solo se vuelve a cargar la página y lo escrito se pierde`), mentira: (r) => (r.guardado ? di`dice «${r.dice}», pero no sale del navegador de quien lo escribe` : di`dice «${r.dice}», pero no ha salido ningún dato`),
  ejemplo: (r) => di`se envía a una dirección de ejemplo, sin cambiar: ${corta(r.a.replace(/^https?:\/\//, ''), 90)}`, noexiste: (r) => di`se envía a ${new URL(r.a).pathname}, que no existe`,
});

const deArriba = (q) => { try { return !q.frame().parentFrame(); } catch { return true; } }; // no lo es la de un recuadro; la de una pestaña que se está abriendo aún no tiene página
const MIRONES = /\/_vercel\/|plausible|umami|matomo|posthog|sentry|\/cdn-cgi\/|\/collect\b|\/rum\b/i; // los que cuentan visitas no son a quien se le escribe
/** Rellena ese formulario de una página recién abierta, lo envía y dice qué ha pasado. Desde que se empieza a escribir no sale nada del navegador: se apunta a dónde iba y se para. `nuevo` da un contexto solo para esto, que se cierra al acabar: lo que se pone en una página no vale para la primera petición de las pestañas que abra, y un formulario con target="_blank" se enviaba de verdad. `cuenta` dice si esa dirección es de las que siguen a la gente. */
export async function envia(nuevo, url, f, { cuenta = () => false, estatica, espera = 5000 } = {}) {
  const contexto = await nuevo(), sale = [], errores = []; let cerrado = false, avisos = '', consola;
  try {
    await contexto.route('**/*', (r) => { const q = r.request(), u = q.url(); if (!cerrado || !/^https?:/.test(u)) return r.continue(); if (!MIRONES.test(u) && !cuenta(u)) sale.push({ u, metodo: q.method(), va: q.isNavigationRequest() && deArriba(q), lleva: q.postData() ?? '' }); return r.abort('aborted'); });
    await contexto.routeWebSocket?.(/./, (w) => { const s = w.connectToServer(); w.onMessage((m) => (cerrado ? sale.push({ u: w.url(), metodo: 'WS' }) : s.send(m))); });
    const p = await contexto.newPage(); p.on('console', (m) => { if (cerrado && /prueba@example\.com|Esto es una prueba/.test(m.text())) consola = true; });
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
  } finally { await contexto.close().catch(() => {}); }
}
