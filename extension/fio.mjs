// «¿Me fío de esta página?»: las mismas reglas que usa el programa, con la página que ya está abierta. No sale nada del navegador ni se vuelve a pedir la web.
import { consejos, juicio, mirada, miraDireccion, miraPagina, TITULO } from './comun/enganos.mjs';
import { di } from './lengua.mjs';

const PESO = { no: 0, ojo: 1, bien: 2, dato: 3 };
/** Lo que se ve en esa pestaña: { que: 'no'|'ojo'|'nada', titulo, hechos: [{ id, peso, dice, porque, cita, sel }], consejos }. */
export async function meFio(tab) {
  await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ['mira.js'] }); // para poder decir dónde está cada cosa
  const [suya] = await chrome.scripting.executeScript({ target: { tabId: tab.id }, func: mirada }), p = suya?.result; if (!p) throw new Error(di`La página no ha dejado mirarla. Recárgala y prueba otra vez.`);
  // El formulario de la tarjeta suele ir en un marco, que es otra página metida dentro
  const marcos = await chrome.scripting.executeScript({ target: { tabId: tab.id, allFrames: true }, func: mirada }).catch(() => []);
  for (const { frameId, result: x } of marcos) if (frameId && x) { p.campos.push(...x.campos.map((c) => ({ ...c, sel: undefined }))); p.copia ||= x.copia; p.codigo += `\n${x.codigo.slice(0, 40000)}`; p.todo += `\n${x.todo.slice(0, 20000)}`; }
  const vistos = new Set(), hechos = [...miraDireccion(tab.url, di), ...miraPagina(p, tab.url, di)].filter((x) => !vistos.has(x.dice) && vistos.add(x.dice)).sort((a, b) => PESO[a.peso] - PESO[b.peso]), que = juicio(hechos);
  return { que, titulo: TITULO(que, di), hechos, consejos: consejos(hechos, que, di, true) };
}
