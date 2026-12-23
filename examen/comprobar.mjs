// Cada fallo se tiene que notar en su copia, y en la que junta los que tocan, y no en la sana: node comprobar.mjs [apps]
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname } from 'node:path';
import { FALLOS, PUESTOS } from './fallos.mjs';

const { chromium } = createRequire('D:/IA/agentes/navegador/package.json')('playwright');
const TIPOS = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml' };
const servidor = createServer(async (q, r) => {
  const ruta = q.url.split('?')[0].replace(/\/$/, '/index.html');
  const cuerpo = await readFile(new URL(`.${ruta}`, import.meta.url)).catch(() => null);
  r.writeHead(cuerpo ? 200 : 404, { 'content-type': TIPOS[extname(ruta)] ?? 'application/octet-stream' }).end(cuerpo);
}).listen(0, '127.0.0.1');
await new Promise((ok) => servidor.once('listening', ok));
const nav = await chromium.launch();
const mira = async (f, carpeta) => {
  const ctx = await nav.newContext({ viewport: { width: 1280, height: 800 }, locale: 'es-ES', reducedMotion: 'reduce' }), p = await ctx.newPage();
  p.setDefaultTimeout(6000);
  try { await p.goto(`http://127.0.0.1:${servidor.address().port}/${carpeta}/`); return await f.visto(p); } catch (e) { return String(e).split('\n')[0]; } finally { await ctx.close(); }
};
const apps = process.argv.slice(2), suyos = FALLOS.filter((f) => !apps.length || apps.includes(f.app)), sale = {};
const cola = suyos.flatMap((f) => [[f, 'sana', `sanas/${f.app}`], [f, 'suelta', `sueltas/${f.id}`], ...(PUESTOS.includes(f) ? [[f, 'rota', `rotas/${f.app}`]] : [])]);
await Promise.all(Array.from({ length: 8 }, async () => { for (let x; (x = cola.shift());) (sale[x[0].id] ??= {})[x[1]] = await mira(x[0], x[2]); }));
const bien = ({ sana, suelta, rota = true }) => sana === false && suelta === true && rota === true;
for (const f of suyos) console.log(bien(sale[f.id]) ? '✔' : '✖', f.id, PUESTOS.includes(f) ? '(puesto)' : '', f.que, bien(sale[f.id]) ? '' : JSON.stringify(sale[f.id]));
await nav.close(); servidor.close();
process.exitCode = suyos.every((f) => bien(sale[f.id])) ? 0 : 1;
