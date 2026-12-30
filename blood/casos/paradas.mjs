// paradas.mjs contra paradas/.
import { DE_ELLA, pasosDe } from '../../paradas.mjs';
import { enIdioma } from '../otro_idioma.mjs';

/** Las que dicen algo a la persona. */
export const suyas = { pasosDe: (g) => { const r = pasosDe(g); return { ...r, paran: [...r.paran] }; } };
const enIngles = enIdioma('en', import.meta.url);
export const funciones = { pasosDe: (idioma, g) => (idioma === 'es' ? suyas.pasosDe(g) : enIngles('pasosDe', g)), deElla: () => [...DE_ELLA] };

const EN = ['button "Comprar"', 'button "Enviar"', 'button "Entrar"', 'button "Siguiente"', 'button "Buscar"', 'button "Consultar"', 'checkbox "Recuérdame"', 'checkbox', 'radio "Sí"', 'switch "Ver"', 'textbox "Nombre"', 'textbox "Buscar libro"', 'searchbox "Libro"', 'searchboxes', 'Searchbox "x"', '', '😀 "ñ"'];
export function* casos({ elige, entero, varias, uno, texto }, cuantos) {
  const aveces = (n, o) => (uno() < n ? o() : {});
  yield ['deElla'];
  const paso = () => {
    const accion = elige(['pulsa', 'pulsa', 'pulsa', 'escribe', 'escribe', 'escribe', 'tecla', 'sube', 'doble', 've', 'elige']);
    return { dicho: texto(3), paso: { accion, ...aveces(0.95, () => ({ en: elige(EN) })), ...aveces(0.6, () => ({ dato: elige(['clave', 'codigo', 'tarjeta', 'correo', 'usuario', '']) })), ...aveces(0.35, () => ({ intro: uno() < 0.9 })), ...aveces(0.2, () => ({ texto: texto(3) })) }, caja: null, ...aveces(0.45, () => ({ envia: uno() < 0.9 })), ...aveces(0.1, () => ({ para: uno() < 0.8 })), ...aveces(0.05, () => ({ url: 'suya', n: 9 })) };
  };
  const guia = () => ({ titulo: 'x', escenas: varias(entero(0, 4), () => ({ ...aveces(0.95, () => ({ url: elige(['a', 'a', 'b']) })), pasos: varias(entero(0, 4), paso) })) });
  for (let i = 0; i < cuantos; i++) yield ['pasosDe', elige(['es', 'es', 'en']), guia()];
}
