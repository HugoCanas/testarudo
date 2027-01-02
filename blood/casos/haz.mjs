// haz.mjs contra haz/: guías con de todo lo que se puede cambiar, fechas dichas y textos con datos de la persona.
import { aFecha, apodo, parametros, queHaria, tapador } from '../../haz.mjs';
import { frasea } from '../../ensena.mjs';
import { IDIOMA } from '../../idioma.mjs';
import { TEXTOS } from '../azar.mjs';

export const funciones = {
  queHaria: (idioma, x) => queHaria(x), apodo, aFecha: (t, ano, mes, dia) => aFecha(t, new Date(ano, mes - 1, dia, 12)),
  parametros: (idioma, g) => parametros(g),
  tapa: (idioma, suyos, t) => tapador(suyos.map((x) => [x['0'], x['1']]))(t),
};

const EN = ['button "Comprar"', 'button "Enviar"', 'button "Entrar"', 'button "Siguiente"', 'button "Buscar"', 'textbox "Nombre"', 'textbox "Correo:"', 'textbox "Repite tu correo *"', 'textbox "Ciudad"', 'textbox "Fecha de ida"', 'combobox "País"', 'combobox ""', 'option "España"', 'option "Madrid, España"', 'radio "Ida"', 'button "Pedir cita"', 'button "Más"', 'region "a" › button "x" #2', 'textbox', '"Madrid"', `textbox "${'Nombre muy largo '.repeat(6)}"`, '', 'button "a\nb"', 'button "😀 Ñandú"'];
const TEXTO = ['Madrid', 'madrid', 'Ana', '2027-03-15', 'España', 'a', '', 'Pedir cita', 'Ida', 'Madrid, España', 'Con quién?', '😀', 'uno dos'];
const DATOS = ['clave', 'codigo', 'tarjeta', 'correo', 'usuario', 'nombre', 'iban', 'dni', 'telefono', 'otro', ''];
const FECHAS = ['hoy+3', 'today + 400', 'HOY+0', 'hoy+999999999999', 'hoy+3000000', 'hoy-1', '15 de marzo', 'el 15 de marzo', 'para el 3/5', 'mañana', 'el lunes', 'on March 3', 'the 5th', '2027-03-15', 'dentro de tres días', 'pasado mañana', 'el día 31', 'hoy', 'Madrid', '15 de marzo a las 5', 'nos vemos mañana', '', 'el 30 de febrero'];

export function* casos({ elige, entero, uno, texto, varias }, cuantos) {
  const raro = () => (uno() < 0.85 ? elige(TEXTO) : texto(6).toWellFormed());
  const paso = () => {
    const p = { accion: elige(['pulsa', 'pulsa', 'pulsa', 'pulsa', 'escribe', 'escribe', 'escribe', 'elige', 'sube', 'doble', 'tecla', 've']), en: elige(EN), texto: raro() };
    for (const [k, prob, v] of [['dato', 0.25, () => elige(DATOS)], ['veces', 0.15, () => entero(1, 4)], ['mudo', 0.04, () => true], ['letrero', 0.15, raro], ['intro', 0.15, () => true], ['entre', 0.25, () => ({ ...(uno() < 0.6 && { es: raro() }), ...(uno() < 0.4 && { de: 'ul' }), ...(uno() < 0.3 && { grupo: raro() }), ...(uno() < 0.5 && { nombres: varias(entero(0, 3), raro) }) })]]) if (uno() < prob) p[k] = v();
    return p;
  };
  const guia = () => ({ titulo: elige(['Pedir cita', 'Billete de ida a Madrid', '', 'x']), escenas: varias(entero(0, 3), () => ({ url: elige(['a', 'b']), pasos: varias(entero(0, 6), () => ({ dicho: 'x', paso: paso(), caja: null, ...(uno() < 0.3 && { envia: true }) })) })) });
  for (let i = 0; i < cuantos; i++) yield ['parametros', IDIOMA, guia()];
  for (let i = 0; i < cuantos; i++) {
    const p = paso();
    if (uno() < 0.15) p.texto = 'Enter';
    yield ['queHaria', IDIOMA, { paso: p, dicho: uno() < 0.6 ? frasea(p).toWellFormed() : raro() }];
  }
  for (const t of [...TEXTOS, ...TEXTO]) { yield ['apodo', t]; yield ['apodo', t, entero(0, 12)]; }
  for (let i = 0; i < cuantos; i++) yield ['apodo', `${raro()} ${elige(['Con quién', 'ÁRBOL  de navidad', 'İnstall', '_x_', '99 globos'])} ${raro()}`, uno() < 0.5 ? 40 : entero(0, 20)];
  const momento = () => [entero(2025, 2029), entero(1, 12), entero(1, 28)];
  for (const t of FECHAS) for (let i = 0; i < 12; i++) yield ['aFecha', t, ...momento()];
  for (let i = 0; i < cuantos; i++) yield ['aFecha', uno() < 0.4 ? `hoy+${entero(0, 5000)}` : `${elige(FECHAS)}${uno() < 0.3 ? ' ' : ''}`, ...momento()];
  const SUYOS = ['Ana', 'ana@a.es', 'a', '', '12345678Z', 'García', '$1', '600 000 000', '😀'];
  const DEL = [...SUYOS, 'X1234567L', 'ES91 2100 0418 4502 0005 1332', 'ES9121000418450200051332', '4242 4242 4242 4242', '4242-4242-4242-4242', '42424242424242425', 'hola', '12345678z'];
  for (let i = 0; i < cuantos; i++) yield ['tapa', IDIOMA, varias(entero(0, 3), () => ({ 0: elige(SUYOS), 1: elige(DATOS.filter((d) => d && d !== 'otro')) })), varias(entero(0, 5), () => elige(DEL)).join(elige([' ', '', ', ']))];
}
