// `mcp-blood` abriendo webs: las herramientas mefio y avisa, habladas por MCP.
//   blood build testarudo.maletin.main -o salida/mcp-blood
//   node --test maletin/prueba.mjs          (como root o en un contenedor, TESTARUDO_SIN_CAJA=1)
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createInterface } from 'node:readline';
import { after, before, test } from 'node:test';
import { fileURLToPath } from 'node:url';

const PROGRAMA = fileURLToPath(new URL(`../salida/mcp-blood${process.platform === 'win32' ? '.exe' : ''}`, import.meta.url));
const raiz = mkdtempSync(join(tmpdir(), 'mcp-blood-'));
const web = createServer((q, r) => r.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }).end(q.url === '/zapas' ? '<title>Zapatillas</title><h1>Zapatillas Pico</h1><p style="font-size:30px">80,00 €</p>'
  : '<title>Correos</title><h1>Correos</h1><p>Su paquete está retenido. Pague 1,99 € para recibirlo.</p><label>Número de tarjeta <input autocomplete="cc-number"></label><label>CVV <input autocomplete="cc-csc"></label><button>Pagar</button>'));
let base, mcp, n = 0;
const espera = new Map();
const pide = (method, params) => new Promise((ok) => { n += 1; espera.set(n, ok); mcp.stdin.write(`${JSON.stringify({ jsonrpc: '2.0', id: n, method, params })}\n`); });
const usa = async (name, args) => (await pide('tools/call', { name, arguments: args })).result;
before(async () => {
  assert.ok(existsSync(PROGRAMA), `falta ${PROGRAMA}`);
  await new Promise((ok) => { web.listen(0, '127.0.0.1', ok); }); base = `http://127.0.0.1:${web.address().port}`;
  mcp = spawn(PROGRAMA, [], { env: { ...process.env, TESTARUDO_CARPETA: raiz, TESTARUDO_MIO: '', DISPLAY: '', WAYLAND_DISPLAY: '' }, stdio: ['pipe', 'pipe', 'inherit'] });
  createInterface({ input: mcp.stdout }).on('line', (l) => { const m = JSON.parse(l); espera.get(m.id)?.(m); });
  await pide('initialize', { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'prueba', version: '1' } });
  mcp.stdin.write(`${JSON.stringify({ jsonrpc: '2.0', method: 'notifications/initialized' })}\n`);
});
after(() => { mcp?.kill(); web.close(); web.closeAllConnections(); rmSync(raiz, { recursive: true, force: true }); });

test('mefio abre el enlace y avisa se queda pendiente', { timeout: 200000 }, async () => {
  const nombres = (await pide('tools/list', {})).result.tools.map((t) => t.name);
  assert.deepEqual(nombres.sort(), ['avisa', 'mefio', 'revisa', 'rutina']);
  const fio = await usa('mefio', { texto: `${base}/paga` });
  assert.match(fio.content[0].text, /tarjeta[\s\S]*La página con la foto: .*index\.html/i, JSON.stringify(fio));
  const aviso = await usa('avisa', { donde: `${base}/zapas`, cuando: 'baje de 50 €' });
  assert.match(aviso.content[0].text, /Ahora cuesta 80,00 €/, JSON.stringify(aviso));
  assert.match((await usa('avisa', {})).content[0].text, /Zapatillas Pico: baje de 50 €\. Lo último que vi: 80,00 €/);
});

test('revisa mira una web entera y dice dónde queda la página', { timeout: 200000 }, async () => {
  const r = await usa('revisa', { donde: `${base}/paga`, paginas: 1 });
  assert.ok(!r.isError, JSON.stringify(r));
  assert.match(r.content[0].text, /^(Hay \d+ cosas? rotas?|No he encontrado nada roto)\.[^]*La página con las fotos: .*index\.html\nMirado a las /);
});
