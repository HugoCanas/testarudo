// formularios.mjs contra formularios/: lo que no necesita el navegador.
import { DICHO as DICHOS, probables } from '../../formularios.mjs';
import { EN } from '../../en.mjs';
import { traductor } from '../../frases.mjs';
import { TEXTOS } from '../azar.mjs';
import { DE_DIRECCIONES, DIRECCIONES } from './dicho.mjs';
import { NOMBRES } from './casillas.mjs';

// La traducción viaja con cada caso. Las frases se sacan de lo que dice en español, para mandar solo las suyas
const suyas = new Set(), DICHO = DICHOS((t, ...v) => { suyas.add(t.reduce((s, x, i) => s + `{${i - 1}}${x}`)); return traductor({})(t, ...v); });
for (const f of Object.values(DICHO)) for (const x of [true, false]) f({ consola: x, aLaVista: x, guardado: x, dice: '', a: 'https://a.es' }, '');
const INGLES = Object.fromEntries(Object.entries(EN).filter(([k]) => suyas.has(k)));
export const funciones = { probables, dicho: (que, r, boton, frases) => DICHOS(traductor(frases ?? {}))[que](r, boton).toWellFormed() };

// Leer la dirección de un formulario tiene las mismas diferencias que leer cualquier otra
export const conocidas = DE_DIRECCIONES.map(({ porque, es }) => ({ porque, es: (f, [que, r]) => f === 'dicho' && que === 'noexiste' && es(r.a) }));

const TIPOS = ['text', 'email', 'tel', 'textarea', 'url', 'number', 'date', 'password', 'checkbox', 'select', 'file', 'search', ''];
const AUTOS = ['', 'on', 'email', 'cc-number', 'CC-exp', 'x-cc-', 'cardnum', 'card num', 'cvv', 'cvcs', 'name'];

export function* casos({ elige, entero, texto, uno, varias }, cuantos) {
  const siNo = (p = 0.1) => uno() < p, campo = () => ({ tipo: elige(TIPOS), auto: elige(AUTOS), nombre: elige([elige(NOMBRES), 'Tarjeta', 'Cvv', texto(5)]) });
  for (let i = 0; i < cuantos; i++) {
    yield ['probables', varias(entero(0, 5), () => ({ sel: 'form', boton: siNo(0.9) ? { sel: 'button', dice: texto(5) } : undefined, captcha: siNo(), busca: siNo(), otro: siNo(), va: elige(['', '/contacto', '#', 'mailto:a@b.es', 'MAILTO:a', ' mailto:', undefined]), campos: varias(entero(0, 3), campo) })), elige([undefined, {}, { suya: true }, { suya: false }])];
    const r = { consola: elige([undefined, true]), aLaVista: siNo(0.5), guardado: siNo(0.5), dice: texto(20), a: elige([elige(DIRECCIONES), `https://formspree.io/f/${texto(50)}`, `http://${elige(TEXTOS)}`]) };
    yield ['dicho', elige(Object.keys(DICHO)), r, elige([elige(TEXTOS), texto(5), 'Enviar', '{0}']), elige([undefined, INGLES])];
  }
}
