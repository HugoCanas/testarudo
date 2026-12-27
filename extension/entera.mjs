// La página ya hecha, con todo dentro: las fotos van recortadas y con lo tapado borrado de verdad.
import { colorDe, paginaGuia, recorta } from './comun/hoja.mjs';
import { di, IDIOMA, LENGUA } from './lengua.mjs';

const aTexto = (blob) => new Promise((ok) => { const r = new FileReader(); r.onload = () => ok(r.result); r.readAsDataURL(blob); });
async function apana(e) {
  if (!e.foto) return { e: { ...e, foto: undefined } };
  const im = await createImageBitmap(e.foto), { width: w, height: h } = im, c = new OffscreenCanvas(w, h), x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0);
  const d = x.getImageData(0, 0, w, h), alto = recorta(d.data, w, h, e.tapa, e.pasos?.map((p) => p.caja)), sale = new OffscreenCanvas(w, alto), queda = alto / h, baja = (k) => k && [k[0], k[1] / queda, k[2], k[3] / queda].map((v) => Math.round(v * 100) / 100); sale.getContext('2d').putImageData(d, 0, 0);
  return { color: colorDe(d.data), e: { ...e, tapa: undefined, foto: await aTexto(await sale.convertToBlob({ type: 'image/jpeg', quality: 0.88 })), mide: [w, alto], ...(e.pasos && { pasos: e.pasos.map((p) => ({ ...p, caja: baja(p.caja) })) }) } };
}
/** La página de esa guía, en un solo archivo. */
export async function entera(g) {
  const l = []; for (const e of [...g.escenas, g.final]) l.push(await apana(e));
  return paginaGuia({ ...g, escenas: l.slice(0, -1).map((x) => x.e), final: l.at(-1).e }, { di, IDIOMA, LENGUA, marca: l.find((x) => x.color)?.color ?? 'rgb(32 36 46)', foto: (e) => e.foto });
}
