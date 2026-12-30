// node --test actualiza.test.mjs
// Sin Internet: lo que contestaría GitHub se le da aquí, y las piezas se copian de esta carpeta en vez de descargarlas.
import assert from 'node:assert/strict';
import { execFile, execFileSync } from 'node:child_process';
import { chmodSync, cpSync, existsSync, mkdirSync, readFileSync, renameSync, rmSync, unlinkSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { after, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import { actualiza, cambia, deQueTipo, hayOtra, leFaltan, porElInstalador } from './actualiza.mjs';
import { aparte, tira } from './ajustes.mjs';

const AQUI = fileURLToPath(new URL('.', import.meta.url)), D = aparte('actualiza-prueba'), A = 'a'.repeat(40), B = 'b'.repeat(40), UNIX = process.platform === 'win32' && 'en Windows lo hace el instalador: ver instala.test.mjs';
after(() => tira(D));
/** Una copia como la que sale del ZIP de GitHub, con su día apuntado. */
const copia = (nombre, sha, pone = {}) => { const d = join(D, nombre); for (const f of execFileSync('git', ['-C', AQUI, 'ls-files', '-co', '--exclude-standard', '-z'], { encoding: 'utf8' }).split('\0').filter((x) => x && existsSync(join(AQUI, x)) && !/^\.claude|^examen|^android|\.test\.mjs$/.test(x))) { mkdirSync(dirname(join(d, f)), { recursive: true }); cpSync(join(AQUI, f), join(d, f)); } writeFileSync(join(d, 'hecha.txt'), sha ? `${sha} 2026-12-01T10:00:00+01:00\n` : '$Format:%H %cI$\n'); for (const [f, t] of Object.entries(pone)) writeFileSync(join(d, f), t); return d; };
const lee = (...x) => readFileSync(join(...x), 'utf8'), pone = (t, ...x) => { mkdirSync(dirname(join(...x)), { recursive: true }); writeFileSync(join(...x), t); };
const npm = () => { const f = join(D, 'npm'); writeFileSync(f, `#!/bin/sh\necho "$@" > npm-dicho.txt\nln -s "${join(AQUI, 'node_modules')}" node_modules\n`); chmodSync(f, 0o755); return f; };
const github = (estado, j) => async (u) => { github.van.push(u); if (estado === 'cae') throw new Error('ENOTFOUND'); return { ok: estado === 200, status: estado, json: async () => j }; }; github.van = [];
const COMMIT = (sha) => ({ sha, commit: { committer: { date: '2026-12-29T09:00:00Z' } } });

it('mira si hay otra versión y lo dice claro: la que hay, la que tienes, de dónde viene, o que el sitio es privado', async () => {
  const d = join(D, 'mira'); pone(JSON.stringify({ name: 'testarudo', desde: 'github:alguien/testarudo#rama' }), d, 'package.json'); pone(`${A} 2026-12-01T10:00:00+01:00`, d, 'hecha.txt'); const mira = (trae, tipo = 'carpeta') => hayOtra({ d, trae, tipo });
  let r = await mira(github(200, COMMIT(B))); assert.deepEqual([r.estado, r.sha], ['nueva', B]); assert.match(r.dice, /del 29 de diciembre de 2026\. La tuya es del 1 de diciembre de 2026[^]*La saco de github\.com\/alguien\/testarudo[^]*Tus datos y tus guías no se tocan[^]*Si algo falla, se queda/); assert.deepEqual(github.van, ['https://api.github.com/repos/alguien/testarudo/commits/rama']); assert.match((await mira(github(200, COMMIT(B)), 'instalada')).dice, /se cierra, y se vuelve a abrir solo/);
  assert.equal((await mira(github(200, COMMIT(A)))).estado, 'igual'); assert.match((await mira(github(200, { sha: B, commit: { committer: { date: '2026-11-01T09:00:00Z' } } }))).dice, /más nueva/); assert.match((await mira(github(200, { sha: B, commit: { committer: { date: '2026-12-01T19:30:00+01:00' } } }))).dice, /1 de diciembre de 2026[^.]*\d+:30\. La tuya[^.]*\d+:00\./); pone('$Format:%H %cI$', d, 'hecha.txt'); assert.match((await mira(github(200, COMMIT(A)))).dice, /No sé de qué día es la tuya/);
  for (const [n, t] of [[404, 'instalada'], [401, 'carpeta']]) { r = await mira(github(n), t); assert.equal(r.estado, 'privado'); assert.match(r.dice, /es privado, o ya no está ahí\. No guardo contraseñas[^]*github\.com\/alguien\/testarudo\/tree\/rama[^]*Download ZIP/); assert.match(r.dice, t === 'instalada' ? /Instalar Testarudo/ : /testarudo actualiza "LA CARPETA/); }
  assert.match((await mira(github('cae'))).dice, /GitHub no contesta/); assert.equal((await mira(github(403))).estado, 'sinred'); assert.equal((await mira(github(200, { sha: '../x' }))).estado, 'sinred'); assert.match((await mira(github(200, COMMIT(B)), 'suelta')).dice, /no está instalada[^]*Instalar Testarudo/);
  github.van.length = 0; assert.match((await mira(github(200), 'npx')).dice, /npx -y github:alguien\/testarudo#rama/); assert.match((await mira(github(200), 'git')).dice, /git pull/); assert.equal(github.van.length, 0);
});
it('sabe cómo ha llegado cada copia, y el ZIP de GitHub lleva apuntado su día', () => {
  const d = join(D, 'tipos'), env = { LOCALAPPDATA: join(d, 'local') }; mkdirSync(join(d, 'git', '.git'), { recursive: true }); assert.equal(deQueTipo(join(d, 'git')), 'git'); assert.equal(deQueTipo(join(d, '_npx', 'x', 'node_modules', 'testarudo')), 'npx'); assert.equal(deQueTipo(d, { windows: false }), 'carpeta'); assert.equal(deQueTipo(d, { windows: true, env }), 'suelta'); assert.equal(deQueTipo(join(d, 'local', 'Programs', 'Testarudo', 'programa'), { windows: true, env }), 'instalada');
  assert.match(lee(AQUI, '.gitattributes'), /^hecha\.txt export-subst$/m); assert.match(lee(AQUI, 'hecha.txt'), /^\$Format:%H %cI\$/);
});
it('pone la nueva con lo que la persona tenía dentro, y deja la de antes al lado', { skip: UNIX }, async () => {
  const d = copia('mi testarudo', A), de = copia('zip', B, { 'LEEME.md': 'la nueva' }); pone('mía', d, 'guias', 'pan', 'guia.json'); pone('{"carpeta":"/x"}', d, 'ajustes.json'); pone('sana', d, 'examen', 'sanas', 'a.txt'); const dice = [];
  const { antes } = await cambia({ d, de, npm: npm(), avisa: (x) => dice.push(x) }); assert.equal(lee(d, 'LEEME.md'), 'la nueva'); assert.match(lee(d, 'hecha.txt'), /^b{40}/); assert.deepEqual([lee(d, 'guias', 'pan', 'guia.json'), lee(d, 'ajustes.json'), lee(d, 'examen', 'sanas', 'a.txt')], ['mía', '{"carpeta":"/x"}', 'sana']); assert.match(lee(d, 'npm-dicho.txt'), /ci --omit=dev --ignore-scripts/); assert.equal(dice.length, 3);
  assert.match(lee(antes, 'hecha.txt'), /^a{40}/); assert.equal(lee(antes, 'guias', 'pan', 'guia.json'), 'mía'); assert.ok(!existsSync(`${d}-nueva`)); // y se puede volver
  rmSync(d, { recursive: true }); renameSync(antes, d); await cambia({ d, de, npm: npm() }); await cambia({ d, de, npm: npm() }); assert.equal(lee(d, 'guias', 'pan', 'guia.json'), 'mía', 'dos veces seguidas');
});
it('si la nueva está rota, a medias o no es Testarudo, se queda la que había', { skip: UNIX }, async () => {
  const d = copia('se-queda', A), rota = copia('rota', B, { 'pantalla.mjs': 'export const corta = 1; throw new Error("rota");' }), media = copia('media', B), otra = join(D, 'otra'); unlinkSync(join(media, 'motor.mjs')); pone('{"name":"otra"}', otra, 'package.json'); pone('mía', d, 'guias', 'x.json'); const igual = () => { assert.match(lee(d, 'hecha.txt'), /^a{40}/); assert.equal(lee(d, 'guias', 'x.json'), 'mía'); assert.ok(!existsSync(`${d}-nueva`)); assert.ok(!existsSync(`${d}-antes`)); };
  await assert.rejects(cambia({ d, de: rota, npm: npm() }), /no he cambiado nada: la versión que tenías sigue en su sitio/); igual(); assert.deepEqual(leFaltan(media), ['motor.mjs']); await assert.rejects(cambia({ d, de: media, npm: npm() }), /le faltan archivos \(motor\.mjs\)[^]*Descarga el ZIP otra vez/); igual(); await assert.rejects(cambia({ d, de: otra, npm: npm() }), /no hay ningún Testarudo/); igual(); await assert.rejects(cambia({ d, de: copia('buena', B), npm: join(D, 'no-existe') }), /no he cambiado nada/); igual();
  pone('de la persona', `${d}-antes`, 'fotos.txt'); await assert.rejects(cambia({ d, de: join(D, 'buena'), npm: npm() }), /no es mía/); assert.equal(lee(`${d}-antes`, 'fotos.txt'), 'de la persona');
});
it('descarga de GitHub justo la versión que ha enseñado, y si se corta no cambia nada', { skip: UNIX }, async () => {
  const d = copia('baja', A), z = copia('x-1', B), tar = join(D, 'x.tar.gz'); execFileSync('tar', ['-czf', tar, '-C', D, 'x-1']); const van = [], da = (cuerpo, status = 200) => async (u) => { van.push(u); return new Response(cuerpo, { status }); };
  for (const t of [da(readFileSync(tar).subarray(0, 5000)), da('nada', 503), da('no es un tar')]) await assert.rejects(actualiza({ d, tipo: 'carpeta', sha: B, trae: t, npm: npm() }), /no he cambiado nada/); assert.match(lee(d, 'hecha.txt'), /^a/);
  assert.match((await actualiza({ d, tipo: 'carpeta', sha: B, trae: da(readFileSync(tar)), npm: npm() })).dice, /Hecho\. Cierra Testarudo y vuelve a abrirlo[^]*baja-antes/); assert.match(lee(d, 'hecha.txt'), /^b/); assert.equal(van.at(-1), `https://codeload.github.com/HugoCanas/testarudo/tar.gz/${B}`);
  await assert.rejects(actualiza({ d, tipo: 'carpeta', carpeta: d, npm: npm() }), /la carpeta que ya usas/); await assert.rejects(actualiza({ d, tipo: 'npx' }), /npx -y/);
  // La instalada, por el instalador de la nueva, en su ventana
  const lanzado = []; const r = await actualiza({ d: join(D, 'baja'), tipo: 'instalada', carpeta: z, lanza: (...x) => { lanzado.push(x); return { unref() {} }; } }); assert.equal(r.ventana, true); assert.equal(lanzado[0][0], 'cmd.exe'); const { orden } = porElInstalador("C:\\Lo d'Ana", 'C:\\paso'); assert.match(orden, /& 'C:\\Lo d''Ana.windows.instala\.ps1' -Si; if \(\$LASTEXITCODE\)[^]*Remove-Item -LiteralPath 'C:\\paso'/); assert.doesNotMatch(porElInstalador(z).orden, /Remove-Item/, 'la carpeta de la persona no se borra');
});
it('con el ZIP a medias o sin preparar, lo dice con palabras y no con un error del programa', async () => {
  const d = copia('suelta', A), corre = (...a) => new Promise((ok) => { execFile(process.execPath, [join(d, 'entra.mjs'), ...a], { env: { ...process.env, TESTARUDO_IDIOMA: 'es', TESTARUDO_CARPETA: join(D, 'datos') }, timeout: 60000 }, (e, sale, mal) => ok({ codigo: e?.code ?? 0, sale: sale + mal })); });
  for (const a of [['mi-web.invalid'], [], ['mefio', 'hola']]) { const r = await corre(...a); assert.equal(r.codigo, 1); assert.match(r.sale, process.platform === 'win32' ? /abre «Instalar Testarudo»/ : /faltan las piezas[^]*npm ci --omit=dev/); assert.doesNotMatch(r.sale, /at |Error:/); }
  unlinkSync(join(d, 'motor.mjs')); const r = await corre('mi-web.invalid'); assert.equal(r.codigo, 1); assert.match(r.sale, /le faltan archivos \(motor\.mjs\)[^]*extráelo entero/); assert.doesNotMatch(r.sale, /Error:/);
});
