// El motor del Doble: contesta a lo que pida una app con los datos y las funciones que ha escrito la IA.
import { existsSync, readdirSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { basename, dirname, extname, join, resolve, sep } from 'node:path';
import vm from 'node:vm';
import { SOBRA } from './codigo.mjs';
import { urlDe } from './direcciones.mjs';

const base64 = (x) => Buffer.from(JSON.stringify(x)).toString('base64url'), carga = (t) => { try { return JSON.parse(Buffer.from(t.split('.')[1], 'base64url')); } catch { return {}; } };
const DIBUJO = (texto) => { const n = [...texto].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 360, 7); return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400"><rect width="400" height="400" fill="hsl(${n} 45% 38%)"/><text x="200" y="215" font-family="Segoe UI,sans-serif" font-size="44" font-weight="600" fill="#fff" text-anchor="middle">${texto.slice(0, 14).replace(/[<&]/g, '')}</text></svg>`; };

const ficha = (u) => [base64({ alg: 'none', typ: 'JWT' }), base64({ id: u.id, exp: 4102444800 }), 'doble'].join('.');

const IMAGEN = /\.(png|jpe?g|webp|avif|gif|svg)$/i, tipoDe = (f) => `image/${extname(f).slice(1).toLowerCase().replace('jpg', 'jpeg').replace('svg', 'svg+xml')}`, llano = (t) => t.normalize('NFD').replace(/[^\p{L}\p{N}]/gu, '').toLowerCase();
/** Las imágenes que hay en esa carpeta, por su nombre sin adornos: «EldenRing.jpeg» es eldenring. */
const imagenes = (d) => readdirSync(d, { withFileTypes: true }).filter((f) => !SOBRA.test(f.name)).flatMap((f) => (f.isDirectory() ? imagenes(join(d, f.name)) : IMAGEN.test(f.name) ? [[llano(basename(f.name, extname(f.name))), join(d, f.name)]] : []));

/** Pone en marcha un doble. `atiende` contesta a una petición de Node, o devuelve false si no es cosa suya. */
export function motor(doble) {
  const cajas = new Map(), subidas = new Map(), origenes = doble.bases.map((x) => new URL(x).origin), raiz = new URL(doble.bases[0]), prefijo = raiz.pathname.replace(/\/$/, ''), traduce = (t, mio) => origenes.reduce((s, o) => s.replaceAll(o, mio), t);
  // Cada navegador de Testarudo tiene los suyos (cabecera x-pasada), para empezar siempre igual. Los demás comparten unos.
  let adelanto = 0; // cuánto tiempo se hace como que ha pasado
  const monta = () => {
    const reloj = { va: 0 }, ahora = () => Date.now() + reloj.va, hace = (dias) => new Date(ahora() - dias * 864e5).toISOString(), caja = vm.createContext({ hace });
    caja.Date = new Proxy(vm.runInContext('Date', caja), { construct: (D, a, N) => Reflect.construct(D, a.length ? a : [ahora()], N), get: (D, k) => (k === 'now' ? ahora : D[k]) });
    const datos = vm.runInContext(`(${doble.datos}\n)`, caja); // vm no es una caja fuerte: aquí solo entra lo que ha escrito la IA de este PC
    for (const k of doble.suyos ?? []) for (const x of datos[k]) x.usuario_id = doble.ajeno ? -1 : (x.usuario_id ?? datos[doble.usuarios][0].id); // lo de prueba es del primer usuario; con `ajeno`, de otro
    let suelto = 1000;
    const util = { datos, hace, ahora: () => new Date(ahora()).toISOString(), id: (l) => { const suya = Array.isArray(l) ? l : datos[l]; return suya ? Math.max(0, ...suya.map((x) => x.id ?? 0)) + 1 : ++suelto; }, responde: (codigo, json) => ({ responde: codigo, json }), token: ficha };
    const rutas = doble.grupos.flatMap((g) => Object.entries(vm.runInContext(`(${g.codigo}\n)`, caja)(util)).map(([k, hace]) => { const [metodo, ruta] = k.trim().split(/\s+/); return { metodo, ruta, hace, codigo: g.codigo, forma: new RegExp(`^${ruta.replace(/[.*+?^$()|[\]\\]/g, '\\$&').replace(/\{(\w+)\}/g, '(?<$1>[^/]+)')}/?$`), fijas: ruta.split('/').filter((x) => x && !x.startsWith('{')).length }; })).sort((a, b) => b.fijas - a.fijas); // /productos/filtros antes que /productos/{id}
    return { datos, rutas, reloj };
  };
  const contesta = (quien, metodo, url, cabeceras, body) => {
    if (!cajas.has(quien)) { cajas.set(quien, monta()); if (cajas.size > 12) cajas.delete(cajas.keys().next().value); }
    const { datos, rutas, reloj } = cajas.get(quien), camino = url.pathname.slice(prefijo.length), r = rutas.find((x) => x.metodo === metodo && x.forma.test(camino));
    if (!r) return { responde: rutas.some((x) => x.forma.test(camino)) ? 405 : 404, json: { error: true, mensaje: `El doble no tiene ${metodo} ${camino}` }, falta: true };
    const suyo = carga((cabeceras.authorization ?? '').replace(/^Bearer /, '')).id, yo = suyo === undefined ? undefined : (datos[doble.usuarios] ?? []).find((u) => u.id === suyo);
    reloj.va = Number(cabeceras['x-adelanto'] ?? adelanto); // lo guardado se ha puesto antes, con la fecha de hoy
    try { const x = r.hace({ params: { ...r.forma.exec(camino).groups }, query: Object.fromEntries(url.searchParams), body, yo }); return x?.responde ? x : { responde: x === undefined ? 204 : 200, json: x }; }
    catch (e) { const l = r.codigo.split('\n')[/evalmachine\.<anonymous>:(\d+)/.exec(e.stack)?.[1] - 1]; return { responde: 500, json: { error: true, mensaje: 'Fallo del doble' }, error: `${e.name}: ${e.message}${l ? `, en «${l.trim().slice(0, 160)}»` : ''}`, ruta: `${r.metodo} ${r.ruta}` }; }
  };
  const fotos = new Map(doble.publico && existsSync(doble.publico) ? imagenes(dirname(doble.publico)) : []);
  const enPublico = (ruta) => { const f = doble.publico && resolve(doble.publico, `.${decodeURIComponent(ruta)}`); return f?.startsWith(doble.publico + sep) && existsSync(f) ? f : undefined; };
  const sinFoto = (k, x) => { if (x === null) return /imagen|foto|miniatura|portada|image|photo|picture|thumb|cover/i.test(k); const u = typeof x === 'string' && IMAGEN.test(x) && urlDe(x, raiz); if (!u) return false; return [raiz.origin, ...origenes].includes(u.origin) && !subidas.has(u.pathname) && !enPublico(u.pathname); };
  /** Al servidor de verdad las fotos se le cargan aparte. Donde falta una y en su proyecto hay otra que se llama como algo de ese objeto («EldenRing.jpeg» y «Elden Ring»), pone esa. */
  const conFotos = (json) => JSON.parse(JSON.stringify(json), (_, v) => {
    if (fotos.size && v && typeof v === 'object' && !Array.isArray(v)) for (const k of Object.keys(v)) if (sinFoto(k, v[k])) { const suya = Object.values(v).filter((x) => typeof x === 'string').map(llano).find((x) => fotos.has(x)); if (suya) v[k] = `${raiz.origin}/_fotos/${suya}${extname(fotos.get(suya))}`; }
    return v;
  });
  return {
    monta, contesta, traduce, ficha,
    /** Hace como que ha pasado ese tiempo (en milisegundos, desde hoy). Los navegadores lo dicen en cada petición, con la cabecera x-adelanto. */
    adelanta(ms) { adelanto = ms; },
    async atiende(q, r, mio) {
      const url = new URL(q.url, mio), de = q.headers.origin, permiso = de && /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(de) ? { 'access-control-allow-origin': de, 'access-control-allow-headers': q.headers['access-control-request-headers'] ?? '*', 'access-control-allow-methods': 'GET,POST,PUT,PATCH,DELETE' } : {};
      if (subidas.has(url.pathname)) { const { tipo, bytes } = subidas.get(url.pathname); r.writeHead(200, { 'content-type': tipo, ...permiso }).end(bytes); return true; }
      if (!url.pathname.startsWith(`${prefijo}/`)) {
        if (!IMAGEN.test(url.pathname)) return false;
        const f = url.pathname.startsWith('/_fotos/') ? fotos.get(basename(url.pathname, extname(url.pathname))) : enPublico(url.pathname), bytes = f && (await readFile(f).catch(() => null)); // las fotos del servidor, si están en este PC
        r.writeHead(200, { 'content-type': bytes ? tipoDe(f) : 'image/svg+xml', ...permiso }).end(bytes || DIBUJO(basename(url.pathname, extname(url.pathname)).replace(/[-_]/g, ' ')));
        return true;
      }
      if (q.method === 'OPTIONS') { r.writeHead(204, permiso).end(); return true; }
      const trozos = []; for await (const x of q) trozos.push(x);
      const crudo = Buffer.concat(trozos), tipo = q.headers['content-type'] ?? '';
      let body = {};
      if (tipo.startsWith('multipart/')) for (const [k, v] of await new Response(crudo, { headers: { 'content-type': tipo } }).formData()) {
        if (typeof v === 'string') { body[k] = v; continue; }
        const ruta = `/_subidas/${subidas.size + 1}${extname(v.name) || '.jpg'}`;
        subidas.set(ruta, { tipo: v.type || 'image/jpeg', bytes: Buffer.from(await v.arrayBuffer()) }); body[k] = { ruta, url: raiz.origin + ruta, nombre: v.name };
      } else if (crudo.length) try { body = JSON.parse(crudo); } catch { body = Object.fromEntries(new URLSearchParams(crudo.toString())); }
      const x = contesta(q.headers['x-pasada'] ?? '', q.method, url, q.headers, body);
      if (x.falta || x.error) console.warn(`   el doble: ${x.error ? `${x.ruta} → ${x.error}` : x.json.mensaje}`);
      r.writeHead(x.responde, { 'content-type': 'application/json', ...permiso }).end(x.json === undefined || x.responde === 204 ? '' : traduce(JSON.stringify(conFotos(x.json)), mio));
      return true;
    },
  };
}
