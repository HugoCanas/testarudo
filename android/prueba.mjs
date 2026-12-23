// Comprueba las manos de Android con una app pequeña. Enciende el emulador: node --test android/prueba.mjs
import assert from 'node:assert/strict';
import { mkdtemp, stat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { after, before, describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import * as manos from '../manos-android.mjs';
import { cuaderno } from '../testarudo.mjs';

const P = (en) => ({ accion: 'pulsa', en }), A = (accion, texto, en) => ({ accion, texto, en });
let app;
before(async () => { app = (await manos.prepara(await manos.compila(join(dirname(fileURLToPath(import.meta.url)), 'prueba')))).donde; await manos.movil(); });
after(manos.apaga);
const usa = async (...pasos) => (await cuaderno(app, manos).usar({ pasos })).texto;

describe('Manos de Android', () => {
  it('cuenta lo que cambia y oye los avisos que se van solos', async () => {
    const t = await usa(P('Sumar uno'), P('No hace nada'), P('Avisar'), P('Cerrado'));
    assert.match(t, /1\. Toca «Sumar uno» →[^2]*Llevas 0 → Llevas 1/);
    assert.match(t, /2\. Toca «No hace nada» → NO CAMBIA NADA/);
    assert.match(t, /3\. Toca «Avisar» →[^4]*Sale un aviso que se va solo: «Guardado»/);
    assert.match(t, /4\. [^]*está desactivado/);
  });

  it('distingue un toque, dos seguidos y mantener', async () => {
    const t = await usa(P('Ficha'), A('doble', '', 'Ficha'), A('manten', '', 'Ficha'));
    assert.match(t, /1\. Toca «Ficha» → NO CAMBIA NADA/);
    assert.match(t, /2\. [^3]*Sin gestos → Doble toque/);
    assert.match(t, /3\. [^]*Doble toque → Lo has mantenido/);
  });

  it('escribe con tildes, y en una caja de números solo entran números', async () => {
    const t = await usa(A('escribe', 'Íñigo 🙂', 'Nombre'), A('escribe', 'a1b2', 'Edad'), A('elige', 'Verde', 'Color'), A('elige', 'Negro', 'Color'));
    assert.match(t, /1\. [^]*vacío → Íñigo 🙂/);
    assert.match(t, /2\. [^]*vacío → 12\b/);
    assert.match(t, /3\. [^]*Rojo → Verde/);
    assert.match(t, /4\. [^]*no tiene la opción «Negro»\. Hay: Rojo, Verde, Azul/);
  });

  it('desliza una lista larga y toca lo que no se veía', async () => {
    assert.match(await usa(), /list "Cosas": \[hay más: desliza abajo\]/);
    const t = await usa(A('desliza', 'abajo', 'Cosas'), A('desliza', 'abajo', 'Cosas'), P('Cosa 15'));
    assert.match(t, /1\. [^2]*hay más arriba/);
    assert.match(t, /Elegida la Cosa 15/);
  });

  it('ve las ventanas que se ponen encima, las otras pantallas y cuándo se sale de la app', async () => {
    const t = await usa(P('Preguntar'), P('Sí'), P('Otra pantalla'), A('atras'), P('Ajustes'), A('atras'));
    assert.match(t, /1\. [^2]*¿Seguro\?/);
    assert.match(t, /2\. [^3]*Ha dicho que sí/);
    assert.match(t, /3\. [^4]*Se abre la pantalla \.Principal\$?\w*/);
    assert.match(t, /5\. [^]*Se sale de la app: ahora se ve com\.android\.settings[^]*6\. [^]*Se vuelve a la app/);
  });

  it('nota lo que se pierde al girar y al volver después de un rato', async () => {
    for (const paso of [A('gira'), A('sal', 'rato')]) assert.match(await usa(P('Sumar uno'), paso), /2\. [^]*Llevas 1 → Llevas 0/, paso.accion);
    assert.doesNotMatch(await usa(P('Sumar uno'), A('sal')), /2\. [^]*Llevas 0/);
  });

  it('dice por qué se cierra y en qué línea, lo apunta si se repite y lo graba', async () => {
    const c = cuaderno(app, manos);
    assert.match((await c.usar({ pasos: [P('Romper')] })).texto, /LA APP SE CIERRA: java\.lang\.IllegalStateException: se ha roto \(en Principal\.java:\d+/);
    assert.match((await c.apuntar({ pasada: 1, paso: 1, titulo: 'Se cierra', promesa: 'Romper', esperado: 'nada', obtenido: 'se cierra' })).texto, /Se repite siempre: apuntado/);
    const carpeta = await mkdtemp(join(tmpdir(), 'testarudo-')), v = await manos.graba(app, c.fallos[0], carpeta, 'fallo-1');
    assert.ok(v.igual && v.tiempos.length === 2 && (await stat(join(carpeta, v.video))).size > 10000, JSON.stringify(v));
  });
});
