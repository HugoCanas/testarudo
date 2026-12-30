#!/usr/bin/env node
// Testarudo en el móvil, estés donde estés y sin crear ninguna cuenta: te llegan sus avisos, contestas «Sí, hazlo» en el propio aviso, y puedes pedirle cosas a la IA de tu ordenador.
// Va con ntfy (https://ntfy.sh), que es gratis y de código abierto: el ordenador deja el mensaje en un canal y el móvil lo recoge. El canal tiene un nombre al azar, y ese nombre es la llave: quien lo supiera podría leerlo.
// No sale nada del ordenador hasta que la persona lo enciende. También vale un servidor propio.
// testarudo movil                         lo enciende, y dice cómo se conecta el móvil
// testarudo movil --sin-detalle           los avisos solo dicen que hay algo nuevo
// testarudo movil --pide                  además, se le pueden pedir cosas desde el móvil (--no-pide)
// testarudo movil --servidor=https://…    con tu propio servidor de ntfy
// testarudo movil --quita                 lo apaga
import { randomInt } from 'node:crypto';
import { readFileSync, realpathSync, rmSync } from 'node:fs';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { setTimeout as pausa } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import { guardaEntero, MIO } from './ajustes.mjs';
import { urlDe } from './direcciones.mjs';
import { di } from './idioma.mjs';
import { enLetras } from './qr.mjs';

const ARCHIVO = () => join(MIO, 'movil.json'), LETRAS = 'abcdefghjkmnpqrstuvwxyz23456789', azar = (n) => Array.from({ length: n }, () => LETRAS[randomInt(LETRAS.length)]).join(''), corta = (t, n) => (t.length > n ? `${t.slice(0, n).trimEnd()}…` : t), MIA = 'ram'; // la marca de lo que manda Testarudo: en el móvil sale como 🐏
/** Cómo está puesto: { servidor, canal, vuelta, detalle, pide, visto }. Nada, si no lo ha encendido. */
export const elMovil = () => { try { return JSON.parse(readFileSync(ARCHIVO(), 'utf8')); } catch { return undefined; } };
const guarda = async (m) => { await mkdir(MIO, { recursive: true, mode: 0o700 }); await guardaEntero(ARCHIVO(), JSON.stringify(m, null, 1), { mode: 0o600 }); return m; };
/** Lo enciende, o cambia cómo está. Sin letras que se confundan y en grupos, por si hay que escribirlo a mano. */
export async function enciende({ servidor, detalle, pide } = {}) {
  const antes = elMovil(); let s = (servidor ?? antes?.servidor ?? 'https://ntfy.sh').trim().replace(/\/+$/, ''); if (!/^https?:\/\//.test(s)) s = `https://${s}`; if (!urlDe(s)) throw new Error(di`Esa dirección no está bien escrita.`);
  const nuevo = !antes || antes.servidor !== s, de = nuevo ? { servidor: s, canal: `testarudo-${[1, 2, 3, 4].map(() => azar(4)).join('-')}`, vuelta: `testarudo-r-${azar(24)}`, detalle: true, pide: false, desde: Math.floor(Date.now() / 1000) } : antes; // el canal por el que contesta es otro: así no le salen como avisos sus propias respuestas
  return guarda({ ...de, ...(detalle !== undefined && { detalle }), ...(pide !== undefined && { pide }), ...(pide && !antes?.pide && { desde: Math.floor(Date.now() / 1000) }) });
}
/** El móvil ha contestado a la prueba. */
export const ponVisto = async () => { const m = elMovil(); if (m) await guarda({ ...m, visto: true }); };
export const apaga = () => { const habia = !!elMovil(); rmSync(ARCHIVO(), { force: true }); return habia; };
/** Para conectar el móvil: con la aplicación en Android se apunta sola; en un iPhone, y sin la aplicación, por la página. */
export const enlaces = (m = elMovil()) => { const u = new URL(m.servidor); return { web: `${m.servidor}/${m.canal}`, android: `ntfy://${u.host}/${m.canal}?display=Testarudo${u.protocol === 'http:' ? '&secure=false' : ''}` }; };

/** Lo que devuelve el servidor, con algo de paciencia: si no contesta, dos veces más. */
async function deja(m, x) {
  for (let i = 0; ; i++) {
    try { const r = await fetch(m.servidor, { method: 'POST', body: JSON.stringify({ topic: m.canal, tags: [MIA], ...x }), signal: AbortSignal.timeout(15000) }); if (r.ok) return await r.json(); if (r.status < 500 && r.status !== 429) throw Object.assign(new Error(di`El servicio de avisos ha contestado ${r.status}`), { fijo: true }); throw new Error(di`El servicio de avisos ha contestado ${r.status}`); }
    catch (e) { if (e.fijo || i === 2) throw e.fijo ? e : new Error(di`No he podido avisar al móvil: ${e.name === 'TimeoutError' ? di`no contesta` : e.cause?.code ?? e.message}`); await pausa(m.pausa ?? 4000); }
  }
}
const limpio = (t) => t.replace(/\*\*(.+?)\*\*/g, '$1').replace(/^#+ /gm, '');
/** Un aviso al móvil. Si la persona ha pedido que no se cuente nada, solo dice que lo hay. */
export const alMovil = ({ titulo, texto = '', donde, ...mas }, m = elMovil()) => { if (!m) return undefined; const web = /^https?:/.test(donde ?? '') && !/^https?:\/\/(127\.|localhost)/.test(donde) && donde; return deja(m, m.detalle ? { title: corta(titulo, 200), message: corta(limpio(texto), 1500) || titulo, ...(web && { click: web, actions: [{ action: 'view', label: di`Abrir`, url: web }] }), ...mas } : { title: 'Testarudo', message: di`Hay algo nuevo. Míralo en el ordenador.` }); };

/** Lo que va llegando a un canal, uno a uno: hasta que no se acaba con uno no se pasa al siguiente. Si se corta, sigue por donde iba. */
export async function escucha(m, canal, alLlegar, { desde = Math.floor(Date.now() / 1000), senal, alConectar } = {}) {
  let ultimo = desde, espera = 1000;
  while (!senal?.aborted) {
    const corta1 = new AbortController(), fuera = () => corta1.abort(); senal?.addEventListener('abort', fuera); let reloj; const vive = () => { clearTimeout(reloj); reloj = setTimeout(fuera, 120000); }; vive(); // cada poco manda un latido: si calla dos minutos, es que se ha cortado
    try {
      const r = await fetch(`${m.servidor}/${canal}/json?since=${ultimo}`, { signal: corta1.signal }); if (!r.ok) throw new Error(String(r.status)); let resto = ''; const lee = new TextDecoder();
      for await (const c of r.body) { vive(); resto += lee.decode(c, { stream: true }); const l = resto.split('\n'); resto = l.pop(); for (const y of l) { if (!y.trim()) continue; const x = JSON.parse(y); if (x.event === 'open') { espera = 1000; alConectar?.(); } if (x.event !== 'message') continue; ultimo = x.id; await alLlegar(x); } }
    } catch { /* sin red, o cortado: se vuelve a intentar */ } finally { clearTimeout(reloj); senal?.removeEventListener('abort', fuera); }
    if (!senal?.aborted) await pausa(espera, undefined, { signal: senal }).catch(() => {}); espera = Math.min(espera * 2, 60000);
  }
}
/** Pregunta algo en el móvil, con botones, y espera. Devuelve cuál ha pulsado (0, 1…), o nada si no contesta. `alSalir` se llama en cuanto la pregunta ha salido. Cada pregunta lleva su contraseña, de un solo uso. */
export async function pregunta({ titulo, texto, opciones, tope = 15 * 60000, senal, alSalir }, m = elMovil()) {
  if (!m?.detalle) return undefined; const llave = azar(20), corta1 = new AbortController(), fin = () => corta1.abort(), reloj = setTimeout(fin, tope); senal?.addEventListener('abort', fin, { once: true }); let dicho;
  let conectado; const listo = new Promise((ok) => { conectado = ok; }), oye = escucha(m, m.vuelta, (x) => { const n = /^([a-z\d]{20}) (\d)$/.exec(x.message ?? ''); if (n?.[1] === llave && Number(n[2]) < opciones.length) { dicho = Number(n[2]); fin(); } }, { senal: corta1.signal, alConectar: () => conectado() });
  await Promise.race([listo, oye, pausa(10000)]); let puesto; // primero se pone a escuchar: si no, una respuesta muy rápida se perdería
  try { puesto = await alMovil({ titulo, texto, priority: 4, actions: opciones.slice(0, 3).map((label, i) => ({ action: 'http', label: corta(label, 40), url: `${m.servidor}/${m.vuelta}`, method: 'POST', body: `${llave} ${i}`, clear: true })) }, m); alSalir?.(); } catch (e) { fin(); clearTimeout(reloj); throw e; }
  await oye; clearTimeout(reloj); if (dicho === undefined && !senal?.aborted) await alMovil({ titulo, texto: di`Ya no lo espero: ha pasado demasiado tiempo. No he hecho nada.`, sequence_id: puesto.id, priority: 2 }, m).catch(() => {}); return dicho;
}
/** Lo que la persona escribe en el canal, y no lo que manda Testarudo. */
export const encargos = (alLlegar, { senal, m = elMovil() } = {}) => escucha(m, m.canal, async (x) => { const hay = elMovil(); if (hay?.canal !== m.canal) return; await guarda({ ...hay, desde: x.id }); if (!x.tags?.includes(MIA) && x.message?.trim()) alLlegar(x.message.trim()); }, { desde: m.desde, senal });
/** Los que han llegado mientras no había nadie escuchando. */
export async function encargosDeAntes(m = elMovil()) { if (!m?.pide) return []; const r = await fetch(`${m.servidor}/${m.canal}/json?poll=1&since=${m.desde}`, { signal: AbortSignal.timeout(15000) }), l = (await r.text()).split('\n').filter((y) => y.trim()).map((y) => JSON.parse(y)).filter((x) => x.event === 'message'); const hay = elMovil(); if (l.length && hay) await guarda({ ...hay, desde: l.at(-1).id }); return l.filter((x) => !x.tags?.includes(MIA) && x.message?.trim()).map((x) => x.message.trim()); }

const DECIDE = ['pregunta', 'elige'];
/** Lo que se ha parado a falta de la persona, preguntado en el móvil: { si } o { valor }. Nada, si no contesta a tiempo o ya lo ha hecho en el ordenador (`sigueViva`). */
export async function preguntaDe({ estado, titulo, dice, pide = [], hay }, { m = elMovil(), sigueViva = () => true, senal, tope } = {}) {
  if (!m?.detalle || !DECIDE.includes(estado) || (estado === 'elige' && !hay?.length)) return undefined; const corta1 = new AbortController(), fuera = () => corta1.abort(), mira = setInterval(() => { if (!sigueViva()) fuera(); }, 1000), dos = estado === 'elige' && hay.slice(0, 2); senal?.addEventListener('abort', fuera, { once: true });
  const n = await pregunta({ titulo: titulo || 'Testarudo', texto: [dice, ...pide.map((d) => `${d.nombre}: ${d.tapado ? `[${d.tapado}]` : d.valor}`)].filter(Boolean).join('\n'), opciones: dos ? [...dos, di`Ninguna`] : [di`Sí, hazlo`, di`No`], senal: corta1.signal, ...(tope && { tope }) }, m).finally(() => clearInterval(mira));
  return n === undefined ? undefined : dos ? (n < dos.length ? { valor: dos[n] } : { si: false }) : { si: n === 0 };
}
/** Un encargo que se hace sin nadie delante: cada vez que se para, se pregunta en el móvil y se sigue. Si no contesta, se deja sin hacer nada. */
export async function decide(r, { m = elMovil(), senal, tope } = {}) { while (m?.detalle && r.sigue && DECIDE.includes(r.estado) && (r.estado !== 'elige' || r.hay?.length)) { const x = await preguntaDe({ ...r, dice: r.tapa?.(r.dice) ?? r.dice }, { m, senal, tope }); if (!x) return r; r = x.si === false ? { tapa: r.tapa, archivos: [], ...(await r.deja()) } : await r.sigue(x.valor ? { valor: x.valor } : {}); } return r; }

const cuenta = ({ dice, mal, vista: v, texto }) => dice ?? mal ?? (v?.vista === 'encargo' ? (['hecho', 'dejado', 'falta', 'mal'].includes(v.estado) ? v.dice : undefined) : v && texto && corta(texto, 1200)); // lo que hay en una pantalla, en palabras
/** Lleva una conversación con el móvil: `dime(texto)` y `contesta(args)` devuelven lo que ha ido saliendo, y de lo que haya que decidir se pregunta con botones. */
export async function conversa(texto, { dime, contesta, sigueViva = () => true, senal, m = elMovil(), tope } = {}) {
  let salen = await dime(texto);
  for (;;) {
    const dichos = salen.map(cuenta).filter(Boolean), v = salen.findLast((x) => x.vista?.vista === 'encargo')?.vista, u = v && DECIDE.includes(v.estado) && v.id && v;
    if (dichos.length) await alMovil({ titulo: salen.at(-1).vista?.titulo ?? 'Testarudo', texto: dichos.join('\n\n') }, m); if (!u) { if (!dichos.length) await alMovil({ titulo: 'Testarudo', texto: di`Ya está.` }, m); return; }
    if (u.estado === 'elige' && !u.hay?.length) { await alMovil({ titulo: u.titulo, texto: u.dice }, m); return; }
    const x = await preguntaDe(u, { m, senal, tope, sigueViva: () => sigueViva(u.id) }); if (!sigueViva(u.id)) return; if (!x) { await contesta({ id: u.id, si: false }).catch(() => {}); return; } // si contesta en el ordenador, aquí se deja de esperar
    salen = await contesta({ id: u.id, ...x });
  }
}

if (process.argv[1] && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) {
  const args = process.argv.slice(2), hay = (n) => args.includes(`--${n}`), op = (n) => args.find((y) => y.startsWith(`--${n}=`))?.slice(n.length + 3);
  try {
    if (hay('quita')) console.log(apaga() ? di`Apagado: ya no sale nada hacia el móvil.` : di`No estaba encendido.`);
    else {
      const m = await enciende({ servidor: op('servidor'), detalle: hay('sin-detalle') ? false : hay('con-detalle') ? true : undefined, pide: hay('pide') ? true : hay('no-pide') ? false : undefined }), e = enlaces(m);
      console.log(`${enLetras(e.web)}\n${di`1. En el móvil, instala la aplicación gratuita «ntfy» (Android o iPhone).`}\n${di`2. Pulsa + y escribe este canal`}: ${m.canal}\n   ${di`O escanea el código con la cámara: se abre la página del canal, sin instalar nada`}: ${e.web}\n\n${di`Los avisos pasan por ${new URL(m.servidor).host}, un servicio gratuito y de código abierto. El nombre del canal es la llave: no se lo des a nadie.`}${m.pide ? `\n${di`Escribe en ese canal lo que necesites, y te contesto ahí mismo mientras Testarudo esté abierto.`}` : ''}`);
      console.log(`\n${di`Te mando un aviso de prueba y espero un minuto a que lo pulses…`}`); const n = await pregunta({ titulo: di`Conectado con tu ordenador`, texto: di`Aquí te llegará lo que Testarudo tenga que decirte. Pulsa el botón para comprobarlo.`, opciones: [di`Me ha llegado`], tope: 60000 }, { ...m, detalle: true }); console.log(n === 0 ? `✔ ${di`Tu móvil está conectado.`}` : di`No ha contestado. Puedes probar otra vez cuando quieras: testarudo movil`); if (n === 0) await ponVisto();
    }
  } catch (e) { console.log(`\n${e.message}`); process.exitCode = 1; }
  process.exit();
}
