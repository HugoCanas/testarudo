// Compara lo pasado a Blood con el JavaScript de verdad: les pide lo mismo a los dos y mira que contesten exactamente igual.
//   node blood/iguales.mjs                 todo lo que hay en casos/
//   node blood/iguales.mjs qr texto        solo esos
//   --casos=5000 --semilla=7               más casos inventados, o que sean otros
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { azar } from './azar.mjs';

const AQUI = fileURLToPath(new URL('.', import.meta.url));
const PROGRAMA = process.env.TESTARUDO_BLOOD ?? join(AQUI, 'salida', process.platform === 'win32' ? 'testarudo-blood.exe' : 'testarudo-blood');
const dato = (nombre, siNo) => Number(process.argv.find((x) => x.startsWith(`--${nombre}=`))?.split('=')[1] ?? siNo);

// Los dos, con la misma hora, el mismo idioma y una carpeta vacía: nada depende del ordenador ni toca lo de la persona
const carpeta = mkdtempSync(join(tmpdir(), 'iguales-'));
Object.assign(process.env, { TZ: 'Europe/Madrid', TESTARUDO_IDIOMA: 'es', TESTARUDO_CARPETA: carpeta, TESTARUDO_MIO: join(carpeta, 'mio') });

/** Un valor de JavaScript, en JSON. Lo que JSON no tiene lleva su marca, para que `undefined` y `null` no parezcan lo mismo. */
export function enJson(v) {
  if (v === undefined) return { $indefinido: true };
  if (typeof v === 'number' && (!Number.isFinite(v) || Object.is(v, -0))) return { $numero: Object.is(v, -0) ? '-0' : String(v) };
  if (v instanceof Date) return { $fecha: enJson(v.getTime()) };
  if (v instanceof Set) return { $conjunto: [...v].map(enJson) };
  if (v instanceof Map) return { $mapa: [...v].map(([a, b]) => [enJson(a), enJson(b)]) };
  if (Array.isArray(v)) return Array.from(v, enJson);
  if (typeof v === 'function' || typeof v === 'symbol' || typeof v === 'bigint') throw new Error(`No sé comparar algo de tipo ${typeof v}`);
  if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, enJson(x)]));
  return v;
}

/** Lo que contesta el JavaScript: `{ r }`, o `{ fallo }` si da un error. */
async function enJavaScript(f, args) {
  try { return { r: enJson(await f(...args)) }; } catch (e) { return { fallo: e.message }; }
}

const MUCHO = 120_000; // un puñado de casos tarda menos de un segundo: a los dos minutos es que no va a acabar

/** Lo que contesta el programa de Blood a cada línea. Si revienta con una, se apunta y se sigue con la siguiente. */
function enBlood(lineas) {
  const salen = [];
  while (salen.length < lineas.length) {
    const quedan = lineas.slice(salen.length);
    const r = spawnSync(PROGRAMA, ['--iguales'], { input: `${quedan.join('\n')}\n`, encoding: 'utf8', maxBuffer: 2 ** 30, timeout: MUCHO });
    if (r.error && !['ETIMEDOUT', 'EPIPE'].includes(r.error.code)) throw r.error; // EPIPE: ha reventado sin leer todo lo que se le daba
    const van = r.stdout.split('\n').slice(0, -1);
    for (const x of van) salen.push(JSON.parse(x));
    if (van.length < quedan.length) salen.push({ revienta: r.error?.code === 'ETIMEDOUT' ? 'no acaba' : r.stderr.trim().split('\n')[0] || `ha acabado con ${r.status ?? r.signal}` });
  }
  return salen;
}

/** Los casos, de 2000 en 2000: todos a la vez no caben en la memoria de un ordenador pequeño. */
function* aPunados(casos, n = 2000) {
  let l = [];
  for (const x of casos) { l.push(x); if (l.length === n) { yield l; l = []; } }
  if (l.length) yield l;
}

const enCorto = (v, max = 160) => { const s = JSON.stringify(v); return s.length > max ? `${s.slice(0, max)}… (${s.length})` : s; };
/** El trozo donde dos respuestas largas empiezan a ser distintas. */
function dondeCambia(a, b) {
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  const desde = Math.max(0, i - 40);
  return i > 100 ? `\n      cambia en ${i}: ${JSON.stringify(a.slice(desde, i + 60))}\n              y: ${JSON.stringify(b.slice(desde, i + 60))}` : '';
}

/**
 * Compara un archivo de casos/. Lo que exporta:
 * - `funciones`: las de verdad, por su nombre; en Blood se llaman `archivo.nombre`.
 * - `casos({ entero, elige, texto… }, cuantos)`: va dando `[nombre, ...argumentos]`.
 * - `conocidas` (si hace falta): `[{ porque, es: (nombre, args) => … }]`, lo que se sabe que sale distinto y no se puede arreglar.
 *   Se cuentan aparte y se enseñan siempre. Un caso conocido que sale igual cuenta como igual.
 */
async function compara(modulo) {
  const { funciones, casos, conocidas = [] } = await import(pathToFileURL(join(AQUI, 'casos', `${modulo}.mjs`)));
  const cuenta = new Map(Object.keys(funciones).map((f) => [f, 0])), distintos = [], sabidos = new Map();
  let total = 0;
  for (const lista of aPunados(casos(azar(dato('semilla', 1)), dato('casos', 1000)))) {
    total += lista.length;
    const salen = enBlood(lista.map(([f, ...a]) => JSON.stringify({ f: `${modulo}.${f}`, a: a.map(enJson) })));
    for (const [i, [f, ...args]] of lista.entries()) {
      if (!funciones[f]) throw new Error(`casos/${modulo}.mjs pide ${f}, y no está entre sus funciones`);
      cuenta.set(f, cuenta.get(f) + 1);
      const js = JSON.stringify(await enJavaScript(funciones[f], structuredClone(args))), blood = JSON.stringify(salen[i]);
      if (js === blood) continue;
      const sabido = conocidas.find((x) => x.es(f, args));
      if (sabido) sabidos.set(sabido.porque, (sabidos.get(sabido.porque) ?? 0) + 1);
      else distintos.push({ f, args, js, blood });
    }
  }
  const sinCasos = [...cuenta].filter(([, n]) => !n).map(([f]) => f);
  console.log(`${distintos.length || sinCasos.length ? 'MAL ' : 'bien'} ${modulo}: ${total} casos, ${distintos.length} distintos (${[...cuenta].map(([f, n]) => `${f} ${n}`).join(', ')})`);
  for (const [porque, n] of sabidos) console.log(`     ${n} distintos que ya se sabían: ${porque}`);
  if (sinCasos.length) console.log(`     sin ningún caso: ${sinCasos.join(', ')}`);
  for (const { f, args, js, blood } of distintos.slice(0, dato('ensena', 10))) console.log(`  ${f}(${args.map((x) => enCorto(enJson(x))).join(', ')})\n      JavaScript ${enCorto(js)}\n      Blood      ${enCorto(blood)}${dondeCambia(js, blood)}`);
  return distintos.length + sinCasos.length;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) (async () => {
  if (!existsSync(PROGRAMA)) { console.error(`No está ${PROGRAMA}. Se hace con: cd blood && blood build -o salida/testarudo-blood`); process.exit(2); }
  const pedidos = process.argv.slice(2).filter((x) => !x.startsWith('--'));
  const todos = readdirSync(join(AQUI, 'casos')).filter((x) => x.endsWith('.mjs')).map((x) => x.slice(0, -4));
  let mal = 0;
  for (const m of pedidos.length ? pedidos : todos) mal += await compara(m);
  rmSync(carpeta, { recursive: true, force: true });
  process.exitCode = mal ? 1 : 0;
})();
