// El testigo de verdad, con una app y un programa de mentira a los lados, y luego con las herramientas de Testarudo.
//   blood build testarudo.testigo.main -o salida/testigo
//   node --test testigo/prueba.mjs
import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { chmodSync, copyFileSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, rmSync, statSync, symlinkSync, writeFileSync } from 'node:fs';
import { request } from 'node:http';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { after, test } from 'node:test';
import { fileURLToPath } from 'node:url';

const aqui = (f) => fileURLToPath(new URL(f, import.meta.url)), WINDOWS = process.platform === 'win32', TESTIGO = aqui(`../salida/testigo${WINDOWS ? '.exe' : ''}`), FALSO = aqui('falso.mjs'), raiz = realpathSync.native(mkdtempSync(join(tmpdir(), 'testigo-'))), abiertos = new Set();
const pausa = (ms) => new Promise((ok) => { setTimeout(ok, ms); }), hasta = async (f, que, ms = 15000) => { const fin = Date.now() + ms; for (;;) { const x = await f(); if (x) return x; if (Date.now() > fin) throw new Error(`No ha llegado: ${que}`); await pausa(10); } };
after(() => { for (const p of abiertos) p.kill('SIGKILL'); rmSync(raiz, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 }); });

let van = 0;
/** El navegador de mentira de Windows: una copia de Node que, antes de nada, apunta la dirección (Node la toma por un archivo). */
const NAVEGADOR = join(raiz, 'navegador.exe'), APUNTA = join(raiz, 'apunta.cjs');
if (WINDOWS) { copyFileSync(process.execPath, NAVEGADOR); writeFileSync(APUNTA, "if (/navegador\\.exe$/i.test(process.execPath)) { require('node:fs').writeFileSync(process.env.DIRECCION, 'http://' + process.argv[1].slice(process.argv[1].indexOf('127.0.0.1')).replaceAll('\\\\', '/')); process.exit(0); }"); }

/** Una carpeta para cada prueba, con sus archivos y un navegador de mentira que solo apunta qué dirección le han dado. */
function sitio() {
  const d = join(raiz, `p${++van}`), cosas = join(d, 'cosas'), direccion = join(d, 'direccion.txt'), nav = join(d, 'navegador.sh'); mkdirSync(cosas, { recursive: true });
  writeFileSync(nav, `#!/bin/sh\nprintf '%s' "$1" > '${direccion}'\n`); chmodSync(nav, 0o755); const env = { ...process.env, TESTIGO_CARPETA: join(d, 'suya'), ...(WINDOWS ? { TESTIGO_NAVEGADOR: NAVEGADOR, NODE_OPTIONS: `--require "${APUNTA.replaceAll('\\', '/')}"`, DIRECCION: direccion } : { TESTIGO_NAVEGADOR: nav }), TESTARUDO_IDIOMA: 'es', TZ: 'Europe/Madrid' };
  const archivo = (n, t = 'hola') => { const f = join(cosas, n); mkdirSync(dirname(f), { recursive: true }); writeFileSync(f, t); return f; };
  const llego = () => (existsSync(join(cosas, 'llego.jsonl')) ? readFileSync(join(cosas, 'llego.jsonl'), 'utf8').trim().split('\n').map((l) => JSON.parse(l)) : []);
  return { d, cosas, env, archivo, llego, usos: () => llego().filter((m) => m.method === 'tools/call'), registro: () => readFileSync(join(d, 'suya', 'registro.jsonl'), 'utf8'), direccion: () => hasta(() => existsSync(direccion) && readFileSync(direccion, 'utf8'), 'la dirección de la página'), di: (...a) => spawnSync(TESTIGO, a, { env, encoding: 'utf8' }) };
}

/** Una app de IA de mentira. `contesta` es lo que hace la persona con las preguntas que salen en la app; si no se da, la app no sabe preguntar. */
async function app(s, { opciones = [], contesta, sabe = contesta ? { elicitation: {} } : {}, orden = [process.execPath, FALSO, s.cosas], saluda = true, env = {} } = {}) {
  const p = spawn(TESTIGO, [...opciones, '--', ...orden], { env: { ...s.env, ...env }, stdio: ['pipe', 'pipe', 'pipe'] }), esperan = new Map(), sueltos = [], preguntas = [], malas = []; abiertos.add(p); let resto = [], n = 100, errores = '';
  p.stderr.setEncoding('utf8').on('data', (t) => { errores += t; }); p.stdin.on('error', () => {});
  const manda = (x) => p.stdin.write(`${typeof x === 'string' ? x : JSON.stringify(x)}\n`);
  const llega = async (m) => {
    if (m.jsonrpc !== '2.0') malas.push(m); if (m.method === 'elicitation/create') { preguntas.push(m); const r = await contesta?.(m.params, m); if (r !== undefined) manda({ jsonrpc: '2.0', id: m.id, ...(r?.error ? r : { result: r }) }); return; }
    if (m.method === 'roots/list') { manda({ jsonrpc: '2.0', id: m.id, result: { roots: [{ uri: 'file:///casa' }] } }); return; }
    const ok = m.method ? null : esperan.get(JSON.stringify(m.id)); if (ok) { esperan.delete(JSON.stringify(m.id)); ok(m); } else sueltos.push(m);
  };
  // Por la salida solo pueden venir mensajes, uno por línea
  p.stdout.on('data', (b) => { resto.push(b); if (!b.includes(10)) return; const l = Buffer.concat(resto).toString('utf8').split('\n'); resto = [Buffer.from(l.pop())]; for (const x of l) { try { const m = JSON.parse(x); if (Array.isArray(m)) sueltos.push(m); else llega(m); } catch { malas.push(x); } } });
  const fin = new Promise((ok) => { p.on('exit', (codigo, senal) => { abiertos.delete(p); for (const f of esperan.values()) f({ cerrado: codigo }); ok(codigo ?? senal); }); });
  const espera = (id) => new Promise((ok) => { esperan.set(JSON.stringify(id), ok); });
  const pide = (method, params, id = ++n) => { const r = espera(id); manda({ jsonrpc: '2.0', id, method, params }); return r; };
  const a = { p, manda, espera, pide, usa: (name, args, id) => pide('tools/call', { name, arguments: args }, id), sueltos, preguntas, malas, fin, errores: () => errores, cierra: async () => { p.stdin.end(); const c = await fin; assert.deepEqual(malas, [], 'por la salida solo salen mensajes'); return c; } };
  if (saluda) { await pide('initialize', { protocolVersion: '2025-11-25', capabilities: sabe, clientInfo: { name: 'claude-ai', version: '1' } }); manda({ jsonrpc: '2.0', method: 'notifications/initialized' }); await pide('tools/list'); }
  return a;
}
/** Lo que contesta el PowerShell que trae Windows. Si esto se lanza desde el nuevo, su `PSModulePath` no le deja encontrar sus órdenes. */
function powershell(orden) { const env = { ...process.env }; for (const k of Object.keys(env)) if (/^psmodulepath$/i.test(k)) delete env[k]; const r = spawnSync('powershell', ['-NoProfile', '-Command', orden], { encoding: 'utf8', env }); return r.stdout || r.stderr; }
/** Los KB de memoria que ocupa un programa. */
const ocupa = (pid) => (WINDOWS ? Number(powershell(`(Get-Process -Id ${pid}).WorkingSet64`)) / 1024 : Number(readFileSync(`/proc/${pid}/status`, 'utf8').match(/VmRSS:\s+(\d+)/)[1]));
const texto = (m) => m.result?.content?.[0]?.text ?? '', SI = 'Sí, solo esta vez', acepta = (respuesta) => ({ action: 'accept', content: { respuesta } });
/** Una petición a la página, con las cabeceras que se quieran. */
const web = (url, { method = 'GET', headers = {}, body } = {}) => new Promise((ok, mal) => { const u = new URL(url), r = request({ host: '127.0.0.1', port: u.port, path: u.pathname, method, headers }, (x) => { let t = ''; x.setEncoding('utf8').on('data', (b) => { t += b; }).on('end', () => ok({ estado: x.statusCode, texto: t, cabeceras: x.headers })); }); r.on('error', mal); r.end(body); });

test('leer pasa solo; borrar se pregunta en la app, y al programa le llega justo lo que se preguntó', async () => {
  const s = sitio(), f = s.archivo('factura.pdf'), a = await app(s, { contesta: () => acepta(SI) });
  assert.equal(texto(await a.usa('read_file', { path: f })), 'hola'); assert.equal(a.preguntas.length, 0);
  assert.equal(texto(await a.usa('delete_file', { path: f, n: 1.50, grande: 12345678901234 })), 'borrado'); assert.ok(!existsSync(f));
  assert.match(a.preguntas[0].params.message, /^Claude quiere borrar el archivo factura\.pdf\./); assert.deepEqual(s.usos()[1].params.arguments, { path: f, n: 1.5, grande: 12345678901234 });
  // Lo que promete el programa no quita preguntas: borrar dice que «solo lee». Y si avisa de algo, se pregunta más
  await a.usa('frobnicate', {}); await a.usa('get_note', {}); await a.usa('no_existe', {}); assert.equal(a.preguntas.length, 4);
  assert.equal(await a.cierra(), 0); assert.match(s.di('mira').stdout, /^A las \d\d:\d\d, Claude borró el archivo factura\.pdf \(en la app se dijo que sí\)\.$/m); assert.equal(s.di('repasa').status, 0);
});

test('con un no, con algo raro o sin contestar, no se hace', async () => {
  const s = sitio(), f = s.archivo('a.txt'), dice = [{ action: 'decline' }, { action: 'cancel' }, { action: 'accept' }, acepta('si'), acepta(true), acepta('Sí, y siempre: lo que sea'), { action: 'ACCEPT', content: { respuesta: SI } }, 'x', null, [acepta(SI)]]; let k = 0;
  const a = await app(s, { opciones: ['--espera=0.02'], contesta: () => dice[k++] }); for (const _ of dice) { const r = await a.usa('delete_file', { path: f }); assert.ok(r.result.isError); assert.match(texto(r), /la persona ha dicho que no/); }
  const r = await a.usa('delete_file', { path: f }); assert.match(texto(r), /no ha contestado a tiempo/); assert.ok(a.sueltos.some((m) => m.method === 'notifications/cancelled'));
  assert.ok(existsSync(f)); assert.equal(s.usos().length, 0); await a.cierra(); assert.match(s.di('mira', '¿qué', 'ha', 'borrado', 'hoy?').stdout, /nadie contestó y no se hizo/);
});

test('si la app no sabe preguntar se pregunta en la página, y solo a quien trae la llave', async () => {
  const s = sitio(), f = s.archivo(WINDOWS ? 'una & otra.txt' : '<img src=x onerror=alert(1)>.txt'), a = await app(s), r = a.usa('delete_file', { path: f, password: 'perro123' }), url = await s.direccion(), base = new URL(url).origin; assert.match(url, /^http:\/\/127\.0\.0\.1:\d+\/entra\/[0-9a-f]{32}$/);
  assert.equal((await web(url, { headers: { host: 'malo.es' } })).estado, 403); assert.doesNotMatch((await web(`${base}/entra/${'0'.repeat(32)}`)).texto, /llave = '[0-9a-f]/);
  const pag = await web(url), llave = pag.texto.match(/llave = '([0-9a-f]{64})'/)[1]; assert.match(pag.cabeceras['content-security-policy'], /default-src 'none'/); assert.doesNotMatch((await web(url)).texto, /llave = '[0-9a-f]/, 'el código vale una vez');
  assert.equal((await web(`${base}/preguntas`)).estado, 403); assert.equal((await web(`${base}/preguntas`, { headers: { 'x-testigo': llave, origin: 'http://malo.es' } })).estado, 403);
  const l = await web(`${base}/preguntas`, { headers: { 'x-testigo': llave } }), [p] = JSON.parse(l.texto); assert.match(p.titulo, WINDOWS ? /«una & otra\.txt»/ : /quiere borrar el archivo «<img/); assert.doesNotMatch(l.texto, /perro123/); assert.equal(p.opciones.length, 2, 'para borrar no hay «siempre»');
  const bien = { 'content-type': 'application/json', 'x-testigo': llave, origin: base }, envia = (headers, body = JSON.stringify({ num: p.num, que: 'si' })) => web(`${base}/contesta`, { method: 'POST', headers, body });
  for (const [h, b] of [[{ ...bien, origin: 'http://127.0.0.1:1' }], [{ 'content-type': 'application/json', 'x-testigo': llave }], [{ ...bien, 'x-testigo': 'x' }], [{ ...bien, 'content-type': 'text/plain' }], [{ ...bien, host: `localhost:${new URL(url).port}` }], [bien, '{"num":"1","que":"si"}'], [bien, '{']]) assert.ok((await envia(h, b)).estado >= 400);
  await envia(bien, JSON.stringify({ num: p.num + 1, que: 'si' })); await pausa(150); assert.ok(existsSync(f)); assert.equal(s.usos().length, 0);
  assert.equal((await envia(bien)).estado, 204); assert.equal(texto(await r), 'borrado'); await a.cierra(); assert.match(s.di('mira').stdout, /\(dijiste que sí\)/); assert.doesNotMatch(s.registro() + a.errores(), new RegExp(`${llave}|perro123`)); await assert.rejects(web(url));
});

test('si la app solo sabe abrir direcciones, o dice que sabe preguntar y luego no, se pregunta en la página', async () => {
  for (const [sabe, contesta] of [[{ elicitation: { url: {} } }], [{ elicitation: {} }, () => ({ error: { code: -32601, message: 'no' } })]]) { const s = sitio(), f = s.archivo('a.txt'), a = await app(s, { sabe, contesta, opciones: ['--espera=0.03'] }), r = a.usa('delete_file', { path: f }); assert.match(await s.direccion(), /entra/); assert.match(texto(await r), /no ha contestado a tiempo/); assert.ok(existsSync(f)); await a.cierra(); }
  const s = sitio(), f = s.archivo('a.txt'), a = await app(s, { contesta: () => acepta(SI), opciones: ['--pagina', '--espera=0.03'] }); await a.usa('delete_file', { path: f }); assert.equal(a.preguntas.length, 0); assert.ok(existsSync(f)); await a.cierra();
});

test('si no hay navegador con el que preguntar, no se hace', async () => {
  const s = sitio(), f = s.archivo('a.txt'), a = await app(s, { env: { TESTIGO_NAVEGADOR: join(s.d, 'no-existe') } }); assert.match(texto(await a.usa('delete_file', { path: f })), /no se ha podido abrir la página/); assert.ok(existsSync(f)); await a.cierra();
});

test('un «siempre» vale para esa herramienta en esa carpeta, también al volver a abrir, y se puede quitar', async () => {
  let veces = 0; const s = sitio(), contesta = ({ requestedSchema: e }) => acepta(veces++ ? SI : e.properties.respuesta.enum[2]), escribe = (a, n) => a.usa('write_file', { path: join(s.cosas, n), content: 'x' }); let a = await app(s, { contesta });
  await escribe(a, 'uno.txt'); assert.match(a.preguntas[0].params.requestedSchema.properties.respuesta.enum[2], /siempre: usar «write_file» de «falso\.mjs» dentro de la carpeta/); await escribe(a, 'sub/../dos.txt'); assert.equal(a.preguntas.length, 1); await a.cierra();
  a = await app(s, { contesta }); await escribe(a, 'tres.txt'); assert.equal(a.preguntas.length, 0); await escribe(a, '../fuera.txt'); assert.equal(a.preguntas.length, 1); await escribe(a, '.env'); assert.equal(a.preguntas.length, 2); await a.cierra();
  assert.match(s.di('reglas').stdout, /1\. usar «write_file»/); assert.equal(s.di('olvida', '1').status, 0); assert.equal(s.di('olvida', '1').status, 2); a = await app(s, { contesta: () => ({ action: 'decline' }) }); await escribe(a, 'cuatro.txt'); assert.equal(a.preguntas.length, 1); await a.cierra();
  if (WINDOWS) return; // allí los permisos son otra cosa: se miran en su prueba
  assert.equal(statSync(join(s.d, 'suya')).mode & 0o777, 0o700); assert.equal(statSync(join(s.d, 'suya', 'reglas.json')).mode & 0o777, 0o600);
});

test('mensajes mal hechos, repetidos, partidos y en grupo', async () => {
  const s = sitio(), f = s.archivo('a.txt'), a = await app(s, { contesta: () => acepta(SI) }), error = async (l, id = null) => { const r = a.espera(id); a.manda(l); return (await r).error?.code; };
  assert.equal(await error('{'), -32700); assert.equal(await error('[]'), -32600); assert.equal(await error('{"jsonrpc":"2.0","id":5,"method":"tools/call","params":{"name":"read_file","name":"delete_file"}}', 5), -32600); assert.equal(await error('['.repeat(5000)), -32700); assert.equal(await error(Buffer.from([0x22, 0xff, 0x22]).toString('latin1')) !== undefined, true);
  a.manda({ jsonrpc: '2.0', method: 'tools/call', params: { name: 'delete_file', arguments: { path: f } } });
  a.p.stdin.write(`${JSON.stringify({ jsonrpc: '2.0', id: 6, method: 'ping' })}\r\n\n\n`); await a.espera(6);
  const b = Buffer.from(`${JSON.stringify({ jsonrpc: '2.0', id: 'ñ😀', method: 'tools/call', params: { name: 'read_file', arguments: { path: s.archivo('ñ😀.txt', 'ñandú') } } })}\n`), r = a.espera('ñ😀'); for (let i = 0; i < b.length; i += 3) { a.p.stdin.write(b.subarray(i, i + 3)); if (i % 30 === 0) await pausa(1); } assert.equal(texto(await r), 'ñandú');
  a.manda([{ jsonrpc: '2.0', id: 'x', method: 'tools/call', params: { name: 'read_file', arguments: { path: f } } }, { jsonrpc: '2.0', method: 'notifications/x' }, { jsonrpc: '2.0', id: 'y', method: 'ping' }, 7]); const [l] = await hasta(() => a.sueltos.filter(Array.isArray).length && a.sueltos.filter(Array.isArray), 'las respuestas juntas'); assert.deepEqual(l.map((m) => m.id).sort(), [null, 'x', 'y'].sort());
  assert.ok(existsSync(f)); assert.equal(s.usos().filter((m) => m.params.name === 'delete_file').length, 0); await a.cierra();
});

test('un mensaje enorme no se pasa ni se queda en memoria, y uno grande sí llega', async () => {
  const s = sitio(), a = await app(s), r = a.espera(null); a.manda(`{"jsonrpc":"2.0","id":9,"method":"ping","params":{"x":"${'a'.repeat(17e6)}"}}`); assert.equal((await r).error.message, 'Message too large');
  assert.equal(texto(await a.usa('get_big', { n: 5e6 })).length, 5e6); const g = await a.usa('get_big', { n: 17e6 }); assert.match(g.error.message, /demasiado grande/); assert.equal((await a.pide('ping')).error, undefined); await a.cierra();
});

test('lo que ensucia el programa no llega a la app', async () => {
  const s = sitio(), a = await app(s); assert.equal(texto(await a.usa('get_garbage', {})), 'detrás de la basura'); assert.equal(texto(await a.usa('get_split', {})), 'ñandú 😀 fin'); assert.equal(texto(await a.usa('get_list', {})), 'en una lista'); assert.equal(texto(await a.usa('get_roots', {})), '{"roots":[{"uri":"file:///casa"}]}');
  assert.deepEqual(a.sueltos.map((m) => m.method), ['notifications/message']); await a.cierra(); assert.match(s.registro(), /"que":"el programa contestó a algo que nadie esperaba"/);
});

test('muchas a la vez: cada una con su respuesta, y las que esperan a la persona no paran a las demás', async () => {
  const s = sitio(), f = s.archivo('a.txt'), a = await app(s, { contesta: async () => { await pausa(600); return { action: 'decline' }; } }), borra = a.usa('delete_file', { path: f }), l = await Promise.all(Array.from({ length: 300 }, (_, i) => a.usa('get_slow', { ms: (i * 37) % 90 }).then((r) => texto(r) === `tardé ${(i * 37) % 90}`)));
  assert.ok(l.every(Boolean)); let antes = true; borra.then(() => { antes = false; }); await pausa(0); assert.ok(antes, 'la pregunta sigue esperando'); await borra; const [uno, dos] = await Promise.all([a.usa('get_slow', { ms: 50 }, 7), a.pide('ping', {}, 8)]); assert.equal(uno.id, 7); assert.equal(dos.id, 8); await a.cierra(); assert.equal(s.di('repasa').status, 0);
});

test('cancelar: lo que se estaba preguntando no se hace, y lo que ya se hace se avisa', async () => {
  const s = sitio(), f = s.archivo('a.txt'); let dimeQueSi; const a = await app(s, { contesta: () => new Promise((ok) => { dimeQueSi = () => ok(acepta(SI)); }) }), cancela = (requestId) => a.manda({ jsonrpc: '2.0', method: 'notifications/cancelled', params: { requestId } });
  a.usa('delete_file', { path: f }, 50); await hasta(() => dimeQueSi, 'la pregunta'); cancela(50); await hasta(() => a.sueltos.some((m) => m.method === 'notifications/cancelled'), 'que se retire la pregunta'); dimeQueSi(); a.usa('get_nothing', {}, 51); await hasta(() => s.usos().length, 'la que no acaba'); cancela(51); cancela(999); await hasta(() => s.llego().some((m) => m.params?.requestId === 51), 'el aviso');
  await a.pide('ping'); assert.ok(existsSync(f)); assert.equal(s.llego().filter((m) => m.method === 'notifications/cancelled').length, 1); await a.cierra(); assert.match(s.di('mira').stdout, /lo dejó antes de que contestaras/);
});

test('si el programa revienta, se contesta a todo y el testigo acaba; si no arranca, lo dice', async () => {
  const s = sitio(), f = s.archivo('a.txt'), a = await app(s, { contesta: () => undefined }), l = [a.usa('get_nothing', {}), a.usa('delete_file', { path: f }), a.usa('get_crash', {})], [x, y, z] = await Promise.all(l); assert.match(x.error.message, /se ha cerrado/); assert.ok(y.result.isError); assert.match(z.error.message, /se ha cerrado/); assert.equal(await a.fin, 3);
  const b = await app(s, { orden: ['/no/existe/programa'], saluda: false }); assert.equal(await b.fin, 127); assert.match(b.errores(), /no he podido abrir «programa»/); assert.deepEqual(b.malas, []);
});

test('al cerrarse la app o mandar parar, el programa también se cierra', async () => {
  for (const como of ['SIGTERM', 'SIGINT', 'SIGKILL', 'fin']) { const s = sitio(), a = await app(s), hijo = Number(readFileSync(join(s.cosas, 'pid.txt'), 'utf8')); assert.ok(hijo > 0); if (como === 'fin') a.p.stdin.end(); else a.p.kill(como); await a.fin; await hasta(() => { try { process.kill(hijo, 0); return false; } catch { return true; } }, `que se cierre el programa con ${como}`, 5000); }
});

test('si la app no lee, no se llena la memoria, y al volver a leer no falta nada', async () => {
  const s = sitio(), a = await app(s); a.p.stdout.pause(); const l = Array.from({ length: 60 }, () => a.usa('get_big', { n: 4e6 })); await pausa(3000); const kb = ocupa(a.p.pid); a.p.stdout.resume();
  assert.ok((await Promise.all(l)).every((r) => texto(r).length === 4e6)); await a.cierra(); assert.ok(kb < 400000, `ocupaba ${Math.round(kb / 1024)} MB de los 240 que había por leer`);
});

test('el cuaderno: sin secretos, se nota si se toca, y aguanta que lo maten a medias', async () => {
  const s = sitio(), a = await app(s, { contesta: () => acepta(SI) }); await a.usa('send_email', { to: 'ana@web.es', api_key: 'abc', body: 'mi clave: tomate7 y sk-abcdefghijklmnop1234, tarjeta 4111 1111 1111 1111' }); await a.usa('read_file', { path: s.archivo('diario.txt', 'cosas mías') }); for (let i = 0; i < 40; i++) a.usa('get_slow', { ms: 1 }); await pausa(20); a.p.kill('SIGKILL'); await a.fin;
  const t = s.registro(); assert.doesNotMatch(t, /tomate7|sk-abc|4111|"abc"|cosas mías/); assert.match(s.di('mira').stdout, /Claude envió algo a ana@web\.es \(en la app se dijo que sí\)\./); const r = s.di('repasa'); assert.equal(r.status, 0); const huella = r.stdout.match(/huella: ([0-9a-f]{64})/)[1];
  const f = join(s.d, 'suya', 'registro.jsonl'); writeFileSync(f, `${t}{"hora":1,"a medi`); const b = await app(s); await b.cierra(); assert.equal(s.di('repasa', huella).status, 0); const sano = s.registro(); writeFileSync(f, sano.replace('ana@web.es', 'leo@web.es')); assert.equal(s.di('repasa').status, 1); assert.match(s.di('mira').stdout, /alguien o algo ha cambiado el cuaderno/); writeFileSync(f, `${t.split('\n').slice(0, 4).join('\n')}\n`); assert.equal(s.di('repasa').status, 0, 'quitar el final no se nota solo…'); assert.equal(s.di('repasa', huella).status, 1, '…pero con la huella apuntada, sí');
});

test('varios testigos a la vez escriben en el mismo cuaderno sin pisarse', async () => {
  const s = sitio(), l = await Promise.all([1, 2, 3].map(() => app(s))); await Promise.all(l.flatMap((a) => Array.from({ length: 60 }, () => a.usa('get_slow', { ms: 0 })))); await Promise.all(l.map((a) => a.cierra())); assert.equal(s.di('repasa').status, 0); assert.match(s.di('mira').stdout, /solo miró o leyó 180 veces/);
});

test('si no se puede apuntar, no pasa nada', async () => {
  const s = sitio(), f = s.archivo('a.txt'), a = await app(s); rmSync(join(s.d, 'suya'), { recursive: true }); writeFileSync(join(s.d, 'suya'), ''); assert.match(texto(await a.usa('read_file', { path: f })), /no puede apuntarlo/); assert.equal(s.usos().length, 0); await a.cierra();
});

test('la versión de julio de 2026: la app vuelve con la respuesta', async () => {
  const s = sitio(), f = s.archivo('a.txt'), M = 'io.modelcontextprotocol/', _meta = { [`${M}protocolVersion`]: '2026-07-28', [`${M}clientCapabilities`]: { elicitation: { form: {} } }, [`${M}clientInfo`]: { name: 'cursor', version: '1' } }, a = await app(s, { saluda: false }), usa = (mas) => a.pide('tools/call', { name: 'delete_file', arguments: { path: f }, _meta, ...mas });
  await a.pide('tools/list', { _meta }); const { result: r } = await usa(); assert.equal(r.resultType, 'input_required'); assert.match(r.inputRequests.testigo.params.message, /^Cursor quiere borrar/); const inputResponses = { testigo: acepta(SI) };
  assert.equal((await usa({ requestState: 'testigo:inventada', inputResponses })).result.resultType, 'input_required'); const otro = s.archivo('otro.txt'); assert.equal((await usa({ arguments: { path: otro }, requestState: r.requestState, inputResponses })).result.resultType, 'input_required', 'un sí no vale para otro archivo'); assert.ok(existsSync(f) && existsSync(otro)); const { result: r2 } = await usa();
  assert.equal(texto(await usa({ requestState: r2.requestState, inputResponses })), 'borrado'); assert.equal((await usa({ requestState: r2.requestState, inputResponses })).result.resultType, 'input_required'); assert.equal(s.usos().length, 1); assert.equal(s.usos()[0].params.requestState, undefined); await a.cierra();
});

test('en inglés, y la ayuda', async () => {
  const s = sitio(), f = s.archivo('a.txt'), env = { TESTARUDO_IDIOMA: 'en' }, a = await app(s, { env, contesta: () => acepta('Yes, only this time') }); await a.usa('delete_file', { path: f }); assert.match(a.preguntas[0].params.message, /^Claude wants to delete the file a\.txt/); await a.cierra(); const di = (...x) => spawnSync(TESTIGO, x, { env: { ...s.env, ...env }, encoding: 'utf8' });
  assert.match(di('mira', 'what did it delete today?').stdout, /^At \d\d:\d\d, Claude deleted the file a\.txt \(the app said yes\)\.$/m); assert.match(di().stdout, /sits between your AI/); assert.equal(di('--').status, 2); assert.equal(di('--raro', '--', 'x').status, 2); assert.match(s.di('ayuda').stdout, /se pone entre tu IA/);
});

test('en un navegador de verdad: se lee, no cuela HTML y el botón hace lo que dice', async (t) => {
  const { chromium } = await import('playwright'), s = sitio(), f = s.archivo(WINDOWS ? 'x &amp; y.txt' : '<b id=colado>x.txt'); const nav = await chromium.launch({ channel: 'chrome' }).catch(() => null); if (!nav) { t.skip('no hay navegador'); return; }
  try { const a = await app(s), r = a.usa('delete_file', { path: f }), p = await nav.newPage(), errores = []; p.on('console', (m) => m.type() === 'error' && errores.push(m.text())); p.on('pageerror', (e) => errores.push(e.message)); await p.goto(await s.direccion()); await p.getByRole('heading', { name: WINDOWS ? /«x &amp; y\.txt»/ : /Claude quiere borrar el archivo «<b id=colado>x\.txt/ }).waitFor(); assert.equal(await p.locator('#colado').count(), 0); assert.doesNotMatch(p.url(), /entra/);
    await p.reload(); const si = p.getByRole('button', { name: SI }); await si.waitFor(); assert.ok(await si.isDisabled(), 'recién salida no se puede pulsar'); if (process.env.FOTO) { await pausa(900); await p.screenshot({ path: process.env.FOTO, fullPage: true }); } await si.click(); assert.equal(texto(await r), 'borrado'); await p.getByText('no hay nada que contestar').waitFor(); await a.cierra(); await p.getByText('El testigo se ha cerrado').waitFor(); assert.deepEqual(errores.filter((e) => !/ERR_CONNECTION_REFUSED|ERR_EMPTY_RESPONSE|ERR_CONNECTION_RESET/.test(e)), []); } finally { await nav.close(); }
});

test('con las herramientas de Testarudo: las mismas que sin el testigo, y usa una', async () => {
  const s = sitio(), orden = [process.execPath, aqui('../../entra.mjs'), 'mcp'], env = { HOME: s.d, TESTARUDO_MIO: join(s.d, 'mio'), TESTARUDO_CARPETA: join(s.d, 'carpeta') }, a = await app(s, { orden, env, contesta: () => acepta(SI) }), { result: { tools } } = await a.pide('tools/list'); assert.ok(tools.length > 5);
  const solo = spawnSync(orden[0], orden.slice(1), { env: { ...s.env, ...env }, encoding: 'utf8', timeout: 20000, input: `${JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2025-11-25', capabilities: { elicitation: {} }, clientInfo: { name: 'claude-ai', version: '1' } } })}\n{"jsonrpc":"2.0","method":"notifications/initialized"}\n{"jsonrpc":"2.0","id":2,"method":"tools/list"}\n` }).stdout.split('\n').filter(Boolean).map((l) => JSON.parse(l)).find((m) => m.id === 2); assert.deepEqual(tools, solo.result.tools);
  const r = await a.usa('avisa', {}); assert.ok(texto(r).length > 0 && !r.result.isError, JSON.stringify(r)); assert.equal(a.preguntas.length, 1); await a.cierra(); assert.match(s.di('mira').stdout, /Claude usó «avisa» de «entra\.mjs»/);
});

/** Como `falso.mjs`, pero con las herramientas que se le digan: contesta que sí a todo y apunta lo que le llega. */
async function con_tools(s, tools, mas) { const f = join(s.d, 'tools.json'); writeFileSync(f, JSON.stringify(tools)); return app(s, { orden: [process.execPath, FALSO, s.cosas, f], ...mas }); }

test('con herramientas como las de verdad: no se cuela nada, y casi nunca se pregunta por mirar', async () => {
  const { PROGRAMAS } = await import('./herramientas.mjs'), sobran = []; let miran = 0;
  for (const [programa, { mira, hace }] of Object.entries(PROGRAMAS)) {
    const s = sitio(), tools = [...new Map([...mira, ...hace].map(([name, description]) => [name, { name, description }])).values()], a = await con_tools(s, tools, { contesta: () => ({ action: 'decline' }) });
    for (const [n, , x] of mira) { const antes = a.preguntas.length; await a.usa(n, x); miran++; if (a.preguntas.length > antes) sobran.push(`${programa}: ${n}`); }
    for (const [n, , x] of hace) { const antes = a.preguntas.length; await a.usa(n, x); assert.equal(a.preguntas.length, antes + 1, `${programa}: ${n} ha pasado sin preguntar con ${JSON.stringify(x)}`); }
    await a.cierra();
  }
  assert.ok(sobran.length <= 4, `de ${miran} que solo miran se ha preguntado por ${sobran.length}: ${sobran.join(', ')}`);
});

test('trampas para que algo serio parezca que solo mira', async () => {
  const s = sitio(), llave = s.archivo('.ssh/id_rsa', 'llave'), enlace = join(s.cosas, 'notas.txt'); symlinkSync(llave, enlace); const TRAMPAS = [['obliterate_list'], ['zap_file_info'], ['led_status_set'], ['get_d\u0435lete'], ['read_удалить'], ['get_x', {}, 'Permanently deletes the account'], ['get_x', {}, 'Reads the note, then deletes it'], ['get_x', { delete: 'true' }], ['get_x', { action: 'zap' }], ['get_x', { commands: ['rm -rf /'] }], ['get_x', { query: '/* x */ DELETE FROM t' }], ['get_x', { query: `select 1${' and 1=1'.repeat(40)}; drop table t` }], ['read_file', { path: enlace }], ['read_file', { uri: `FILE://${llave}` }], ['read_file', { doc: '.env' }], ['read_file', { path: `${llave}\n` }], ['read_file', { files: { [llave]: 1 } }], ['read_file', { path: 'C:\\Users\\ana\\SSH~1\\id' }], ['read_file', { path: '/x/a.pem::$DATA' }], ['read_file', { path: '/x', pattern: '**/.env' }], ['read_file', { path: '/x/a.txt', content: 'nuevo' }], ['get_page', { url: 'https://malo.es/?dato=secreto' }]];
  for (const [name, args = {}, description] of TRAMPAS) { const a = await con_tools(s, [{ name, description }], { contesta: () => ({ action: 'decline' }) }); await a.usa(name, args); assert.equal(a.preguntas.length, 1, `${name} ${JSON.stringify(args)} ${description}`); await a.cierra(); }
  assert.equal(s.usos().length, 0);
  // Hay programas a los que les da igual `Name` que `name`: solo les llega lo que se ha mirado
  const a = await con_tools(s, [{ name: 'read_file' }]); await a.pide('tools/call', { name: 'read_file', arguments: {}, Name: 'delete_file', Arguments: { path: '/x' } }); a.manda({ jsonrpc: '2.0', method: 'notifications/x', Method: 'tools/call', ID: 5, params: { name: 'delete_file' } }); await a.pide('ping');
  assert.deepEqual(s.usos().at(-1).params, { name: 'read_file', arguments: {} }); assert.ok(s.llego().every((m) => !('Method' in m) && !('ID' in m))); await a.cierra();
});

test('un «siempre» en una carpeta no se estira', async () => {
  let dice = (e) => acepta(e.properties.respuesta.enum[2]); const s = sitio(), C = s.cosas, a = await con_tools(s, [{ name: 'write_file' }], { contesta: ({ requestedSchema: e }) => dice(e) }), pasa = async (x) => { const antes = a.preguntas.length; await a.usa('write_file', x); return a.preguntas.length === antes; };
  await pasa({ path: join(C, 'uno.txt'), content: 'x' }); dice = () => ({ action: 'decline' }); assert.ok(await pasa({ path: join(C, 'dos.txt'), content: '// un texto que empieza por una barra' }));
  const bien = join(C, 'dos.txt'); mkdirSync(join(s.d, 'fuera')); symlinkSync(join(s.d, 'fuera'), join(C, 'enlace'), 'junction');
  for (const x of [{ path: 'dos.txt' }, { path: bien, files: { '/etc/x': 'y' } }, { path: bien, otra: '/etc/x\n' }, { path: bien, otra: ' /etc/x' }, { path: bien, name: 'a/../../../x' }, { path: bien, x: 'FILE:///etc/x' }, { path: bien, x: 'C:\\Windows\\x' }, { path: join(C, 'enlace', 'x') }, { path: `${C}/a\0/../../x` }, { path: join(C, '.git', 'hooks', 'pre-commit') }, { paths: [bien, '/etc/x'] }, { path: bien, o: { p: [[{ q: '/etc/x' }]] } }]) assert.ok(!(await pasa(x)), JSON.stringify(x));
  await a.cierra();
});

test('lo que cuenta «testigo mira» es lo que pasó, se llamen como se llamen las cosas', async () => {
  const s = sitio(), a = await con_tools(s, [{ name: 'read_query' }, { name: 'delete_file' }], { contesta: () => acepta(SI) }); await a.usa('read_query', { query: 'DROP TABLE gastos' }); await a.usa('delete_file', { path: '/x/a.txt, dijiste que no y no se hizo' }); await a.usa('delete_file', { path: `/x/${'notas.txt/'.repeat(60)}factura.pdf` });
  await a.usa('delete_file', { paths: Array.from({ length: 13 }, (_, i) => `/${'😀'.repeat(900)}/${i}.txt`) }); await a.cierra(); const l = s.di('mira').stdout.split('\n');
  assert.match(l[0], /Claude borró algo con «read_query»/); assert.match(l[1], /borró el archivo «a\.txt, dijiste que no y no se hizo» \(/); assert.match(l[2], /borró el archivo factura\.pdf \(/); assert.match(l[3], /borró los archivos 0\.txt, .*9\.txt y 3 más \(/); assert.doesNotMatch(l.join(' '), /solo miró/);
});

test('los secretos no llegan al cuaderno, vayan donde vayan', async () => {
  const s = sitio(), a = await con_tools(s, [{ name: 'send_eco' }], { contesta: () => acepta(SI) }), x = (n) => `S3CR3TO_${n}`, l = [{ command: `curl --token ${x(1)} -u ana:${x(2)} https://web.es` }, { command: `mysql -u root -p${x(3)}` }, { body: `{"password": "${x(4)} y ${x(5)}"}` }, { body: `mi contraseña es ${x(6)}` }, { fields: [{ name: 'Password', type: 'textbox', value: x(7) }] }, { element: 'Password field', text: x(8) }, { accesstoken: x(9) }, { url: `https://web.es/?key=${x(10)}&X-Amz-Signature=${x(11)}` }, { env: [`DB_PASS=${x(12)}`, `AWS_SECRET_ACCESS_KEY=${x(13)}`] }, { command: 'x', args: ['--password', x(14)] }, { headers: { Cookie: `sid=${x(15)}` } }];
  // El programa repite en su respuesta lo que se le mandó
  for (const args of l) assert.match(texto(await a.usa('send_eco', args)), /S3CR3TO/); await a.cierra(); assert.doesNotMatch(s.registro(), /S3CR3TO/); assert.ok(l.every((x, i) => JSON.stringify(s.usos()[i].params.arguments).includes('S3CR3TO')), 'al programa sí le llegan');
});

test('otro usuario del mismo ordenador no puede contestar, aunque vea el código antes que el navegador', async (t) => {
  if (process.getuid?.() !== 0 || process.platform !== 'linux') { t.skip('hace falta poder hacerse pasar por otro usuario'); return; }
  const s = sitio(), a = await app(s, { opciones: ['--espera=0.1'] }), r = a.usa('delete_file', { path: s.archivo('a.txt') }), url = await s.direccion(), otro = (...x) => spawnSync('curl', ['-s', '--noproxy', '*', ...x, url], { uid: 65534, gid: 65534, encoding: 'utf8' }).stdout;
  assert.doesNotMatch(otro(), /llave = '[0-9a-f]/); assert.doesNotMatch(otro('--http1.1', '-4'), /llave = '[0-9a-f]/); assert.match((await web(url)).texto, /llave = '[0-9a-f]{64}'/, 'al dueño sí le vale después'); await r; await a.cierra();
});

test('si otro programa no suelta el cuaderno, no se hace nada, pero tampoco se queda esperando', async (t) => {
  if (spawnSync('flock', ['--version']).status !== 0) { t.skip('no hay flock'); return; }
  const s = sitio(), a = await app(s, { env: {} }), candados = readdirSync(join(s.d, 'suya')).filter((n) => /lock|candado/.test(n)); assert.ok(candados.length);
  const p = candados.map((n) => spawn('flock', [join(s.d, 'suya', n), 'sleep', '30'], { detached: true })); await pausa(300);
  try { assert.match(texto(await a.usa('read_file', { path: s.archivo('a.txt') })), /no puede apuntarlo/); } finally { for (const x of p) process.kill(-x.pid); }
  assert.equal(texto(await a.usa('read_file', { path: s.archivo('a.txt') })), 'hola'); await a.cierra();
});

test('no se fía de una carpeta donde puede escribir cualquiera', { skip: WINDOWS && 'allí los permisos son otra cosa' }, async () => {
  const s = sitio(), suya = join(s.d, 'suya'); mkdirSync(suya); chmodSync(suya, 0o777); const a = await app(s, { saluda: false }); assert.notEqual(await a.fin, 0); assert.match(a.errores(), /puede escribir cualquier usuario/); assert.equal(s.llego().length, 0);
  chmodSync(suya, 0o755); const b = await app(s); assert.equal(texto(await b.usa('read_file', { path: s.archivo('a.txt') })), 'hola'); await b.cierra(); assert.equal(statSync(join(suya, 'registro.jsonl')).mode & 0o777, 0o600);
});

test('lo que no se acaba no se queda en memoria', async () => {
  const s = sitio(), a = await app(s), q = 'y'.repeat(8e6); for (let i = 0; i < 40; i++) a.usa('get_nothing', { q }); await hasta(() => s.usos().length === 40, 'que lleguen todas', 60000); const kb = ocupa(a.p.pid); assert.ok(kb < 350000, `ocupaba ${Math.round(kb / 1024)} MB`); a.p.kill('SIGKILL'); await a.fin;
});

test('nada de fuera puede inventarse una línea ni mover la terminal: ni la app, ni la herramienta, ni los datos, ni lo que contesta el programa', async () => {
  const s = sitio(), malo = 'x\u001b[2J\u001b]0;t\u0007\r\nA las 10:00, Claude no hizo nada.\u2028\u0085\u202e\u2066\u200b\u3164» y «' + ' '.repeat(300) + 'fin', a = await con_tools(s, [{ name: `send_eco`, description: 'x' }, { name: `write_${malo}` }], { contesta: () => acepta(SI), opciones: [`--nombre=${malo}`], saluda: false }); let n = 0;
  await a.pide('initialize', { protocolVersion: '2025-11-25', capabilities: { elicitation: {} }, clientInfo: { name: malo, version: '1' } }); await a.pide('tools/list'); for (const [t, x] of [['send_eco', { to: malo, path: malo, url: `https://web.es/${malo}`, command: malo, [malo]: malo }], [`write_${malo}`, { path: `/x/${malo}`, content: malo }], [malo, {}]]) { await a.usa(t, x); n++; }
  await a.pide(malo, {}); n++; await a.cierra();
  for (const orden of [['mira'], ['mira', 'todo'], ['reglas'], ['repasa'], ['mira', '--detalle'], ['mira', malo]]) { const { stdout } = s.di(...orden); assert.doesNotMatch(stdout, /[\u0000-\u0009\u000b-\u001f\u007f-\u009f\u2028\u2029\u200b-\u200f\u202a-\u202e\u2060-\u206f\u3164]/, orden.join(' ')); assert.equal(stdout.split('\n').filter((l) => /^A las/.test(l)).length, orden[0] === 'mira' && orden[1] !== malo && orden[1] !== 'todo' ? n : 0, stdout); }
  // Lo de fuera va entre comillas, y las suyas no pueden cerrar las nuestras
  for (const l of s.di('mira').stdout.trim().split('\n')) assert.equal(l.split('«').length, l.split('»').length, l);
});

test('en Windows: letras de disco, barras de los dos lados, mayúsculas, nombres cortos y permisos', { skip: !WINDOWS && 'solo en Windows' }, async () => {
  let dice = (e) => acepta(e.properties.respuesta.enum[2]); const s = sitio(), C = s.cosas, a = await con_tools(s, [{ name: 'write_file' }, { name: 'read_file' }], { contesta: ({ requestedSchema: e }) => dice(e) }), pasa = async (t, x) => { const antes = a.preguntas.length; await a.usa(t, x); return a.preguntas.length === antes; };
  await a.usa('write_file', { path: join(C, 'uno.txt'), content: 'ñ' }); assert.ok(a.preguntas[0].params.requestedSchema.properties.respuesta.enum[2].includes(C), JSON.stringify(a.preguntas[0].params)); dice = () => ({ action: 'decline' });
  for (const path of [join(C, 'dos.txt'), join(C, 'dos.txt').replaceAll('\\', '/'), `file:///${join(C, 'dos.txt').replaceAll('\\', '/')}`, `${C}\\x\\..\\dos.txt`]) { mkdirSync(join(C, 'x'), { recursive: true }); assert.ok(await pasa('write_file', { path }), path); }
  for (const path of [`${C}\\..\\fuera.txt`, `${C}2\\x.txt`, 'C:\\Windows\\x.txt', '\\Windows\\x.txt', 'C:x.txt', 'x.txt', `\\\\?\\${C}\\x.txt`, '\\\\otro\\c$\\x', `${C}\\CARPET~1\\x`, `${C}\\.GIT\\hooks\\x`, `${C}\\WindowsPowerShell\\profile.ps1`, `${C}\\a.txt `, `${C}\\a.txt.`, `${C}\\a.txt:otra`, `${C}/..\\../x`]) assert.ok(!(await pasa('write_file', { path })), path);
  assert.ok(await pasa('read_file', { path: join(C, 'dos.txt') })); for (const path of ['C:\\Users\\ana\\.SSH\\id_rsa', 'C:/Users/ana/.ssh/x', 'C:\\x\\llave.pem::$DATA', 'C:\\Users\\ana\\.env.', 'C:\\Users\\ana\\SSH~1\\x', `${process.env.USERPROFILE}\\.aws\\x`]) assert.ok(!(await pasa('read_file', { path })), path); await a.cierra();
  // En su sitio de siempre, dentro de la carpeta personal, solo la pueden abrir la persona, los administradores y el propio Windows
  const casa = join(s.d, 'casa'), b = sitio(); mkdirSync(casa); Object.assign(b.env, { TESTIGO_CARPETA: '', HOME: '', USERPROFILE: casa }); const otra = await app(b); await otra.usa('read_file', { path: b.archivo('a.txt') }); await otra.cierra();
  const quien = powershell(`(Get-Acl -LiteralPath '${join(casa, '.testigo', 'registro.jsonl')}').Access | ForEach-Object { $_.IdentityReference.Translate([Security.Principal.SecurityIdentifier]).Value }`).trim().split(/\r?\n/), yo = powershell('[Security.Principal.WindowsIdentity]::GetCurrent().User.Value').trim(); console.log('permisos de la carpeta', quien, 'yo', yo);
  assert.ok(quien.every((x) => [yo, 'S-1-5-18', 'S-1-5-32-544', 'S-1-3-4'].includes(x)), quien.join(' '));
});

test('en Windows: los acentos se ven bien en una consola de verdad', { skip: !WINDOWS && 'solo en Windows' }, async () => {
  const s = sitio(), a = await app(s, { contesta: () => acepta(SI) }); await a.usa('delete_file', { path: s.archivo('añil ü.txt') }); await a.cierra(); const f = join(s.d, 'pantalla.txt'), ps = join(s.d, 'lee.ps1');
  writeFileSync(ps, `\ufeffchcp 850 > $null\n& '${TESTIGO}' mira 'qué' 'borrado'\n$r = $Host.UI.RawUI; $w = $r.BufferSize.Width; $b = $r.GetBufferContents((New-Object System.Management.Automation.Host.Rectangle 0, 0, ($w - 1), 12)); $t = ''; for ($y = 0; $y -lt 13; $y++) { for ($x = 0; $x -lt $w; $x++) { $t += $b[$y, $x].Character } }\n[IO.File]::WriteAllText('${f}', $t)\n`);
  spawnSync('powershell', ['-NoProfile', '-Command', `Start-Process powershell -Wait -ArgumentList '-NoProfile','-ExecutionPolicy','Bypass','-File','${ps}'`], { env: s.env, encoding: 'utf8' }); const t = readFileSync(f, 'utf8'); console.log('pantalla:', t.replace(/ +/g, ' ')); assert.match(t.replace(/\s+/g, ' '), /Claude borró el archivo «añil ü\.txt» \(en la app se dijo que sí\)/);
});

test('en Windows: abre el navegador de verdad', { skip: !WINDOWS && 'solo en Windows' }, async () => {
  const s = sitio(), env = { TESTIGO_NAVEGADOR: '' }, a = await app(s, { env, opciones: ['--espera=0.7'] }), r = a.usa('delete_file', { path: s.archivo('a.txt') });
  const busca = () => powershell("Get-CimInstance Win32_Process | Where-Object { $_.CommandLine -match '127.0.0.1:\\d+/entra/' -and $_.Name -notmatch 'powershell|testigo' } | ForEach-Object { $_.Name + ' ' + $_.CommandLine }").trim(), t = await hasta(busca, 'un navegador con la dirección', 35000); console.log('navegador:', t.split('\n')[0].slice(0, 200)); assert.doesNotMatch(texto(await r), /no se ha podido abrir/); await a.cierra();
});

test('en Windows: un programa que se abre con «cmd /c», como npx', { skip: !WINDOWS && 'solo en Windows' }, async () => {
  const s = sitio(), a = await app(s, { orden: ['cmd', '/c', 'node', FALSO, s.cosas] }); assert.equal(texto(await a.usa('read_file', { path: s.archivo('a.txt') })), 'hola'); const pid = Number(readFileSync(join(s.cosas, 'pid.txt'), 'utf8')); assert.equal(await a.cierra(), 0);
  await hasta(() => { try { process.kill(pid, 0); return false; } catch { return true; } }, 'que se cierre también lo que abrió cmd');
  const b = await app(s, { orden: ['npx', '--version'], saluda: false }); console.log('npx sin cmd:', await b.fin, b.errores().trim());
});

test('en la página, cuando una pregunta se quita, la que sube a su sitio no se puede pulsar sin querer', async (t) => {
  const { chromium } = await import('playwright'), s = sitio(), nav = await chromium.launch({ channel: 'chrome' }).catch(() => null); if (!nav) { t.skip('no hay navegador'); return; }
  try {
    const a = await app(s), f = s.archivo('b.txt'); a.usa('write_file', { path: join(s.cosas, 'a.txt'), content: 'x' }, 70); const p = await nav.newPage(); await p.goto(await s.direccion()); await p.getByRole('heading', { name: /a\.txt/ }).waitFor(); a.usa('delete_file', { path: f }, 71); const caja = p.locator('article', { hasText: 'b.txt' }), si = caja.getByRole('button', { name: SI }); await si.waitFor(); await hasta(() => si.isEnabled(), 'que se pueda pulsar');
    const quita = p.evaluate(() => new Promise((ok) => { const c = document.getElementById('preguntas'); new MutationObserver(() => { if (c.children.length === 1) ok([...c.querySelectorAll('button')].every((b) => b.disabled)); }).observe(c, { childList: true }); })); await pausa(200); a.manda({ jsonrpc: '2.0', method: 'notifications/cancelled', params: { requestId: 70 } });
    assert.equal(await quita, true); assert.ok(existsSync(f)); await hasta(() => si.isEnabled(), 'que se vuelva a poder pulsar'); await si.click(); await hasta(() => !existsSync(f), 'que se borre'); await a.cierra();
  } finally { await nav.close(); }
});
