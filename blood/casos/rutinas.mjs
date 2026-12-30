// rutinas.mjs contra rutinas/. Las cuentas con el reloj parado donde diga cada caso, y lo que se guarda, en la carpeta de la prueba.
import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { mock } from 'node:test';
import { MIO } from '../../ajustes.mjs';
import * as r from '../../rutinas.mjs';
import { TEXTOS } from '../azar.mjs';

/** Lo que haga `f` si ahora fuera ese momento. */
export const siendo = async (ahora, f) => { mock.timers.enable({ apis: ['Date'], now: ahora }); try { return await f(); } finally { mock.timers.reset(); } };
const bien = (v) => (typeof v === 'string' ? v.toWellFormed() : Array.isArray(v) ? v.map(bien) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, bien(x)])) : v);
/** Varios pasos seguidos, y al final lo que ha quedado escrito. Lo usan también los avisos. */
export async function vida(dentro, archivo, hace, antes, pasos) {
  const donde = join(MIO, dentro), salen = []; rmSync(donde, { recursive: true, force: true });
  for (const [d, t] of antes) { mkdirSync(join(donde, d), { recursive: true }); writeFileSync(join(donde, d, archivo), t); }
  for (const p of pasos) salen.push(await hace(p).catch((e) => ['fallo', e.message]));
  try { for (const id of readdirSync(donde)) { let t; try { t = readFileSync(join(donde, id, archivo), 'utf8'); } catch { /* no está */ } salen.push([id, t]); } } catch { /* no hay ninguna */ }
  rmSync(donde, { recursive: true, force: true }); return bien(salen);
}
const HACE = { rutinas: () => r.rutinas(), quitaRutina: (id) => r.quitaRutina(id), nuevaRutina: (ahora, p) => siendo(ahora, () => r.nuevaRutina(p)).then(({ x, dice }) => [x, dice]), apunta: (ahora, id, q) => siendo(ahora, () => r.apunta(id, q)), ponHora: (ahora, id, hora) => siendo(ahora, () => r.ponHora(id, hora)) };
export const funciones = {
  cuandoDe: (t, ahora) => siendo(ahora, () => r.cuandoDe(t)), siguiente: r.siguiente, diceCuando: r.diceCuando, dudaHora: (x, ahora) => siendo(ahora, () => r.dudaHora(x)), loNuevo: (t, antes) => bien(r.loNuevo(t, antes)),
  vida: (antes, pasos) => vida('rutinas', 'rutina.json', async ([que, ...a]) => HACE[que](...a), antes, pasos),
};
export const conocidas = [{ porque: 'una guía que no es JSON: cada uno dice a su manera que no se entiende', es: (f, a) => f === 'vida' && a[1].some((p) => p[2]?.guia?.endsWith('/rota')) }];

const DIAS = ['lunes', 'martes', 'miércoles', 'miercoles', 'jueves', 'viernes', 'sábado', 'sabados', 'domingo', 'domingos', 'Monday', 'fridays', 'Sunday'];
const CADA = ['cada mañana', 'cada tarde', 'cada noche', 'cada día', 'cada dia', 'cada hora', 'cada semana', 'cada fin de semana', 'every morning', 'each evening', 'every weekday', 'every weekend', 'every week', 'every hour', 'todos los días', 'todas las noches', 'todas las tardes', 'every night', 'CADA NOCHE', 'todas las semanas', 'todas las horas', 'a diario', 'diariamente', 'daily', 'hourly', 'entre semana', 'on weekdays', 'los fines de semana', 'on weekends', 'cada mañanita', 'cada diablo'];
const HORAS = ['a las 8', 'a las 8:30', 'a la 1', 'a las 8 de la tarde', 'a las 12 de la noche', 'a las 12 de la madrugada', 'a las 12', 'a la 1 de la noche', 'A LAS 12 DE LA NOCHE', 'A MEDIANOCHE', 'at 12:30', 'at 5', 'a las 9 por la noche', 'a mediodía', 'al mediodia', 'a medianoche', 'at 8', 'at 8:15 pm', 'at 12 am', 'at 12 a.m.', 'at noon', 'at midnight', 'sobre las 7', 'a las 24', 'a las 25', 'a las 8h', 'a las 8 horas', 'a las 20.45', 'a las 8:75', 'a las 100', 'a las 8 DE LA TARDE', 'AT 7 PM', 'AT MIDNIGHT'];
const UNAS = ['mañana', 'hoy', 'esta tarde', 'esta noche', 'esta mañana', 'tomorrow', 'today', 'tonight', 'ESTA NOCHE', 'el 3 de enero', 'el 31 de febrero', 'el 29 de febrero', 'el 30 de diciembre', 'el 0 de mayo', 'on 4 de julio', 'el 15 de octubre', 'Mañana'];
const QUE = ['mira mi-periodico.com y hazme un resumen', 'descarga la factura', 'dime cuánto cuesta cada noche de hotel', '', 'y luego 😀 avísame', 'quiero que mires el tiempo', 'por favor, léeme las noticias', '😀 sonríe', 'ßtraße', 'éste es el día', 'mira https://uno.es/a?b=1.', '𐐨 raro'];
const PAGINA = ['heading "Suben los precios de la luz un 5%" [level=2]', 'link "Leer más"', 'paragraph: El ayuntamiento abre la biblioteca nueva', 'paragraph: El ayuntamiento ha abierto la biblioteca nueva', 'heading "Abre la biblioteca nueva del barrio"', 'link "Quedan 3 plazas para el curso" [ref=e12] [cursor=pointer]', 'link "Quedan 4 plazas para el curso" [ref=e12]', 'text: Ñandúes y camellos en el zoo', 'button "Aceptar": Aceptar todas las cookies', '- list:', 'main', 'heading ""', `paragraph: ${'palabra larga '.repeat(30)}😀 fin`, 'paragraph: uno dos', 'heading "a "b" c d e" [level=1]'];

export function* casos({ elige, entero, uno, texto, varias }, cuantos) {
  const limpio = (t) => t.toWellFormed(), INICIO = Date.UTC(2026, 0, 1), CAMBIOS = [Date.UTC(2027, 2, 28, 0, 30), Date.UTC(2027, 9, 31, 0, 30), Date.UTC(2027, 1, 28, 12), Date.UTC(2028, 1, 29, 12), Date.UTC(2026, 11, 31, 23, 30)];
  const ahora = () => (uno() < 0.4 ? elige(CAMBIOS) + entero(-3 * 864e5, 864e5) : INICIO + entero(0, 3 * 365 * 864e5));
  const dias = () => { const l = varias(entero(1, 3), () => elige(DIAS)); return elige([`los ${l.join(elige([' y ', ', ', ' e ', ' y los ', ', cada ']))}`, `cada ${l[0]}`, `todos los ${l[0]}`, `de ${l[0]} a ${l.at(-1)}`, `from ${l[0]} to ${l.at(-1)}`, `on ${l.join(' and ')}`]); };
  const cada = () => (uno() < 0.5 ? elige(CADA) : dias()), sep = () => elige([' ', ', ', '  ', ',', '\n']);
  const frase = () => { const h = elige(HORAS), q = elige(QUE); const f = elige([() => `${cada()}${sep()}${h}${sep()}${q}`, () => `${q}${sep()}${cada()}${sep()}${h}`, () => `${h}${sep()}${cada()}${sep()}${q}`, () => `${cada()} ${q}`, () => `${elige(['oye', 'hola', 'testarudo', 'por favor', 'eh'])}, ${cada()} ${q}`, () => `${elige(UNAS)}${sep()}${h}${sep()}${q}`, () => `el ${elige(DIAS)}${sep()}${h} ${q}`, () => `${q} ${cada()}`, () => limpio(`${cada()} ${texto(5)} ${h}`)])(); const r2 = uno(); return r2 < 0.8 ? f : r2 < 0.9 ? f.toUpperCase() : f.normalize('NFD'); };
  const hora = () => `${String(entero(0, 23)).padStart(2, '0')}:${String(entero(0, 59)).padStart(2, '0')}`, semana = () => [...new Set(varias(entero(1, 7), () => entero(0, 6)))];
  const escrita = (n) => elige([new Date(n).toISOString(), new Date(n).toISOString().slice(0, 16), new Date(n).toISOString().slice(0, 19), new Date(n).toISOString().slice(0, 10), `${new Date(n).toISOString().slice(0, 19)}${elige(['+02:00', '-05:30', 'Z'])}`, `${new Date(n).toISOString().slice(0, 21)}`]);
  const vez = (n) => elige([() => ({ hora: hora(), dias: semana() }), () => ({ hora: elige(['02:30', '02:00', '03:00', '00:00']), dias: [0, 1, 2, 3, 4, 5, 6] }), () => ({ hora: hora(), dias: elige([[1, 2, 3, 4, 5], [5, 4, 3, 2, 1], [6, 0], [0, 6]]) }), () => ({ cada: elige([60, 30, 45, 90, 1440]) }), () => ({ una: escrita(n + entero(-2 * 864e5, 90 * 864e5)) })])();
  const pagina = () => ['Portada https://uno.es/', ...varias(entero(0, 9), () => `${' '.repeat(entero(0, 3))}${uno() < 0.9 ? elige(PAGINA) : `paragraph: ${limpio(texto(20)).replaceAll('\n', ' ')}`}`)].join('\n');
  const guias = join(MIO, 'guias'); for (const [d, t] of [['buena', { titulo: 'Pedir cita 😀' }], ['muda', {}], ['rota', undefined]]) { mkdirSync(join(guias, d), { recursive: true }); writeFileSync(join(guias, d, 'guia.json'), t ? JSON.stringify(t) : '{'); }
  const pedida = (n) => { const p = { que: elige([...QUE, '  con espacios  ']), ...vez(n) }; if (uno() < 0.2) p.suyo = elige(['lo suyo', '']); if (uno() < 0.25) { p.guia = join(guias, elige(['buena', 'muda', 'rota', 'no está', '../guias/buena'])); if (uno() < 0.5) p.valores = { nombre: 'José', n: 1.5 }; } if (uno() < 0.3) Object.assign(p, elige([{ cada: 0 }, { cada: 5 }, { cada: 30.4 }, { cada: 29.9 }, { una: undefined, hora: '8:05' }, { hora: '24:00' }, { hora: undefined }, { dias: [] }, { dias: [7, 8] }, { dias: [1, 1, 3, 9] }, { dias: undefined }, { una: '' }, { una: 'ayer' }])); return p; };
  const guardada = (i, n) => { const id = `r${i}`; return [id, uno() < 0.1 ? elige(['{', 'null', '0', '']) : JSON.stringify({ id, que: elige(QUE), ...vez(n), hecha: new Date(n + entero(-9, 0) * 864e5).toISOString(), activa: uno() < 0.8, ...(uno() < 0.3 && { ultima: { estado: 'mal', dice: 'x' } }), proxima: n + 1000 })]; };
  /** Una rutina con la hora escrita en lo que hay que hacer, puesta a esa hora, a la contraria o a otra. */
  const dudosa = (n) => {
    const h = entero(1, 12), m = elige(['', '', ':30', ':05']), cuando = elige([() => elige(['cada noche', 'cada tarde', 'cada mañana', 'cada día', 'los lunes', 'every night']), () => elige(['mañana', 'esta noche', 'hoy', 'el 3 de enero', 'el domingo'])])(), que = `${cuando} a las ${h}${m} mira eso`;
    const puesta = `${String((h + elige([0, 12, 12, 12, 3])) % 24).padStart(2, '0')}${m || ':00'}`, dia = new Date(n + entero(0, 3) * 864e5); dia.setHours(...puesta.split(':').map(Number), 0, 0);
    return { que: uno() < 0.9 ? que : elige([...QUE, undefined]), activa: uno() < 0.95, ...(uno() < 0.05 && { horaVista: true }), ...(uno() < 0.65 ? { hora: puesta, dias: semana() } : uno() < 0.9 ? { una: dia.toISOString() } : { cada: 60 }) };
  };
  for (const t of TEXTOS) { yield ['cuandoDe', limpio(t), INICIO]; yield ['loNuevo', limpio(t), []]; yield ['loNuevo', `x\n${limpio(t)}`, undefined]; }
  for (const h of HORAS) { for (const c of CADA) yield ['cuandoDe', `${c} ${h} mira eso`, INICIO]; for (const u of UNAS) { yield ['cuandoDe', `${u} ${h} mira eso`, INICIO + 45 * 864e5]; yield ['cuandoDe', `${u} ${h} mira eso`, CAMBIOS[0]]; } }
  for (let h = 0; h < 24; h++) for (const m of ['00', '05']) { const hora = `${String(h).padStart(2, '0')}:${m}`; yield ['diceCuando', { hora, dias: [1] }]; yield ['diceCuando', { una: `2027-01-05T${hora}` }]; }
  for (let i = 0; i < cuantos; i++) {
    const n = ahora(); yield ['cuandoDe', frase(), n]; yield ['siguiente', vez(n), n]; yield ['diceCuando', vez(n)]; yield ['dudaHora', dudosa(n), n];
    if (i % 4 === 0) { const eran = varias(entero(0, 6), () => elige(PAGINA).replace(/^\w+(: | ")/, '').replace(/".*$/, '')); yield ['loNuevo', pagina(), uno() < 0.2 ? undefined : eran]; }
    if (i % 10 === 0) { // lo que contesta la persona a «¿a qué hora la quieres?»: una de las dos, otra cualquiera, o dos veces
      const d = dudosa(n), otra = (h) => h && `${String((Number(h.slice(0, 2)) + 12) % 24).padStart(2, '0')}${h.slice(2)}`, suya = d.hora ?? (d.una && new Date(d.una).toTimeString().slice(0, 5)), di = () => ['ponHora', n, uno() < 0.95 ? 'r0' : 'r9', elige([suya, otra(suya), otra(suya), '15:00', '']) ?? '09:00'];
      yield ['vida', [['r0', JSON.stringify({ id: 'r0', ...d, hecha: new Date(n).toISOString(), proxima: n + 1000 })]], varias(entero(1, 2), di)];
    }
    if (i % 20 === 0) { const antes = Array.from({ length: entero(0, 4) }, (_, k) => guardada(k, n)), id = () => elige(['r0', 'r1', n.toString(36), 'no está', '..', '']); yield ['vida', antes, varias(entero(1, 5), () => elige([() => ['rutinas'], () => ['quitaRutina', id()], () => ['nuevaRutina', n, pedida(n)], () => ['nuevaRutina', n, pedida(n)], () => ['apunta', n, id(), { estado: elige(['hecho', 'mal']), dice: uno() < 0.2 ? `${'ab 😀'.repeat(1700)}` : limpio(texto(20)) }]])())]; }
  }
}
