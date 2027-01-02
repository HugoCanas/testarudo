#!/usr/bin/env node
// Habla con la IA que haya en el ordenador (Ollama, LM Studio, llama.cpp, Jan, Basalt…) y le deja usar un programa, turno a turno, hasta acabar un encargo. No hace falta Hermes.
// testarudo ia            dice qué IA hay y si sirve
// testarudo ia MODELO     usa esa a partir de ahora
// testarudo ia --fotos=si | --fotos=no     si se le mandan fotos a la que has elegido, cuando no está en este ordenador
import { createWriteStream, existsSync, mkdirSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { request } from 'node:http';
import { homedir, totalmem } from 'node:os';
import { join } from 'node:path';
import { createInterface } from 'node:readline/promises';
import { setTimeout as duerme } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import { lanza, MIO } from './ajustes.mjs';
import { deCasa, esDireccion } from './direcciones.mjs';
import { di, IDIOMA } from './idioma.mjs';

/** Dónde escucha cada programa si no se le cambia nada. */
const CONOCIDAS = [['Ollama', 11434], ['LM Studio', 1234], ['Jan', 1337], ['llama.cpp', 8080], ['vLLM', 8000], ['KoboldCpp', 5001], ['GPT4All', 4891]].map(([nombre, puerto]) => ({ nombre, url: `http://127.0.0.1:${puerto}/v1` }));
const LLAVES = [[/openai\.com/, 'OPENAI_API_KEY'], [/openrouter\.ai/, 'OPENROUTER_API_KEY'], [/googleapis\.com/, 'GEMINI_API_KEY'], [/anthropic\.com/, 'ANTHROPIC_API_KEY'], [/groq\.com/, 'GROQ_API_KEY'], [/mistral\.ai/, 'MISTRAL_API_KEY'], [/deepseek\.com/, 'DEEPSEEK_API_KEY']];
/** La llave no se escribe nunca en ningún sitio: se lee de donde la tenga puesta la persona. */
const llaveDe = (url, e = process.env) => e.TESTARUDO_LLAVE ?? e[LLAVES.find(([r]) => r.test(new URL(url).hostname))?.[1]];
const NO_HABLA = /embed|\bbge\b|nomic|rerank|whisper|\btts\b|speech|diffusion|flux|ocr|guard/i; // los que no son para conversar

/** Pide algo a la IA. En un ordenador sin tarjeta gráfica una respuesta puede tardar muchos minutos, y fetch se rinde a los cinco: por eso, con las de casa, no se usa. */
function pide(url, cuerpo, { llave, tope = 20 * 60000, senal, ...mas } = {}) {
  if (cuerpo?.messages) return charla(url, cuerpo, { llave, senal, ...mas }); // una conversación se recibe según se escribe
  const cabeceras = { 'content-type': 'application/json', ...(llave && { authorization: `Bearer ${llave}` }) }, texto = cuerpo && JSON.stringify(cuerpo);
  if (!url.startsWith('http:')) return fetch(url, { method: cuerpo ? 'POST' : 'GET', redirect: cuerpo ? 'manual' : 'follow', headers: cabeceras, body: texto, signal: AbortSignal.any([AbortSignal.timeout(Math.min(tope, 280000)), ...(senal ? [senal] : [])]) }).then(async (r) => ({ estado: r.status, texto: r.status >= 300 && r.status < 400 ? di`esa dirección lleva a otra, ${r.headers.get('location') ?? '?'}, y ahí no mando nada. Si es la buena, pon esa.` : await r.text() })); // lo que se le ha dejado mandar a una dirección no se va a otra
  return new Promise((ok, mal) => {
    const q = request(url, { method: cuerpo ? 'POST' : 'GET', headers: { ...cabeceras, ...(texto && { 'content-length': Buffer.byteLength(texto) }) }, agent: false, signal: senal }, async (r) => { try { let t = ''; r.setEncoding('utf8'); for await (const x of r) t += x; ok({ estado: r.statusCode, texto: t }); } catch (e) { mal(e); } finally { clearTimeout(fin); } });
    const fin = setTimeout(() => q.destroy(new Error(di`La IA lleva ${Math.round(tope / 60000)} minutos sin contestar`)), tope);
    q.on('error', (e) => { clearTimeout(fin); mal(e); }); q.end(texto);
  });
}
/** Lo que se espera a una IA que está contestando, en milisegundos. No hay tope total: mientras llegue algo, se sigue. */
const ESPERAS = { conecta: 10000, primera: 5 * 60000, entre: 90000, carga: 3 * 60000, reintenta: 2000 };
/** Junta lo que llega a trozos en el mismo JSON que se habría recibido de una vez. SSE (`data: …`) o, en Ollama, un JSON por línea. */
function monta(alPaso) {
  const m = { role: 'assistant', content: '' }, llama = [], j = {}; let resto = '', motivo, fin = false, pensado = false, fallo, empezada = false;
  const cuenta = (parte, piensa) => { const t = m.content.replace(/<think>[\s\S]*?(<\/think>|$)/g, '').replace(/<(t(h(i(nk?)?)?)?)?$/, '').trim(); alPaso?.({ fase: parte !== undefined ? 'lee' : piensa || /<think>(?![\s\S]*<\/think>)/.test(m.content) ? 'piensa' : 'escribe', parte, texto: t }); };
  const linea = (l, sse) => {
    if (sse) { const d = /^(data|error):\s*(.*)$/.exec(l); if (!d) return; if (d[2] === '[DONE]') { fin = true; return; } l = d[1] === 'error' ? `{"error":${d[2]}}` : d[2]; }
    if (!l.trim()) return;
    const x = JSON.parse(l); if (x.error) { fallo = x; return; }
    const o = x.choices?.[0], d = (sse ? o?.delta : x.message) ?? {}, piensa = d.reasoning_content || d.reasoning || d.thinking;
    if (d.content) m.content += d.content;
    for (const y of d.tool_calls ?? []) {
      if (!sse) { llama.push(y); continue; }
      const i = y.index ?? (y.id && llama.length && y.id !== llama.at(-1).id ? llama.length : Math.max(0, llama.length - 1)), z = (llama[i] ??= { id: y.id, type: 'function', function: { name: '', arguments: '' } }), a = y.function?.arguments;
      z.id ||= y.id; z.function.name ||= y.function?.name ?? ''; if (a) z.function.arguments = typeof a === 'string' ? z.function.arguments + a : a;
    }
    motivo = o?.finish_reason ?? motivo; for (const k of ['usage', 'timings']) if (x[k]) j[k] = x[k];
    if (!sse && x.done) { Object.assign(j, x); fin = true; }
    if (d.content || piensa || d.tool_calls?.length) { empezada = true; pensado ||= !!piensa; cuenta(undefined, !!piensa && !d.content); } else if (x.prompt_progress?.total) cuenta(Math.min(1, x.prompt_progress.processed / x.prompt_progress.total));
  };
  return {
    mete(t, sse) { const l = (resto + t).split(/\r?\n/); resto = l.pop(); for (const x of l) linea(x, sse); return fin || !!fallo; },
    get empezada() { return empezada; },
    saca(sse) {
      if (resto && !fin) try { linea(resto, sse); } catch { /* se quedó a medias: se dice abajo */ }
      if (fallo) return { estado: fallo.error.code >= 300 ? fallo.error.code : 500, texto: JSON.stringify(fallo) };
      if (!fin && !motivo) throw new Error(CORTADA());
      const message = { ...m, ...(llama.length && { tool_calls: llama.filter(Boolean) }) };
      return { estado: 200, texto: JSON.stringify(sse ? { ...j, choices: [{ message, finish_reason: motivo }] } : { ...j, message }) };
    },
  };
}
const CORTADA = () => di`La IA se ha cortado a medias. Comprueba que su programa sigue abierto y vuelve a pedirlo; si se repite, elige un modelo más pequeño.`;
/** Manda la conversación pidiendo que conteste según escribe. Si contesta de una vez, también vale. `stream` se pone aquí, y no en el cuerpo que ve quien sustituya a `pide`. */
async function charla(url, cuerpo, { llave, senal, alPaso, progreso, quita = [], esperas }) {
  const ollama = url.endsWith('/api/chat'), http = url.startsWith('http:'), t = { ...ESPERAS, ...esperas };
  const texto = JSON.stringify({ ...cuerpo, ...(!quita.includes('stream') && { stream: true, ...(!ollama && !quita.includes('stream_options') && { stream_options: { include_usage: true } }), ...(!ollama && http && progreso && !quita.includes('return_progress') && { return_progress: true }) }) });
  const cabeceras = { 'content-type': 'application/json', ...(llave && { authorization: `Bearer ${llave}` }) };
  // Ollama, y otros, no mandan nada mientras leen: a 10 trozos por segundo (un ordenador lento) una conversación larga pasa de 5 minutos, así que a la larga se le da más, hasta 20. Fetch se rinde solo a los 5.
  const primera = Math.min(t.primera * Math.min(4, Math.max(1, texto.length / 9000)), http ? Infinity : 290000);
  const entre = ollama && cuerpo.tools ? primera : t.entre; // Ollama no enseña lo que quiere hacer hasta que lo ha escrito entero: ahí el silencio no es que se haya parado
  const corta = new AbortController(), signal = senal ? AbortSignal.any([corta.signal, senal]) : corta.signal, junta = monta(alPaso), sinConectar = () => new Error(di`No he podido conectar con la IA en ${new URL(url).host}. Comprueba que su programa sigue abierto.`);
  let reloj, llegando = false; const vigila = (ms, error) => { clearTimeout(reloj); reloj = setTimeout(() => corta.abort(error()), ms); };
  const callada = () => new Error(di`La IA lleva ${Math.round(primera / 60000)} minutos sin dar señales. Puede que el modelo sea demasiado grande para este ordenador: elige uno más pequeño.`);
  const sigue = () => (junta.empezada ? vigila(entre, () => new Error(di`La IA se ha quedado parada a media respuesta: ${Math.round(entre / 1000)} segundos sin escribir nada. Vuelve a pedirlo; si se repite, elige un modelo más pequeño.`)) : vigila(primera, callada));
  const recibe = async (estado, tipo, trozos) => {
    llegando = true; sigue(); let todo = '', sse, lineas;
    for await (const x of trozos) {
      todo += x; sse ??= /event-stream/.test(tipo) || /^\s*(data:|:)/.test(todo) || undefined; lineas = estado < 300 && (sse || /ndjson|jsonl/.test(tipo));
      const ya = lineas && junta.mete(todo, sse); if (lineas) todo = '';
      sigue(); if (ya) break;
    }
    return lineas ? junta.saca(sse) : { estado, texto: todo };
  };
  try {
    if (!http) {
      vigila(primera, callada);
      const r = await fetch(url, { method: 'POST', redirect: 'manual', headers: cabeceras, body: texto, signal });
      if (r.status >= 300 && r.status < 400) return { estado: r.status, texto: di`esa dirección lleva a otra, ${r.headers.get('location') ?? '?'}, y ahí no mando nada. Si es la buena, pon esa.` }; // lo que se le ha dejado mandar a una dirección no se va a otra
      return await recibe(r.status, r.headers.get('content-type') ?? '', r.body?.pipeThrough(new TextDecoderStream()) ?? []);
    }
    return await new Promise((ok, mal) => {
      const q = request(url, { method: 'POST', headers: { ...cabeceras, 'content-length': Buffer.byteLength(texto) }, agent: false, signal }, (r) => { r.setEncoding('utf8'); recibe(r.statusCode, r.headers['content-type'] ?? '', r).then(ok, mal); });
      vigila(t.conecta, sinConectar); q.on('socket', (s) => s.once('connect', sigue)); q.on('error', mal); q.end(texto);
    });
  } catch (e) {
    if (signal.aborted) throw signal.reason;
    if (e.cause?.code === 'UND_ERR_CONNECT_TIMEOUT') throw sinConectar();
    throw llegando ? new Error(CORTADA(), { cause: e }) : e;
  } finally { clearTimeout(reloj); }
}
const enJSON = (r) => { try { return r.estado < 300 ? JSON.parse(r.texto) : undefined; } catch { return undefined; } };

/** Los modelos de Ollama que en realidad piensan en Internet: el programa está aquí, pero le pasa todo a otro. Él lo dice en remote_host y, si no, se nota en el nombre: gpt-oss:120b-cloud, kimi-k2:cloud. */
const nubeDe = ({ remote_host: h, remote_model: m, name = '' } = {}) => { if (h || m) try { return new URL(h).host || 'ollama.com'; } catch { return 'ollama.com'; } return /[:-]cloud$/i.test(name) ? 'ollama.com' : undefined; };
/** Dónde está de verdad la que va a leer lo que se le mande: el sitio, si no es este ordenador, o nada si lo es. Un nombre como «algo.localhost» lo puede llevar a otro sitio quien lleve la red, así que no cuenta como de aquí. */
export const fueraDe = (ia) => ia.nube ?? nubeDe({ name: ia.modelo ?? '' }) ?? (deCasa(ia.url) && !/.\.localhost\.?$/i.test(new URL(ia.url).hostname) ? undefined : new URL(ia.url).host);

/** Los modelos que tiene esa IA, con lo que se sabe de cada uno. Nada si ahí no hay ninguna. */
async function modelosDe(ia, tope = 1500) {
  const raiz = new URL(ia.url).origin, da = (ruta, cuerpo) => pide(raiz + ruta, cuerpo, { llave: ia.llave, tope }).then(enJSON, () => undefined);
  if (/^http:/.test(ia.url)) {
    const suyos = await da('/api/tags');
    if (Array.isArray(suyos?.models)) { // Ollama
      const van = new Set((await da('/api/ps'))?.models?.map((m) => m.name));
      return { ollama: true, modelos: await Promise.all(suyos.models.filter((m) => !NO_HABLA.test(m.name)).map(async (m) => { const s = await da('/api/show', { model: m.name }); return { id: m.name, pesa: m.size, nube: nubeDe(m) ?? nubeDe(s), encendido: van.has(m.name), manos: s?.capabilities?.includes('tools'), ojos: s?.capabilities?.includes('vision'), memoria: Object.entries(s?.model_info ?? {}).find(([k]) => k.endsWith('.context_length'))?.[1] }; })) };
    }
    const lm = await da('/api/v0/models');
    if (Array.isArray(lm?.data)) return { nombre: 'LM Studio', modelos: lm.data.filter((m) => m.type !== 'embeddings' && !NO_HABLA.test(m.id)).map((m) => ({ id: m.id, encendido: m.state === 'loaded', manos: m.capabilities ? m.capabilities.includes('tool_use') : undefined, ojos: m.type === 'vlm', cabe: m.loaded_context_length, memoria: m.max_context_length })) };
  }
  const mira = () => pide(`${ia.url}/models`, undefined, { llave: ia.llave, tope: Math.max(tope, esDireccion(ia.url) && !deCasa(ia.url) ? 15000 : 0) }).catch(() => undefined); let r = await mira();
  for (let i = 0; r?.estado === 503 && /load/i.test(r.texto) && i < 90; i++) { if (!i) console.log(di`Hay una IA encendiéndose en ${new URL(ia.url).host}: la espero.`); await new Promise((ok) => { setTimeout(ok, 2000); }); r = await mira(); } // acaba de abrirse y aún está cargando
  const l = r && enJSON(r); if (!Array.isArray(l?.data)) return undefined;
  const p = /^http:/.test(ia.url) ? await da('/props') : undefined; // llama.cpp dice cuánto le cabe y si ve fotos
  return { modelos: l.data.filter((m) => !NO_HABLA.test(m.id)).map((m) => ({ id: m.id, encendido: !!p, ojos: p?.modalities?.vision, cabe: p?.default_generation_settings?.n_ctx, ...(m.meta?.size && { pesa: m.meta.size }) })) };
}
/** El mejor para esto de los que haya: el que está en este ordenador, el que ya está encendido, el que sabe usar herramientas, el que ve fotos y, a igualdad, el más grande de los que caben con holgura. Si no cabe ninguno, el más pequeño. */
export const elige = (l, tope = totalmem() * 0.6) => { const cabe = (m) => (m.pesa ?? 0) <= tope; return l.toSorted((a, b) => !!a.nube - !!b.nube || (b.manos !== false) - (a.manos !== false) || cabe(b) - cabe(a) || !!b.encendido - !!a.encendido || !!b.ojos - !!a.ojos || ((b.pesa ?? 0) - (a.pesa ?? 0)) * (cabe(a) ? 1 : -1))[0]; };

/** Si es de las pequeñas, que con «encuentra lo que falla» se pierden y hay que llevarlas de la mano: hasta 10.000 millones de parámetros, que es lo que quiere decir el 4b de su nombre, o unos 7 GB. Si no se sabe, no. */
export const pequena = ({ modelo = '', pesa, casa }) => { const n = Math.max(0, ...[...modelo.matchAll(/(?<![\w.])e?(\d+(?:[.,]\d+)?)b(?![a-z\d])/gi)].map(([, x]) => Number(x.replace(',', '.')))); return !!casa && (n ? n <= 10 : pesa ? pesa < 7e9 : false); };

const SUYA = join(homedir(), '.testarudo.json'), leeSuya = (f = SUYA) => { try { return JSON.parse(readFileSync(f, 'utf8')); } catch { return {}; } };
/** La que eligió la persona con «testarudo ia MODELO». */
export const elegida = () => leeSuya();
/** Deja dicho cuál se usa a partir de ahora. */
export const prefiere = (modelo, url, f = SUYA, nube = undefined) => { if (modelo && url) writeFileSync(f, JSON.stringify({ ...leeSuya(f), url, modelo, nube }, null, 1)); };
const bandera = (n) => process.argv.find((x) => x.startsWith(`--${n}=`))?.slice(n.length + 3);
/** Todas las que hay en marcha en este ordenador, con sus modelos. */
export const lasQueHay = async (conocidas = CONOCIDAS) => (await Promise.all(conocidas.map(async (x) => { const m = await modelosDe(x); return m?.modelos.length ? { ...x, ...m } : undefined; }))).filter(Boolean);
/** La que se va a usar: la que se pida, la que eligió la persona o la que haya. Nada si no hay ninguna. */
export async function buscaIA({ pedida = bandera('ia') ?? process.env.TESTARUDO_IA, modelo = bandera('modelo') ?? process.env.TESTARUDO_MODELO, suya = leeSuya(), conocidas = CONOCIDAS, env = process.env } = {}) {
  const de = pedida ?? suya.url, una = (x) => ({ nombre: conocidas.find((c) => c.url === x.url)?.nombre ?? new URL(x.url).host, ...x, llave: llaveDe(x.url, env) });
  let l;
  if (de) {
    const c = conocidas.find((x) => x.nombre.toLowerCase().replace(/\W/g, '') === de.toLowerCase().replace(/\W/g, '')), url = c?.url ?? (/^https?:/.test(de) ? de : `http://${de}`).replace(/\/+$/, '').replace(/^(https?:\/\/[^/]+)$/, '$1/v1'), x = una({ url }), m = await modelosDe(x, 5000);
    if (!m && pedida) throw new Error(di`En ${url} no contesta ninguna IA. ${x.llave || deCasa(url) ? '' : di`Si hace falta una llave, déjala en la variable TESTARUDO_LLAVE.`}`.trim());
    l = m ? [{ ...x, ...m }] : [];
  }
  l = l?.length ? l : await lasQueHay(conocidas).then((v) => v.map(una));
  if (modelo && de && !pedida && !l.some((x) => x.modelos.some((m) => m.id === modelo))) l = [...l, ...(await lasQueHay(conocidas)).filter((x) => !l.some((y) => y.url === x.url)).map(una)]; // la que se elige para una vez puede ser de otro programa
  const quiere = modelo ?? (pedida ? undefined : suya.modelo), todos = l.flatMap((x) => x.modelos.map((m) => ({ ...m, ia: x })));
  const m = (quiere && (todos.find((x) => x.id === quiere) ?? todos.find((x) => x.id.toLowerCase().includes(quiere.toLowerCase())))) || (modelo ? undefined : elige(todos));
  if (!m) { if (modelo && todos.length) throw new Error(di`No tienes «${modelo}». Hay: ${todos.map((x) => x.id).join(', ')}`); return undefined; }
  const { ia: x, id, ...mas } = m;
  return prepara({ url: x.url, nombre: x.nombre, llave: x.llave, ollama: x.ollama, modelo: id, piensa: suya.piensa || process.argv.includes('--piensa'), ...mas });
}
/** Cuánta conversación se le deja recordar. Ollama solo guarda 4.096 trozos de palabra si no se le dice otra cosa, y lo que no cabe lo olvida sin avisar: el encargo, lo primero. */
export const prepara = (ia, tiene = totalmem()) => { const casa = !fueraDe(ia); return { ...ia, casa, memoria: ia.ollama ? Math.min(ia.memoria ?? 32768, tiene > 28 * 2 ** 30 ? 32768 : 16384) : ia.cabe ?? (casa ? 8192 : 100000) }; };
export const NO_HAY = () => di`No encuentro ninguna IA en marcha en este ordenador. La forma más fácil de tener una, gratis y sin cuenta:

  1. Instala Ollama desde https://ollama.com y ábrelo.
  2. En una terminal escribe:  ollama pull qwen3.5:4b   (3 GB; si tienes una tarjeta gráfica de 8 GB o más, qwen3.5:9b acierta bastante más)
  3. Repite lo que estabas haciendo.

También vale LM Studio (con su servidor encendido), llama.cpp, Jan o cualquiera que hable como OpenAI: --ia=http://localhost:1234/v1`;

// Lo que contesta una IA pequeña no siempre está bien escrito: se lee con paciencia

/** Lee un JSON aunque tenga comas de más, comillas simples, nombres sin comillas, True y None de Python, o le falte el final. */
export function flojo(t) {
  try { return JSON.parse(t); } catch { /* con calma */ }
  let i = 0; const s = String(t), hueco = () => { while (/[\s,]/.test(s[i] ?? '')) i++; };
  const cadena = (q) => { let r = ''; i++; while (i < s.length && s[i] !== q) { if (s[i] === '\\') { const c = s[++i]; r += { n: '\n', t: '\t', r: '\r', b: '\b', f: '\f' }[c] ?? (c === 'u' ? String.fromCharCode(parseInt(s.slice(i + 1, (i += 4) + 1), 16)) : c ?? ''); i++; } else r += s[i++]; } i++; return r; };
  const valor = () => {
    hueco(); const c = s[i];
    if (c === '{') {
      const o = {}; i++;
      for (;;) {
        hueco(); if (i >= s.length || s[i] === '}') { i++; return o; }
        let k; if (/["'`]/.test(s[i])) k = cadena(s[i]); else { k = /^[^\s:,{}[\]]+/.exec(s.slice(i))?.[0]; if (!k) throw new Error('JSON'); i += k.length; }
        hueco(); if (s[i] === ':' || s[i] === '=') i++; hueco(); if (i >= s.length) return o; o[k] = valor();
      }
    }
    if (c === '[') { const l = []; i++; for (;;) { hueco(); if (i >= s.length || s[i] === ']') { i++; return l; } l.push(valor()); } }
    if (/["'`]/.test(c ?? '')) return cadena(c);
    const p = /^[^\s,}\]]+/.exec(s.slice(i))?.[0]; if (!p) throw new Error('JSON'); i += p.length;
    return { true: true, false: false, null: null, True: true, False: false, None: null }[p] ?? (Number.isNaN(Number(p)) ? p : Number(p));
  };
  const v = valor(); if (typeof v !== 'object') throw new Error('JSON'); return v;
}
/** El JSON que hay en lo que ha contestado, aunque venga entre ```json y ```. Nada, si no lo hay. */
export const leeJSON = (dice) => { try { return flojo(/\{[\s\S]*/.exec(dice)?.[0] ?? ''); } catch { return undefined; } };
/** Si la IA escribe lo que quiere hacer en vez de pedirlo, se busca en su texto. Cada familia lo escribe a su manera. */
export function delTexto(t, nombres) {
  const l = [], pon = (name, args) => { if (nombres.includes(name)) l.push({ name, arguments: args ?? {} }); }, mira = (x) => { for (const y of [x].flat()) if (y && typeof y === 'object') pon(y.name ?? y.tool ?? y.function?.name ?? y.function ?? y.herramienta, y.arguments ?? y.parameters ?? y.args ?? y.input ?? y.function?.arguments ?? y.argumentos); }, lee = (x) => { try { mira(flojo(x)); } catch { /* no era eso */ } };
  for (const [, n, dentro] of t.matchAll(/<function=([\w-]+)>([\s\S]*?)(?:<\/function>|$)/g)) pon(n, Object.fromEntries([...dentro.matchAll(/<parameter=([\w-]+)>\n?([\s\S]*?)\n?(?:<\/parameter>|(?=<parameter=)|$)/g)].map(([, k, v]) => [k, v])));
  if (!l.length) for (const [, x] of t.matchAll(/<tool_call>\s*([\s\S]*?)(?:<\/tool_call>|$)/g)) lee(x);
  if (!l.length) for (const [, x] of t.matchAll(/\[TOOL_CALLS\]\s*(\[[\s\S]*)/g)) lee(x);
  if (!l.length) for (const [, x] of t.matchAll(/```(?:json|tool_call)?\s*([[{][\s\S]*?)```/g)) lee(x);
  if (!l.length) { const k = t.search(/\{\s*["'](?:name|tool|function|herramienta)["']/); if (k >= 0) lee(t.slice(k)); }
  return l;
}
const DE_OTRO = { action: 'accion', tipo: 'accion', target: 'en', element: 'en', selector: 'en', control: 'en', nombre: 'en', text: 'texto', value: 'texto', valor: 'texto', key: 'texto' };
const ACCION = { click: 'pulsa', clic: 'pulsa', pulsar: 'pulsa', tap: 'pulsa', press: 'tecla', type: 'escribe', fill: 'escribe', write: 'escribe', escribir: 'escribe', input: 'escribe', select: 'elige', elegir: 'elige', hover: 'pasa', scroll: 'rueda', reload: 'recarga', recargar: 'recarga', back: 'atras', 'atrás': 'atras', wait: 'espera', esperar: 'espera', resize: 'ventana', dblclick: 'doble' };
/** Deja lo que ha pedido con la forma que espera la herramienta, si se entiende lo que quería. */
export function endereza(args, forma) {
  let a = args; if (typeof a === 'string') try { a = flojo(a); } catch { a = {}; }
  if (Array.isArray(a) && forma.properties.pasos) a = { pasos: a }; if (!a || typeof a !== 'object') a = {};
  if (forma.properties.pasos && !a.pasos && (a.accion || a.action)) a = { pasos: [a] };
  const pon = (v, f) => {
    if (v === undefined || v === null) return undefined;
    if (f.type === 'array') { let l = v; if (typeof l === 'string') try { l = flojo(l); } catch { l = l.split(/\n|;/).filter((x) => x.trim()); } return [l].flat().map((x) => pon(x, f.items)).filter((x) => x !== undefined); }
    if (f.type === 'integer' || f.type === 'number') return Number.isFinite(Number(v)) ? Number(v) : undefined;
    if (f.type === 'boolean') return v === true || /^(true|si|sí|1)$/i.test(v);
    if (f.type === 'object') {
      let o = v; if (/^\s*\{/.test(o)) try { o = flojo(o); } catch { /* no era un JSON */ } if (typeof o === 'string') { const [, x, resto = ''] = /^\s*[-\d.)\s]*(\S+)\s*:?\s*([\s\S]*)$/.exec(o) ?? [], accion = ACCION[x?.toLowerCase()] ?? x?.toLowerCase(), limpio = resto.replace(/^["«'](.*)["»']$/, '$1'); if (!f.properties?.accion?.enum?.includes(accion)) return undefined; const [, dato, donde] = accion === 'escribe' ? /^["«'](.+?)["»'] en ["«']?(.+?)["»']?$/.exec(resto) ?? [] : []; o = { accion, ...(donde ? { en: donde, texto: dato } : /^(tecla|teclea|espera|ventana|rueda|reloj|conexion|ubicacion)$/.test(accion) ? { texto: limpio } : limpio && { en: limpio }) }; }
      if (!f.properties?.accion) return typeof o === 'object' && !Array.isArray(o) ? o : undefined;
      o = Object.fromEntries(Object.entries(o).map(([k, x]) => [f.properties[k] ? k : DE_OTRO[k] ?? k, x])); if (typeof o.accion === 'string' && !f.properties.accion.enum.includes(o.accion)) o.accion = ACCION[o.accion.toLowerCase()] ?? o.accion;
      return Object.fromEntries(Object.entries(o).filter(([k, x]) => f.properties[k] && x !== null).map(([k, x]) => [k, typeof x === 'object' ? JSON.stringify(x) : String(x)]));
    }
    return typeof v === 'object' ? JSON.stringify(v) : String(v);
  };
  return Object.fromEntries(Object.entries(forma.properties).map(([k, f]) => [k, pon(a[k], f)]).filter(([, v]) => v !== undefined));
}

const tipoDe = (b64) => (b64.startsWith('/9j/') ? 'jpeg' : 'png');
/** Para las que no saben pedir herramientas, se les explica por escrito. */
const aMano = (herramientas) => `\n\n${di`Para usar una herramienta, contesta solo con esto, y espera al resultado:`}\n<tool_call>\n{"name": "NOMBRE", "arguments": {…}}\n</tool_call>\n\n${di`Las que hay:`}\n${herramientas.map((h) => `- ${h.name}: ${h.description}\n  ${JSON.stringify(h.inputSchema)}`).join('\n')}`;
/** Un turno: se le manda la conversación y devuelve lo que dice, lo que quiere hacer y lo que ha tardado. Con `forma`, la respuesta es un JSON con ese esquema. `inventada` es que la foto la ha dibujado Testarudo y no enseña nada de la persona. */
export async function turno(ia, mensajes, { herramientas = [], forma, tope = 3000, trae = ia.trae ?? pide, suelta = 0.2, senal, inventada = false, alPaso } = {}) {
  const tapa = !!fueraDe(ia) && !inventada && mensajes.some((m) => m.fotos?.length) && fotosFuera(ia) !== true; // por aquí pasa todo lo que se manda: si a quien la pide se le ha olvidado preguntar, la foto no sale
  const conManos = herramientas.length && !ia.sinManos, van = mensajes.map((m, i) => ({ ...m, ...((ia.sinOjos || tapa) && { fotos: undefined }), ...(i === 0 && herramientas.length && ia.sinManos && { content: m.content + aMano(herramientas) }) })).map((m) => (ia.sinManos ? (m.role === 'tool' ? { ...m, role: 'user', content: `${di`Resultado de ${m.name}:`}\n${m.content}`, name: undefined } : { ...m, tool_calls: undefined }) : m));
  const tools = conManos ? herramientas.map((h) => ({ type: 'function', function: { name: h.name, description: h.description, parameters: h.inputSchema } })) : undefined;
  const [ruta, cuerpo] = ia.ollama
    ? [`${new URL(ia.url).origin}/api/chat`, { model: ia.modelo, stream: false, think: !!ia.piensa, keep_alive: '30m', ...(forma && { format: forma }), tools, options: { num_ctx: ia.memoria, num_predict: tope, temperature: suelta }, messages: van.map(({ role, content, fotos, tool_calls: pide, name }) => ({ role, content, ...(fotos?.length && { images: fotos }), ...(pide && { tool_calls: pide.map((x) => ({ function: { name: x.name, arguments: x.arguments } })) }), ...(role === 'tool' && { tool_name: name }) })) }]
    : [`${ia.url}/chat/completions`, { model: ia.modelo, stream: false, temperature: suelta, max_tokens: tope, ...(tools && { tools, tool_choice: 'auto' }), ...(forma && { response_format: { type: 'json_schema', json_schema: { name: 'respuesta', strict: true, schema: forma } } }), ...(ia.casa && { chat_template_kwargs: { enable_thinking: !!ia.piensa } }), messages: van.map(({ role, content, fotos, tool_calls: pide, name, id }) => ({ role, content: fotos?.length ? [...fotos.map((f) => ({ type: 'image_url', image_url: { url: `data:image/${tipoDe(f)};base64,${f}` } })), { type: 'text', text: content }] : content, ...(pide && { tool_calls: pide.map((x) => ({ id: x.id, type: 'function', function: { name: x.name, arguments: JSON.stringify(x.arguments) } })) }), ...(role === 'tool' && { tool_call_id: id, name }) })) }];
  for (const k of ia.quita ?? []) if (k !== 'stream') delete cuerpo[k]; // «stream: false» se queda: Ollama, si no se le dice, manda a trozos
  const manda = () => trae(ruta, cuerpo, { llave: ia.llave, senal, alPaso, progreso: ia.casa && !ia.ollama, quita: ia.quita, esperas: ia.esperas }), espera = { ...ESPERAS, ...ia.esperas };
  let r = await manda();
  for (const desde = Date.now(); r.estado === 503 && /load/i.test(r.texto); r = await manda()) { // aún está cargando el modelo
    if (Date.now() - desde >= espera.carga) throw new Error(di`La IA lleva ${Math.round(espera.carga / 60000)} minutos encendiéndose y aún no está. Espera un poco y vuelve a pedirlo, o elige un modelo más pequeño.`);
    alPaso?.({ fase: 'lee', texto: '' }); await duerme(espera.reintenta, undefined, { signal: senal });
  }
  if (r.estado >= 300) { // cada servidor se queja de una cosa: se le quita lo que no entiende y se repite
    const t = r.texto, otra = () => turno(ia, mensajes, { herramientas, forma, tope, trae, suelta, senal, inventada, alPaso });
    if (!ia.quita?.includes('stream') && /\bstream\b/i.test(t)) { (ia.quita ??= []).push('stream'); return otra(); } // antes que lo de las herramientas: «cannot use tools with stream»
    if (!ia.sinManos && tools && /tool|function/i.test(t) && /support|unknown|enable|require|jinja/i.test(t)) { ia.sinManos = true; return otra(); }
    if (!ia.sinOjos && van.some((m) => m.fotos?.length) && /image|vision|multimodal|mmproj/i.test(t)) { ia.sinOjos = true; return otra(); }
    const k = ['chat_template_kwargs', 'temperature', 'max_tokens', 'tool_choice', 'think', 'response_format'].find((x) => cuerpo[x] !== undefined && t.includes(x.split('_kwargs')[0])) ?? ['return_progress', 'stream_options'].find((x) => !ia.quita?.includes(x) && t.includes(x)); if (k) { (ia.quita ??= []).push(k); return otra(); }
    let dice = t; try { const j = JSON.parse(t); dice = j.error?.message ?? j.error ?? j.message ?? t; } catch { /* no era JSON */ }
    throw new Error(r.estado === 401 ? di`${ia.nombre} pide una llave. Déjala en la variable TESTARUDO_LLAVE, no la escribas aquí.` : `${ia.nombre}: ${String(dice).replace(/\s+/g, ' ').slice(0, 300)}`);
  }
  const j = JSON.parse(r.texto), m = ia.ollama ? j.message : j.choices?.[0]?.message; if (!m) throw new Error(di`${ia.nombre} ha contestado algo que no se entiende.`);
  const crudo = typeof m.content === 'string' ? m.content : (m.content ?? []).map((x) => x.text ?? '').join(''), dice = crudo.replace(/<think>[\s\S]*?(<\/think>|$)/g, '').trim();
  let llama = (m.tool_calls ?? []).map((x, i) => ({ id: x.id || `t${i}`, name: x.function?.name, arguments: x.function?.arguments })); if (!llama.length && herramientas.length) llama = delTexto(dice, herramientas.map((h) => h.name)).map((x, i) => ({ id: `t${i}`, ...x }));
  llama = llama.map((x) => { const h = herramientas.find((y) => y.name === x.name.replace(/^.*__/, '')); return h ? { ...x, name: h.name, arguments: endereza(x.arguments, h.inputSchema) } : { ...x, arguments: typeof x.arguments === 'object' ? x.arguments ?? {} : {} }; });
  const cuenta = ia.ollama ? { leido: j.prompt_eval_count ?? 0, escrito: j.eval_count ?? 0, leyendo: (j.prompt_eval_duration ?? 0) / 1e6, escribiendo: (j.eval_duration ?? 0) / 1e6 } : { leido: j.usage?.prompt_tokens ?? 0, recordado: j.usage?.prompt_tokens_details?.cached_tokens ?? j.timings?.cache_n ?? 0, escrito: j.usage?.completion_tokens ?? 0, leyendo: j.timings?.prompt_ms, escribiendo: j.timings?.predicted_ms };
  return { dice, llama, corta: (ia.ollama ? j.done_reason : j.choices[0].finish_reason) === 'length', cuenta };
}

const igual = (a, b) => JSON.stringify([a.name, a.arguments]) === JSON.stringify([b.name, b.arguments]);
const largo = (m) => m.content.length + JSON.stringify(m.tool_calls ?? '').length + (m.fotos?.length ?? 0) * 3500;
/** Encoge lo de hace rato para que quepa: el encargo y lo último se quedan enteros. Se hace de golpe y no en cada turno, porque a lo que no cambia no le hace falta volver a leerse. */
export function encoge(mensajes, tope, nota = '') {
  const suma = () => mensajes.reduce((s, m) => s + largo(m), 0); if (suma() <= tope) return false;
  const viejos = () => mensajes.slice(2, -6);
  for (const m of mensajes.slice(2, -2)) delete m.fotos;
  for (const m of viejos()) if (m.role === 'tool' && m.content.length > 260) m.content = `${m.content.slice(0, 240)}…`;
  while (suma() > tope * 0.6 && mensajes.length > 9) { // y si aún así no cabe, se quita lo más viejo entero: cada petición con su resultado
    let n = 1; while (mensajes[2 + n]?.role === 'tool' || (mensajes[2 + n]?.fotos && mensajes[2 + n].role === 'user')) n++; mensajes.splice(2, n);
  }
  while (mensajes[2]?.role === 'tool') mensajes.splice(2, 1);
  if (nota) mensajes.splice(2, 0, { role: 'user', content: nota });
  return true;
}

const SISTEMA = () => `${di`Usas programas como una persona hasta encontrar lo que falla. Trabajas solo con las herramientas: en cada mensaje llama a una y espera su resultado. No inventes lo que no hayas visto en un resultado.`} ${di`Contesta siempre en español.`}`;
/** Le da el encargo y la deja hacer hasta que diga FIN, se quede sin turnos o se atasque. `usa` hace lo que pide: { name, arguments } → { texto, foto }. Devuelve lo mismo que hermes(). */
export async function encarga(ia, texto, turnos, { registro, herramientas, usa, resumen = () => '', avisa = () => {}, trae, tope = 60 * 60000 }) {
  const sale = registro && createWriteStream(registro), anota = (x) => sale?.write(`${JSON.stringify(x)}\n`), empieza = Date.now(), t = { leido: 0, recordado: 0, escrito: 0, leyendo: 0, escribiendo: 0 };
  const mensajes = [{ role: 'system', content: SISTEMA() }, { role: 'user', content: texto }], hechas = new Map(); let letra = 3, dice = '', corte = '', medias = '', sosas = 0, usadas = 0, usando = 0, atascos = 0, suelta = 0.2;
  try {
    for (let i = 0; ; i++) {
      if (i >= turnos || Date.now() - empieza > tope) { // sin turnos: lo que le quedara por contar vale para la vuelta siguiente
        const r = await turno(ia, [...mensajes, { role: 'user', content: di`Se han acabado los turnos. Escribe en pocas líneas, sin usar herramientas, qué has visto raro que no esté apuntado y qué te falta por probar.` }], { tope: 600, trae }).catch(() => ({ dice: '' })); medias = r.dice.slice(0, 3000); break;
      }
      encoge(mensajes, (ia.memoria - 3500 - JSON.stringify(herramientas).length / letra) * letra * 0.8, resumen());
      const r = await turno(ia, mensajes, { herramientas, trae, suelta }); for (const k in t) t[k] += r.cuenta[k] ?? 0;
      if (r.cuenta.leido > 500) letra = Math.min(4.5, Math.max(2, (mensajes.reduce((s, m) => s + largo(m), 0) + JSON.stringify(herramientas).length) / r.cuenta.leido)); // cuántas letras son un trozo, con esta IA
      dice = r.dice; anota({ type: 'ia', dice, pide: r.llama.map((x) => [x.name, x.arguments]), ...r.cuenta });
      if (!r.llama.length) {
        if (/\bFIN\b/.test(dice) && usadas) break;
        if (++sosas > 3) { if (!usadas) corte = di`la IA no usa las herramientas: prueba con otro modelo`; break; }
        mensajes.push({ role: 'assistant', content: dice || '…' }, { role: 'user', content: r.corta ? di`Se ha cortado: escribe menos y llama ya a una herramienta.` : usadas ? di`Sigue con las herramientas. Si ya no queda nada por probar, responde solo FIN.` : di`Todavía no has usado nada. Empieza llamando a la herramienta «${herramientas[0].name}».` }); continue;
      }
      sosas = 0; suelta = 0.2;
      if (r.llama.length === 1 && mensajes.at(-1).role === 'tool' && mensajes.at(-2).tool_calls?.length === 1 && igual(mensajes.at(-2).tool_calls[0], r.llama[0])) { mensajes.splice(-2); suelta = 0.8; } // si repite lo mismo, lo de antes se le quita de la vista: verlo tres veces es lo que la hace repetirlo la cuarta
      mensajes.push({ role: 'assistant', content: dice, tool_calls: r.llama });
      for (const x of r.llama) {
        const clave = JSON.stringify([x.name, x.arguments]), van = (hechas.get(clave) ?? 0) + 1, desde = Date.now(); hechas.set(clave, van);
        const h = await usa({ name: x.name, arguments: x.arguments, quedan: turnos - i - 1 }); usando += Date.now() - desde; usadas++; if (van > 2) atascos++;
        const suyo = `${h.texto}${van > 1 ? `\n\n${di`Esto ya lo habías hecho igual y ha salido lo mismo. Prueba otra cosa, o responde FIN.`}` : ''}`; anota({ type: 'usa', name: x.name, texto: suyo });
        mensajes.push({ role: 'tool', id: x.id, name: x.name, content: suyo }); if (h.foto && veFotos(ia) && (!fueraDe(ia) || fotosFuera(ia) === true)) mensajes.push({ role: 'user', content: di`Esta es la foto.`, fotos: [Buffer.from(h.foto).toString('base64')] });
      }
      if (atascos > 3) { medias = di`La vuelta se cortó porque repetía siempre lo mismo.`; break; }
    }
  } catch (e) { corte = e.message; }
  const tiempo = { total: Date.now() - empieza, usando, ...(t.escribiendo ? t : {}), modelo: ia.modelo }; anota({ type: 'result', text: dice, ...(corte && { error: corte }) }); if (sale) await new Promise((ok) => sale.end(ok));
  avisa(''); return { salida: corte ? 1 : 0, registro, tiempo, dice, medias, corte };
}

/** Si a esta IA se le puede dar una foto. La que no se sabe, se prueba. */
export const veFotos = (ia) => !!ia && !ia.sinOjos && ia.ojos !== false;
const SUS_FOTOS = join(MIO, 'fotos-fuera.json'), leeFotos = () => { try { return JSON.parse(readFileSync(SUS_FOTOS, 'utf8')) ?? {}; } catch { return {}; } }, sitioIa = (ia) => { if (new URL(ia.url).host !== fueraDe(ia)) return `por ${fueraDe(ia)}`; const u = new URL(ia.url); return `${u.origin}${u.pathname.replace(/\/+$/, '')}`; };
/** Lo que dijo la persona de mandar fotos a esa IA: sí, no o nada todavía. A la de este ordenador, siempre: de aquí no salen. Vale para esa dirección y para ninguna otra. */
export const fotosFuera = (ia) => (!fueraDe(ia) ? true : { si: true, no: false }[leeFotos()[sitioIa(ia)]]);
export const apuntaFotos = (ia, si) => { mkdirSync(MIO, { recursive: true }); writeFileSync(SUS_FOTOS, JSON.stringify({ ...leeFotos(), [sitioIa(ia)]: si ? 'si' : 'no' }, null, 1)); };
export const PREGUNTA_FOTO = (de) => di`La IA de ${de} no está en este ordenador, y para seguir tengo que mandarle fotos. Pueden ser las que pongas tú o las de lo que se ve en la pantalla. ¿Se las mando? Me acuerdo de lo que digas, pero solo para esa dirección.`;
export const SIN_FOTO = (de) => di`No le he mandado la foto a la IA de ${de}, porque no me has dicho que sí. Escribe tú lo que pone y te ayudo igual.`;
/** Lo mismo, cuando no hay nadie delante: se sigue con lo que pone en la página, y se dice. */
export const SIN_VER = (de) => `${di`La IA de ${de} no está en este ordenador, así que no le he mandado fotos de la pantalla: lo ha hecho solo con el texto. Si quieres que las vea, dímelo una vez con:`} testarudo ia --fotos=si`;
export const CAMBIA_FOTO = () => di`Si cambias de idea: testarudo ia --fotos=si`;
/** Si se le puede mandar una foto a esa IA. La primera vez se pregunta: `pregunta(de)` da sí, no o nada, si no hay quien conteste. Sin respuesta no se manda, ni se apunta. */
export async function dejaFoto(ia, pregunta) { const ya = fotosFuera(ia); if (ya !== undefined) return ya; const v = await pregunta?.(fueraDe(ia)); if (typeof v === 'boolean') apuntaFotos(ia, v); return v === true; }
/** Esa pregunta en la terminal, si hay alguien delante. */
export const enTerminal = () => (process.stdin.isTTY && process.stdout.isTTY ? async (de) => { const c = createInterface({ input: process.stdin, output: process.stdout }), v = (await c.question(`\n${PREGUNTA_FOTO(de)} ${di`[s/N]`} `)).trim(); c.close(); return v ? /^[sy]/i.test(v) : undefined; } : undefined);
/** Esa pregunta, donde se pregunta con palabras: en la terminal, o en el programa de la IA. */
export const conPalabras = (pregunta) => pregunta && (async (de) => ({ accept: true, decline: false }[(await pregunta({ message: PREGUNTA_FOTO(de), requestedSchema: { type: 'object', properties: {} } }))?.action]));
/** Un examen corto: si sabe pedir una herramienta bien y si ve lo que hay en una foto. */
export async function examina(ia, { trae, foto } = {}) {
  const herramientas = [{ name: 'usar', description: di`Hace esos pasos en la web, en orden.`, inputSchema: { type: 'object', required: ['pasos'], properties: { pasos: { type: 'array', items: { type: 'object', required: ['accion'], properties: { accion: { type: 'string', enum: ['pulsa', 'escribe'] }, en: { type: 'string' }, texto: { type: 'string' } } } } } } }], desde = Date.now();
  const r = await turno(ia, [{ role: 'system', content: SISTEMA() }, { role: 'user', content: di`En la pantalla hay una caja que se llama Correo y un botón que se llama Enviar. Con una sola llamada a la herramienta: escribe ana@example.com en Correo y pulsa Enviar.` }], { herramientas, tope: 1500, trae }), pasos = r.llama[0]?.arguments.pasos ?? [];
  const manos = pasos.length === 2 && pasos[0].accion === 'escribe' && /correo/i.test(pasos[0].en) && pasos[0].texto === 'ana@example.com' && pasos[1].accion === 'pulsa' && /enviar/i.test(pasos[1].en), tarda = Date.now() - desde;
  let ojos; if (foto && ia.ojos !== false) { const v = await turno(ia, [{ role: 'user', content: di`¿Qué número se lee en la imagen? Contesta solo el número.`, fotos: [foto.toString('base64')] }], { tope: 300, trae, inventada: true }).catch(() => ({ dice: '' })); ojos = !ia.sinOjos && /\b472\b/.test(v.dice); }
  return { manos, ojos, tarda, escrito: ia.sinManos };
}

if (process.argv[1] && existsSync(process.argv[1]) && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) {
  const [quiere] = process.argv.slice(2).filter((x) => !x.startsWith('--'));
  try {
    const hay = await lasQueHay(); for (const x of hay) console.log(`${x.nombre} (${x.url})\n${x.modelos.map((m) => `  ${m.id}${m.pesa ? `, ${(m.pesa / 1e9).toLocaleString(IDIOMA, { maximumFractionDigits: 1 })} GB` : ''}${m.encendido ? di`, encendido` : ''}${m.manos === false ? di`, no sabe usar herramientas` : ''}${m.ojos ? di`, ve fotos` : ''}${m.nube ? di`, está en Internet (${m.nube})` : ''}`).join('\n')}\n`);
    if (/^hermes$/i.test(quiere)) { writeFileSync(SUYA, '{}'); console.log(di`A partir de ahora se usa Hermes, si está en este ordenador.`); process.exit(); }
    const fotos = bandera('fotos'); if (fotos) {
      if (!/^(s[ií]|yes|no)$/i.test(fotos)) throw new Error(di`Pon --fotos=si o --fotos=no.`); const suya = elegida().url ? elegida() : await buscaIA(), de = suya && fueraDe(suya); if (!de) { console.log(di`Tu IA está en este ordenador: las fotos no salen de aquí.`); process.exit(); }
      apuntaFotos(suya, !/^no$/i.test(fotos)); console.log(fotosFuera(suya) ? di`Hecho: a la IA de ${de} le puedo mandar fotos.` : di`Hecho: a la IA de ${de} no le mando fotos.`); process.exit();
    }
    const ia = await buscaIA({ ...(quiere && { modelo: quiere }) }); if (!ia) { console.log(NO_HAY()); process.exit(1); }
    if (quiere) { prefiere(ia.modelo, ia.url, undefined, ia.nube); console.log(di`A partir de ahora se usa ${ia.modelo}.`); }
    console.log(di`Probando ${ia.modelo} (${ia.nombre})…`);
    const n = await lanza(); let foto; try { const p = await n.newPage({ viewport: { width: 640, height: 360 } }); await p.setContent('<body style="margin:0;display:grid;place-items:center;height:360px;font:700 60px sans-serif">472</body>'); foto = await p.screenshot(); } finally { await n.close(); }
    const e = await examina(ia, { foto });
    console.log([e.manos ? di`✔ Sabe usar las herramientas${e.escrito ? di`, aunque a su manera` : ''}.` : di`✘ No usa bien las herramientas: prueba con otro modelo.`, e.ojos ? di`✔ Ve las fotos.` : di`· No ve las fotos: probará por lo que ponga en la pantalla.`, di`· Ha tardado ${(e.tarda / 1000).toLocaleString(IDIOMA, { maximumFractionDigits: 1 })} segundos en contestar${e.tarda > 60000 ? di`: una prueba entera puede llevar horas` : ''}.`, ia.memoria < 12000 && di`· Recuerda poca conversación (${ia.memoria}). Si puedes, súbesela a 16000 en ${ia.nombre}.`, !ia.casa && di`· Ojo: no está en tu ordenador. Lo que se vea en la web que pruebes se le manda a ${fueraDe(ia)}.`].filter(Boolean).join('\n'));
    process.exit(e.manos ? 0 : 1);
  } catch (e) { console.log(e.message); process.exit(1); }
}
