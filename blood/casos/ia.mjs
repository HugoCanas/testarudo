// ia.mjs contra ia/. No se habla con ninguna IA: en el sitio de la red contesta lo que trae cada caso. Con un servidor de verdad, en ../servicio-ia.mjs.
import * as ia from '../../ia.mjs';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { MIO } from '../../ajustes.mjs';
import { TEXTOS } from '../azar.mjs';
import { enIdioma } from '../otro_idioma.mjs';

const bien = (v) => (typeof v === 'string' ? v.toWellFormed() : Array.isArray(v) ? v.map(bien) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [bien(k), bien(x)])) : v);
/** Con `dejaFotos`, la persona ya ha dicho que a esa IA se le pueden mandar. Aquí se mira en un archivo; en Blood, en la propia IA. */
const conPermiso = (f) => async (x, ...a) => { const { dejaFotos, ...y } = x; if (dejaFotos && ia.fueraDe(y)) ia.apuntaFotos(y, true); try { return await f(y, ...a); } finally { rmSync(join(MIO, 'fotos-fuera.json'), { force: true }); } };
/** Lo que se le mandaría en el primer turno, sin mandarlo. */
const manda = conPermiso(async (x, m, mas) => { let va; await ia.turno(x, m, { ...mas, trae: async (url, cuerpo) => { va = [url, JSON.stringify(cuerpo)]; throw new Error('ya'); } }).catch((e) => { if (e.message !== 'ya') throw e; }); return va; });
let carpeta; const registro = () => join(carpeta ??= mkdtempSync(join(tmpdir(), 'encarga-')), 'registro.txt');
/** Un encargo entero, con una IA y unas manos de mentira. Se mira también lo que queda en el registro. Los tiempos no: nunca son iguales. */
const FUENTE = readFileSync(new URL('../../ia.mjs', import.meta.url), 'utf8'), CORTADA = 'La IA se ha cortado a medias. Comprueba que su programa sigue abierto y vuelve a pedirlo; si se repite, elige un modelo más pequeño.';
/** `monta` no se exporta: se saca de ia.mjs tal cual. Una línea que no se entiende corta la conversación, como en `charla`. */
const monta = new Function('CORTADA', `${FUENTE.slice(FUENTE.indexOf('function monta('), FUENTE.indexOf('const CORTADA ='))}return monta;`)(() => CORTADA);
export const suyas = {
  diceFotos: (de) => [ia.PREGUNTA_FOTO(de), `${ia.SIN_FOTO(de)} ${ia.CAMBIA_FOTO()}`],
  encarga: conPermiso(async (x, texto, turnos, { hechos, resumen, ...mas }, quedan) => {
    let i = 0, n = 0; const f = registro(), r = await ia.encarga(x, texto, turnos, {
      ...mas, registro: f, resumen: () => resumen, trae: async () => { if (i >= quedan.length) throw new Error('se acabó'); return quedan[i++]; },
      usa: async ({ name, quedan: q }) => { const h = hechos[n++ % hechos.length]; if (h.fallo) throw new Error(h.fallo); return { texto: `${name}, quedan ${q}: ${h.texto}`, foto: h.foto && Buffer.from(h.foto, 'base64') }; },
    });
    const { leido = 0, recordado = 0, escrito = 0, leyendo = 0, escribiendo = 0 } = r.tiempo, lineas = readFileSync(f, 'utf8').trimEnd().split('\n');
    return bien([[r.dice, r.medias, r.corte], escribiendo ? { leido, recordado, escrito, leyendo, escribiendo } : 'sin contar', lineas.filter((l) => l.startsWith('{"type":"usa"')).length, lineas]);
  }),
};
/** Lo que se dice de mandar fotos fuera, paso a paso, y lo que queda apuntado. */
async function fotos({ habia }, pasos) {
  const f = join(MIO, 'fotos-fuera.json'), salen = []; rmSync(f, { force: true }); if (habia !== undefined) { mkdirSync(MIO, { recursive: true }); writeFileSync(f, habia); }
  const hace = { fuera: (x) => ia.fotosFuera(x), apunta: (x, si) => { if (ia.fueraDe(x)) ia.apuntaFotos(x, si); }, deja: (x, si) => ia.dejaFoto(x, async () => si) };
  for (const [que, x, si] of pasos) try { salen.push(await hace[que](x, si)); } catch (e) { salen.push(['fallo', e.message]); }
  try { salen.push(readFileSync(f, 'utf8')); } catch { salen.push(undefined); } rmSync(f, { force: true }); return salen;
}
const enIngles = enIdioma('en', import.meta.url);
export const funciones = {
  monta: (trozos, sse) => { const pasos = [], j = monta((p) => pasos.push({ fase: p.fase, parte: p.parte ?? -1, texto: p.texto }));
    try { for (const t of trozos) if (j.mete(t, sse)) break; const r = j.saca(sse); return [r.estado, JSON.parse(r.texto), pasos]; } catch { throw new Error(CORTADA); } },
  fotos, diceFotos: (idioma, de) => (idioma === 'en' ? enIngles('diceFotos', de) : suyas.diceFotos(de)),
  encarga: (x, texto, turnos, mas, quedan, idioma) => (idioma === 'en' ? enIngles('encarga', x, texto, turnos, mas, quedan) : suyas.encarga(x, texto, turnos, mas, quedan)),
  flojo: (t) => bien(ia.flojo(t)), leeJSON: (t) => bien(ia.leeJSON(t)), delTexto: (t, n) => bien(ia.delTexto(t, n)), endereza: (a, f) => bien(ia.endereza(a, f)), elige: ia.elige, prepara: ia.prepara, pequena: ia.pequena,
  encoge: (l, tope, nota) => { const si = ia.encoge(l, tope, nota); return bien([si, l]); }, manda,
  turno: conPermiso(async (x, m, mas, quedan) => { let i = 0; const r = await ia.turno(x, m, { ...mas, trae: async () => { if (i >= quedan.length) throw new Error('se acabó'); return quedan[i++]; } }); return bien([r, !!x.sinManos, !!x.sinOjos, x.quita ?? []]); }),
};
export const conocidas = [
  { porque: 'un objeto con «__proto__»: en JavaScript cambia de dónde hereda, y sus campos aparecen sin ser suyos', es: (f, a) => ['flojo', 'leeJSON', 'delTexto', 'endereza', 'turno', 'encarga'].includes(f) && JSON.stringify(a).includes('__proto__') },
  { porque: 'una respuesta que no es JSON: JavaScript enseña el error del motor, y Blood dice que no se entiende', es: (f, a) => ['turno', 'encarga'].includes(f) && a[f === 'turno' ? 3 : 4].some((r) => r.estado < 300 && !vale(r.texto)) },
  { porque: 'algo metido más de dos mil veces dentro de otra cosa: JavaScript aguanta algo más antes de quedarse sin sitio', es: (f, a) => typeof a[0] === 'string' && /(?:[[{]\s*){1500}/.test(a[0]) },
];
const vale = (t) => { try { JSON.parse(t); return true; } catch { return false; } };

const PASO = { type: 'object', properties: { accion: { type: 'string', enum: ['pulsa', 'escribe', 'elige', 'tecla', 'rueda', 'espera', 'atras', 'abre', 'ventana', 'doble'] }, en: { type: 'string' }, texto: { type: 'string' } } };
const FORMAS = [{ type: 'object', properties: { pasos: { type: 'array', items: PASO }, foto: { type: 'boolean' } }, required: ['pasos'] }, { type: 'object', properties: { titulo: { type: 'string' }, n: { type: 'integer' }, x: { type: 'number' }, si: { type: 'boolean' }, l: { type: 'array', items: { type: 'string' } }, o: { type: 'object' } } }, { type: 'object', properties: {} }];
const MANOS = [{ name: 'usa', description: 'Usa el programa', inputSchema: FORMAS[0] }, { name: 'apunta', description: 'Apunta «algo»', inputSchema: FORMAS[1] }];
const ROTOS = ['{a:1}', "{'a': 'b',}", '{"a": True, "b": None, c: False}', '[1,2,,3', '{"a": {"b": [1, {"c": "d"', '{"a" = 5}', '{a: hola mundo}', '{"a": "x\\u00e9y"}', '{"a": \'\\u12\'}', "{a: '\\uD83D\\uDE00'}", "{a: '\\uD83D'}", "{'a': '\\'\\n\\q'}", '{a: 0x1F, b: .5, c: 5., d: -0, e: 1e3, f: +2, g: 1e, h: 0b11}', '{', '[', '}', '', 'hola', '5', '"x"', 'null', '{a}', '{a:}', '{:1}', '{a:1}}}', '[}', '[1 2 3]', '{"1": "b", "0": "a", z: 1}', '{a: 1, a: 2}', "{'__proto__': {x: 1}, y: 2}", '{a: null}', '{a: `x`}', "{a: '", '{a: \'x\\', '{a, b: 1}', '{"a":"b" "c":"d"}', '{a:1 b:2}', '\u00a0{a:1}', '{a: "\n"}', '[[[[', '{a: "ñ😀", \'😀\': ñ}'];

export function* casos({ elige, entero, uno, texto, varias }, cuantos) {
  const limpio = (t) => t.toWellFormed();
  const lineas = (sse) => {
    const pon = (x) => (sse ? `data: ${JSON.stringify(x)}` : JSON.stringify(x)), cacho = () => elige(['ho', 'la ', '<th', 'ink>', '</think>', '<think>', '<t', 'ñ😀', '', 'x', '\n', ' ']);
    const llama = () => ({ ...(uno() < 0.5 && { index: entero(0, 2) }), ...(uno() < 0.6 && { id: elige(['a', 'b', '']) }), function: { ...(uno() < 0.5 && { name: elige(['usa', '']) }), ...(uno() < 0.8 && { arguments: elige(['{"a":', '1}', '', 'x']) }) } });
    const parte = () => ({ ...(uno() < 0.6 && { content: elige([cacho(), null]) }), ...(uno() < 0.2 && { [elige(['reasoning_content', 'reasoning', 'thinking'])]: elige(['mm', '']) }), ...(uno() < 0.2 && { tool_calls: varias(entero(0, 2), sse ? llama : () => ({ function: { name: 'usa', arguments: { a: 1 } } })) }) });
    return varias(entero(0, 9), () => elige([
      () => pon(sse ? { choices: [{ delta: parte(), ...(uno() < 0.15 && { finish_reason: elige(['stop', 'length', null]) }) }] } : { model: 'q', message: parte(), done: false }),
      () => pon(sse ? { choices: [{ delta: parte() }] } : { message: parte() }),
      () => pon(sse ? { choices: [], prompt_progress: { total: elige([0, 10, 3]), processed: entero(0, 12) } } : { message: { content: '' }, prompt_progress: { total: 4, processed: 1 } }),
      () => (uno() < 0.4 ? pon(sse ? { choices: [], usage: { prompt_tokens: 3 }, timings: { cache_n: 1 } } : { model: 'q', message: { content: '' }, done: true, done_reason: 'stop', eval_count: 4 }) : sse ? 'data: [DONE]' : ''),
      () => (uno() < 0.1 ? elige(sse ? ['error: {"code": 503, "message": "Loading"}', 'data: {"error": {"code": "mal"}}', 'data: {mal'] : ['{"error": "no"}', '{mal']) : sse ? elige([': vivo', 'event: x', '']) : ''),
    ])());
  };
  for (let i = 0; i < cuantos; i++) {
    const sse = uno() < 0.6, todo = lineas(sse).map((l) => `${l}${elige(['\n', '\n', '\r\n', '\n\n'])}`).join('') + (uno() < 0.1 ? '{"a"' : '');
    const cortes = [0, ...varias(entero(0, 4), () => entero(0, todo.length)).sort((a, b) => a - b), todo.length];
    yield ['monta', cortes.slice(1).map((c, k) => todo.slice(cortes[k], c).toWellFormed()), sse];
  }
  for (const i of ['es', 'en']) for (const de of ['api.uno.es', '192.168.1.5:11434', '']) yield ['diceFotos', i, de];
  const SITIOS = ['http://localhost:11434/v1', 'http://127.0.0.1:1234/v1/', 'http://[::1]:80/', 'https://api.uno.es/v1', 'https://api.uno.es/v1/', 'https://API.uno.es:443/v1//', 'https://api.uno.es/v1?clave=x#y', 'https://api.uno.es', 'https://api.uno.es/v2', 'http://api.uno.es/v1', 'https://api.uno.es:8443/v1', 'http://192.168.1.5:11434', 'https://ñandú.es/año', 'https://uno:dos@api.uno.es/v1', 'no es', '', 'http://mia.localhost:1234/v1', 'http://mia.LOCALHOST./v1'].flatMap((url) => [{ url }, { url, nube: 'ollama.com' }, { url, modelo: 'gpt-oss:120b-cloud' }, { url, modelo: 'cloudy' }]);
  const HABIA = [undefined, undefined, '{', 'null', '{}', '{"https://api.uno.es/v1":"si"}', '{"https://api.uno.es/v1":"no","otra":"si"}', '{"https://api.uno.es/v1":"quizá"}', '{"por ollama.com":"si","http://127.0.0.1:1234/v1":"no"}', '{"https://api.uno.es/v1":true,"https://api.uno.es":"si"}'];
  for (const habia of HABIA) yield ['fotos', { habia }, SITIOS.map((x) => ['fuera', x])];
  for (let i = 0; i < cuantos / 4; i++) yield ['fotos', { habia: elige(HABIA) }, varias(entero(1, 5), () => { const que = elige(['fuera', 'deja', 'deja', 'apunta']); return [que, elige(SITIOS), que === 'deja' ? elige([true, false, null]) : uno() < 0.5]; })];
  const dato = (n = 2) => elige([() => entero(-5, 99), () => elige(['hola', 'true', 'sí', '5', '', ' 7 ', '0x10', 'NaN', 'Enviar', 'pulsa Enviar', '{"accion":"pulsa"}', "{a: 'b'}", '[1,2]', 'a;b\nc']), () => uno() < 0.5, () => null, () => 1.5, () => limpio(texto(5)), () => (n ? varias(entero(0, 3), () => dato(n - 1)) : 'x'), () => (n ? Object.fromEntries(varias(entero(0, 3), () => [elige(['a', 'accion', 'action', 'en', 'text', 'name', 'tool', 'arguments', 'function', 'nombre', 'pasos', '1']), dato(n - 1)])) : 7)])();
  const roto = () => { let t = uno() < 0.5 ? elige(ROTOS) : JSON.stringify(dato(3)); const r = uno(); if (r < 0.2) t = t.slice(0, entero(0, t.length)); else if (r < 0.35) t = t.replaceAll('"', "'"); else if (r < 0.5) t = t.replace(/"([a-z]+)":/g, '$1:'); else if (r < 0.6) t = t.replace(/\btrue\b/g, 'True').replace(/\bnull\b/g, 'None').replace(/\}/g, ',}'); else if (r < 0.7) { const i = entero(0, t.length); t = t.slice(0, i) + elige([',', ':', '"', "'", '\\', '{', ']', ' ', '\\u']) + t.slice(i); } return limpio(t); };
  const paso = () => elige([() => ({ accion: elige(['pulsa', 'click', 'Type', 'fill', 'nada', 'tap', 'escribe', 5]), [elige(['en', 'target', 'selector', 'nombre'])]: elige(['Enviar', 'button "Sí"', 3, null, { a: 1 }]), ...(uno() < 0.4 && { [elige(['texto', 'value', 'text', 'key'])]: elige(['Ana', 7, true, ['x']]) }) }), () => elige(['pulsa Enviar', '1. pulsa: Enviar', '- click "Enviar"', 'escribe "Ana" en "Nombre"', "escribe 'Ana' en Nombre", 'escribe Ana', 'tecla Enter', 'press: "Tab"', 'rueda', 'atrás', 'nada', '', '  ', 'espera 5', 'write «ñ» en «Año»', '{"action":"click","target":"Sí"}', "{accion: 'pulsa', en: 'No'", '3) abre https://uno.es/a?b=1']), () => dato(1)])();
  const args = () => elige([() => ({ pasos: varias(entero(0, 3), paso) }), () => ({ pasos: elige(['pulsa Enviar\nescribe "a" en "b"', '[{"accion":"pulsa","en":"x"}]', 'pulsa A; pulsa B;', paso()]), foto: dato(0) }), () => varias(entero(0, 3), paso), paso, () => JSON.stringify({ pasos: [paso()] }), () => ({ titulo: dato(1), n: dato(1), x: dato(0), si: elige([true, 'true', 'Sí', 'SI', 1, 0, 'no', null, [true]]), l: elige(['a\nb', ['a', 1, null], 'x;y; ', '["a"', 5, { a: 1 }]), o: dato(2) }), () => roto(), () => dato(2)])();
  const llamada = () => { const j = { [elige(['name', 'tool', 'herramienta', 'function'])]: elige(['usa', 'apunta', 'otra', 'mcp__t__usa', 5]), [elige(['arguments', 'parameters', 'args', 'input', 'argumentos'])]: args() }; return elige([j, { function: { name: 'usa', arguments: args() } }, [j, { name: 'apunta' }]]); };
  const dicho = () => { const j = JSON.stringify(llamada()); return limpio(elige([() => `Voy.\n<tool_call>\n${j}\n</tool_call>`, () => `<tool_call>${j}</tool_call><tool_call>${JSON.stringify(llamada())}`, () => `[TOOL_CALLS] ${j}`, () => `[TOOL_CALLS] [${j}]`, () => `Hago esto:\n\`\`\`json\n${j}\n\`\`\``, () => `\`\`\`tool_call\n${roto()}\n\`\`\``, () => `Pues ${j.replaceAll('"', "'")}`, () => `texto ${j}, y más`, () => `<function=usa>\n<parameter=pasos>\npulsa Enviar\n</parameter>\n<parameter=foto>true</parameter>\n</function>`, () => `<function=apunta><parameter=titulo>uno<parameter=n>5</function><function=otra></function>`, () => `<think>${j}</think>Ya está`, () => `<think>pienso ${j}`, () => limpio(texto(20)), () => ''])()); };
  const modelo = () => ({ id: `m${entero(0, 9)}`, ...(uno() < 0.8 && { pesa: elige([0, 5, 10, 20, 20, 40]) }), ...(uno() < 0.5 && { manos: uno() < 0.5 }), ...(uno() < 0.5 && { encendido: uno() < 0.5 }), ...(uno() < 0.5 && { ojos: elige([true, false, null]) }), ...(uno() < 0.3 && { nube: 'ollama.com' }) });
  const mensajes = (n = entero(1, 5), fotos = true) => [{ role: 'system', content: 'Eres «algo»' }, { role: 'user', content: 'haz ñ 😀' }, ...varias(n, () => elige([() => ({ role: 'assistant', content: limpio(texto(9)), ...(uno() < 0.7 && { tool_calls: varias(entero(1, 2), () => ({ id: `t${entero(0, 3)}`, name: 'usa', arguments: { pasos: [paso()] } })) }) }), () => ({ role: 'tool', name: 'usa', id: 't0', content: uno() < 0.4 ? 'largo '.repeat(entero(30, 90)) : 'hecho' }), () => ({ role: 'user', content: 'mira', ...(fotos && uno() < 0.7 && { fotos: varias(entero(0, 2), () => elige(['/9j/abc', 'iVBOR'])) }) })])())];
  const una = () => ({ url: elige(['http://127.0.0.1:11434/v1', 'http://localhost:1234/v1', 'http://uno.es/v1']), nombre: elige(['Ollama', 'LM «ñ»']), modelo: elige(['q', 'q', 'q:cloud']), ...(uno() < 0.1 && { nube: 'uno.es' }), ...(uno() < 0.4 && { dejaFotos: true }), ...(uno() < 0.4 && { ollama: true }), ...(uno() < 0.6 && { casa: true }), ...(uno() < 0.3 && { piensa: true }), memoria: 8192, ...(uno() < 0.2 && { sinManos: true }), ...(uno() < 0.2 && { sinOjos: true }), ...(uno() < 0.2 && { quita: ['temperature'] }) });
  const mas = () => ({ ...(uno() < 0.6 && { herramientas: MANOS }), ...(uno() < 0.3 && { forma: FORMAS[1] }), ...(uno() < 0.3 && { tope: 600 }), ...(uno() < 0.2 && { suelta: 0.7 }) });
  const queja = () => ({ estado: elige([400, 401, 404, 500]), texto: elige([JSON.stringify({ error: { message: 'model does not support tools' } }), JSON.stringify({ error: 'unknown field chat_template_kwargs' }), JSON.stringify({ message: 'this model has no vision' }), 'temperature is   not\nallowed', '{"error":{}}', 'null', '{"error":{"message":"max_tokens no"}}', 'think', 'tool_choice', 'response_format is bad', '<html>', '', '[]', 'x'.repeat(400)]) });
  const contesta = (o) => { const m = elige([() => ({ role: 'assistant', content: dicho() }), () => ({ content: elige([null, '', [{ type: 'text', text: 'ho' }, { text: 'la' }, {}]]), tool_calls: varias(entero(0, 2), () => ({ ...(uno() < 0.6 && { id: elige(['c1', '']) }), function: { name: elige(['usa', 'apunta', 'mcp__t__usa', 'otra']), arguments: elige([args(), JSON.stringify(args())]) } })) }), () => undefined])(), largo = elige(['stop', 'length', undefined]); return { estado: 200, texto: uno() < 0.03 ? '<html>' : JSON.stringify(o ? { message: m, done_reason: largo, ...(uno() < 0.6 && { prompt_eval_count: 12, eval_count: 5, prompt_eval_duration: 1234567, eval_duration: 9e6 }) } : { choices: m ? [{ message: m, finish_reason: largo }] : elige([[], undefined]), ...(uno() < 0.6 && { usage: { prompt_tokens: 20, completion_tokens: 3, ...(uno() < 0.5 && { prompt_tokens_details: { cached_tokens: 9 } }) } }), ...(uno() < 0.4 && { timings: { cache_n: 4, prompt_ms: 12.5, predicted_ms: 7 } }) }) }; };
  for (const t of [...ROTOS, ...TEXTOS.map(limpio)]) { yield ['flojo', t]; yield ['leeJSON', `Toma: ${t}`]; yield ['delTexto', t, ['usa']]; for (const f of FORMAS) yield ['endereza', t, f]; }
  /** Lo que contesta la IA en cada turno de un encargo. Muchas veces repite, o habla sin hacer nada. */
  const marcha = (o) => { const fijo = contesta(o), dilo = (t, llama) => ({ estado: 200, texto: JSON.stringify((() => { const m = { content: t, ...(llama && { tool_calls: llama }) }, usage = { prompt_tokens: elige([0, 300, 900, 4000]), completion_tokens: 3 }; return o ? { message: m, done_reason: 'stop', prompt_eval_count: usage.prompt_tokens, eval_duration: 9e6 } : { choices: [{ message: m, finish_reason: elige(['stop', 'length']) }], usage, timings: { predicted_ms: 7 } }; })()) });
    const uno1 = (n) => ({ id: `c${n}`, function: { name: 'usa', arguments: JSON.stringify({ pasos: [{ accion: 'pulsa', en: `b${n}` }] }) } }), repetido = entero(0, 2);
    return varias(entero(0, 12), () => elige([() => contesta(o), () => fijo, () => dilo('', [uno1(repetido)]), () => dilo('', [uno1(repetido)]), () => dilo('Voy', [uno1(entero(0, 9))]), () => dilo('Voy', [uno1(entero(0, 3)), uno1(entero(0, 3))]), () => dilo(elige(['FIN', 'Ya está. FIN', 'FINAL', '', 'Hola']))])()); };
  yield ['flojo', '['.repeat(3000)]; yield ['flojo', '['.repeat(900)];
  for (let i = 0; i < cuantos; i++) {
    yield ['flojo', roto()]; yield ['leeJSON', elige([roto(), `\`\`\`json\n${roto()}\n\`\`\``])]; yield ['delTexto', dicho(), ['usa', 'apunta', 'otra']]; yield ['endereza', args(), elige(FORMAS)]; yield ['elige', varias(entero(0, 6), modelo), elige([0, 10, 15, 100])];
    if (i % 4) continue; yield ['pequena', { modelo: elige(['qwen3.5:4b', 'gemma4:E2B', 'x-9B-q4', 'llama-70b', '10b', '10,5b', 'v2.5-32b-3b', 'gpt-oss:120b', 'mixtral-8x7b', 'q4b8', '4bit', '0b', 'nada', 'ñ7b', undefined, `${limpio(texto(3))}${entero(0, 20)}b`]), ...(uno() < 0.6 && { pesa: elige([0, 3e9, 7e9, 9e9]) }), casa: uno() < 0.8 }]; yield ['prepara', { ...una(), ...(uno() < 0.5 && { memoria: undefined }), ...(uno() < 0.4 && { cabe: 4096 }) }, elige([8, 28, 29, 64]) * 2 ** 30]; yield ['encoge', mensajes(entero(0, 20)), elige([0, 200, 1000, 5000, 1e5]), elige(['', 'Lo de antes'])];
    yield ['manda', una(), mensajes(), mas()]; const x = una(); yield ['turno', x, mensajes(), mas(), [...varias(entero(0, 3), queja), contesta(x.ollama)]];
    const y = { ...una(), memoria: elige([4000, 5000, 8192, 32768]), ...(uno() < 0.2 && { ojos: false }) }; delete y.sinManos;
    yield ['encarga', y, `Prueba «${limpio(texto(6))}»`, entero(0, 9), { herramientas: MANOS, tope: elige([1e9, 1e9, 1e9, 1e9, -1]), resumen: elige(['', 'Lo de antes']), hechos: varias(entero(1, 4), () => elige([{ texto: 'hecho' }, { texto: 'hecho' }, { texto: 'largo '.repeat(entero(30, 900)) }, { texto: 'mira', foto: elige(['/9j/abcd', 'iVBORw==']) }, ...(uno() < 0.2 ? [{ fallo: 'se ha cerrado' }] : [])])) }, marcha(y.ollama), elige(['es', 'es', 'en'])];
  }
}
