// El panel: lo que se puede hacer con la web que hay al lado, y lo que ya se ha hecho.
import { redacta } from './comun/escenas.mjs';
import { fraseador } from './comun/frases.mjs';
import { borra, guarda, todas } from './cajon.mjs';
import { graba } from './graba.mjs';
import { di, LENGUA, traduce } from './lengua.mjs';
import { rellena, vacialas } from './rellena.mjs';
import { cabe, ensena, revisa } from './revisa.mjs';

const $ = (x) => document.querySelector(x), el = (t, mas = {}, ...dentro) => { const e = Object.assign(document.createElement(t), mas); e.append(...dentro); return e; }, { frasea } = fraseador(di);
const pedida = Number(new URLSearchParams(location.search).get('tab')) || 0; // en las pruebas, el panel se abre en su propia ventana
const laDeAlLado = async () => (pedida ? chrome.tabs.get(pedida) : (await chrome.tabs.query({ active: true, currentWindow: true }))[0]);
const muestra = (cual) => { for (const x of ['inicio', 'graba', 'visto']) $(`#${x}`).hidden = x !== cual; };
const mal = (t = '') => { const p = $('#inicio .mal'); p.textContent = t; p.hidden = !t; };
let g, va; // lo que se está grabando, y para qué: 'guia' o 'fallo'

/** La web de al lado, con permiso para verla. Se pide aquí y no al instalar, y al cerrar el panel se devuelve. */
async function web() {
  mal(); if (!(await chrome.permissions.request({ origins: ['<all_urls>'] }))) { mal(di`Sin tu permiso no puedo ver la web. Pulsa otra vez y elige «Permitir».`); return undefined; }
  const t = await laDeAlLado(); if (/^https?:/.test(t?.url ?? '') && !/^https:\/\/(chromewebstore\.google\.com|chrome\.google\.com\/webstore|microsoftedge\.microsoft\.com)/.test(t.url)) return t;
  mal(di`En esta pestaña no se puede: el navegador no lo permite. Abre una web y vuelve a pulsar.`); return undefined;
}

async function pintaTuyas() {
  const l = await todas(); $('#tuyas').hidden = !l.length;
  $('.tuyas').replaceChildren(...l.map((x) => { const li = el('li', {}, el('a', { href: `guia.html?id=${x.id}`, target: '_blank', textContent: x.g.titulo, title: new Date(x.g.hecha).toLocaleDateString(LENGUA, { day: 'numeric', month: 'long' }) }), el('button', { type: 'button', className: 'quita', textContent: di`Borrar`, ariaLabel: di`Borrar ${x.g.titulo}`, async onclick(ev) { const b = ev.target; if (!b.seguro) { b.seguro = true; b.textContent = di`¿Seguro?`; setTimeout(() => { b.seguro = false; b.textContent = di`Borrar`; }, 3000); return; } await borra(x.id); await pintaTuyas(); } })); return li; }));
}

function pintaGraba() {
  const l = g.escenas.flatMap((e) => e.pasos.map((p) => frasea(p.paso))), sitio = $('#graba'); sitio.classList.toggle('quieto', g.pausado);
  sitio.replaceChildren(el('h1', { className: 'grabando', textContent: g.pausado ? di`En pausa` : di`Grabando` }), el('p', { className: 'floja', textContent: va === 'fallo' ? di`Haz en la web lo que falla. Cuando haya fallado, pulsa Terminar.` : di`Haz en la web lo que quieras enseñar. Cuando acabes, pulsa Terminar.` }),
    l.length ? el('ol', { className: 'dichos' }, ...l.map((t) => el('li', { textContent: t }))) : el('p', { textContent: di`Todavía no has hecho nada.` }),
    el('div', { className: 'mandos' }, el('button', { type: 'button', textContent: di`Quitar el último`, disabled: !l.length, onclick: () => g.quita() }), el('button', { type: 'button', textContent: g.pausado ? di`Seguir` : di`Pausa`, onclick() { g.pausado = !g.pausado; pintaGraba(); } }), el('button', { type: 'button', className: 'va', id: 'termina', textContent: di`Terminar`, onclick: termina })));
  const ol = $('.dichos'); if (ol) ol.scrollTop = ol.scrollHeight;
}
async function empieza(cual) {
  const t = await web(); if (!t) return;
  va = cual; g = { escenas: [], pausado: false }; muestra('graba');
  try { g = await graba(t, { cambia: pintaGraba, acaba: termina }); g.donde = t.url; g.lugar = t.title; pintaGraba(); await chrome.tabs.update(t.id, { active: true }); } catch (e) { g = undefined; muestra('inicio'); mal(di`No se ha podido empezar: ${e.message}`); }
}
const NAVEGADOR = (a) => [['Edge', /Edg\/(\d+)/], ['Opera', /OPR\/(\d+)/], ['Chrome', /Chrome\/(\d+)/]].map(([n, r]) => r.exec(a) && `${n} ${r.exec(a)[1]}`).find(Boolean) ?? '', SISTEMA = (a) => [['Windows', /Windows/], ['ChromeOS', /CrOS/], ['Mac', /Mac OS/], ['Linux', /Linux/]].find(([, r]) => r.test(a))?.[0] ?? '';
async function termina() {
  if (!g) return; const suya = g; g = undefined; $('#graba').replaceChildren(el('h1', { textContent: va === 'fallo' ? di`Preparando el aviso…` : di`Haciendo la guía…` }));
  const v = await suya.fin(); if (!v.escenas.length) { muestra('inicio'); return mal(di`No has hecho nada, así que no hay nada que contar.`); }
  const host = new URL(suya.donde).host.replace(/^www\./, ''), hecha = redacta(v, { titulo: va === 'fallo' ? di`Algo no va en ${host}` : suya.lugar || host, donde: suya.donde }, { di, frasea });
  if (va === 'fallo') {
    const pasos = v.escenas.flatMap((e) => e.pasos.map((p, i) => ({ ...p.paso, url: e.url, ...(p.envia && { envia: true }), ...(!i && { en1: true }) }))), { vista, agente } = v.equipo;
    hecha.fallo = { pasa: '', espera: '', malos: [...v.errores.map((e) => e.dice + (e.sitio ? ` (${e.sitio})` : '')), ...v.fallan.map((f) => `${f.que} ${f.donde}: ${f.da || di`no contesta`}`)], equipo: di`${NAVEGADOR(agente)} en ${SISTEMA(agente)}, con la ventana a ${vista[0]}x${vista[1]}.`, repite: { testarudo: 1, dice: '', empieza: suya.donde, donde: v.final.url, pone: v.final.titulares, pasos, errores: v.errores, fallan: v.fallan, equipo: v.equipo, cuando: hecha.hecha } };
  }
  const id = await guarda({ tipo: va, g: hecha }); muestra('inicio'); await pintaTuyas(); await chrome.tabs.create({ url: `guia.html?id=${id}` });
}

async function mira() {
  const t = await web(); if (!t) return;
  const sitio = $('#visto'), dice = el('p', { textContent: di`Mirando la página…` }); dice.setAttribute('role', 'status'); sitio.replaceChildren(el('h1', { textContent: di`Un momento…` }), dice); muestra('visto');
  const vuelve = () => { ensena(t.id); muestra('inicio'); }, volver = el('button', { type: 'button', textContent: di`Volver`, onclick: vuelve });
  try {
    const l = await revisa(t, { avisa: (x) => { dice.textContent = x; } }), rotas = l.filter((x) => x.grave).length;
    const mide = (x) => [x.quien, x.dice].filter(Boolean).join(': ').replace(/^\p{Ll}/u, (c) => c.toUpperCase());
    const UNO = (a, tab = t.id) => el('details', { className: a.grave ? 'rota' : '', open: a.grave }, el('summary', { textContent: a.que }), el('p', { textContent: a.importa }), el('p', { className: 'floja', textContent: a.arreglo }), ...(a.sitios.some((x) => mide(x) || x.sel) ? [el('ul', { className: 'sitios' }, ...a.sitios.slice(0, 12).map((x) => el('li', {}, el('span', { textContent: mide(x) || di`En la página` }), ...(x.sel ? [el('button', { type: 'button', textContent: di`Ver dónde`, onclick: () => ensena(tab, x.sel) })] : []))))] : []));
    const estado = el('p', { className: 'floja' }); estado.setAttribute('role', 'status');
    const movil = el('button', { type: 'button', textContent: di`¿Cabe en un móvil?`, async onclick() { movil.disabled = true; estado.textContent = di`Abriéndola con el ancho de un móvil…`; const r = await cabe(t.url).catch(() => null); movil.disabled = false; estado.textContent = r === null ? di`No se ha podido abrir.` : r.aviso ? '' : di`Sí, cabe.`; if (r?.aviso) estado.before(UNO(r.aviso, r.tab)); } });
    const texto = () => `${t.title}\n${t.url}\n\n${l.map((a) => `${a.que}\n${a.sitios.map((x) => `  - ${mide(x) || di`En la página`}`).join('\n')}`).join('\n\n')}`;
    sitio.replaceChildren(el('h1', { textContent: rotas === 1 ? di`Hay una cosa rota` : rotas ? di`Hay ${rotas} cosas rotas` : di`No he encontrado nada roto` }), el('p', { className: 'floja', textContent: t.title || t.url }), el('div', {}, ...l.map((a) => UNO(a))), el('div', { className: 'fila' }, movil), estado,
      el('div', { className: 'mandos' }, volver, el('button', { type: 'button', textContent: di`Mirar otra vez`, onclick: mira }), ...(l.length ? [el('button', { type: 'button', className: 'va', textContent: di`Copiar la lista`, async onclick(ev) { await navigator.clipboard.writeText(texto()); ev.target.textContent = di`Copiada`; } })] : [])));
  } catch (e) { sitio.replaceChildren(el('h1', { textContent: di`No se ha podido mirar` }), el('p', { textContent: e.message }), volver); }
}

/** Rellena lo que haya que rellenar. `modo`: con qué clase de datos. */
async function rellenala(modo = '') {
  const t = await web(); if (!t) return; const sitio = $('#visto'), otro = (texto, m) => el('button', { type: 'button', textContent: texto, onclick: () => rellenala(m) }), volver = el('button', { type: 'button', textContent: di`Volver`, onclick: () => muestra('inicio') }); let r;
  try { r = await rellena(t, modo); } catch (e) { return mal(di`No se ha podido: ${e.message}`); }
  if (!r.puestas) { muestra('inicio'); return mal(di`En esta página no hay nada que rellenar.`); }
  const dice = el('p', { textContent: di`Con datos inventados. No se ha enviado nada: míralo y, si quieres, envíalo tú.` }); dice.setAttribute('role', 'status');
  sitio.replaceChildren(el('h1', { textContent: r.puestas === 1 ? di`He rellenado una casilla` : di`He rellenado ${r.puestas} casillas` }), dice, ...(r.quedan.length ? [el('p', { className: 'floja', textContent: di`Estas te las dejo a ti: ${r.quedan.join(', ')}.` })] : []), el('p', { className: 'floja', textContent: di`Para ver qué aguanta, prueba con algo menos normal:` }),
    el('div', { className: 'fila' }, ...(modo ? [otro(di`Datos normales`, '')] : []), ...(modo === 'largo' ? [] : [otro(di`Textos muy largos`, 'largo')]), ...(modo === 'raro' ? [] : [otro(di`Datos raros`, 'raro')])), el('div', { className: 'mandos' }, volver, el('button', { type: 'button', textContent: di`Vaciarlas`, async onclick() { await vacialas(t, r); muestra('inicio'); } })));
  muestra('visto');
}

traduce(); $('#rellena').onclick = () => rellenala(); $('#guia').onclick = () => empieza('guia'); $('#fallo').onclick = () => empieza('fallo'); $('#revisa').onclick = mira;
const enlaza = () => chrome.runtime.connect({ name: 'panel' }).onDisconnect.addListener(enlaza); enlaza(); // al cerrarse el panel, `fondo.js` se entera y devuelve el permiso; si es él quien se ha dormido, se le despierta
await pintaTuyas(); addEventListener('focus', pintaTuyas);
