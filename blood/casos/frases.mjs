// frases.mjs contra frases/. `traductor` se compara en casos/idioma.mjs.
import { fraseador, junta, seguro } from '../../frases.mjs';
import { habla } from '../../idioma.mjs';
import { TEXTOS } from '../azar.mjs';

const frasea = { es: fraseador(habla('es').di), en: fraseador(habla('en').di) };
export const funciones = {
  seguro,
  tuyo: (idioma) => Object.values(frasea[idioma].TUYO),
  frasea: (idioma, paso) => frasea[idioma].frasea(paso).toWellFormed(), // al cortar por mitad de un emoji queda media letra
  junta: (oidos) => { let l = []; for (const x of oidos) l = junta(l, x); return l; },
};

const DE_FABRICA = new Set(Object.getOwnPropertyNames(Object.prototype));
export const conocidas = [{ porque: 'una acción, un dato o una tecla que se llame como algo que JavaScript trae en todos los objetos (constructor): allí sale el código de esa función', es: (f, [, p]) => f === 'frasea' && (DE_FABRICA.has(p.accion) || DE_FABRICA.has(p.dato) || (p.accion === 'tecla' && DE_FABRICA.has(p.texto))) }];

const ACCIONES = ['pulsa', 'doble', 'menu', 'selecciona', 'escribe', 'elige', 'tecla', 'sube', 'arrastra', 've', 'atras', 'recarga'];
const DATOS = ['clave', 'codigo', 'tarjeta', 'iban', 'dni', 'correo', 'telefono', 'cp', 'direccion', 'nacimiento', 'apellidos', 'usuario', 'nombre', '', 'otro'];
const TECLAS = ['Enter', 'Escape', 'Win', 'ArrowDown', 'ArrowUp', 'Control+C', 'Control+Control', 'Tab', 'a'];
const ROLES = ['button ', 'checkbox ', 'switch ', 'radio ', 'option ', 'textbox ', 'button  \n', 'Button ', 'ñ ', '', 'link'];
const SITIOS = ['https://www.hola.es/', 'http://hola.es', 'https://hola.es/a/', 'https://', 'http:///', 'https:/', '/', 'www.hola.es/', 'HTTPS://hola.es', 'https://www.'];
const NOMBRES = ['Guardar', 'Correo:', 'Total : :', '#3', 'Ñandú', '…', '😀', '👍🏽 Vale', '\ue000', '\ue000 Menú', '  a  b  ', '1', '«Hola» y «adiós»', '"', 'a"b', 'x › y', 'Precio #2', '✕', '★ 5', '١', '一', 'Largo '.repeat(20), '😀'.repeat(60), 'a\nb'];

/** El nombre de un control como lo dan las manos: `región "Notas" › button "Guardar" #2`. */
const control = ({ elige, uno, texto }) => `${uno() < 0.2 ? 'region "Notas" › ' : ''}${elige(ROLES)}${uno() < 0.85 ? `"${uno() < 0.7 ? elige(NOMBRES) : texto(8)}"` : elige(NOMBRES)}${uno() < 0.2 ? elige([' #2', '#2', ' #12 ', ' #', ':', ' : ']) : ''}`;

export function* casos(a, cuantos) {
  const { elige, entero, texto, varias, uno } = a, aveces = (n, o) => (uno() < n ? o() : {});
  for (const s of TEXTOS) yield ['seguro', s];
  for (const i of ['es', 'en']) yield ['tuyo', i];
  const paso = (accion) => ({
    accion, ...aveces(0.9, () => ({ en: control(a) })), ...aveces(0.2, () => ({ letrero: elige(NOMBRES) })), ...aveces(0.7, () => ({ texto: accion === 'tecla' ? elige(TECLAS) : accion === 've' ? elige(SITIOS) : uno() < 0.3 ? texto(90) : elige([...NOMBRES, '']) })),
    ...aveces(0.2, () => ({ dato: elige(DATOS) })), ...aveces(accion === 'arrastra' ? 0.9 : 0, () => ({ a: control(a) })), ...aveces(0.2, () => ({ veces: entero(0, 5) })), ...aveces(0.2, () => ({ intro: uno() < 0.7 })),
    ...aveces(0.2, () => ({ hasta: true })), ...aveces(0.1, () => ({ pestana: true })), ...aveces(0.1, () => ({ baja: elige(['informe.pdf', '', 'a «b».zip']) })), ...aveces(0.1, () => ({ mudo: true })),
  });
  for (const accion of [...ACCIONES, 'otra', '']) for (const i of ['es', 'en']) for (const nombre of ['Guardar', '', '😀']) yield ['frasea', i, { accion, en: `button "${nombre}"`, texto: 'hola' }];
  for (const accion of ACCIONES) for (const s of TEXTOS) yield ['frasea', elige(['es', 'en']), { accion, en: `button "${s}"`, texto: s, a: s }];
  for (const x of DE_FABRICA) for (const p of [{ accion: x }, { accion: 'escribe', dato: x }, { accion: 'tecla', texto: x }]) yield ['frasea', 'es', p];
  for (let i = 0; i < cuantos; i++) yield ['frasea', elige(['es', 'en']), paso(elige(ACCIONES))];
  // Listas de pasos oídos, con pocos controles para que se repitan
  for (let i = 0; i < cuantos; i++) yield ['junta', varias(entero(1, 12), (n) => ({
    que: 'paso', momento: n, quien: entero(1, 3), accion: elige(['pulsa', 'pulsa', 'tecla', 'tecla', 'escribe', 'elige', 'sube', 've']), ...aveces(0.9, () => ({ en: elige(['button "Más"', '"Más"', 'textbox "Nombre"']) })), ...aveces(0.7, () => ({ texto: elige(['Enter', 'a', '']) })), ...aveces(0.3, () => ({ otra: uno() < 0.8 })), ...aveces(0.1, () => ({ veces: entero(1, 3) })), ...aveces(0.1, () => ({ raro: { a: [1, null, undefined] } })),
  }))];
}
