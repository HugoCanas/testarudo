// Cuánto tarda con muchos archivos: node busca/medidas/muchos.mjs [10000]
// Hace copias distintas de los documentos inventados, con textos de relleno, y mide poner al día, tamaño, memoria y búsqueda.
import { spawnSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync, realpathSync, readdirSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { DOCS } from './documentos.mjs';
import { PREGUNTAS } from './preguntas.mjs';
import { archivo } from './archivos.mjs';

const n = Number(process.argv[2] ?? 10000), programa = path.resolve(import.meta.dirname, '../../salida/busca'), raiz = realpathSync(mkdtempSync(path.join(tmpdir(), 'busca-muchos-'))), docs = path.join(raiz, 'docs'), suya = path.join(raiz, 'suya');
const env = { ...process.env, BUSCA_CARPETA: suya, TESTARUDO_IDIOMA: 'es' };
let semilla = 7; const azar = (m) => { semilla = (semilla * 1103515245 + 12345) & 0x7fffffff; return semilla % m; };
const todas = Object.values(DOCS).join(' ').match(/\p{L}{3,}/gu), silabas = 'ba ce di fo gu la me ni po ru sa te vi zo tra ble cri plo'.split(' ');
// La mitad de las palabras salen de los documentos y algunas son inventadas, para que el índice tenga tantas palabras distintas como uno de verdad
const palabra = () => (azar(12) ? todas[azar(todas.length)] : Array.from({ length: 2 + azar(3) }, () => silabas[azar(silabas.length)]).join(''));
const parrafo = () => `${Array.from({ length: 20 + azar(60) }, palabra).join(' ')}.`;
const seg = (f) => { const t = process.hrtime.bigint(); const r = f(); return [Number(process.hrtime.bigint() - t) / 1e9, r]; };
try {
  const l = Object.entries(DOCS); let octetos = 0;
  for (let i = 0; i < n; i++) {
    const [nombre, t] = l[i % l.length], [ruta, datos] = archivo(nombre, i < l.length ? t : `${t}\n\n${Array.from({ length: 1 + azar(20) }, parrafo).join('\n\n')}`), f = path.join(docs, String(Math.floor(i / l.length)), ruta);
    mkdirSync(path.dirname(f), { recursive: true }); writeFileSync(f, datos); octetos += datos.length;
  }
  const MB = (x) => `${(x / 1e6).toFixed(1)} MB`, corre = (...a) => spawnSync('/usr/bin/env', ['python3', '-I', '-c', 'import resource,subprocess,sys;r=subprocess.run(sys.argv[1:],stdout=subprocess.PIPE,text=True);print(r.stdout[-300:]);print(resource.getrusage(resource.RUSAGE_CHILDREN).ru_maxrss*1024,file=sys.stderr)', programa, ...a], { env, encoding: 'utf8' });
  console.log(`${n} archivos, ${MB(octetos)}`);
  let [t, r] = seg(() => corre('añade', docs)); console.log(`Primera vez: ${t.toFixed(1)} s (${Math.round(n / t)} archivos por segundo), memoria ${MB(Number(r.stderr))}. ${r.stdout.trim().split('\n').at(-1)}`);
  console.log(`El índice ocupa ${MB(readdirSync(suya).reduce((a, f) => a + statSync(path.join(suya, f)).size, 0))}`);
  [t, r] = seg(() => corre('pone-al-dia')); console.log(`Ponerlo al día sin cambios: ${t.toFixed(2)} s`);
  const ms = PREGUNTAS.map(([q]) => seg(() => spawnSync(programa, ['--', q], { env }))[0] * 1000).sort((a, b) => a - b);
  console.log(`Buscar, con el programa recién abierto cada vez: la mitad en menos de ${ms[ms.length >> 1].toFixed(0)} ms, 95 de cada 100 en menos de ${ms[Math.floor(ms.length * 0.95)].toFixed(0)} ms, la peor ${ms.at(-1).toFixed(0)} ms`);
} finally { rmSync(raiz, { recursive: true, force: true }); }
