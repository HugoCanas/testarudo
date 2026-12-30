// Los ayudantes de dicho/ contra lo que hacen los .mjs: `llano` y `limpio` están escritos igual en varios archivos, y no salen de ninguno.
import { traductor } from '../../frases.mjs';
import { TEXTOS, todasLasLetras } from '../azar.mjs';

export const funciones = {
  llano: (t) => t.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim(),
  limpio: (t) => t.replace(/\s+/g, ' ').trim(),
  numeroDe: Number,
  traductor: (frases, clave, valores) => traductor(frases)(clave, ...valores),
};

const NUMEROS = ['', ' ', '0', '-0', '+0', '12', '-12', '+7', '1.5', '.5', '5.', '.', '-.5', '1e3', '1E3', '1e+3', '1e-3', '1e', 'e1', '1e1.5', '1e999', '-1e999', '1e-999', 'Infinity', '-Infinity', '+Infinity', 'infinity', 'NaN', '0x1F', '0X1f', '-0x1', '0x', '0xg', '0b101', '0b2', '0o17', '0o8', '1_000', '1,5', '  42\n', '\u00a07\ufeff', '4 2', '--1', '٣', '１', '007', '0.1', '123456789012345678901234567890', '0.30000000000000004', '5e-324', '1.7976931348623157e308'];
const FRASES = [[{}, 'Pone {0}', ['2020']], [{}, '{0} y {1}, {0}', ['a', 'b']], [{}, 'falta {3}', ['a']], [{}, '{{0}} {a} {10} { {', ['x']], [{ hola: 'hello' }, 'hola', []], [{ 'De {0} a {1}': 'To {1} from {0}' }, 'De {0} a {1}', ['$1', '{0}']], [{}, '', []]];

export function* casos({ elige, entero, texto, varias }, cuantos) {
  for (const s of TEXTOS) for (const f of ['llano', 'limpio', 'numeroDe']) yield [f, s];
  for (const s of todasLasLetras(' ')) yield ['llano', s];
  for (const s of NUMEROS) yield ['numeroDe', s];
  for (const x of FRASES) yield ['traductor', ...x];
  for (let i = 0; i < cuantos; i++) {
    yield [elige(['llano', 'limpio']), texto(entero(1, 40))];
    yield ['numeroDe', texto(6, ['0', '1', '9', '25', '.', 'e', 'E', '-', '+', ' ', '0x', 'f'])];
    if (i % 10 === 0) yield ['traductor', {}, texto(8, ['{0}', '{1}', '{', '}', 'a', 'é', '2', '😀']), varias(entero(0, 3), () => texto(3))];
  }
}
