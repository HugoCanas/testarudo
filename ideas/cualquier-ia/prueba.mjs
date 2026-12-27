// Antes: npm install --no-save @modelcontextprotocol/sdk
// ¿Puede usar Testarudo una IA que no sea Hermes? Con el cliente oficial de MCP, que es el que llevan las demás
import { Client } from '@modelcontextprotocol/sdk/client/index.js'; import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';
import { fileURLToPath } from 'node:url'; import { sirve } from '../../manos-web.mjs'; import { cuaderno, ofrece } from '../../testarudo.mjs';
const casa = await sirve(fileURLToPath(new URL('web', import.meta.url))), c = cuaderno(`http://127.0.0.1:${casa.address().port}/`); c.quedan = 20;
const s = await ofrece(c, () => {}, 0), t0 = Date.now(), ia = new Client({ name: 'otra-ia', version: '1' });
try {
  await ia.connect(new StreamableHTTPClientTransport(new URL(`http://127.0.0.1:${s.address().port}/mcp`))); console.log('conecta en', Date.now() - t0, 'ms');
  const { tools } = await ia.listTools(); console.log('herramientas:', tools.map((x) => `${x.name} (${Object.keys(x.inputSchema.properties).join(', ')})`).join(' · '));
  const r = await ia.callTool({ name: 'usar', arguments: { pasos: [{ accion: 'pulsa', en: 'Comprar' }], foto: true } }); console.log(r.content.map((x) => x.type === 'text' ? x.text.slice(0, 700) : `[${x.type} ${x.mimeType} ${Math.round(x.data.length / 1365)} KB]`).join('\n'));
} catch (e) { console.log('NO:', e.message.slice(0, 600)); } finally { await ia.close().catch(() => {}); s.close(); s.closeAllConnections(); casa.close(); casa.closeAllConnections(); process.exit(); }
