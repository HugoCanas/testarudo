// Escribe js/tablas.blood: qué letras son letras, cifras o acentos según el Unicode que lleva Node, que es el que usa el JavaScript de verdad.
// Las que trae Blood son de otra versión de Unicode, y con ellas alguna letra rara contestaría distinto. Se vuelve a hacer con: node blood/tablas.mjs
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const CLASES = { LETRA: 'L', NUMERO: 'N', MARCA: 'M', MAYUSCULA: 'Lu', SIMBOLO: 'So', PRIVADA: 'Co', CON_CAJA: 'Cased', SIN_CONTAR: 'Case_Ignorable' };
const LETRAS = Array.from({ length: 0x110000 }, (_, c) => c).filter((c) => c < 0xd800 || c > 0xdfff); // sin las medias letras
const texto = String.fromCodePoint, numeros = (s) => [...s].map((x) => x.codePointAt(0)), nfd = (s) => s.normalize('NFD');

/** Los tramos seguidos con el mismo valor: [primera, última, valor]. Lo que vale undefined o false no sale. */
function tramos(valorDe) {
  const l = [];
  for (const c of LETRAS) {
    const v = valorDe(c), u = l.at(-1);
    if (v === undefined || v === false) continue;
    if (u && u[1] === c - 1 && u[2] === v) u[1] = c;
    else l.push([c, c, v]);
  }
  return l;
}

const hexa = (n) => `0x${n.toString(16)}`;
const enLineas = (l) => { const r = []; for (let i = 0; i < l.length; i += 12) r.push(`    ${l.slice(i, i + 12).join(', ')},`); return r.join('\n'); };
const tabla = (nombre, dice, l) => `/// ${dice}\npub const ${nombre}: [u32; ${l.length}] = [\n${enLineas(l.map(hexa))}\n]`;

const clases = Object.entries(CLASES).map(([nombre, clase]) => {
  const re = new RegExp(`^\\p{${clase}}$`, 'u');
  return tabla(nombre, `Tramos de \\p{${clase}}: la primera y la última de cada uno.`, tramos((c) => re.test(texto(c))).flatMap(([a, b]) => [a, b]));
});

/** Las letras que se vuelven varias: por cada una, su número y dónde empieza en la otra lista; y la otra lista. */
function varias(nombre, dice, cambia) {
  const donde = [], partes = [];
  for (const c of LETRAS) {
    const r = cambia(c);
    if (!r) continue;
    donde.push(c, partes.length);
    partes.push(...numeros(r));
  }
  donde.push(0x110000, partes.length); // el final, para saber dónde acaba la última
  return [tabla(nombre, `${dice}: el número de cada una y dónde empieza en ${nombre}_PARTES.`, donde), tabla(`${nombre}_PARTES`, `En qué se queda cada una de ${nombre}.`, partes)];
}
const esSilabaCoreana = (c) => c >= 0xac00 && c <= 0xd7a3; // son 11 000 y se parten con una cuenta, sin tabla
const partidas = varias('PARTIDA', 'Letras que NFD parte', (c) => !esSilabaCoreana(c) && nfd(texto(c)) !== texto(c) && nfd(texto(c)));
const largas = varias('LARGA', 'Letras que en mayúsculas son varias', (c) => { const r = texto(c).toUpperCase(); return numeros(r).length > 1 && r; });

// JavaScript no dice en qué orden van las marcas, pero se le puede preguntar: si al normalizar dos seguidas las cambia de sitio, la segunda va antes
const vaAntes = (a, b) => nfd(`a${texto(b, a)}`) === `a${texto(a, b)}`; // puestas al revés, las ordena
const BAJA = 0x334, ALTA = 0x345; // la de número más bajo y la de más alto
const marcas = LETRAS.filter((c) => /^\p{M}$/u.test(texto(c)) && nfd(texto(c)) === texto(c) && (vaAntes(BAJA, c) || vaAntes(c, ALTA)));
const grupos = []; // una de cada clase, en orden
for (const c of marcas) if (!grupos.some((g) => !vaAntes(g, c) && !vaAntes(c, g))) grupos.push(c);
grupos.sort((a, b) => (vaAntes(a, b) ? -1 : 1));
const claseDe = new Map(marcas.map((c) => [c, 1 + grupos.findIndex((g) => !vaAntes(g, c) && !vaAntes(c, g))]));
const orden = tabla('ORDEN', 'Tramos de marcas y en qué orden van cuando hay varias seguidas: la primera, la última y su turno.', tramos((c) => claseDe.get(c)).flat());

const cabeza = `/// Hecho por tablas.mjs con el Unicode ${process.versions.unicode} de Node ${process.version}: no se toca a mano.\nnamespace testarudo.js.tablas\n`;
writeFileSync(fileURLToPath(new URL('js/tablas.blood', import.meta.url)), `${cabeza}\n${[...clases, ...partidas, ...largas, orden].join('\n\n')}\n`);
