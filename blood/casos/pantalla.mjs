// pantalla.mjs contra pantalla/. Las entradas inventadas tienen pocos nombres, para que se repitan: ahí está la gracia.
import { pide } from '../../ajustes.mjs';
import * as p from '../../pantalla.mjs';
import { di } from '../../idioma.mjs';
import { TEXTOS } from '../azar.mjs';
import { enIdioma } from '../otro_idioma.mjs';

const { PNG } = pide('playwright-core/lib/utilsBundle');
const foto = (s) => s && Buffer.from(s, 'base64');
/** Las que dicen algo a la persona. */
export const suyas = {
  localiza: (en, l, accion) => { const r = p.localiza(en, l, accion); return r.e ? { e: l.indexOf(r.e) } : { ...r, nada: r.nada.message }; },
  llamado: (en) => p.llamado(en, di),
};
const enIngles = enIdioma('en', import.meta.url), bien = (f) => (...a) => f(...a).toWellFormed(); // al cortar por mitad de un emoji queda media letra
const enSuIdioma = (f) => (idioma, ...a) => (idioma === 'es' ? suyas[f](...a) : enIngles(f, ...a));
export const funciones = {
  corta: bien(p.corta), quien: bien(p.quien), frase: bien(p.frase), resumen: bien(p.resumen), sinCifras: p.sinCifras, molde: p.molde, firma: bien(p.firma), zona: bien(p.zona), control: bien(p.control), hacia: (x, y) => p.hacia([x, y]), distancia: p.distancia, salto: p.salto,
  huella: p.huella, mismo: (a, b) => p.mismo(a, b), cambios: (...a) => p.cambios(...a).map((x) => x.toWellFormed()), localiza: enSuIdioma('localiza'), llamado: enSuIdioma('llamado'),
  nombres: () => [[...p.TOCABLES], [...p.LUGARES]],
  distinta: (a, b) => p.distinta(foto(a), foto(b)),
  cambiada: (a, b, caja) => p.cambiada(PNG.sync.read(foto(a)), PNG.sync.read(foto(b)), caja),
  fueraDe: (i, antes, ahora, a, b, cajas) => p.fueraDe(antes[i], antes, ahora, foto(a), foto(b), cajas),
};

const ROLES = ['button', 'button', 'textbox', 'link', 'row', 'cell', 'text', 'img', 'region', 'form', 'dialog', 'list', 'listitem', 'combobox', 'listbox', 'searchbox', 'generic', 'heading'];
const NOMBRES = ['', 'Guardar', 'guardar', 'Buscar', 'Buscar ya', 'Correo', 'Tarjeta 12', 'Editar A12', 'Ñandú', 'ñandú', '😀', 'a "b"', 'Una nota', 'Dos', '«x»', 'uno › dos', 'x'.repeat(95)];
const LUGARES = ['', '', 'region "Notas"', 'form "Alta"', 'region "Notas" › form "Alta"', 'dialog "Una nota"'];
const PEDIDOS = ['button "Guardar"', 'Guardar', 'guardar', 'GUARDAR', 'button ""', '""', '«»', 'button #2', '#3', 'button', 'Buscar', 'Buscar #2', 'button "Buscar" #1', 'link "nada"', 'region "Notas" › button "Buscar"', 'cosa "Guardar"', 'nada de nada', 'editar nota', 'cell', 'textbox "Correo" ', '  button   "Guardar"  #1  ', 'button "Guardar', '«Guardar»', 'button «Guardar»', '"', '#', 'button #', 'button#2', 'button # 2', 'Guardar #0', 'Guardar #007', 'Guardar #99999999999999999999999', 'button " Guardar "', 'nota " x"', 'a "b"', 'Ñandú', 'ñandú', 'form', 'uno › dos', 'a\nb', '', ' ', 'button\n"Guardar"', '"Guardar" "', '“Guardar”', 'button "Guardar" #2 #3', 'button "a" b'];
const ACCIONES = [undefined, 'pulsa', 'escribe', 'elige', 'escribe'];
const DISTANCIAS = ['+200,-50', '1;2', ' -0 , +0 ', '1,2,3', '1.5,2', '', 'a', '99999999999999999999999,1', `${'9'.repeat(400)},-${'9'.repeat(400)}`, '1 2', '+-1,2', '\u00a01\u2003,\ufeff2', '٣,1', '007,08'];
const SALTOS = ['+2 días', '3 horas', '-1 minuto', '2dia', '10 DÍAS', 'dentro de 3 HORAS y 2 minutos', '5', '', 'días', '+-3 horas', '-0 horas', '1 2 días', '99999999999999999999 días', '3 h', '3\u00a0minutos', '3 dìas'];

/** Una foto pequeña con ruido, en PNG y en base64. `con` son los puntos que se cambian. */
function dibuja({ entero, uno }, ancho, alto, puntos, con = []) {
  const f = new PNG({ width: ancho, height: alto });
  for (let i = 0; i < f.data.length; i++) f.data[i] = i % 4 === 3 ? 255 : puntos[i];
  for (const i of con) f.data[i] = entero(0, 255);
  return PNG.sync.write(f, { colorType: uno() < 0.5 ? 2 : 6 }).toString('base64');
}

export function* casos(a, cuantos) {
  const { elige, entero, texto, varias, uno } = a, aveces = (n, x, si = '') => (uno() < n ? x() : si);
  const entrada = (raro = 0.1) => ({
    nivel: entero(0, 3), rol: elige(ROLES), nombre: aveces(raro, () => texto(8), elige(NOMBRES)), estado: aveces(0.2, () => varias(entero(1, 2), () => elige(['checked', 'disabled', 'selected'])), []), valor: aveces(0.25, () => elige(['Ana', '12', 'Guardar', 'v'.repeat(210), '😀'.repeat(101)])),
    lugar: elige(LUGARES), ...(uno() < 0.15 && { pista: elige(['Tu correo', 'guardar', '']) }), ...(uno() < 0.1 && { id: elige(['etUser', 'guardar']) }),
  });
  /** Una pantalla parecida: se quitan, se cambian y se añaden algunas. */
  const parecida = (l) => l.flatMap((e) => (uno() < 0.15 ? [] : uno() < 0.15 ? [{ ...e, valor: elige(['', 'otra', '7']) }] : uno() < 0.1 ? [e, entrada()] : [e]));
  const escrito = () => varias(entero(0, 3), () => elige(['Una', 'nota', 'a', '', '12', 'Guardar', '$&']));
  yield ['nombres'];
  for (const s of TEXTOS) { yield ['sinCifras', s]; yield ['corta', s, 3]; yield ['llamado', elige(['es', 'en']), s]; const e = { ...entrada(), nombre: s, valor: s, lugar: s }; for (const f of ['quien', 'frase', 'molde', 'control']) yield [f, e]; yield ['zona', s, [{ ...e, rol: 'form' }], [s]]; }
  for (const x of DISTANCIAS) yield ['distancia', x];
  for (const x of SALTOS) yield ['salto', x];
  for (const x of [0, -0, 1, -1, 120, 0.5, -1.25, NaN, Infinity, 1e21]) for (const y of [0, 30, -30]) yield ['hacia', x, y];
  for (const en of PEDIDOS) { yield ['llamado', 'es', en]; yield ['llamado', 'en', en]; for (const accion of ACCIONES) yield ['localiza', elige(['es', 'en']), en, varias(12, () => entrada(0)), accion]; }
  for (const x of ['A1', 'AB12', 'ABC12', 'xA12', 'A12x', 'A12_', 'ñA12', 'A 1 22 B', 'A1B2', 'AB', '1A2', '-A1-']) yield ['control', { ...entrada(), nombre: x }, []];
  for (let i = 0; i < cuantos; i++) {
    const l = varias(entero(0, 14), () => entrada());
    yield ['localiza', elige(['es', 'es', 'en']), uno() < 0.8 ? elige(PEDIDOS) : texto(5), l, elige(ACCIONES)];
    yield ['cambios', l, parecida(l), elige([true, false, undefined])];
    yield ['resumen', varias(entero(0, 30), () => ({ ...entrada(0), nivel: entero(0, 2), rol: elige(['row', 'cell', 'button']) }))];
    yield [elige(['quien', 'frase', 'molde']), entrada(0.5)];
    if (i % 4 === 0) { yield ['firma', l]; yield ['zona', texto(4), l, escrito()]; yield ['control', entrada(0.5), escrito()]; yield ['llamado', 'es', uno() < 0.5 ? elige(PEDIDOS) : texto(6)]; yield ['sinCifras', texto(20)]; yield ['corta', texto(20), entero(0, 25)]; }
  }
  // Una lista larga: a partir de 45 cambios solo se cuentan
  for (const n of [44, 45, 46, 60]) yield ['cambios', [], varias(n, (i) => ({ ...entrada(0), rol: 'button', nombre: `B${i}` }))];
  yield ['resumen', varias(400, (i) => ({ ...entrada(0), nivel: 0, rol: elige(['button', 'link']), nombre: `Uno muy largo ${i}` }))];
  const TROZOS = ['12:30', '1:05:09', '123:45', 'a1b2c3d4', 'abcdefgh', '12345678', '-a1b2c3d4-', 'ab-12-cd-34', 'A1B2C3D4', 'x_1y2z3w4', 'ña1b2c3d4', ' ', ', ', '"', '\n', '7', '7,5', '7.', 'hola', '😀', ':', '#'];
  const pasada = () => ({ texto: texto(10, TROZOS), hechos: varias(entero(0, 3), () => ({ error: aveces(0.3, () => texto(5, TROZOS), undefined), cambios: varias(entero(0, 2), () => texto(4, TROZOS)), ...(uno() < 0.5 && { sucesos: [{ a: entero(0, 9), b: null, c: undefined, d: [1.5, true] }] }), viva: uno() < 0.5 })) });
  for (let i = 0; i < cuantos / 2; i++) {
    const x = pasada(), y = structuredClone(x); if (uno() < 0.7) y.texto = y.texto.replace(/\d/g, () => String(entero(0, 9)));
    yield ['huella', x]; yield ['mismo', x, uno() < 0.8 ? y : pasada()];
  }
  for (let i = 0; i < cuantos / 20; i++) {
    const ancho = entero(1, 30), alto = entero(1, 30), puntos = varias(ancho * alto * 4, () => entero(0, 255)), una = dibuja(a, ancho, alto, puntos), otra = uno() < 0.1 ? dibuja(a, alto, ancho, puntos) : dibuja(a, ancho, alto, puntos, varias(entero(0, 40), () => entero(0, puntos.length - 1)));
    yield ['distinta', una, uno() < 0.1 ? undefined : uno() < 0.1 ? una : otra];
    yield ['cambiada', una, otra, uno() < 0.3 ? undefined : [entero(0, ancho), entero(0, alto), entero(0, ancho), entero(0, alto)]];
    const l = varias(entero(1, 6), () => entrada(0));
    yield ['fueraDe', entero(0, l.length - 1), l, uno() < 0.2 ? parecida(l) : l, uno() < 0.1 ? undefined : una, otra, varias(entero(0, 2), () => [entero(-5, 20) + uno(), entero(-5, 20), entero(0, 10) + uno(), entero(0, 10)])];
  }
}
