import assert from 'node:assert/strict';
import { test } from 'node:test';
import { execFile } from 'node:child_process';
import { readdirSync, readFileSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import ts from 'typescript';
import { aparte, tira } from './ajustes.mjs';
import { EN } from './en.mjs';
import { traductor } from './frases.mjs';
import { SUELTAS } from './juzga.mjs';

const lee = (f) => readFileSync(new URL(f, import.meta.url), 'utf8'), en = (d, r) => readdirSync(new URL(d, import.meta.url)).filter((x) => r.test(x) && !x.includes('.test.')).map((x) => `${d}${x}`.replace('./', ''));
/** Las frases de ese código, como las busca `traductor`: «Faltan {0} pasos». */
const deCodigo = (t) => { const l = [], ve = (n) => { if (ts.isTaggedTemplateExpression(n) && n.tag.getText() === 'di') { const x = n.template; l.push(ts.isNoSubstitutionTemplateLiteral(x) ? x.text : x.head.text + x.templateSpans.map((y, i) => `{${i}}${y.literal.text}`).join('')); } ts.forEachChild(n, ve); }; ve(ts.createSourceFile('x.mjs', t, ts.ScriptTarget.Latest, true, ts.ScriptKind.JS)); return l; };
const usadas = new Map(), pon = (f, l) => { for (const x of l) if (!usadas.has(x)) usadas.set(x, f); };
for (const f of [...en('./', /\.mjs$/), ...en('./extension/', /\.mjs$/)]) pon(f, deCodigo(lee(`./${f}`)));
for (const f of [...en('./', /\.html$/), ...en('./extension/', /\.html$/)]) { const t = lee(`./${f}`); pon(f, [...t.matchAll(/\{\{([^}]+)\}\}/g)].map((m) => m[1])); pon(f, [...t.matchAll(/data-di[^>]*>([^<]+)</g)].map((m) => m[1].trim())); for (const [, x] of t.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)) pon(f, deCodigo(x)); }
pon('juzga.mjs', SUELTAS);
const huecos = (t) => [...new Set(t.match(/\{\d+\}/g))].sort().join();

test('cada frase que ve la persona está en inglés', () => { const faltan = [...usadas].filter(([x]) => !(x in EN)).map(([x, f]) => `${f}: ${x}`); assert.ok(usadas.size > 1400, `solo encuentro ${usadas.size}`); assert.deepEqual(faltan, []); });
test('en inglés no sobra ninguna, ni le falta un hueco, ni queda nada en español', () => {
  assert.deepEqual(Object.keys(EN).filter((x) => !usadas.has(x)), []);
  assert.deepEqual(Object.entries(EN).filter(([a, b]) => huecos(a) !== huecos(b)).map(([a]) => a), []);
  assert.deepEqual(Object.entries(EN).filter(([, b]) => !b || /[«»¿¡ñ]/.test(b.replaceAll('engaño', ''))).map(([a]) => a), []);
  assert.deepEqual(Object.keys(EN).filter((x) => /\{\d\d/.test(x)), [], 'como mucho, diez huecos');
});
test('los huecos van donde diga el inglés', () => { const di = traductor({ 'el {0} de {1}': "{1}'s {0}" }); assert.equal(di`el ${'pan'} de ${'Ana'}`, "Ana's pan"); });
test('En inglés, una web se revisa y se cuenta entera en inglés, y las opciones también se escriben así', async () => {
  const d = await aparte('ingles'), web = join(d, 'web'), va = promisify(execFile);
  try {
    await mkdir(web); await writeFile(join(web, 'index.html'), '<!DOCTYPE html><html lang="en"><title>Bakery</title><h1>Bakery</h1><a href="nope.html">Opening hours</a><img src="no.jpg" width="90" height="60"><p style="color:#bbb">Hard to read</p>');
    const r = await va(process.execPath, [fileURLToPath(new URL('entra.mjs', import.meta.url)), 'check', web, '--language=en', '--pages=1']).catch((e) => e); assert.match(r.stdout, /\d+ broken things? found/, r.stdout + r.stderr);
    const f = /\S.*index\.html/.exec(r.stdout)[0].trim(), t = await readFile(f, 'utf8'); await tira(dirname(f));
    assert.match(t, /<html lang="en">/); assert.match(t, /The link “Opening hours”/); assert.doesNotMatch(t.replace(/<(style|script)[^]*?<\/\1>/g, ''), /[«»¿¡ñ]|\b(página|enlace|botón|portada|para que|está|cosas?)\b/i);
  } finally { await tira(d); }
});
test('el informe de ¿Me fío? dice en qué idioma está: si no, el lector de pantalla lo lee con otro acento', async () => {
  const r = await promisify(execFile)(process.execPath, [fileURLToPath(new URL('entra.mjs', import.meta.url)), 'mefio', 'Your parcel is on hold: pay the 1.99 fee now', '--language=en']).catch((e) => e), f = /\S.*index\.html/.exec(r.stdout)?.[0].replace(/^.*?: /, '').trim(); assert.ok(f, r.stdout + r.stderr);
  try { assert.match(await readFile(f, 'utf8'), /<html lang="en">/); } finally { await tira(dirname(f)); }
});
test('lo que recibe el traductor detrás no se pasa suelto a map: le llegaría el número del sitio', () => { for (const f of en('./', /\.mjs$/)) assert.doesNotMatch(lee(`./${f}`), /\.(flatM|m)ap\((manos\.)?(dicho|llamado|porque)\)/, f); });
