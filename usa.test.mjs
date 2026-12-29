// node --test usa.test.mjs
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { mkdtemp, mkdir, readdir, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { it } from 'node:test';
import { ORDENES } from './ordenes.mjs';
import { pasoDe, pasosDe } from './usa.mjs';

const D = await mkdtemp(join(tmpdir(), 'usa-')), WEB = join(D, 'web'), corre = (...args) => new Promise((ok) => { execFile(process.execPath, ['usa.mjs', ...args], { env: { ...process.env, TESTARUDO_CARPETA: D, TESTARUDO_IDIOMA: 'es' }, maxBuffer: 1e8 }, (e, dice, mal) => ok({ codigo: e?.code ?? 0, dice, mal })); });
await mkdir(WEB); await writeFile(join(WEB, 'index.html'), `<!DOCTYPE html><html lang="es"><meta charset="utf-8"><title>La compra</title><h1>La compra</h1><label>Cuántos <input id="n" type="number" value="1"></label><button id="b">Añadir a 3 €</button><p id="t">Total: 0 €</p><script>b.onclick = () => { t.textContent = 'Total: 3 €'; };</script></html>`);

it('entiende los pasos escritos a mano y en JSON', () => {
  assert.deepEqual(['pulsa:Guardar', 'escribe:Nombre=Ana', 'escribe:textbox "a=b"=c=d', 'tecla:Enter', 'recarga', 'arrastra:Tarjeta=+200,-50', 'elige: Día = Lunes 4'].map(pasoDe), [{ accion: 'pulsa', en: 'Guardar' }, { accion: 'escribe', en: 'Nombre', texto: 'Ana' }, { accion: 'escribe', en: 'textbox "a=b"', texto: 'c=d' }, { accion: 'tecla', texto: 'Enter' }, { accion: 'recarga' }, { accion: 'arrastra', en: 'Tarjeta', a: '+200,-50' }, { accion: 'elige', en: 'Día', texto: 'Lunes 4' }]);
  assert.deepEqual(pasosDe(['pulsa:A', '[{"accion":"pulsa","en":"B"}]', '-'], () => '{"accion":"recarga"}'), [{ accion: 'pulsa', en: 'A' }, { accion: 'pulsa', en: 'B' }, { accion: 'recarga' }]); assert.throws(() => pasoDe('escribe:Nombre'), /le falta el valor/); assert.throws(() => pasosDe(['[mal']), /no son JSON/);
});

it('usa la web desde la terminal, y de un fallo que se repite deja el vídeo', async () => {
  const mira = await corre(WEB); assert.equal(mira.codigo, 0); assert.match(mira.dice, /button "Añadir a 3 €"/); const pasos = ['escribe:Cuántos=2', 'pulsa:Añadir a 3 €'], r = await corre(WEB, ...pasos, `--foto=${join(D, 'f.jpg')}`); assert.match(r.dice, /Total: 0 € → Total: 3 €/); assert.ok(existsSync(join(D, 'f.jpg')));
  const f = await corre(WEB, ...pasos, '--fallo=El total no cuenta la cantidad', '--promesa=Total: 3 €', '--esperado=6 €', '--obtenido=3 €', '--seguro'); assert.equal(f.codigo, 0, f.dice); assert.match(f.dice, /Informe hecho, con un fallo: .*index\.html/); const d = /con un fallo: (.*)index\.html/.exec(f.dice)[1]; assert.ok((await readdir(d, { recursive: true })).some((x) => /\.(webm|mp4)$/.test(x)), 'con su vídeo');
  const mal = await corre(WEB, 'pulsa:No está'); assert.match(mal.dice, /No está/); assert.equal(mal.codigo, 1); assert.equal((await corre(WEB, 'click:Añadir a 3 €')).codigo, 1); assert.equal(r.codigo, 0); assert.equal((await corre()).codigo, 1);
});

it('si lo que se demuestra es que un paso no se puede dar, acaba bien', async () => {
  const f = await corre(WEB, 'pulsa:Quitar', '--fallo=No se puede quitar nada', '--promesa=La compra', '--esperado=Un botón para quitar', '--obtenido=No hay ninguno', '--seguro'); assert.match(f.dice, /Informe hecho, con un fallo/); assert.equal(f.codigo, 0, f.dice);
});

it('la habilidad cumple las normas, y solo nombra órdenes y pasos que existen', () => {
  const { desde, version } = JSON.parse(readFileSync('package.json', 'utf8')), lee = (f) => readFileSync(f, 'utf8').replaceAll('\r\n', '\n'), t = lee('skills/testarudo/SKILL.md'), [, cabeza] = /^---\n([^]+?)\n---\n/.exec(t), dice = /description: >-\n([^]+?)\ncompat/.exec(cabeza)[1].trim(); assert.match(cabeza, /^name: testarudo$/m); assert.ok(dice.length <= 1024 && dice.length > 200, String(dice.length)); assert.ok(t.includes(`npx -y ${desde}\n`), 'la misma dirección que package.json');
  const sin = (x) => x.normalize('NFD').replace(/\p{M}/gu, ''), hay = new Set(ORDENES.flatMap((o) => o.nombres).map(sin)), pasos = lee('skills/testarudo/references/pasos.md'); for (const [, o] of `${t}\n${pasos}`.matchAll(/testarudo ([\p{L}]+)/gu)) assert.ok(hay.has(sin(o)), `testarudo ${o}`);
  const suyos = JSON.parse(readFileSync('.claude-plugin/plugin.json', 'utf8')); assert.equal(suyos.version, version); assert.deepEqual(suyos.mcpServers.testarudo.args, ['-y', desde, 'mcp']); assert.equal(JSON.parse(readFileSync('.claude-plugin/marketplace.json', 'utf8')).plugins[0].name, suyos.name);
});
