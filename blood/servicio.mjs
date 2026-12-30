// La página de Testarudo servida por JavaScript y por Blood, con las mismas peticiones por la red de este ordenador. Lo primero, quién puede entrar.
// node servicio.mjs [--casos=300] [--semilla=1]     (antes: blood build testarudo.servicio.main -o salida/servicio-blood)
import { spawn } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { connect } from 'node:net';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { azar } from './azar.mjs';

const AQUI = dirname(fileURLToPath(import.meta.url)), opcion = (n, si) => process.argv.find((x) => x.startsWith(`--${n}=`))?.slice(n.length + 3) ?? si, CUANTOS = Number(opcion('casos', 300)), SEMILLA = Number(opcion('semilla', 1));
const BASE = mkdtempSync(join(tmpdir(), 'servicio-')), DE = { js: join(BASE, 'js'), blood: join(BASE, 'blood') };
for (const d of Object.values(DE)) mkdirSync(d);
Object.assign(process.env, { TZ: 'Europe/Madrid', TESTARUDO_IDIOMA: 'es', TESTARUDO_CARPETA: join(BASE, 'suyo'), TESTARUDO_MIO: DE.js, HOME: BASE }); // casa.mjs lo lee al cargarse
const { casa } = await import('../casa.mjs'), { llave, llaveDe, firma, esMia } = await import('../servidor.mjs');
llave(); copyFileSync(join(DE.js, 'llave'), join(DE.blood, 'llave'));

/** Una petición tal cual, letra a letra: `fetch` no deja mentir en Host ni en Origin. */
const pide = (puerto, texto) => new Promise((ok) => {
  const trozos = [], s = connect(puerto, '127.0.0.1', () => s.write(texto)), fin = () => { s.destroy(); ok(lee(Buffer.concat(trozos))); }; s.setTimeout(4000, fin); s.on('data', (x) => trozos.push(x)); s.on('end', fin); s.on('error', fin);
});
/** Lo que ha contestado: el número, lo que importa de la cabecera y lo que trae. */
function lee(b) {
  const i = b.indexOf('\r\n\r\n'); if (i < 0) return { estado: 0 }; const [linea, ...resto] = b.subarray(0, i).toString('latin1').split('\r\n'), c = Object.fromEntries(resto.map((x) => { const k = x.indexOf(':'); return [x.slice(0, k).toLowerCase(), x.slice(k + 1).trim()]; })); let cuerpo = b.subarray(i + 4);
  if (c['transfer-encoding'] === 'chunked') { const l = []; for (let j = 0; ;) { const k = cuerpo.indexOf('\r\n', j), n = parseInt(cuerpo.subarray(j, k).toString(), 16); if (!n) break; l.push(cuerpo.subarray(k + 2, k + 2 + n)); j = k + 4 + n; } cuerpo = Buffer.concat(l); }
  return { estado: Number(linea.split(' ')[1]), tipo: c['content-type'], permisos: c['content-security-policy'], guarda: c['cache-control'], cuerpo: cuerpo.toString() };
}

const M = (metodo, ruta, { host = '127.0.0.1:PUERTO', mas = [], cuerpo } = {}) => `${metodo} ${ruta} HTTP/1.1\r\n${host === undefined ? '' : `Host: ${host}\r\n`}${mas.map((x) => `${x}\r\n`).join('')}${cuerpo === undefined ? '' : `Content-Length: ${Buffer.byteLength(cuerpo)}\r\n`}Connection: close\r\n\r\n${cuerpo ?? ''}`, JSON_ = 'Content-Type: application/json', POST = (ruta, x, mas = [JSON_]) => M('POST', `/LLAVE${ruta}`, { mas, cuerpo: typeof x === 'string' ? x : JSON.stringify(x) });
const RETO = '0123456789abcdef'.repeat(2);
const SEGURIDAD = [
  ['con la llave', M('GET', '/LLAVE/')], ['sin la llave', M('GET', '/')], ['con otra', M('GET', `/${'a'.repeat(43)}/`)], ['con la de otro puerto', M('GET', '/OTRA/')], ['con un trozo', M('GET', '/TROZO/')], ['sin la barra', M('GET', '/LLAVE')], ['con algo detrás', M('GET', '/LLAVEx/')], ['en mayúsculas', M('GET', '/LLAVE_MAYUS/')],
  ...['localhost:PUERTO', '127.0.0.1', '127.0.0.1:1', 'malo.es', '127.0.0.1:PUERTO.malo.es', '127.0.0.1:PUERTO@malo.es', '[::1]:PUERTO', '0.0.0.0:PUERTO', '127.1:PUERTO', '127.0.0.1:0PUERTO', ''].map((host) => [`Host ${host}`, M('GET', '/LLAVE/', { host })]),
  ...['http://127.0.0.1:PUERTO', 'http://malo.es', 'null', 'https://127.0.0.1:PUERTO', 'http://localhost:PUERTO', 'http://127.0.0.1:1', 'http://127.0.0.1:PUERTO.malo.es', 'http://127.0.0.1:PUERTO/', 'HTTP://127.0.0.1:PUERTO', 'http://127.0.0.1', '', 'http://127.0.0.1:PUERTO http://malo.es'].flatMap((o) => [[`Origin ${o}`, M('GET', '/LLAVE/movil', { mas: [`Origin: ${o}`] })], [`POST con Origin ${o}`, POST('/movil', { apaga: true }, [JSON_, `Origin: ${o}`])]]),
  ['dos Origin', M('GET', '/LLAVE/movil', { mas: ['Origin: http://127.0.0.1:PUERTO', 'Origin: http://malo.es'] })], ['dos Origin, al revés', M('GET', '/LLAVE/movil', { mas: ['Origin: http://malo.es', 'Origin: http://127.0.0.1:PUERTO'] })],
  ['la firma', M('GET', `/soy/${RETO}`)], ['la firma, desde otra página', M('GET', `/soy/${RETO}`, { mas: ['Origin: http://malo.es'] })], ['la firma, con otro Host', M('GET', `/soy/${RETO}`, { host: 'malo.es' })], ['firma de otra cosa', M('GET', '/soy/p%C3%A1gina')], ['firma corta', M('GET', `/soy/${RETO.slice(1)}`)], ['firma en mayúsculas', M('GET', `/soy/${RETO.toUpperCase()}`)], ['firma con cola', M('GET', `/soy/${RETO}/`)], ['firma con POST', M('POST', `/soy/${RETO}`, { cuerpo: '' })],
  ...['text/plain', 'application/x-www-form-urlencoded', 'multipart/form-data', 'text/json', ' application/json', 'APPLICATION/JSON', 'application/json; charset=utf-8', 'application/jsonx', 'x, application/json'].map((t) => [`POST como ${t}`, POST('/movil', { apaga: true }, [`Content-Type: ${t}`])]), ['POST sin decir qué es', POST('/movil', { apaga: true }, [])],
  ['fuera por arriba', M('GET', '/LLAVE/../../etc/passwd')], ['puntos hasta dentro', M('GET', '/x/../LLAVE/movil')], ['puntos cifrados', M('GET', '/LLAVE/%2e%2e/x')], ['foto por arriba', M('GET', '/LLAVE/rutina/..%2f..%2fllave')], ['la llave por la foto', M('GET', '/LLAVE/pendiente/../llave')], ['al revés', M('GET', '/LLAVE\\movil')], ['dentro, mal cifrada', M('GET', '/LLAVE/%C3')], ['cifrada', M('GET', '/LLAVE/%6d%6fvil')], ['con pregunta', M('GET', '/LLAVE/movil?x=/../..')],
  ...['HEAD', 'PUT', 'DELETE', 'OPTIONS', 'PATCH'].map((m) => [m, M(m, '/LLAVE/movil', { mas: [JSON_] })]),
];
const FUNCIONA = [
  ['móvil apagado', M('GET', '/LLAVE/movil')], ['no está', M('GET', '/LLAVE/no-est%C3%A1')], ['sin cifrar', M('GET', '/LLAVE/no-está')], ['foto de una rutina', M('GET', '/LLAVE/rutina/r1')], ['foto que no hay', M('GET', '/LLAVE/rutina/r2')], ['foto de un aviso', M('GET', '/LLAVE/pendiente/a1')],
  ['JSON roto', POST('/movil', '{')], ['nada', POST('/nada', '')], ['null', POST('/movil', 'null')], ['una lista', POST('/rutina', '[]')], ['un número', POST('/rutina', '5')], ['hora de una que no hay', POST('/rutina', { id: 'x', hora: '21:00' })], ['hora que no es ninguna de las dos', POST('/rutina', { id: 'r3', hora: '15:00' })], ['hora que no es un texto', POST('/rutina', { id: 'r3', hora: 21 })], ['a la hora que dijo', POST('/rutina', { id: 'r3', hora: '21:00' })], ['ya contestada', POST('/rutina', { id: 'r3', hora: '09:00' })], ['hora sin dudas', POST('/rutina', { id: 'r1', hora: '20:00' })],
  ['quita una rutina que no hay', POST('/rutina', { id: 'x', quita: true })], ['quita una', POST('/rutina', { id: 'r1', quita: true })], ['ya no está', POST('/rutina', { id: 'r1', quita: true })], ['olvida', POST('/espera', { id: 'a1', quita: true })], ['ya olvidado', POST('/espera', { id: 'a1', quita: true })], ['mira uno que no hay', POST('/espera', { id: 'a1' })], ['mal servidor', POST('/movil', { servidor: 'http://a b' })], ['lo apaga', POST('/movil', { apaga: true })],
];
/** Lo que ya se sabe que contesta distinto, y solo eso: nunca que Blood deje pasar algo que JavaScript no deja. */
const ECHADA = (b) => b.estado === 400 && b.cuerpo === 'Bad Request\n', SABIDAS = [
  [(que, j, b) => ECHADA(b) && j.estado >= 400 && j.estado < 500, 'una dirección o un Host que no están bien escritos: Blood los echa con un 400 antes de mirar nada más'],
  [(que, j, b) => ECHADA(b) && que === 'al revés', 'una barra al revés: JavaScript la endereza, y Blood no la admite'],
  [(que, j, b) => /firma|\/soy\//.test(que) && j.tipo === undefined && b.tipo === 'application/octet-stream' && j.estado === b.estado && j.cuerpo === b.cuerpo, 'la firma: en Blood toda respuesta lleva su tipo'],
];

const guardado = (d, id) => { try { return readFileSync(join(d, id), 'utf8'); } catch { return undefined; } }, hay = (d) => { try { return readdirSync(d); } catch { return []; } };
/** Lo mismo en las dos carpetas: una rutina y un aviso, con su foto. */
for (const d of Object.values(DE)) for (const [de, id, archivo] of [['rutinas', 'r1', 'rutina.json'], ['pendientes', 'a1', 'aviso.json']]) { mkdirSync(join(d, de, id), { recursive: true }); writeFileSync(join(d, de, id, archivo), JSON.stringify({ id, que: 'x', titulo: 'x', cuando: 'x', cada: 1440, activa: false, hora: '08:00', dias: [1], vio: 'x', veces: [], hecha: '2027-01-01T00:00:00Z' })); writeFileSync(join(d, de, id, 'foto.jpg'), `foto ${id}`); }

// Y otra puesta a las nueve de la mañana, que se pidió para la noche
for (const d of Object.values(DE)) { mkdirSync(join(d, 'rutinas', 'r3'), { recursive: true }); writeFileSync(join(d, 'rutinas', 'r3', 'rutina.json'), JSON.stringify({ id: 'r3', que: 'Cada noche a las 9 mira a.com', hora: '09:00', dias: [0, 1, 2, 3, 4, 5, 6], activa: true, hecha: '2027-01-01T00:00:00Z', proxima: 4e12 })); }

const nadie = async () => undefined, c = await casa({ puerto: 0, suyo: join(BASE, 'suyo'), ias: async () => [], buscaIa: nadie, avisale: nadie, cadaCuanto: 1e8, reloj: { pon: nadie, quita: nadie, puesto: async () => false } });
const p = spawn(join(AQUI, 'salida', 'servicio-blood'), ['--puerto=0'], { env: { ...process.env, TESTARUDO_MIO: DE.blood }, stdio: ['ignore', 'pipe', 'inherit'] });
const url = await new Promise((ok, no) => { let t = ''; p.stdout.on('data', (x) => { t += x; const u = /http:\S+/.exec(t); if (u) ok(new URL(u[0])); }); p.on('exit', (n) => no(new Error(`servicio-blood ha acabado con ${n}`))); });
const PUERTOS = { js: c.s.address().port, blood: Number(url.port) }; let mal = 0, bien = 0; const sabidas = new Map();
const di = (x) => (x === undefined ? 'nada' : JSON.stringify(x).slice(0, 600)), falla = (que, js, blood) => { mal++; if (mal <= 20) console.log(`  ${que}\n      JavaScript ${di(js)}\n      Blood      ${di(blood)}`); };

/** Manda lo mismo a los dos, cada uno con su puerto y su llave, y compara. */
async function compara(que, texto) {
  const r = {}; for (const [quien, puerto] of Object.entries(PUERTOS)) {
    const suya = llaveDe(puerto), va = texto.replaceAll('LLAVE_MAYUS', suya.toUpperCase() === suya ? 'X' : suya.toUpperCase()).replaceAll('TROZO', suya.slice(0, 42)).replaceAll('OTRA', llaveDe(puerto + 1)).replaceAll('LLAVE', suya).replaceAll('PUERTO', String(puerto)).replace(/Content-Length: \d+/, () => 'Content-Length: LARGO'), k = va.indexOf('\r\n\r\n');
    r[quien] = await pide(puerto, va.replace('LARGO', String(Buffer.byteLength(va.slice(k + 4)))));
    if (r[quien].cuerpo === firma(RETO, puerto)) r[quien].cuerpo = 'LA FIRMA'; if (r[quien].estado === 200 && r[quien].tipo?.startsWith('text/html')) r[quien].cuerpo = 'LA PÁGINA'; // la portada es otra: aquí se mira quién entra
  }
  if (texto.startsWith('POST') && r.js.estado === 200 && r.blood.estado === 200) { r.js.cuerpo = r.blood.cuerpo = 'HECHO'; } // JavaScript contesta cómo está todo; lo que cuenta es lo que ha quedado guardado, que se compara abajo
  const js = JSON.stringify(r.js), blood = JSON.stringify(r.blood), de = js !== blood && SABIDAS.find(([k]) => k(que, r.js, r.blood)); if (js === blood) bien++; else if (de) sabidas.set(de[1], [...(sabidas.get(de[1]) ?? []), que]); else falla(que, r.js, r.blood);
}
const quedan = (que) => { const de = (d) => ({ rutinas: hay(join(d, 'rutinas')).map((x) => [x, guardado(d, join('rutinas', x, 'rutina.json'))]), pendientes: hay(join(d, 'pendientes')), movil: guardado(d, 'movil.json')?.replace(/testarudo-[\w-]+/g, 'CANAL').replace(/"desde": \d+/, '"desde": 0') }), a = de(DE.js), b = de(DE.blood); if (JSON.stringify(a) === JSON.stringify(b)) bien++; else falla(`lo guardado después de «${que}»`, a, b); };
try {
  for (const [que, texto] of [...SEGURIDAD, ...FUNCIONA]) { await compara(que, texto); if (texto.startsWith('POST')) quedan(que); }
  for (const x of [{ servidor: 'https://uno.es/' }, { detalle: false }, { detalle: true, pide: false }, {}]) { await compara(`enciende ${JSON.stringify(x)}`, POST('/movil', x)); quedan(`enciende ${JSON.stringify(x)}`); }
  // Con el mismo canal en los dos, lo que se enseña para conectar el móvil sale igual
  for (const d of Object.values(DE)) writeFileSync(join(d, 'movil.json'), JSON.stringify({ servidor: 'http://127.0.0.1:9', canal: 'testarudo-abcd', vuelta: 'v', detalle: true, pide: false, desde: 1 })); await compara('móvil encendido', M('GET', '/LLAVE/movil')); await compara('lo apaga', POST('/movil', { apaga: true })); quedan('lo apaga');
  const { elige, entero, uno, texto, varias } = azar(SEMILLA), raro = () => encodeURI(texto(5).toWellFormed()).replace(/[#?\s]/g, '') || 'x';
  for (let i = 0; i < CUANTOS; i++) {
    const ruta = elige([() => `/LLAVE/${raro()}`, () => `/${varias(entero(1, 4), () => elige(['..', '.', 'LLAVE', '%2e%2e', 'movil', 'x', '', 'soy', RETO])).join('/')}`, () => `/soy/${raro()}`, () => `/LLAVE/${elige(['movil', 'rutina/r1', 'pendiente/a1', 'rutina/R1', 'rutina/a-1', 'rutina/'])}`])().replace(/^\/\/+/, '/');
    const mas = []; if (uno() < 0.3) mas.push(`Origin: ${elige(['http://127.0.0.1:PUERTO', 'http://malo.es', 'null'])}`); if (uno() < 0.5) mas.push(elige([JSON_, 'Content-Type: text/plain']));
    const metodo = elige(['GET', 'GET', 'POST', 'PUT']); await compara(`${metodo} ${ruta} ${mas.join(' ')}`, M(metodo, ruta, { host: uno() < 0.9 ? '127.0.0.1:PUERTO' : elige(['malo.es', 'localhost:PUERTO']), mas, ...(metodo === 'POST' && { cuerpo: '{}' }) }));
    if (metodo === 'POST') { quedan(`${metodo} ${ruta}`); for (const d of Object.values(DE)) rmSync(join(d, 'movil.json'), { force: true }); } // el canal sale al azar: si se ha encendido, en cada uno es otro
  }
  // Lo que no es HTTP bien escrito no lo tira: contesta y sigue
  for (const [que, t] of [['petición rota: nada', '\r\n\r\n'], ['petición rota: ruido', '\x00\x01\x02\r\n\r\n'], ['petición rota: sin Host', M('GET', '/LLAVE/', { host: undefined }).replace(/Host: .*\r\n/, '')], ['petición rota: %', M('GET', '/LLAVE/%')], ['petición rota: //', M('GET', '//')], ['petición rota: cabecera enorme', M('GET', '/LLAVE/', { mas: [`X: ${'x'.repeat(20000)}`] })]]) { const r = {}; for (const [quien, puerto] of Object.entries(PUERTOS)) r[quien] = (await pide(puerto, t.replaceAll('LLAVE', llaveDe(puerto)).replaceAll('PUERTO', String(puerto)))).estado; const e = (n) => n === 0 || (n >= 400 && n < 500); if (e(r.js) && e(r.blood)) bien++; else falla(que, r.js, r.blood); await compara(`sigue en pie después de «${que}»`, M('GET', '/LLAVE/movil')); }
  // Cada uno reconoce al otro si tiene la misma llave, y no si no la tiene
  if (await esMia(`http://127.0.0.1:${PUERTOS.blood}/`)) bien++; else falla('esMia', true, false);
  for (const [puerto, vale] of [[PUERTOS.js, 'Ya estaba abierto.'], [PUERTOS.blood, 'Ya estaba abierto.']]) { const t = await new Promise((ok) => { const q = spawn(join(AQUI, 'salida', 'servicio-blood'), [`--puerto=${puerto}`], { env: { ...process.env, TESTARUDO_MIO: DE.blood } }); let s = ''; q.stdout.on('data', (x) => { s += x; }); q.on('exit', () => ok(s)); }); if (t.includes(vale) && t.includes(`/${llaveDe(puerto)}/`)) bien++; else falla(`ya abierto en ${puerto}`, vale, t); }
} finally { p.kill(); c.cierra(); rmSync(BASE, { recursive: true, force: true }); }
for (const [porque, n] of sabidas) console.log(`     ${n.length} distintos que ya se sabían: ${porque}`);
console.log(`${mal ? 'MAL ' : 'bien'} servicio: ${bien + mal} comparaciones por la red, ${mal} distintas`); process.exit(mal ? 1 : 0);
