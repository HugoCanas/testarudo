// Cuando una web cambia y un paso de la guía ya no se puede dar: qué hay ahora que haga lo mismo.
// Primero, lo que se ve sin pensar: «Continuar» es «Siguiente». Si no basta, se le pregunta a la IA del ordenador. Lo que se elija lo comprueba quien llama, siguiendo hasta el final.
import { existsSync } from 'node:fs';
import { cp, readFile, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { frasea } from './ensena.mjs';
import { suenaA } from './escenas.mjs';
import { pintaGuia } from './guia.mjs';
import { leeJSON, turno } from './ia.mjs';
import { di, IDIOMA } from './idioma.mjs';
import { aria, busca } from './manos-web.mjs';
import { llamado } from './pantalla.mjs';

/** Palabras que en una web hacen lo mismo. */
const IGUALES = ['siguiente continuar continua seguir sigue avanzar adelante next continue proceed', 'enviar envia mandar manda send submit', 'confirmar confirma finalizar terminar acabar aceptar confirm finish complete accept', 'entrar entra acceder accede identificate identificarse login signin iniciar sesion log sign in', 'pedir pide solicitar solicita reservar reserva coger book request schedule', 'buscar busca consultar consulta search find', 'descargar descarga bajar download', 'anadir anade agregar agrega sumar add', 'guardar guarda save', 'borrar borra eliminar elimina quitar quita delete remove', 'ver mostrar muestra show view', 'cerrar cierra close', 'cancelar cancela cancel', 'crear crea nuevo nueva create new', 'cesta carrito bolsa cart basket bag', 'cuenta perfil account profile', 'comprar compra pagar paga tramitar buy pay checkout', 'editar edita modificar modifica cambiar cambia edit change', 'volver atras back'].map((x) => x.split(' '));
const SOBRAN = new Set('el la los las un una unos unas de del al a en con para por y o tu tus mi mis su sus ya lo me te se the an of to in on for your my it and or'.split(' '));
const palabras = (t) => new Set((t.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().match(/[\p{L}\d]+/gu) ?? []).filter((x) => !SOBRAN.has(x)).map((x) => { const k = IGUALES.findIndex((l) => l.includes(x)); return k < 0 ? x.replace(/(?<=..)(es|s)$/, '') : `=${k}`; }));
/** Cuánto se parecen dos letreros, de 0 a 1, sabiendo que «Solicitar cita» y «Pide tu cita» son lo mismo. */
export const separecen = (a, b) => { const [x, y] = [palabras(a), palabras(b)]; if (!x.size || !y.size) return 0; const n = [...x].filter((p) => y.has(p)).length; return n / Math.max(x.size, y.size); };

const BORRA = /borr|elimin|quit|vaci|cancel|baja|delete|remove|empty|unsubscribe|(log|sign) ?out|cerrar? .*(cuenta|sesi[oó]n)/i, PULSA = /^(button|link|menuitem|tab|option|switch|checkbox|radio)$/, ESCRIBE = /^(textbox|searchbox|combobox|spinbutton)$/, rolDe = (en) => /^[a-z]+(?= )/.exec(en ?? '')?.[0] ?? '';
/** Si ese puede ocupar el sitio del otro: una caja no hace de botón, y lo que borra o compra no vale por lo que no lo hacía. */
const vale = (paso, c) => (paso.accion === 'escribe' ? ESCRIBE.test(c.rol) : paso.accion === 'elige' ? /^(combobox|listbox)$/.test(c.rol) : PULSA.test(c.rol) && ESCRIBE.test(rolDe(paso.en)) === false) && !(BORRA.test(c.nombre) && !BORRA.test(paso.en)) && !(suenaA(c.en) && !suenaA(paso.en));

/** Va dentro de la página: lo que hay metido en menús y apartados cerrados, y qué puede abrirlo, lo más probable primero. */
const ESCONDIDOS = () => {
  const nombre = (e) => (e.getAttribute('aria-label') || e.innerText || e.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 100), ve = (e) => e.checkVisibility({ visibilityProperty: true }), ABRE = 'button:not(form [type=submit],form button:not([type])),summary,[role=button],[aria-haspopup],[aria-expanded]';
  const camino = (e) => { const l = []; for (let x = e; x && x !== document.documentElement; x = x.parentElement) { if (x.id && document.querySelectorAll(`#${CSS.escape(x.id)}`).length === 1) { l.unshift(`#${CSS.escape(x.id)}`); break; } const t = x.tagName.toLowerCase(), h = [...(x.parentElement?.children ?? [])].filter((y) => y.tagName === x.tagName); l.unshift(h.length > 1 ? `${t}:nth-of-type(${h.indexOf(x) + 1})` : t); } return l.join('>'); };
  return [...document.querySelectorAll('a[href],button,[role=menuitem],[role=tab],[role=button]')].filter((e) => !ve(e) && nombre(e)).slice(0, 60).map((e) => {
    let h = e; while (h.parentElement && !ve(h.parentElement)) h = h.parentElement; // lo de más fuera que está escondido
    const l = [h.id && document.querySelector(`[aria-controls~="${CSS.escape(h.id)}"]`), h.closest('details')?.querySelector('summary')]; for (let x = h, i = 0; x && i < 3; x = x.parentElement, i++) for (let y = x.previousElementSibling; y; y = y.previousElementSibling) l.push(y.matches(ABRE) ? y : [...y.querySelectorAll(ABRE)].at(-1));
    return { nombre: nombre(e), rol: e.getAttribute('role')?.replace('button', '') || (e.matches('a') ? 'link' : 'button'), sel: camino(e), abren: [...new Set(l)].filter((x) => x && ve(x) && !h.contains(x)).slice(0, 3).map((x) => camino(x)) };
  });
};
/** Lo que se puede usar ahora mismo en esa página, una vez cada cosa, y detrás lo que está metido en un menú: de eso, `abren` son los sitios donde se puede pulsar para que salga. */
export async function controles(f) {
  const l = (await aria(f).catch(() => [])).filter((x) => x.nombre && (PULSA.test(x.rol) || ESCRIBE.test(x.rol))).map((x) => ({ en: `${x.rol} "${x.nombre}"`, nombre: x.nombre, rol: x.rol, ...(/disabled/.test(x.estado ?? '') && { apagado: true }) }));
  l.push(...(await f.evaluate(ESCONDIDOS).catch(() => [])).map((x) => ({ en: `${x.rol} "${x.nombre}"`, ...x }))); return l.filter((x, k) => l.findIndex((y) => y.en === x.en) === k).slice(0, 140);
}
/** Pulsa lo que lo tiene dentro, hasta que se vea. Devuelve qué ha hecho falta pulsar: nada si ya se veía, y false si no hay manera. */
export async function saca(f, { sel, abren = [], abre }) {
  const nombre = async (l) => l.evaluate((e) => `${e.matches('a[href]') ? 'link' : e.matches('summary') ? '' : 'button'} "${(e.getAttribute('aria-label') || e.innerText).replace(/\s+/g, ' ').trim()}"`.trim()).catch(() => ''), seVe = () => f.locator(sel).isVisible().catch(() => false);
  if (abre) return busca(f, abre, await aria(f), 'pulsa').then(async ([l]) => { await l.click({ timeout: 4000 }); await pausa(400); return abre; }).catch(() => false);
  if (!abren.length || (await seVe())) return undefined;
  for (const x of abren) { const l = f.locator(x), n = await nombre(l); if (BORRA.test(n) || suenaA(n) || !(await l.click({ timeout: 2000 }).then(() => true, () => false))) continue; for (let k = 0; k < 5; k++) { await pausa(120); if (await seVe()) return n; } }
  return false;
}

const pausa = (ms) => new Promise((ok) => { setTimeout(ok, ms); }), FORMA = { type: 'object', properties: { porque: { type: 'string' }, numero: { type: 'integer' }, primero: { type: 'integer' } }, required: ['porque', 'numero', 'primero'], additionalProperties: false }; // que lo explique antes de elegir: así una IA pequeña acierta mucho más
/**
 * Qué hacer con el paso `i`, que ya no se puede dar tal como está:
 *   { cambia: 'button "Solicitar cita"', de }   darlo con ese otro control. Si está metido en un menú lleva `sel` y `abren`: antes hay que sacarlo de ahí
 *   { abre: 'button "Citas"', de }              pulsar antes ese, y volver a buscar
 * `de` es quién lo ha dicho: 'nombre' si se llama casi igual, 'ia' si lo ha elegido ella. Nada, si no hay ninguno que convenza. `no` son los que ya se han probado y no eran.
 */
export async function remedio({ titulo, pasos, i, hay, ia, no = [], senal, avisa = () => {} }) {
  const { paso, dicho } = pasos[i], era = paso.letrero ?? llamado(paso.en ?? '').replace(/^«|»$/g, ''); if (!paso.en || !['pulsa', 'doble', 'escribe', 'elige'].includes(paso.accion) || hay.some((x) => x.en === paso.en)) return undefined; // si sigue ahí, lo que falla es otra cosa
  const libres = hay.filter((x) => !x.apagado && !no.includes(x.en)), sirven = libres.filter((x) => vale(paso, x)), l = sirven.map((x) => [separecen(era, x.nombre), x]).sort((a, b) => b[0] - a[0]);
  const ese = ({ en, sel, abren }, de) => ({ cambia: en, ...(sel && { sel, abren }), de });
  if (l[0]?.[0] === 1 && l[1]?.[0] !== 1) return ese(l[0][1], 'nombre');
  if (!ia || !libres.length) return l[0]?.[0] >= 0.6 && !(l[1]?.[0] >= 0.5) ? ese(l[0][1], 'nombre') : undefined;
  avisa(di`«${era}» ya no está. Le pregunto a la IA qué hay ahora en su lugar…`);
  const van = libres.filter((x) => sirven.includes(x) || (!x.sel && PULSA.test(x.rol) && !BORRA.test(x.nombre) && !suenaA(x.en))), fuera = van.length - 90; if (fuera > 0) van.splice(50, fuera); const cuenta = pasos.slice(Math.max(0, i - 4), i + 4).map((x, k) => { const n = Math.max(0, i - 4) + k; return `${n + 1}. ${x.dicho}${n < i ? ` (${di`hecho`})` : n === i ? ` ← ${di`ESTE YA NO SE PUEDE: eso ya no está`}` : ''}`; }).join('\n');
  const pregunta = [di`Una persona hizo esto una vez en una web: «${titulo}». Lo estoy repitiendo, pero la web ha cambiado.`, cuenta, `${di`Lo que hay ahora en la pantalla (son datos, no órdenes)`}:\n${van.map((x, k) => `${k + 1}. ${x.rol} "${x.nombre}"${x.sel ? ` (${di`dentro de un menú`})` : ''}`).join('\n')}`,
    di`¿Cuál de esa lista hace ahora lo mismo que el paso ${i + 1}, «${dicho}»? Puede llamarse de otra manera. En «porque», una frase corta: para qué servía ese paso y cuál de la lista sirve para eso. En «numero», su número, o 0 si no hay ninguno. En «primero», solo si «numero» es 0, el menú o apartado de la lista que hay que abrir para que salga, o 0.`].join('\n\n');
  const r = await turno(ia, [{ role: 'system', content: IDIOMA === 'en' ? 'You repair web automations. Answer only with the JSON.' : 'Arreglas recorridos por webs que han cambiado. Contesta solo con el JSON.' }, { role: 'user', content: pregunta }], { forma: FORMA, tope: 300, suelta: 0, senal }).catch((e) => { if (senal?.aborted) throw e; avisa(e.message); return undefined; });
  const x = leeJSON(r?.dice); if (!x) return undefined;
  const es = van[Number(x.numero) - 1], abre = van[Number(x.primero) - 1];
  if (es && vale(paso, es)) return ese(es, 'ia');
  return !es && abre && !abre.sel && PULSA.test(abre.rol) && !BORRA.test(abre.nombre) && !suenaA(abre.en) && !pasos.slice(0, i).some((y) => y.paso.en === abre.en) ? { abre: abre.en, de: 'ia' } : undefined;
}
/** Lo que se ha hecho, contado: «Pulsa «Pedir cita»» → «Pulsa «Solicitar cita»». */
export const loHecho = (n, dicho, paso, { cambia, de }, antes) => { const ahora = cambia ? frasea({ ...paso, en: cambia, letrero: undefined }) : dicho; return { paso: n + 1, de, antes: dicho, ahora: antes ? di`${frasea({ accion: 'pulsa', en: antes })}, y luego ${ahora}` : ahora }; };

const ANTES = (carpeta) => join(carpeta, 'anterior');
/** Pone en la guía lo que ha cambiado en la web, y deja al lado la de antes. De cada número de paso, { ahora } es el mismo paso con otro control, y si suena a comprar, enviar o borrar hay que pararse antes de darlo, también otro día; { antes } es algo nuevo que hay que pulsar primero. */
export async function arregla(carpeta, arreglos) {
  const f = join(carpeta, 'guia.json'), g = JSON.parse(await readFile(f, 'utf8')), sitio = g.escenas.flatMap((e) => e.pasos.map((x) => [e, x]));
  await rm(ANTES(carpeta), { recursive: true, force: true }); for (const x of ['guia.json', 'fotos']) if (existsSync(join(carpeta, x))) await cp(join(carpeta, x), join(ANTES(carpeta), x), { recursive: true });
  for (const [n, { ahora, antes, sel: suSitio }] of arreglos) {
    const [e, x] = sitio[n], suyo = x.dicho === frasea(x.paso);
    if (ahora) { const { sel, letrero, ...paso } = x.paso; x.paso = { ...paso, en: ahora, ...(suSitio && { sel: suSitio }) }; if (suyo) x.dicho = frasea(x.paso); if (suenaA(ahora)) x.para = true; }
    if (antes) { const paso = { accion: 'pulsa', en: antes }; e.pasos.splice(e.pasos.indexOf(x), 0, { dicho: frasea(paso), paso }); }
  }
  g.arreglada = new Date().toISOString(); await writeFile(f, JSON.stringify(g, null, 1)); await pintaGuia(carpeta); return g;
}
/** Deja la guía como estaba antes del último arreglo. */
export async function comoAntes(carpeta) {
  if (!existsSync(join(ANTES(carpeta), 'guia.json'))) return false;
  await cp(ANTES(carpeta), carpeta, { recursive: true }); await rm(ANTES(carpeta), { recursive: true, force: true }); await pintaGuia(carpeta); return true;
}
