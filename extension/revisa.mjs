// Revisa la página que se está viendo: lo que se mira desde dentro es lo mismo que mira Vistazo, y los enlaces se comprueban desde aquí, sin tu cuenta. Con ella solo se pregunta si existe (HEAD) uno de la misma web que sin ella no está: hay páginas que solo ve quien ha entrado.
import { deAxe, deCasa, deLoLeido, deSiMisma, NO_TOCAR, nombra, secretos, VE, vetos } from './comun/juzga.mjs';
import { di, IDIOMA } from './lengua.mjs';

const enPagina = async (tabId, func, args = []) => (await chrome.scripting.executeScript({ target: { tabId }, func, args }))[0]?.result, corta = (t, n) => (t.length > n ? `${t.slice(0, n)}…` : t);
const trae = (u, n = 8000, mas = {}) => fetch(u, { credentials: 'omit', referrerPolicy: 'no-referrer', cache: 'no-store', signal: AbortSignal.timeout(n), ...mas });
const FALTA = [404, 410];
/** Si esa dirección no está. Solo cuenta lo que falla dos veces y, en la misma web, tampoco está con la cuenta de la persona; si no contesta, no se sabe. */
async function noEsta(u, casa) {
  let falta; const pregunta = async () => { try { const r = await trae(u); r.body?.cancel(); falta = FALTA.includes(r.status); return falta ? di`no existe (${r.status})` : r.status >= 500 && new URL(u).origin === casa ? di`el servidor falla (${r.status})` : ''; } catch { return ''; } };
  const dice = (await pregunta()) && (await pregunta()); if (!dice || !falta || new URL(u).origin !== casa) return dice;
  return FALTA.includes(await trae(u, 8000, { method: 'HEAD', credentials: 'include' }).then((r) => r.status, () => 0)) ? dice : '';
}
/** Lo que está mal en esa pestaña, de lo más grave a lo menos: [{ tipo, grave, que, importa, arreglo, sitios: [{ quien, dice, sel }] }]. */
export async function revisa(tab, { avisa = () => {} } = {}) {
  const casa = new URL(tab.url).origin, casera = deCasa(tab.url), corto = (u) => { const x = new URL(u, tab.url); try { return x.origin === casa ? decodeURIComponent(x.pathname + x.search) : corta(x.href, 90); } catch { return x.pathname; } };
  await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ['axe.js', 'mira.js'] });
  const d = await enPagina(tab.id, (l) => window.testarudoMira(l), [IDIOMA === 'es' ? await (await fetch('axe-es.json')).json() : null]); if (!d) throw new Error(di`La página no ha dejado mirarla. Recárgala y prueba otra vez.`);
  const pesos = new Map(d.pesan), salen = [...deLoLeido(d, { corto, di, pesa: (u) => pesos.get(u) }), ...d.axe.map(([regla, n, e]) => deAxe(regla, n, e, di)).filter(Boolean), ...deSiMisma(d, { casera, portada: true, di })];
  if (d.salta.cuanto > 0.25) salen.push(['salta', { quien: d.salta.quien || undefined, sel: d.salta.sel || undefined }]);
  if (d.ancho > 12) salen.push(['ancho', { dice: di`Aquí mismo sobran ${d.ancho} px por la derecha` }]);
  for (const x of secretos(d.html)) salen.push(['clave', { dice: di`Una clave ${di(x.de)} (${x.clave.slice(0, 6)}…)` }]);
  if (!casera && tab.url.startsWith('http:')) salen.push(['insegura', {}]);

  // Los enlaces, los programas de la página y el icono
  const veta = casera ? () => false : vetos(await trae(`${casa}/robots.txt`, 4000).then((r) => (r.ok && /text\/plain/.test(r.headers.get('content-type') ?? '') ? r.text() : ''), () => '')), van = new Map();
  for (const x of d.enlaces) { if (!/^https?:/.test(x.href) || NO_TOCAR.test(x.href) || NO_TOCAR.test(x.nombre)) continue; const u = new URL(x.href); u.hash = ''; if (!casera && deCasa(x.href) && u.origin !== casa) { salen.push(['local', { quien: x.nombre, dice: corta(x.href, 90), sel: x.sel }]); continue; } if (u.origin === casa && veta(u.pathname + u.search)) continue; if (!van.has(u.href)) van.set(u.href, []); van.get(u.href).push(x); }
  const dentro = [...van].filter(([u]) => new URL(u).origin === casa).slice(0, 80), fuera = [...van].filter(([u]) => new URL(u).origin !== casa).slice(0, 40), cola = [...dentro, ...fuera], n = cola.length; let hechos = 0;
  if (n) avisa(di`Comprobando ${n} enlaces…`);
  await Promise.all([1, 2, 3, 4, 5, 6].map(async () => { for (let x; (x = cola.shift()); ) { const [u, l] = x, no = await noEsta(u, casa); hechos++; if (hechos % 5 === 0) avisa(di`Comprobando los enlaces: ${hechos} de ${n}…`); if (no) for (const e of l.slice(0, 4)) salen.push([new URL(u).origin === casa ? 'pagina' : 'fuera', { quien: e.nombre, dice: `${corto(u)} ${no}`, sel: e.sel }]); } }));
  await Promise.all(d.guiones.filter((u) => new URL(u).origin === casa).slice(0, 15).map(async (u) => { try { for (const x of secretos(await (await trae(u)).text())) salen.push(['clave', { dice: di`Una clave ${di(x.de)} (${x.clave.slice(0, 6)}…), en ${corto(u)}` }]); } catch { /* no se puede leer */ } }));
  if (!d.icono && (await noEsta(`${casa}/favicon.ico`, casa))) salen.push(['icono', {}]);
  return junta(salen);
}
/** Cada clase de fallo con sus palabras y todos sus sitios, sin repetir. */
const junta = (salen) => Object.entries(VE).flatMap(([tipo, [grave, que, importa, arreglo]]) => { const vistos = new Set(), sitios = salen.filter(([t, x]) => t === tipo && !vistos.has(JSON.stringify([x.quien, x.dice, x.sel])) && vistos.add(JSON.stringify([x.quien, x.dice, x.sel]))).map(([, x]) => (x.quien ? { ...x, quien: nombra(x.quien, di) } : x)); return sitios.length ? [{ tipo, grave, que: di(que), importa: di(importa), arreglo: di(arreglo), sitios }] : []; });

/** Lleva hasta esa cosa y la rodea en rojo. Sin `sel`, quita la marca. */
export const ensena = (tabId, sel) => enPagina(tabId, (sel) => {
  document.querySelector('testarudo-marca')?.remove(); let e; try { e = sel && document.querySelector(sel); } catch { /* ya no es igual */ } if (!e) return false;
  e.scrollIntoView({ block: 'center', behavior: 'instant' }); const m = document.createElement('testarudo-marca'), pon = () => { const c = e.getBoundingClientRect(); m.style.cssText = `all:initial;position:fixed;left:${c.left - 6}px;top:${c.top - 6}px;width:${Math.max(c.width, 8) + 12}px;height:${Math.max(c.height, 8) + 12}px;box-sizing:border-box;border:4px solid #e5231a;border-radius:6px;box-shadow:0 0 0 2px #fff,0 0 0 9999px #0005;z-index:2147483647;pointer-events:none`; };
  pon(); document.documentElement.append(m); addEventListener('scroll', pon, true); setTimeout(() => { m.remove(); removeEventListener('scroll', pon, true); }, 4000); return true;
}, [sel ?? null]).catch(() => false);

/** Abre la página en una ventana con el ancho de un móvil, que se queda abierta, y dice qué se sale. */
export async function cabe(url) {
  const v = await chrome.windows.create({ url, type: 'popup', width: 406, height: 850 }), tab = v.tabs[0].id;
  await new Promise((ok) => { const f = (id, x) => { if (id === tab && x.status === 'complete') { chrome.tabs.onUpdated.removeListener(f); ok(); } }; chrome.tabs.onUpdated.addListener(f); chrome.tabs.get(tab).then((t) => t.status === 'complete' && ok()); setTimeout(ok, 20000); });
  const [dentro, borde] = await enPagina(tab, () => [innerWidth, outerWidth - innerWidth]); if (dentro !== 390) { await chrome.windows.update(v.id, { width: 390 + borde }); await new Promise((ok) => { setTimeout(ok, 500); }); }
  await chrome.scripting.executeScript({ target: { tabId: tab }, files: ['mira.js'] }); const s = await enPagina(tab, () => window.testarudoSobra(innerWidth)); if (!s) return {};
  const [, que, importa, arreglo] = VE.ancho; return { tab, aviso: { tipo: 'ancho', grave: true, que: di(que), importa: di(importa), arreglo: di(arreglo), sitios: [{ quien: s.quien.map((x) => nombra(x, di)).join(', ') || undefined, dice: di`sobran ${s.px} px`, sel: s.sel }] } };
}
