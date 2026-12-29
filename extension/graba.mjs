// Apunta lo que se hace en una pestaña, y en las que se abran desde ella, con una foto de justo antes de cada cosa.
// El navegador deja hacer dos fotos por segundo como mucho: se hace una cada vez que la página cambia y se queda quieta, y así, cuando se pulsa algo, la de antes ya está hecha.
import { escenario } from './comun/escenas.mjs';

const pausa = (ms) => new Promise((ok) => { setTimeout(ok, ms); }), CADA = 520, QUIETA = 140, GUIONES = [{ id: 'oido', js: ['oido.js'], world: 'ISOLATED' }, { id: 'errores', js: ['errores.js'], world: 'MAIN' }];
const enPagina = async (tabId, func, args = [], mas = {}) => (await chrome.scripting.executeScript({ target: { tabId, ...mas }, func, args }))[0]?.result;

/** Si se cerró un panel mientras grababa, sus guiones siguen puestos: se quitan, y las páginas dejan de escuchar. */
export async function limpia() {
  if (!(await chrome.scripting.getRegisteredContentScripts()).length) return; await chrome.scripting.unregisterContentScripts().catch(() => {});
  for (const t of await chrome.tabs.query({})) chrome.tabs.sendMessage(t.id, { que: 'calla' }).catch(() => {});
}
/** La foto con lo tapado borrado de verdad. */
async function borrada(foto, tapa) {
  if (!foto || !tapa?.length) return foto; const im = await createImageBitmap(foto), { width: W, height: H } = im, c = new OffscreenCanvas(W, H), x = c.getContext('2d'); x.drawImage(im, 0, 0); im.close(); x.fillStyle = 'rgb(186 192 204)';
  for (const [l, t, w, h] of tapa) x.fillRect((l / 100) * W - 2, (t / 100) * H - 2, (w / 100) * W + 4, (h / 100) * H + 4); return c.convertToBlob({ type: 'image/jpeg', quality: 0.88 });
}

/** Empieza a apuntar en la pestaña `tab`. `cambia` se llama cada vez que hay algo nuevo, y `acaba`, si se cierra la última pestaña. */
export async function graba(tab, { cambia = () => {}, acaba = () => {} } = {}) {
  const obra = escenario(), hojas = new Map(), mios = new Map(), errores = [], fallan = [], activas = new Map([[tab.windowId, tab.id]]), g = { escenas: obra.escenas, pausado: false };
  let cola = Promise.resolve(), ultimo = 0, actual, ventana = tab.windowId, ultimaFoto = 0, sacando, vivo = true, movido = false;
  const cuantos = () => obra.escenas.reduce((s, e) => s + e.pasos.length, 0), deQuien = (f) => { const t = Date.now(); cola = cola.then(() => { const u = obra.deQuien(t); if (u) { f(u); cambia(g); } }); };
  function hoja(id, win) {
    const fotos = [], cambios = [], h = { id, win, fotos, cambios, sucia: Date.now(), desde: Date.now(), marcos: new Set(), ultima: () => fotos.at(-1), antesDe: (t) => fotos.findLast((f) => f.t1 <= t || (f.t0 <= t + 80 && !cambios.some((c) => c > t && c <= f.t1))) ?? fotos[0] }; // vale también la que se estaba haciendo al pulsar, si todavía no había cambiado nada
    hojas.set(id, h); return h;
  }
  const primera = actual = hoja(tab.id, tab.windowId), ala = () => hojas.get(activas.get(ventana)) ?? [...activas.values()].map((id) => hojas.get(id)).find(Boolean);

  function saca(h) {
    const t0 = ultimaFoto = Date.now(), era = h.sucia; h.corre = false;
    sacando = (async () => {
      const url = await chrome.tabs.captureVisibleTab(h.win, { format: 'jpeg', quality: 88 }), t1 = Date.now(); if (activas.get(h.win) !== h.id) return;
      const data = await (await fetch(url)).blob(), im = await createImageBitmap(data); h.fotos.push({ t0, t1, data, mide: [im.width, im.height] }); im.close(); if (h.fotos.length > 14) h.fotos.splice(0, 5);
      if (h.sucia === era) h.sucia = h.desde = 0;
      if (!(h.desliza > ultimo)) obra.refresca(h);
      if (movido && !h.sucia) { movido = false; cambia(g); } // ya se ve cómo ha quedado tras el último paso
    })().catch(() => {}).finally(() => { sacando = undefined; }); // mientras cambia de página no se puede: a la siguiente
  }
  const mira = () => { const h = ala(), n = Date.now(); if (h?.sucia && !sacando && !g.pausado && n - ultimaFoto >= CADA && (h.corre || n - h.sucia >= QUIETA || n - h.desde >= 700)) saca(h); }, reloj = setInterval(mira, 40);

  /** Lo de un marco de dentro (un pago, un mapa), contado desde la página entera. */
  async function enGrande(h, url, m) {
    const c = await enPagina(h.id, (u) => { const f = [...document.querySelectorAll('iframe,frame')].find((x) => x.src.split('#')[0] === u.split('#')[0]), c = f?.getBoundingClientRect(); return c && [c.x, c.y, innerWidth, innerHeight]; }, [url]).catch(() => null), va = (k) => k && c && [...[(c[0] + (k[0] / 100) * m.vista[0]) / c[2], (c[1] + (k[1] / 100) * m.vista[1]) / c[3], ((k[2] / 100) * m.vista[0]) / c[2], ((k[3] / 100) * m.vista[1]) / c[3]].map((v) => Math.round(v * 1e4) / 100), ...k.slice(4)];
    return { ...m, caja: va(m.caja), cajas: Object.fromEntries(Object.entries(m.cajas).map(([k, v]) => [k, va(v)])), tapa: m.tapa.map(va).filter(Boolean) };
  }
  const oido = (x, { tab: t, frameId, url }, responde) => {
    const h = hojas.get(t?.id);
    if (x.que === 'hola') {
      responde({ graba: !!h, mios: [...mios] }); if (!h) return; if (frameId) return void h.marcos.add(frameId);
      Object.assign(h, { sucia: Date.now(), marcos: new Set() }); h.desde ||= h.sucia;
      // Si ha ido escribiendo la dirección, o ha vuelto atrás, no ha pulsado nada
      if (!g.pausado && h.visto && x.nueva && Date.now() - ultimo > 1500 && (x.tipo === 'back_forward' || (x.tipo === 'navigate' && !x.de))) { ultimo = Date.now(); cola = cola.then(() => { obra.va(h, { url: x.url, titulo: x.titulo, vuelta: x.tipo === 'back_forward' }); cambia(g); }); }
      h.visto = true; return;
    }
    if (!h) return;
    if (x.que === 'cambia') { h.cambios.push(x.t); if (h.cambios.length > 200) h.cambios.splice(0, 100); h.sucia = Date.now(); h.desde ||= h.sucia; if (x.desliza) h.desliza = h.sucia; }
    if (x.que === 'baja' && h.sucia) { h.corre = true; mira(); }
    if (x.que === 'mio') { for (const [k, d] of mios) if (d === x.dato) mios.delete(k); if (x.valor) mios.set(x.valor, x.dato); }
    if (g.pausado) return;
    if (x.que === 'error') cola = cola.then(() => { if (errores.length < 20 && !errores.some((y) => y.dice === x.dice)) errores.push({ dice: x.dice, sitio: x.sitio, tras: cuantos() }); }); // en la cola, para que cuente el paso que lo ha provocado
    if (x.que === 'falla') cola = cola.then(() => { if (fallan.length < 20 && !fallan.some((y) => y.donde === x.donde && y.da === x.da)) fallan.push({ que: x.metodo, donde: x.donde, da: x.da, tras: cuantos() }); });
    if (x.que === 'envia') deQuien((u) => { u.envia = true; });
    if (x.que === 'paso') cola = cola.then(async () => { // de uno en uno, en el orden en que pasan
      await pausa(60); await sacando; for (let i = 0; !h.fotos.length && i < 40; i++) await pausa(50);
      let m = x.momento; if (frameId) m = await enGrande(h, url, m);
      if (h.marcos.size) { const l = await chrome.scripting.executeScript({ target: { tabId: h.id, frameIds: [0] }, func: () => window.testarudoOye?.momento().tapa ?? [] }).catch(() => []); if (frameId) m = { ...m, tapa: [...m.tapa, ...(l[0]?.result ?? [])] }; }
      actual = h; movido = true; ultimo = Date.now(); obra.apunta(h, { ...x, ...(frameId && { marco: url.split(/[?#]/)[0] }) }, m); cambia(g);
    }).catch(() => {});
  };
  const abre = (t) => { if (!hojas.has(t.openerTabId)) return; hoja(t.id, t.windowId); if (t.active) activas.set(t.windowId, t.id); deQuien((u) => { u.paso.pestana = true; }); }, toca = ({ tabId, windowId }) => { activas.set(windowId, tabId); const h = hojas.get(tabId); if (h) { ventana = windowId; h.sucia = Date.now(); h.desde ||= h.sucia; } }, cierra = (id) => { hojas.delete(id); if (vivo && !hojas.size) acaba(); };
  const escucha = [[chrome.runtime.onMessage, oido], [chrome.tabs.onCreated, abre], [chrome.tabs.onActivated, toca], [chrome.tabs.onRemoved, cierra]]; for (const [e, f] of escucha) e.addListener(f);
  await chrome.scripting.unregisterContentScripts({ ids: GUIONES.map((x) => x.id) }).catch(() => {});
  await chrome.scripting.registerContentScripts(GUIONES.map((x) => ({ ...x, matches: ['<all_urls>'], allFrames: true, runAt: 'document_start', persistAcrossSessions: false })));
  for (const { js, world } of GUIONES) await chrome.scripting.executeScript({ target: { tabId: tab.id, allFrames: true }, files: js, world }); // en la que ya estaba abierta

  /** La última foto de esa pestaña y lo que se lee en ella. */
  async function queda(h, f = h?.ultima()) {
    const m = h && (await enPagina(h.id, () => ({ ...window.testarudoOye?.momento(), titulares: window.testarudoOye?.titulares(), oscuro: matchMedia('(prefers-color-scheme:dark)').matches, agente: navigator.userAgent, lengua: navigator.language })).catch(() => undefined));
    return { final: { foto: f?.data, mide: f?.mide, url: m?.url, titulo: m?.titulo ?? '', tapa: m?.tapa ?? [], titulares: m?.titulares ?? [] }, errores, fallan, equipo: { vista: m?.vista ?? [1280, 800], dedo: false, oscuro: !!m?.oscuro, lengua: m?.lengua ?? navigator.language, agente: m?.agente ?? navigator.userAgent } };
  }
  const yaBorradas = new WeakMap(), sinDatos = (foto, tapa) => { const k = JSON.stringify(tapa), ya = foto && yaBorradas.get(foto); if (ya?.k === k) return ya.sale; const sale = borrada(foto, tapa); if (foto) yaBorradas.set(foto, { k, sale }); return sale; };

  return Object.assign(g, {
    /** Lo que hay hasta ahora, como lo da `fin`, para guardarlo por si se cierra el panel. En las fotos, lo de la persona va ya borrado. */
    async medias() {
      const l = await Promise.all(obra.escenas.map(async ({ h, reloj, ...e }) => ({ ...e, foto: await sinDatos(e.foto, e.tapa), sinFoto: !e.foto }))), quieta = !actual.sucia && actual, v = await queda(quieta || actual, quieta ? undefined : {}); // la foto de antes de que cambie la página no es la del final, y no se sabe qué tapar en ella
      return { escenas: l, ...v, final: { ...v.final, foto: v.final.url && (await sinDatos(v.final.foto, v.final.tapa)) } };
    },
    quita() { obra.quita(); cambia(g); },
    /** Deja de apuntar. Devuelve las escenas, cómo ha quedado todo y lo que ha fallado por dentro. */
    async fin() {
      vivo = false; await cola; for (let i = 0; actual.sucia && i < 40; i++) await pausa(50); await sacando;
      const escenas = obra.acaba(), h = hojas.has(actual.id) ? actual : [...hojas.values()].at(-1), v = await queda(h, h?.ultima() ?? primera.ultima());
      clearInterval(reloj); for (const [e, f] of escucha) e.removeListener(f);
      await chrome.scripting.unregisterContentScripts({ ids: GUIONES.map((x) => x.id) }).catch(() => {}); for (const id of hojas.keys()) chrome.tabs.sendMessage(id, { que: 'calla' }).catch(() => {});
      return { escenas, ...v };
    },
  });
}
