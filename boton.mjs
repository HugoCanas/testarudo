#!/usr/bin/env node
// El botón «Algo no va»: se pone en tu web con una línea. Quien la usa lo pulsa cuando algo falla, escribe qué ha pasado y te llega con los pasos que ha dado, listo para que Testarudo lo repita.
// node boton.mjs [CARPETA] [--correo=hola@mi-web.com] [--github=usuario/repo] [--envia=https://…]   → deja ahí algo-no-va.js y dice qué línea hay que poner. Con --pon la pone en tus páginas
// Con --github y --web=https://mi-web.com, además, GitHub repite solo cada aviso que llegue y contesta si es verdad
import { existsSync, readdirSync, readFileSync, realpathSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { EN } from './en.mjs';
import { fraseador, junta } from './frases.mjs';
import { di, traductor } from './idioma.mjs';
import { oye } from './oye.mjs';

/** Va dentro de la web de la persona. No sale nada de la página hasta que quien la usa lo ve y pulsa «Enviar»: hasta entonces está solo en su pestaña, y se borra al cerrarla. */
function algoNoVa(suyo, EN, { oye, junta, fraseador, traductor }) {
  const MIO = 'algo-no-va', TOPE = 80; if (window.algoNoVa) return;
  const di = traductor(/^(es|ca|gl|eu)\b/i.test(document.documentElement.lang || navigator.language) ? {} : EN), { frasea } = fraseador(di), el = (t, mas = {}, ...dentro) => { const e = Object.assign(document.createElement(t), mas); e.append(...dentro); return e; };
  // Una dirección, sin lo que pueda ser de alguien: su correo, o el código con el que ha entrado
  const limpia = (u) => { const x = new URL(u, location.href); for (const [k, v] of [...x.searchParams]) if (/token|key|pass|auth|sess|code|sig|mail|tel|user|name/i.test(k) || /@/.test(v) || v.length > 40) x.searchParams.delete(k); if (!/^#[!/]?[\w\-/.]{0,60}$/.test(x.hash)) x.hash = ''; x.username = x.password = ''; return x.href; };
  const nuevo = () => ({ empieza: limpia(location.href), pasos: [], errores: [], fallan: [] }), leido = (() => { try { return JSON.parse(sessionStorage.getItem(MIO)); } catch { return null; } })(); let v = leido ?? nuevo(), ultimo = 0;
  const guarda = () => { try { sessionStorage.setItem(MIO, JSON.stringify(v)); } catch { /* no deja guardar: vale lo de esta página */ } };
  const apunta = (x) => {
    v.pasos = junta(v.pasos, x); ultimo = Date.now();
    if (v.pasos.length > TOPE) { const n = v.pasos.length - TOPE, i = Math.max(n, v.pasos.findIndex((p, k) => k >= n && p.en1)); v.pasos.splice(0, i); v.empieza = v.pasos[0]?.url ?? v.empieza; for (const l of [v.errores, v.fallan]) for (const e of l) e.tras = Math.max(0, e.tras - i); } // de lo más viejo se olvida
    guarda();
  };
  const oido = oye((x) => { if (x.que === 'paso') { const { cajas, ...m } = x.momento; const primero = v.pasos.at(-1)?.url !== limpia(m.url); apunta({ ...x, momento: undefined, url: limpia(m.url), ...(primero && { en1: true }) }); } }, { mio: MIO });
  // Cómo ha llegado a esta página, si no ha sido pulsando algo
  const [n] = performance.getEntriesByType('navigation'), u = v.pasos.at(-1);
  if (leido) { if (n?.type === 'reload') apunta({ accion: 'recarga', url: limpia(location.href) }); else if (n?.type === 'back_forward') apunta({ accion: 'atras', url: limpia(location.href) }); else if (!u || !document.referrer || new URL(document.referrer).origin !== location.origin) apunta({ accion: 've', texto: limpia(location.href), url: limpia(location.href) }); } else guarda();
  addEventListener('popstate', () => { if (Date.now() - ultimo > 600) apunta({ accion: 'atras', url: limpia(location.href) }); });
  // Lo que falla por dentro
  const mete = (l, x, igual) => { if (l.length < 20 && !l.some((y) => igual(y))) { l.push({ ...x, tras: v.pasos.length }); guarda(); } }, corto = (u) => { const x = new URL(limpia(u)); return x.origin === location.origin ? x.pathname + x.search : x.href; };
  const falla = (dice, sitio) => mete(v.errores, { dice: String(dice).slice(0, 300), ...(sitio && { sitio }) }, (y) => y.dice === dice);
  addEventListener('error', (ev) => { const e = ev.target; if (e && e !== window && (e.src || e.href)) return mete(v.fallan, { que: 'GET', donde: corto(e.src || e.href), da: 0 }, (y) => y.donde === corto(e.src || e.href)); if (ev.message && !/ResizeObserver loop|^Script error/.test(ev.message)) falla(ev.message.replace(/^Uncaught /, ''), ev.filename && `${corto(ev.filename)}:${ev.lineno}:${ev.colno}`); }, true);
  addEventListener('unhandledrejection', (ev) => falla(ev.reason?.message ?? ev.reason, /(?:https?:\/\/[^\s)]+?):(\d+):(\d+)/.exec(ev.reason?.stack ?? '')?.[0].replace(location.origin, '')));
  const manda = (que, donde) => { const p = v.pasos.at(-1); if (p && !/^(GET|HEAD|OPTIONS)$/i.test(que) && new URL(donde, location.href).origin !== 'null' && Date.now() - ultimo < 3000) { p.envia = true; guarda(); } }, mal = (que, donde, da) => mete(v.fallan, { que: que.toUpperCase(), donde: corto(donde), da }, (y) => y.donde === corto(donde) && y.da === da);
  const pide = window.fetch, abre = XMLHttpRequest.prototype.open;
  if (pide) window.fetch = function (q, mas) { const que = mas?.method ?? q?.method ?? 'GET', donde = String(q?.url ?? q), r = pide.apply(this, arguments); manda(que, donde); r.then((x) => { if (x.status >= 400) mal(que, donde, x.status); }, (e) => { if (e?.name !== 'AbortError') mal(que, donde, 0); }); return r; };
  XMLHttpRequest.prototype.open = function (que, donde) { this.addEventListener('loadstart', () => manda(que, donde)); this.addEventListener('loadend', () => { if (this.status >= 400) mal(que, donde, this.status); }); this.addEventListener('error', () => mal(que, donde, 0)); return abre.apply(this, arguments); };
  addEventListener('submit', (ev) => { if (ev.target.method === 'post') setTimeout(() => { if (!ev.defaultPrevented) manda('POST', ev.target.action); }, 0); }, true);

  // El botón y lo que se abre al pulsarlo
  const casa = document.createElement(MIO), raiz = casa.attachShadow({ mode: 'open' }), hoja = new CSSStyleSheet();
  hoja.replaceSync(`:host{all:initial;position:fixed;inset:auto ${suyo.sitio === 'izquierda' ? 'auto 16px 16px' : '16px 16px auto'};z-index:2147483646;color-scheme:light dark;--fondo:light-dark(#fff,#1b1f28);--tinta:light-dark(#171a21,#eceef2);--floja:light-dark(#565d6b,#a4abb9);--raya:light-dark(#c9ced8,#3a4150);--plano:light-dark(#f1f3f6,#262b36);--marca:light-dark(#1f4fd1,#3d6cf0);font:16px/1.5 system-ui,"Segoe UI",sans-serif;color:var(--tinta)}
*{box-sizing:border-box}[hidden]{display:none!important}button,textarea{font:inherit}button{cursor:pointer}:focus-visible{outline:3px solid var(--marca);outline-offset:2px}
.abre{display:block;border:0;border-radius:99px;padding:10px 16px;background:#1b1f28;color:#fff;font-weight:600;font-size:15px;line-height:1.2;box-shadow:0 0 0 1.5px #ffffffb3,0 4px 14px #0004}.abre:hover{background:#343b4a}
dialog{border:0;border-radius:14px;padding:24px;width:min(480px,calc(100vw - 24px));max-height:calc(100dvh - 24px);overflow:auto;background:var(--fondo);color:var(--tinta);box-shadow:0 20px 60px #0006}dialog::backdrop{background:#0008}
h2{font-size:22px;line-height:1.2;margin:0 0 14px;letter-spacing:-.01em}p{margin:0 0 14px}label{display:block;font-weight:600}textarea{display:block;width:100%;margin-top:6px;min-height:92px;padding:10px 12px;border:1.5px solid var(--raya);border-radius:9px;background:var(--fondo);color:inherit;font-weight:400;resize:vertical}
summary{cursor:pointer;font-weight:600;padding:4px 0}details{margin:14px 0}details p{color:var(--floja);margin:6px 0 10px;font-size:15px}ul{list-style:none;margin:0;padding:0;border-top:1px solid var(--raya);font-size:15px}li{display:flex;gap:10px;align-items:start;justify-content:space-between;padding:7px 0;border-bottom:1px solid var(--raya);overflow-wrap:anywhere}li button{flex:none;border:0;background:none;color:var(--floja);text-decoration:underline;padding:0;font-size:14px}
.pie{display:flex;flex-wrap:wrap;gap:10px;align-items:center}.pie button{border:0;border-radius:9px;padding:11px 18px;background:var(--plano);color:inherit;font-weight:600}.pie .si{background:var(--marca);color:#fff}.pie button:hover{filter:brightness(1.08)}[role=status]{margin:14px 0 0;font-weight:600}[role=status]:empty{display:none}
@media print{:host{display:none}}`); raiz.adoptedStyleSheets = [hoja];
  const boton = el('button', { className: 'abre', type: 'button', textContent: suyo.texto || di`Algo no va`, hidden: suyo.boton === 'no' }), caja = el('dialog'); caja.setAttribute('aria-labelledby', 't'); raiz.append(boton, caja);
  /** Todo lo que se manda, y nada más que esto. */
  const junto = (dice) => ({ testarudo: 1, dice, empieza: v.empieza, donde: limpia(location.href), pone: v.pone, pasos: v.pasos.map(({ quien, que, ...p }) => p), errores: v.errores, fallan: v.fallan, equipo: { vista: [innerWidth, innerHeight], dedo: matchMedia('(pointer:coarse)').matches, oscuro: matchMedia('(prefers-color-scheme:dark)').matches, lengua: navigator.language, agente: navigator.userAgent }, cuando: new Date().toISOString() });
  /** Lo mismo en letras y sin que ocupe, para que quepa en un correo. */
  const enLetras = async (x) => { const b = new Uint8Array(await new Response(new Blob([JSON.stringify(x)]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer()); let s = ''; for (const c of b) s += String.fromCharCode(c); return `[testarudo:${btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '')}]`; };
  const enTexto = (x) => `${x.dice || di`Algo no va.`}\n\n${di`Lo último que he hecho en ${x.empieza}`}:\n${x.pasos.map((p, i) => `${i + 1}. ${frasea(p)}`).join('\n') || '-'}${[...x.errores.map((e) => e.dice), ...x.fallan.map((f) => `${f.que} ${f.donde}: ${f.da || di`no contesta`}`)].map((t) => `\n! ${t}`).join('')}\n\n${x.equipo.agente}\n`;
  const baja = (x) => { const a = el('a', { href: URL.createObjectURL(new Blob([JSON.stringify(x, null, 1)], { type: 'application/json' })), download: `algo-no-va-${x.cuando.slice(0, 16).replace(/[T:]/g, '-')}.json` }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 9000); };
  async function pinta() {
    v.pone = oido.titulares().slice(0, 4);
    const dice = el('textarea', { rows: 3, placeholder: di`He pulsado «Pagar» y no pasa nada` }), estado = el('p', { role: 'status' }), lista = el('ul'), cuantos = el('summary'); estado.setAttribute('role', 'status');
    const fila = (t, l, x) => el('li', {}, t, el('button', { type: 'button', textContent: di`Quitar`, ariaLabel: di`Quitar: ${t}`, onclick: () => { l.splice(l.indexOf(x), 1); guarda(); repinta(); cuantos.focus(); } }));
    const repinta = () => { const n = v.pasos.length; cuantos.textContent = n === 1 ? di`Se manda también lo último que has hecho: 1 paso` : di`Se manda también lo último que has hecho: ${n} pasos`; lista.replaceChildren(...v.pasos.map((p) => fila(frasea(p), v.pasos, p)), ...v.pone.map((t) => fila(di`En la pantalla pone «${t}»`, v.pone, t)), ...v.errores.map((e) => fila(e.dice, v.errores, e)), ...v.fallan.map((f) => fila(`${f.que} ${f.donde}: ${f.da || di`no contesta`}`, v.fallan, f))); };
    const acaba = (t) => { estado.textContent = t; }, hecho = (t) => { acaba(t); si.hidden = true; no.textContent = di`Cerrar`; v = nuevo(); guarda(); };
    const si = el('button', { type: 'button', className: 'si', textContent: di`Enviar`, async onclick() {
      const x = junto(dice.value.trim()), texto = enTexto(x), titulo = (x.dice || di`Algo no va`).split('\n')[0].slice(0, 90); si.disabled = true;
      try {
        if (suyo.envia) { const r = await pide.call(window, suyo.envia, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ texto, fallo: x }) }); if (!r.ok) throw new Error(r.status); return hecho(di`Enviado. Gracias.`); }
        const letras = await enLetras(x);
        if (suyo.github) { const d = `https://github.com/${suyo.github}/issues/new?title=${encodeURIComponent(titulo)}&body=${encodeURIComponent(`${texto}\n${letras}`)}`; if (d.length < 8000) { window.open(d, '_blank', 'noopener'); return hecho(di`Se ha abierto GitHub con todo escrito: solo falta pulsar el botón de allí.`); } }
        if (suyo.correo) { const d = (cuerpo) => `mailto:${suyo.correo}?subject=${encodeURIComponent(titulo)}&body=${encodeURIComponent(cuerpo)}`; let que = d(`${texto}\n${letras}`); if (que.length > 1900) { baja(x); que = d(`${x.dice || di`Algo no va.`}\n\n${di`Adjunta a este correo el archivo que se acaba de descargar.`}`); } location.href = que; return hecho(di`Se ha abierto tu correo con todo escrito: solo falta enviarlo.`); }
        baja(x); hecho(di`Se ha descargado un archivo. Mándaselo a quien lleva esta web.`);
      } catch { baja(x); acaba(di`No se ha podido enviar, así que se ha descargado un archivo. Mándaselo a quien lleva esta web.`); } finally { si.disabled = false; }
    } }), no = el('button', { type: 'button', textContent: di`Cancelar`, onclick: () => caja.close() });
    caja.replaceChildren(el('h2', { id: 't', textContent: di`Cuéntame qué no va` }), el('label', {}, di`¿Qué esperabas y qué ha pasado?`, dice), el('details', {}, cuantos, el('p', { textContent: di`Lo personal que has escrito, como tu nombre, tu correo o tu contraseña, no se manda. Lo que no quieras contar, quítalo.` }), lista), el('div', { className: 'pie' }, si, no), estado);
    repinta();
  }
  const abreme = async () => { await pinta(); caja.showModal(); };
  boton.addEventListener('click', abreme); window.algoNoVa = abreme; // para abrirlo desde un enlace tuyo: onclick="algoNoVa()"
  const pon = () => document.body.append(casa); if (document.body) pon(); else addEventListener('DOMContentLoaded', pon);
}

/** Las frases en inglés que hacen falta en ese trozo de código, y no las demás. */
export const frasesDe = (codigo) => { const usa = new Set([...codigo.matchAll(/\bdi`((?:\\.|\$\{(?:[^{}`]|`(?:\\.|[^`])*`|\{[^{}]*\})*\}|[^`\\])*)`/g)].map((m) => { let i = 0; return m[1].replace(/\$\{(?:[^{}`]|`(?:\\.|[^`])*`|\{[^{}]*\})*\}/g, () => `{${i++}}`); })); return Object.fromEntries(Object.entries(EN).filter(([k]) => usa.has(k))); };
/** El archivo entero, para dejarlo en una web. Se le dice qué hacer con lo que mande la gente en la propia etiqueta: data-correo, data-github o data-envia. */
export const guion = () => { const f = [oye, junta, fraseador, traductor.toString().startsWith('function') ? traductor : `const traductor = ${traductor}`].map(String).join('\n'); return `// El botón «Algo no va», de Testarudo. Nada sale de aquí hasta que quien usa la web lo ve y pulsa «Enviar».\n(() => {\n${f};\nconst d = (document.currentScript ?? document.querySelector('script[src*="algo-no-va"]'))?.dataset ?? {};\n(${algoNoVa})({ ...d }, ${JSON.stringify(frasesDe(`${algoNoVa}${fraseador}`))}, { oye, junta, fraseador, traductor });\n})();\n`; };

const FLUJO = (paquete, web) => `# ${di`Hecho por Testarudo: cuando llega un aviso del botón «Algo no va», lo repite y contesta si es verdad.`}
name: ${di`Algo no va`}
on:
  issues:
    types: [opened]
permissions:
  contents: read
  issues: write
jobs:
  repite:
    if: contains(github.event.issue.body, '[testarudo:')
    runs-on: ubuntu-24.04
    timeout-minutes: 10
    steps:
      - uses: actions/setup-node@v5
        with:
          node-version: 24
      - run: npx -y playwright@1.56.1 install --with-deps chromium
      - run: npx -y ${paquete} fallo "\${{ github.repository }}#\${{ github.event.issue.number }}" --donde=${web} --comenta
        env:
          GITHUB_TOKEN: \${{ github.token }}
      - uses: actions/upload-artifact@v5
        if: always()
        with:
          name: ${di`fotos`}
          path: testarudo/fallos
`;
/**
 * Deja el botón en esa carpeta. `correo`, `github` o `envia` dicen a dónde van los avisos. Con `pon` escribe además la línea en las páginas que haya.
 * Devuelve { archivo, linea, puesta, flujo }: la línea que hay que poner, en qué páginas se ha puesto ya y, si GitHub va a contestar solo, el archivo que lo hace.
 */
export async function poneBoton(carpeta, { pon, web, ...van } = {}) {
  const d = resolve(carpeta); if (!existsSync(d)) throw new Error(di`No encuentro la carpeta ${d}.`);
  const publica = ['public', 'static'].map((x) => join(d, x)).find(existsSync), suya = existsSync(join(d, 'package.json')) && publica ? publica : d, archivo = join(suya, 'algo-no-va.js'); // en Vite, Next o Astro lo que va tal cual está en public
  for (const [k, vale] of [['correo', /^[^\s"<>@]+@[^\s"<>@]+$/], ['github', /^[\w.-]+\/[\w.-]+$/], ['envia', /^(https?:\/)?\/[^\s"<>]+$/]]) if (van[k] && !vale.test(van[k])) throw new Error(di`«${van[k]}» no vale para --${k}.`);
  if (web && !/^https?:\/\/[\w.-]+(:\d+)?(\/[\w.~/-]*)?$/.test(web)) throw new Error(di`«${web}» no vale para --web: pon la dirección de tu web, como https://mi-web.com`);
  await writeFile(archivo, guion());
  const linea = (desde = '') => `<script src="${desde}algo-no-va.js"${['correo', 'github', 'envia'].filter((k) => van[k]).map((k) => ` data-${k}="${van[k]}"`).join('')} defer></script>`, puesta = [];
  if (pon) for (const f of readdirSync(d, { recursive: true }).filter((f) => /\.html?$/i.test(f) && !/(^|[\\/])(node_modules|dist|build|out|\.[^\\/]+)[\\/]/.test(f))) {
    const t = await readFile(join(d, f), 'utf8'), i = t.toLowerCase().lastIndexOf('</body>'); if (/algo-no-va\.js/.test(t) || i < 0) continue;
    await writeFile(join(d, f), `${t.slice(0, i)}${linea(suya === d ? '../'.repeat(f.split(sep).length - 1) : '/')}\n${t.slice(i)}`); puesta.push(f);
  }
  let flujo; if (van.github && web) { flujo = join(d, '.github', 'workflows', 'algo-no-va.yml'); await mkdir(join(d, '.github', 'workflows'), { recursive: true }); await writeFile(flujo, FLUJO(JSON.parse(readFileSync(new URL('package.json', import.meta.url), 'utf8')).desde, web)); }
  return { archivo, linea: linea(suya === d ? '' : '/'), puesta, flujo, llega: !!(van.correo || van.github || van.envia) };
}

if (process.argv[1] && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) {
  const [donde = '.'] = process.argv.slice(2).filter((x) => !x.startsWith('--')), dato = (n) => process.argv.find((x) => x.startsWith(`--${n}=`))?.slice(n.length + 3) || undefined;
  try {
    const r = await poneBoton(donde, { pon: process.argv.includes('--pon'), ...Object.fromEntries(['correo', 'github', 'envia', 'web'].map((k) => [k, dato(k)])) });
    console.log([r.puesta.length ? di`Puesto en ${r.puesta.slice(0, 8).join(', ')}${r.puesta.length > 8 ? '…' : ''}.` : `${di`Hecho`}: ${relative(process.cwd(), r.archivo) || r.archivo}\n${di`Pon esta línea en tus páginas, antes de </body>:`}\n\n  ${r.linea}\n`, !r.llega && di`Así, quien lo use descarga un archivo y te lo manda. Para que te llegue solo, añade --correo=tu@correo o --github=usuario/repositorio.`, r.flujo && di`Y cuando llegue uno a GitHub, él mismo lo repetirá y contestará si es verdad: sube también ${relative(process.cwd(), r.flujo)}.`, di`Cuando te llegue un aviso: testarudo fallo ARCHIVO`].filter(Boolean).join('\n'));
  } catch (e) { console.log(e.message); process.exitCode = 1; }
}
