// ¿Una IA se entiende igual con el Testarudo de siempre y con el de Blood? Se abren los dos (../mcp.mjs y mcp-blood) con las mismas cosas guardadas, se les dicen los mismos mensajes por la entrada y se compara lo que contestan y lo que dejan escrito.
//   blood build testarudo.maletin.main -o salida/mcp-blood
//   node servicio-mcp.mjs [--casos=300 --semilla=1]
// No se llama a nada que abra un navegador, mande un aviso o apunte una tarea en el sistema. Dura menos de un minuto: a los sesenta segundos, el de siempre miraría lo pendiente.
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, utimesSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { createInterface } from 'node:readline';
import { fileURLToPath } from 'node:url';
import { azar } from './azar.mjs';

const dato = (n, si) => Number(process.argv.find((x) => x.startsWith(`--${n}=`))?.split('=')[1] ?? si), aqui = (f) => fileURLToPath(new URL(f, import.meta.url)), { elige, entero, uno, texto } = azar(dato('semilla', 1));
const raiz = mkdtempSync(join(tmpdir(), 'servicio-mcp-')), GUIAS = ['Pedir cita', 'Pedir cita con el médico', 'Factura de la luz', 'Año ñandú 😀', 'rara%20 & «x»'], CARPETAS = ['pedir-cita', 'medico', 'factura', 'año-😀', 'con espacio & %'];

/** Las mismas cosas para los dos, cada uno en su carpeta: guías, avisos y rutinas. */
function prepara(quien) {
  const suyo = join(raiz, quien), mio = join(suyo, 'mio'), pon = (f, x) => { mkdirSync(dirname(f), { recursive: true }); writeFileSync(f, typeof x === 'string' ? x : JSON.stringify(x)); };
  CARPETAS.forEach((c, i) => { const f = join(suyo, 'guias', c, 'guia.json'); pon(f, { titulo: GUIAS[i], ...(i % 2 && { donde: `https://uno.es/${i}` }), ...(i % 3 && { que: 'Para «eso»' }), escenas: [{ pasos: [{ dicho: `Pulsa ${i}`, paso: { accion: 'pulsa', en: 'button "Seguir"' } }, { dicho: 'Escribe tu nombre', paso: { accion: 'escribe', en: 'textbox "Nombre"', texto: 'Ana' } }] }, { pasos: i ? [{ dicho: 'Fin', paso: { accion: 'pulsa', en: 'link "Fin"' } }] : [] }], ...(i < 3 && { final: { dicho: 'Ya está' } }) }); utimesSync(f, 1.7e9 + i, 1.7e9 + i); });
  const aparte = join(suyo, 'aparte'); pon(join(aparte, 'guia.json'), { titulo: 'Aparte', escenas: [], programas: ['x'] }); utimesSync(join(aparte, 'guia.json'), 1.6e9, 1.6e9); pon(join(mio, 'guias.json'), [aparte, join(suyo, 'no-esta'), join(suyo, 'guias', 'medico')]);
  // Guías estropeadas: ninguna sale entre los documentos, y las demás siguen
  ['{"titulo":"A med', 'null', '[]', { titulo: 'Sin escenas' }, { titulo: 'Sin pasos', escenas: [{}] }, { titulo: 'Paso vacío', escenas: [{ pasos: [null] }] }, { titulo: 'Escena vacía', escenas: [null] }].forEach((x, i) => { const f = join(suyo, 'guias', `mala-${i}`, 'guia.json'); pon(f, x); utimesSync(f, 1.65e9 + i, 1.65e9 + i); });
  // Ninguno toca mirarlo hasta dentro de muchos años
  [{ titulo: 'La nota de Redes', cuando: 'salga la nota', activa: true, vio: 'nada' }, { titulo: 'Zapatillas', cuando: 'baje de 50 €', activa: true, vio: '60 €', mal: 'no se abre' }, { titulo: 'Cita médico', activa: false, avisado: true, vio: 'hay cita' }, { titulo: 'Rota', activa: false, mal: 'no contesta' }].forEach((a, i) => pon(join(mio, 'pendientes', `a${i}`, 'aviso.json'), { id: `a${i}`, hecho: new Date(1.7e12 + i * 1e6).toISOString(), hecha: new Date(1.7e12 + i * 1e6).toISOString(), proxima: 4e12, ...a }));
  [{ que: 'mira el periódico', hora: '08:00', dias: [1, 2, 3, 4, 5] }, { titulo: 'Pedir cita', guia: join(suyo, 'guias', 'pedir-cita'), cada: 60, ultima: { estado: 'hecho', dice: 'largo '.repeat(80) } }, { que: 'una vez', una: '2050-01-05T10:00', ultima: { estado: 'mal', dice: 'ñ' } }, { que: 'ya pasó', una: '2020-01-05T10:00', activa: false }, { que: 'Cada noche a las 9 mira la radio', hora: '09:00', dias: [1, 3] }].forEach((r, i) => pon(join(mio, 'rutinas', `r${i}`, 'rutina.json'), { id: `r${i}`, activa: true, hecha: new Date(1.7e12 + i * 1e6).toISOString(), proxima: 4e12, ...r }));
  return { suyo, mio };
}

/** Uno de los dos programas, abierto. Lo que lleva su carpeta se escribe como si fuera la misma. */
function abre(quien, que, args) {
  const { suyo, mio } = prepara(quien), casa = join(raiz, 'casa'); mkdirSync(casa, { recursive: true });
  const p = spawn(que, args, { env: { ...process.env, TESTARUDO_IDIOMA: 'es', TESTARUDO_CARPETA: suyo, TESTARUDO_MIO: mio, HOME: casa, XDG_CONFIG_HOME: join(casa, '.config'), TZ: 'Europe/Madrid' }, stdio: ['pipe', 'pipe', 'inherit'] }), esperan = [], sueltas = [];
  const igual = (t) => t.replaceAll(suyo, '/CARPETA').replaceAll(encodeURIComponent(suyo), '/CARPETA');
  createInterface({ input: p.stdout }).on('line', (l) => { const x = JSON.parse(igual(l)); const i = esperan.findIndex((y) => y.vale(x)); if (i < 0) sueltas.push(x); else esperan.splice(i, 1)[0].ok(x); });
  const fin = new Promise((ok) => { p.on('exit', (n) => { for (const x of esperan.splice(0)) x.ok({ acabado: n }); ok(n); }); });
  const di = (linea, vale) => new Promise((ok) => { if (vale) esperan.push({ vale, ok }); p.stdin.write(`${linea.replaceAll('/CARPETA', suyo)}\n`); if (!vale) ok(); });
  const queda = () => { const d = join(mio, 'rutinas'), e = join(mio, 'pendientes'), lee = (c, f) => (existsSync(c) ? readdirSync(c).map((x) => { const v = JSON.parse(igual(readFileSync(join(c, x, f), 'utf8'))); return v.hecha > '2024' ? { ...v, id: 'nuevo', hecha: 'ahora', proxima: Math.round(v.proxima / 6e4) } : v; }) : []); return [lee(d, 'rutina.json'), lee(e, 'aviso.json')].map((l) => JSON.stringify(l.map((x) => JSON.stringify(x)).sort())); };
  return { di, queda, sueltas, fin, cierra: () => { p.stdin.end(); return fin; } };
}

// Lo que el paquete de Blood contesta a su manera, y no cambia nada para la IA
const SABIDAS = { 'quién es: el de siempre da también su título, su dibujo y otra versión': 0, 'cuánto vale cada respuesta (ttlMs): el de siempre lo dice en todas las versiones del protocolo, y el de Blood solo en la nueva y siempre 0': 0, 'qué más hay: el de siempre tiene ejemplos (prompts) y avisa si hay herramientas nuevas': 0, 'los consejos: el de Blood dice que es de prueba y qué le falta. Lo de las guías estropeadas sí se compara': 0, 'las herramientas: solo revisa, mefio, avisa y rutina': 0, 'las palabras de un error del protocolo (el número es el mismo)': 0 }, S = Object.keys(SABIDAS);
/** Se quita de cada respuesta solo lo de arriba, y se cuenta. */
function limpia(x, metodo) {
  const y = structuredClone(x), r = y.result, malas = r?.instructions?.split('Díselo a la persona:')[1] ?? 'ninguna guía estropeada', quita = (o, k, i) => { if (o && k in o) { delete o[k]; SABIDAS[S[i]]++; } };
  if (r) {
    if (metodo === 'initialize') { r.serverInfo = r.serverInfo.name; SABIDAS[S[0]]++; quita(r, 'instructions', 3); r.malas = malas; r.capabilities = Object.keys(r.capabilities).filter((k) => k !== 'prompts').sort(); SABIDAS[S[2]]++; }
    if (r._meta) { const m = r._meta['io.modelcontextprotocol/serverInfo']; if (m) r._meta['io.modelcontextprotocol/serverInfo'] = m.name; }
    quita(r, 'ttlMs', 1); quita(r, 'cacheScope', 1);
    if (metodo === 'tools/list') { r.tools = r.tools.filter((t) => ['revisa', 'mefio', 'avisa', 'rutina'].includes(t.name)); SABIDAS[S[4]]++; }
    if (metodo === 'server/discover') { quita(r, 'instructions', 3); r.malas = malas; r.capabilities = Object.keys(r.capabilities).filter((k) => k !== 'prompts').sort(); }
  }
  if (y.error && !String(y.error.message).startsWith('Eso ya')) { y.error = y.error.code; SABIDAS[S[5]]++; }
  return y;
}
/** Con los campos de cada objeto en orden: en el sobre del protocolo no importa cuál va primero. */
const enOrden = (v) => (Array.isArray(v) ? v.map(enOrden) : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, enOrden(v[k])])) : v);

const js = abre('js', process.execPath, [aqui('../mcp.mjs')]), blood = abre('blood', aqui('salida/mcp-blood'), []), mal = []; let van = 0, n = 0;
async function compara(metodo, params, crudo) {
  const id = ++n, linea = crudo ?? JSON.stringify({ jsonrpc: '2.0', id, method: metodo, params }), vale = (x) => (crudo ? !x.method : x.id === id), [a, b] = (await Promise.all([js.di(linea, vale), blood.di(linea, vale)])).map((x) => JSON.stringify(enOrden(limpia(x, metodo)))); van++;
  if (a !== b) mal.push(`${linea.slice(0, 300)}\n      JavaScript ${a.slice(0, 900)}\n      Blood      ${b.slice(0, 900)}`); return JSON.parse(b);
}
const usa = (name, args, mas) => compara('tools/call', { name, arguments: args, ...mas });
try {
  await compara('initialize', { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'ia-de-prueba', version: '1' } }); for (const p of [js, blood]) await p.di('{"jsonrpc":"2.0","method":"notifications/initialized"}');
  await compara('ping'); await compara('tools/list'); const { result: { resources } } = await compara('resources/list'); if (resources.length !== 6) mal.push(`Tenía que haber 6 guías, y hay ${resources.length}`);
  for (const { uri } of resources) await compara('resources/read', { uri }); for (const uri of ['testarudo://guia/', 'testarudo://guia/no-hay', 'testarudo://guia/..%2F..%2Fmio', 'testarudo://guia/%2e%2e', 'file:///etc/passwd', 'testarudo://guia/mala-0', 'testarudo://guia/mala-4', 'testarudo://otra/pedir-cita']) await compara('resources/read', { uri });
  await compara('resources/templates/list'); await compara('no/existe'); await usa('no-existe', {}); await compara('', undefined, '{mal'); await compara('', undefined, '[1, mal');
  // Lo de julio de 2026: sin saludo, y cada mensaje dice quién es
  const M = 'io.modelcontextprotocol/', _meta = { [`${M}protocolVersion`]: '2026-07-28', [`${M}clientCapabilities`]: {}, [`${M}clientInfo`]: { name: 'x', version: '1' } }; await compara('tools/list', { _meta }); await compara('resources/list', { _meta }); await usa('rutina', {}, { _meta }); await usa('avisa', { sobra: 1 }, { _meta }); await compara('tools/list', { _meta: { ..._meta, [`${M}protocolVersion`]: '2030-01-01' } });
  await usa('avisa', {}); await usa('rutina', {}); await usa('rutina', { guia: 'no hay', hora: '8:00' }); await usa('rutina', { guia: '/CARPETA/guias/factura', cada: 45, valores: { a: [1] } }); await usa('rutina', {});
  const COSA = ['', 'periódico', 'mira', 'pedir cita', 'Pedir cita con el médico', 'médico', 'la primera', 'a0', 'r3', 'zapatillas', 'nota redes', 'LUZ', 'año', 'x', '../..', 'una vez'], cosa = () => (uno() < 0.8 ? elige(COSA) : texto(5).toWellFormed());
  const args = () => elige([() => ({ quita: cosa() }), () => ({ quita: cosa() }), () => ({}), () => ({ que: `mira ${cosa()}`, hora: elige(['8:00', '23:59', '08:30', '24:00', '8', 'ñ', 5, null]), ...(uno() < 0.5 && { dias: elige([[], [1, 2], [0, 6, 6], ['3', 'x'], '1;2', 4, [9], '[1,2]']) }) }), () => ({ que: cosa(), cada: elige([30, 29, 45.4, '60', 'x', 0, -5, 1e9]) }), () => ({ que: 'una', una: elige(['2050-01-05T10:00', '2020-01-05T10:00', 'mañana no', '2050-02-31']) }), () => ({ guia: cosa(), hora: '9:15', valores: elige([{ cuando: 'jueves' }, '{a: 1}', 'x', null, 7]) }), () => ({ [elige(['sobra', 'ñ', 'Que'])]: 1, que: 'x' }), () => JSON.stringify({ que: 'algo', cada: 60 }), () => ({ que: { a: 1 }, hora: '10:00' })])();
  const hasta = Date.now() + 40000; for (let i = 0; i < dato('casos', 300) && Date.now() < hasta; i++) {
    const nombre = uno() < 0.3 ? 'avisa' : 'rutina', a = nombre === 'avisa' ? elige([{}, { quita: cosa() }, { quita: 7 }, { nada: 1 }, { quita: null }]) : args(); if (nombre === 'rutina' && a.una && Object.hasOwn(a, 'x')) continue;
    if (typeof a === 'string') continue; // el paquete solo admite un objeto; el de siempre también lee un texto
    await usa(nombre, a); await new Promise((ok) => { setTimeout(ok, 2); }); // el nombre de cada rutina es la hora: dos en la misma milésima serían la misma
    if (i % 10 === 9) { const [x, y] = [js.queda(), blood.queda()]; van++; if (`${x}` !== `${y}`) { mal.push(`Lo que ha quedado escrito después de ${JSON.stringify(a)}\n      JavaScript ${x.join().slice(0, 1500)}\n      Blood      ${y.join().slice(0, 1500)}`); break; } }
  }
  if (js.sueltas.length || blood.sueltas.length) mal.push(`Mensajes que nadie esperaba: ${JSON.stringify([js.sueltas, blood.sueltas]).slice(0, 900)}`);
} finally { const como = await Promise.all([js.cierra(), blood.cierra()]); if (como[1] !== 0) mal.push(`mcp-blood ha acabado con ${como[1]}`); rmSync(raiz, { recursive: true, force: true }); }
for (const x of mal.slice(0, 10)) console.log(`  ${x}`);
for (const [k, x] of Object.entries(SABIDAS)) if (x) console.log(`     ${x} veces, y ya se sabía: ${k}`);
console.log(`${mal.length ? 'MAL ' : 'bien'} servicio-mcp: ${van} comparaciones hablando, ${mal.length} distintas`); process.exitCode = mal.length ? 1 : 0;
