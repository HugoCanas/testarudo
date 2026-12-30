// apuntes.mjs contra apuntes/. Los textos se hacen con trozos de los que dice la gente en un correo: fechas, horas, teléfonos, nombres y renglones.
import { readFileSync } from 'node:fs';
import * as A from '../../apuntes.mjs';
import { queCumpla, patronesDe } from '../cumple.mjs';
import { TEXTOS } from '../azar.mjs';
import { deTanda, enTandas } from '../tandas.mjs';

const SUELTAS = { fechasEn: A.fechasEn, horasEn: A.horasEn, parteNombre: A.parteNombre, claseDe: A.claseDe, reparte: A.reparte,
  encargo: (t, campos, hechos, hoy, ingles, dichos) => { const e = A.encargo(t, campos, hechos, hoy, ingles ? 'en' : 'es'); return e && [e.mensajes[0].content, e.mensajes[1].content, e.forma, dichos.map((x) => e.lee(x))]; },
};
export const funciones = Object.fromEntries(Object.entries(SUELTAS).map(([k, f]) => [k, enTandas(f)]));

/** Los textos de apuntes.test.mjs: están escritos allí uno a uno, y aquí se buscan. */
const PRUEBAS = [...readFileSync(new URL('../../apuntes.test.mjs', import.meta.url), 'utf8').matchAll(/'((?:[^'\\\n]|\\.)*)'|"((?:[^"\\\n]|\\.)*)"/g)].map((m) => (m[1] ?? m[2]).replaceAll('\\n', '\n')).filter((x) => /[ \d]/.test(x));
const MESES = 'enero january Jan febrero Feb marzo March mar abril apr mayo May junio jun julio agosto aug septiembre setiembre sept Sep. octubre oct noviembre nov. diciembre DECEMBER eñero'.split(' '), DIAS = 'domingo sunday lunes Monday martes miércoles MIERCOLES wednesday jueves viernes friday sábado sabado saturday lune'.split(' ');
const CUANTOS = '0 1 2 3 7 10 12 15 24 28 29 30 31 32 60 99 100 cero un una uno Dos tres cinco siete once doce dieciséis VEINTE one two seven twenty veintiuno 99999999999'.split(' ');
export const unaFecha = ({ elige, entero }) => {
  const d = () => entero(0, 32), m = () => entero(0, 13), a = () => elige([2026, 2027, 2028, 1990, 27, 90, 46, 47, '05', '0050', '0000', 1900, 12345]);
  return elige([() => `${a()}-${m()}-${d()}`, () => `${d()}${elige(['/', '.', '-'])}${m()}${elige(['/', '.', '-'])}${a()}`, () => `${elige(['', 'el ', 'El día '])}${d()}${elige(['', 'º', 'th', 'st'])} ${elige(['de ', 'of ', ''])}${elige(MESES)}${elige(['', ` de ${a()}`, ` del ${a()}`, `, ${a()}`, ` ${a()}`])}`, () => `${elige(MESES)} ${d()}${elige(['', 'th', 'rd'])}${elige(['', ` ${a()}`, `, ${a()}`])}`,
    () => `${elige(['dentro de', 'en', 'in', 'desde'])} ${elige(CUANTOS)} ${elige(['día', 'dias', 'days', 'semanas', 'Semana', 'weeks', 'meses'])}`, () => elige(['mañana', 'pasado mañana', 'la mañana', 'manana', 'hasta mañana', 'tomorrow', 'the day after tomorrow', 'hoy', 'Today', 'esta mañana', 'ahoy']),
    () => `${elige(['', 'el ', 'este ', 'el próximo ', 'on ', 'next '])}${elige(DIAS)}${elige(['', ` ${d()}`, ` día ${d()}`, ' que viene', ' próximo', ` ${d()}:30`, ` ${d()} h`])}`, () => `${elige(['el ', ''])}día ${d()}`])();
};
export const unaHora = ({ elige, entero }) => {
  const h = () => entero(0, 26), min = () => elige(['00', '05', '15', '30', '45', '59', '60', '99', '5']), parte = () => elige(['', '', ' de la tarde', ' por la mañana', ' de la noche', ' de la madrugada', ' pm', 'am', ' p.m.', ' A.M', ' DE LA TARDE']);
  return elige([() => `${elige(['', 'a las ', 'sobre las ', 'a la ', 'at '])}${h()}${elige([':', '.', 'h'])}${min()}${elige(['', 'h', ' h'])}${parte()}`, () => `${elige(['a las ', 'A LAS ', 'a la ', 'sobre las ', 'at ', ''])}${elige(CUANTOS)}${elige(['', ' y media', ' y cuarto', ' menos cuarto', ' Y MEDIA', ' MENOS CUARTO'])}${elige(['', ' h', ' horas'])}${parte()}`, () => `${h()}${elige([' h', 'h', 'pm', ' am', ' de la tarde', ' por la noche'])}`, () => elige(['a mediodía', 'al mediodia', 'noon', 'mediodías'])])();
};
/** Un `hoy` cualquiera: también a fin de mes, a fin de año, en bisiesto y cuando cambia la hora. */
const unHoy = ({ elige, entero }) => elige([new Date(2026, 11, 28), new Date(2026, 11, 31, 23, 59), new Date(2027, 1, 28), new Date(2028, 1, 29), new Date(2027, 2, 28, 2, 30), new Date(2026, 9, 25), new Date(entero(1999, 2060), entero(0, 11), entero(1, 28), entero(0, 23))]);

const PATRONES = patronesDe('apuntes.mjs'), DE_CLASE = PATRONES.filter((r) => /^(cc-|e-\?mail|tel|\(c\[oó\]digo|\\b\(dni|\\biban|apellido|usuario|nombre|\\burl|acept|\\b\(fecha|\\b\(hora|cu\[aá\]nt|person|entrada|salida)/.test(r.source));
const GENTE = ['Ana García López', 'María José de la Fuente Gil', 'José Luis Pérez', 'John Smith', 'Íñigo', 'Ana', "Sinéad O'Connor", 'Jean-Luc van der Berg', 'ana garcía', 'Juan Pérez López', 'María del Mar', 'Ñoño Ruiz y Ruiz'];
const DNIS = ['12345678Z', '12.345.678-Z', '12345678A', 'X1234567L', 'y-1234567-x', 'Z1234567R', '1234567L', '00000000T'];
const TELEFONOS = ['612 34 56 78', '+34 944 123 456', '944123456', '0034-612-345-678', '+44 20 7946 0958', '(944) 12 34 56', '12345', '1234567890123456'];
const DATOS = [...DNIS, ...TELEFONOS, 'ana.ruiz@example.com', 'b+c@mail.example.es', 'ES91 2100 0418 4502 0005 1332', 'ES9121000418450200051332', '48001', '28013 Madrid', 'CP 08002', '1.200 €', '48001 €', 'www.ejemplo.es/a,', 'https://a.es/x?y=1.', '2 adultos', 'somos cuatro', 'para 3 personas', 'dos noches', 'con la enfermera', 'por la tarde', 'terraza', 'una mesa', 'Es para una vacuna.', 'No como gluten.', 'Gracias.', 'Un saludo', 'el médico', 'Calle Mayor 14, 3º B', 'Bilbao', 'Sí'];
const CASILLAS = ['Nombre', 'Nombre completo', 'Apellidos', 'Teléfono', 'DNI', 'Correo', 'Código postal', 'Localidad', 'Ciudad', 'Dirección', 'Motivo', 'Asunto', 'Mensaje', 'Observaciones', 'Día', 'Hora', 'Fecha de entrada', 'Fecha de salida', 'Número de personas', 'Adultos', 'Cuántas noches', 'IBAN', 'Web', 'Empresa', 'Alergias', 'Acepto las condiciones', 'Necesito trona', 'Contraseña', 'First name', 'Last name', 'Check-in', 'Check-out', 'Guests', 'Zip code', ''];
const OPCIONES = [['Médico de familia', 'Enfermería', 'Pediatría'], ['Mañana', 'Tarde', 'Mañana y tarde'], ['Dentro', 'Terraza'], ['Elige una', '1 persona', '2 personas', '3 personas', '4 o más'], ['10:00', '10:30', '17:30'], ['Jueves 31 de diciembre', 'Viernes 1 de enero'], ['Single', 'Double'], ['A', 'B'], ['1', '2', '3', '12'], ['', 'Sí', 'No'], ['Bilbao', 'Madrid', 'Bilbao']];

/** Un texto como los que se pegan: frases, renglones de «Nombre: Ana» y firma. */
export function unosApuntes(azar) {
  const { elige, entero, uno, varias, texto } = azar, dato = () => elige([() => elige(DATOS), () => elige(DATOS), () => elige(GENTE), () => unaFecha(azar), () => unaHora(azar), () => texto(4)])();
  const trozo = () => elige([() => `${elige(['Me llamo', 'soy', 'Mi nombre es', 'My name is', "I'm", 'Quiero cita', 'mi teléfono es', 'Mi DNI es', 'Llegamos el', 'Nos vamos el', 'somos', 'Preferimos'])} ${dato()}`, () => `${elige(['', '- ', '• ', '  '])}${elige([...CASILLAS, 'CP', 'Tel.', 'http', 'Nota 1'])}${elige([': ', ' = ', ':', ' : '])}${dato()}${elige(['', '.', ';'])}`, dato, () => queCumpla(elige(PATRONES), azar), () => elige(PRUEBAS)])();
  return `${elige(['', '', 'Hola, ', 'Buenas:\n'])}${varias(entero(1, 6), trozo).join(elige(['\n', '\n', '. ', ', ', ' ', '\r\n']))}${uno() < 0.3 ? `\n${elige(['Un saludo,', 'Gracias', 'Saludos.', 'Thanks,', ''])}\n${elige(GENTE)}` : ''}`;
}
export function unasCasillas(azar) {
  const { elige, entero, uno, varias } = azar;
  return varias(entero(1, 8), () => {
    const nombre = uno() < 0.8 ? elige(CASILLAS) : queCumpla(elige(DE_CLASE), azar), x = uno();
    if (x < 0.15) { const o = elige(OPCIONES); return [{ tipo: 'select', nombre, auto: '', opciones: o.map((_, i) => `v${i}`), ...(uno() < 0.8 ? { rotulos: o } : { opciones: o }) }]; }
    if (x < 0.25) { const o = elige(OPCIONES), grupo = elige([nombre, undefined, 'g']); return o.map((r) => ({ tipo: 'radio', nombre: r, auto: '', grupo, rotulo: elige([nombre, nombre, undefined]) })); }
    return [{ tipo: elige(['text', 'text', 'text', 'textarea', 'textarea', 'tel', 'email', 'date', 'time', 'number', 'datetime-local', 'month', 'checkbox', 'url', 'password', 'search', undefined]), nombre, auto: elige(['', '', '', 'name', 'tel', 'email', 'family-name', 'bday', 'cc-number']), min: elige(['', '', '1', '3', undefined]), max: elige(['', '', '6', '2', undefined]), patron: elige([undefined, undefined, undefined, '\\d{9}', '\\+\\d+', '[0-9 ]+', '']), largo: elige([undefined, undefined, 0, 5, 200]) }];
  }).flat();
}
/** Lo que podría contestar una IA: lo que hay en el texto, algo parecido, un invento o cualquier cosa. */
function contesta(azar, t) {
  const { elige, entero, uno, varias, texto } = azar, palabras = t.split(/\s+/), v = () => elige([() => { const i = entero(0, palabras.length); return palabras.slice(i, i + entero(1, 4)).join(' '); }, () => elige(DATOS), () => elige(GENTE), () => unaFecha(azar), () => unaHora(azar), () => elige(elige(OPCIONES)), () => elige(['', 'sí', 'Si', 'no', 'No consta', 'n/a', 'null', '…', 'vacío', 'no aparece en el texto', '2027-02-31', '2027-13-01', '2027-02-29', '25:99', '24:00', '17:60', 3, 2.5, null, true, ['a', null, 1], { a: 1 }]), () => texto(3)])();
  const j = JSON.stringify(Object.fromEntries(varias(entero(0, 9), (i) => [`c${i + 1}`, v()])));
  return elige([j, j, j, j, j, `Aquí lo tienes:\n\`\`\`json\n${j}\n\`\`\``, `${j} }`, j.slice(0, -3), '', 'no sé', '} {']);
}

function* sueltos(azar, cuantos) {
  const { elige, entero, uno, varias, texto } = azar, HOY = new Date(2026, 11, 28);
  for (const t of [...TEXTOS, ...PRUEBAS]) { yield ['fechasEn', t, HOY, false]; yield ['fechasEn', t, HOY, true]; yield ['horasEn', t]; }
  for (const t of [...TEXTOS, ...GENTE, ...PRUEBAS]) yield ['parteNombre', t];
  for (const c of [{}, ...CASILLAS.map((nombre) => ({ nombre }))]) yield ['claseDe', c];
  for (let i = 0; i < cuantos; i++) {
    yield ['parteNombre', varias(entero(1, 3), () => elige([...GENTE, 'de', 'LA', 'y', ' '])).join(elige([' ', ' de ', '  ']))];
    yield ['claseDe', { tipo: elige(['text', 'text', 'textarea', 'number', 'radio', 'week', 'x', undefined]), nombre: elige([queCumpla(elige(DE_CLASE), azar), texto(4), undefined]), auto: elige(['', undefined, queCumpla(elige(DE_CLASE), azar)]) }];
    const a = unosApuntes(azar), campos = unasCasillas(azar), hoy = unHoy(azar), mes = uno() < 0.3;
    yield ['reparte', a, campos, hoy, mes];
    if (uno() < 0.5) yield ['encargo', a, campos, elige([() => [], () => A.reparte(a, campos, hoy, mes)])(), hoy, mes, varias(3, () => contesta(azar, a))];
    const t = varias(entero(1, 4), () => { const x = uno(); return x < 0.45 ? unaFecha(azar) : x < 0.75 ? unaHora(azar) : x < 0.85 ? elige(PRUEBAS) : texto(4); }).join(elige([' ', ' ', ', ', '. ', '\n', ' y ', '']));
    yield ['fechasEn', t, unHoy(azar), uno() < 0.3]; yield ['horasEn', t];
  }
}
export function* casos(azar, cuantos) { yield* deTanda(sueltos(azar, cuantos), Object.keys(SUELTAS)); }
