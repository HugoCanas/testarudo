// La guía o el aviso, para retocarlo, verlo y descargarlo.
import { conCambios } from './comun/escenas.mjs';
import { retoca } from './comun/retoca.mjs';
import { guarda, lee } from './cajon.mjs';
import { entera } from './entera.mjs';
import { di, traduce } from './lengua.mjs';

traduce(); const id = Number(new URLSearchParams(location.search).get('id')), sitio = document.querySelector('main'); let x = await lee(id);
const sin = ({ foto, ...e }) => ({ ...e, hayFoto: !!foto }), pon = (g) => { document.title = `${g.titulo} · Testarudo`; };
if (!x) sitio.textContent = di`Esto ya no está: se ha borrado.`;
else {
  const base = x.g; pon(base);
  const nueva = !x.vista; if (nueva) await guarda(x = { ...x, vista: true });
  retoca(sitio, { ...base, escenas: base.escenas.map(sin), final: sin(base.final) }, { di, src: (i) => URL.createObjectURL((i === 'final' ? base.final : base.escenas[i]).foto),
    async guarda(y) { try { x = { ...x, g: conCambios(base, y) }; if (x.g.fallo) x.g.fallo.repite = { ...x.g.fallo.repite, dice: [y.fallo.pasa, y.fallo.espera && `${di`Tendría que pasar:`} ${y.fallo.espera}`].filter(Boolean).join('\n') }; await guarda(x); pon(x.g); return {}; } catch (e) { return { mal: di`No se ha podido guardar: ${e.message}` }; } },
    botones: [[di`Descargar`, async () => { const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob([await entera(x.g)], { type: 'text/html' })), download: `${x.g.titulo.replace(/[\\/:*?"<>|\s]+/g, ' ').trim().slice(0, 80) || 'guia'}.html` }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); }], [x.g.fallo ? di`Ver el aviso` : di`Ver la guía`, () => chrome.tabs.create({ url: `ver.html?id=${id}` })]] });
  if (nueva) sitio.querySelector(base.fallo ? '.dato textarea' : '.titulo').select(); // lo primero, ponerle nombre
}
