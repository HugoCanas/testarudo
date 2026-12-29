// Rellena las casillas de la página: con lo que pone un correo o una nota, o con datos inventados para probarla. No envía nada.
import { claseDe, encargo, reparte } from './comun/apuntes.mjs';
import { conQue, ENVIA, losQueHay, pon, vacia } from './comun/casillas.mjs';

const enPagina = async (tabId, func, args) => (await chrome.scripting.executeScript({ target: { tabId }, func, args }))[0]?.result;
/** Las casillas que se ven ahora en la página. */
export async function lasDe(tab) {
  await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ['mira.js'] });
  return (await enPagina(tab.id, losQueHay, [ENVIA.source])).filter((f) => !f.busca).flatMap((f, i) => f.campos.map((c) => ({ ...c, grupo: c.grupo && `${i} ${c.grupo}` })));
}
/** Las rellena con lo que pone `texto`. Primero lo que se ve sin pensar, y el resto se le pregunta a `ia`, si hay. Lo de aceptar condiciones, las contraseñas y las tarjetas no se tocan: son cosa de la persona. */
export async function conTexto(tab, texto, { ia, idioma = 'es', avisa = () => {} } = {}) {
  const campos = await lasDe(tab), hoy = new Date(), l = reparte(texto, campos, hoy, idioma === 'en'), e = ia && encargo(texto, campos, l, hoy, idioma); if (e) { avisa(); l.push(...e.lee(await ia(e.mensajes, e.forma))); }
  l.sort((a, b) => a.i - b.i); if (l.length) await enPagina(tab.id, pon, [l.map((x) => [campos[x.i].sel, x.valor])]); const no = new Set((await enPagina(tab.id, () => window.testarudoMal, [])) ?? []), puestas = l.filter((x) => !no.has(campos[x.i].sel)).map((x) => ({ ...x, sel: campos[x.i].sel }));
  const hechas = new Set(puestas.map((x) => x.i)), conGrupo = new Set(puestas.map((x) => campos[x.i].grupo).filter(Boolean)), vistos = new Set(), quedan = campos.filter((c, i) => !hechas.has(i) && !(c.grupo && (conGrupo.has(c.grupo) || vistos.has(c.grupo) || !vistos.add(c.grupo)))).map((c) => ({ casilla: c.grupo ? c.rotulo || c.nombre : c.nombre, sel: c.sel, hace: c.hace, tuya: claseDe(c) === 'nunca' }));
  return { puestas, quedan, todas: campos.map((c) => c.sel), hay: campos.length };
}
/** Con datos inventados. Devuelve cuántas ha rellenado, cuáles ha dejado sin rellenar y dónde están todas. `modo`: '', 'largo' o 'raro'. */
export async function rellena(tab, modo) {
  const campos = await lasDe(tab), grupos = new Set(campos.filter((c) => c.marcado && c.grupo).map((c) => c.grupo)), van = [], quedan = [];
  for (const c of campos) { if (c.grupo && grupos.has(c.grupo)) continue; const v = c.tipo === 'file' ? undefined : conQue(c, new Date(), modo); if (v === undefined) { if (c.hace) quedan.push(`«${c.nombre}»`); continue; } if (c.grupo) grupos.add(c.grupo); van.push([c.sel, v]); }
  return { puestas: van.length ? await enPagina(tab.id, pon, [van]) : 0, quedan, todas: campos.map((c) => c.sel) };
}
export const vacialas = (tab, r) => enPagina(tab.id, vacia, [r.todas]);
