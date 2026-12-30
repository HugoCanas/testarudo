#!/usr/bin/env node
// Rutinas: lo que quieres que se haga solo cada cierto tiempo, dicho con tus palabras. «Cada mañana a las 8 mira mi-periodico.com y hazme un resumen», «los lunes a las 9 descarga la factura».
// Lo hace la IA de tu ordenador, o la guía que ya le enseñaste. Se acuerda de lo que contó la última vez, para empezar por lo nuevo. Nunca compra, envía ni borra sin ti: si llega ahí, se queda esperando.
// testarudo cada "mañana a las 8 mira mi-periodico.com y hazme un resumen"
// testarudo cada                    las que hay, y lo último que contó cada una
// testarudo cada --ya=1             hace esa ahora
// testarudo cada --quita=1          la quita
// testarudo cada --hora=1,21:00     si duda de a qué hora la querías, se lo dices así
import { existsSync, readdirSync, readFileSync, realpathSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { candado, guardaEntero, MIO, tira } from './ajustes.mjs';
import { notifica } from './avisame.mjs';
import { haz } from './haz.mjs';
import { buscaIA, SIN_VER } from './ia.mjs';
import { di, LENGUA } from './idioma.mjs';
import { conversa, decide, encargosDeAntes } from './movil.mjs';
import { puesto } from './reloj.mjs';

const corta = (t, n) => (t.length > n ? `${t.slice(0, n).trimEnd()}…` : t), liso = (t) => String(t ?? '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase(), dos = (n) => String(n).padStart(2, '0');
const SEMANA = ['domingo', 'lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado'], WEEK = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'], MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'], LABORABLES = [1, 2, 3, 4, 5], TODOS = [0, 1, 2, 3, 4, 5, 6];
const DIA = String.raw`(?:lunes|martes|mi[eé]rcoles|jueves|viernes|s[aá]bados?|domingos?|(?:sun|mon|tues|wednes|thurs|fri|satur)days?)`, VARIOS = String.raw`${DIA}(?:(?:\s*,\s*|\s+(?:y|e|and)\s+)(?:los\s+|cada\s+)?${DIA})*`;
const FREC = String.raw`(?:(?:cada|every|each)\s+(?:(?:mañana|tarde|noche|d[ií]a|hora|semana|fin de semana|morning|afternoon|evening|night|day|hour|week|weekday|weekend)(?![\p{L}])|${VARIOS})|tod[oa]s l[oa]s (?:d[ií]as|mañanas|tardes|noches|semanas|horas|${VARIOS})(?![\p{L}])|a diario|diariamente|daily|hourly|(?:de|from)\s+${DIA}\s+(?:a|to)\s+${DIA}|entre semana|on weekdays|(?:los|on)\s+(?:fines de semana|weekends|${VARIOS}))`;
const HORA = String.raw`(?:(?:a|sobre) las? (\d{1,2})(?:[:.h](\d{2}))?(?:\s*h(?:oras)?\b)?(?:\s+(?:de|por) la (mañana|tarde|noche|madrugada))?|(?:al|a) (mediod[ií]a|medianoche)|at (\d{1,2})(?::(\d{2}))?\s*(am|pm|a\.m\.|p\.m\.)?|at (noon|midnight))(?![\d\p{L}])`, UNA = String.raw`(?:mañana|hoy|esta (?:mañana|tarde|noche)|tomorrow|today|tonight|(?:el|on)\s+(?:${DIA}|\d{1,2} de (?:${MESES.join('|')})))`;

/** La hora que se ha dicho, de 00:00 a 23:59. Si no dice si es de la mañana o de la noche, vale lo que diga `cuando`: «cada noche a las 9» son las 21:00. De noche, las 12 son las 00:00, y de la 1 a las 5 ya es de madrugada. */
const horaDe = ([, h, m, parte, medio, h2, m2, ap, medio2] = [], cuando = '') => {
  if (medio || medio2) return /noche|night/.test(liso(medio ?? medio2)) ? '00:00' : '12:00'; const n = Number(h ?? h2); if (!(n >= 0 && n < 25)) return undefined;
  const de = liso(parte ?? ap ?? cuando), noche = /noche|night/.test(de), tarde = /tarde|afternoon|evening|^p\.?m/.test(de) || (noche && n > 5), alba = noche || /madrugada|^a\.?m/.test(de);
  return `${dos((tarde && n < 12 ? n + 12 : alba && n === 12 ? 0 : n) % 24)}:${m ?? m2 ?? '00'}`;
};
const diasDe = (t) => { const x = liso(t), l = [...x.matchAll(new RegExp(liso(DIA).replace('mi[ee]rcoles', 'miercoles').replace('s[aa]bados?', 'sabados?'), 'g'))].map(([d]) => { const i = SEMANA.findIndex((s) => d.startsWith(s)); return i >= 0 ? i : WEEK.findIndex((s) => d.startsWith(s)); }); if (/^(de|from)\s/.test(x) && l.length === 2) { const s = []; for (let d = l[0]; ; d = (d + 1) % 7) { s.push(d); if (d === l[1] || s.length > 6) break; } return s; } if (l.length) return [...new Set(l)]; if (/entre semana|weekday/.test(x)) return LABORABLES; if (/fin(es)? de semana|weekend/.test(x)) return [6, 0]; return TODOS; };
/** «Cada mañana a las 8 mira mi-periodico.com» es { hora: '08:00', dias: [0…6], que: 'mira mi-periodico.com' }. Nada, si no dice cada cuánto o no está claro. */
export function cuandoDe(texto) {
  const t = texto.replace(/\s+/g, ' ').trim(), f = String.raw`(?<f>${FREC})`, h = String.raw`(?<h>${HORA})`, sep = String.raw`\s*,?\s*`, re = (x) => new RegExp(x, 'iu').exec(t), limpia = (x) => { const s = `${t.slice(0, x.index)} ${t.slice(x.index + x[0].length)}`.replace(/\s+/g, ' ').replace(/^[\s,;:.]+(?:y\s+)?|[\s,;:]+$/g, '').replace(/^(quiero que|me|please|por favor),?\s+/i, '').trim(); return s && s[0].toUpperCase() + s.slice(1); };
  // Al principio de la frase, o con la hora al lado: «cuánto cuesta cada noche» no es una rutina
  const x = re(`${f}${sep}${h}`) ?? re(`${h}${sep}${f}`) ?? re(`^(?:(?:oye|hola|testarudo|por favor)[, ]+)*${f}(?![\\p{L}])`);
  if (x) { const que = limpia(x), dice = liso(x.groups.f), hora = x.groups.h && horaDe(new RegExp(HORA, 'iu').exec(x.groups.h), dice); if (x.groups.h && !hora) return undefined; if (/hora|hour/.test(dice)) return { cada: 60, que }; if (/semana$|week$/.test(dice) && !/entre|fin/.test(dice)) return { hora: hora ?? '08:00', dias: [new Date().getDay()], que }; return { hora: hora ?? (/tarde|afternoon/.test(dice) ? '17:00' : /noche|evening|night/.test(dice) ? '21:00' : '08:00'), dias: diasDe(x.groups.f), que }; }
  const y = re(`^(?<u>${UNA})${sep}${h}`); if (!y) return undefined; const u = liso(y.groups.u), hora = horaDe(new RegExp(HORA, 'iu').exec(y.groups.h), u), d = new Date(), [, n, mes] = /(\d{1,2}) de (\p{L}+)/u.exec(u) ?? []; if (!hora) return undefined;
  if (n) { d.setMonth(MESES.indexOf(mes), Number(n)); if (d < Date.now() - 864e5) d.setFullYear(d.getFullYear() + 1); } else if (/^(manana|tomorrow)/.test(u)) d.setDate(d.getDate() + 1); else if (!/hoy|esta|today|tonight/.test(u)) { const [q] = diasDe(u); d.setDate(d.getDate() + (((q - d.getDay() + 7) % 7) || 7)); }
  const [hh, mm] = hora.split(':').map(Number); d.setHours(hh, mm, 0, 0);
  if (/^(hoy|esta|today|tonight)/.test(u) && d <= Date.now() && (!hh || (hh < 6 && /noche|night/.test(`${u} ${liso(y.groups.h)}`)))) d.setDate(d.getDate() + 1); // esta noche a las 12, o a la 1, ya es mañana
  return { una: d.toISOString(), que: limpia(y) };
}

/** Cuándo toca otra vez. Con la hora del ordenador: en marzo y en octubre no se mueve. */
export function siguiente({ hora, dias, cada, una }, desde = Date.now()) {
  if (una) return Date.parse(una) > desde ? Date.parse(una) : undefined; if (cada) return desde + cada * 60000; const [h, m] = hora.split(':').map(Number);
  for (let i = 0; i < 8; i++) { const d = new Date(desde); d.setDate(d.getDate() + i); d.setHours(h, m, 0, 0); if (d > desde && dias.includes(d.getDay())) return d.getTime(); } return undefined;
}
const enLista = (l) => new Intl.ListFormat(LENGUA, { type: 'conjunction' }).format(l), nombreDia = (n) => new Date(2023, 0, 1 + n).toLocaleDateString(LENGUA, { weekday: 'long' });
/** Una hora que no se confunda: «9:00 de la mañana», y no «9:00», que quien la pidió para la noche puede leer sin darse cuenta. */
const aHora = (h) => { const n = Number(h.split(':')[0]), t = h.replace(/^0/, ''); return n > 12 ? t : n === 12 ? di`${t} del mediodía` : !n ? di`${t} (medianoche)` : n < 6 ? di`${t} de la madrugada` : di`${t} de la mañana`; };
const horaEn = (d) => `${dos(d.getHours())}:${dos(d.getMinutes())}`;
/** «Cada día a las 8:00», «de lunes a viernes a las 7:45». */
export function diceCuando({ hora, dias, cada, una }) {
  if (una) return `${new Date(una).toLocaleDateString(LENGUA, { weekday: 'long', day: 'numeric', month: 'long' })}, ${aHora(horaEn(new Date(una)))}`; if (cada) return cada === 60 ? di`cada hora` : di`cada ${cada} minutos`; const s = new Set(dias);
  return s.size === 7 ? di`cada día a las ${aHora(hora)}` : s.size === 5 && LABORABLES.every((d) => s.has(d)) ? di`de lunes a viernes a las ${aHora(hora)}` : di`cada ${enLista([...s].sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7)).map(nombreDia))} a las ${aHora(hora)}`;
}

const DONDE = () => join(MIO, 'rutinas'), archivo = (id) => join(DONDE(), id, 'rutina.json'), guarda = (x) => guardaEntero(archivo(x.id), JSON.stringify(x, null, 1));
export const rutinas = () => { const d = DONDE(); return existsSync(d) ? readdirSync(d).map((id) => { try { return JSON.parse(readFileSync(archivo(id), 'utf8')); } catch { return undefined; } }).filter(Boolean).sort((a, b) => Date.parse(b.hecha) - Date.parse(a.hecha)) : []; };
export const quitaRutina = async (id) => { if (!rutinas().some((x) => x.id === id)) return false; await tira(join(DONDE(), id)); return true; };
/** Apunta una: `que` es lo que se pide con palabras, o `guia`, lo que ya se le ha enseñado, con sus `valores`. Si `que` lo ha redactado una IA, `suyo` es lo que de eso había dicho la persona. */
export async function nuevaRutina({ que, suyo, guia, valores, hora, dias, cada, una }) {
  if (!guia && !String(que ?? '').trim()) throw new Error(di`Dime qué hay que hacer: «cada mañana a las 8 mira mi-periodico.com y hazme un resumen».`); if (guia && !existsSync(join(guia, 'guia.json'))) throw new Error(di`No encuentro esa guía.`);
  if (!una && !cada && !/^([01]?\d|2[0-3]):[0-5]\d$/.test(hora ?? '')) throw new Error(di`La hora se escribe así: 08:30.`); if (cada && !(cada >= 30)) throw new Error(di`Como mucho, cada media hora.`);
  const l = una || cada ? undefined : [...new Set((dias?.length ? dias : TODOS).map(Number))].filter((d) => d >= 0 && d < 7), x = { id: Date.now().toString(36), que: String(que ?? '').trim(), ...(suyo !== undefined && { suyo }), ...(guia && { guia: resolve(guia), valores, titulo: JSON.parse(readFileSync(join(guia, 'guia.json'), 'utf8')).titulo }), ...(una ? { una } : cada ? { cada: Math.round(cada) } : { hora: hora.padStart(5, '0'), dias: l }), hecha: new Date().toISOString(), activa: true };
  x.proxima = siguiente(x); if (!x.proxima) throw new Error(di`Esa hora ya ha pasado.`); await mkdir(join(DONDE(), x.id), { recursive: true, mode: 0o700 }); await guarda(x);
  return { x, dice: `${di`Hecho: lo haré ${diceCuando(x)}.`}${una ? '' : ` ${di`La primera vez, ${new Date(x.proxima).toLocaleString(LENGUA, { weekday: 'long', day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit' })}.`}`}` };
}

/**
 * Si lo que pone en la rutina dice una hora y está puesta a la de doce horas antes o después: hubo un tiempo en que «cada noche a las 9» se guardaba como las 9 de la mañana. Solo se sabe de las que llevan la hora escrita en lo que hay que hacer (al apuntarla, lo normal es quitarla de ahí) y dejan claro qué parte del día es: con «cada día a las 9» puesta a las 21:00 no se duda, que las 9 pueden ser de la noche.
 * No se cambia sola: devuelve las dos, { puesta, dicha, dice }, para que lo diga la persona.
 */
export function dudaHora(x) {
  if (!x.activa || x.horaVista || (!x.hora && !x.una)) return undefined; const y = cuandoDe(x.que ?? ''), dicha = y?.hora ?? (y?.una && horaEn(new Date(y.una))), puesta = x.hora ?? horaEn(new Date(x.una)), resto = y?.que ?? '', cuando = resto && liso(x.que).endsWith(liso(resto)) ? x.que.trim().slice(0, -resto.length) : x.que ?? '', claro = /noche|tarde|madrugada|mediod[ií]a|(?:cada|por la|de la|todas las) mañanas?|night|evening|afternoon|morning|noon|\d\s*[ap]\.?m\b/i.test(cuando) || Number(dicha?.slice(0, 2)) > 12, min = (h) => h.split(':').reduce((a, b) => a * 60 + Number(b), 0);
  return dicha && claro && Math.abs(min(dicha) - min(puesta)) === 720 ? { puesta, dicha, dicePuesta: aHora(puesta), diceDicha: aHora(dicha), dice: di`¿A qué hora la quieres? Está puesta a las ${aHora(puesta)}, pero en lo que pediste parece que es a las ${aHora(dicha)}.` } : undefined;
}
/** Lo que ha contestado la persona a esa duda: a qué hora la quiere. */
export async function ponHora(id, hora) {
  const x = rutinas().find((y) => y.id === id), d = x && dudaHora(x); if (!d || ![d.puesta, d.dicha].includes(hora)) throw new Error(di`Eso ya no está.`); x.horaVista = true;
  if (hora !== d.puesta) { if (x.una) { const u = new Date(x.una); u.setHours(u.getHours() + (d.dicha > d.puesta || Number(d.dicha.slice(0, 2)) === 0 ? 12 : -12)); x.una = u.toISOString(); } else x.hora = hora; x.proxima = siguiente(x); if (!x.proxima) throw new Error(di`Esa hora ya ha pasado.`); }
  await guarda(x); return di`Hecho: lo haré ${diceCuando(x)}.`;
}

const palabras = (t) => liso(t).match(/[\p{L}\d]+/gu) ?? [], cifras = (t) => (t.match(/\d+/g) ?? []).join(), parecidas = (a, b) => { const x = new Set(palabras(a)), y = new Set(palabras(b)), n = [...x].filter((w) => y.has(w)).length; return cifras(a) === cifras(b) && n >= 0.8 * Math.min(x.size, y.size); };
/** Lo que pone en la página, sin menús ni botones sueltos: las frases que se comparan de una vez para otra. */
const frasesDe = (t) => [...new Set(t.split('\n').slice(1).map((l) => { const [, a, b] = /^\s*[a-z]+(?: "(.+)"(?: \[[^\]]*\])*)?(?:: (.+))?$/.exec(l) ?? []; return (b ?? a ?? '').trim().slice(0, 300); }).filter((l) => palabras(l).length > 2))].slice(0, 400);
/** Una IA pequeña no compara bien dos textos: lo que ha cambiado desde la última vez se le da hecho. */
export function loNuevo(texto, antes) { const hay = frasesDe(texto), van = antes && hay.filter((l) => !antes.some((a) => parecidas(l, a))), titulares = [...texto.matchAll(/^\s*heading "(.+?)"/gm)].map(([, t]) => t); return { hay, titulares: van && titulares.filter((t) => van.includes(t)), dice: !antes ? '' : van.length ? `${di`Esto es nuevo, no estaba la última vez. Cuéntaselo lo primero, y dile que es nuevo`}:\n${van.slice(0, 40).map((l) => `- ${l}`).join('\n')}` : di`En esta página no hay nada nuevo desde la última vez: empieza por decírselo.` }; }

/** La hace una vez, sin nadie delante. Devuelve { estado, dice, foto }: `espera` es que ha llegado a algo que solo puede confirmar la persona. */
export async function hazla(x, { ia = buscaIA, avisa = () => {}, senal } = {}) {
  const dame = () => (typeof ia === 'function' ? ia() : ia);
  if (x.guia) { const r = await decide(await haz(x.guia, x.valores ?? {}, { sinVentana: true, avisa, ia: dame, senal }), { senal }); if (r.estado === 'hecho') return { estado: 'hecho', dice: `${r.tapa(r.dice)}${r.archivos.length ? `\n${r.archivos.join('\n')}` : ''}`, foto: r.fotoSin ?? r.foto }; if (r.estado === 'dejado') return { estado: 'dejado', dice: r.dice }; await r.deja?.(); return r.estado === 'pregunta' ? { estado: 'espera', dice: r.tapa(r.dice), foto: r.fotoSin ?? r.foto } : { estado: 'mal', dice: r.tapa?.(r.dice) ?? r.dice, foto: r.fotoSin ?? r.foto }; }
  const suya = await dame(); if (!suya) return { estado: 'sin ia', dice: di`No había ninguna IA en marcha en el ordenador` }; const [{ charla }, { maletin }] = await Promise.all([import('./pide.mjs'), import('./mcp.mjs')]), m = maletin({ quien: () => 'Testarudo', conVista: () => true, ia: dame, enCasa: true }), dichos = [], deAntes = await readFile(join(DONDE(), x.id, 'leido.json'), 'utf8').then(JSON.parse, () => ({})), leido = {}, nuevos = []; let vista, mal, compara;
  // Lo que lee en cada página se compara con lo de la última vez
  const conMemoria = (t) => ({ ...t, async haz(...a) { const r = await t.haz(...a), u = r?.texto && !r.mal && /^\S.*?(https?:\/\/\S+)/.exec(r.texto)?.[1]; if (!u) return r; const { hay, dice, titulares } = loNuevo(r.texto, leido[u] ? undefined : deAntes[u]); if (titulares) { compara = true; nuevos.push(...titulares); } leido[u] = [...new Set([...(leido[u] ?? []), ...hay])].slice(0, 400); return dice ? { ...r, texto: `${r.texto}\n\n${dice}` } : r; } });
  const c = charla({ m: { get tools() { return m.tools.filter((t) => !['ensena', 'avisa', 'rutina', 'prueba', 'boton', 'programa'].includes(t.name)).map((t) => (t.name === 'navega' ? conMemoria(t) : t)); }, cierra: m.cierra }, buscaIa: async () => suya, sale(y) { if (y.hace) avisa(y.hace); if (y.dice) dichos.push(y.dice); if (y.mal) mal = y.mal; if (y.vista) vista = y.vista; } });
  try {
    await c.pide([x.que, di`Esto te lo pide cada cierto tiempo y ahora no está delante: no le preguntes nada, hazlo y cuéntale el resultado.`, x.ultima?.estado === 'hecho' ? di`La última vez le contaste esto: «${corta(x.ultima.dice, 1000)}». Al abrir cada página verás qué hay nuevo desde entonces: empieza por eso.` : ''].filter(Boolean).join('\n\n'), senal, undefined, x.suyo ?? x.que); // ni lo que redactó una IA ni lo de la última vez cuentan como dicho por la persona
    const foto = c.espera && vista?.id ? await m.tools.find((t) => t.name === 've').haz({ id: vista.id }).then((r) => r.foto, () => undefined) : undefined; if (c.espera) return { estado: 'espera', dice: vista?.dice ?? '', foto }; if (dichos.length && Object.keys(leido).length) await writeFile(join(DONDE(), x.id, 'leido.json'), JSON.stringify(Object.fromEntries(Object.entries(leido).slice(0, 20)))); const novedad = compara && /resum|noticia|nuev|noved|anunci|summar|news?\b|latest/i.test(x.que) ? (nuevos.length ? `**${di`Nuevo desde la última vez`}:** ${nuevos.slice(0, 3).join(' · ')}${nuevos.length > 3 ? '…' : ''}\n\n` : `${di`Nada nuevo desde la última vez.`}\n\n`) : ''; // que quede claro aunque la IA no lo diga
    return dichos.length ? { estado: 'hecho', dice: `${novedad}${dichos.at(-1)}${c.sinVer ? `\n\n${SIN_VER(c.sinVer)}` : ''}` } : { estado: 'mal', dice: mal ?? di`No ha contado nada` };
  } finally { await c.cierra(); }
}

/** Lo que la persona ha pedido desde el móvil con Testarudo cerrado: se hace ahora y se le contesta allí. */
export async function delMovil({ ia = buscaIA, avisa = () => {}, senal } = {}) {
  const l = await encargosDeAntes(); if (!l.length) return 0; const [{ charla, sinIa }, { maletin }] = await Promise.all([import('./pide.mjs'), import('./mcp.mjs')]), m = maletin({ quien: () => 'Testarudo', conVista: () => true, ia, enCasa: true }), salen = [];
  const c = charla({ m, buscaIa: async () => (typeof ia === 'function' ? ia() : ia), sale(x) { if (x.hace) avisa(x.hace); else salen.push(x.falta ? { dice: sinIa(x.duda, m.tools) } : x); } }), saca = () => salen.splice(0);
  try { for (const t of l) { avisa(`«${t}»`); await conversa(t, { senal, sigueViva: (id) => c.espera === id, dime: async (x) => { await c.pide(x, senal); return [...saca(), ...(c.sinVer ? [{ dice: SIN_VER(c.sinVer) }] : [])]; }, contesta: async (a) => { const { r, sigue } = await c.contesta(a, senal); await sigue?.(); return [...(r.vista ? [{ vista: r.vista }] : r.texto ? [{ mal: r.texto }] : []), ...saca()]; } }); } } finally { await c.cierra(); } return l.length;
}
/** Lo último que ha contado una. */
export async function apunta(id, { estado, dice = '', foto }) { const x = rutinas().find((y) => y.id === id); if (!x) return; if (foto) await writeFile(join(DONDE(), id, 'foto.jpg'), foto); await guarda({ ...x, ultima: { estado, dice: corta(dice, 8000), cuando: new Date().toISOString(), foto: !!foto } }); }
/** Hace las que tocan, o solo `cual`, y avisa de cada una. `haga` es cómo se hace una: en la portada, las guías van a la cola, donde la persona puede contestar. */
export async function tanda({ cual, ahora = Date.now(), ia = buscaIA, avisale = notifica, avisa = () => {}, senal, enlace, haga = hazla } = {}) {
  const leToca = (x) => x.activa && x.proxima <= ahora, van = (x) => (cual ? x.id === cual : leToca(x)), salen = [], pasaTurno = (x) => { x.proxima = siguiente(x, Math.max(ahora, Date.now())); if (!x.proxima) x.activa = false; };
  for (const { id } of rutinas().filter(van)) {
    const mira = () => rutinas().find((x) => x.id === id && van(x)); if (!mira()) continue; // puede que la acabe de hacer otro Testarudo que esté abierto, o que ya no esté
    const suelta = await candado(join(DONDE(), id, 'haciendo')); if (!suelta) { if (cual) throw new Error(di`Ya la está haciendo otra ventana de Testarudo.`); continue; }
    try {
      const x = mira(); if (!x) continue; const tocaba = leToca(x);
      if (!cual) { pasaTurno(x); await guarda(x); } // antes de empezar: si se corta a medias, no se repite sin parar
      const r = await haga(x, { ia, avisa, senal }).catch((e) => ({ estado: 'mal', dice: e.message })), sinIa = r.estado === 'sin ia' && !cual && (x.intentos ?? 0) < 3; if (!rutinas().some((y) => y.id === x.id)) continue; // la ha quitado mientras tanto
      if (sinIa) { x.intentos = (x.intentos ?? 0) + 1; x.proxima = Math.min(x.proxima ?? Infinity, Date.now() + 10 * 60000); x.activa = true; await guarda(x); continue; } // el ordenador se acaba de encender y la IA todavía no: se vuelve a probar en un rato
      if (cual && tocaba && r.estado !== 'sin ia') pasaTurno(x); // «hazla ahora» cuando ya le tocaba: esa era su vez
      delete x.intentos; await guarda(x); await apunta(x.id, r); salen.push({ x, ...r });
      const nombre = corta(x.titulo ?? x.que, 60); await avisale({ titulo: r.estado === 'hecho' ? di`Ya está: ${nombre}` : r.estado === 'espera' ? di`Falta que digas que sí: ${nombre}` : r.estado === 'dejado' ? di`Lo he dejado sin hacer: ${nombre}` : di`No ha podido ser: ${nombre}`, texto: r.dice ?? '', donde: enlace?.(x) }, { x, estado: r.estado });
    } finally { await suelta(); }
  }
  return salen;
}

if (process.argv[1] && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) (async () => { // sin esperarlo aquí: lo que carga después puede necesitar este mismo archivo, y se quedarían esperándose los dos
  const args = process.argv.slice(2), dicho = args.filter((x) => !x.startsWith('--')).join(' '), op = (n) => args.find((y) => y.startsWith(`--${n}=`))?.slice(n.length + 3), l = rutinas(), cual = (n) => { const x = l[Number(n) - 1]; if (!x) throw new Error(di`No hay ninguna con ese número. Con «testarudo cada» salen todas.`); return x; };
  try {
    if (op('quita')) { const x = cual(op('quita')); await quitaRutina(x.id); console.log(di`Quitada: ${x.titulo ?? x.que}`); }
    else if (op('hora')) { const [n, h = ''] = op('hora').split(','); console.log(await ponHora(cual(n).id, h.trim().padStart(5, '0'))); }
    else if (op('ya')) for (const r of await tanda({ cual: cual(op('ya')).id, avisale: async () => {}, avisa: (t) => console.log(`   ${t}`) })) console.log(`\n${r.dice}`);
    else if (dicho) { const x = cuandoDe(/^(cada|todos|todas|los|de|a|every|each|on|from|at)\s/i.test(dicho) ? dicho : `${di`cada`} ${dicho}`) ?? cuandoDe(dicho); if (!x) throw new Error(di`Dime cada cuánto y qué: testarudo cada "mañana a las 8 mira mi-periodico.com y hazme un resumen"`); console.log((await nuevaRutina(x)).dice); if (!(await puesto())) console.log(di`Se hace mientras Testarudo está abierto. Para que se haga siempre: testarudo avisa --siempre`); }
    else console.log(l.length ? l.map((x, i) => `${String(i + 1).padStart(3)}. ${x.titulo ?? x.que}\n     ${x.activa ? di`${diceCuando(x)}. La próxima, ${new Date(x.proxima).toLocaleString(LENGUA, { weekday: 'long', hour: 'numeric', minute: '2-digit' })}` : di`Terminada`}${dudaHora(x) ? `\n     ${dudaHora(x).dice} testarudo cada --hora=${i + 1},${dudaHora(x).dicha}  |  --hora=${i + 1},${dudaHora(x).puesta}` : ''}${x.ultima ? `\n     ${corta(x.ultima.dice.replace(/\s+/g, ' '), 300)}` : ''}`).join('\n') : `${di`No hay ninguna rutina. Por ejemplo:`}\n  testarudo cada "${di`mañana a las 8 mira mi-periodico.com y hazme un resumen`}"`);
  } catch (e) { console.log(`\n${e.message}`); process.exitCode = 1; }
  process.exit();
})();
