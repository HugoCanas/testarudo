// Cada fallo se tiene que notar en la app rota y no en la sana: node comprobar.mjs
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname } from 'node:path';
import { FALLOS } from './fallos.mjs';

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
  const ctx = await nav.newContext({ viewport: { width: 1280, height: 800 }, locale: 'es-ES' }), p = await ctx.newPage();
  p.setDefaultTimeout(6000);
  try { await p.goto(`http://127.0.0.1:${servidor.address().port}/${carpeta}/${f.app}/`); return await f.visto(p); } catch (e) { return String(e).split('\n')[0]; } finally { await ctx.close(); }
};
const todo = await Promise.all(FALLOS.map(async (f) => [f, await mira(f, 'sanas'), await mira(f, 'rotas')]));
for (const [f, sana, rota] of todo) console.log(sana === false && rota === true ? '✔' : '✖', f.id, f.que, sana === false && rota === true ? '' : `| sana: ${sana} | rota: ${rota}`);
await nav.close(); servidor.close();
process.exitCode = todo.every(([, s, r]) => s === false && r === true) ? 0 : 1;
