// qr.mjs contra qr/. Las medias letras sí se prueban: los dos las cambian por \ufffd antes de dibujar.
import { enLetras, tablero, trazo } from '../../qr.mjs';
import { MEDIAS, TEXTOS } from '../azar.mjs';

export const funciones = { tablero, trazo, enLetras };

export function* casos({ elige, entero, texto }, cuantos) {
  const todas = Object.keys(funciones);
  // Todos los largos posibles, de 0 a 106, y los que ya no caben
  for (let n = 0; n <= 110; n++) for (const f of todas) yield [f, 'x'.repeat(n)];
  for (const s of [...TEXTOS, ...MEDIAS]) for (const f of todas) yield [f, s];
  // Las direcciones que enseña de verdad movil.mjs
  for (const s of ['https://ntfy.sh/testarudo-abcdefghij', 'http://192.168.1.23:4321/?llave=0123456789abcdef']) for (const f of todas) yield [f, s];
  for (let i = 0; i < cuantos; i++) yield [elige(todas), texto(entero(1, 50))];
}
