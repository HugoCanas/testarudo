// Varios casos en uno: en Blood, hacer las expresiones regulares de un módulo cuesta más que usarlas, y así se hacen una vez para todos.

/** Lo mismo, sin medias letras: donde quedaría medio emoji, el `\ufffd` que pone JavaScript al guardarlo o enviarlo. Blood no puede tener media letra. */
export const enteras = (v) => (typeof v === 'string' ? v.toWellFormed() : Array.isArray(v) ? v.map(enteras) : v && Object.getPrototypeOf(v) === Object.prototype ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k.toWellFormed(), enteras(x)])) : v);

/** La función, pero para una lista de casos: cada uno, la lista de sus argumentos. */
export const enTandas = (f) => (lista) => lista.map((args) => enteras(f(...args)));

/** Junta de `n` en `n` los casos de esas funciones. Los demás pasan tal cual. */
export function* deTanda(casos, juntas, n = Number(process.env.TANDA ?? 25)) {
  const van = new Map(juntas.map((f) => [f, []]));
  for (const [f, ...args] of casos) {
    const l = van.get(f);
    if (!l) { yield [f, ...args]; continue; }
    l.push(args);
    if (l.length === n) { yield [f, l]; van.set(f, []); }
  }
  for (const [f, l] of van) if (l.length) yield [f, l];
}
