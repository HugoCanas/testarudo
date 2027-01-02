// Vistazo: mira una web entera en un minuto y dice lo que está roto, con una foto de cada cosa. Sin IA, sin tarjeta gráfica y en cualquier ordenador.
// node vistazo.mjs mi-web.com [--pulsa] [--paginas=15] [--exige]   ·   node vistazo.mjs CARPETA
import { lookup } from 'node:dns/promises';
import { existsSync, readdirSync, readFileSync, realpathSync } from 'node:fs';
import { appendFile, mkdir, readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { abreFuera, aparte, guardaEn, hoy, lanza, lanzaDeFuera, pide, tira } from './ajustes.mjs';
import { secretos } from './codigo.mjs';
import { ayudas, falsos, recoge, sobra } from './dentro.mjs';
import { claveDe, deCasa, direccionDe, esDireccion } from './direcciones.mjs';
import { DICHO, ENVIA, envia, losQueHay, probables } from './formularios.mjs';
import { di, enDos, IDIOMA, LENGUA, LENGUA_WEB } from './idioma.mjs';
import { cuantos, MIRADO, pintaVistazo, seguro } from './informe.mjs';
import { deAxe, deLoLeido, deSiMisma, NO_TOCAR, nombra, sinTitulo, vetos } from './juzga.mjs';
import { prepara } from './manos-web.mjs';
import { corta, sinCifras } from './pantalla.mjs';
import { conHerramienta, noLee, ofrecidas, paraOfrecer, queOfrece, quienEntra } from './paraia.mjs';
import { cuaderno, web } from './testarudo.mjs';

export { claveDe, deCasa, direccionDe, esDireccion, vetos };

const TOPE = 15, MOVIL = 390, FOTOS = 3; // páginas que se abren, ancho del móvil y fotos de cada clase de fallo
const INOCENTES = /ResizeObserver loop|play\(\)|AbortError|NotAllowedError|^Script error/; // salen en webs que van bien, y quien las usa no nota nada
/** A quién se le cuenta que alguien ha entrado, por la dirección a la que se avisa. Con gcs=G100 Google dice que la persona todavía no ha dicho que sí, y no la sigue. */
const AVISADOS = [['Google Analytics', /(google-analytics|analytics\.google)\.com\/([gjr]\/)?collect\b(?!.*gcs=G100)/], ['Google Ads', /(doubleclick\.net|googleadservices\.com|googlesyndication\.com)\//], ['Facebook', /facebook\.com\/tr\b/], ['TikTok', /analytics\.tiktok\.com/], ['Microsoft Clarity', /clarity\.ms/], ['Hotjar', /hotjar\.(com|io)/], ['LinkedIn', /px\.ads\.linkedin\.com|snap\.licdn\.com/], ['X (Twitter)', /ads-twitter\.com|analytics\.twitter\.com|t\.co\/i\/adsct/], ['Bing', /bat\.bing\.com/], ['Yandex', /mc\.yandex\./], ['Pinterest', /ct\.pinterest\.com/], ['Criteo', /criteo\.(com|net)/], ['Segment', /api\.segment\.(io|com)/], ['Mixpanel', /mixpanel\.com/], ['FullStory', /fullstory\.com/], ['Amplitude', /amplitude\.com/]];
/** A qué empresa avisa esa petición, si avisa a alguna. */
export const aQuien = (u) => AVISADOS.find(([, r]) => r.test(u))?.[0];
const NO_ESTA = /\b404\b|not found|no encontrad|no existe/i, NO_ENTRA = /just a moment|attention required|access denied|un momento…|verify you are human|captcha/i;
const coma = (n) => String(n).replace('.', di`,`), decimal = (n) => n.toLocaleString(LENGUA, { maximumFractionDigits: 1 });
const sinAlmohadilla = (u) => { const x = new URL(u); if (!x.hash.startsWith('#/')) x.hash = ''; return x.href; }, sinIndice = (u) => sinAlmohadilla(u).replace(/\/index\.html?$/i, '/');
const DE_ROL = { button: ['el botón', 'un botón sin texto'], link: ['el enlace', 'un enlace sin texto'], tab: ['la pestaña', 'una pestaña sin texto'], switch: ['el interruptor', 'un interruptor sin nombre'], checkbox: ['la casilla', 'una casilla sin nombre'] };
/** Si en esa carpeta hay una web de varias páginas, y no una app que las pinta todas desde la misma. */
export const sonVarias = (raiz) => readdirSync(raiz, { recursive: true }).filter((f) => /\.html?$/i.test(f) && !/(^|[\\/])(404|200|offline)\.html?$/i.test(f)).length > 1;

/** axe-core es la librería libre con la que se mira si una web la puede usar todo el mundo. Si no está instalada, se mira todo lo demás. */
const AXE = (() => { for (const r of [createRequire(import.meta.url), pide]) { try { return [readFileSync(r.resolve('axe-core/axe.min.js'), 'utf8'), JSON.parse(readFileSync(r.resolve('axe-core/locales/es.json'), 'utf8'))]; } catch { /* se busca en el otro sitio */ } } })();

/** Si es verdad que ese control no va bien, visto otra vez en su sitio: no cuenta el que está apagado a propósito, el que no se ve por estar en un menú plegado, el que lleva a la página en la que ya estás, ni el que solo estaba tapado de paso. */
async function esVerdad(e, tipo) {
  e.scrollIntoView({ block: 'center', behavior: 'instant' });
  if (getComputedStyle(e).pointerEvents === 'none' || e.closest('[aria-disabled="true"],.disabled')) return false;
  if (tipo === 'nada' && e.href && !new URL(e.href).hash && new URL(e.href).pathname === location.pathname) return false;
  if (!(await new Promise((ok) => { new IntersectionObserver(([x]) => ok(x.intersectionRatio > 0.3)).observe(e); }))) return false;
  const c = e.getBoundingClientRect(), encima = document.elementFromPoint(c.x + c.width / 2, c.y + c.height / 2);
  return tipo !== 'tapado' || (!!encima && !e.contains(encima) && !encima.contains(e));
}

/** Para saber si algo ya salía la otra vez. Las cifras no cuentan: «sobran 12 px» y «sobran 14 px» son lo mismo. Lo que dice axe-core lo dice él, en su idioma: ahí vale el nombre de su regla. */
const quees = (x) => [x.tipo, x.tipo === 'foco' ? '' : x.quien ?? '', x.tipo === 'foco' ? '' : x.tipo === 'accesible' ? x.regla ?? '' : sinCifras(x.dice ?? '').replace(/#([.,]#)+/g, '#'), x.pagina].join('|');
/** Marca lo que es nuevo desde la otra vez y devuelve lo que ya no sale. Solo se compara lo que se miró las dos veces. La otra vez se pudo guardar en el otro idioma: cada cosa se busca como se dice en los dos, con `enOtro`. */
export function compara(antes, { salen, paginas, pulsados, conAxe }, enOtro = (x) => x) {
  const AL_PULSAR = ['nada', 'pulsar', 'tapado'], DE_AXE = ['contraste', 'oscuro', 'dedo', 'alt', 'nombre', 'accesible', 'zoom', 'lengua'], igual = (t) => antes.tipos.includes(t) && (!AL_PULSAR.includes(t) || (antes.pulsados && pulsados)) && (!DE_AXE.includes(t) || (antes.conAxe && conAxe)), sinRegla = antes.salen.some((x) => x.tipo === 'accesible' && !x.regla), es = (x) => quees(sinRegla ? { ...x, regla: '' } : x), enLosDos = (x) => [es(x), es({ ...x, quien: enOtro(x.quien), dice: enOtro(x.dice) })], ya = new Set(antes.salen.map(es)), ahora = new Set(salen.flatMap(enLosDos)), deEste = (x) => (antes.idioma && antes.idioma !== IDIOMA && x.otro) || x, [vistas, estaban] = [paginas, antes.paginas].map((l) => new Set(l.map((x) => x.pagina)));
  for (const x of salen) if (igual(x.tipo) && estaban.has(x.pagina) && !enLosDos(x).some((k) => ya.has(k))) x.nuevo = true;
  return { cuando: antes.acaba, arreglado: [...new Map(antes.salen.filter((x) => igual(x.tipo) && vistas.has(x.pagina) && !ahora.has(es(x))).map((x) => [es(x), { tipo: x.tipo, quien: deEste(x).quien, dice: deEste(x).dice, pagina: x.pagina }])).values()] };
}

/** Mira la web de `donde` y deja en `destino` una página que lo cuenta. Con `pulsa` toca también cada botón. Si no es una `copia` hecha para esto, no envía nada ni sigue los enlaces al pulsarlos: podría haber datos de verdad detrás. `varias` dice que es una carpeta con varias páginas, y no una app que las pinta todas desde la misma. Con `publica` hace como si no estuviera en este ordenador. `antes` es lo que dejó guardado la otra vez, para decir qué ha cambiado. Si se corta con `senal`, cierra sus navegadores y no pide nada más. */
export async function vistazo({ donde, nombre, destino, pulsa, copia, varias, publica, antes, carpeta, avisado = aQuien, avisa = console.log, tope = TOPE, plazo = 45000, senal }) {
  const { di, enOtro } = enDos(), t0 = Date.now(), salen = [], paginas = [], enlaces = new Map(), pesos = new Map(), codigos = new Map(), fotos = {}, retratos = new Set(), fallan = new Map(), noLlegan = new Set(), formularios = new Map(), paraIa = { herramientas: [], formularios: [] }; // los del pie salen en todas las páginas: basta con probarlos una vez
  let inicio = new URL(donde).href, casa, casera;
  const corto = (u) => { const x = new URL(u, inicio); if (x.origin !== casa) return corta(x.href, 90); try { return decodeURIComponent(x.pathname + x.search + (x.hash.startsWith('#/') ? x.hash : '')); } catch { return x.pathname; } }, sale = (tipo, x) => { salen.push({ tipo, ...x, ...(x.quien && { quien: nombra(x.quien, di) }) }); return salen.at(-1); }, noVa = (texto) => Object.assign(new Error(texto), { portada: true });
  const claves = (texto, pagina) => { for (const x of secretos(texto)) sale('clave', { pagina, dice: di`Una clave ${di(x.de)} (${x.clave.slice(0, 6)}…)` }); };
  await mkdir(destino, { recursive: true });
  const siguen = () => { if (senal?.aborted) throw new Error(di`Parado.`); }; siguen();
  const nav = await (deCasa(inicio) ? lanza : lanzaDeFuera)({ args: ['--disable-lcd-text'] }), abiertos = new Set([nav]), cierraTodo = () => { for (const n of abiertos) n.close().catch(() => {}); }, comun = { locale: LENGUA_WEB, reducedMotion: 'reduce', serviceWorkers: 'block' };
  senal?.addEventListener('abort', cierraTodo, { once: true });
  try {
    siguen(); const [pc, movil] = await Promise.all([nav.newContext({ ...comun, viewport: { width: 1280, height: 800 } }), nav.newContext({ ...comun, viewport: { width: MOVIL, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 })]), api = pc.request;
    await Promise.all([pc, movil].flatMap((c) => [c.addInitScript(ayudas), c.addInitScript(ofrecidas)]));
    inicio = await api.get(inicio, { timeout: 15000 }).then((r) => (r.ok() ? r.url() : inicio), () => inicio); // mi-web.com suele llevar a www.mi-web.com
    casa = new URL(inicio).origin; casera = !publica && deCasa(inicio);
    const robots = await api.get(`${casa}/robots.txt`, { timeout: 8000 }).then((r) => (r.ok() && /text\/plain/.test(r.headers()['content-type'] ?? '') ? r.text() : ''), () => ''), vetada = casera ? () => false : vetos(robots);
    /** Cómo se ve sin encender los programas de la página, que es lo que le llega a casi todas las IA. */
    const sinProgramas = async (url, archivo) => { const c = await nav.newContext({ ...comun, viewport: { width: 1280, height: 800 }, javaScriptEnabled: false }); try { const p = await c.newPage(); await p.goto(url, { waitUntil: 'load', timeout: 15000 }); await writeFile(join(destino, archivo), await p.screenshot({ type: 'jpeg', quality: 82, animations: 'disabled' })); return { archivo, ancho: 1280, alto: 800 }; } catch { return undefined; } finally { await c.close(); } };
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
      const pesan = (await Promise.all(todos)).sort((a, b) => b[1] - a[1]), total = pesan.reduce((s, x) => s + x[1], 0), megas = (n) => `${decimal(n / 1e6)} MB`;
      if (total > 6e6) sale('kilos', { pagina, dice: di`Son ${megas(total)}. Lo que más: ${pesan.slice(0, 3).filter((x) => x[1] > 5e5).map(([u, n]) => `${corto(u)} (${megas(n)})`).join(', ')}` });
      const { salta: s, grande } = await p.evaluate(() => ({ salta: window.vistazo.salta(), grande: window.vistazo.grande() })).catch(() => ({ salta: {} }));
      if (s.cuanto > 0.25) await retrata(p, sale('salta', { pagina, quien: s.quien || undefined, dice: s.cuanto > 0.6 ? di`se mueve muchísimo (${coma(s.cuanto)}; lo normal es menos de 0,1)` : di`se mueve bastante (${coma(s.cuanto)}; lo normal es menos de 0,1)`, sel: s.sel || undefined }), s.sel || 'body');
      if (!casera && grande > 5000) sale('lenta', { pagina, dice: di`Lo más grande de la portada ha tardado ${decimal(grande / 1000)} segundos en salir` });
      if (AXE) try { // en oscuro, solo lo que en claro se leía bien
        await p.emulateMedia({ colorScheme: 'dark' }); await p.waitForTimeout(350);
        const { violations = [] } = await p.evaluate(() => axe.run(document, { resultTypes: ['violations'], iframes: false, runOnly: { type: 'rule', values: ['color-contrast'] } }));
        for (const n of (violations[0]?.nodes ?? []).filter((n) => !suyos.includes(n.target.flat().at(-1)) && n.any[0]?.data?.contrastRatio < 3).slice(0, 6)) { const sel = n.target.flat().at(-1), quien = await p.locator(sel).first().evaluate((e) => window.vistazo.llama(e), undefined, { timeout: 1000 }).catch(() => ''); await retrata(p, sale('oscuro', { pagina, quien: quien || undefined, dice: di`se lee a ${coma(n.any[0].data.contrastRatio)}`, sel }), sel); }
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
        if (mirados > 2 && ciegos.length > mirados / 2) sale('foco', { pagina, quien: ciegos[0].quien, dice: di`y otros ${ciegos.length - 1} de los ${mirados} primeros`, sel: ciegos[0].sel });
      } catch { /* se queda sin mirar */ }
    };

    const mira = async (url) => {
      const p = await pc.newPage(), pagina = corto(url), quejas = [], pendientes = [], caen = [], avisados = new Set(), todos = []; let esta = false; // lo que falle en una página que no existe no cuenta
      p.on('dialog', (d) => d.dismiss().catch(() => {}));
      p.on('pageerror', (e) => {
        const texto = String(e.message ?? e), [, de, linea] = /(https?:\/\/[^\s)]+?):(\d+):\d+/.exec(e.stack ?? '') ?? [];
        if ((de && new URL(de).origin !== casa) || INOCENTES.test(texto)) return;
        quejas.push(['abrir', { dice: `${corta(texto, 200)}${de ? ` (${de === p.url() ? di`en la propia página` : corto(de)}, ${di`línea ${linea}`})` : ''}` }]);
      });
      p.on('console', (m) => { if (m.type() === 'error' && !/^Failed to load resource|ERR_/.test(m.text()) && (!m.location().url || new URL(m.location().url, casa).origin === casa)) quejas.push(['consola', { dice: corta(m.text().replace(/\s+/g, ' '), 200) }]); });
      p.on('request', (q) => { const a = avisado(q.url()); if (a) avisados.add(a); });
      if (url === inicio) p.on('requestfinished', (q) => { if (/^https?:/.test(q.url())) todos.push(q.sizes().then((s) => [q.url(), s.responseBodySize], () => ['', 0])); });
      p.on('request', (q) => { if (!casera && deCasa(q.url()) && !q.url().startsWith(casa)) quejas.push(['local', { dice: corta(q.url(), 90) }]); });
      p.on('requestfailed', (q) => { const u = q.url(), mal = q.failure()?.errorText ?? ''; if (!/^https?:/.test(u) || q.isNavigationRequest() || (!casera && deCasa(u) && !u.startsWith(casa))) return; if (/NAME_NOT_RESOLVED/.test(mal)) caen.push([u, q.resourceType()]); else if (new URL(u).origin !== casa && ['script', 'stylesheet'].includes(q.resourceType()) && !/ABORTED|BLOCKED_BY/.test(mal)) noLlegan.add(u); else if (/CONNECTION_REFUSED/.test(mal) && ['xhr', 'fetch'].includes(q.resourceType())) quejas.push(['servidor', { dice: di`${corto(u)}: no contesta nadie` }]); });
      p.on('response', (r) => {
        const q = r.request(), tipo = q.resourceType(), u = r.url();
        if (q.isNavigationRequest() || !/^https?:/.test(u)) return;
        if (r.status() >= 500 && new URL(u).origin === casa) quejas.push(['servidor', { dice: di`${corto(u)}: contesta con un error (${r.status()})` }]);
        else if (r.status() >= 400 && ['script', 'stylesheet', 'font', 'media', 'image'].includes(tipo)) caen.push([u, tipo]);
        if (r.ok() && tipo === 'image') pendientes.push(q.sizes().then((s) => pesos.set(u, s.responseBodySize), () => {}));
        if (r.ok() && tipo === 'script' && new URL(u).origin === casa && !codigos.has(u)) { codigos.set(u, ''); pendientes.push(r.text().then((t) => codigos.set(u, t), () => {})); }
      });
      try {
        const r = await p.goto(url, { waitUntil: 'load', timeout: 20000 }).catch((e) => ({ vacio: /HTTP_RESPONSE_CODE/.test(e.message), mal: /Timeout/.test(e.message) ? di`tarda más de 20 segundos` : /NAME_NOT_RESOLVED/.test(e.message) ? di`esa dirección no existe` : /CONNECTION_REFUSED/.test(e.message) ? di`no hay nada en marcha en esa dirección` : /HTTP_RESPONSE_CODE/.test(e.message) ? di`contesta con un error, sin nada que enseñar` : corta(e.message.split('\n')[0].replace(/^page\.goto: /, ''), 140) }));
        if (!r || /Download is starting/.test(r.mal)) return; // era una descarga
        if (r.vacio && url !== inicio) { falla(url, 'pagina', pagina, ''); return; } // según la versión del navegador, un 404 vacío no se abre: se cuenta como los demás, por su enlace
        if (r.mal) { if (url === inicio) throw noVa(di`No se puede abrir ${donde}: ${r.mal}.`); sale('pagina', { pagina, dice: r.mal }); return; }
        const estado = r.status(); await tranquila(p);
        if (url === inicio && estado >= 400 && (NO_ENTRA.test(await p.title()) || [401, 403, 429].includes(estado))) throw noVa(di`${new URL(url).host} no deja entrar a los programas automáticos (contesta ${estado}). Si es tuya, ábrela desde su carpeta o en localhost.`);
        if (new URL(p.url()).origin !== casa) { if (url === inicio) throw noVa(di`${donde} lleva a ${new URL(p.url()).origin}. Míralo con esa dirección.`); return; }
        // Baja hasta el final, para que salga lo que solo se carga al llegar
        await p.evaluate(async () => { for (let y = 0; y < Math.min(document.documentElement.scrollHeight, 15000); y += innerHeight * 0.8) { scrollTo({ top: y, behavior: 'instant' }); await new Promise((ok) => setTimeout(ok, 60)); } scrollTo({ top: 0, behavior: 'instant' }); });
        await tranquila(p); await Promise.all(pendientes);
        const { imagenes, enlaces: suyos, sueltos, faltas, ...d } = await p.evaluate(recoge);
        // No está si lo dice el servidor, si lo dice la propia página (en una app el servidor siempre contesta que bien) o si, en una carpeta con varias páginas, vuelve a salir la portada
        const noEsta = NO_ESTA.test(d.dice), falta = url === inicio ? '' : estado >= 400 && (d.texto.length < 400 || noEsta) ? ' ' : noEsta && d.texto.length < 600 ? di`lleva a una página que dice «${corta(d.dice.trim(), 40)}»` : varias && d.texto === portada?.texto ? di`no existe: sale otra vez la portada` : '';
        if (falta) { falla(url, 'pagina', pagina, falta.trim()); return; }
        esta = true; for (const [u, tipo] of caen) falla(u, tipo, pagina);
        if (url === inicio) await writeFile(join(destino, 'pc.jpg'), await p.screenshot({ type: 'jpeg', quality: 82, animations: 'disabled' }));
        for (const [tipo, x] of quejas) if (!salen.some((y) => y.tipo === tipo && y.dice === x.dice && y.pagina === pagina)) sale(tipo, { pagina, ...x });
        const ficha = { url, pagina, ...d }; paginas.push(ficha); if (url === inicio) portada = ficha;
        if (d.vacia) await retrata(p, sale('vacia', { pagina }), 'body');
        else { // lo que lee de ella una IA
          const lee = noLee(await r.text().catch(() => ''), await p.evaluate(() => document.body.innerText)); if (url === inicio) paraIa.lee = lee;
          if (lee.casiNada) { const x = sale('sinjs', { pagina, dice: lee.lee ? di`De ${lee.de} palabras distintas lee ${lee.lee}` : di`De ${lee.de} palabras distintas no lee ninguna` }); if (!fotos.sinjs) { fotos.sinjs = 1; x.foto = await sinProgramas(url, 'sinjs-1.jpg'); } }
        }
        for (const x of await p.evaluate(falsos).catch(() => [])) await retrata(p, sale('falso', { pagina, ...x }), x.sel);
        for (const x of await p.evaluate(queOfrece).catch(() => [])) if (!paraIa.herramientas.some((y) => y.nombre === x.nombre)) paraIa.herramientas.push({ ...x, pagina });
        for (const [tipo, { src, ...x }] of deLoLeido({ sueltos, faltas, imagenes }, { corto, di, pesa: (u) => pesos.get(u) })) { if (src) fallan.delete(src); const y = sale(tipo, { pagina, ...x }); if (tipo !== 'pesada') await retrata(p, y, x.sel); }
        claves(await p.content(), pagina);
        if (AXE) {
          await p.evaluate(AXE[0]); if (IDIOMA === 'es') await p.evaluate((l) => axe.configure({ locale: l }), AXE[1]);
          const { violations = [] } = await p.evaluate(() => axe.run(document, { resultTypes: ['violations'], iframes: false, runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] })).catch(() => ({}));
          for (const v of violations) for (const n of v.nodes.filter((n) => deAxe(v, n)).slice(0, 8)) {
            const sel = n.target.flat().at(-1), [tipo, x] = deAxe(v, n, await p.locator(sel).first().evaluate((e) => [window.vistazo.llama(e), window.vistazo.html(e)], undefined, { timeout: 1000 }).catch(() => ['', corta(n.html, 200)]), di);
            await retrata(p, sale(tipo, { pagina, ...x }), sel);
          }
        }
        const hay = await p.evaluate(losQueHay, ENVIA.source).catch(() => []); for (const x of paraOfrecer(hay).map(conHerramienta)) if (paraIa.formularios.length < 6 && !paraIa.formularios.some((y) => y.codigo === x.codigo)) paraIa.formularios.push({ ...x, pagina });
        for (const x of probables(hay, { suya: casera })) { const k = JSON.stringify([x.va, x.boton.dice, x.campos.map((c) => c.nombre)]); if (!NO_TOCAR.test(x.boton.dice) && !formularios.has(k)) formularios.set(k, { url, pagina, x }); }
        if (url === inicio) await deLaPortada(p, { pagina, avisados, todos, suyos: salen.filter((x) => x.tipo === 'contraste').map((x) => x.sel) });
        for (const x of suyos) { if (!/^https?:/.test(x.href)) continue; if (!casera && deCasa(x.href) && !x.href.startsWith(casa)) { sale('local', { pagina, quien: x.nombre, dice: corta(x.href, 90), sel: x.sel }); continue; } const k = sinAlmohadilla(x.href); if (!enlaces.has(k)) enlaces.set(k, []); if (enlaces.get(k).length < 4) enlaces.get(k).push({ pagina, nombre: x.nombre, sel: x.sel }); }
        // Enlaces a un sitio de la misma página que no existe. Se pulsan, por si los lleva un programa, y mientras tanto no sale nada de aquí: si uno pide algo, es que hace algo
        const dudosos = suyos.filter((x) => x.ve && !x.suyo && /^#(?!!?\/)/.test(x.crudo) && !NO_TOCAR.test(x.nombre)).slice(0, 12); let pide = 0;
        if (dudosos.length) { await p.evaluate(() => { window.open = () => { window.vistazoVeces++; return null; }; for (const e of document.querySelectorAll('[target],[formtarget]')) { e.removeAttribute('target'); e.removeAttribute('formtarget'); } }).catch(() => {}); await p.route('**/*', (r) => { pide++; return r.abort(); }); p.on('popup', (o) => { pide++; o.close().catch(() => {}); }); p.on('dialog', () => pide++); }
        for (const x of dudosos) {
          if (await p.evaluate((h) => h.length > 1 && (h === '#top' || !!document.getElementById(decodeURIComponent(h.slice(1))) || !!document.getElementsByName(decodeURIComponent(h.slice(1)))[0]), x.crudo).catch(() => true)) continue;
          const [y, ruta] = await p.evaluate(() => { window.vistazoVeces = 0; (window.vistazoOjo ??= new MutationObserver((l) => { window.vistazoVeces += l.length; })).observe(document, { subtree: true, childList: true, attributes: true, characterData: true }); return [scrollY, location.pathname]; }), van = pide;
          if (!(await p.locator(x.sel).first().click({ timeout: 1000 }).then(() => true, () => false))) continue;
          await p.waitForTimeout(350);
          const ya = await p.evaluate(() => [scrollY, location.pathname, window.vistazoVeces]).catch(() => null);
          if (ya && pide === van && ya[1] === ruta && !ya[2] && (Math.abs(ya[0] - y) < 40 || /^#!?$/.test(x.crudo))) await retrata(p, sale('ancla', { pagina, quien: x.nombre, dice: /^#!?$/.test(x.crudo) ? undefined : di`lleva a ${x.crudo}, que no está en la página`, sel: x.sel }), x.sel);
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
          for (const n of (violations[0]?.nodes ?? []).slice(0, 8)) { const sel = n.target.flat().at(-1), e = await m.locator(sel).first().evaluate((e) => { const c = e.getBoundingClientRect(); return [window.vistazo.llama(e), Math.round(c.width), Math.round(c.height)]; }, undefined, { timeout: 1000 }).catch(() => null); if (e && Math.min(e[1], e[2]) < 20) await retrata(m, sale('dedo', { pagina, quien: e[0], dice: di`mide ${e[1]}x${e[2]} px y está pegado a otro`, sel }), sel); }
        }
        const s = paginas.find((x) => x.url === url)?.movil && (await m.evaluate(sobra, MOVIL)); if (!s) return;
        const x = sale('ancho', { pagina, quien: s.quien.map((x) => nombra(x, di)).join(', ') || undefined, dice: s.quien.length ? di`sobran ${s.px} px` : di`Sobran ${s.px} px`, html: s.html, sel: s.sel }), cual = s.quien.join(); if (retratos.has(cual) || (fotos.ancho ??= 0) >= FOTOS) return;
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
    avisa(di`Abrir la portada, en un PC y en un móvil…`);
    await mira(inicio); apunta();
    if (cola.length) avisa(di`Abrir las páginas a las que lleva (${cola.length} por ahora)…`);
    await Promise.all([1, 2, 3].map(async () => { for (;;) { const u = cola.shift(); if (!u) { if (!abiertas) return; await new Promise((ok) => setTimeout(ok, 80)); continue; } abiertas++; try { await mira(u); apunta(); } catch (e) { mal ??= e; } finally { abiertas--; } } }));
    siguen(); if (mal && !paginas.length) throw mal;

    // Los enlaces que no se han abierto: se pregunta si están, sin abrirlos. Solo cuenta como roto lo que falla dos veces
    const vistasYa = new Set(paginas.map((x) => sinIndice(x.url))), sigue = [...enlaces.keys()].filter((u) => !vistasYa.has(sinIndice(u)) && !fallan.has(u) && !NO_TOCAR.test(u) && !new URL(u).hash.startsWith('#/')), dentro = sigue.filter((u) => new URL(u).origin === casa && !vetada(new URL(u).pathname + new URL(u).search)).slice(0, 80), fuera = sigue.filter((u) => new URL(u).origin !== casa).slice(0, 40);
    let sinRed; // sin Internet no se puede decir que otra web ya no exista
    const pregunta = async (u) => { const r = await api.get(u, { timeout: 8000, maxRedirects: 8 }).catch((e) => ({ mal: /ENOTFOUND/.test(e.message) && !deCasa(u) /* mi-web.localhost solo lo encuentra el navegador */ })); if (!r.status) return r.mal && !(sinRed ??= await lookup('example.com').then(() => false, () => true)) ? di`esa dirección ya no existe` : ''; const n = r.status(); await r.dispose(); return [404, 410].includes(n) ? di`no existe (${n})` : n >= 500 && new URL(u).origin === casa ? di`el servidor falla (${n})` : ''; };
    if (sigue.length || fallan.size) avisa(di`Comprobar ${cuantos(dentro.length + fuera.length + fallan.size, di`enlace o archivo más`, di`enlaces y archivos más`)}…`);
    const porVer = [...dentro.map((u) => [u, 'pagina']), ...fuera.map((u) => [u, 'fuera']), ...[...fallan].map(([u, x]) => [u, x.tipo])];
    await Promise.all([1, 2, 3, 4, 5, 6].map(async () => { for (let x; (x = porVer.shift()); ) {
      const [u, tipo] = x, n = fallan.get(u)?.dice || ((await pregunta(u)) && (await pregunta(u))); if (!n) continue;
      if (['pagina', 'fuera'].includes(tipo)) for (const e of enlaces.get(u) ?? []) sale(tipo, { pagina: e.pagina, quien: e.nombre, dice: `${corto(u)} ${n}`, sel: e.sel });
      else for (const pagina of fallan.get(u).paginas) sale(tipo === 'image' ? 'fondo' : 'falta', { pagina, dice: `${corto(u)} ${n}` });
    } }));
    for (const [u, t] of codigos) claves(t, corto(u));

    // Lo que dice de sí misma: el nombre de la pestaña, cómo sale al compartirla y en qué idioma está
    const hola = portada?.pagina ?? '/';
    for (const x of paginas) for (const [tipo, y] of deSiMisma(x, { casera, portada: x === portada, di })) sale(tipo, { pagina: x.pagina, ...y });
    if (!paginas.some((x) => sinTitulo(x.titulo)) && paginas.length > 2 && new Set(paginas.map((x) => x.titulo)).size === 1) sale('titulo', { pagina: hola, dice: di`Las ${paginas.length} páginas se llaman «${paginas[0].titulo}»` });
    if (portada && !portada.icono && (await pregunta(`${casa}/favicon.ico`))) sale('icono', { pagina: hola });
    if (!casera && inicio.startsWith('http:')) sale('insegura', { pagina: hola });
    paraIa.entra = quienEntra(robots); const fuera2 = paraIa.entra.filter((x) => !x.contesta).map((x) => x.ia); if (fuera2.length) sale('cerrada', { pagina: hola, dice: fuera2.join(', ') });

    // Los formularios se rellenan y se envían, pero de aquí no sale nada: solo se mira a dónde iban
    const porProbar = [...formularios.values()].slice(0, 6), probados = [], dichos = DICHO(di); if (porProbar.length) avisa(di`Rellenar ${cuantos(porProbar.length, di`formulario`, di`formularios`)}, sin que salga nada de este ordenador…`);
    await Promise.all([1, 2, 3].map(async () => { for (let y; (y = porProbar.shift()); ) {
      const { url, pagina, x } = y; let r = await envia(async () => nav.newContext({ ...comun, viewport: { width: 1280, height: 800 }, storageState: await pc.storageState() }), url, x, { cuenta: avisado, estatica: varias || /\.github\.io$/.test(new URL(casa).hostname) }).catch(() => ({ que: 'no se ha podido' }));
      if (r.que === 'sale' && r.va && /\.(php|aspx?|cgi|pl|jsp)$/i.test(new URL(r.a).pathname) && (await pregunta(r.a))) r = { ...r, que: 'noexiste' };
      const quien = x.titulo ? di`el formulario «${x.titulo}»` : di`el formulario del botón «${x.boton.dice}»`; if (!/^(no se ha podido|el botón sigue)/.test(r.que)) probados.push(quien);
      if (r.que === 'error') sale('pulsar', { pagina, quien: di`${quien}, al enviarlo relleno`, dice: r.dice, sel: x.sel }); else if (dichos[r.que]) sale('formulario', { pagina, quien, dice: dichos[r.que](r, x.boton.dice), sel: x.sel });
    } }));

    let pulsados; siguen();
    if (pulsa) {
      avisa(copia ? di`Pulsar cada botón de la portada, en el PC y en el móvil…` : di`Pulsar cada botón de la portada, en el PC y en el móvil, sin enviar nada…`);
      const abre = salen.filter((x) => ['abrir', 'consola'].includes(x.tipo)), ERROR = /^ERROR de la página: /; pulsados = true;
      const manos = { ...web, async pasada(u, pasos, mas) { siguen(); return web.pasada(u, pasos, { ...mas, async mira(p) { const n = p.context().browser(); abiertos.add(n); if (senal?.aborted) await n.close(); } }); } }; // cada pasada abre su propio navegador: hay que saber cuál es para poder cerrarlo
      await cuaderno(inicio, manos).barre(({ en, movil, hecho, dice }) => {
        if (hecho.sucesos.some((x) => /^BLOQUEADO/.test(x))) return; // lo que no ha podido enviar no es culpa suya
        const [, rol, texto = '', n] = /^(\S+) "(.*)"(?: #(\d+))?$/s.exec(en) ?? [], [con, sin] = DE_ROL[rol] ?? ['', 'algo sin nombre'], solo = texto.replace(/\p{Co}/gu, '').trim(), quien = `${nombra(solo ? `${con} «${corta(solo, 60)}»`.trim() : sin, di)}${movil ? di`, en el móvil` : ''}`;
        const error = hecho.sucesos.find((x) => ERROR.test(x) && !INOCENTES.test(x.replace(ERROR, '')) && !abre.some((y) => y.dice.startsWith(x.replace(ERROR, '')))), pon = (tipo, dice) => sale(tipo, { pagina: hola, quien, dice, en: [rol, texto, n], enMovil: movil });
        if (error) pon('pulsar', error.replace(ERROR, ''));
        else if (/lo tapa/.test(dice)) { const [, que] = /lo tapa (<[^>]*>)/.exec(dice) ?? []; pon('tapado', que && di`lo tapa ${que}`); }
        else if (salen.some((x) => x.tipo === 'ancla' && quien.toLowerCase().startsWith(x.quien.toLowerCase()))) return;
        else if (/no lleva a ningún sitio/.test(dice)) pon('ancla'); else if (/^NO CAMBIA NADA/m.test(dice)) pon('nada');
      }, { hasta: Date.now() + plazo, mas: { sinEnviar: !copia }, directo: true, salta: (e) => !copia && (e.rol === 'link' || NO_TOCAR.test(e.nombre)) }).catch((e) => { siguen(); pulsados = false; avisa(di`No he podido pulsar los botones: ${e.message.split('\n')[0]}`); });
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
    siguen(); const quedan = salen.filter((x) => !noCuentan.has(x)), otra = antes?.tipos && compara(antes, { salen: quedan, paginas, pulsados, conAxe: !!AXE }, enOtro);
    await writeFile(join(destino, 'vistazo.json'), JSON.stringify({ nombre: nombre ?? claveDe(inicio), donde: nombre ? undefined : inicio, carpeta, idioma: IDIOMA, tipos: MIRADO, antes: otra, paginas: paginas.map(({ url, pagina, titulo }) => ({ url: nombre ? pagina : url, pagina, titulo })), enlaces: enlaces.size, noLlegan: [...noLlegan], sinRed, paraIa, formularios: probados.length, salen: quedan.map(({ en, enMovil, ...x }) => ({ ...x, ...((enOtro(x.quien) !== x.quien || enOtro(x.dice) !== x.dice) && { otro: { quien: enOtro(x.quien), dice: enOtro(x.dice) } }), ...(x.html && { html: secretos(x.html).reduce((t, s) => t.replaceAll(s.clave, `${s.clave.slice(0, 6)}…`), x.html) }) })), pulsados, copia, conAxe: !!AXE, clave: paginas.some((x) => x.clave), segundos: Math.round((Date.now() - t0) / 1000), acaba: new Date().toISOString() }, null, 1));
  } catch (e) { siguen(); throw e; } finally { senal?.removeEventListener('abort', cierraTodo); await nav.close(); }
  return pintaVistazo(destino);
}

/** Lo que salió la última vez que se miró lo mismo. */
async function ultima(carpetas, clave) {
  const l = existsSync(carpetas) ? readdirSync(carpetas).filter((d) => d.startsWith(`${clave}-`) && /^\d{4}(-\d\d){4}$/.test(d.slice(clave.length + 1)) && existsSync(join(carpetas, d, 'vistazo.json'))).sort() : [];
  return l.length ? JSON.parse(await readFile(join(carpetas, l.at(-1), 'vistazo.json'), 'utf8')) : undefined;
}
/** Revisa lo que se le diga, la dirección de una web o la carpeta de un proyecto, y lo deja guardado con su fecha. Una carpeta se compila aparte: la suya no se toca. */
export async function revisa(que, { pulsa, tope, avisa = console.log, carpetas = guardaEn('vistazos'), senal } = {}) {
  const clave = claveDe(que), destino = join(carpetas, `${clave}-${hoy()}`), antes = await ultima(carpetas, clave), nueva = !existsSync(destino); let copia, casa;
  try {
    if (!esDireccion(que)) { avisa(di`Preparar una copia de la web…`); copia = aparte('vistazo'); casa = await prepara(que, copia); }
    return { destino, ...(await vistazo({ donde: casa?.donde ?? que, nombre: casa && clave, carpeta: casa && resolve(que), antes, copia: !!casa, destino, pulsa: !!casa || deCasa(que) || pulsa, varias: !!casa && sonVarias(join(copia, 'dist')), tope, avisa, senal })) };
  } catch (e) { if (senal?.aborted && nueva) await tira(destino); /* a medias no sirve */ throw e; } finally { casa?.cierra(); await tira(copia); }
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
  if (!donde) { console.log(que ? di`No encuentro ${que}. Pon la dirección de una web (mi-web.com) o la carpeta de un proyecto.` : di`Escribe detrás la dirección de una web, o arrastra su carpeta encima de vistazo.bat.`); process.exit(1); }
  try {
    const avisa = tiene('json') ? console.error : console.log, { destino, pagina, titulo, rotas, nuevas, arregladas } = await revisa(donde, { pulsa: tiene('pulsa'), avisa, tope: Number(process.argv.find((x) => /^--paginas=\d+$/.test(x))?.split('=')[1]) || undefined });
    if (tiene('json')) console.log(JSON.stringify(await enDatos(destino), null, 1)); // para otro programa: por aquí sale solo eso
    else console.log(`\n${titulo}${arregladas || nuevas ? `\n${di`Desde la otra vez: ${[arregladas && cuantos(arregladas, di`cosa arreglada`, di`cosas arregladas`), nuevas && cuantos(nuevas, di`nueva`, di`nuevas`)].filter(Boolean).join(` ${di`y`} `)}`}` : ''}\n${pagina}`);
    if (process.env.GITHUB_STEP_SUMMARY) await appendFile(process.env.GITHUB_STEP_SUMMARY, resumen(await enDatos(destino)));
    if (tiene('abre')) abreFuera(pagina);
    if (tiene('exige') && rotas) process.exitCode = 1; // para usarlo en un programa que no deja publicar si algo está roto
  } catch (e) { (tiene('json') ? console.error : console.log)(`\n${e.message}`); process.exitCode = 1; }
}
