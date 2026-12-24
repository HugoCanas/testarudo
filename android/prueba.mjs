// Comprueba las manos de Android con una app pequeña. Enciende el emulador: node --test android/prueba.mjs
import assert from 'node:assert/strict';
import { mkdtemp, stat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { after, before, describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import * as manos from '../manos-android.mjs';
import { distinta } from '../pantalla.mjs';
import { cuaderno, encargo } from '../testarudo.mjs';

const P = (en) => ({ accion: 'pulsa', en }), A = (accion, texto, en) => ({ accion, texto, en });
let app;
before(async () => { app = (await manos.prepara(await manos.compila(join(dirname(fileURLToPath(import.meta.url)), 'prueba')), await mkdtemp(join(tmpdir(), 'testarudo-')))).donde; await manos.movil(); });
after(manos.apaga);
const usa = async (...pasos) => (await cuaderno(app, manos).usar({ pasos })).texto.split(/\n(?=\d+\. )/); // lo que dice de cada paso

describe('Manos de Android', () => {
  it('cuenta lo que cambia y oye los avisos que se van solos', async () => {
    const t = await usa(P('Sumar uno'), P('No hace nada'), P('Avisar'), P('Cerrado'));
    assert.match(t[1], /^1\. Toca «Sumar uno» →[^]*Llevas 0 → Llevas 1/);
    assert.match(t[2], /^2\. Toca «No hace nada» → NO CAMBIA NADA/);
    assert.match(t[3], /Sale un aviso que se va solo: «Guardado»/);
    assert.match(t[4], /está desactivado/);
  });

  it('llama a cada caja como dice su letrero, y si no tiene, por su pista', async () => {
    const t = await usa(A('escribe', '7', 'Años'), A('escribe', 'Ana', 'Nombre'));
    assert.match(t[1], /^1\. En «Años» escribe «7» → textbox "Años": vacío → 7/); assert.match(t[2], /textbox "Nombre": vacío → Ana/);
  });

  it('distingue un toque, dos seguidos y mantener', async () => {
    const t = await usa(P('Ficha'), A('doble', '', 'Ficha'), A('manten', '', 'Ficha'));
    assert.match(t[1], /NO CAMBIA NADA/);
    assert.match(t[2], /Sin gestos → Doble toque/);
    assert.match(t[3], /Doble toque → Lo has mantenido/);
  });

  it('escribe con tildes, y en una caja de números solo entran números', async () => {
    assert.equal(await (await manos.movil()).sh('ime list -s'), '', 'con teclado, la pantalla se mueve al ir a tocar');
    const t = await usa(A('escribe', 'Íñigo 🙂', 'Nombre'), A('escribe', 'a1b2', 'Edad'), A('elige', 'Verde', 'Color'), A('elige', 'Negro', 'Color'));
    assert.match(t[1], /vacío → Íñigo 🙂/);
    assert.match(t[2], /vacío → 12\b/);
    assert.match(t[3], /Rojo → Verde/);
    assert.match(t[4], /no tiene la opción «Negro»\. Hay: Rojo, Verde, Azul/);
  });

  it('cada texto va a su caja, aunque se pase deprisa de una a otra', async () => {
    const t = await usa(...[1, 2, 3, 4, 5, 6].flatMap((i) => [A('escribe', `vez ${i}`, 'Nombre'), A('escribe', `${i}`, 'Edad')]));
    for (const i of [2, 3, 4, 5, 6]) { assert.match(t[i * 2 - 1], new RegExp(`"Nombre": vez ${i - 1} → vez ${i}$`, 'm')); assert.match(t[i * 2], new RegExp(`"Años": ${i - 1} → ${i}$`, 'm')); }
  });

  it('oye el segundo aviso, que espera a que se vaya el primero', async () => {
    assert.match((await usa(P('Avisar'), P('Avisar')))[2], /Sale un aviso que se va solo: «Guardado»/);
  });

  it('si no se le dice qué, desliza la lista que se puede mover, esté donde esté', async () => {
    const t = await usa(A('desliza', 'abajo'), A('desliza', 'arriba'), A('desliza', 'arriba'));
    assert.match(t[2], /\+ option "Cosa 1"/); assert.match(t[3], /NO CAMBIA NADA/);
  });

  it('desliza una lista larga y toca lo que no se veía', async () => {
    assert.match((await usa()).join('\n'), /list "Cosas": \[hay más: desliza abajo\]/);
    const t = await usa(A('desliza', 'abajo', 'Cosas'), A('desliza', 'abajo', 'Cosas'), P('Cosa 15'));
    assert.match(t[1], /\+ option "Cosa 1[1-9]"/);
    assert.match(t[3], /Elegida la Cosa 15/);
  });

  it('ve las ventanas que se ponen encima, las otras pantallas y cuándo se sale de la app', async () => {
    const t = await usa(P('Preguntar'), P('Sí'), P('Otra pantalla'), A('atras'), P('Ajustes'), A('atras'));
    assert.match(t[1], /\+ dialog "¿Seguro\?"[^]*\+ button "Sí"/);
    assert.doesNotMatch(t[1], /− /); // lo de debajo sigue ahí
    assert.match(t[2], /Sin gestos → Ha dicho que sí/);
    assert.match(t[3], /Se abre la pantalla \.Principal\$Otra/);
    assert.match(t[5], /Se sale de la app: ahora se ve com\.android\.settings/);
    assert.match(t[6], /Se vuelve a la app/);
  });

  it('espera un poco a lo que tarda en salir', async () => {
    assert.match((await usa(P('Otra pantalla'), P('Ya está')))[2], /Esta es otra pantalla → Listo/);
  });

  it('toca por donde se puede, y si algo está tapado del todo dice qué lo tapa', async () => {
    const t = await usa(P('Medio'), P('Centro'), P('Tapado'));
    assert.match(t[1], /Sin gestos → Tocado: Medio/);
    assert.match(t[2], /Tocado: Medio → Tocado: Centro/);
    assert.match(t[3], /no se puede tocar: lo tapa button "Centro"/);
  });

  it('nota si se queda colgada, y después sigue como si nada', async () => {
    assert.match((await usa(P('Colgar'), P('Sumar uno'))).at(-1), /LA APP SE QUEDA COLGADA/);
    assert.match((await usa(P('Sumar uno')))[1], /Llevas 0 → Llevas 1/);
  });

  it('si las manos se atascan arrancan otras, y si quien no contesta es la app lo dice', async () => {
    const { sh } = await manos.movil(), para = (p) => sh(`am freeze --sticky ${p}`);
    await para('testarudo.manos');
    assert.match((await usa(P('Sumar uno')))[1], /Llevas 0 → Llevas 1/);
    const { hechos: [h] } = await manos.pasada(app, [P('Sumar uno')], { mira: (m, momento) => momento === 'antes' && para('testarudo.prueba') });
    assert.match(h.sucesos[0], /LA APP SE QUEDA COLGADA/);
    assert.equal(h.error, undefined);
  });

  it('si Android cierra la app por falta de memoria, vuelve a empezar', async () => {
    let veces = 0;
    const { hechos: [h] } = await manos.pasada(app, [P('Sumar uno')], { mira: (m, momento) => momento === 'antes' && !veces++ && m.sh(`log -p i -t lowmemorykiller "Kill 'testarudo.prueba' (1), uid 1, oom_score_adj 0 to free 1kB"; am force-stop testarudo.prueba`) });
    assert.equal(veces, 2);
    assert.match(h.cambios.join(), /Llevas 0 → Llevas 1/);
  });

  it('nota lo que se pierde al girar y al volver después de un rato', async () => {
    for (const paso of [A('gira'), A('sal', 'rato')]) assert.match((await usa(P('Sumar uno'), paso))[2], /Llevas 1 → Llevas 0/);
    assert.match((await usa(P('Sumar uno'), A('sal')))[2], /NO CAMBIA NADA/);
  });

  it('dice si dos toques abren dos diálogos, que solo se ve el de encima', async () => {
    const t = await usa(A('doble', '', 'Cargar'), P('Vale'), P('Vale'));
    assert.match(t[1], /hay dos iguales, una encima de otra/);
    assert.match(t[3], /− dialog "Sigo aquí"/); // el segundo «Vale» cierra el que quedaba
    assert.doesNotMatch((await usa(A('doble', '', 'Avisar')))[1], /dos iguales/);
  });

  it('no culpa al botón que cierra un diálogo de lo que cambió al girar con él abierto', async () => {
    const t = await usa(P('Sumar uno'), P('Aguanta'), A('gira', 'horizontal'), P('Vale'));
    assert.doesNotMatch(t[3], /Llevas/);
    assert.match(t[4], /Llevas 1 → Llevas 0[^]*no se veía desde «Gira el móvil a horizontal»/);
    assert.doesNotMatch((await usa(P('Aguanta'), P('Vale')))[2], /no se veía/);
  });

  it('repite lo hecho girando el móvil: si se cierra lo apunta con los pasos justos, y dice qué más se pierde', async () => {
    const c = cuaderno(app, manos);
    await c.usar({ pasos: [P('Sumar uno'), P('Elegir'), P('Enseñar')] });
    const raros = await c.tuerce();
    assert.deepEqual(c.fallos.map((f) => f.titulo), ['Toca «Elegir», gira el móvil y toca «Enseñar»: la app se cierra']);
    assert.deepEqual(c.fallos[0].hechos.map((h) => h.paso.accion), ['pulsa', 'gira', 'gira', 'pulsa']); // «Sumar uno» sobra
    assert.match(c.fallos[0].obtenido, /NullPointerException[^]*Principal\.java:\d+/);
    assert.match(encargo(c, 'x', '', '', '', raros), /girando el móvil[^]*- Toca «Sumar uno» → text: Llevas 1 → Llevas 0/);
  });

  it('dice por qué se cierra y en qué línea, lo apunta si se repite y lo graba', async () => {
    const c = cuaderno(app, manos);
    assert.match((await c.usar({ pasos: [P('Romper')] })).texto, /LA APP SE CIERRA: java\.lang\.IllegalStateException: se ha roto \(en Principal\.java:\d+, onCreate\)/);
    assert.match((await c.apuntar({ pasada: 1, paso: 1, titulo: 'Se cierra', promesa: 'Romper', esperado: 'nada', obtenido: 'se cierra' })).texto, /Se repite siempre: apuntado/);
    const carpeta = await mkdtemp(join(tmpdir(), 'testarudo-')), v = await manos.graba(app, c.fallos[0], carpeta, 'fallo-1');
    assert.ok(v.igual && v.tiempos.length === 2 && (await stat(join(carpeta, v.video))).size > 10000, JSON.stringify(v));
  });

  it('se pone en un sitio del mapa', async () => {
    const [, , permiso] = await usa(A('ubicacion', '43.263, -2.935'), P('Dónde estoy'));
    assert.match(permiso, /button "/);
    const t = await usa(A('ubicacion', '43.263, -2.935'), P('Dónde estoy'), P(/button "([^"]*(?:using|usa)[^"]*)"/i.exec(permiso)[1]), P('Dónde estoy'), A('espera', '8'));
    assert.match(t[1], /^1\. Ponte en 43\.263, -2\.935 → /); assert.match(t.slice(3).join(), /Estás en 43\.263 y -2\.935/);
  });

  it('agita el móvil', async () => { assert.match((await usa(A('agita')))[1], /^1\. Agita el móvil → [^]*Agitado/); });

  it('adelanta el reloj, y la pasada siguiente vuelve a empezar en hoy', async () => {
    const { sh } = await manos.movil(), fecha = () => sh('date +%F'), dentroDe = (dias) => new Date(Date.now() + dias * 864e5).toISOString().slice(0, 10); // el emulador va con la hora universal
    await manos.pasada(app, [A('reloj', '+2 días'), A('reloj', '+1 día')]); assert.equal(await fecha(), dentroDe(3));
    await manos.pasada(app, []); assert.equal(await fecha(), dentroDe(0));
  });

  it('el reloj del móvil no cuenta como que la app hace algo, ni después de girarla y de cambiarle el aspecto', async () => {
    await manos.pasada(app, [A('gira'), A('gira'), A('aspecto', 'oscuro'), A('aspecto', 'letra grande')]);
    const foto = async () => (await manos.pasada(app, [])).foto, antes = await foto();
    await (await manos.movil()).sh('cmd alarm set-timezone Asia/Tokyo');
    assert.equal(distinta(antes, await foto()), 0);
  });
});
