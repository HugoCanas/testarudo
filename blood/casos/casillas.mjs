// casillas.mjs contra casillas/. Las medias letras se cambian por \ufffd en lo que sale de JavaScript: es lo que hace él al guardar o enviar un texto, y Blood no puede tener media letra.
import { conQue, ENVIA } from '../../casillas.mjs';
import { TEXTOS } from '../azar.mjs';
import { deTanda, enTandas } from '../tandas.mjs';
import { PATRONES } from './patron.mjs';

// Cada caso de conQue lleva varias casillas, para no hacer las reglas de Blood otra vez en cada una
export const funciones = { conQue: enTandas(conQue), ENVIA: (t) => ENVIA.test(t) };

const TIPOS = ['text', 'email', 'tel', 'url', 'number', 'range', 'textarea', 'search', 'password', 'color', 'date', 'month', 'week', 'datetime-local', 'time', 'checkbox', 'radio', 'select', 'file', undefined];
/** Nombres de casillas de verdad, en español y en inglés, y los que se le parecen a otro. */
export const NOMBRES = ['Nombre', 'Nombre y apellidos', 'Apellidos', 'Correo electrónico', 'E-mail', 'Teléfono', 'Móvil', 'WhatsApp', 'Código postal', 'C.P.', 'CP', 'zip', 'Postcode', 'DNI', 'NIF/NIE', 'IBAN', 'Cuenta bancaria', 'Número de la tarjeta', 'cc-number', 'cc-exp', 'CVV', 'cvc', 'Caducidad', 'Usuario', 'username', 'Nick', 'Empresa', 'Compañía', 'Organisation', 'Asunto', 'Motivo', 'Título', 'Mensaje', 'Comentarios', 'Cuéntanos', 'Consulta', 'Dirección', 'Street address', 'Ciudad', 'Población', 'State', 'País', 'Country', 'Edad', 'Age', 'page', 'Cantidad', '¿Cuántos sois?', 'Comensales', 'Guests', 'Precio máximo', 'Budget', 'Página web', 'URL', 'Fecha', 'Día', 'Fecha de nacimiento', 'Birthday date', 'Nacionalidad', 'Hora', 'time', 'Acepto la política de privacidad', 'I agree to the terms', 'Quiero recibir ofertas', 'TELÉFONO', 'MÓVIL', 'Contraseña', 'q', '', 'ſurname', 'comment', '姓名', '📱'];
const FECHAS = ['', '', '2020-01-01', '2027-06-01', '2030-12', '2026-12-31T08:00', '09:00', '18:30', '1950-01-01', '\ufeff', 'z'];
const NUMEROS = ['', '', '0', '1', '5', '-3', '0.1', '10', '100', '1e3', 'any', ' 7 ', '1.5', '12:00'];

export function* casos(azar, cuantos) { yield* deTanda(sueltos(azar, cuantos), ['conQue']); }
function* sueltos({ elige, entero, texto, uno }, cuantos) {
  const HOY = [new Date(2026, 11, 27), new Date(2026, 2, 22, 2, 30), new Date(2026, 9, 18, 23, 59, 59), new Date(2024, 1, 22), new Date(0)];
  for (const tipo of TIPOS) for (const modo of ['', 'largo', 'raro']) for (const nombre of NOMBRES) yield ['conQue', { tipo, nombre }, HOY[0], modo];
  for (const patron of PATRONES) for (const nombre of ['', 'DNI', 'Teléfono', 'Código postal']) yield ['conQue', { nombre, patron }, HOY[0], elige(['', 'largo'])];
  for (const s of [...TEXTOS, ...NOMBRES]) { yield ['ENVIA', s]; yield ['conQue', { nombre: s }, HOY[1], '']; }
  for (const s of ['Enviar', 'ENVÍA', 'Añadir', 'Pedir cita', 'Sign up', 'sign  up', 'address', 'add', 'Book', 'Facebook', 'Cancelar', 'Volver']) yield ['ENVIA', s];
  for (let i = 0; i < cuantos; i++) {
    const quiza = (f) => (uno() < 0.3 ? f() : undefined), tipo = elige(TIPOS), deFecha = /date|month|time|week/.test(tipo);
    yield ['conQue', {
      tipo, nombre: elige([elige(NOMBRES), elige(NOMBRES), `${elige(NOMBRES)} ${texto(4)}`, texto(12)]), auto: quiza(() => elige(['cc-number', 'email', 'given-name', 'bday', 'tel', 'postal-code', texto(4)])),
      min: elige(deFecha ? FECHAS : NUMEROS), max: elige(deFecha ? FECHAS : NUMEROS), paso: elige(NUMEROS), corto: quiza(() => entero(0, 60)), largo: quiza(() => entero(1, 90)),
      patron: quiza(() => elige(PATRONES)), opciones: quiza(() => elige([[], [''], ['', 'v1', 'v2'], ['é😀']])), hace: quiza(() => true),
    }, new Date(elige([+HOY[0], entero(0, 4e12)])), elige(['', '', 'largo', 'raro'])];
    if (i % 4 === 0) yield ['ENVIA', texto(entero(1, 8), ['env', 'í', 'I', 'mand', 'post', 'book', ' ', 'sign', '-', '😀', 'add', 'crea', 'é', 'join', 'a'])];
  }
}
