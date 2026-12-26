// node --test arregla.test.mjs
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { cp, mkdir, mkdtemp, readFile, rm, symlink, unlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { it } from 'node:test';
import { AJUSTES } from './ajustes.mjs';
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
  await symlink(AJUSTES.modulos, modulos, 'junction');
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
    // Si con el arreglo el control se llama de otra forma, se dice cómo y los pasos se repiten con ese nombre. Lo que hay que hacer con él no se puede cambiar
    await b.cambia({ archivo: 'index.html', viejo: '>Sumar<', nuevo: '>Añadir uno<' });
    assert.match(await dice('comprueba'), /No está «Sumar»/);
    const otro = await dice('comprueba', { llaman: [{ paso: 1, en: 'button "Añadir uno"', accion: 'tecla' }] });
    assert.match(otro, /1\. Pulsa «Añadir uno» →/); assert.doesNotMatch(otro, /No está/); assert.equal(b.ultima().v.a.hechos[0].error, undefined, 'la de antes se usa con el nombre de antes');
    await b.deshaz();
    assert.match(await dice('cambia', { archivo: 'src/suma.js', viejo: '{\n  return n;\n}', nuevo: '{\n  return n + 1;\n}' }), /2│ {2}return n \+ 1;/);
    assert.equal(await lee(d, 'copia', 'src/suma.js'), 'export const suma = (n) => {\r\n  return n + 1;\r\n};\r\nexport const doble = (n) => n * 2;\r\n');
    assert.match(await dice('comprueba'), /^Compila\.[^]*Pasan las 2 pruebas[^]*1\. Pulsa «Sumar» →/);
    assert.match(await lee(proyecto, 'src/suma.js'), /return n;/, 'el proyecto sigue igual');
    await pon('arreglo.patch', await t.cambiado()); // y el parche vale para el proyecto, con sus saltos de línea de Windows
    execFileSync('git', ['apply', 'arreglo.patch'], { cwd: proyecto });
    assert.equal(await lee(proyecto, 'src/suma.js'), await lee(d, 'copia', 'src/suma.js'));
  } finally { for (const s of casas) { s.close(); s.closeAllConnections(); } await t?.cierra(); await unlink(modulos); }
  assert.ok(existsSync(join(AJUSTES.modulos, 'vite')));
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

const ANDROID = join(AJUSTES.casas[1] ?? '', 'Proyecto_Individual1_Examen');
it('y las apps de Android: las compila con Gradle, pasa sus pruebas y repite los pasos en el emulador', { skip: !existsSync(ANDROID) && 'No está Android Studio con ese proyecto' }, async () => {
  const d = await mkdtemp(join(tmpdir(), 'testarudo-')), proyecto = join(d, 'proyecto'), suyo = ANDROID;
  const pon = async (r, t) => { await mkdir(dirname(join(proyecto, r)), { recursive: true }); await writeFile(join(proyecto, r), t); }, PANTALLA = 'app/src/main/java/com/prueba/suma/Pantalla.java';
  for (const f of ['gradle', 'gradle.properties', 'settings.gradle.kts', 'build.gradle.kts']) await cp(join(suyo, f), join(proyecto, f), { recursive: true }); // las versiones que ya hay bajadas en este PC
  await pon('app/build.gradle.kts', `plugins { alias(libs.plugins.android.application) }
android {
    namespace = "com.prueba.suma"
    compileSdk { version = release(37) }
    defaultConfig { applicationId = "com.prueba.suma"; minSdk = 24; targetSdk = 37; versionCode = 1; versionName = "1.0" }
}
dependencies { testImplementation(libs.junit) }
`);
  await pon('app/src/main/AndroidManifest.xml', '<manifest xmlns:android="http://schemas.android.com/apk/res/android"><uses-permission android:name="android.permission.INTERNET"/><application android:label="Suma"><activity android:name=".Pantalla" android:exported="true"><intent-filter><action android:name="android.intent.action.MAIN"/><category android:name="android.intent.category.LAUNCHER"/></intent-filter></activity></application></manifest>');
  await pon('app/src/main/java/com/prueba/suma/Cuenta.java', 'package com.prueba.suma;\n\npublic class Cuenta {\n    static int suma(int n) {\n        return n;\n    }\n\n    static int doble(int n) {\n        return n * 2;\n    }\n}\n');
  await pon(PANTALLA, 'package com.prueba.suma;\n\nimport android.app.Activity;\nimport android.os.Bundle;\nimport android.widget.*;\n\npublic class Pantalla extends Activity {\n    int n = 0;\n\n    @Override\n    protected void onCreate(Bundle b) {\n        super.onCreate(b);\n        LinearLayout caja = new LinearLayout(this);\n        caja.setOrientation(LinearLayout.VERTICAL);\n        caja.setPadding(60, 300, 60, 60);\n        TextView total = new TextView(this);\n        total.setText("Total: 0");\n        Button mas = new Button(this);\n        mas.setText("Sumar");\n        mas.setOnClickListener(v -> { n = Cuenta.suma(n); total.setText("Total: " + n); });\n        caja.addView(total);\n        caja.addView(mas);\n        Button trae = new Button(this);\n        trae.setText("Traer");\n        trae.setOnClickListener(v -> new Thread(() -> { String t = Red.cuenta(); runOnUiThread(() -> total.setText(t)); }).start());\n        caja.addView(trae);\n        setContentView(caja);\n    }\n}\n');
  await pon('app/src/main/java/com/prueba/suma/Red.java', 'package com.prueba.suma;\n\nimport java.net.URL;\nimport java.util.Scanner;\n\nclass Red {\n    static final String API = "http://10.0.2.2:8000/api/";\n\n    static String cuenta() {\n        try (Scanner s = new Scanner(new URL(API + "visitas").openStream())) {\n            return s.nextLine();\n        } catch (Exception e) {\n            return e.toString();\n        }\n    }\n}\n');
  await pon('doble.json', JSON.stringify({ nombre: 'suma', bases: ['http://10.0.2.2:8000/api'], usuarios: 'usuarios', entra: { usuario: 'ana', clave: '1' }, datos: '{ usuarios: [{ id: 1 }], visitas: [] }', grupos: [{ nombre: 'visitas', codigo: "({ datos, ahora }) => ({ 'GET /visitas': () => ({ dia: ahora().slice(0, 10), visitas: datos.visitas.push(1) }) })" }] }));
  await pon('app/src/test/java/com/prueba/suma/CuentaTest.java', 'package com.prueba.suma;\n\nimport static org.junit.Assert.assertEquals;\nimport org.junit.Test;\n\npublic class CuentaTest {\n    @Test public void dobla() { assertEquals(4, Cuenta.doble(2)); }\n    @Test public void yaEstabaRoja() { assertEquals(2, Cuenta.suma(1)); }\n}\n');
  const t = await taller(proyecto, join(d, 'copia'));
  const base = await t.revisa();
  assert.equal(base.construye, ''); assert.deepEqual(base.pruebas.map((p) => [p.nombre, p.bien]).sort(), [['CuentaTest dobla', true], ['CuentaTest yaEstabaRoja', false]]);
  const antes = await t.manos.prepara(join(t.sitio, 'app.apk'), join(d, 'antes')), ahora = await t.manos.abre(t.sitio);
  const b = banco(t, { esperado: 'Suma uno', pasos: [{ accion: 'pulsa', en: 'Sumar' }] }, antes.donde, ahora.donde, base), dice = async (que, a = {}) => (await b[que](a)).texto;
  for (const archivo of ['app/build.gradle.kts', 'app/src/test/java/com/prueba/suma/CuentaTest.java']) await assert.rejects(b.cambia({ archivo, viejo: 'x', nuevo: 'y' }), /pruebas no se cambian|Solo se puede cambiar/);
  try {
    // Le llama a su doble en vez de a su servidor, y cada vez que se abre empieza con los datos del principio
    assert.match(ahora.nota, /Para entrar: ana con la contraseña 1/);
    for (const donde of [antes.donde, ahora.donde]) assert.match((await t.manos.pasada(donde, [{ accion: 'pulsa', en: 'Traer' }, { accion: 'pulsa', en: 'Traer' }])).texto, /"visitas":2\}/);
    const trae = { accion: 'pulsa', en: 'Traer' }, red = (texto) => ({ accion: 'conexion', texto }), sinRed = (await t.manos.pasada(ahora.donde, [trae, red('cortada'), trae, red('normal'), trae])).hechos.map((h) => h.cambios.join());
    assert.match(sinRed[0], /"visitas":1\}/); assert.match(sinRed[2], /ConnectException/); assert.match(sinRed[4], /"visitas":2\}/);
    const dia = async (...pasos) => /"dia":"([^"]+)"/.exec((await t.manos.pasada(ahora.donde, [...pasos, trae])).texto)[1], dentroDe = (dias) => new Date(Date.now() + dias * 864e5).toISOString().slice(0, 10);
    assert.deepEqual([await dia({ accion: 'reloj', texto: '+2 días' }, { accion: 'reloj', texto: '+1 día' }), await dia()], [dentroDe(3), dentroDe(0)], 'al adelantar el móvil pasa el tiempo también para el doble');
    assert.equal(await t.cambiado(), '', 'apuntarla al doble no sale en los parches');
    await b.cambia({ archivo: PANTALLA, viejo: '"Total: " + n', nuevo: '"Total: " + m' });
    const mal = await dice('comprueba'); assert.match(mal, /NO COMPILA[^]*Pantalla\.java:20: [^]*\bm\b/); assert.ok(!mal.includes(d), 'sin la carpeta de la copia');
    await b.deshaz();
    await b.cambia({ archivo: 'app/src/main/java/com/prueba/suma/Cuenta.java', viejo: 'return n * 2;', nuevo: 'return n * 3;' });
    assert.match(await dice('comprueba'), /HAY 1 PRUEBAS QUE ANTES PASABAN[^]*dobla[^]*TODO SALE EXACTAMENTE IGUAL/);
    await b.deshaz();
    await b.cambia({ archivo: 'app/src/main/java/com/prueba/suma/Cuenta.java', viejo: 'return n;', nuevo: 'return n + 1;' });
    assert.match(await dice('comprueba'), /^Compila\.[^]*Pasan las 2 pruebas[^]*1\. Toca «Sumar» →[^]*Total: 1/);
    assert.equal(b.ultima().v.estado, 'ya no');
    assert.match(await t.cambiado(), /^\+ {8}return n \+ 1;$/m); assert.doesNotMatch(await t.cambiado(), /app\.apk|\/build\//);
  } finally { await t.manos.apaga(); await t.cierra(); }
});
