// node --test hoja.test.mjs
import assert from 'node:assert/strict';
import { it } from 'node:test';
import { traductor } from './frases.mjs';
import { paginaGuia } from './hoja.mjs';

it('el enlace de «Empieza en…» sale bien aunque la dirección lleve dólares', () => {
  const guia = (donde) => paginaGuia({ titulo: 'Citas', donde, hecha: '2026-12-30T10:00:00Z', escenas: [], final: {} }, { di: traductor({}), IDIOMA: 'es', LENGUA: 'es-ES', marca: '#123', foto: () => '' });
  for (const [donde, href] of [['https://a.es/', 'https://a.es/'], ['https://a.es/?a=$$b&c=$&d', 'https://a.es/?a=$$b&#38;c=$&#38;d'], ["https://a.es/$'x$`y$1", 'https://a.es/$&#39;x$`y$1']]) { const h = guia(donde); assert.ok(h.includes(`Empieza en <a href="${href}">`), donde); assert.ok(!h.includes('\u0001')); }
});
