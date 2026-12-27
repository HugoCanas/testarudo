// Prueba: haces algo UNA vez en una web y salen la guía con fotos y el vigilante. Sin IA.
import { mkdir } from 'node:fs/promises';
import { lanza } from '../../ajustes.mjs'; import * as web from '../../manos-web.mjs'; import { color, guarda, libro } from '../../manual.mjs'; import { cuaderno } from '../../testarudo.mjs';

/** Dentro de la página: apunta lo que hace la persona, con las palabras que ella ve. */
const escucha = () => {
  const ROL = { A: 'link', BUTTON: 'button', SELECT: 'combobox', TEXTAREA: 'textbox', SUMMARY: 'button' }, DE_TIPO = { checkbox: 'checkbox', radio: 'radio', submit: 'button', button: 'button', search: 'searchbox', number: 'spinbutton' };
  const limpia = (t) => (t ?? '').replace(/\s+/g, ' ').trim(), rol = (e) => e.getAttribute('role') ?? (e.tagName === 'INPUT' ? DE_TIPO[e.type] ?? 'textbox' : ROL[e.tagName]);
  const nombre = (e) => limpia(e.getAttribute('aria-label') || e.getAttribute('aria-labelledby')?.split(' ').map((i) => document.getElementById(i)?.textContent).join(' ') || (e.labels?.[0] && [...e.labels[0].childNodes].filter((n) => n !== e && !n.contains?.(e)).map((n) => n.textContent).join(' ')) || (/^(INPUT|SELECT|TEXTAREA)$/.test(e.tagName) ? e.placeholder || e.title : e.innerText || e.title));
  const di = (accion, e, texto) => window.apunta({ accion, en: `${rol(e)} "${nombre(e)}"`, ...(texto !== undefined && { texto }) });
  const SE_ESCRIBE = (e) => e.matches('textarea,select,input:not([type=checkbox],[type=radio],[type=submit],[type=button])');
  addEventListener('click', (ev) => { const e = ev.composedPath()[0].closest?.('a,button,summary,input,[role=button],[role=link],[role=tab],[role=menuitem],[role=checkbox],[role=radio],[role=switch]'); if (e && !SE_ESCRIBE(e)) di('pulsa', e); }, true);
  addEventListener('input', (ev) => { const e = ev.composedPath()[0]; if (e.tagName === 'SELECT') di('elige', e, limpia(e.selectedOptions[0].textContent)); else if (SE_ESCRIBE(e)) di('escribe', e, e.type === 'password' ? 'tu contraseña' : e.value); }, true);
};
/** Abre la web y deja hacer a la persona. Devuelve sus pasos. */
export async function graba(url, persona) {
  const n = await lanza(), pasos = [];
  try {
    const p = await n.newPage({ viewport: { width: 1280, height: 800 }, locale: 'es-ES' });
    await p.exposeFunction('apunta', (x) => { const u = pasos.at(-1); if (x.accion !== 'pulsa' && u?.accion === x.accion && u.en === x.en) u.texto = x.texto; else pasos.push(x); }); // lo que se va escribiendo es un solo paso
    await p.addInitScript(escucha); await p.goto(url); await persona(p);
  } finally { await n.close(); }
  return pasos;
}
/** La guía: Testarudo repite los pasos, hace las fotos y las pinta con el molde del Manual. */
export async function guia(url, pasos, titulo, nombre, destino) {
  await mkdir(destino, { recursive: true });
  const c = Object.assign(cuaderno(url), { donde: url }), l = libro(c); let portada; await c.usar({ pasos });
  const { foto } = await web.pasada(url, [], { async mira(p, m) { if (m === 'fin') portada = (await web.enfoca(p, [])).foto; } }), fin = c.pasadas[0].hechos.at(-1);
  const sale = /heading "([^"]+)"/.exec(fin.cambios.filter((x) => /^(\+|aparece|sale)/i.test(x)).join('\n') || fin.cambios.join('\n'))?.[1];
  const r = await l.apartado({ titulo, para: `Son ${pasos.length} pasos.`, final: sale ? `Al acabar pone «${sale}».` : 'Al acabar queda así.', pasada: 1 }); if (!l.apartados.length) throw new Error(r.texto);
  return guarda(destino, { nombre, que: `Cómo ${titulo[0].toLowerCase()}${titulo.slice(1)}, paso a paso.`, carpeta: url, foto: portada, marca: color(foto), mide: [16, 20].map((x) => foto.readUInt32BE(x)), movil: false, apartados: l.apartados }, () => {});
}
/** El vigilante: repite los mismos pasos otro día y solo dice algo si ya no salen igual. */
export async function vigila(url, pasos, antes) {
  const r = await web.pasada(url, pasos), i = r.hechos.findIndex((h) => h.error || h.sucesos.some((s) => /^ERROR/.test(s))), h = r.hechos[i];
  if (h) return { bien: false, dice: `Se queda en el paso ${i + 1}, «${web.dicho(h.paso)}»: ${(h.error ?? h.sucesos.find((s) => /^ERROR/.test(s))).split('\n')[0]}`, texto: r.texto, foto: r.foto };
  return { bien: antes === undefined || r.texto === antes, dice: antes === undefined || r.texto === antes ? 'Sigue funcionando' : 'Llega al final, pero ya no pone lo mismo', texto: r.texto, foto: r.foto };
}
