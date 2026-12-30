// Por aquí sale a Internet el navegador que abre lo que no es de fiar. Un nombre de fuera puede llevar a tu router («tienda-rara.top» → 192.168.1.1), y eso no se ve en la dirección: hay que buscarlo.
// Se busca aquí, se mira que no sea de casa y se llega a esa misma dirección. El navegador no busca ninguna, así que no sirve de nada que la segunda vez contesten otra cosa. Vale igual para las redirecciones y para lo que la página pide por su cuenta.
import { execFile } from 'node:child_process';
import { lookup } from 'node:dns/promises';
import { createServer, request } from 'node:http';
import { request as conTLS } from 'node:https';
import { BlockList, connect, isIP } from 'node:net';
import { PASO } from './ajustes.mjs';
import { urlDe } from './direcciones.mjs';
import { esDentro } from './enganos.mjs';

const lista = (...l) => { const b = new BlockList(); for (const x of l) { const [ip, n] = x.split('/'); b.addSubnet(ip, Number(n), ip.includes(':') ? 'ipv6' : 'ipv4'); } return b; };
const NADA = lista('0.0.0.0/8', '::/128'), PROPIA = lista('127.0.0.0/8', '::1/128'), CASA = lista('10.0.0.0/8', '100.64.0.0/10', '169.254.0.0/16', '172.16.0.0/12', '192.0.0.0/24', '192.168.0.0/16', '224.0.0.0/4', '240.0.0.0/4', 'fc00::/7', 'fe80::/10', 'fec0::/10', 'ff00::/8'), CON_OTRA_DENTRO = [[lista('64:ff9b::/96'), 6], [lista('2002::/16'), 1]]; // las que llevan una dirección de las de cuatro números dentro, y en qué trozo empieza
/** Los ocho trozos de una dirección de las nuevas: «64:ff9b::c0a8:101». */
const trozos = (ip) => { const [a, b] = new URL(`http://[${ip}]`).hostname.slice(1, -1).split('::').map((x) => x.split(':').filter(Boolean)); return (b ? [...a, ...Array(8 - a.length - b.length).fill('0'), ...b] : a).map((x) => parseInt(x, 16)); };
/** De quién es esa dirección de números: 'casa', de un aparato de la red; 'propia', de este ordenador; 'nada', la que dan los filtros de anuncios para que no se llegue. Si es de Internet, nada. */
export function deQuien(ip) {
  const x = ip.replace(/^\[|\]$|%.*$/g, ''), v = isIP(x); if (!v) return undefined; const t = v === 6 ? 'ipv6' : 'ipv4', es = (l) => l.check(x, t); // una ::ffff:192.168.1.1 la entiende como 192.168.1.1
  const [, en] = (v === 6 && CON_OTRA_DENTRO.find(([l]) => es(l))) || []; if (en) { const h = trozos(x).slice(en, en + 2); return deQuien(h.flatMap((n) => [n >> 8, n & 255]).join('.')); }
  return es(NADA) ? 'nada' : es(PROPIA) ? 'propia' : es(CASA) ? 'casa' : undefined;
}

const COMO = { win32: [['reg', ['query', 'HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Internet Settings']], /ProxyEnable\s+REG_DWORD\s+0x0*1\b|AutoConfigURL\s+REG_SZ\s+\S/i], darwin: [['scutil', ['--proxy']], /(HTTPEnable|HTTPSEnable|SOCKSEnable|ProxyAutoConfigEnable|ProxyAutoDiscoveryEnable) : 1/], linux: [['gsettings', ['get', 'org.gnome.system.proxy', 'mode']], /manual|auto/] };
/** Si el ordenador está puesto para salir a Internet a través de otro. El navegador lo sabe usar, y nosotros no: las direcciones las busca ese otro. */
export const porOtro = (sistema = process.platform, corre = (que, con) => new Promise((ok) => { execFile(que, con, { windowsHide: true, timeout: 4000 }, (e, t) => ok(e ? '' : t)); })) => { const [orden, hay] = COMO[sistema] ?? COMO.linux; return corre(...orden).then((t) => hay.test(t)); };

/** Llama a esas direcciones y a ninguna otra: el nombre ya no se vuelve a buscar. Si la primera no contesta, prueba con la siguiente. */
export const llegaA = ({ ips, puerto }) => connect({ host: 'x', port: puerto, autoSelectFamily: true, autoSelectFamilyAttemptTimeout: 2000, lookup: (_, o, ok) => { const l = ips.map((address) => ({ address, family: isIP(address) })); if (o.all) ok(null, l); else ok(null, l[0].address, l[0].family); } });
const buscaDe = async (nombre) => (await lookup(nombre, { all: true })).map((x) => x.address);
/**
 * Abre la aduana. `que(nombre)` dice por qué no se ha dejado llegar a un sitio: { que: 'casa' | 'propia' | 'nada' | 'noExiste' | 'noContesta', ip }.
 * `paso` es por dónde se sale en algunas empresas: entonces busca él las direcciones. Aquí se miran también, pero si aquí no salen hay que creerle, y `aCiegas` lo dice.
 * Si el ordenador sale por otro que no sabemos usar, o si aquí no se encuentra nada, no hay `url`: el navegador sale como siempre, y solo se mira cada nombre antes de pedirlo (`mira`).
 */
export async function aduana({ paso = PASO, busca = buscaDe, delSistema = porOtro, llega = llegaA } = {}) {
  const sabe = new Map(), a = { aCiegas: false, que: (nombre) => sabe.get(nombre), cierra: async () => {} };
  /** Las direcciones de ese nombre, si se puede ir. Con que una sola sea de casa ya no se va: podría tocar esa. */
  const mira = async (nombre) => {
    const no = (que, ip) => { sabe.set(nombre, { que, ip }); return undefined; }; let ips; if (isIP(nombre.replace(/^\[|\]$/g, ''))) ips = [nombre.replace(/^\[|\]$/g, '')]; else if (esDentro(nombre)) return no('casa');
    try { ips ??= await busca(nombre); } catch { ips = []; } if (!ips.length) { if (paso || !a.url) { a.aCiegas = true; return []; } return no('noExiste'); }
    const mala = ips.find(deQuien); if (mala) return no(deQuien(mala), mala); if (sabe.get(nombre)?.que !== 'casa') sabe.delete(nombre); return ips; // si una vez ha llevado a casa, se cuenta aunque luego ya no
  };
  a.mira = async (nombre) => !!(await mira(nombre));
  if (!paso && ((await delSistema()) || !(await busca('example.com').then((l) => l.length, () => 0)))) { a.aCiegas = true; return a; }
  const p = paso && new URL(paso), pideA = p?.protocol === 'https:' ? conTLS : request, llave = p?.username && { 'proxy-authorization': `Basic ${Buffer.from(`${decodeURIComponent(p.username)}:${decodeURIComponent(p.password)}`).toString('base64')}` }, alPaso = p && { host: p.hostname.replace(/^\[|\]$/g, ''), port: p.port || (p.protocol === 'https:' ? 443 : 80), agent: false };
  const abiertos = new Set(), guarda = (x) => { abiertos.add(x); x.on('error', () => x.destroy()).on('close', () => abiertos.delete(x)); return x; }, mal = (nombre) => { if (!sabe.has(nombre)) sabe.set(nombre, { que: 'noContesta' }); };
  const s = createServer(async (q, r) => { // lo que va sin proteger: http
    r.on('error', () => {}); const u = urlDe(q.url); if (!u || u.protocol !== 'http:') return r.writeHead(400).end(); const ips = await mira(u.hostname); if (!ips) return q.socket.destroy(); const cabeceras = { ...q.headers, connection: 'close' }; delete cabeceras['proxy-connection']; delete cabeceras['proxy-authorization'];
    let va; try { va = (p ? pideA : request)({ ...(p ? { ...alPaso, path: u.href } : { path: u.pathname + u.search, createConnection: () => guarda(llega({ ips, puerto: Number(u.port) || 80, nombre: u.hostname })) }), method: q.method, headers: { ...cabeceras, ...(p && llave) } }, (de) => { const suyas = { ...de.headers }; delete suyas.connection; delete suyas['transfer-encoding']; try { r.writeHead(de.statusCode, suyas); } catch { q.socket.destroy(); return; } de.on('error', () => r.destroy()).pipe(r); }); } catch { return q.socket.destroy(); } // un servidor raro no lo cierra
    va.on('error', () => { mal(u.hostname); q.socket.destroy(); }); r.on('close', () => va.destroy()); return q.pipe(va);
  }).on('connection', guarda).on('clientError', (_, x) => x.destroy());
  s.on('connect', async (q, cliente, antes) => { // lo demás va cerrado de punta a punta: aquí solo se ve a quién se llama
    guarda(cliente); const [, nombre, puerto] = /^(\[[^\]]+\]|[^:]+):(\d+)$/.exec(q.url) ?? [], ips = nombre && (await mira(nombre)); if (!ips) return cliente.end('HTTP/1.1 403 Forbidden\r\n\r\n');
    const une = (otro, resto) => { cliente.write('HTTP/1.1 200 OK\r\n\r\n'); if (resto?.length) cliente.write(resto); if (antes.length) otro.write(antes); otro.pipe(cliente).pipe(otro); cliente.on('close', () => otro.destroy()); otro.on('close', () => cliente.destroy()); }, no = () => { mal(nombre); cliente.end('HTTP/1.1 502 Bad Gateway\r\n\r\n'); };
    if (p) return pideA({ ...alPaso, method: 'CONNECT', path: q.url, headers: { host: q.url, ...llave } }).on('connect', (r, otro, resto) => { guarda(otro); if (r.statusCode === 200) une(otro, resto); else { otro.destroy(); no(); } }).on('response', (r) => { r.resume(); no(); }).on('error', no).end();
    const otro = guarda(llega({ ips, puerto: Number(puerto), nombre })); let hecho; otro.once('connect', () => { hecho = true; une(otro); }); return otro.once('error', () => { if (!hecho) no(); });
  });
  await new Promise((ok, no) => { s.on('error', no).listen(0, '127.0.0.1', ok); }); a.url = `http://127.0.0.1:${s.address().port}`;
  a.cierra = async () => { for (const x of abiertos) x.destroy(); await new Promise((ok) => { s.close(ok); s.closeAllConnections(); }); }; return a;
}
