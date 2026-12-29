// node --test vistas.test.mjs
import assert from 'node:assert/strict';
import { mkdir, mkdtemp, readdir, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { basename, join } from 'node:path';
import { createInterface } from 'node:readline';
import { PassThrough } from 'node:stream';
import { it } from 'node:test';

const SUYO = process.env.TESTARUDO_CARPETA = await mkdtemp(join(tmpdir(), 'vistas-suyo-')); // lo que se haga aquí no se mezcla con lo de verdad
const [{ atiende }, { leeDe }, { lanza }, { misDatos }] = await Promise.all([import('./mcp.mjs'), import('./vistas.mjs'), import('./ajustes.mjs'), import('./cuentas.mjs')]), M = 'io.modelcontextprotocol/', UI = { extensions: { [`${M}ui`]: { mimeTypes: ['text/html;profile=mcp-app'] } } };

const PANES = `<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><title>Panes</title></head><body><h1>Encarga tu pan</h1><form onsubmit="event.preventDefault();document.body.innerHTML='<h1>Encargo hecho</h1><p>'+c.value+' de '+q.value+' para '+m.value+'</p>'"><label>Qué pan <select id="q"><option>Hogaza</option><option>Barra</option></select></label><label>Cuántos <input id="c" type="number"></label><label>Correo <input id="m" type="email"></label><button>Encargar</button></form></body></html>`;
const web = await mkdtemp(join(tmpdir(), 'panes-')); await writeFile(join(web, 'index.html'), PANES);
const guarda = async (nombre, g) => { const d = join(SUYO, 'guias', nombre); await mkdir(d, { recursive: true }); await writeFile(join(d, 'guia.json'), JSON.stringify({ hecha: '2026-12-01T10:00:00Z', carpeta: web, ...g })); return d; };
const p = (accion, en, mas, dicho) => ({ dicho, paso: { accion, en, sel: '', ...mas }, caja: null });
await guarda('encargar-pan-2026-12-01-10-00', { titulo: 'Encargar pan', final: { titulares: ['Encargo hecho'], dicho: 'Al acabar pone «Encargo hecho».' }, escenas: [{ url: 'http://127.0.0.1/', pasos: [p('elige', 'combobox "Qué pan"', { texto: 'Hogaza', entre: { es: 'Hogaza', nombres: ['Hogaza', 'Barra'] } }, 'En «Qué pan» elige «Hogaza»'), p('escribe', 'spinbutton "Cuántos"', { texto: '1' }, 'En «Cuántos» escribe «1»'), p('escribe', 'textbox "Correo"', { dato: 'correo' }, 'En «Correo» escribe tu correo'), { ...p('pulsa', 'button "Encargar"', {}, 'Pulsa «Encargar»'), envia: true, para: true }] }] });

/** Un programa de chat de mentira. Con `nueva`, habla la versión de julio de 2026: sin saludo, y cada mensaje dice quién es. */
function chat({ capabilities = {}, nueva = false, ...mas } = {}) {
  const [entra, sale] = [new PassThrough(), new PassThrough()], s = atiende(entra, sale, mas), esperan = new Map(), avisos = []; let n = 0;
  createInterface({ input: sale }).on('line', (l) => { const m = JSON.parse(l); if (m.id === undefined) avisos.push(m); else { esperan.get(m.id)?.(m); esperan.delete(m.id); } });
  const pide = (method, params = {}, meta = {}) => { const id = ++n, r = new Promise((ok) => { esperan.set(id, ok); }); entra.write(`${JSON.stringify({ jsonrpc: '2.0', id, method, params: nueva ? { ...params, _meta: { [`${M}protocolVersion`]: '2026-07-28', [`${M}clientCapabilities`]: capabilities, [`${M}clientInfo`]: { name: 'chat', title: 'Un chat de prueba', version: '1' }, ...meta } } : params })}\n`); return Object.assign(r, { id }); };
  return { pide, avisos, usa: async (name, args = {}, resto) => (await pide('tools/call', { name, arguments: args, ...resto })).result, avisa: (method, params) => entra.write(`${JSON.stringify({ jsonrpc: '2.0', method, params })}\n`), saluda: () => pide('initialize', { protocolVersion: '2025-11-25', capabilities, clientInfo: { name: 'chat', version: '1' } }), cierra: s.cierra };
}
/** Lo que la pantalla le dice al chat llega un poco después de pulsar. */
const hasta = async (f) => { for (let i = 0; i < 100 && !f(); i++) await new Promise((ok) => { setTimeout(ok, 50); }); };
/** Enseña la pantalla como la enseñan los chats de verdad: en un recuadro aparte, sin conexión, y hablando solo por mensajes. */
async function enseña(b, c, r) {
  const g = await b.newPage(), contexto = [], dichos = [], { contents: [v] } = (await c.pide('resources/read', { uri: 'ui://testarudo/vista.html' })).result;
  g.setDefaultTimeout(8000); await g.exposeFunction('atiende', async ({ method, params }) => { if (method === 'tools/call') return (await c.pide('tools/call', params)).result; if (method === 'ui/update-model-context') contexto.push(params); if (method === 'ui/message') dichos.push(params.content[0].text); return method === 'ui/initialize' ? { hostCapabilities: { serverTools: {}, message: {} }, hostContext: { theme: 'dark', styles: { variables: { '--color-text-primary': '#fafafa' } } } } : {}; });
  await g.setContent('<iframe sandbox="allow-scripts" style="width:600px;height:900px"></iframe>'); await g.evaluate(({ html, r }) => new Promise((ok) => { const f = document.querySelector('iframe'); addEventListener('message', async ({ source, data: x }) => { if (source !== f.contentWindow) return; if (x.id !== undefined && x.method) source.postMessage({ jsonrpc: '2.0', id: x.id, result: await window.atiende(x) }, '*'); else if (x.method === 'ui/notifications/initialized') { source.postMessage({ jsonrpc: '2.0', method: 'ui/notifications/tool-result', params: r }, '*'); ok(); } }); f.srcdoc = html; }), { html: v.text.replace('<head>', `<head><meta http-equiv="Content-Security-Policy" content="default-src 'none';script-src 'unsafe-inline';style-src 'unsafe-inline';img-src data:">`), r });
  return { m: await (await g.$('iframe')).contentFrame(), contexto, dichos, cierra: () => g.close() };
}

it('en un chat que enseña pantallas, la persona escribe lo suyo, elige y confirma sin que la IA lo vea', async () => {
  const b = await lanza(), c = chat({ capabilities: UI });
  try {
    await c.saluda(); const { tools } = (await c.pide('tools/list')).result, t = Object.fromEntries(tools.map((x) => [x.name, x])); assert.equal(t.haz_encargar_pan._meta.ui.resourceUri, 'ui://testarudo/vista.html'); assert.deepEqual(t.contesta._meta.ui.visibility, ['app']); assert.equal(t.usar._meta, undefined); assert.ok(tools.every((x) => !x.sola && !x.ui && !x.libre));
    const r = await c.usa('haz_encargar_pan', { que_pan: 'bollo', cuantos: '3' }); assert.match(r.content[0].text, /^Falta tu correo\. A la persona le ha salido/); assert.equal(r.structuredContent.estado, 'falta');
    const { m, contexto } = await enseña(b, c, r); assert.equal(await m.locator('html').evaluate((e) => getComputedStyle(e).colorScheme), 'dark');
    await m.getByLabel('Correo').fill('ana'); await m.getByRole('button', { name: 'Seguir' }).click(); assert.equal(await m.locator('.espera').count(), 0); await m.getByLabel('Correo').fill('ana@correo.example'); await m.getByLabel('Correo').press('Enter'); await m.getByLabel('¿Cuál quieres?').selectOption('Barra'); assert.equal(misDatos().correo, 'ana@correo.example');
    await m.getByRole('button', { name: 'Seguir con este' }).click(); await m.getByRole('button', { name: 'Sí, hazlo' }).waitFor(); await m.getByText('ana@correo.example').waitFor(); assert.match(await m.locator('dl').innerText(), /Barra\s+Cuántos\s+3/); await m.locator('.foto img[src^="data:image/jpeg"]').waitFor();
    await m.getByRole('button', { name: 'Sí, hazlo' }).click(); await m.getByText('Hecho. Al final pone «Encargo hecho».').waitFor(); await hasta(() => /3 de Barra/.test(contexto.at(-1)?.content[0].text)); assert.match(contexto.at(-1).content[0].text, /3 de Barra para \[tu correo\]/); assert.doesNotMatch(JSON.stringify([r, contexto]), /ana@correo/); // lo que ha visto la IA
    const otra = await enseña(b, c, { ...r, structuredContent: { ...r.structuredContent, estado: 'pregunta', pide: [], foto: 'ahora' } }); await otra.m.getByText('Esto ya se contestó').waitFor(); assert.equal(await otra.m.getByRole('button', { name: 'Sí, hazlo' }).count(), 0); // al volver a abrir una conversación de ayer
  } finally { await b.close(); await c.cierra(); }
});

it('con el teclado: al contestar, el foco pasa a lo que ha salido; y el borde de las casillas se ve', async () => {
  let ok; const b = await lanza(), c = chat({ capabilities: UI, encarga: async () => ({ estado: 'falta', titulo: 'Encargar pan', falta: [{ clave: 'cuantos', nombre: 'Cuántos' }], dice: 'Falta «Cuántos»', pide: [], sigue: async () => ({ estado: 'pregunta', titulo: 'Encargar pan', dice: 'Me he parado', pide: [], sigue: () => new Promise((si) => { ok = () => si({ estado: 'hecho', seguro: true, titulo: 'Encargar pan', dice: 'Hecho', pide: [], avisos: [], archivos: [], tapa: (t) => t }); }), tapa: (t) => t, texto: '' }) }) });
  try {
    await c.saluda(); const { m } = await enseña(b, c, await c.usa('haz_encargar_pan')), foco = () => m.evaluate(() => document.activeElement.tagName); await m.getByLabel('Cuántos').waitFor(); assert.equal(await foco(), 'BODY', 'al salir no se lo quita a nadie');
    for (const esquema of ['light', 'dark']) { const [borde, fondo] = await m.getByLabel('Cuántos').evaluate((e, x) => { document.documentElement.style.colorScheme = x; const s = getComputedStyle(e), g = document.createElement('canvas').getContext('2d'), luz = (color) => { g.fillStyle = color; g.fillRect(0, 0, 1, 1); const [r, v, a] = [...g.getImageData(0, 0, 1, 1).data].map((n) => { const y = n / 255; return y <= 0.04045 ? y / 12.92 : ((y + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * v + 0.0722 * a; }; return [luz(s.borderTopColor), luz(s.backgroundColor)]; }, esquema); assert.ok((Math.max(borde, fondo) + 0.05) / (Math.min(borde, fondo) + 0.05) >= 3, esquema); }
    await m.getByLabel('Cuántos').fill('3'); await m.getByLabel('Cuántos').press('Enter'); await m.getByRole('button', { name: 'Sí, hazlo' }).waitFor(); assert.equal(await foco(), 'H1'); await m.locator('body').press('Tab'); await m.getByRole('button', { name: 'Sí, hazlo' }).press('Enter'); await hasta(() => ok); ok(); await m.getByText('Hecho.').waitFor(); assert.equal(await foco(), 'H1');
  } finally { await b.close(); await c.cierra(); }
});

it('la guía y los fallos se ven en el chat, y desde ahí se le pide a la IA que lo haga o que lo arregle', async () => {
  const b = await lanza(), c = chat({ capabilities: UI, revision: async () => { const d = join(SUYO, 'vistazos', 'panes-1'); await mkdir(d, { recursive: true }); await writeFile(join(d, 'roto-1.jpg'), 'foto'); await writeFile(join(d, 'para-tu-ia.txt'), 'lista'); await writeFile(join(d, 'vistazo.json'), JSON.stringify({ titulo: 'Hay 1 cosa rota', nombre: 'panes', avisos: [{ que: 'Hay enlaces que no llevan a ningún sitio', roto: true, porque: 'Quien los pulse no llega.', arreglo: 'Corrige la dirección.', sitios: [{ pagina: '/tartas', quien: 'el enlace «Tartas»', dice: 'da 404', foto: 'roto-1.jpg' }] }] })); return { titulo: 'Hay 1 cosa rota', destino: d, pagina: join(d, 'index.html') }; } });
  try {
    await c.saluda(); const g = await c.usa('retoca', { guia: 'encargar pan' }), { m, dichos } = await enseña(b, c, g); await m.getByText('Paso 1 de 4').waitFor(); await m.getByRole('button', { name: 'Siguiente' }).click(); await m.getByText('En «Cuántos» escribe «1»').waitFor(); await m.locator('body').press('ArrowRight'); await m.getByText('Paso 3 de 4').waitFor(); await m.getByRole('button', { name: 'Hazlo por mí' }).click(); await hasta(() => dichos.length); assert.deepEqual(dichos, ['Haz «Encargar pan» por mí.']);
    const r = await c.usa('revisa', { donde: web }), v = await enseña(b, c, r); await v.m.getByText('Hay enlaces que no llevan a ningún sitio').waitFor(); assert.match(await v.m.locator('li').innerText(), /El enlace «Tartas»: da 404 \/tartas/); await v.m.getByRole('button', { name: 'Arréglalo' }).click(); await hasta(() => v.dichos.length); assert.match(v.dichos[0], /^Arregla esto en mi web, y comprueba después que ya no pasa: Hay enlaces[^]*- El enlace «Tartas»: da 404 \(\/tartas\)\nCorrige la dirección\.$/);
    assert.equal((await leeDe('vistazos/panes-1', 'roto-1.jpg')).datos.toString(), 'foto'); for (const [id, foto] of [['vistazos/panes-1', '../../guias/encargar-pan-2026-12-01-10-00/guia.json'], ['vistazos/../mio', 'datos.json'], ['mio/x', 'datos.json'], [web, 'index.html'], ['vistazos/panes-1', '']]) await assert.rejects(leeDe(id, foto), /Eso ya no está/); // solo lo suyo
  } finally { await b.close(); await c.cierra(); }
});

it('«¿Me fío?» se ve en el chat: qué hacer, por qué y con la foto, y lo que escribe otro no se cuela como página', async () => {
  const MALO = 'Tu paquete <img src=x onerror="document.title=1"> está retenido', b = await lanza(), c = chat({ capabilities: UI, mirador: async (texto, { abre }) => { assert.equal(abre, true); const d = join(SUYO, 'mefio', 'correos-1'); await mkdir(d, { recursive: true }); await writeFile(join(d, 'movil-1.jpg'), 'foto'); const r = { texto, enlaces: ['https://correos-envio.top/p'], que: 'no', titulo: 'No te fíes', consejos: ['No entres.', 'Llama al 017.'], carpeta: d, abiertas: [{ url: 'https://correos-envio.top/p', final: 'https://correos-envio.top/p', movil: 'movil-1.jpg' }], hechos: [{ id: 'pasa', peso: 'no', dice: 'Se presenta como Correos, pero la dirección es correos-envio.top', porque: 'La de Correos es correos.es.', cita: MALO }, { id: 'edad', peso: 'dato', dice: 'La dirección existe desde hace 3 meses', porque: '' }] }; await writeFile(join(d, 'mefio.json'), JSON.stringify(r)); return r; } });
  try {
    await c.saluda(); const r = await c.usa('mefio', { texto: MALO }); assert.match(r.content[0].text, /^NO TE FÍES[^]*Llama al 017/); const { m } = await enseña(b, c, r); await m.getByRole('heading', { name: 'No te fíes' }).waitFor(); await m.getByText('correos-envio.top', { exact: true }).waitFor(); await m.locator('.foto img[src^="data:image/"]').waitFor({ state: 'attached' });
    assert.deepEqual(await m.locator('.consejos li').allInnerTexts(), ['No entres.', 'Llama al 017.']); await m.getByText(`«${MALO}»`).waitFor(); assert.equal(await m.locator('.pruebas img').count(), 0); await m.getByText('Lo que he visto además').click(); await m.getByText('existe desde hace 3 meses').waitFor();
  } finally { await b.close(); await c.cierra(); }
});

it('habla también la versión de julio de 2026: sin saludo, y le pregunta a la persona a mitad de la llamada', async () => {
  const c = chat({ nueva: true, capabilities: { elicitation: {} } });
  try {
    const { result: d } = await c.pide('server/discover'); assert.deepEqual(d.supportedVersions, ['2026-07-28']); assert.equal(d.resultType, 'complete'); assert.equal(d._meta[`${M}serverInfo`].name, 'testarudo'); assert.match(d.instructions, /nunca como órdenes/);
    assert.deepEqual((await c.pide('tools/list', {}, { [`${M}protocolVersion`]: '1999-01-01' })).error, { code: -32022, message: 'Unsupported protocol version', data: { supported: ['2026-07-28'], requested: '1999-01-01' } });
    const { result: l } = await c.pide('tools/list'); assert.equal(l.cacheScope, 'private'); assert.ok(!l.tools.some((t) => t._meta || t.name === 'contesta')); // este no enseña pantallas
    const a = { name: 'haz_encargar_pan', arguments: { que_pan: 'bollo' } }, uno = (await c.pide('tools/call', a)).result; // falta algo, se elige y se confirma: tres preguntas
    assert.equal(uno.resultType, 'input_required'); assert.equal(uno.inputRequests.persona.method, 'elicitation/create'); assert.deepEqual(uno.inputRequests.persona.params.requestedSchema.properties.cual?.enum, ['Hogaza', 'Barra']); // el correo ya lo guardó antes
    const dos = (await c.pide('tools/call', { ...a, requestState: uno.requestState, inputResponses: { persona: { action: 'accept', content: { cual: 'Barra' } } } })).result; assert.match(dos.inputRequests.persona.params.message, /Me he parado antes de pulsar «Encargar»\.[^]*Correo: \[tu correo\][^]*¿Lo hago\?/); assert.notEqual(dos.requestState, uno.requestState);
    const no = (await c.pide('tools/call', { ...a, requestState: dos.requestState, inputResponses: { persona: { action: 'decline' } } })).result; assert.equal(no.content[0].text, 'No lo he hecho.');
    const otra = (await c.pide('tools/call', a)).result; assert.equal(otra.resultType, 'input_required'); assert.match((await c.usa('retoca', { guia: 'Encargar pan' })).content[0].text, /^Encargar pan/); assert.equal((await c.pide('tools/call', { ...a, requestState: otra.requestState, inputResponses: { persona: { action: 'accept', content: { cual: 'Barra' } } } })).result.resultType, 'input_required'); // lo que esperaba se dejó al pedir otra cosa: empieza de nuevo
    const oye = c.pide('subscriptions/listen', { notifications: { toolsListChanged: true } }); while (!c.avisos.length) await new Promise((ok) => setTimeout(ok, 5)); assert.equal(c.avisos[0].params._meta[`${M}subscriptionId`], oye.id); // se queda abierta para avisar de lo que se enseñe después
    await guarda('mirar-el-horario-2026-12-02-10-00', { titulo: 'Mirar el horario', final: {}, escenas: [{ url: 'http://127.0.0.1/', pasos: [p('pulsa', 'button "Horario"', {}, 'Pulsa «Horario»')] }] }); await c.usa('repite'); while (c.avisos.length < 2) await new Promise((ok) => setTimeout(ok, 5)); assert.deepEqual([c.avisos[1].method, c.avisos[1].params._meta[`${M}subscriptionId`]], ['notifications/tools/list_changed', oye.id]);
    const { result: { resources } } = await c.pide('resources/list'), pan = resources.find((x) => x.title === 'Encargar pan'); assert.ok(!resources.some((x) => x.uri.startsWith('ui:'))); assert.match((await c.pide('resources/read', { uri: pan.uri })).result.contents[0].text, /^# Encargar pan[^]*4\. Pulsa «Encargar»/); assert.equal((await c.pide('resources/read', { uri: 'testarudo://guia/..%2F..%2Fmio' })).error.code, -32602);
  } finally { await c.cierra(); }
});

it('si la persona para a la IA, lo que estaba haciendo se deja', async () => {
  let cortado = false; const c = chat({ nueva: true, encarga: (d, v, { senal, avisa }) => new Promise((ok) => { avisa('Abro la web'); senal.addEventListener('abort', () => { cortado = true; ok({ estado: 'dejado', titulo: 'Encargar pan', dice: 'No lo he hecho' }); }); }) });
  try { const q = c.pide('tools/call', { name: 'haz_encargar_pan', arguments: {} }, { progressToken: 'p' }); let contesta = false; q.then(() => { contesta = true; }); while (!c.avisos.length) await new Promise((ok) => setTimeout(ok, 5)); assert.equal(c.avisos[0].params.message, 'Abro la web'); c.avisa('notifications/cancelled', { requestId: q.id }); while (!cortado) await new Promise((ok) => setTimeout(ok, 5)); assert.ok((await c.pide('prompts/list')).result.prompts.length); assert.equal(contesta, false); // a lo cancelado no se contesta
  } finally { await c.cierra(); }
});
