// codigo.mjs contra codigo/, y `secretos`, que codigo.mjs saca de juzga.mjs. Los proyectos son inventados y están en una carpeta de usar y tirar.
import { mkdirSync, symlinkSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import * as c from '../../codigo.mjs';
import { TEXTOS } from '../azar.mjs';

const sinG = (r) => new RegExp(r.source, r.flags.replace('g', '')), bien = (f) => async (...a) => (await f(...a)).texto.toWellFormed(); // al cortar por mitad de un emoji queda media letra
export const funciones = {
  sobra: (n) => sinG(c.SOBRA).test(n), prueba: (r) => c.PRUEBA.test(r), nombreDe: c.nombreDe, sinClaves: (t) => t.replace(c.CLAVE, 'AIza…'), secretos: c.secretos,
  raiz: (d) => c.codigo(d).raiz, archivos: (d) => c.codigo(d).archivos(), herramientas: () => c.codigo(process.env.TESTARUDO_CARPETA).herramientas,
  suyo: (d, archivo) => c.codigo(d).suyo(archivo), abre: (r) => c.codigo(dirname(r)).abre(r),
  busca: bien((d, texto) => c.codigo(d).busca({ texto })), lee: bien((d, archivo, desde, hasta) => c.codigo(d).lee({ archivo, desde, hasta })),
};

const NOMBRES = ['node_modules', 'dist', 'build', 'www', 'vendor', 'var', 'coverage', 'package-lock.json', 'package.json', 'doble.json', '.git', '.a\nb', '.', '..', '.\u2028', 'dist2', 'Dist', '', 'src', 'dist\n', 'ñ'];
const RUTAS = ['a.test.js', 'a.spec.tsx', 'a.test.', 'a.test', 'test.js', 'a.test.js.map', 'test/a.js', 'tests/a.js', 'src/tests/a.js', 'src/mitests/a.js', 'src/tests', '__tests__/x', 'a/androidTest/b/c.java', 'a/AndroidTest/b', 'a.tests.js', 'a.test.ñs', 'a.spec.js\n', '.test.js', '/test/', 'a.test.a_1'];
const CARPETAS = ['/a/mi app', '/a/mi app/', '/a/curso/ionic', '/a/curso/Ionic/', 'web', './web', '/web', '/', '', 'a/api.apk', '/a/Tienda.APK', '/a/tienda.apk.apk', '/a/b/cliente', '/a/b/clients', '/a/b/client', 'x//server//', '/ñ/app', '/a/../web', '.apk', '/a/.apk', '..', '/a/😀'];
const LETRA = 'AIza', LARGA = 'abcDEF123_-ghiJKL456mnoPQR789stuVWX';
const jwt = (o, seg = JSON.stringify(o)) => `eyJhbGciOiJIUzI1NiJ9.${Buffer.from(seg).toString('base64url')}.${LARGA}`;
const CLAVES = [`${LETRA}Sy${LARGA}`, `x${LETRA}Sy${LARGA}`, `${LETRA}${'a'.repeat(29)}`, `${LETRA}${'a'.repeat(30)}`, `sk-${LARGA}`, `sk-${'a'.repeat(30)}`, `sk-ant-api03-${LARGA}`, `sk-ABCDEFGHIJ0123456789XX`, 'sk-corta1A', `ask-${LARGA}`, `ñsk-${LARGA}`, `ghp_${'a1B2'.repeat(9)}`, `gho_${'x'.repeat(20)}`, `gho_${'x'.repeat(19)}`, `github_pat_${'x_'.repeat(12)}`, 'AKIAIOSFODNN7EXAMPLE', 'AKIAIOSFODNN7EXAMPLES', 'AKIAIOSFODNN7EXAMPLe', 'AKIAIOSFODNN7EXAMPLE-', 'AKIAIOSFODNN7EXAMPL', `sk_live_${'9z'.repeat(12)}`, `rk_live_${'9z'.repeat(12)}`, `pk_live_${'9z'.repeat(12)}`,
  '-----BEGIN PRIVATE KEY-----', '-----BEGIN RSA PRIVATE KEY-----', '-----BEGIN rsa PRIVATE KEY-----', '------BEGIN EC  PRIVATE KEY------', '-----BEGIN PRIVATE KEY PRIVATE KEY-----', '-----BEGIN PUBLIC KEY-----', '-----BEGIN PRIVATE KEY----', '-----BEGIN XPRIVATE KEY-----',
  jwt({ role: 'service_role' }), jwt({ role: 'anon' }), jwt({ iss: 'ñ', role: 'service_role', exp: 1.5 }), jwt(0, '{"role":"anon","role":"service_role"}'), jwt(0, '{"role":"service_role"'), jwt(0, '{"a":{"role":"service_role"}}'), `${jwt({ role: 'service_role' })}=`, `eyJ-eyJ-${jwt({ role: 'service_role' })}`, `eyJhbGc.eyJhbGc.${LARGA}`, 'eyJ.eyJ.eyJ', `${'eyJ-'.repeat(9)}.`, jwt({ role: 'service_role' }).replace('.eyJ', '.eyJ_-')];
const ENTRE = [' ', '\n', '"', "'", '', '-', '_', 'ñ', '😀', '.', '=', 'a', '1'];

let van = 0;
/** Deja un proyecto en su carpeta y dice dónde está. */
function proyecto(archivos, enlaces = []) {
  const d = join(process.env.TESTARUDO_CARPETA, `proyecto-${van++}`); mkdirSync(d, { recursive: true });
  for (const [r, t] of Object.entries(archivos)) { mkdirSync(dirname(join(d, r)), { recursive: true }); writeFileSync(join(d, r), t); }
  for (const [a, b] of enlaces) symlinkSync(b, join(d, a));
  return d;
}

export function* casos({ elige, entero, texto, varias, uno }, cuantos) {
  yield ['herramientas'];
  for (const x of [...NOMBRES, ...TEXTOS]) yield ['sobra', x];
  for (const x of [...RUTAS, ...TEXTOS]) yield ['prueba', x];
  for (const x of [...CARPETAS, ...TEXTOS]) yield ['nombreDe', x];
  for (const x of [...CLAVES, ...TEXTOS]) { yield ['sinClaves', x]; yield ['secretos', x]; }
  for (let i = 0; i < cuantos; i++) {
    const t = varias(entero(1, 8), () => elige([...CLAVES, 'hola']) + elige(ENTRE) + (uno() < 0.2 ? texto(4) : '')).join('');
    yield ['secretos', t]; yield ['sinClaves', t]; yield ['prueba', varias(entero(1, 4), () => elige(['test', 'tests', 'src', 'a.test.js', 'a.spec.ts', '__tests__', 'ñ', ''])).join('/')]; yield ['nombreDe', varias(entero(1, 4), () => elige(['', 'a', 'web', 'Api', 'x.apk', '..', '.', 'cliente.apk'])).join('/')];
  }

  const LINEAS = ['const a = 1;', '  <p>Guardar tarjeta</p>', 'İstanbul GUARDAR', 'ñandú 😀', '', '\t\u00a0 x \ufeff', `key: "${CLAVES[0]}"`, `${'😀'.repeat(120)} guardar`, `${'a'.repeat(199)}😀b`, '\r', 'ΑΣ', 'a\rb', '\u2028', '$& $1'], fuente = (n) => varias(n, () => elige(LINEAS)).join(elige(['\n', '\n', '\r\n']));
  const DE_DENTRO = ['src/App.tsx', 'src/App.test.tsx', 'src/b/ñ.JS', 'src/con espacio.css', 'index.html', 'a.txt', 'foto.png', 'Makefile', '.env.json', '.vscode/x.json', 'node_modules/x/a.js', 'dist/a.js', 'android/app/A.java', 'ios/b.md', 'src/android/c.kt', 'package-lock.json', 'package.json', 'src/dist/a.js', 'b.MD', 'x.js/dentro.js', 'src/.js', 'Zeta.js', 'éa.js', '😀.js', 'src/a.b.yml'];
  const PEDIDOS = [...DE_DENTRO, '', '.', '..', '../fuera.js', 'src/../index.html', './index.html', '/etc/passwd', '/etc/a.js', 'no-está.js', 'src', 'x.js', 'src//App.tsx', '..\\a.js', 'src/App.tsx/', 'node_modules/../index.html', 'index.html\0', 'ñ'], BUSCADOS = ['guardar', 'GUARDAR', 'İ', 'ñ', '😀', 'a', '', 'AIza', '$&', 'no sale', 'σ', '\r', ' '];
  for (let i = 0; i < cuantos / 20; i++) {
    const archivos = Object.fromEntries(DE_DENTRO.filter(() => uno() < 0.5).map((r) => [r, uno() < 0.05 ? Buffer.from([0xef, 0xbb, 0xbf, 0x61, 0xff, 0xc3, 0x28, 0xe2, 0x82, 10, 0x62]) : fuente(uno() < 0.1 ? 600 : entero(0, 30))])); if (uno() < 0.4) archivos[elige(['capacitor.config.ts', 'capacitor.config.', 'src/capacitor.config.json'])] = '';
    if (uno() < 0.1) delete archivos['x.js/dentro.js'];
    const d = proyecto(archivos, uno() < 0.3 ? [['enlace.js', 'index.html'], ['carpeta', 'src'], ['roto.js', 'nada']] : []), otra = elige([d, d, `${d}/`, `${d}/src/..`, relative(process.cwd(), d)]);
    yield ['archivos', otra]; yield ['raiz', otra];
    for (let k = 0; k < 4; k++) { yield ['busca', otra, uno() < 0.8 ? elige(BUSCADOS) : texto(3)]; yield ['suyo', otra, elige(PEDIDOS)]; yield ['lee', otra, elige(PEDIDOS), ...elige([[], [], [entero(1, 40)], [entero(1, 40), entero(1, 60)], [undefined, 5], [0], [-3], [400, 900], [1, -2], [10, 2]])]; }
    for (const r of Object.keys(archivos).slice(0, 3)) yield ['abre', join(d, r)];
  }
  yield ['raiz', join(process.env.TESTARUDO_CARPETA, 'no está')]; yield ['archivos', '/etc/passwd'];
}
