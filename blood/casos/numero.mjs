// js/numero.blood contra String(x), Math.round y /^\d+$/.
import { TEXTOS } from '../azar.mjs';

export const funciones = {
  deNumero: (x) => String(x),
  redondea: (x) => Math.round(x),
  sonCifras: (s) => /^\d+$/.test(s),
};

const SUYOS = [0, -0, 1, -1, 10, 100, 0.1, 0.5, -0.5, 1.5, 2.5, -1.5, -2.5, 0.49999999999999994, 1e-6, 1e-7, 1.5e-7, 123456789012345680000, 1e20, 1e21, 1.7976931348623157e308, 5e-324, 2 ** 53, 2 ** 53 - 1, 2 ** 52 + 1, -(2 ** 52 + 1), 4503599627370495.5, NaN, Infinity, -Infinity, 12.5, 0.000001234, 1234.5678];

export function* casos({ uno, entero, elige }, cuantos) {
  for (const x of SUYOS) { yield ['deNumero', x]; yield ['redondea', x]; }
  for (const s of [...TEXTOS, '0', '007', '1 2', '٣']) yield ['sonCifras', s];
  for (let i = 0; i < cuantos; i++) {
    const x = elige([1, -1]) * elige([uno(), entero(0, 1e6) / 100, uno() * 10 ** entero(-320, 308), entero(0, 2 ** 53 - 1), entero(-9, 9) + 0.5]);
    yield ['deNumero', x];
    yield ['redondea', x];
  }
}
