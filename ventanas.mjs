// Los ojos y las manos en los programas de Windows, y la grabadora que apunta lo que alguien hace en ellos: el Bloc de notas, Word, el Explorador o el programa de la empresa.
// Mirar la pantalla y mover el ratón es cosa de windows/ventanas.cs, y leer las letras de una foto, de windows/letras.ps1. Los dos usan solo lo que ya trae Windows, y nada sale del ordenador.
import { spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createInterface } from 'node:readline';
import { fileURLToPath } from 'node:url';
import { escenario } from './escenas.mjs';
import { di } from './idioma.mjs';
import { personales } from './oye.mjs';

export const ES_WINDOWS = process.platform === 'win32';
const POWERSHELL = join(process.env.SystemRoot ?? 'C:\\Windows', 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe');
const abre = (f) => spawn(POWERSHELL, ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-File', fileURLToPath(new URL(`windows/${f}`, import.meta.url))], { windowsHide: true });

/**
 * Los arranca. `pide(que, datos)` espera la respuesta: `ventanas`, `arbol`, `clic`, `letras`, `teclas`, `foto`… `manda` no espera nada. Un programa colgado no contesta nunca: pasado el `tope`, se cierran y queda dicho en `muerto`.
 * Lo que cuenta por su cuenta (cada paso que da la persona, los botones de la ventanita) va a `oye`.
 */
export async function ventanas({ oye = () => {}, tope = 20000, arranca } = {}) {
  if (!ES_WINDOWS && !arranca) throw new Error(di`Esto solo funciona en Windows.`);
  const p = arranca?.() ?? abre('ventanas.ps1'), espera = new Map(); let n = 0, queja = '', muerto, listo, mal;
  const vivo = new Promise((ok, no) => { listo = ok; mal = no; }), acaba = (e) => { if (muerto) return; muerto = e; mal(muerto); for (const x of espera.values()) x.mal(muerto); espera.clear(); };
  p.stderr.setEncoding('utf8').on('data', (d) => { queja = (queja + d).slice(-3000); });
  p.on('error', acaba).on('exit', () => acaba(new Error(di`Windows no me ha dejado mirar los programas: ${queja.trim().split('\n').slice(0, 4).join(' ') || '?'}`))); p.stdin.on('error', () => {});
  createInterface({ input: p.stdout }).on('line', (l) => {
    let x; try { x = JSON.parse(l); } catch { return; }
    if (x.que === 'vivo') return listo();
    const e = x.id && espera.get(x.id); if (!e) return oye(x);
    espera.delete(x.id); return x.que === 'mal' ? e.mal(new Error(x.dice)) : e.ok(x.sale);
  });
  const manda = (que, x) => { if (!muerto) p.stdin.write(`${JSON.stringify({ que, ...x })}\n`); };
  await vivo;
  const pide = (que, x) => new Promise((ok, no) => {
    if (muerto) return no(muerto); const id = ++n, reloj = setTimeout(() => { acaba(new Error(di`Ese programa no contesta. Puede que se haya quedado colgado.`)); p.kill(); }, tope + (x?.texto?.length ?? 0) * 40); // escribir un texto largo lleva su tiempo
    espera.set(id, { ok: (v) => { clearTimeout(reloj); ok(v); }, mal: (e) => { clearTimeout(reloj); no(e); } }); return manda(que, { id, ...x });
  });
  return { pid: p.pid, manda, pide, get muerto() { return !!muerto; }, cierra() { manda('para'); p.stdin.end(); const reloj = setTimeout(() => p.kill(), 2000); reloj.unref?.(); p.on('exit', () => clearTimeout(reloj)); } };
}

/** Lo que se lee en cada foto, sin internet: por cada ruta, sus renglones, y en cada uno sus palabras, { t, c: [x, y, ancho, alto] }. Si Windows no tiene con qué leer, listas vacías. */
export async function lee(rutas) {
  if (!ES_WINDOWS || !rutas.length) return rutas.map(() => []);
  const p = abre('letras.ps1'), sale = []; let primera = true, listo; const todo = new Promise((ok) => { listo = ok; });
  p.stdin.on('error', () => {}); p.on('error', listo).on('exit', listo);
  createInterface({ input: p.stdout }).on('line', (l) => { if (primera) { primera = false; if (!l.startsWith('listo')) listo(); return; } try { sale.push(JSON.parse(l)); } catch { sale.push([]); } if (sale.length === rutas.length) listo(); });
  p.stdin.write(`${rutas.join('\n')}\n`); const tope = setTimeout(listo, 20000 + rutas.length * 4000);
  await todo; clearTimeout(tope); p.stdin.end(); return rutas.map((_, i) => sale[i] ?? []);
}

/** Los programas del menú Inicio: { nombre, id }. Con el `id` se abren igual que pulsándolos ahí. */
export async function instalados() {
  if (!ES_WINDOWS) return []; const p = abre('instalados.ps1'), l = [], fin = new Promise((ok) => { p.on('error', ok).on('close', ok); }), tope = setTimeout(() => p.kill(), 20000); p.stdin.on('error', () => {}); p.stdin.end();
  createInterface({ input: p.stdout }).on('line', (t) => { try { const x = JSON.parse(t); if (x.nombre && x.id) l.push(x); } catch { /* un renglón suelto */ } }); await fin; clearTimeout(tope); return l;
}

const { DE_CAMPO, DE_VALOR } = personales(), DE_ARCHIVO = /^(1001|1148|FileNameControlHost)$/; // la casilla del nombre al guardar un archivo
/** Si lo que se ha escrito en esa casilla es de la persona, qué es: su correo, su DNI… */
export function datoDe(nombre, valor = '', id = '') {
  if (DE_ARCHIVO.test(id)) return undefined;
  return DE_CAMPO.find(([, r]) => r.test(nombre) || r.test(id))?.[0] ?? DE_VALOR.find(([, r, vale = () => true]) => (valor.match(r) ?? []).some((x) => vale(x) && x.length > valor.trim().length * 0.6))?.[0];
}

const FAMILIA = { a: 'aáàâä', e: 'eéèêë', i: 'iíìîï', o: 'oóòôö', u: 'uúùûü', n: 'nñ', c: 'cç' };
/** Cómo encontrar algo de la persona aunque salga en mayúsculas, sin acentos o, si es un número, partido con espacios. */
export function comoSeLee(v) {
  const fijo = (s) => [...s.normalize('NFC')].map((x) => { const f = FAMILIA[x.normalize('NFD')[0].toLowerCase()]; return f ? `[${f}]` : /\s/.test(x) ? '\\s+' : x.replace(/[.*+?^${}()|[\]\\]/, '\\$&'); }).join(''), cifras = v.replace(/[\s.-]/g, ''), n = /^\+?\d{4,}$/.test(cifras) && cifras.replace(/^\+\d\d(?=\d{9}$)/, '');
  return n ? new RegExp(`(?<!\\d)(?:\\+\\d{2}[ .-]?)?${[...n].map(fijo).join('[ .-]?')}(?!\\d)`, 'gu') : v.length > 5 ? new RegExp(fijo(v), 'giu') : new RegExp(`(?<![\\p{L}\\d])${fijo(v)}(?![\\p{L}\\d])`, 'giu');
}
/** De los renglones leídos en una foto, los trozos que enseñan algo de alguien: los que tienen pinta de correo, teléfono, DNI o tarjeta, y lo que haya escrito esta persona en esas casillas. En tanto por ciento de la foto. */
export function deAlguien(renglones, [ancho, alto], mios = []) {
  const propios = mios.filter(([v]) => v.trim().length > 2).map(([v, d]) => [d, comoSeLee(v.trim())]), sale = [];
  for (const r of renglones) {
    let t = ''; const sitios = r.map((p) => { const de = t ? t.length + 1 : 0; t += (t ? ' ' : '') + p.t; return [de, t.length, p.c]; });
    for (const [dato, regla, vale = () => true] of [...DE_VALOR, ...propios]) for (const m of t.matchAll(regla)) {
      if (!vale(m[0])) continue; const l = sitios.filter(([a, b]) => a < m.index + m[0].length && b > m.index).map(([, , c]) => c);
      const x = Math.min(...l.map((c) => c[0])), y = Math.min(...l.map((c) => c[1])), x2 = Math.max(...l.map((c) => c[0] + c[2])), y2 = Math.max(...l.map((c) => c[1] + c[3])), a = (y2 - y) * 0.2;
      sale.push([...[(x - a) / ancho, (y - a) / alto, (x2 - x + 2 * a) / ancho, (y2 - y + 2 * a) / alto].map((v) => Math.round(v * 1e4) / 100), dato]);
    }
  }
  return sale;
}
/** Lo que pone justo donde se ha pulsado, para los programas que no dicen cómo se llaman sus botones. `punto` va en tanto por ciento. */
export function loQuePone(renglones, [ancho, alto], punto) {
  if (!punto) return undefined; const [px, py] = [(punto[0] / 100) * ancho, (punto[1] / 100) * alto], sale = [];
  for (const r of renglones) { let u; for (const { t, c: [x, y, w, h] } of r) { if (u && x - u.x2 < h * 0.9) { u.t += ` ${t}`; u.x2 = x + w; u.y = Math.min(u.y, y); u.y2 = Math.max(u.y2, y + h); } else sale.push(u = { t, x, y, x2: x + w, y2: y + h }); } } // palabras muy separadas son botones distintos
  const cerca = (u) => { const a = (u.y2 - u.y) * 0.6; return px > u.x - a && px < u.x2 + a && py > u.y - a && py < u.y2 + a; }, u = sale.find(cerca); if (!u || u.t.length > 60 || !/[\p{L}\d]/u.test(u.t)) return undefined;
  const a = (u.y2 - u.y) * 0.35; return { nombre: u.t, caja: [(u.x - a) / ancho, (u.y - a) / alto, (u.x2 - u.x + 2 * a) / ancho, (u.y2 - u.y + 2 * a) / alto].map((v) => Math.round(v * 1e4) / 100) };
}

const DE_ESCRIBIR = /^(textbox|combobox|spinbutton) /, nombreDe = (en) => en.replace(/^[a-z]+ (?=")/, '').replace(/^"|"$/g, '');
/**
 * Escucha lo que se hace en cualquier programa y lo va juntando en escenas, igual que la grabadora de webs. Pone una ventanita con lo apuntado y los botones de quitar, pausar y terminar.
 * `ajenos` son los programas que no hay que mirar (la ventana de Testarudo), y `carpeta`, donde se dejan las fotos mientras tanto.
 */
export async function grabaVentanas({ carpeta, ajenos = [], frasea, cambia = () => {}, acaba = () => {}, avisa = () => {}, abre: conQue = ventanas, lee: leeFotos = lee }) {
  const obra = escenario(), hojas = new Map(), rutas = new Map(), mios = new Map(), programas = []; let pendiente, enCaja, alFin, listo, v; const oyendo = new Promise((ok) => { listo = ok; });
  const g = { escenas: obra.escenas, pausado: false, quita() { if (pendiente) pendiente = undefined; else obra.quita(); pinta(); }, pausa() { g.pausado = !g.pausado; pinta(); return g.pausado; } };
  const pinta = () => { v.manda('dichos', { lista: [...obra.escenas.flatMap((e) => e.pasos.map((p) => frasea(p.paso))), ...(pendiente ? [frasea(pendiente.x)] : [])], pausado: g.pausado }); cambia(g); };
  /** Cada ventana, con la última foto que se le ha hecho. */
  const hoja = (m) => { const h = hojas.get(m.ventana) ?? hojas.set(m.ventana, {}).get(m.ventana), f = { data: readFileSync(m.foto), mide: m.mide }; rutas.set(f.data, m.foto); h.antesDe = h.ultima = () => f; return h; };
  const apunta = (x) => { const { momento: m } = x; if (m.programa && !programas.includes(m.programa)) programas.push(m.programa); obra.apunta(hoja(m), x, { ...m, tapa: [] }); };
  const suelta = () => { const p = pendiente; pendiente = undefined; if (p) apunta(p.x); };
  function paso(x) {
    if (x.accion === 'escribe') {
      if (pendiente?.x.quien === x.quien) pendiente = undefined; // había pulsado en ella para escribir: no hace falta decirlo
      const nombre = nombreDe(x.en), dato = x.clave ? 'clave' : datoDe(nombre, x.texto ?? '', x.sel); suelta();
      if (dato && dato !== 'clave' && x.texto) mios.set(x.texto.trim(), dato);
      return apunta({ ...x, ...(dato ? { dato, texto: undefined } : x.texto === null ? { texto: undefined, mudo: true } : {}) });
    }
    enCaja = undefined;
    if (x.accion !== 'tecla' && DE_ESCRIBIR.test(x.en)) { suelta(); enCaja = x; if (x.accion === 'pulsa' && x.en.startsWith('combobox')) pendiente = { x }; else if (x.accion === 'menu') apunta(x); return undefined; }
    suelta(); if (x.accion === 'doble' && obra.corrige(x.quien, { accion: 'doble' })) return undefined;
    return apunta(x);
  }
  /** Al soltar el ratón se ve qué era de verdad: marcar un texto, llevar algo a otro sitio, mover una barra. */
  function corrige({ que, t, accion, quien, ...x }) {
    if (accion === 'selecciona') { if (enCaja?.quien === quien) pendiente = { x: { ...enCaja, accion, texto: x.texto } }; return; }
    obra.corrige(quien, { accion, ...x });
  }
  v = await conQue({ oye: (x) => {
    try {
      if (x.que === 'mando') return x.cual === 'acaba' ? acaba() : g[x.cual](); // quita o pausa
      if (x.que === 'fin') return alFin?.(x.momento);
      if (x.que === 'listo') return listo();
      if (x.que === 'roto') { listo(); return avisa(x.dice); }
      if (x.que === 'aviso' || x.que === 'mal') return process.env.TESTARUDO_CUENTA ? avisa(x.dice) : undefined; // tropezones de un momento: el paso siguiente sale igual
      if (x.que === 'paso' && !g.pausado) paso(x); else if (x.que === 'corrige' && !g.pausado) corrige(x); else return undefined;
      return pinta();
    } catch (e) { return avisa(e.message); }
  } });
  v.manda('graba', { carpeta, ajenos: [process.pid, ...ajenos], textos: { haz: di`Haz lo que quieras enseñar. Cuando acabes, pulsa Terminar.`, admin: di`Este programa está abierto como administrador y Windows no me deja ver lo que haces en él. Abre Testarudo también como administrador.`, quita: di`Quitar el último`, pausa: di`Pausa`, sigue: di`Seguir`, acaba: di`Terminar`, grabando: di`Grabando`, quieta: di`En pausa` } });
  const tope = setTimeout(listo, 15000); await oyendo; clearTimeout(tope); // en un ordenador lento tarda: lo que se hiciera antes se perdería

  return Object.assign(g, {
    v, cierra: () => v.cierra(),
    /** Cómo ha quedado todo. Con las fotos ya hechas, se leen sus letras: para tapar lo que sea de alguien y para saber cómo se llama lo que se ha pulsado, si el programa no lo decía. */
    async fin() {
      let tope; const m = await new Promise((ok) => { alFin = ok; tope = setTimeout(ok, 9000); v.manda('acaba'); }); clearTimeout(tope); suelta(); v.cierra();
      const l = obra.acaba(), final = m ? { foto: readFileSync(m.foto), mide: m.mide, titulo: m.titulo, tapa: [], titulares: [] } : { titulo: '', tapa: [], titulares: [] }; if (m) rutas.set(final.foto, m.foto);
      const conFoto = [...l, final].filter((e) => e.foto), leido = await leeFotos(conFoto.map((e) => rutas.get(e.foto)));
      conFoto.forEach((e, i) => {
        const r = leido[i]; e.tapa = deAlguien(r, e.mide, [...mios]);
        for (const p of e.pasos ?? []) {
          if (p.paso.dato && p.paso.dato !== 'clave' && p.caja && p.paso.accion === 'escribe') e.tapa.push([...p.caja, p.paso.dato]);
          if (nombreDe(p.paso.en)) continue; const q = loQuePone(r, e.mide, p.punto); if (q) { p.paso.en = `${/^[a-z]+ /.exec(p.paso.en)?.[0] ?? ''}"${q.nombre.replaceAll('"', "'")}"`; p.caja = q.caja; }
        }
      });
      return { escenas: l, final, programas };
    },
  });
}
