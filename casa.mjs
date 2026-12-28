// La página de Testarudo: escribes una web, eliges qué quieres hacer con ella y ves el resultado. Funciona en cualquier ordenador. Solo una cosa necesita una IA, y vale la que haya.
// node casa.mjs [--sin-abrir]
import { spawn } from 'node:child_process';
import { existsSync, realpathSync } from 'node:fs';
import { mkdir, readdir, readFile, rename, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { homedir } from 'node:os';
import { dirname, extname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { abreFuera, aparte, mata, SUYO, tira } from './ajustes.mjs';
import { direccionDe } from './direcciones.mjs';
import { lee as leeAviso } from './fallo.mjs';
import { elegida, elige, lasQueHay } from './ia.mjs';
import { di, FRASES, IDIOMA, LENGUA, traductor } from './idioma.mjs';

const AQUI = dirname(fileURLToPath(import.meta.url)), PUERTO = 5330;
const json = (f) => readFile(f, 'utf8').then(JSON.parse).catch(() => undefined);
/** Lo que se puede pedir desde la página: qué programa se abre y con qué. */
export const TRABAJOS = { mira: ({ donde }) => ['vistazo.mjs', donde], ensena: ({ donde, titulo }) => ['ensena.mjs', donde, ...(titulo ? [`--titulo=${titulo}`] : [])], repite: ({ hecho }) => ['repite.mjs', hecho.carpeta], aldia: ({ hecho }) => ['repite.mjs', hecho.carpeta, '--al-dia'],
  boton: ({ donde, correo }) => ['boton.mjs', donde, '--pon', ...(correo ? [`--correo=${correo}`] : [])], fallo: ({ aviso, donde }) => ['fallo.mjs', aviso, ...(donde ? [`--donde=${donde}`] : [])], refallo: ({ hecho }) => ['fallo.mjs', hecho.carpeta],
  prueba: ({ donde, vueltas, modelo }) => ['testarudo.mjs', donde, String(vueltas), ...(modelo ? [`--modelo=${modelo}`] : [])], repasa: ({ hecho }) => ['repaso.mjs', hecho.donde] };

/** Lo que ya se ha hecho, lo último primero: sale de lo que ha dejado guardado cada herramienta. */
export async function hechos(suyo = SUYO) {
  const lee = async (clase, archivo, saca) => (await Promise.all((await readdir(join(suyo, clase)).catch(() => [])).map(async (d) => { const j = await json(join(suyo, clase, d, archivo)); return j && { clase, id: `${clase}/${d}`, carpeta: join(suyo, clase, d), ...saca(j, join(suyo, clase, d)) }; }))).filter(Boolean);
  const [vistazos, guias, fallos, sesiones] = await Promise.all([
    lee('vistazos', 'vistazo.json', (j, d) => ({ nombre: j.nombre, dice: j.titulo, donde: j.donde ?? j.carpeta, cuando: j.acaba, foto: existsSync(join(d, 'pc.jpg')) && 'pc.jpg', rotas: j.rotas, paginas: j.paginas?.length })),
    lee('guias', 'guia.json', (j, d) => ({ nombre: j.titulo, dice: di`Guía de ${j.escenas.flatMap((e) => e.pasos).length} pasos`, donde: j.donde, cuando: j.hecha, foto: existsSync(join(d, 'fotos', '1.jpg')) && 'fotos/1.jpg', guia: true, programa: !!j.programas, vigilada: j.vigilada })),
    lee('fallos', 'fallo.json', (j, d) => ({ nombre: j.fallo?.dice?.split('\n')[0].slice(0, 120) || di`Algo no va`, dice: j.titulo, cuando: j.cuando, foto: existsSync(join(d, 'final.jpg')) && 'final.jpg', rotas: ['pasa', 'atascado'].includes(j.estado) ? 1 : 0, bien: j.estado === 'arreglado', fallo: true })),
    lee('sesiones', 'sesion.json', (j, d) => { const l = j.fallos?.filter((f) => !f.descartado) ?? [], quedan = l.filter((f) => f.ahora?.estado !== 'ya no').length, n = l.length; return { nombre: j.nombre, dice: `${quedan < n ? (quedan ? di`Quedan ${quedan} de ${n} fallos` : di`Ya no sale ningún fallo`) : n > 1 ? di`${n} fallos demostrados` : n ? di`1 fallo demostrado` : di`No ha encontrado fallos`}${j.corte ? di` (se quedó a medias)` : ''}`, donde: j.carpeta, cuando: j.acaba, foto: existsSync(join(d, 'zona-1.jpg')) && 'zona-1.jpg', rotas: quedan, sesion: true, repasable: n > 0 && (existsSync(join(d, 'copia')) || l.some((f) => f.como)) }; }),
  ]);
  return [...vistazos, ...guias, ...fallos, ...sesiones].filter((x) => x.cuando).sort((a, b) => Date.parse(b.cuando) - Date.parse(a.cuando));
}

const TIPOS = { '.html': 'text/html; charset=utf-8', '.jpg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.pdf': 'application/pdf', '.webm': 'video/webm', '.mp4': 'video/mp4', '.json': 'application/json', '.md': 'text/plain; charset=utf-8', '.txt': 'text/plain; charset=utf-8' };
/** Abre la página. `trabajos` se puede cambiar para probarla. */
export async function casa({ puerto = PUERTO, suyo = SUYO, trabajos = TRABAJOS, papelera = join(suyo, 'papelera'), ias = lasQueHay } = {}) {
  const cola = []; let n = 0, lista = await hechos(suyo);
  const html = (await readFile(join(AQUI, 'casa.html'), 'utf8')).replace(/\{\{(.+?)\}\}/g, (_, t) => di(t)).replace('/*DI*/', () => `const LENGUA = '${LENGUA}', di = (${traductor})(${JSON.stringify(FRASES).replaceAll('<', '\\u003c')});`).replace('lang="es"', `lang="${IDIOMA}"`);
  const cuenta = ({ h, ...t }) => ({ ...t, dice: t.dice.trimEnd().split('\n').filter(Boolean).slice(-6) }), estado = () => ({ cola: cola.map(cuenta), hechos: lista.map(({ carpeta, ...x }) => x) });
  const empieza = (que, x, nombre, sobra) => {
    const t = { n: ++n, que, nombre, desde: Date.now(), dice: '' }; cola.push(t);
    t.h = spawn(process.execPath, trabajos[que](x), { cwd: AQUI, env: { ...process.env, TESTARUDO_IDIOMA: IDIOMA, TESTARUDO_CARPETA: suyo }, windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] });
    for (const s of [t.h.stdout, t.h.stderr]) s.setEncoding('utf8').on('data', (d) => { t.dice = (t.dice + d).slice(-8000); });
    t.h.on('close', async (codigo) => { const antes = new Set(lista.map((x) => x.id)); lista = await hechos(suyo); Object.assign(t, { acaba: Date.now(), bien: codigo === 0, hecho: lista.find((x) => !antes.has(x.id))?.id ?? (['refallo', 'repasa'].includes(que) ? x.hecho.id : undefined) }); await tira(sobra); });
  };
  const s = createServer(async (q, r) => {
    const da = (x, c = 200) => r.writeHead(c, { 'content-type': 'application/json' }).end(JSON.stringify(x)), mal = (fallo) => da({ fallo }, 400), yo = `127.0.0.1:${s.address().port}`;
    if (q.headers.host !== yo || (q.headers.origin && q.headers.origin !== `http://${yo}`)) return r.writeHead(403).end(); // solo esta página, no otra que esté abierta en el navegador
    const ruta = decodeURIComponent(new URL(q.url, 'http://x').pathname);
    if (q.method === 'GET') {
      if (ruta === '/') return r.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'content-security-policy': "frame-ancestors 'none'" }).end(html);
      if (ruta === '/estado') return da(estado());
      if (ruta === '/ias') { const l = await ias(), todos = l.flatMap((x) => x.modelos.map((m) => ({ ...m, de: x.nombre }))), mejor = elegida().modelo ?? elige(todos)?.id; return da({ modelos: todos.map((m) => ({ id: m.id, de: m.de, manos: m.manos !== false })), mejor }); }
      const f = resolve(suyo, `.${ruta.slice('/ver'.length)}`), h = ruta.startsWith('/ver/') && lista.find((x) => f.startsWith(x.carpeta + sep));
      const cuerpo = h && TIPOS[extname(f)] && (await readFile(f).catch(() => undefined));
      return cuerpo ? r.writeHead(200, { 'content-type': TIPOS[extname(f)], 'content-security-policy': "default-src 'self' data: blob: 'unsafe-inline'; connect-src 'none'; form-action 'none'" }).end(cuerpo) : r.writeHead(404).end(); // un informe enseña cosas de otras webs: que no pueda mandar nada
    }
    if (q.method !== 'POST' || !/^application\/json/.test(q.headers['content-type'] ?? '')) return r.writeHead(405).end();
    const trozos = []; for await (const x of q) trozos.push(x);
    let a; try { a = JSON.parse(Buffer.concat(trozos).toString() || '{}'); } catch { return mal('?'); }
    const hecho = lista.find((x) => x.id === a.id);
    if (ruta === '/haz') {
      if (!Object.hasOwn(trabajos, a.que)) return mal('?');
      const llega = a.que === 'fallo' && String(a.aviso ?? '').trim(); let sobra;
      const escrito = String(a.donde ?? '').trim().replace(/^"|"$/g, '').replace(/^~(?=[\\/])/, homedir()), donde = hecho ? hecho.donde : existsSync(escrito) && escrito ? resolve(escrito) : direccionDe(escrito);
      if (a.que === 'boton' && !(donde && existsSync(donde))) return mal(di`Para esto hace falta la carpeta de tu web, donde están sus archivos.`);
      if (a.que === 'boton' && a.correo && !/^[^\s"<>@]+@[^\s"<>@]+$/.test(a.correo)) return mal(di`Ese correo no está bien escrito.`);
      if (a.que === 'fallo') { // lo que se pega se guarda aparte, para dárselo al que lo repite
        if (!llega) return mal(di`Pega el aviso, o elige el archivo.`);
        if (escrito && !donde) return mal(di`No encuentro «${escrito}». Escribe la dirección de una web, como mi-web.com, o la carpeta de un proyecto tuyo.`);
        if (!/^https:\/\/github\.com\/\S+$/.test(llega)) { try { leeAviso(llega); } catch (e) { return mal(e.message); } sobra = aparte('aviso'); await writeFile(join(sobra, 'aviso.txt'), llega); }
        empieza('fallo', { aviso: sobra ? join(sobra, 'aviso.txt') : llega, donde }, sobra ? leeAviso(llega).dice.split('\n')[0].slice(0, 120) || di`Algo no va` : llega, sobra); return da(estado());
      }
      if (!hecho && !donde && !(a.que === 'ensena' && !escrito)) return mal(escrito ? di`No encuentro «${escrito}». Escribe la dirección de una web, como mi-web.com, o la carpeta de un proyecto tuyo.` : di`Escribe primero qué web quieres.`);
      if (cola.some((t) => !t.acaba && t.que === a.que && t.nombre === (hecho?.nombre ?? donde))) return mal(di`Ya está en ello.`);
      empieza(a.que, { donde: donde ?? '', titulo: a.titulo, correo: a.correo, hecho, vueltas: [1, 2, 5].includes(Number(a.vueltas)) ? Number(a.vueltas) : 2, modelo: /^[\w.:/@+ -]{1,150}$/.test(a.modelo ?? '') ? a.modelo : '' }, hecho?.nombre ?? donde ?? '');
    } else if (ruta === '/para') { const t = cola.find((x) => x.n === a.n); if (t && !t.acaba) mata(t.h.pid); else if (t) cola.splice(cola.indexOf(t), 1); }
    else if (ruta === '/abre') { if (!hecho) return mal(di`Eso ya no está.`); abreFuera(a.que === 'pdf' ? join(hecho.carpeta, (await readdir(hecho.carpeta)).find((x) => x.endsWith('.pdf'))) : hecho.carpeta); }
    else if (ruta === '/quita') { if (!hecho) return mal(di`Eso ya no está.`); await mkdir(papelera, { recursive: true }); await rename(hecho.carpeta, join(papelera, hecho.id.replace('/', '-'))); lista = await hechos(suyo); } // no se borra: se aparta
    else return r.writeHead(404).end();
    return da(estado());
  });
  await new Promise((ok, no) => s.on('error', no).listen(puerto, '127.0.0.1', ok));
  return { url: `http://127.0.0.1:${s.address().port}/`, s, cola, cierra: () => { for (const t of cola) if (!t.acaba) mata(t.h.pid); s.close(); s.closeAllConnections(); } };
}

if (process.argv[1] && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) {
  const abre = (u) => { if (!process.argv.includes('--sin-abrir')) abreFuera(u); };
  try {
    const c = await casa();
    console.log(`\n${di`Testarudo está en ${c.url}`}\n${di`Para cerrarlo, cierra esta ventana o pulsa Ctrl+C.`}\n`);
    for (const x of ['SIGINT', 'SIGHUP', 'SIGTERM']) process.on(x, () => { c.cierra(); process.exit(); });
    abre(c.url);
  } catch (e) { if (e.code !== 'EADDRINUSE') throw e; console.log(di`Ya estaba abierto.`); abre(`http://127.0.0.1:${PUERTO}/`); }
}
