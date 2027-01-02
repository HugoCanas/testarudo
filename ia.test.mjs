// node --test ia.test.mjs
import assert from 'node:assert/strict';
import { mkdir, mkdtemp, readFile, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { it } from 'node:test';

process.env.TESTARUDO_CARPETA = await mkdtemp(join(tmpdir(), 'ia-suyo-')); // lo que se apunte aquí no se mezcla con lo de verdad
const [{ buscaIA, dejaFoto, delTexto, elige, encarga, encoge, endereza, examina, flojo, fueraDe, leeJSON, pequena, prepara, turno }, { cuaderno, sesion }] = await Promise.all([import('./ia.mjs'), import('./testarudo.mjs')]);

/** Una IA de mentira. `contesta` recibe la ruta y lo que se le manda, y devuelve lo que diría. */
async function falsa(contesta) {
  const pedido = [], s = createServer(async (q, r) => { let t = ''; for await (const x of q) t += x; const b = t && JSON.parse(t); pedido.push([q.url, b]); const x = contesta(q.url, b); r.writeHead(x === undefined ? 404 : 200, { 'content-type': 'application/json' }).end(JSON.stringify(x ?? {})); });
  await new Promise((ok) => s.listen(0, '127.0.0.1', ok)); return { pedido, url: `http://127.0.0.1:${s.address().port}/v1`, cierra: () => { s.close(); s.closeAllConnections(); } };
}
const USAR = cuaderno('').herramientas[0].inputSchema;

it('lee con paciencia lo que escribe una IA pequeña', () => {
  for (const t of ['{"es":"raro"}', 'Aquí va:\n```json\n{"es":"raro"}\n```', '{"es":"raro",}']) assert.deepEqual(leeJSON(t), { es: 'raro' }, t); for (const t of ['no lo sé', '', undefined]) assert.equal(leeJSON(t), undefined);
  assert.deepEqual(flojo(`{'pasos': [{accion: "pulsa", "en": 'Sí, seguir',}, ], "foto": True, "n": 3`), { pasos: [{ accion: 'pulsa', en: 'Sí, seguir' }], foto: true, n: 3 });
  assert.deepEqual(flojo('{"a": "con \\"comillas\\" y \\u00f1", "b": '), { a: 'con "comillas" y ñ' }); assert.throws(() => flojo('hola'), /JSON/);
  const n = ['usar', 'apuntar'], quiere = [{ name: 'usar', arguments: { pasos: [{ accion: 'pulsa', en: 'Pagar' }] } }], j = JSON.stringify(quiere[0]);
  for (const t of [`Voy a pulsar.\n<tool_call>\n${j}\n</tool_call>`, `\`\`\`json\n${j}\n\`\`\``, `[TOOL_CALLS][${j}]`, `Ahora: {"name": "usar", "parameters": {"pasos": [{"accion": "pulsa", "en": "Pagar"}]}}`]) assert.deepEqual(delTexto(t, n), quiere, t);
  assert.deepEqual(delTexto('<tool_call>\n<function=usar>\n<parameter=pasos>\n[{"accion": "pulsa", "en": "Pagar"}]\n</parameter>\n<parameter=foto>\ntrue\n</parameter>\n</function>\n</tool_call>', n).map((x) => endereza(x.arguments, USAR)), [{ pasos: [{ accion: 'pulsa', en: 'Pagar' }], foto: true }]);
  assert.deepEqual([delTexto('He usado la web y va bien. FIN', n), delTexto(j.replace('usar', 'otra'), n)], [[], []]);
  for (const x of [{ pasos: '[{"accion":"escribe","en":"Correo","texto":"a@b.es"}]' }, { pasos: { action: 'fill', target: 'Correo', value: 'a@b.es' } }, '{"pasos":[{"accion":"escribe","en":"Correo","texto":"a@b.es"}]}', { accion: 'escribe', en: 'Correo', texto: 'a@b.es' }, { pasos: ['escribe "a@b.es" en Correo'] }]) assert.deepEqual(endereza(x, USAR), { pasos: [{ accion: 'escribe', en: 'Correo', texto: 'a@b.es' }] }, JSON.stringify(x));
  assert.deepEqual(endereza({ pasos: ['pulsa «Pagar»', 'tecla Enter'], desde: '2', foto: 'false', raro: 1 }, USAR), { pasos: [{ accion: 'pulsa', en: 'Pagar' }, { accion: 'tecla', texto: 'Enter' }], desde: 2, foto: false }); assert.deepEqual(endereza(null, USAR), {});
  assert.deepEqual(endereza({ pasos: ['{"action":"click","target":"Pagar"}'] }, USAR), { pasos: [{ accion: 'pulsa', en: 'Pagar' }] }, 'un paso escrito como JSON');
  // Un dato con lo que haga falta dentro, como «valores», también puede llegar escrito
  const AVISA = { type: 'object', properties: { valores: { type: 'object' } } }; for (const v of [{ cuando: 'jueves' }, '{"cuando":"jueves"}', " {'cuando': 'jueves',}"]) assert.deepEqual(endereza({ valores: v }, AVISA), { valores: { cuando: 'jueves' } }, JSON.stringify(v)); for (const v of ['el jueves', '["jueves"]', ['jueves'], 3]) assert.deepEqual(endereza({ valores: v }, AVISA), {}, JSON.stringify(v));
});

it('sabe cuáles son pequeñas y hay que llevarlas de la mano', () => {
  for (const modelo of ['qwen3.5:4b', 'q4b/Qwen3.5-4B-Q4_K_M.gguf', 'gemma3n:e4b', 'llama3.2:1b-instruct', 'smollm2:1.7b', 'qwen3.5:9b']) assert.ok(pequena({ modelo, casa: true }), modelo);
  for (const modelo of ['llama3.3:70b', 'qwen3-30b-a3b', 'gemma3:27b', 'gpt-oss:20b', 'la-mia']) assert.ok(!pequena({ modelo, casa: true }), modelo);
  assert.deepEqual([pequena({ modelo: 'la-mia', pesa: 3e9, casa: true }), pequena({ modelo: 'la-mia', pesa: 2e10, casa: true }), pequena({ modelo: 'otra-8b', casa: false })], [true, false, false]);
});

it('encuentra la IA que haya, elige la que mejor vale y no guarda ninguna llave', async () => {
  const o = await falsa((u, b) => (u === '/api/tags' ? { models: [{ name: 'grande:70b', size: 9e12 }, { name: 'charla:4b', size: 3e9 }, { name: 'buena:8b', size: 5e9 }, { name: 'nomic-embed-text', size: 3e8 }] } : u === '/api/ps' ? { models: [] } : u === '/api/show' ? { capabilities: b.model === 'charla:4b' ? ['completion'] : ['completion', 'tools', 'vision'], model_info: { 'x.context_length': 262144 } } : undefined)), nada = { nombre: 'LM Studio', url: 'http://127.0.0.1:9/v1' }, env = { OPENAI_API_KEY: 'x' };
  try {
    const conocidas = [{ nombre: 'Ollama', url: o.url }, nada], ia = await buscaIA({ suya: {}, conocidas, env });
    assert.deepEqual([ia.modelo, ia.nombre, ia.ollama, ia.manos, ia.ojos, ia.llave], ['buena:8b', 'Ollama', true, true, true, undefined]); assert.ok([16384, 32768].includes(ia.memoria), 'con los 4.096 de siempre se olvidaría del encargo');
    assert.equal((await buscaIA({ suya: { url: o.url, modelo: 'charla:4b' }, conocidas, env })).modelo, 'charla:4b', 'manda lo que eligió la persona'); assert.equal((await buscaIA({ modelo: 'grande', suya: {}, conocidas, env })).modelo, 'grande:70b'); assert.equal((await buscaIA({ pedida: 'ollama', suya: {}, conocidas, env })).modelo, 'buena:8b');
    await assert.rejects(buscaIA({ modelo: 'otra', suya: {}, conocidas, env }), /No tienes «otra». Hay: grande:70b/); await assert.rejects(buscaIA({ pedida: '127.0.0.1:9', suya: {}, conocidas, env }), /no contesta ninguna IA/); assert.equal(await buscaIA({ suya: {}, conocidas: [nada], env }), undefined);
    assert.equal((await buscaIA({ suya: { url: 'http://127.0.0.1:9/v1', modelo: 'x' }, conocidas, env })).modelo, 'buena:8b', 'si la que eligió está apagada, vale otra');
  } finally { o.cierra(); }
  assert.equal(elige([{ id: 'a', manos: true, pesa: 5 }, { id: 'b', manos: true, pesa: 9 }, { id: 'c', pesa: 99 }], 50).id, 'b'); assert.equal(elige([{ id: 'a', manos: true, pesa: 90 }, { id: 'b', manos: true, pesa: 60 }], 50).id, 'b', 'si no cabe ninguna, la que menos ocupe'); assert.equal(elige([{ id: 'a', manos: true, pesa: 9 }, { id: 'b', manos: true, pesa: 5, encendido: true }], 50).id, 'b');
  assert.deepEqual([prepara({ url: 'https://api.openai.com/v1' }).memoria, prepara({ url: 'http://localhost:1234/v1', cabe: 4096 }).memoria], [100000, 4096]);
});

it('prueba una web entera con una IA cualquiera, sin Hermes, y sale el fallo demostrado', async () => {
  const d = await mkdtemp(join(tmpdir(), 'ia-')), web = join(d, 'cuenta'); await mkdir(web);
  await writeFile(join(web, 'index.html'), '<!doctype html><html lang="es"><meta charset="utf-8"><title>Cuenta</title><h1>Contador</h1><p>Cada vez que pulses Más, sube uno.</p><button onclick="n.textContent = +n.textContent + 2">Más</button> <output id="n">0</output></html>');
  const guion = [
    { tool_calls: [{ function: { name: 'usar', arguments: { pasos: [], foto: true } } }] },
    { content: '<think>Tiene que subir uno</think><tool_call>{"name": "usar", "arguments": {"pasos": [{"accion": "pulsa", "en": "Más"}]}}</tool_call>' }, // lo escribe en vez de pedirlo
    { tool_calls: [{ function: { name: 'mcp__testarudo__apuntar', arguments: { titulo: 'Sube de dos en dos', pasada: '2', paso: 1, promesa: 'Cada vez que pulses Más, sube uno.', esperado: 'Pone 1', obtenido: 'Pone 2' } } }] },
    { content: 'Creo que ya está.' }, { content: 'FIN' }];
  let van = 0; const ia = await falsa((u) => (u === '/api/chat' ? { message: { role: 'assistant', content: '', ...guion[Math.min(van++, guion.length - 1)] }, done_reason: 'stop', prompt_eval_count: 900, eval_count: 40, prompt_eval_duration: 2e9, eval_duration: 1e9 } : undefined));
  try {
    const suya = prepara({ url: ia.url, nombre: 'Ollama', modelo: 'buena:8b', ollama: true, ojos: true }), dice = [], s = await sesion(web, 1, (x) => dice.push(x), { guiada: false, sesiones: join(d, 'sesiones'), quien: { quien: 'buena:8b, con Ollama', ia: suya } }); s.cierra();
    assert.deepEqual(s.c.fallos.map((f) => f.titulo), ['Sube de dos en dos'], dice.join('\n')); assert.deepEqual([s.hechas, s.corte, s.quien, s.tiempos[0].modelo], [1, '', 'buena:8b, con Ollama', 'buena:8b']); assert.equal(Math.round(s.tiempos[0].leyendo / 1000), 10);
    const chats = ia.pedido.filter(([u]) => u === '/api/chat').map(([, b]) => b); assert.equal(chats.length, 5); assert.ok(chats[0].options.num_ctx >= 16384); assert.deepEqual(chats[0].tools.map((t) => t.function.name), ['usar', 'apuntar']);
    const ultima = chats.at(-1).messages; assert.deepEqual(ultima.map((m) => m.role), ['system', 'user', 'assistant', 'tool', 'user', 'assistant', 'tool', 'assistant', 'tool', 'assistant', 'user']); assert.ok(!ultima[1].content.includes('mcp__')); assert.equal(ultima[3].tool_name, 'usar'); assert.match(ultima[4].images[0], /^(iVBOR|\/9j)/); assert.ok(!ultima[5].content.includes('Tiene que subir'), 'lo que piensa no se le vuelve a contar'); assert.match(ultima[6].content, /Pasada 2/); assert.match(ultima[8].content, /Se repite siempre: apuntado/);
    assert.match(await readFile(join(s.destino, 'ia-1.jsonl'), 'utf8'), /"type":"result"/);
  } finally { ia.cierra(); }
});

it('se entiende con las que no saben usar herramientas, no ven fotos o se quejan de algo', async () => {
  const herramientas = cuaderno('').herramientas, quejas = [[400, { error: { message: 'This model does not support tools' } }], [500, { error: { message: 'image input is not supported - hint: provide the mmproj' } }], [400, { error: { message: "Unrecognized request argument supplied: chat_template_kwargs" } }]], pide = [];
  const trae = async (u, b, { llave }) => { pide.push([b, llave]); const q = quejas.shift(); return q ? { estado: q[0], texto: JSON.stringify(q[1]) } : { estado: 200, texto: JSON.stringify({ choices: [{ finish_reason: 'stop', message: { content: '<tool_call>{"name":"usar","arguments":{"pasos":[{"accion":"recarga"}]}}</tool_call>' } }], usage: { prompt_tokens: 10, completion_tokens: 5 } }) }; };
  const ia = prepara({ url: 'http://localhost:1/v1', nombre: 'Otra', modelo: 'm', llave: 'secreta' }), r = await turno(ia, [{ role: 'system', content: 'Hola' }, { role: 'user', content: 'Mira', fotos: ['iVBORw0'] }, { role: 'tool', name: 'usar', id: 't0', content: 'Pasada 1' }], { herramientas, trae });
  assert.deepEqual(r.llama.map(({ name, arguments: a }) => [name, a]), [['usar', { pasos: [{ accion: 'recarga' }] }]]); const [u, llave] = pide.at(-1); assert.equal(llave, 'secreta'); assert.deepEqual([u.tools, u.chat_template_kwargs, u.messages.map((m) => m.role)], [undefined, undefined, ['system', 'user', 'user']]); assert.match(u.messages[0].content, /contesta solo con esto[^]*- usar: Abre la web/); assert.equal(u.messages[1].content, 'Mira', 'sin la foto'); assert.match(u.messages[2].content, /Resultado de usar:\nPasada 1/);
  await assert.rejects(turno({ ...ia, quita: [] }, [{ role: 'user', content: '' }], { trae: async () => ({ estado: 401, texto: '{}' }) }), /pide una llave/);
});

it('no se le olvida el encargo, y si se atasca lo deja', async () => {
  const m = [{ role: 'system', content: 'S' }, { role: 'user', content: 'EL ENCARGO' }, ...Array.from({ length: 20 }, (_, i) => [{ role: 'assistant', content: '', tool_calls: [{ id: `t${i}`, name: 'usar', arguments: {} }] }, { role: 'tool', id: `t${i}`, name: 'usar', content: `Pasada ${i + 1}. ${'x'.repeat(1500)}` }]).flat()], antes = m.length;
  assert.equal(encoge(m, 1e6), false); assert.equal(encoge(m, 12000, 'Llevas 20 pasadas'), true); assert.ok(m.length < antes); assert.equal(m[1].content, 'EL ENCARGO'); assert.equal(m[2].content, 'Llevas 20 pasadas'); assert.match(m.at(-1).content, /^Pasada 20\. x{1500}$/); assert.notEqual(m[3].role, 'tool', 'ningún resultado se queda sin su petición');
  const herramientas = cuaderno('').herramientas, igual = async () => ({ estado: 200, texto: JSON.stringify({ choices: [{ finish_reason: 'tool_calls', message: { content: null, tool_calls: [{ id: 'a', function: { name: 'usar', arguments: '{"pasos":[]}' } }] } }] }) }); let usos = 0;
  const r = await encarga(prepara({ url: 'http://localhost:1/v1', nombre: 'Otra', modelo: 'm' }), 'Prueba', 45, { herramientas, usa: async () => { usos++; return { texto: 'La pantalla' }; }, trae: igual }); assert.deepEqual([usos, r.corte], [6, '']); assert.match(r.medias, /repetía siempre lo mismo/);
  const muda = await encarga(prepara({ url: 'http://localhost:1/v1', nombre: 'Otra', modelo: 'm' }), 'Prueba', 45, { herramientas, usa: async () => ({ texto: '' }), trae: async () => ({ estado: 200, texto: JSON.stringify({ choices: [{ finish_reason: 'stop', message: { content: 'Claro, dime qué web.' } }] }) }) }); assert.match(muda.corte, /no usa las herramientas/);
  const e = await examina(prepara({ url: 'http://localhost:1/v1', nombre: 'Otra', modelo: 'm' }), { foto: Buffer.from('x'), trae: async (u, b) => ({ estado: 200, texto: JSON.stringify({ choices: [{ finish_reason: 'stop', message: b.tools ? { content: '', tool_calls: [{ id: 'a', function: { name: 'usar', arguments: '{"pasos":[{"accion":"escribe","en":"Correo","texto":"ana@example.com"},{"accion":"pulsa","en":"Enviar"}]}' } }] } : { content: 'Pone 472.' } }] }) }) }); assert.deepEqual([e.manos, e.ojos], [true, true]);
});

it('sabe qué IA no está de verdad en este ordenador, y a esa no le llega una foto sin permiso aunque nadie se acuerde de preguntar', async () => {
  const L = 'http://127.0.0.1:11434/v1', van = [], trae = async (_, b) => { van.push(/image_url|"images"/.test(JSON.stringify(b))); return { estado: 200, texto: JSON.stringify({ message: { content: 'Hola.' }, choices: [{ finish_reason: 'stop', message: { content: 'Hola.' } }] }) }; }, manda = (ia, mas) => turno(ia, [{ role: 'user', content: 'Mira', fotos: ['iVBORw0'] }], { trae, ...mas }).then(() => van.pop());
  for (const u of ['http://localhost:1/v1', L, 'http://[::1]:1/v1', 'http://0.0.0.0:1/v1', 'http://[::ffff:127.0.0.1]:1/v1']) assert.equal(fueraDe({ url: u, modelo: 'm' }), undefined, u);
  for (const u of ['http://localhost.malo.example/v1', 'http://127.0.0.1.malo.example/v1', 'http://localhost@malo.example/v1', 'http://malo.localhost/v1', 'http://192.168.1.20:11434/v1', 'http://[::2]:1/v1', 'http://100.64.0.1/v1']) { assert.equal(fueraDe({ url: u, modelo: 'm' }), new URL(u).host, u); assert.equal(await manda({ url: u, modelo: 'm' }), false, u); }
  // Ollama está aquí, pero algunos de sus modelos piensan en Internet
  for (const modelo of ['gpt-oss:120b-cloud', 'kimi-k2:cloud']) { const x = { url: L, modelo, ollama: true }; assert.equal(fueraDe(x), 'ollama.com'); assert.equal(prepara(x).casa, false); assert.equal(await manda(x), false, modelo); } assert.equal(await manda({ url: L, modelo: 'cloudy:7b', ollama: true }), true);
  const o = await falsa((u) => (u === '/api/tags' ? { models: [{ name: 'mia:latest', size: 300, remote_host: 'https://ollama.com:443', remote_model: 'gpt-oss:120b' }, { name: 'casera:4b', size: 3e9 }] } : u === '/api/show' ? { capabilities: ['tools', 'vision'] } : u === '/api/ps' ? { models: [] } : undefined));
  try { const con = [{ nombre: 'Ollama', url: o.url }], x = await buscaIA({ conocidas: con, suya: {} }); assert.equal(x.modelo, 'casera:4b', 'sin decir nada, la de aquí'); const y = await buscaIA({ conocidas: con, suya: {}, modelo: 'mia:latest' }); assert.deepEqual([y.nube, y.casa], ['ollama.com', false], 'aunque se le haya cambiado el nombre'); assert.equal(await manda(y), false);
    const z = await buscaIA({ conocidas: con, suya: { url: 'http://127.0.0.1:9/v1', modelo: 'x' }, modelo: 'casera:4b' }); assert.equal(z.modelo, 'casera:4b'); } finally { o.cierra(); }
  // El permiso es de esa dirección, y con un sí, va
  const nube = { url: L, modelo: 'kimi-k2:cloud', ollama: true }, otra = { url: 'https://una.example/v1', modelo: 'm' }, dichas = []; assert.equal(await dejaFoto(nube, async (de) => { dichas.push(de); return true; }), true); assert.deepEqual(dichas, ['ollama.com']); assert.equal(await manda(nube), true); assert.equal(await manda(otra), false); assert.equal(await manda(otra, { inventada: true }), true);
});
it('si esa dirección manda a otra, no se le sigue: el permiso no era para ella', async () => {
  const era = globalThis.fetch, van = []; globalThis.fetch = async (u, x) => { van.push([u, x.redirect]); return new Response('', { status: 307, headers: { location: 'https://otra.example/v1' } }); };
  try { await assert.rejects(turno({ url: 'https://una.example/v1', nombre: 'una', modelo: 'm' }, [{ role: 'user', content: 'Hola' }]), /lleva a otra, https:\/\/otra\.example\/v1, y ahí no mando nada/); assert.deepEqual(van, [['https://una.example/v1/chat/completions', 'manual']]); } finally { globalThis.fetch = era; }
});

/** Una IA de mentira que contesta a trozos: `contesta` escribe en la respuesta como quiera. */
async function aTrozos(contesta, t) {
  const pedido = [], s = createServer(async (q, r) => { let x = ''; for await (const y of q) x += y; pedido.push(JSON.parse(x)); contesta(r, pedido.length); });
  await new Promise((ok) => s.listen(0, '127.0.0.1', ok)); t.after(() => { s.close(); s.closeAllConnections(); });
  return { pedido, ia: { url: `http://127.0.0.1:${s.address().port}/v1`, nombre: 'De mentira', modelo: 'x', casa: true, memoria: 8000 } };
}
const sse = (r, ...l) => { if (!r.headersSent) r.writeHead(200, { 'content-type': 'text/event-stream' }); for (const x of l) r.write(`data: ${typeof x === 'string' ? x : JSON.stringify(x)}\n\n`); };
const da = (delta, finish_reason = null) => ({ choices: [{ delta, finish_reason }] });
const HOLA = [{ role: 'user', content: 'hola' }], SUMA = [{ name: 'suma', description: 'suma', inputSchema: { type: 'object', properties: { a: { type: 'integer' }, b: { type: 'integer' } } } }];
const pausa = () => new Promise((ok) => { setTimeout(ok, 10); });

it('recibe la respuesta según se escribe, aunque llegue partida a mitad de una letra o de una línea', async (t) => {
  const { ia, pedido } = await aTrozos(async (r) => {
    const todo = Buffer.from([{ ...da({ content: null }), prompt_progress: { total: 10, processed: 5 } }, da({ reasoning_content: 'mmm' }), da({ content: '<think>a ver</think>Canción ' }), da({ content: 'ñ' }, 'stop'), { choices: [], usage: { prompt_tokens: 10, completion_tokens: 3 }, timings: { prompt_ms: 7, predicted_ms: 9 } }, '[DONE]'].map((x) => `data: ${typeof x === 'string' ? x : JSON.stringify(x)}\r\n\r\n`).join(''));
    r.writeHead(200, { 'content-type': 'text/event-stream' }); const corte = todo.indexOf(Buffer.from('ó')) + 1;
    for (const x of [todo.subarray(0, 20), todo.subarray(20, corte), todo.subarray(corte)]) { r.write(x); await pausa(); }
    // no se cierra: con [DONE] ya está todo
  }, t);
  const pasos = [], r = await turno(ia, HOLA, { alPaso: (p) => pasos.push(p) });
  assert.equal(r.dice, 'Canción ñ'); assert.deepEqual(r.cuenta, { leido: 10, recordado: 0, escrito: 3, leyendo: 7, escribiendo: 9 });
  assert.deepEqual(pasos.map((p) => [p.fase, p.parte, p.texto]), [['lee', 0.5, ''], ['piensa', undefined, ''], ['escribe', undefined, 'Canción'], ['escribe', undefined, 'Canción ñ']]);
  const [p] = pedido; assert.deepEqual([p.stream, p.stream_options, p.return_progress], [true, { include_usage: true }, true]);
});

it('junta lo que quiere hacer aunque llegue a trozos, y entiende a Ollama, que manda un JSON por línea', async (t) => {
  const { ia } = await aTrozos((r) => { sse(r, da({ tool_calls: [{ index: 0, id: 'a1', type: 'function', function: { name: 'suma', arguments: '{"a":' } }] }), da({ tool_calls: [{ index: 0, function: { arguments: '2,"b"' } }] }), da({ tool_calls: [{ index: 1, id: 'a2', function: { name: 'suma', arguments: '{}' } }] }), da({ tool_calls: [{ index: 0, function: { arguments: ':3}' } }] }), da({}, 'tool_calls'), '[DONE]'); r.end(); }, t);
  assert.deepEqual((await turno(ia, HOLA, { herramientas: SUMA })).llama, [{ id: 'a1', name: 'suma', arguments: { a: 2, b: 3 } }, { id: 'a2', name: 'suma', arguments: {} }]);
  const o = await aTrozos((r) => { r.writeHead(200, { 'content-type': 'application/x-ndjson' }); for (const x of [{ message: { content: '', thinking: 'mm' }, done: false }, { message: { content: 'Ho' }, done: false }, { message: { content: 'la', tool_calls: [{ function: { name: 'suma', arguments: { a: 1 } } }] }, done: false }, { message: { content: '' }, done: true, done_reason: 'stop', prompt_eval_count: 4, eval_count: 2 }]) r.write(`${JSON.stringify(x)}\n`); r.end(); }, t);
  const pasos = [], r = await turno({ ...o.ia, ollama: true }, HOLA, { herramientas: SUMA, alPaso: (p) => pasos.push(p.fase) });
  assert.deepEqual([r.dice, r.llama, r.cuenta.leido, r.cuenta.escrito, pasos], ['Hola', [{ id: 't0', name: 'suma', arguments: { a: 1 } }], 4, 2, ['piensa', 'escribe', 'escribe']]);
  assert.equal(o.pedido[0].stream, true); assert.equal(o.pedido[0].return_progress, undefined);
});

it('si no sabe contestar a trozos o se queja de un campo nuevo, se le pide como antes', async (t) => {
  const { ia, pedido } = await aTrozos((r, n) => { if (n === 1) return r.writeHead(400).end('unknown field return_progress'); if (n === 2) return r.writeHead(500).end('Cannot use tools with stream'); r.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify({ choices: [{ message: { content: 'vale' } }] })); }, t);
  assert.equal((await turno(ia, HOLA, { herramientas: SUMA })).dice, 'vale'); assert.deepEqual(ia.quita, ['return_progress', 'stream']); assert.equal(ia.sinManos, undefined); assert.equal(pedido[2].stream, false);
});

it('no se queda colgada: si calla, si se corta a medias, si está cargando o si la paran, lo dice', async (t) => {
  const esperas = { conecta: 500, primera: 150, entre: 60, carga: 40, reintenta: 5 }, con = async (contesta) => { const x = await aTrozos(contesta, t); return { ...x.ia, esperas }; };
  await assert.rejects(turno(await con(() => {}), HOLA), /sin dar señales/);
  await assert.rejects(turno(await con((r) => sse(r, da({ content: 'ho' }))), HOLA), /parada a media respuesta/);
  // mientras llegue algo no hay tope: tarda más que las dos esperas juntas
  assert.equal((await turno(await con(async (r) => { for (let i = 0; i < 12; i++) { sse(r, da({ content: 'a' })); await new Promise((ok) => { setTimeout(ok, 25); }); } sse(r, '[DONE]'); r.end(); }), HOLA)).dice, 'a'.repeat(12));
  await assert.rejects(turno(await con((r) => { sse(r, da({ content: 'ho' })); setTimeout(() => r.destroy(), 10); }), HOLA), /cortado a medias/);
  await assert.rejects(turno(await con((r) => { sse(r, da({ content: 'ho' })); r.end('data: {"choi'); }), HOLA), /cortado a medias/);
  assert.equal((await turno(await con((r, n) => (n < 3 ? r.writeHead(503).end('{"error":{"message":"Loading model"}}') : (sse(r, da({ content: 'ya' }, 'stop')), r.end()))), HOLA)).dice, 'ya');
  await assert.rejects(turno(await con((r) => r.writeHead(503).end('Loading model')), HOLA), /encendiéndose/);
  const para = new AbortController(), desde = Date.now();
  await assert.rejects(turno({ ...(await con((r) => sse(r, da({ content: 'ho' })))), esperas: undefined }, HOLA, { senal: para.signal, alPaso: () => para.abort() }), { name: 'AbortError' });
  assert.ok(Date.now() - desde < 2000);
});
