// node --test frases.test.mjs
import assert from 'node:assert/strict';
import { it } from 'node:test';
import { fraseador, traductor } from './frases.mjs';

const { frasea } = fraseador(traductor({}));

it('dice los pasos como una persona', () => {
  for (const [paso, dicho] of [[{ accion: 'pulsa', en: 'button "Citas"', veces: 2 }, 'Pulsa «Citas» dos veces'], [{ accion: 'escribe', en: 'textbox "Correo"', dato: 'correo' }, 'En «Correo» escribe tu correo'], [{ accion: 'tecla', texto: 'Enter' }, 'Pulsa la tecla Intro'], [{ accion: 'tecla', texto: 'Control+s' }, 'Pulsa la tecla Ctrl+s']]) assert.equal(frasea(paso), dicho);
});

it('lo que se llama como algo que traen todos los objetos no enseña el código de una función', () => {
  assert.equal(frasea({ accion: 'constructor' }), 'constructor'); assert.equal(frasea({ accion: 'tecla', texto: 'constructor' }), 'Pulsa la tecla constructor'); assert.equal(traductor({})('constructor'), 'constructor');
  assert.doesNotMatch(frasea({ accion: 'escribe', en: 'textbox "X"', dato: 'constructor' }), /function|native/);
});
