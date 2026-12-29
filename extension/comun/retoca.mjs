// La guía recién hecha, para retocarla: los textos se cambian escribiendo encima, los pasos se quitan y las fotos se tapan arrastrando el ratón o con el teclado. Va dentro de una página: la de Enseña y la de la extensión del navegador.
const el = (t, mas = {}, ...dentro) => { const e = Object.assign(document.createElement(t), mas); e.append(...dentro); return e; };
const pct = (v) => `${v}%`, sitia = (x, c) => Object.assign(x.style, { left: pct(c[0]), top: pct(c[1]), width: pct(c[2]), height: pct(c[3]) });

const ESTILO = `.titulo{font:700 clamp(2rem,5vw,3.25rem)/1.05 "Segoe UI Variable Display","Segoe UI",system-ui,sans-serif;letter-spacing:-.025em}
textarea{font:inherit;color:inherit;background:none;border:1.5px solid transparent;border-radius:8px;padding:.35rem .5rem;margin:-.35rem 0 -.35rem -.5rem;width:calc(100% + .5rem);resize:none;field-sizing:content;overflow-wrap:anywhere}
textarea:hover{border-color:var(--raya)}textarea:focus{border-color:var(--marca);background:var(--fondo);outline:0}
.que{font-size:1.1875rem;color:var(--floja);margin-top:.5rem}
.dato{display:grid;gap:.4rem;font-weight:600;margin-top:1.5rem;max-width:44rem}.dato textarea{margin:0;width:100%;font-weight:400;font-size:1.125rem;border-color:var(--raya);min-height:4.5rem;padding:.6rem .8rem}
.escena{display:grid;grid-template-columns:minmax(15rem,1fr) minmax(0,2.3fr);gap:1rem 2.25rem;align-items:start;margin-top:clamp(2.25rem,5vw,3.5rem)}
.pasos{list-style:none;padding:0;margin:0;display:grid;gap:.9rem}
.pasos li{display:grid;grid-template-columns:2rem minmax(0,1fr) auto;gap:.6rem;align-items:start;font-size:1.125rem;line-height:1.45}
.num{display:grid;place-items:center;width:2rem;height:2rem;border-radius:50%;background:var(--marca);color:#fff;font:inherit;font-size:1rem;font-weight:700;line-height:1;font-variant-numeric:tabular-nums}
.quita,.cubre{padding:.35rem .6rem;font-size:.9375rem;font-weight:400;color:var(--floja);background:none}
.dentro{margin-top:clamp(2.25rem,5vw,3.5rem)}.dentro h2{font-size:1.25rem;margin:0 0 .5rem}.dentro ul{list-style:none;padding:0;margin:0}.dentro li{display:flex;gap:1rem;justify-content:space-between;align-items:start;border-top:1px solid var(--raya);padding:.4rem 0;overflow-wrap:anywhere}
figure{margin:0}.foto{position:relative;container-type:inline-size;border-radius:9px;outline:1px solid var(--raya);overflow:hidden;cursor:crosshair;touch-action:none;user-select:none}
.foto img{display:block;width:100%;height:auto;pointer-events:none}
.marca{position:absolute;box-sizing:content-box;padding:4px;margin:-6.5px 0 0 -6.5px;border:2.5px solid var(--marca);border-radius:8px;box-shadow:0 0 0 2px #fffc;pointer-events:none}
.marca b{position:absolute;inset:0 0 auto auto;translate:55% -55%;display:grid;place-items:center;width:1.6rem;height:1.6rem;border-radius:50%;background:var(--marca);color:#fff;font:700 .9rem/1 "Segoe UI",system-ui,sans-serif;box-shadow:0 0 0 2px #fff}
.tapa{position:absolute;background:#bac0cc;border-radius:2px;padding:0;min-width:1.1rem;min-height:1.1rem;color:#1a1d24;font:600 .75rem/1 "Segoe UI",system-ui,sans-serif;overflow:hidden;cursor:pointer}
.tapa:hover,.tapa:focus-visible{background:#98a1b2}.tapa::after{content:"×";font-size:1rem}
.ayuda{color:var(--floja);margin:1.25rem 0 0;max-width:65ch}
.barra{position:fixed;inset:auto 0 0;background:var(--fondo);border-top:1px solid var(--raya);padding:.8rem max(1.25rem,calc(50vw - 38rem));display:flex;flex-wrap:wrap;gap:.6rem .75rem;align-items:center}
.barra p{margin:0;margin-inline-end:auto;color:var(--floja);max-width:52ch}
@media (max-width:52rem){.escena{grid-template-columns:minmax(0,1fr)}}`;

/** La foto, en la que se tapa algo arrastrando el ratón por encima, o con el botón de debajo y las flechas. */
function foto(s, src, di) {
  const f = el('div', { className: 'foto' }, el('img', { src, alt: '', width: s.mide[0], height: s.mide[1] }));
  const cubre = (c, solo) => { const b = el('button', { type: 'button', className: 'tapa', title: di`Destapar`, ariaLabel: di`Destapar esto`, ariaDescription: di`Con las flechas se mueve. Con Mayús y las flechas cambia de tamaño.` }); sitia(b, c); if (!solo) s.tapa.push(c); f.append(b);
    b.onclick = () => { s.tapa.splice(s.tapa.indexOf(c), 1); b.remove(); tapar.focus({ preventScroll: true }); };
    b.onkeydown = (ev) => {
      const d = { ArrowLeft: [0, -1], ArrowRight: [0, 1], ArrowUp: [1, -1], ArrowDown: [1, 1] }[ev.key]; if (!d) return; ev.preventDefault(); const [i, v] = d, entre = (n, a, z) => Math.max(a, Math.min(z, n));
      if (ev.shiftKey) c[i + 2] = entre(c[i + 2] + v, 1, 100 - c[i]); else c[i] = entre(c[i] + v, 0, 100 - c[i + 2]);
      sitia(b, c); b.dispatchEvent(new Event('input', { bubbles: true }));
    };
    return b;
  }, tapar = el('button', { type: 'button', className: 'cubre', textContent: di`Tapar algo`, onclick: () => cubre([40, 45, 20, 10]).focus() });
  for (const p of s.pasos ?? []) if (p.caja) { p.marca = el('i', { className: 'marca' }, el('b')); sitia(p.marca, p.caja); f.append(p.marca); }
  for (const c of s.tapa) cubre(c, true);
  f.addEventListener('pointerdown', (ev) => {
    if (ev.target.closest('.tapa')) return;
    const r = f.getBoundingClientRect(), en = (v) => [Math.max(0, Math.min(100, ((v.clientX - r.x) / r.width) * 100)), Math.max(0, Math.min(100, ((v.clientY - r.y) / r.height) * 100))], [x, y] = en(ev), b = el('i', { className: 'tapa' }); let c;
    f.setPointerCapture(ev.pointerId); f.append(b);
    f.onpointermove = (v) => { const [a, d] = en(v); c = [Math.min(x, a), Math.min(y, d), Math.abs(a - x), Math.abs(d - y)]; sitia(b, c); };
    f.onpointerup = f.onpointercancel = () => { f.onpointermove = f.onpointerup = f.onpointercancel = null; b.remove(); if (c && c[2] > 0.6 && c[3] > 0.6) cubre(c); };
  });
  return el('figure', {}, f, tapar);
}

/**
 * Pinta en `sitio` la guía `g`. `src(i)` es la dirección de la foto de cada escena, y `src('final')` la del final. `botones` son los de abajo: [texto, qué hace, si es el principal].
 * `guarda` recibe lo que ha quedado: { titulo, que, fallo, escenas: [{ i, tapa, pasos: [{ i, dicho, para }] }], final: { dicho, tapa } }, y devuelve { mal } si no ha podido.
 */
export function retoca(sitio, guia, { di, src, botones = [], guarda }) {
  const g = structuredClone(guia), caja = (v, clase, ve, dice, mas = {}) => el('textarea', { value: v, className: clase, rows: 1, ariaLabel: dice, ...mas, oninput: (ev) => ve(mas.rows ? ev.target.value : ev.target.value.replace(/\n/g, ' ')) });
  if (!document.getElementById('de-retoca')) document.head.append(el('style', { id: 'de-retoca', textContent: ESTILO }));
  const numera = () => { let n = 0; for (const l of sitio.querySelectorAll('.pasos li')) { l.p.n = ++n; l.querySelector('.num').textContent = n; if (l.p.marca) l.p.marca.querySelector('b').textContent = n; } };
  const quitar = (hace) => el('button', { type: 'button', className: 'quita', textContent: di`Quitar`, onclick(ev) { const l = [...sitio.querySelectorAll('.quita')], i = l.indexOf(ev.target); hace(); (l[i + 1] ?? l[i - 1])?.focus(); } }); // el foco del teclado sigue en la lista
  const trozos = g.escenas.map((s, i) => {
    s.i = i;
    const sec = el('section', { className: 'escena' }), ol = el('ol', { className: 'pasos' }, ...s.pasos.map((p, k) => {
      p.i = k;
      const li = el('li', { p }, el('span', { className: 'num' }), caja(p.dicho, '', (v) => { p.dicho = v; }, di`El paso`), quitar(() => { s.pasos.splice(s.pasos.indexOf(p), 1); p.marca?.remove(); li.remove(); if (!s.pasos.length) sec.remove(); numera(); }));
      return li;
    }));
    sec.append(ol, s.hayFoto ? foto(s, src(i), di) : ''); return sec;
  });
  const fin = el('section', { className: 'escena' }, caja(g.final.dicho, '', (v) => { g.final.dicho = v; }, di`Cómo acaba`), g.final.hayFoto ? foto(g.final, src('final'), di) : ''), f = g.fallo;
  const dato = (que, k, pista) => el('label', { className: 'dato' }, que, caja(f[k] ?? '', '', (v) => { f[k] = v; }, que, { rows: 2, placeholder: pista }));
  const malos = f?.malos?.length ? el('section', { className: 'dentro' }, el('h2', { textContent: di`Lo que ha dado error por dentro` }), el('ul', {}, ...f.malos.map((t) => { const li = el('li', {}, el('span', { textContent: t }), quitar(() => { f.malos.splice(f.malos.indexOf(t), 1); li.remove(); })); return li; }))) : '';
  const dice = el('p', { id: 'dice', textContent: di`Ya está guardada.` }); dice.setAttribute('role', 'status');
  const alGuardar = async (ev) => {
    const b = ev?.target; if (b) b.disabled = true; dice.textContent = di`Guardando…`;
    const r = await guarda({ titulo: g.titulo, que: g.que, ...(f && { fallo: f }), escenas: g.escenas.map(({ i, tapa, pasos }) => ({ i, tapa, pasos: pasos.map(({ i, dicho, para }) => ({ i, dicho, para })) })), final: { dicho: g.final.dicho, tapa: g.final.tapa } });
    if (b) b.disabled = false; dice.textContent = r?.mal ?? di`Guardada.`; sucia = !!r?.mal; return r;
  }; let sucia = false;
  const alSalir = async (f, ev) => { if (sucia) { const r = await alGuardar(); if (r?.mal) return; } await f(ev); }; // lo que se vea, se copie o se descargue es siempre lo último
  sitio.replaceChildren(caja(g.titulo, 'titulo', (v) => { g.titulo = v; }, di`El título`), f ? '' : caja(g.que ?? '', 'que', (v) => { g.que = v; }, di`Para qué sirve`, { placeholder: di`Si quieres, explica aquí para qué sirve` }), ...(f ? [dato(di`Qué pasa`, 'pasa', di`Pulso «Pagar» y no pasa nada`), dato(di`Qué tendría que pasar`, 'espera', di`Que salga el recibo`)] : []),
    el('p', { className: 'ayuda', textContent: di`Puedes cambiar cualquier texto. Para tapar algo en una foto, arrastra el ratón por encima, o pulsa «Tapar algo» y muévelo con las flechas (con Mayús, cambia de tamaño); para destaparlo, púlsalo.` }), ...trozos, fin, malos,
    el('div', { className: 'barra' }, dice, ...botones.map(([texto, hace, clase = '']) => el('button', { type: 'button', textContent: texto, className: clase, onclick: (ev) => alSalir(hace, ev) })), el('button', { type: 'button', className: 'va', id: 'guarda', textContent: di`Guardar los cambios`, onclick: alGuardar })));
  const mancha = (ev) => { if (ev.target.closest('.barra')) return; sucia = true; dice.textContent = di`Tienes cambios sin guardar.`; };
  sitio.addEventListener('input', mancha); sitio.addEventListener('click', (ev) => { if (ev.target.closest('.quita,.tapa,.cubre')) mancha(ev); }); sitio.addEventListener('pointerup', (ev) => { if (ev.target.closest('.foto')) mancha(ev); });
  addEventListener('beforeunload', (ev) => { if (sucia) ev.preventDefault(); });
  numera();
}
