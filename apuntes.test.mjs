// node --test apuntes.test.mjs
import assert from 'node:assert/strict';
import { it } from 'node:test';
import { encargo, fechasEn, horasEn, parteNombre, reparte } from './apuntes.mjs';

const HOY = new Date(2026, 11, 28), F = (nombre, tipo = 'text', mas = {}) => ({ nombre, tipo, auto: '', min: '', max: '', ...mas }), S = (nombre, ...l) => F(nombre, 'select', { opciones: l.map((_, i) => `v${i}`), rotulos: l }), R = (rotulo, ...l) => l.map((x) => F(x, 'radio', { grupo: rotulo, rotulo })), dice = (l) => Object.fromEntries(l.map((x) => [x.casilla, x.dice]));

it('entiende las fechas y las horas como las dice la gente', () => {
  const f = (t) => fechasEn(t, HOY).map((x) => x.valor); // el 28 de diciembre de 2026 es lunes
  for (const [t, v] of [['15/3/2027', '2027-03-15'], ['el 15 de marzo', '2027-03-15'], ['mañana por la mañana', '2026-12-29'], ['el jueves', '2026-12-31'], ['el jueves 14', '2027-01-14'], ['dentro de tres días', '2026-12-31'], ['nací el 3 de mayo de 1990', '1990-05-03'], ['March 5th, 2027', '2027-03-05'], ['on Friday', '2027-01-01']]) assert.deepEqual(f(t), [v], t);
  for (const t of ['3.500 € y 12.50', 'por la mañana', 'hasta mañana', '29/2/2027', 'un martillo']) assert.deepEqual(f(t), [], t); assert.deepEqual(fechasEn('3/5/2027', HOY, true)[0].valor, '2027-03-05');
  for (const [t, v] of [['a las 10', '10:00'], ['a las cinco y media de la tarde', '17:30'], ['17:30', '17:30'], ['5pm', '17:00'], ['a mediodía', '12:00'], ['sobre las 9 menos cuarto', '08:45'], ['a las 21h', '21:00']]) assert.deepEqual(horasEn(t).map((x) => x.valor), [v], t); assert.deepEqual(horasEn('cuesta 12.50'), []);
  // También gritando, y las doce de la noche no son las del mediodía
  for (const [t, v] of [['A LAS 5 Y MEDIA', '05:30'], ['A LAS 5 MENOS CUARTO', '04:45'], ['A LAS 5 Y CUARTO DE LA TARDE', '17:15'], ['a las 12 de la noche', '00:00'], ['a las 2 de la noche', '02:00'], ['a las 9 de la noche', '21:00']]) assert.deepEqual(horasEn(t).map((x) => x.valor), [v], t);
  assert.deepEqual(parteNombre('María José de la Fuente Gil'), { nombre: 'María José', apellidos: 'de la Fuente Gil' }); assert.deepEqual(parteNombre('Juan Pérez López'), { nombre: 'Juan', apellidos: 'Pérez López' });
});

it('reparte un correo por las casillas sin ninguna IA, y dice de dónde sale cada dato', () => {
  const campos = [F('Nombre'), F('Apellidos'), F('Teléfono', 'tel'), F('DNI'), F('Correo', 'email'), S('Especialidad', 'Médico de familia', 'Enfermería', 'Pediatría'), F('Día', 'date'), F('Hora', 'time'), F('Motivo', 'textarea'), F('Contraseña', 'password'), F('Acepto la política de privacidad', 'checkbox', { hace: true })];
  const l = reparte('Hola, soy Ana García López y quería pedir cita con la enfermera para el jueves a las 10 de la mañana.\nMi teléfono es 612 34 56 78 y mi DNI el 12345678Z.\nEs para una vacuna. Gracias.', campos, HOY);
  assert.deepEqual(dice(l), { Nombre: 'Ana', Apellidos: 'García López', Teléfono: '612 34 56 78', DNI: '12345678Z', Especialidad: 'Enfermería', Día: '2026-12-31', Hora: '10:00', Motivo: 'Es para una vacuna.' }); assert.equal(l.find((x) => x.casilla === 'Día').de, 'el jueves'); assert.equal(l.find((x) => x.casilla === 'Especialidad').valor, 'v1'); assert.deepEqual(l.filter((x) => x.mira).map((x) => x.casilla), ['Especialidad', 'Motivo'], 'lo que ha entendido a su manera, marcado');
  const envio = reparte('Datos para el envío:\nNombre: José Luis de la Fuente\nDirección: Calle Mayor 14, 3º B\nCiudad: Bilbao\nCP: 48001\nTel. 944 123 456\nque llegue por la tarde', [F('Nombre completo'), F('Dirección'), F('Localidad'), F('Código postal'), F('Teléfono', 'tel'), ...R('Horario', 'Mañana', 'Tarde')], HOY); assert.deepEqual(dice(envio), { 'Nombre completo': 'José Luis de la Fuente', Dirección: 'Calle Mayor 14, 3º B', Localidad: 'Bilbao', 'Código postal': '48001', Teléfono: '944 123 456', Horario: 'Tarde' }); assert.deepEqual([envio.at(-1).i, envio.at(-1).valor], [6, true]);
  const hotel = reparte("Hi, my name is John Smith. I'd like a double room from March 5 to March 8 for 2 adults. Call me at +44 20 7946 0958.", [F('First name'), F('Last name'), F('Phone', 'tel'), F('Check-in date', 'date'), F('Check-out date', 'date'), F('Adults', 'number', { min: '1', max: '6' }), S('Room type', 'Single', 'Double')], HOY, true); assert.deepEqual(Object.values(dice(hotel)), ['John', 'Smith', '+44 20 7946 0958', '2027-03-05', '2027-03-08', '2', 'Double']);
  assert.deepEqual(reparte('Hola, ¿qué tal? Nos vemos luego.', [F('Nombre'), F('Correo', 'email'), F('Mensaje', 'textarea')], HOY), []); assert.deepEqual(reparte('Mi DNI es 12345678A', [F('DNI')], HOY), [], 'la letra no es la suya');
  // «El 29 de febrero» existe o no según el año en que estemos: vale el día que se le da, no el del reloj
  assert.deepEqual(dice(reparte('Quedamos el febrero 29 612 345 678', [F('Teléfono', 'tel')], new Date(2028, 0, 10))), { Teléfono: '612 345 678' });
});

it('a la IA solo le pregunta lo que falta, y no se cree lo que no esté en el texto', () => {
  const campos = [F('Nombre'), F('Alergias'), F('Provincia'), F('Teléfono', 'tel'), S('Mesa', 'Dentro', 'Terraza'), F('Necesito trona', 'checkbox'), F('Quiero recibir ofertas', 'checkbox')], t = 'Soy Marta Ruiz. Uno es celíaco y venimos con un bebé. Preferimos fuera, al sol.', ya = reparte(t, campos, HOY), e = encargo(t, campos, ya, HOY);
  assert.deepEqual(dice(ya), { Nombre: 'Marta Ruiz' }); assert.deepEqual(Object.values(e.forma.properties).map((x) => x.enum), [undefined, undefined, ['', 'Dentro', 'Terraza'], ['', 'sí']]); assert.ok(!/Teléfono|ofertas/.test(e.mensajes[1].content), 'un teléfono que no hay, ni se pregunta');
  assert.deepEqual(e.lee('{"c1":"Uno es celíaco","c2":"Vizcaya","c3":"Terraza","c4":"sí"}').map((x) => [x.casilla, x.dice, !!x.mira]), [['Alergias', 'Uno es celíaco', false], ['Mesa', 'Terraza', true], ['Necesito trona', '✓', true]]); assert.deepEqual(e.lee('no sé'), []); assert.deepEqual(e.lee('{"c1":"No consta"}'), []);
  // Un día o una hora que no existen no se ponen
  const cita = encargo('Quiero una cita', [F('Día', 'date'), F('Hora', 'time')], [], HOY), pone = (c1, c2) => cita.lee({ c1, c2 }).map((x) => x.dice); assert.deepEqual(pone('2027-02-28', '17:30'), ['2027-02-28', '17:30']);
  for (const [d, h] of [['2027-02-31', '25:99'], ['2027-13-01', '24:00'], ['2027-02-29', '17:60'], ['2027-00-10', '99:99']]) assert.deepEqual(pone(d, h), [], `${d} ${h}`);
  assert.equal(encargo(t, [F('Nombre')], [{ i: 0, dice: 'Marta Ruiz' }], HOY), undefined);
});
