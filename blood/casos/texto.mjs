// js/ contra lo que trae JavaScript. Las letras se miran todas, las 1 112 064 que hay: son las que más dan sorpresas.
import { MEDIAS, TEXTOS, todasLasLetras } from '../azar.mjs';

const CLASES = [/^\p{L}$/u, /^\p{N}$/u, /^\p{M}$/u, /^\p{Lu}$/u, /^\p{So}$/u, /^\p{Co}$/u, /^\s$/u, /^\d$/u, /^\w$/u];

export const funciones = {
  minusculas: (s) => s.toLowerCase(),
  mayusculas: (s) => s.toUpperCase(),
  descompuesta: (s) => s.normalize('NFD'),
  sinMarcas: (s) => s.normalize('NFD').replace(/\p{M}/gu, ''),
  recorta: (s) => s.trim(),
  recortaInicio: (s) => s.trimStart(),
  recortaFin: (s) => s.trimEnd(),
  cambiaEspacios: (s, por) => s.replace(/\s+/g, () => por),
  largo: (s) => s.length,
  aOcteto: (s, k) => Buffer.byteLength(s.slice(0, k).replace(/[\ud800-\udbff]$/, '')),
  corta: (s, a, b) => s.slice(a, b).toWellFormed(), // un corte por mitad de un emoji deja en Blood \ufffd: es lo que sale de JavaScript al escribirlo
  indiceDe: (s, que) => s.indexOf(que),
  clases: (s) => [...s].map((c) => `${CLASES.reduce((n, re, i) => n + (re.test(c) ? 2 ** i : 0), 0)} `).join(''),
};
const DE_UNO = ['minusculas', 'mayusculas', 'descompuesta', 'sinMarcas', 'recorta', 'recortaInicio', 'recortaFin', 'largo', 'clases'];

export function* casos({ elige, entero, texto, varias, letra }, cuantos) {
  for (const s of todasLasLetras('-')) for (const f of ['minusculas', 'mayusculas', 'descompuesta', 'sinMarcas']) yield [f, s];
  for (const s of todasLasLetras()) yield ['clases', s];
  for (const s of TEXTOS) {
    for (const f of DE_UNO) yield [f, s];
    yield ['cambiaEspacios', s, ' '];
    for (const [a, b] of [[0, 1], [1, 3], [0, -1], [-2, 99], [2, 1]]) yield ['corta', s, a, b];
  }
  for (const s of MEDIAS) for (const f of ['largo', 'recorta']) yield [f, s.toWellFormed()];
  for (let i = 0; i < cuantos; i++) {
    const s = texto(40);
    yield [elige(DE_UNO), s];
    yield ['corta', s, entero(-50, 50), entero(-50, 50)];
    yield ['aOcteto', s, entero(0, 45)];
    yield ['cambiaEspacios', s, elige(['', ' ', '$&', 'ñ'])];
    yield ['indiceDe', s, elige([s.slice(entero(0, 20)).toWellFormed(), texto(2), 'a', ''])];
    yield [elige(DE_UNO), varias(entero(1, 12), letra).join('')];
  }
}
