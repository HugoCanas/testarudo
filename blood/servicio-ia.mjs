// ¿La IA de este ordenador se encuentra y se usa igual desde Blood? Se abre aquí una IA de mentira (Ollama, LM Studio, llama.cpp…), por http y solo para esta máquina, y le hablan ../ia.mjs y ia-blood.
// Se compara lo que contestan y, letra a letra, todo lo que le han mandado.
//   blood build testarudo.ia.main -o salida/ia-blood
//   node servicio-ia.mjs
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { setTimeout as duerme } from 'node:timers/promises';
import { createInterface } from 'node:readline';
import { fileURLToPath } from 'node:url';
import { azar } from './azar.mjs';

for (const k of ['TESTARUDO_LLAVE', 'TESTARUDO_IA', 'TESTARUDO_MODELO']) delete process.env[k];
Object.assign(process.env, { TESTARUDO_IDIOMA: 'es', NO_PROXY: '*' });
const ia = await import('../ia.mjs'), dato = (n, si) => Number(process.argv.find((x) => x.startsWith(`--${n}=`))?.split('=')[1] ?? si);

const j = (x, estado = 200) => ({ estado, texto: JSON.stringify(x) });
const show = { grande: { capabilities: ['tools', 'vision', 'completion'], model_info: { 'q.context_length': 40000 } }, lento: { capabilities: ['completion'], model_info: { 'general.x': 1, 'l.context_length': 4096 } }, 'lo-dice-luego': { remote_host: 'http://uno.es:81', remote_model: 'x' } };
/** Lo que contesta cada servidor de mentira a cada cosa. `veces` cuenta las que se lo han pedido. */
const CLASES = {
  ollama: { '/api/tags': () => j({ models: [{ name: 'lento', size: 4e9 }, { name: 'nomic-embed', size: 1 }, { name: 'grande', size: 5e9 }, { name: 'raro' }, { name: 'de-fuera', size: 1, remote_host: 'https://ollama.com:443', remote_model: 'x' }, { name: 'otro-cloud' }, { name: 'sin-dibujo', remote_host: 'ollama.com:443' }, { name: 'lo-dice-luego' }] }), '/api/ps': () => j({ models: [{ name: 'lento' }] }), '/api/show': (c) => (show[c.model] ? j(show[c.model]) : j({ error: 'no' }, 404)) },
  ollamaVacio: { '/api/tags': () => j({ models: [] }), '/api/ps': () => j({}) },
  lmstudio: { '/api/v0/models': () => j({ data: [{ id: 'uno-9b', type: 'llm', state: 'loaded', capabilities: ['tool_use'], loaded_context_length: 5000, max_context_length: 90000 }, { id: 'dos', type: 'vlm', state: 'not-loaded' }, { id: 'x', type: 'embeddings' }, { id: 'whisper-1', type: 'llm' }] }) },
  llamacpp: { '/v1/models': () => j({ data: [{ id: 'Ñandú-8b' }] }), '/props': () => j({ modalities: { vision: true }, default_generation_settings: { n_ctx: 12345 } }) },
  soloModelos: { '/v1/models': () => j({ data: [{ id: 'a' }, { id: 'b-guard' }, { id: 'B' }] }) },
  cargando: { '/v1/models': (_, veces) => (veces < 2 ? { estado: 503, texto: 'Loading model' } : j({ data: [{ id: 'ya' }] })) },
  otraCosa: { '/api/tags': () => ({ estado: 200, texto: '<html>' }), '/v1/models': () => j({ data: 'no' }) },
  conLlave: { '/v1/models': (_, _v, llave) => (llave === 'Bearer secreta' ? j({ data: [{ id: 'de-pago' }] }) : j({ error: 'llave' }, 401)) },
};
/** Un servidor que apunta todo lo que le llega. */
async function mentira(rutas) {
  const vistas = [], veces = {};
  const s = createServer(async (q, r) => {
    let t = ''; q.setEncoding('utf8'); for await (const x of q) t += x;
    vistas.push([q.method, q.url, q.headers['content-type'], q.headers.authorization, t]); veces[q.url] = (veces[q.url] ?? 0) + 1;
    const c = await (rutas[q.url]?.(t && JSON.parse(t), veces[q.url], q.headers.authorization) ?? { estado: 404, texto: 'not found' }); r.writeHead(c.estado, { 'content-type': c.tipo ?? 'application/json' });
    if (!c.trozos) return r.end(c.texto);
    for (const x of c.trozos) { r.write(x); await duerme(5); }
    if (c.calla) return duerme(c.calla).then(() => r.end());
    r.end();
  });
  await new Promise((ok) => { s.listen(0, '127.0.0.1', ok); });
  const { port } = s.address(); return { vistas, puerto: port, url: `http://127.0.0.1:${port}/v1`, quita: () => { vistas.length = 0; for (const k in veces) delete veces[k]; }, cierra: () => new Promise((ok) => { s.close(ok); s.closeAllConnections(); }) };
}

/** Un ia-blood abierto, al que se le van dando órdenes. */
function abreBlood(env = {}, ...mas) {
  const p = spawn(fileURLToPath(new URL('salida/ia-blood', import.meta.url)), ['--ordenes', ...mas], { env: { ...process.env, ...env }, stdio: ['pipe', 'pipe', 'inherit'] }), esperan = [];
  createInterface({ input: p.stdout }).on('line', (l) => esperan.shift()(JSON.parse(l))); p.on('exit', (n) => { for (const x of esperan.splice(0)) x({ fallo: `ia-blood ha acabado con ${n}` }); });
  return { da: (o) => new Promise((ok) => { esperan.push(ok); p.stdin.write(`${JSON.stringify(o)}\n`); }), cierra: () => p.stdin.end() };
}

let van = 0; const mal = [];
/** Lo mismo a los dos, uno detrás de otro, contra el mismo servidor. El orden de las preguntas a Ollama no importa: JavaScript las hace todas a la vez. */
async function compara(nombre, servidores, enJs, orden, blood) {
  const mira = async (f) => { for (const s of servidores) s.quita(); const r = await f(); return JSON.stringify([r, servidores.map((s) => (s.enOrden ? [...s.vistas] : s.vistas.map((x) => JSON.stringify(x)).sort()))]); };
  const log = console.log; console.log = () => {}; let a; try { a = await mira(async () => { try { return JSON.parse(JSON.stringify({ r: await enJs() })); } catch (e) { return { fallo: e.message }; } }); } finally { console.log = log; }
  const b = await mira(() => blood.da(orden)); van++; if (a !== b) mal.push(`${nombre}\n      JavaScript ${a.slice(0, 1500)}\n      Blood      ${b.slice(0, 1500)}`);
}

const LLAVE = { TESTARUDO_LLAVE: 'secreta' }, b = abreBlood(), conLlave = abreBlood(LLAVE), casas = Object.fromEntries(await Promise.all(Object.entries(CLASES).map(async ([k, r]) => [k, await mentira(r)])));
try {
  const dos = Object.entries(casas).filter(([k]) => k !== 'cargando').map(([k, s]) => ({ nombre: `IA de ${k}`, url: s.url })), todos = Object.values(casas);
  await compara('las que hay', todos, () => ia.lasQueHay(dos), { haz: 'hay', conocidas: dos }, b);
  for (const [k, s] of Object.entries(casas)) {
    for (const o of [{ pedida: s.url }, { pedida: `127.0.0.1:${s.puerto}` }, { pedida: `${s.url}/` }, { pedida: `iade${k}` }, { suya: { url: s.url } }, { suya: { url: s.url, modelo: 'dos', piensa: true } }, { suya: { url: s.url }, modelo: 'B' }, { suya: { url: s.url }, modelo: 'otro-cloud' }, { pedida: s.url, modelo: 'NDÚ' }, { pedida: s.url, modelo: 'no-hay' }, { pedida: s.url, modelo: 'b' }, { pedida: s.url, modelo: '' }, { modelo: 'uno' }]) {
      const x = { suya: {}, ...o, conocidas: k === 'cargando' ? [] : dos };
      if (k === 'cargando' && !('pedida' in o && Object.keys(o).length === 1 && o.pedida === s.url)) continue; // cada una son dos segundos de espera
      await compara(`busca ${k} ${JSON.stringify(o)}`, todos, () => ia.buscaIA({ pedida: undefined, modelo: undefined, ...x, env: {} }), { haz: 'busca', ...x }, b);
      if (k === 'conLlave') await compara(`busca con llave ${JSON.stringify(o)}`, todos, () => ia.buscaIA({ pedida: undefined, modelo: undefined, ...x, env: LLAVE }), { haz: 'busca', ...x }, conLlave);
    }
  }
  await compara('nadie contesta', todos, () => ia.buscaIA({ pedida: 'http://127.0.0.1:9/v1', modelo: undefined, suya: {}, conocidas: [], env: {} }), { haz: 'busca', pedida: 'http://127.0.0.1:9/v1', suya: {}, conocidas: [] }, b);

  // Los turnos: los de casos/ia.mjs, pero por la red. El servidor se queja o contesta lo que trae cada uno, y se mira todo lo que le ha llegado
  const { casos } = await import('./casos/ia.mjs'); let quedan = []; const t = await mentira({ '/v1/chat/completions': () => quedan.shift() ?? { estado: 418, texto: 'se acabó' }, '/api/chat': () => quedan.shift() ?? { estado: 418, texto: 'se acabó' } }); t.enOrden = true;
  for (const [f, x, mensajes, mas, contesta] of casos(azar(dato('semilla', 1)), dato('casos', 1500))) {
    if (f !== 'turno' || contesta.some((r) => r.texto === '<html>' && r.estado === 200)) continue; // lo que no es JSON ya se cuenta en casos/ia.mjs
    const ya = { ...x, url: t.url, llave: van % 3 ? undefined : 'mía'.replace('í', 'i'), memoria: 8192 }; delete ya.sinManos; delete ya.sinOjos; delete ya.quita; const { tope, suelta, ...resto } = mas;
    const pon = (g) => (...a) => { quedan = [...contesta]; return g(...a); };
    await compara(`turno ${JSON.stringify(contesta).slice(0, 200)}`, [t], pon(() => ia.turno({ ...ya }, mensajes, resto)), { haz: 'turno', ia: ya, mensajes, ...resto }, { da: pon((o) => b.da(o)) });
  }
  // Y lo que llega según se escribe: entero, cortado, con queja, cargando el modelo o parado a media respuesta
  const sse = (...l) => ({ estado: 200, tipo: 'text/event-stream', trozos: l.map((x) => (typeof x === 'string' ? x : `data: ${JSON.stringify(x)}\n\n`)) }), di = (content, mas) => ({ choices: [{ delta: { content }, ...mas }] });
  const lineas = (...l) => ({ estado: 200, tipo: 'application/x-ndjson', trozos: l.map((x) => `${JSON.stringify(x)}\n`) }), dice = (content, mas) => ({ message: { role: 'assistant', content }, done: false, ...mas });
  const entero = sse(di('<think>a ver'), di('</think>Ho'), di('la ñ 😀'), { choices: [], usage: { prompt_tokens: 7, completion_tokens: 3 }, timings: { prompt_ms: 2, predicted_ms: 4 } }, di('', { finish_reason: 'stop' }), 'data: [DONE]\n\n');
  const pide = sse({ choices: [{ delta: { tool_calls: [{ index: 0, id: 'c1', function: { name: 'usa', arguments: '{"a":' } }] } }] }, { choices: [{ delta: { tool_calls: [{ index: 0, function: { arguments: '1}' } }] }, finish_reason: 'tool_calls' }] }, 'data: [DONE]\n\n');
  const partido = { ...entero, trozos: entero.trozos.join('').match(/[\s\S]{1,7}/gu) };
  const LLEGAN = { entero: [entero], partido: [partido], pide: [pide], aMedias: [sse(di('Ho'))], conError: [sse(di('Ho'), 'error: {"code": 500, "message": "se ha roto"}\n\n')], quejaDeStream: [{ estado: 400, texto: '{"error":"stream is not supported"}' }, { estado: 200, texto: '{"choices":[{"message":{"content":"vale"}}]}' }], cargando: [{ estado: 503, texto: '{"error":"Loading model"}' }, entero], parado: [{ ...sse(di('Ho')), calla: 2500 }] };
  const OLLAMA = { entero: [lineas(dice('Ho'), dice('la'), dice('', { done: true, done_reason: 'stop', prompt_eval_count: 5, eval_count: 2, prompt_eval_duration: 3e6, eval_duration: 4e6 }))], aMedias: [lineas(dice('Ho'))] };
  const t2 = await mentira({ '/v1/chat/completions': () => quedan.shift() ?? { estado: 418, texto: 'se acabó' }, '/api/chat': () => quedan.shift() ?? { estado: 418, texto: 'se acabó' } }); t2.enOrden = true;
  const deprisa = abreBlood({}, '--cortas'), esperas = { primera: 1000, entre: 1000, carga: 5000, reintenta: 50 }, mensajes = [{ role: 'user', content: 'hola' }];
  for (const [ollama, casosDe] of [[false, LLEGAN], [true, OLLAMA]]) for (const [nombre, contesta] of Object.entries(casosDe)) {
    const ya = { url: t2.url, nombre: 'X', modelo: 'q', casa: true, ollama, memoria: 8192 };
    const pon = (g) => (...a) => { quedan = [...contesta]; return g(...a); };
    await compara(`${ollama ? 'ollama ' : ''}${nombre}`, [t2], pon(() => ia.turno({ ...ya, esperas }, mensajes, {})), { haz: 'turno', ia: ya, mensajes }, { da: pon((o) => deprisa.da(o)) });
  }
  deprisa.cierra(); await t2.cierra();
  await t.cierra();
} finally { b.cierra(); conLlave.cierra(); for (const s of Object.values(casas)) await s.cierra(); }
for (const x of mal.slice(0, 8)) console.log(`  ${x}`);
console.log(`${mal.length ? 'MAL ' : 'bien'} servicio-ia: ${van} comparaciones por la red, ${mal.length} distintas`); process.exitCode = mal.length ? 1 : 0;
