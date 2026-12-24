// node --test arregla.test.mjs
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { cp, mkdir, mkdtemp, readFile, rm, symlink, unlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { it } from 'node:test';
import { banco, conSangria, taller } from './arregla.mjs';
import { abre, sirve } from './manos-web.mjs';

it('acepta un trozo copiado con otra sangría y corrige la del nuevo', () => {
  const t = 'a {\n  b {\n    c;\n\n    d;\n  }\n}\nx c; y\n';
  assert.deepEqual(conSangria(t, '      c;\n\n      d;', '      c;\n      if (e) {\n        f;\n      }\n\n      d;'), ['a {\n  b {\n    c;\n    if (e) {\n      f;\n    }\n\n    d;\n  }\n}\nx c; y\n', 3]);
  assert.deepEqual(conSangria(t, 'b {\n  c;\n', 'b {\n  g;\n')?.[0], 'a {\n  b {\n    g;\n\n    d;\n  }\n}\nx c; y\n', 'también si le faltan');
  assert.equal(conSangria(t, '}', ''), undefined, 'si está dos veces, no');
  assert.equal(conSangria(t, 'c', 'z'), undefined, 'un trozo de línea, tampoco');
  assert.equal(conSangria(t, '\n', 'z'), undefined);
});

it('deja cambiar solo la copia, no las pruebas, y dice si compila, si pasan las pruebas y qué hacen ahora los pasos', async () => {
  const d = await mkdtemp(join(tmpdir(), 'testarudo-')), proyecto = join(d, 'proyecto'), modulos = join(proyecto, 'node_modules'), pon = (r, t) => writeFile(join(proyecto, r), t), lee = (...r) => readFile(join(...r), 'utf8');
  await mkdir(join(proyecto, 'src'), { recursive: true });
  await mkdir(join(d, 'servidor', 'src'), { recursive: true }); await writeFile(join(d, 'servidor', 'src', 'Datos.php'), '<?php\n$precio = 9; // sumando\n');
  await symlink('D:\\IA\\tareas\\reparto\\node_modules', modulos, 'junction');
  let t, casas = [];
  try {
    await pon('package.json', '{"type":"module"}'); await pon('index.html', '<p id="n">0</p><button id="b">Sumar</button><p><i>Precio</i> <b>9 €</b></p><script type="module" src="/src/main.js"></script>');
    await pon('src/suma.js', 'export const suma = (n) => {\r\n  return n;\r\n};\r\nexport const doble = (n) => n * 2;\r\n');
    await pon('src/main.js', "import { suma } from './suma.js';\nconst n = document.getElementById('n');\ndocument.getElementById('b').onclick = () => { n.textContent = suma(Number(n.textContent)); };\n");
    await pon('src/suma.test.js', "import { expect, it } from 'vitest';\nimport { doble, suma } from './suma.js';\nit('dobla', () => expect(doble(2)).toBe(4));\nit('ya estaba roja', () => expect(suma(1)).toBe(2));\n");
    t = await taller(proyecto, join(d, 'copia'));
    const base = await t.revisa();
    assert.deepEqual(base.pruebas.map((p) => p.bien), [true, false]);
    await cp(join(d, 'copia', 'dist'), join(d, 'antes'), { recursive: true });
    casas = await Promise.all([join(d, 'antes'), join(d, 'copia', 'dist')].map((x) => sirve(x)));
    const [antes, ahora] = casas.map((s) => `http://127.0.0.1:${s.address().port}/`), b = banco(t, { esperado: 'Suma uno', pasos: [{ accion: 'pulsa', en: 'Sumar' }] }, antes, ahora, base, join(d, 'servidor')), dice = async (que, a = {}) => (await b[que](a)).texto;
    // Si la app tiene su servidor al lado, puede leerlo pero no cambiarlo
    assert.match(await dice('busca', { texto: 'suma' }), /^src\/main\.js:1: [^]*\nservidor\/src\/Datos\.php:2: /m); assert.doesNotMatch(await dice('busca', { texto: '$precio' }), /no está/);
    assert.match(await dice('lee', { archivo: 'servidor/src/Datos.php' }), /2│\$precio = 9/); await assert.rejects(b.cambia({ archivo: 'servidor/src/Datos.php', viejo: '9', nuevo: '8' }), /servidor no se cambia/);
    assert.match(await dice('busca', { texto: 'SUMA(Number' }), /^src\/main\.js:3: /);
    assert.match(await dice('lee', { archivo: 'src/suma.js', desde: 2, hasta: 2 }), /líneas 2 a 2 de 5:\n2│ {2}return n;/);
    for (const [a, mal] of [[{ archivo: '..\\proyecto\\src\\suma.js' }, /no es un archivo del proyecto/], [{ archivo: 'node_modules/vite/package.json' }, /no es un archivo del proyecto/], [{ archivo: 'src/suma.test.js' }, /pruebas no se cambian/], [{ archivo: 'package.json' }, /Solo se puede cambiar/], [{ archivo: 'src/suma.js', viejo: 'n' }, /está \d+ veces/], [{ archivo: 'src/suma.js', viejo: 'no está' }, /no está en src\/suma\.js/]]) await assert.rejects(b.cambia({ viejo: 'x', nuevo: 'y', ...a }), mal);
    // Rompe lo que iba bien y no arregla nada
    await b.cambia({ archivo: 'src/suma.js', viejo: 'n * 2', nuevo: 'n * 3' });
    assert.match(await dice('comprueba'), /HAY 1 PRUEBAS QUE ANTES PASABAN[^]*dobla[^]*TODO SALE EXACTAMENTE IGUAL/);
    await b.deshaz();
    assert.equal(await t.cambiado(), '');
    // Lo que se estropea por el camino, aunque no tenga que ver con el fallo
    await b.cambia({ archivo: 'index.html', viejo: '</i> <b>', nuevo: '</i><b>' });
    assert.match(await dice('comprueba'), /ESTROPEA OTRA COSA[^]*«Precio9 €»/); assert.deepEqual(b.ultima().pega, ['Precio9 €']);
    await b.deshaz();
    assert.match(await dice('cambia', { archivo: 'src/suma.js', viejo: '{\n  return n;\n}', nuevo: '{\n  return n + 1;\n}' }), /2│ {2}return n \+ 1;/);
    assert.equal(await lee(d, 'copia', 'src/suma.js'), 'export const suma = (n) => {\r\n  return n + 1;\r\n};\r\nexport const doble = (n) => n * 2;\r\n');
    assert.match(await dice('comprueba'), /^Compila\.[^]*Pasan las 2 pruebas[^]*1\. Pulsa «Sumar» →/);
    assert.match(await lee(proyecto, 'src/suma.js'), /return n;/, 'el proyecto sigue igual');
    await pon('arreglo.patch', await t.cambiado()); // y el parche vale para el proyecto, con sus saltos de línea de Windows
    execFileSync('git', ['apply', 'arreglo.patch'], { cwd: proyecto });
    assert.equal(await lee(proyecto, 'src/suma.js'), await lee(d, 'copia', 'src/suma.js'));
  } finally { for (const s of casas) { s.close(); s.closeAllConnections(); } await t?.cierra(); await unlink(modulos); }
  assert.ok(existsSync('D:\\IA\\tareas\\reparto\\node_modules\\vite'));
});

const ANGULAR = 'C:\\Users\\hugob\\juegalmi\\reto1juegalmi\\ionic\\node_modules'; // los de JuegAlmi, que solo se leen
it('también arregla las de Angular: las compila, pasa sus pruebas y las abre con su doble', { skip: !existsSync(ANGULAR) && 'No están los módulos de Angular' }, async () => {
  const d = await mkdtemp(join(import.meta.dirname, 'sesiones', '.prueba-')), proyecto = join(d, 'proyecto'), modulos = join(proyecto, 'node_modules'), pon = (r, t) => writeFile(join(proyecto, r), typeof t === 'string' ? t : JSON.stringify(t)); // en este disco: los módulos están en otro, como cuando se usa de verdad
  await mkdir(join(proyecto, 'src'), { recursive: true });
  await symlink(ANGULAR, modulos, 'junction');
  let t, casa;
  try {
    await pon('package.json', {}); await pon('ionic.config.json', {}); await pon('src/index.html', '<!doctype html><title>x</title><app-root></app-root>');
    await pon('angular.json', { version: 1, projects: { x: { projectType: 'application', root: '', sourceRoot: 'src', architect: {
      build: { builder: '@angular/build:application', options: { outputPath: { base: 'www', browser: '' }, index: 'src/index.html', browser: 'src/main.ts', tsConfig: 'tsconfig.json' }, configurations: { development: { optimization: false } } },
      test: { builder: '@angular/build:unit-test', options: { buildTarget: '::development', tsConfig: 'tsconfig.json' } } } } } });
    await pon('tsconfig.json', { compilerOptions: { strict: true, target: 'ES2022', module: 'preserve', moduleResolution: 'bundler', experimentalDecorators: true, types: ['vitest/globals'] }, include: ['src/**/*.ts'] });
    await pon('src/suma.ts', 'export const suma = (n: number) => n;\nexport const doble = (n: number) => n * 2;\n');
    await pon('src/suma.spec.ts', "import { doble } from './suma';\nit('dobla', () => expect(doble(2)).toBe(4));\n");
    await pon('src/main.ts', `import { Component, signal } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { suma } from './suma';
@Component({ selector: 'app-root', template: '<p>Van {{ n() }} de {{ ancho }}</p><button (click)="n.set(suma(n()))">Sumar</button>' })
class App { n = signal(0); suma = suma; ancho = innerWidth; }
bootstrapApplication(App);
`);
    t = await taller(proyecto, join(d, 'copia'));
    const base = await t.revisa();
    assert.deepEqual([base.construye, base.pruebas], ['', [{ archivo: join(t.sitio, 'src/suma.spec.ts').replaceAll('\\', '/'), nombre: 'dobla', bien: true, dice: '' }]]);
    casa = await abre(t.sitio);
    const b = banco(t, { esperado: 'Suma uno', pasos: [{ accion: 'pulsa', en: 'Sumar' }] }, casa.donde, casa.donde, base), dice = async (que, a = {}) => (await b[que](a)).texto;
    await b.cambia({ archivo: 'src/suma.ts', viejo: '=> n;', nuevo: "=> n + 'uno';" });
    assert.match(await dice('comprueba'), /^NO SE CONSTRUYE LA WEB:[^]*TS\d+/m);
    assert.doesNotMatch(await dice('comprueba'), /Compila\./);
    await b.cambia({ archivo: 'src/suma.ts', viejo: "=> n + 'uno';", nuevo: '=> n + 1;' });
    assert.match(await dice('comprueba'), /^Compila\.[^]*Pasan las 1 pruebas[^]*Van 0 de 390 → Van 1 de 390/);
    assert.deepEqual((await t.cambiado()).match(/^diff .*/gm), ['diff --git a/src/suma.ts b/src/suma.ts'], 'el parche solo lleva lo suyo');
  } finally { casa?.cierra(); await t?.cierra(); await unlink(modulos); await rm(d, { recursive: true, force: true }); }
  assert.ok(existsSync(join(ANGULAR, '@angular', 'cli')));
});
