// Testarudo: Hermes usa una web como una persona hasta encontrar lo que falla. node testarudo.mjs CARPETA... [vueltas]
import { createServer } from 'node:http';
import { execFile, spawn } from 'node:child_process';
import { createWriteStream, existsSync, writeFileSync } from 'node:fs';
import { cp, mkdir, readFile, symlink, unlink, writeFile } from 'node:fs/promises';
import { basename, dirname, extname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { informe, portada } from './informe.mjs';
import { ACCIONES, dicho, pasada } from './manos-web.mjs';
import { huella, resumen } from './pantalla.mjs';

const AQUI = dirname(fileURLToPath(import.meta.url));
const HERMES = 'D:/IA/hermes/hermes-agent/.hermes/bin/hermes.exe', ENTORNO = { ...process.env, HERMES_HOME: 'D:\\IA\\hermes\\datos' };
const PUERTO = 5320; // el mismo que en el perfil de Hermes: D:\IA\hermes\datos\profiles\testarudo\config.yaml

export const FOCOS = [
  'Recorre la web entera como quien la abre por primera vez: usa cada cosa al menos una vez, con datos normales.',
  'Coge una por una las promesas de la web (las de su encargo y las de sus propios textos) y comprueba cada una con números o datos que puedas calcular tú.',
  'Eres una persona descuidada: te equivocas y deshaces, cancelas a medias, recargas, vuelves atrás, dejas campos vacíos, escribes textos larguísimos, tildes, números negativos y decimales con coma.',
  'Mezcla cosas: haz seguidas dos o tres acciones que se puedan estorbar (filtrar y luego crear, editar y luego borrar, copiar y luego cambiar el original, repetir lo mismo dos veces).',
  'Usa solo el teclado un rato. Después pon la ventana de un móvil (accion ventana, texto 390x800) y mira fotos de cada pantalla: textos cortados, cosas montadas unas encima de otras, botones que se salen.',
];

/** Sirve una carpeta ya compilada, solo en este PC. */
export function sirve(raiz) {
  const TIPOS = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.avif': 'image/avif', '.woff2': 'font/woff2', '.ico': 'image/x-icon', '.wasm': 'application/wasm', '.mp3': 'audio/mpeg', '.mp4': 'video/mp4', '.webm': 'video/webm' };
  const s = createServer(async (q, r) => {
    const ruta = decodeURIComponent(new URL(q.url, 'http://x').pathname), archivo = resolve(raiz, `.${ruta.endsWith('/') ? `${ruta}index.html` : ruta}`);
    const cuerpo = (archivo.startsWith(raiz + sep) && (await readFile(archivo).catch(() => null))) || (extname(ruta) ? null : await readFile(join(raiz, 'index.html')));
    r.writeHead(cuerpo ? 200 : 404, { 'content-type': TIPOS[extname(archivo)] ?? (cuerpo && !extname(ruta) ? TIPOS['.html'] : 'application/octet-stream') }).end(cuerpo ?? '');
  });
  return new Promise((listo) => s.listen(0, '127.0.0.1', () => listo(s)));
}

/** Lo que Hermes puede hacer y lo que se va sabiendo de la web. */
export function cuaderno(url) {
  const pasadas = [], fallos = [], vistos = new Map(), tocados = new Set(), zonas = new Map(), largas = new Set(), invisibles = new Set();
  let solos, vaiven = 0; // lo que se mueve solo en esta web; se averigua en la primera pasada
  const sinTocar = () => [...vistos.keys()].filter((c) => !tocados.has(c) && !c.startsWith('option '));
  const guarda = (r) => {
    for (const [c, e] of r.tocables) if (!vistos.has(c)) vistos.set(c, e);
    for (const h of r.hechos) if (h.control && !h.error) tocados.add(h.control);
    const camino = [...r.hechos.map((h) => h.zona), r.zona]; // por dónde ha ido pasando
    for (const [z, foto] of r.zonas) if (!zonas.has(z)) zonas.set(z, { foto, toques: [], desde: camino[camino.indexOf(z) - 1] });
    for (const h of r.hechos) if (h.toque) zonas.get(h.zona)?.toques.push(h.toque);
  };
  const cuenta = (h) => {
    if (h.error) return `NO SE HA PODIDO: ${h.error}`;
    const partes = [...h.cambios, ...h.sucesos, ...(h.leido ? [h.leido] : [])];
    if (partes.length) return partes.length === 1 ? partes[0] : `\n   ${partes.join('\n   ')}`;
    if (['espera', 'lee'].includes(h.paso.accion)) return 'nada nuevo';
    if (h.imagen > Math.max(0.005, vaiven * 1.5)) return `el texto no cambia, pero la imagen sí (un ${(h.imagen * 100).toFixed(1).replace('.', ',')} %). Pide foto para verlo`;
    const foco = ['tecla', 'teclea'].includes(h.paso.accion) && h.foco ? `. El teclado está ${h.foco}` : '';
    return `NO CAMBIA NADA: ni el texto ni la imagen${h.imagen ? ' (solo un retoque pequeño, como un resalte)' : ''}, y no se descarga nada${foco}`;
  };
  const lista = () => fallos.map((f, i) => `${i + 1}. ${f.titulo}`).join('\n') || 'ninguno';

  return {
    pasadas, fallos, vistos, tocados, zonas, sinTocar, lista,
    async usar({ pasos = [], desde, foto, pantalla }) {
      const base = desde ? pasadas[desde - 1] : null;
      if (desde && !base) return { texto: `No hay ninguna pasada ${desde}. Van ${pasadas.length}.` };
      const antes = base?.hechos.filter((h) => !h.error).map((h) => h.paso) ?? [];
      if (antes.length + pasos.length > 80) return { texto: 'Son demasiados pasos seguidos: empieza una pasada nueva.' };
      const r = await pasada(url, [...antes, ...pasos], { sabidos: antes.length, solos, repasa: true });
      if (!solos) ({ solos, vaiven } = r);
      r.previos = antes.length;
      const n = pasadas.push(r);
      guarda(r);
      const t = [`Pasada ${n}, desde cero${base ? ` (primero repite los ${antes.length} pasos de la ${desde})` : ''}.`, ...(r.alAbrir.length ? [`Al abrir la web: ${r.alAbrir.join('; ')}`] : [])];
      r.hechos.slice(antes.length).forEach((h, i) => t.push(`${i + 1}. ${dicho(h.paso)} → ${cuenta(h)}`));
      if (r.hechos.length < antes.length) t.push(`Algo ha fallado al repetir: ${r.hechos.at(-1).error}`);
      const ocultos = r.invisibles.filter((x) => !invisibles.has(x) && invisibles.add(x)); // cada uno se cuenta una vez
      if (ocultos.length) t.push(`ESTÁ PERO NO SE VE, ni con el ratón encima (transparente, o del color del fondo): ${ocultos.slice(0, 8).map((x) => `«${x}»`).join(', ')}${ocultos.length > 8 ? ` y ${ocultos.length - 8} más` : ''}`);
      if (pantalla || !pasos.length) t.push(`La pantalla ahora:\n${resumen(r.pantalla)}`);
      const faltan = sinTocar();
      if (faltan.length) t.push(`Sin tocar todavía (${faltan.length}): ${faltan.slice(0, 10).join(', ')}`);
      return { texto: t.join('\n'), foto: foto && r.foto };
    },
    async apuntar({ titulo = '', pasada: n, paso, esperado = '', obtenido = '', sustituye }) {
      const p = pasadas[n - 1];
      if (!p?.hechos.length) return { texto: `La pasada ${n} no existe o no tiene pasos. Haz con usar la pasada que enseña el fallo y da su número.` };
      if (!titulo || !esperado || !obtenido) return { texto: 'Faltan datos: titulo, esperado y obtenido.' };
      if (sustituye && !fallos[sustituye - 1]) return { texto: `No hay ningún fallo ${sustituye}. Apuntados:\n${lista()}` };
      // Se corta donde se ve el fallo: lo de después no lo enseña y estorba en el vídeo.
      const hasta = p.previos + (paso ?? p.hechos.length - p.previos);
      if (!(hasta >= 1 && hasta <= p.hechos.length)) return { texto: `La pasada ${n} no tiene paso ${paso}: van del 1 al ${p.hechos.length - p.previos}.` };
      const pasos = p.hechos.slice(0, hasta).map((h) => h.paso);
      if (pasos.length > MUCHOS && !largas.has(n)) { largas.add(n); return { texto: `Todavía no lo apunto: hasta ese paso la pasada ${n} tiene ${pasos.length} y así no se ve cuál es el fallo. Haz otra desde cero (sin desde) solo con los pasos que hacen falta y apunta esa. Si hacen falta todos, vuelve a apuntar la ${n}.` }; }
      const veces = await Promise.all([pasada(url, pasos, { solos }), pasada(url, pasos, { solos })]), igual = (h) => JSON.stringify([h.error, h.cambios, h.sucesos]);
      // La pantalla entera solo se tiene del final de la pasada; si se corta antes, vale lo que contó ese paso.
      if (huella(veces[0]) !== huella(veces[1]) || (hasta === p.hechos.length ? huella(veces[0]) !== huella(p) : igual(veces[0].hechos.at(-1)) !== igual(p.hechos[hasta - 1]))) return { texto: `NO SE REPITE. He hecho los mismos ${pasos.length} pasos dos veces y no siempre sale lo mismo, así que no lo apunto. Puede depender del tiempo de espera o del azar.` };
      fallos.splice(sustituye ? sustituye - 1 : fallos.length, sustituye ? 1 : 0, { titulo, esperado, obtenido, pasada: n, ...veces[0] });
      return { texto: `Se repite siempre: apuntado${sustituye ? ` en lugar del ${sustituye}` : ''}. Van ${fallos.length}:\n${lista()}` };
    },
  };
}

const MUCHOS = 25; // con más pasos, el vídeo no hay quien lo siga
const PASO = { type: 'object', required: ['accion'], properties: {
  accion: { type: 'string', enum: Object.keys(ACCIONES) },
  en: { type: 'string', description: 'El nombre del control tal como sale en la pantalla: Guardar, o button "Guardar". Si hay varios iguales, con número: Prioridad #2' },
  texto: { type: 'string', description: 'escribe/teclea: lo que se escribe (las fechas, 2027-03-15). tecla: Enter, Ctrl+Z, Flecha abajo como ArrowDown. elige: la opción. sube: el contenido del archivo. espera: segundos. ventana: 390x800. rueda: arriba o abajo. pulsa/arrastra: una tecla que se mantiene pulsada, como Mayús o Ctrl' },
  a: { type: 'string', description: 'arrastra: hasta dónde. Otro control, o una distancia en píxeles: +200,-50 es 200 a la derecha y 50 hacia arriba' },
  archivo: { type: 'string', description: 'sube: el nombre del archivo' } } };
export const HERRAMIENTAS = [
  { name: 'usar', description: 'Abre la web desde cero en un navegador limpio, hace los pasos en orden como una persona y cuenta qué ha cambiado en cada uno. Sin pasos, enseña la pantalla entera. pulsa y doble son clics, menu es clic derecho y pasa es dejar el ratón encima; escribe cambia lo que pone en una caja; teclea y tecla van a donde esté el foco; lee enseña cómo está una cosa.',
    inputSchema: { type: 'object', required: ['pasos'], properties: { pasos: { type: 'array', items: PASO }, desde: { type: 'integer', description: 'Número de una pasada anterior: repite sus pasos y sigue con estos' }, pantalla: { type: 'boolean', description: 'Enseñar al final la pantalla entera en texto' }, foto: { type: 'boolean', description: 'Enseñar al final una foto de la pantalla, para ver el aspecto' } } } },
  { name: 'apuntar', description: 'Apunta un fallo. Un programa repite dos veces los pasos de esa pasada y, si no vuelve a salir lo mismo, no lo apunta.',
    inputSchema: { type: 'object', required: ['titulo', 'pasada', 'paso', 'esperado', 'obtenido'], properties: { titulo: { type: 'string', description: 'Qué falla, en una frase corta' }, pasada: { type: 'integer', description: 'La pasada más corta que lo enseña' }, paso: { type: 'integer', description: 'El número del paso de esa pasada donde se ve el fallo. Los de después se quitan' }, esperado: { type: 'string', description: 'Qué tendría que pasar' }, obtenido: { type: 'string', description: 'Qué pasa' }, sustituye: { type: 'integer', description: 'Si es el mismo fallo que otro ya apuntado, visto mejor o con menos pasos: el número de aquel' } } } },
];

/** Le da las herramientas a Hermes (protocolo MCP por HTTP, solo en este PC). */
export function ofrece(c, avisa = () => {}, puerto = PUERTO) {
  let cola = Promise.resolve();
  const atiende = async ({ name, arguments: a = {} }) => {
    if (!['usar', 'apuntar'].includes(name)) return { content: [{ type: 'text', text: `No existe ${name}` }], isError: true };
    const { texto, foto } = await c[name](a).catch((e) => ({ texto: `Error de Testarudo: ${e.message}` }));
    avisa(name, a, texto);
    return { content: [{ type: 'text', text: texto }, ...(foto ? [{ type: 'image', data: foto.toString('base64'), mimeType: 'image/png' }] : [])] };
  };
  const s = createServer(async (q, r) => {
    if (q.method !== 'POST' || q.headers.origin) return r.writeHead(405).end(); // con Origin es una página web, no Hermes
    let cuerpo = '';
    for await (const trozo of q) cuerpo += trozo;
    const m = JSON.parse(cuerpo);
    if (m.id === undefined) return r.writeHead(202).end();
    const responde = (x) => r.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify({ jsonrpc: '2.0', id: m.id, ...x }));
    if (m.method === 'initialize') return responde({ result: { protocolVersion: m.params.protocolVersion, capabilities: { tools: {} }, serverInfo: { name: 'testarudo', version: '1' } } });
    if (m.method === 'tools/list') return responde({ result: { tools: HERRAMIENTAS } });
    if (m.method === 'tools/call') return responde({ result: await (cola = cola.then(() => atiende(m.params))) }); // de una en una
    return responde(m.method === 'ping' ? { result: {} } : { error: { code: -32601, message: 'no existe' } });
  });
  return new Promise((listo, mal) => s.on('error', (e) => mal(e.code === 'EADDRINUSE' ? new Error('ya hay otro Testarudo en marcha') : e)).listen(puerto, '127.0.0.1', () => listo(s)));
}

/** Enciende Qwen4 si no lo está. Va en su propia ventana: sigue encendido al acabar y se apaga cerrándola. */
async function enciende() {
  const listo = () => fetch('http://127.0.0.1:8080/v1/models', { signal: AbortSignal.timeout(2000) }).then((r) => r.ok, () => false);
  if (await listo()) return;
  console.log('Enciendo Qwen4…');
  spawn('explorer.exe', ['D:\\IA\\basalt\\qwen4-basalt.bat']);
  for (let i = 0; i < 60; i++) { await new Promise((ok) => setTimeout(ok, 3000)); if (await listo()) return; }
  throw new Error('Qwen4 no arranca. Si hay un juego abierto, ciérralo. Si no, mira D:\\IA\\basalt\\basalt.log');
}

const TOPE = 25 * 60000; // una vuelta dura de 4 a 10 minutos: si pasa de aquí, Hermes está colgado
const corre = (args, salida, cwd) => new Promise((listo) => {
  const h = spawn(HERMES, args, { env: ENTORNO, cwd, windowsHide: true, stdio: ['ignore', salida ? 'pipe' : 'ignore', salida ? 'pipe' : 'ignore'] });
  const tope = setTimeout(() => spawn('taskkill', ['/pid', h.pid, '/t', '/f'], { windowsHide: true, stdio: 'ignore' }), TOPE);
  if (salida) { const f = createWriteStream(salida); h.stdout.pipe(f, { end: false }); h.stderr.pipe(f, { end: false }); h.on('close', () => f.end()); }
  h.on('close', (n) => { clearTimeout(tope); listo(n); }).on('error', () => { clearTimeout(tope); listo(-1); });
});

export const encargo = (c, foco, promesas) => `Pruebas una web usándola como una persona, hasta encontrar lo que falla. Tienes dos herramientas: usar (abre la web desde cero, hace los pasos y te cuenta qué cambia en cada uno) y apuntar (guarda un fallo).

${promesas ? `Esto es lo que pidió su dueño. Lo que habla de código no te toca; lo que promete a quien la usa, sí:\n<<<\n${promesas}\n>>>` : 'No hay encargo escrito: fíjate en lo que prometen sus propios textos.'}

Cómo trabajar:
- Empieza con usar sin pasos, para ver la pantalla entera.
- Antes de cada pasada, piensa qué debería salir y haz tú la cuenta. Después mira si ha cambiado justo eso, ni más ni menos.
- Haz pasadas con varios pasos seguidos, como los haría una persona. Con desde sigues donde lo dejó otra pasada.
- Si algo NO CAMBIA NADA y debería, es un fallo. Si un número no es el que toca, también.
- Cuando algo no salga como debe, haz la pasada más corta que lo enseñe y usa apuntar con su número. Apúntalo en ese momento, no al final.
- Un mismo fallo se apunta una vez. Si después lo ves más claro o en más sitios, usa apuntar con sustituye.
- No apuntes gustos, mejoras ni cosas que la web no promete.

En esta vuelta: ${foco}

Ya apuntados, no los repitas:
${c.lista()}
${c.vistos.size ? `\nSin tocar todavía: ${c.sinTocar().slice(0, 25).join(', ') || 'nada'}\n` : ''}
Cuando no se te ocurra nada más que probar en esta vuelta, responde solo FIN.`;

/** Dónde está la web compilada y qué se pidió al hacerla. Si usa Vite, compila en `salida` una copia del código de ahora: lo que haya en dist puede ser viejo, y hay webs que al compilar escriben en su propia carpeta. */
export async function web(carpeta, salida) {
  const modulos = join(carpeta, 'node_modules'), vite = join(modulos, 'vite', 'bin', 'vite.js');
  let raiz = [join(carpeta, 'dist'), join(carpeta, 'build'), carpeta].find((d) => existsSync(join(d, 'index.html')));
  if (existsSync(vite)) {
    const sobra = new Set(['node_modules', 'dist', '.git'].map((d) => join(carpeta, d))), enlace = join(salida, 'node_modules');
    await cp(carpeta, salida, { recursive: true, filter: (r) => !sobra.has(r) });
    await symlink(modulos, enlace, 'junction');
    try { await promisify(execFile)(process.execPath, [vite, 'build', '--base', '/', '--outDir', 'dist', '--emptyOutDir'], { cwd: salida, windowsHide: true, env: { ...process.env, NO_COLOR: '1' } }); }
    catch (e) { throw new Error(`${basename(carpeta)} no compila:\n${(e.stderr || e.message).slice(0, 1500)}`); }
    finally { await unlink(enlace); } // si se queda, quien borre la copia podría llevarse por delante los módulos de verdad
    raiz = join(salida, 'dist');
  }
  if (!raiz || (raiz === carpeta && existsSync(join(carpeta, 'package.json')))) throw new Error(`En ${carpeta} no hay una web compilada (dist\\index.html). Antes hay que hacer: npm run build`);
  const promesas = await readFile(join(carpeta, '.agentes', 'TAREA.md'), 'utf8').catch(() => readFile(join(carpeta, 'README.md'), 'utf8')).catch(() => '');
  return { raiz: resolve(raiz), promesas: promesas.slice(0, 7000) };
}

export async function sesion(carpeta, vueltas = FOCOS.length, avisa = console.log) {
  carpeta = resolve(carpeta);
  const nombre = basename(carpeta), dia = new Date().toLocaleString('sv-SE').replace(/[ :]/g, '-').slice(0, 16), destino = join(AQUI, 'sesiones', `${nombre}-${dia}`);
  const { raiz, promesas } = await web(carpeta, join(destino, 'web'));
  await mkdir(destino, { recursive: true });
  const casa = await sirve(raiz), url = `http://127.0.0.1:${casa.address().port}/`, c = cuaderno(url), empieza = Date.now();
  const guarda = () => writeFileSync(join(destino, 'fallos.json'), JSON.stringify(c.fallos.map((f) => ({ titulo: f.titulo, esperado: f.esperado, obtenido: f.obtenido, pasos: f.hechos.map((h) => h.paso) })), null, 1)); // en cada apunte: si se corta, no se pierde
  const mcp = await ofrece(c, (que, a, t) => { if (que === 'apuntar') guarda(); avisa(que === 'apuntar' ? `   ${/^Se repite/.test(t) ? '✖ fallo' : '– descartado'}: ${a.titulo}` : `   ${a.pasos?.map(dicho).join(' · ').slice(0, 150) || 'mira la pantalla'}`); });
  // Un Hermes que siguiera abierto de antes podría haber dado por muerta esta herramienta. Si está ocupado en otra cosa, no se cierra.
  await corre(['gateway', 'stop']);
  try {
    for (const [i, foco] of FOCOS.slice(0, vueltas).entries()) {
      avisa(`Vuelta ${i + 1} de ${vueltas}: ${foco.split(/[:.]/)[0]}`);
      await writeFile(join(destino, `encargo-${i + 1}.md`), encargo(c, foco, promesas));
      const antes = c.pasadas.length, fin = await corre(['-p', 'testarudo', 'chat', '-Q', '--query-file', `encargo-${i + 1}.md`, '-t', 'mcp-testarudo', '--max-turns', '45', '--format', 'stream-json'], join(destino, `hermes-${i + 1}.jsonl`), destino);
      avisa(`   ${c.pasadas.length - antes} pasadas, ${c.fallos.length} fallos en total (salida ${fin})`);
      if (c.pasadas.length === antes) throw new Error(`Hermes no ha usado la web. Mira ${join(destino, `hermes-${i + 1}.jsonl`)}`);
    }
  } finally {
    await corre(['gateway', 'stop']);
    mcp.close(); mcp.closeAllConnections();
  }
  return { c, destino, nombre, carpeta, url, casa, minutos: (Date.now() - empieza) / 60000 };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const abre = process.argv.includes('--abre'), carpetas = process.argv.slice(2).filter((x) => x !== '--abre'), vueltas = /^\d+$/.test(carpetas.at(-1)) ? Number(carpetas.pop()) : undefined;
  const sesiones = join(AQUI, 'sesiones');
  let hecho;
  await enciende();
  for (const carpeta of carpetas) {
    console.log(`\n=== ${carpeta}`);
    try {
      const s = await sesion(carpeta, vueltas), { c, destino, casa, minutos } = s;
      console.log('Grabo los vídeos');
      await informe(s);
      console.log(`\n${c.fallos.length} fallos en ${minutos.toFixed(1)} min, con ${c.pasadas.length} pasadas\n${c.lista()}\n${join(destino, 'index.html')}`);
      casa.close(); casa.closeAllConnections();
      hecho = hecho === undefined ? join(destino, 'index.html') : null; // con varias webs se abre la lista
    } catch (e) { console.error(`No se ha podido: ${e.message}`); process.exitCode = 1; } // una web que falla no para las demás
    await portada(sesiones);
  }
  console.log(`\nTodas: ${join(sesiones, 'index.html')}`);
  if (abre && hecho !== undefined) spawn('explorer.exe', [hecho ?? join(sesiones, 'index.html')]);
}
