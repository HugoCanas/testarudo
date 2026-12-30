// servidor.mjs contra servidor/. Aquí, la llave y lo que se hace con ella; lo que contesta por la red está en ../servicio.mjs.
import { mkdirSync, rmSync, statSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { MIO } from '../../ajustes.mjs';
import * as s from '../../servidor.mjs';
import { TEXTOS } from '../azar.mjs';

/** Lo que haga `f` con esa llave puesta en su archivo. */
function conLlave(llave, f) {
  mkdirSync(MIO, { recursive: true }); writeFileSync(join(MIO, 'llave'), llave);
  try { return f(); } finally { rmSync(join(MIO, 'llave'), { force: true }); }
}
export const funciones = {
  firma: (llave, reto, puerto) => conLlave(llave, () => s.firma(reto, puerto)),
  llaveDe: (llave, puerto) => conLlave(llave, () => s.llaveDe(puerto)),
  guardada: (llave) => conLlave(llave, () => s.llave() === llave), // si no vale, hace una nueva
  entrada: (url, sistema) => { const f = s.entrada(url, sistema); return sistema === 'win32' ? [f] : [f, readFileSync(f, 'utf8'), statSync(f).mode & 0o777]; },
};

const LETRAS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
export function* casos({ elige, entero, texto, varias }, cuantos) {
  const llave = () => varias(43, () => elige([...LETRAS])).join(''), limpio = (t) => t.toWellFormed();
  for (const t of ['', 'a'.repeat(42), 'a'.repeat(43), 'a'.repeat(44), `${'a'.repeat(43)}\n`, `\n${'a'.repeat(43)}`, `${'a'.repeat(42)}é`, `${'a'.repeat(42)}=`, `${'a'.repeat(41)}é`, '-_'.repeat(21) + 'a']) yield ['guardada', t];
  for (const t of TEXTOS) { yield ['firma', llave(), limpio(t), '80']; yield ['entrada', limpio(t), 'linux']; }
  for (let i = 0; i < cuantos; i++) {
    yield ['firma', llave(), texto(entero(0, 40)), String(entero(0, 65535))]; yield ['llaveDe', llave(), String(entero(0, 65535))];
    if (i % 10 === 0) { yield ['guardada', elige([llave(), llave().slice(entero(0, 3)), texto(43)])]; yield ['entrada', `http://127.0.0.1:${entero(1, 65535)}/${llave()}/`, elige(['linux', 'darwin', 'win32', 'freebsd'])]; }
  }
}
