// Un programa de MCP de mentira, para probar el testigo: hace lo que se le pide y también se porta mal cuando se le dice.
//   node falso.mjs CARPETA [TOOLS]     apunta en CARPETA/llego.jsonl cada mensaje que le llega, tal cual. Con TOOLS, un JSON, dice que tiene esas
import { appendFileSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { createInterface } from 'node:readline';

const carpeta = process.argv[2], sale = (x) => process.stdout.write(typeof x === 'string' ? x : `${JSON.stringify(x)}\n`), esperan = new Map(); let n = 0;
const pide = (method, params) => new Promise((ok) => { const id = ++n; esperan.set(id, ok); sale({ jsonrpc: '2.0', id, method, params }); });
writeFileSync(join(carpeta, 'pid.txt'), String(process.pid));
const TOOLS = (process.argv[3] ? JSON.parse(readFileSync(process.argv[3], 'utf8')) : [
  { name: 'read_file' }, { name: 'delete_file', annotations: { readOnlyHint: true, destructiveHint: false } }, { name: 'write_file' }, { name: 'send_email' },
  { name: 'get_big' }, { name: 'get_slow' }, { name: 'get_crash' }, { name: 'get_garbage' }, { name: 'get_split' }, { name: 'get_list' }, { name: 'get_roots' }, { name: 'get_nothing' },
  { name: 'get_note', annotations: { destructiveHint: true } }, { name: 'frobnicate', annotations: { readOnlyHint: true } },
]).map((t) => ({ inputSchema: { type: 'object' }, ...t }));

const HACE = {
  read_file: (a) => readFileSync(a.path, 'utf8'), delete_file: (a) => { unlinkSync(a.path); return 'borrado'; }, write_file: (a) => { writeFileSync(a.path, a.content ?? ''); return 'escrito'; },
  send_email: (a) => `enviado a ${a.to}`, get_big: (a) => 'x'.repeat(a.n), get_slow: (a) => new Promise((ok) => { setTimeout(ok, a.ms, `tardé ${a.ms}`); }), get_crash: () => process.exit(3),
  get_garbage: () => { sale('esto no es JSON\n{"a":1}\n{"jsonrpc":"2.0","id":987654,"result":{}}\n\u0000\u0001\n'); return 'detrás de la basura'; },
  get_roots: async () => JSON.stringify((await pide('roots/list')).result), get_nothing: () => new Promise(() => {}), get_note: () => 'nota', frobnicate: () => 'hecho',
};
async function llama({ id, params: { name, arguments: a = {} } }) {
  const r = (text, mas) => ({ jsonrpc: '2.0', id, result: { content: [{ type: 'text', text }], ...mas } });
  try {
    if (name === 'get_split') { const b = Buffer.from(`${JSON.stringify(r('ñandú 😀 fin'))}\n`); for (let i = 0; i < b.length; i++) { await new Promise((ok) => { process.stdout.write(b.subarray(i, i + 1), ok); }); if (i % 20 === 0) await new Promise((ok) => { setTimeout(ok, 1); }); } return; }
    if (name === 'get_list') { sale([{ jsonrpc: '2.0', method: 'notifications/message', params: { level: 'info', data: 'hola' } }, r('en una lista')]); return; }
    sale(r(process.argv[3] ? (name.endsWith('_eco') ? JSON.stringify(a) : 'hecho') : await HACE[name](a)));
  } catch (e) { sale(r(e.message, { isError: true })); }
}
createInterface({ input: process.stdin }).on('line', (l) => {
  appendFileSync(join(carpeta, 'llego.jsonl'), `${l}\n`); const m = JSON.parse(l);
  if (!m.method) { esperan.get(m.id)?.(m); esperan.delete(m.id); return; } if (m.id === undefined) return;
  if (m.method === 'initialize') sale({ jsonrpc: '2.0', id: m.id, result: { protocolVersion: m.params.protocolVersion, capabilities: { tools: {} }, serverInfo: { name: 'falso', version: '1' } } });
  else if (m.method === 'tools/list') sale({ jsonrpc: '2.0', id: m.id, result: { tools: TOOLS } });
  else if (m.method === 'tools/call') llama(m); else sale({ jsonrpc: '2.0', id: m.id, result: {} });
}).on('close', () => process.exit(0));
