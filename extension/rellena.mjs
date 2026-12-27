// Rellena las casillas de la página con datos inventados. No envía nada.
import { conQue, ENVIA, losQueHay, pon, vacia } from './comun/casillas.mjs';

const enPagina = async (tabId, func, args) => (await chrome.scripting.executeScript({ target: { tabId }, func, args }))[0]?.result;
/** Devuelve cuántas ha rellenado, cuáles ha dejado sin rellenar y dónde están todas. `modo`: '', 'largo' o 'raro'. */
export async function rellena(tab, modo) {
  await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ['mira.js'] });
  const campos = (await enPagina(tab.id, losQueHay, [ENVIA.source])).filter((f) => !f.busca).flatMap((f, i) => f.campos.map((c) => ({ ...c, grupo: c.grupo && `${i} ${c.grupo}` }))), grupos = new Set(campos.filter((c) => c.marcado && c.grupo).map((c) => c.grupo)), van = [], quedan = [];
  for (const c of campos) { if (c.grupo && grupos.has(c.grupo)) continue; const v = c.tipo === 'file' ? undefined : conQue(c, new Date(), modo); if (v === undefined) { if (c.hace) quedan.push(`«${c.nombre}»`); continue; } if (c.grupo) grupos.add(c.grupo); van.push([c.sel, v]); }
  return { puestas: van.length ? await enPagina(tab.id, pon, [van]) : 0, quedan, todas: campos.map((c) => c.sel) };
}
export const vacialas = (tab, r) => enPagina(tab.id, vacia, [r.todas]);
