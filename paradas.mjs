// Dónde hay que pararse al repetir una guía, para no comprar, enviar ni borrar nada sin que la persona diga que sí. Es la misma regla para quien la hace (haz.mjs) y para el vigilante (repite.mjs).
import { pesan, suenaA } from './escenas.mjs';
import { di } from './idioma.mjs';

export const DE_ELLA = new Set(['clave', 'codigo', 'tarjeta']); // esto lo escribe siempre la persona, en la propia web: ni se guarda ni se le pide a una IA
const BUSCAR = /busca|search|find|consult|filtr/i;

/**
 * Los pasos de una guía, listos para darlos, y en cuáles hay que preguntar antes. Lo que se escribe y se manda con Intro son dos pasos, para poder pararse en medio.
 * `entrar` es de qué paso a cuál va lo de entrar con la cuenta: eso le toca a la persona, y con la sesión recordada no hace falta.
 */
export function pasosDe(g) {
  const l = g.escenas.flatMap((e) => e.pasos.map((x) => ({ ...x, url: e.url }))).flatMap((x, n) => (x.paso.accion === 'escribe' && x.paso.intro && x.envia && !BUSCAR.test(x.paso.en) && !/^searchbox/.test(x.paso.en) && !DE_ELLA.has(x.paso.dato)
    ? [{ ...x, n, paso: { ...x.paso, intro: undefined }, envia: false, para: false }, { n, url: x.url, dicho: di`Pulsa la tecla Intro`, paso: { accion: 'tecla', en: '', texto: 'Enter' }, envia: true, para: true }] : [{ ...x, n }]));
  let hasta = l.findLastIndex((x) => ['clave', 'codigo'].includes(x.paso.dato)), desde = hasta;
  if (hasta >= 0) {
    while (desde > 0 && ((l[desde - 1].paso.accion === 'escribe' && l[desde - 1].paso.dato) || (l[desde - 1].paso.accion === 'pulsa' && l[desde - 2]?.paso.accion === 'escribe' && l[desde - 2].paso.dato))) desde--; // también cuando el correo va en una página y la contraseña en otra
    if (!l[hasta].paso.intro && l[hasta + 1]?.paso.accion === 'pulsa' && l[hasta + 1].url === l[hasta].url && !/^(checkbox|radio|switch) /.test(l[hasta + 1].paso.en)) hasta++;
  }
  const ultimo = l.findLastIndex((x) => ['pulsa', 'doble'].includes(x.paso.accion)), paran = new Set([...pesan(l), ...l.flatMap((x, i) => (x.para || x.paso.accion === 'sube' || (i === ultimo && suenaA(x.paso.en)) ? [i] : []))].filter((i) => i < desde || i > hasta || desde < 0));
  if (!paran.size) { const i = l.findLastIndex((x, k) => x.envia && k > hasta && !BUSCAR.test(x.paso.en ?? '')); if (i >= 0) paran.add(i); } // ninguno tiene pinta de comprar ni de enviar, pero algo manda: se pregunta en el último
  return { l, paran, entrar: { desde, hasta } };
}
