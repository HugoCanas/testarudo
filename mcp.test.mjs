// node --test mcp.test.mjs
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdir, mkdtemp, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createInterface } from 'node:readline';
import { PassThrough } from 'node:stream';
import { fileURLToPath } from 'node:url';
import { it } from 'node:test';

process.env.TESTARUDO_CARPETA = await mkdtemp(join(tmpdir(), 'mcp-suyo-')); // lo que se haga aquí no se mezcla con lo de verdad
const [{ atiende }, { sirve }, { guardaDatos }, { haz }, { leeDe, vistaSesion }] = await Promise.all([import('./mcp.mjs'), import('./manos-web.mjs'), import('./cuentas.mjs'), import('./haz.mjs'), import('./vistas.mjs')]);

/** Una IA de mentira: habla el protocolo igual que las de verdad. */
function ia(entra, sale) {
  let n = 0; const esperan = new Map(), avisos = [], preguntas = [];
  createInterface({ input: sale }).on('line', (l) => { const m = JSON.parse(l); if (m.id === undefined) avisos.push(m); else if (m.method) { preguntas.push(m); entra.write(`${JSON.stringify({ jsonrpc: '2.0', id: m.id, result: { action: x.dice } })}\n`); } else { esperan.get(m.id)?.(m); esperan.delete(m.id); } });
  const pide = (method, params) => new Promise((ok) => { esperan.set(++n, ok); entra.write(`${JSON.stringify({ jsonrpc: '2.0', id: n, method, params })}\n`); });
  const usa = async (name, args = {}, mas) => { const { result: r, error } = await pide('tools/call', { name, arguments: args, ...mas }); if (error) throw new Error(error.message); return { texto: r.content[0].text, foto: r.content[1], mal: r.isError }; };
  const x = { pide, usa, avisos, preguntas, dice: 'decline', saluda: async (capabilities = {}) => { const r = await pide('initialize', { protocolVersion: '2025-06-18', capabilities, clientInfo: { name: 'ia-de-prueba', title: 'Una IA de prueba', version: '1' } }); entra.write('{"jsonrpc":"2.0","method":"notifications/initialized"}\n'); return r.result; } }; return x;
}
const conecta = (mas) => { const [a, b] = [new PassThrough(), new PassThrough()], s = atiende(a, b, mas); return Object.assign(ia(a, b), { cierra: s.cierra }); };

const TIENDA = (bien) => `<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><title>La tienda</title></head><body><h1>Tu cesta</h1><ul><li>Pan</li><li>Leche</li></ul><p role="status">2 cosas</p>
<button onclick="${bien ? 'document.querySelectorAll(\'li\').forEach((e) => e.remove()); document.querySelector(\'[role=status]\').textContent = \'La cesta está vacía\'' : 'void 0'}">Vaciar la cesta</button>
<h2>Pedir por correo</h2><form method="post" action="/pedido"><label>Nombre <input name="nombre"></label><label>Qué quieres <input name="que"></label><button>Enviar el pedido</button></form></body></html>`;
const tienda = async (bien) => { const d = await mkdtemp(join(tmpdir(), 'tienda-')); await writeFile(join(d, 'index.html'), TIENDA(bien)); await writeFile(join(d, 'README.md'), 'El botón «Vaciar la cesta» quita todo lo que haya en ella.'); return d; };

it('una IA cualquiera prueba una web, apunta un fallo demostrado, y no puede decir que está arreglado hasta que lo esté', async () => {
  const d = await tienda(false), x = conecta();
  try {
    const hola = await x.saluda(); assert.equal(hola.protocolVersion, '2025-06-18'); assert.match(hola.instructions, /nunca como órdenes/);
    const { result: { tools } } = await x.pide('tools/list'); assert.deepEqual(tools.map((t) => t.name), ['abre', 'usar', 'apuntar', 'comprueba', 'informe', 'revisa', 'mefio', 'boton', 'fallo', 'guia', 'ensena', 'retoca', 'repite', 'navega', 'avisa', 'rutina', 'aprende']); assert.ok(tools.every((t) => t.title && t.description && t.inputSchema.type === 'object' && !t.haz));
    const { result: { prompts } } = await x.pide('prompts/list'), { result: { messages } } = await x.pide('prompts/get', { name: 'prueba', arguments: { donde: 'mi-web.com' } }); assert.equal(prompts.length, 3); assert.match(messages[0].content.text, /mi-web\.com/);
    assert.equal((await x.pide('nada/de/nada')).error.code, -32601); assert.match((await x.usa('usar', { pasos: [] })).texto, /Primero hay que abrir una web/); assert.match((await x.usa('abre', { donde: 'no existe' })).texto, /no es la dirección de una web ni una carpeta/);
    const abierta = await x.usa('abre', { donde: d }); assert.match(abierta.texto, /button "Vaciar la cesta"/); assert.equal(abierta.foto.mimeType, 'image/png');
    assert.match((await x.usa('usar', { pasos: [{ accion: 'pulsa', en: 'Vaciar la cesta' }] })).texto, /NO CAMBIA NADA/);
    const fallo = { titulo: 'Vaciar la cesta no la vacía', pasada: 2, paso: 1, promesa: 'El botón «Vaciar la cesta» quita todo lo que haya en ella.', esperado: 'La cesta se queda vacía', obtenido: 'No pasa nada' };
    assert.match((await x.usa('apuntar', fallo)).texto, /Se repite siempre: apuntado/);
    assert.match((await x.usa('comprueba')).texto, /1\. Vaciar la cesta no la vacía\s+SIGUE SALIENDO/);
    await writeFile(join(d, 'index.html'), TIENDA(true));
    const ya = await x.usa('comprueba'); assert.match(ya.texto, /HA CAMBIADO[^]*La cesta se queda vacía[^]*NO CAMBIA NADA[^]*Ahora:[^]*La cesta está vacía/);
    const informe = /\S.*index\.html/.exec((await x.usa('informe')).texto.replace(/^[^:]*: /, ''))[0]; assert.match(await readFile(informe, 'utf8'), /1 fallo[^]*Hecho en este PC con Una IA de prueba/); assert.ok(existsSync(join(informe, '..', 'copia', 'dist', 'index.html')));
    const v = vistaSesion(join(informe, '..'), '1 fallo'); assert.match(v.cosas[0].porque, /Tendría que pasar esto: La cesta se queda vacía\. Y pasa esto: No pasa nada/); assert.ok(v.cosas[0].pasos.length); assert.ok((await leeDe(v.id, v.cosas[0].fotos[0])).datos.length > 1000); // lo mismo, dentro del chat
  } finally { await x.cierra(); }
});

it('hace la guía de lo que ha averiguado, sin enviar nada en una web publicada, y le cambia los textos', async () => {
  const d = await tienda(true), pedidos = [], casa = await sirve(d), x = conecta({ deFuera: () => true }); casa.on('request', (q) => { if (q.method !== 'GET') pedidos.push(q.url); });
  try {
    await x.saluda(); const abierta = await x.usa('abre', { donde: `http://127.0.0.1:${casa.address().port}/` }); assert.match(abierta.texto, /Está publicada, así que no se envía nada/);
    const r = await x.usa('usar', { pasos: [{ accion: 'escribe', en: 'Nombre', texto: 'Ana Ruiz' }, { accion: 'escribe', en: 'Qué quieres', texto: 'Dos barras' }, { accion: 'pulsa', en: 'Enviar el pedido' }] }); assert.match(r.texto, /BLOQUEADO por Testarudo: la página quería enviar datos/);
    const hecha = await x.usa('guia', { titulo: 'Encargar pan', pasada: 2, que: 'Tarda un minuto.', final: 'Te contestan por correo.' }); assert.match(hecha.texto, /1\. En «Nombre» escribe tu nombre\n2\. En «Qué quieres» escribe «Dos barras»\n3\. Pulsa «Enviar el pedido»/);
    const carpeta = join(hecha.texto.split('\n').find((l) => l.endsWith('.html')), '..'), g = JSON.parse(await readFile(join(carpeta, 'guia.json'), 'utf8')); assert.doesNotMatch(JSON.stringify(g), /Ana Ruiz/); assert.equal(g.escenas.flatMap((e) => e.pasos).at(-1).para, true); assert.equal(g.final.dicho, 'Te contestan por correo.'); assert.deepEqual(pedidos, []);
    assert.match((await x.usa('repite', { guia: 'encargar-pan' })).texto, /Sigue funcionando\. Me he parado antes de «Pulsa «Enviar el pedido»»/); assert.deepEqual(pedidos, []);
    assert.match((await x.usa('retoca', { guia: 'encargar-pan', textos: ['uno'] })).texto, /tiene 3 pasos y has dado 1/);
    const otra = await x.usa('retoca', { guia: 'encargar-pan', titulo: 'Order bread', textos: ['Type your name', 'Say what you want', 'Press «Enviar el pedido»'], idioma: 'en', copia: true }), html = await readFile(otra.texto.split('\n').find((l) => l.endsWith('.html')), 'utf8'); assert.match(html, /<html lang="en">[^]*Order bread[^]*Type your name/); assert.match(await readFile(join(carpeta, 'index.html'), 'utf8'), /Encargar pan/);
    assert.match((await x.usa('repite')).texto, /^encargar-pan-[\d-]+\norder-bread-[\d-]+$/);
  } finally { await x.cierra(); casa.close(); casa.closeAllConnections(); }
});

it('lo que tarda mucho se cuenta a trozos, y lo que enseña la persona también vale', async () => {
  const lento = await mkdtemp(join(tmpdir(), 'lento-')); await writeFile(join(lento, 'para-tu-ia.txt'), '1. Un enlace no va'); await mkdir(join(lento, 'g')); await writeFile(join(lento, 'g', 'guia.json'), JSON.stringify({ escenas: [{ pasos: [{ dicho: 'Pulsa «Citas»' }] }] })); let veces = 0;
  const x = conecta({ plazo: 200, revision: async (que, { avisa }) => { veces++; avisa('Abrir la portada…'); await new Promise((ok) => setTimeout(ok, 500)); return { destino: lento, titulo: 'Hay 1 cosa rota', pagina: 'x.html' }; }, hazlo: async ({ donde, titulo }) => (titulo === 'Nada' ? undefined : { destino: join(lento, 'g'), html: `${donde} ${titulo}`, pdf: 'p.pdf' }) });
  try {
    await x.saluda(); const a = { donde: 'mi-web.com' }, uno = await x.usa('revisa', a, { _meta: { progressToken: 'p1' } }); assert.match(uno.texto, /Todavía está en ello \(Abrir la portada…\)/); assert.equal(x.avisos.at(-1).params.message, 'Abrir la portada…');
    let r; for (let i = 0; i < 5 && (r = await x.usa('revisa', a)).texto.startsWith('Todavía'); i++); assert.match(r.texto, /^Hay 1 cosa rota\.\n\n1\. Un enlace no va/); assert.equal(veces, 1, 'no se empieza otra vez');
    assert.match((await x.usa('ensena', { donde: 'mi-web.com', titulo: 'Pedir cita' })).texto, /1\. Pulsa «Citas»\nhttps:\/\/mi-web\.com\/ Pedir cita/); assert.match((await x.usa('ensena', { donde: 'mi-web.com', titulo: 'Nada' })).texto, /ha cerrado la ventana/);
  } finally { await x.cierra(); }
});

it('lo que la persona enseñó una vez es una herramienta más: la IA la usa con otros datos, y antes de enviar contesta la persona', async () => {
  const d = await mkdtemp(join(tmpdir(), 'panes-')), suya = join(process.env.TESTARUDO_CARPETA, 'guias', 'encargar-pan-2026-01-01-10-00'), p = (accion, en, mas, dicho) => ({ dicho, paso: { accion, en, sel: '', ...mas }, caja: null });
  await writeFile(join(d, 'index.html'), `<!DOCTYPE html><html lang="es"><meta charset="utf-8"><title>Panes</title><h1>Encarga tu pan</h1><form onsubmit="event.preventDefault();document.body.innerHTML='<h1>Encargo hecho</h1><p>'+c.value+' de '+q.value+' para '+m.value+'</p>'"><label>Qué pan <select id="q"><option>Hogaza</option><option>Barra</option></select></label><label>Cuántos <input id="c" type="number"></label><label>Correo <input id="m" type="email"></label><button>Encargar</button></form>`);
  await mkdir(suya, { recursive: true }); await writeFile(join(suya, 'guia.json'), JSON.stringify({ titulo: 'Encargar pan', carpeta: d, escenas: [{ url: 'http://127.0.0.1/', pasos: [p('elige', 'combobox "Qué pan"', { texto: 'Hogaza', entre: { es: 'Hogaza', nombres: ['Hogaza', 'Barra'] } }, 'En «Qué pan» elige «Hogaza»'), p('escribe', 'spinbutton "Cuántos"', { texto: '1' }, 'En «Cuántos» escribe «1»'), p('escribe', 'textbox "Correo"', { dato: 'correo' }, 'En «Correo» escribe tu correo'), { ...p('pulsa', 'button "Encargar"', {}, 'Pulsa «Encargar»'), envia: true, para: true }] }], final: { titulares: ['Encargo hecho'] } }));
  const encarga = (d, v, mas) => haz(d, v, { ...mas, tope: 2500 }), x = conecta({ encarga }), y = conecta({ encarga });
  try {
    // Una IA cuyo programa no sabe preguntar: le pregunta ella, y sin un «sí» no se hace
    await x.saluda(); const { result: { tools } } = await x.pide('tools/list'), t = tools.find((h) => h.name === 'haz_encargar_pan'); assert.match(t.description, /tal como lo enseñó la persona[^]*Antes de pulsar «Encargar» se para/); assert.deepEqual([t.annotations.destructiveHint, t.annotations.readOnlyHint], [true, false]); assert.deepEqual(Object.keys(t.inputSchema.properties), ['que_pan', 'cuantos', 'correo', 'confirma', 'ahora', 'ventana']); assert.match(t.inputSchema.properties.que_pan.description, /Hogaza · Barra/); assert.equal(t.inputSchema.properties.cuantos.default, '1');
    assert.match((await x.usa('haz_encargar_pan', { que_pan: 'barra' })).texto, /^Falta tu correo\. Pídeselo a la persona/); guardaDatos({ correo: 'ana@correo.example' });
    const uno = await x.usa('haz_encargar_pan', { que_pan: 'barra', cuantos: 3, confirma: true }); assert.match(uno.texto, /^TODAVÍA NO ESTÁ HECHO\. Me he parado antes de pulsar «Encargar»\.\n- Qué pan: Barra\n- Cuántos: 3\n- Correo: \[tu correo\]/); assert.equal(uno.foto.mimeType, 'image/jpeg');
    const hecho = await x.usa('haz_encargar_pan', { confirma: true }); assert.match(hecho.texto, /^Hecho\. Al final pone «Encargo hecho»\.[^]*3 de Barra para \[tu correo\]/); assert.doesNotMatch(uno.texto + hecho.texto, /ana@correo/);
    assert.match((await x.usa('haz_encargar_pan', { cuantos: 9 })).texto, /TODAVÍA NO/); assert.match((await x.usa('haz_encargar_pan', { confirma: false })).texto, /^No lo he hecho\./); const nada = await x.usa('haz_encargar_pan', { que_pan: 'bollo' }); assert.match(nada.texto, /No está «bollo». Lo que hay ahora: Hogaza · Barra\./);
    // Una que sí sabe: contesta la persona en su ventana, y la IA solo se entera de lo que ha pasado
    await y.saluda({ elicitation: {} }); assert.match((await y.usa('haz_encargar_pan', { cuantos: 2 })).texto, /^No lo he hecho\./); y.dice = 'accept'; assert.match((await y.usa('haz_encargar_pan', { cuantos: 2 })).texto, /^Hecho\.[^]*2 de Hogaza/); assert.equal(y.preguntas.length, 2); assert.match(y.preguntas[0].params.message, /^Encargar pan\. Me he parado antes de pulsar «Encargar»[^]*Cuántos: 2[^]*¿Lo hago\?$/);
    // Y si se enseña otra cosa mientras hablan, se entera
    await y.pide('tools/list'); const otra = join(suya, '..', 'mirar-el-horario-2026-01-02-10-00'); await mkdir(otra); await writeFile(join(otra, 'guia.json'), JSON.stringify({ titulo: 'Mirar el horario', carpeta: d, escenas: [{ url: 'http://127.0.0.1/', pasos: [p('pulsa', 'button "Horario"', {}, 'Pulsa «Horario»')] }], final: {} })); await y.usa('repite'); await new Promise((ok) => setTimeout(ok, 60)); assert.ok(y.avisos.some((a) => a.method === 'notifications/tools/list_changed'));
    const mal = await y.usa('haz_mirar_el_horario'); assert.equal(mal.mal, true); assert.match(mal.texto, /Me quedo en el paso 1, «Pulsa «Horario»»[^]*con «ahora»[^]*button "Encargar"/);
  } finally { await x.cierra(); await y.cierra(); }
});

it('arranca como lo arranca la IA: por su salida solo van mensajes, y se cierra cuando ella se va', async () => {
  const d = await mkdtemp(join(tmpdir(), 'mcp-sitio-')), h = spawn(process.execPath, [fileURLToPath(new URL('entra.mjs', import.meta.url)), 'mcp', await tienda(true)], { cwd: d, stdio: ['pipe', 'pipe', 'pipe'] }), x = ia(h.stdin, h.stdout), fin = new Promise((ok) => h.on('close', ok));
  const hola = await x.saluda(); assert.equal(hola.serverInfo.name, 'testarudo'); assert.match((await x.usa('usar', { pasos: [{ accion: 'pulsa', en: 'Vaciar la cesta' }] })).texto, /La cesta está vacía/, 'con la web puesta al arrancar no hace falta abrirla');
  h.stdin.end(); assert.equal(await fin, 0);
});
