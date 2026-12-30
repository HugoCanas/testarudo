// node --test direcciones.test.mjs
import assert from 'node:assert/strict';
import { it } from 'node:test';
import { direccionDe, urlDe } from './direcciones.mjs';

it('una dirección con eñes o acentos vale siempre, aunque se haya preguntado miles de veces', () => { // URL.canParse, en Node 22, empieza a decir que no
  for (let i = 1; i <= 30000; i++) { if (!urlDe('https://ñandú.es/')) assert.fail(`dice que no en la vez ${i}`); if (!direccionDe('https://españa.es/')) assert.fail(`direccionDe dice que no en la vez ${i}`); }
});

it('entiende una dirección, también a partir de otra, y si no lo es no da nada', () => {
  assert.equal(urlDe('https://ñandú.es/a').href, 'https://xn--and-6ma2c.es/a'); assert.equal(urlDe('/foto.png', 'https://a.es/b/').href, 'https://a.es/foto.png'); for (const x of ['', 'hola', '/foto.png', 'https://', 'http://a b', undefined]) assert.equal(urlDe(x), undefined, x);
  assert.deepEqual(['mi-web.com', 'localhost:5173', 'https://a.es', 'hola', 'https://'].map((x) => direccionDe(x)), ['https://mi-web.com/', 'http://localhost:5173/', 'https://a.es/', undefined, undefined]);
});
