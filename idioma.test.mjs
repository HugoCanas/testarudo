// node --test idioma.test.mjs
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { copyFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { after, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import { aparte, tira } from './ajustes.mjs';

const D = aparte('idioma'), AQUI = fileURLToPath(new URL('.', import.meta.url)); after(() => tira(D));
/** Lo que sale en un ordenador que está en ese idioma, con las frases en inglés que haya. */
const en = async (idioma, frases) => {
  for (const f of ['idioma.mjs', 'frases.mjs']) await copyFile(join(AQUI, f), join(D, f)); await writeFile(join(D, 'en.mjs'), `export const EN = ${JSON.stringify(frases)};`); await writeFile(join(D, 'package.json'), '{"type":"module"}');
  await writeFile(join(D, 'dice.mjs'), 'import { di, IDIOMA, LENGUA, LENGUA_WEB } from "./idioma.mjs"; console.log(JSON.stringify([di`Hola`, IDIOMA, LENGUA, LENGUA_WEB]));'); return JSON.parse(execFileSync(process.execPath, [join(D, 'dice.mjs'), `--idioma=${idioma}`], { encoding: 'utf8' }));
};

it('mientras no haya frases en inglés, lo que sale en español se marca como español; las webs se abren en el idioma de la persona', async () => {
  assert.deepEqual(await en('en-US', {}), ['Hola', 'es', 'es-ES', 'en-GB']); assert.deepEqual(await en('ca-ES', {}), ['Hola', 'es', 'es-ES', 'es-ES']);
  assert.deepEqual(await en('en-US', { Hola: 'Hello' }), ['Hello', 'en', 'en-GB', 'en-GB'], 'en cuanto las hay, cambia solo'); assert.deepEqual(await en('es-MX', { Hola: 'Hello' }), ['Hola', 'es', 'es-ES', 'es-ES']);
});
