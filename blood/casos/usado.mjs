// usado.mjs contra usado/. Las webs son inventadas, con sus mapas (algunos, mal hechos). No está `vigila`: habla con un navegador.
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { SUYO } from '../../ajustes.mjs';
import { saltarina, sinUsar, suma } from '../../usado.mjs';

const mapas = (l) => new Map(l.map(([donde, f]) => [donde, new Map(f)])), listas = (m) => [...m].map(([donde, f]) => [donde, [...f]]);
export const funciones = { suma: (a, b) => listas(suma(mapas(a), mapas(b))), saltarina, sinUsar: (salida, cuentas, origen) => sinUsar(salida, mapas(cuentas), origen) };

const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
const vlq = (n) => { let v = n < 0 ? (-n << 1) | 1 : n << 1, r = ''; do { let d = v & 31; v >>>= 5; if (v) d |= 32; r += B64[d]; } while (v); return r; };
let van = 0;
/** Deja una web en su carpeta, con archivos sueltos o compilados, y contesta dónde está. */
function web(archivos) {
  const d = join(SUYO, 'usado', String(van++)); mkdirSync(d, { recursive: true });
  for (const [r, t] of Object.entries(archivos)) { mkdirSync(dirname(join(d, r)), { recursive: true }); writeFileSync(join(d, r), typeof t === 'string' ? t : JSON.stringify(t)); }
  return d;
}

export function* casos({ elige, entero, texto, varias, uno }, cuantos) {
  const cuenta = (donde, hasta = 30) => [donde, varias(entero(0, 9), () => [entero(0, hasta), [entero(0, 60), uno() < 0.5]]).filter(([x], i, l) => l.findIndex(([y]) => y === x) === i)], RUTAS = ['/a.js', '/b.js', '/\n1,2', '/c d.js', '/__proto__', ''];
  const cuentas = () => RUTAS.filter(() => uno() < 0.5).map((r) => cuenta(r));
  for (let i = 0; i < cuantos; i++) yield ['suma', cuentas(), cuentas()];
  for (const l of [[], ['a.html'], ['a.html', 'b/c.HTM'], ['a.html', 'b.html', 'x.wasm.gz'], ['a.html', 'b.htmlx'], ['a.html.html', 'ñ/é.Html'], ['a.html/b', 'c.html/d.html']]) yield ['saltarina', web(Object.fromEntries(l.map((x) => [x, ''])))];
  yield ['saltarina', join(SUYO, 'no-está')];

  const LINEAS = ['function uno() {', '  return "ñandú 😀";', '}', 'const dos = () => location.href = "/otra";', "  location.reload(), f.submit();", 'location == 3', '@Component({', 'fetch("https://api.ejemplo.es/cosas")', 'fetch("https://api.ejemplo.es:8443/a", "http://localhost:3000")', '', '\t  class X { y() { } }\u00a0', 'x'.repeat(139), 'let largo = "' + 'é'.repeat(200) + '";', 'const location2 = 1, mylocation=2'];
  const codigo = (n) => varias(n, () => elige(LINEAS)).join('\n');
  const FUENTES = ['../../src/uno.js', '../../src/dos.ts', 'src/uno.js', 'src/pan tall a.js', '../../node_modules/x/y.js', '../a.js', 'webpack://x/src/uno.js', '../../src/no-está.js', '', null, '../../../otra/src/uno.js', '../../src/ñ.js'];
  const pega = () => varias(entero(0, 60), () => { // unos trozos con todo, otros sin original, otros con nombre, y separadores de más
    const x = [entero(0, 40)], r = uno(); if (r > 0.15) x.push(elige([0, 0, 0, 1, -1, 2]), elige([0, 1, 2, -1, 5]), entero(-5, 9)); if (r > 0.8) x.push(entero(-2, 3));
    return x.map(vlq).join('') + elige([',', ',', ',', ';', ';', ';;']);
  }).join('') + elige(['', '', 'A', 'AAAA', ',', ';', 'é', 'g', '😀AAAA', 'ggggggggggggB', 'B', 'AADB']);
  const mapa = () => ({ version: 3, sources: varias(entero(1, 5), () => elige(FUENTES)), names: ['x'], mappings: pega() });
  for (let i = 0; i < cuantos / 4; i++) {
    const archivos = { 'dist/index.html': `<!doctype html>\n<script>\n${codigo(4)}\n</script>`, 'src/uno.js': codigo(12), 'src/dos.ts': codigo(8), 'src/pan tall a.js': codigo(5), 'src/ñ.js': codigo(3), 'node_modules/x/y.js': codigo(3) };
    for (const [n, si] of [['assets/a.js', 0.8], ['assets/otro.mjs', 0.6], ['c d.js', 0.5], ['sin cargar.js', 0.5]]) if (uno() < si) { archivos[`dist/${n}`] = codigo(entero(1, 14)); if (uno() < 0.8) archivos[`dist/${n}.map`] = uno() < 0.15 ? { version: 3, sources: ['../src/dos.ts'], sections: varias(2, () => ({ offset: { line: entero(0, 5), column: entero(0, 9) }, map: mapa() })) } : mapa(); }
    if (uno() < 0.4) archivos['package.json'] = '{}'; if (uno() < 0.4) archivos['dist/dos.html'] = 'x'; if (uno() < 0.1) archivos['dist/juego.wasm'] = 'x'; if (uno() < 0.3) archivos['dist/dentro/index.html'] = codigo(6);
    if (uno() < 0.4) archivos['doble.json'] = { bases: varias(entero(0, 2), () => elige(['https://api.ejemplo.es/v1', 'http://localhost:3000/', 'https://API.ejemplo.es:8443', 'https://API.ejemplo.es:443/x'])) };
    const donde = [...['/assets/a.js', '/assets/otro.mjs', '/c%20d.js', '/no.js', '/assets', '/\n2,8', '/\n0,0', '/\n99,3', '/dentro/\n1,4', '/perdida\n1,0', '/index.html\n3,2'].filter(() => uno() < 0.6), ...(uno() < 0.03 ? ['/%E0%A4%A'] : [])];
    yield ['sinUsar', web(archivos), donde.map((x) => cuenta(x, 400)), elige(['', 'http://127.0.0.1:41234', 'http://localhost:5173'])];
  }
}
