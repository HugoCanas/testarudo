// node --test manos-windows.test.mjs — una IA usa un programa de Windows por la persona, y se para donde hay que parar
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { test } from 'node:test';
import { aparte, tira } from './ajustes.mjs';
import { alPulsar, noSeAbre } from './cautela.mjs';
import { deArbol, loDijo, pesa, programas, seLlaman, tecla, vetado } from './manos-windows.mjs';
import { maletin } from './mcp.mjs';
import { charla, lasQueVan } from './pide.mjs';
import { deAlguien, ES_WINDOWS, ventanas } from './ventanas.mjs';

const pausa = (ms) => new Promise((ok) => { setTimeout(ok, ms); });

test('hay programas que no toca nunca: ni la terminal, ni las contraseñas, ni los ajustes, ni los navegadores', () => {
  for (const exe of ['cmd', 'WindowsTerminal', 'powershell', 'regedit', 'SystemSettings', 'KeePassXC', 'Bitwarden', 'chrome', 'msedge', 'Code', 'claude', 'steamwebhelper', 'Taskmgr']) assert.ok(vetado({ exe, titulo: 'x' }), exe);
  for (const exe of ['notepad', 'WINWORD', 'explorer', 'EXCEL', 'CalculatorApp', 'mspaint', 'contabilidad']) assert.equal(vetado({ exe, titulo: 'Documento' }), undefined, exe);
  assert.ok(vetado({ exe: 'explorer', titulo: 'Panel de control\\Programas' })); assert.ok(vetado({ exe: '', titulo: 'x' })); assert.ok(vetado({ exe: 'notepad', cerrado: true }));
});
test('sabe qué hay que preguntar antes de pulsarlo', () => {
  for (const [n, q] of [['Guardar como', 'guarda'], ['Eliminar', 'borra'], ['No guardar', 'borra'], ["Don't save", 'borra'], ['Enviar', 'manda'], ['Imprimir', 'manda'], ['Habilitar contenido', 'manda'], ['Cerrar', 'cierra'], ['Salir', 'cierra'], ['Archivo', undefined], ['Negrita', undefined], ['Diseño de página', undefined], ['Borde', undefined], ['Ordenar', undefined], ['Nueva pestaña', undefined], ['Border', undefined], ['Bookmarks', undefined]]) assert.equal(pesa(n), q, n);
  assert.equal(pesa('Sí', { cuadro: '¿Quieres reemplazar el archivo?' }), 'cuadro'); assert.equal(pesa('No', { cuadro: '¿Guardar los cambios?' }), 'cuadro'); assert.equal(pesa('Cancelar', { cuadro: '¿Eliminar este archivo?' }), undefined); assert.equal(pesa('Sí', { cuadro: '¿Ver la ayuda?' }), undefined);
  assert.equal(pesa('Sí', { cuadro: 'Ya existe. ¿Reemplazarlo?' }), 'cuadro'); assert.equal(pesa('', { lleva: true }), 'nose'); assert.equal(pesa('Cerrar', { nuestro: true }), undefined);
});
test('solo pulsa teclas que se sabe qué hacen', () => {
  assert.deepEqual(['Intro', 'ctrl+s', 'Control+Shift+Escape', 'Win+R', 'Alt+F4', 'Win', 's', 'Shift+Tab', 'F5', 'Control+W', 'supr', 'Control+Alt+T', ''].map(tecla), ['Enter', 'Control+S', undefined, undefined, undefined, undefined, undefined, 'Shift+Tab', 'F5', undefined, 'Delete', undefined, undefined]);
});
test('encuentra el programa por el nombre que le da la gente', () => {
  const l = [{ programa: 'Notepad', titulo: 'Sin título: Bloc de notas' }, { programa: 'Microsoft Word', titulo: 'Carta - Word' }, { programa: 'Calculadora', titulo: 'Calculadora' }], busca = (t) => seLlaman(l, t, (x) => [x.programa, x.titulo]).map((x) => x.programa);
  assert.deepEqual([busca('bloc de notas'), busca('Word'), busca('la calculadora'), busca('Excel')], [['Notepad'], ['Microsoft Word'], ['Calculadora'], []]);
});

/** Un Windows de mentira, con una agenda, un navegador y las notas de alguien. */
function deMentira() {
  const w = { hechos: [], cuadro: false, casillas: { Contacto: '', Clave: '' }, lista: [], delante: 1, raton: [0, 0] }, V = { 1: { titulo: 'Agenda', programa: 'Agenda', exe: 'agenda', pid: 10 }, 2: { titulo: 'Mi banco', programa: 'Google Chrome', exe: 'chrome', pid: 11 }, 3: { titulo: 'Mi diario secreto', programa: 'Notas', exe: 'notas', pid: 12 } };
  const nodo = (i, rol, nombre, mas) => ({ i, nivel: 1, rol, nombre, caja: [10, i * 20, 110, i * 20 + 18], es: [], valor: '', ...mas }), CON = { 1: 'Contacto', 2: 'Clave' }; let foco;
  const cuadro = [nodo(31, 'text', '¿Quieres eliminarlos?'), nodo(32, 'button', 'Sí'), nodo(33, 'button', 'Cancelar')]; // como en Windows: el cuadro sale el primero, por estar encima, y otra vez dentro de la ventana de la que cuelga
  w.arbol = () => [...(w.cuadro ? [{ ventana: 7, titulo: 'Atención', nodos: [{ i: 30, nivel: 0, rol: 'dialog', nombre: 'Atención' }, ...cuadro] }] : []), { ventana: 1, titulo: 'Agenda', nodos: [{ i: 0, nivel: 0, rol: 'dialog', nombre: 'Agenda' }, ...(w.cuadro ? [nodo(29, 'dialog', 'Atención'), ...cuadro.map((x) => ({ ...x, nivel: 2 }))] : []), nodo(1, 'textbox', 'Contacto', { valor: w.casillas.Contacto, es: foco === 1 ? ['focused'] : [] }), nodo(2, 'textbox', 'Clave', { es: ['clave'] }), nodo(3, 'button', 'Buscar contacto'), nodo(4, 'button', 'Guardar'), nodo(5, 'button', 'Eliminar todo'), nodo(6, 'button', 'Más', { es: ['disabled'] }), ...w.lista.map((t, k) => nodo(20 + k, 'option', t)), nodo(90, 'option', 'De abajo', { es: ['fuera'] })] }];
  w.pide = async (que, d = {}) => {
    if (que === 'ventanas') return Object.entries(V).map(([k, x]) => ({ ventana: +k, de: +k, caja: [0, 0, 400, 300], delante: w.delante === +k, ...x })); if (que === 'arbol') return w.arbol(); if (que === 'puntero') return { punto: w.raton, portapapeles: 5 }; if (que === 'foco') return foco === undefined ? null : { rol: CON[foco] ? 'textbox' : 'button', nombre: CON[foco] ?? '', clave: foco === 2, sololee: false };
    if (que === 'delante') { w.delante = d.ventana; return null; } if (que === 'foto') { await writeFile(d.a, 'x'); return [0, 0, 400, 300]; } if (que === 'pinta') { w.hechos.push(['pinta', d.marca, d.tapa]); await writeFile(d.a, d.tapa ? 'SIN' : 'CON'); return [400, 300]; }
    assert.equal(d.ventana, 1, `«${que}» va siempre con su ventana`); w.hechos.push([que, d.i ?? d.texto]);
    if (que === 'clic') { foco = d.i; if (d.i === 4) { w.lista.push(w.casillas.Contacto); w.casillas.Contacto = ''; } if (d.i === 5) w.cuadro = true; if (d.i === 32) { w.lista = []; w.cuadro = false; } w.raton = [60, 20]; return w.raton; }
    if (que === 'letras') { w.casillas[CON[foco]] = d.texto; if (w.mueve) w.raton = [300, 200]; } return null;
  };
  w.abre = () => programas({ conQue: async () => ({ pid: 1, pide: w.pide, cierra() { w.cerrado = true; } }), leeFotos: async (l) => l.map(() => [[{ t: 'ana@casa.example', c: [10, 10, 100, 20] }]]), hay: async () => [{ nombre: 'Agenda', id: 'a' }, { nombre: 'Desinstalar Agenda', id: 'd' }, { nombre: 'Calculadora', id: 'c' }], lanza: async ({ id }) => { w.lanzado = id; V[4] = { titulo: 'Calculadora', programa: 'Calculadora', exe: 'calc', pid: 14 }; w.delante = 4; }, calma: 1, destinos: w.d }); return w;
}
const conCarpeta = async (f) => { const d = aparte('programas'); await mkdir(d, { recursive: true }); try { await f(d); } finally { await tira(d); } };

test('mira un programa solo si la persona deja, y se para antes de guardar y de borrar', () => conCarpeta(async (d) => {
  const w = deMentira(); w.d = d; const p = w.abre(); await assert.rejects(p.da([{ accion: 'pulsa', en: 'Guardar' }]), /qué programa/);
  let r = await p.abre('Agenda'); assert.deepEqual([r.estado, r.dice, r.texto, r.foto], ['pregunta', 'Me he parado antes de mirar y usar «Agenda»', '', undefined], 'la IA todavía no ve nada'); assert.equal((await r.deja()).estado, 'dejado'); r = await (await p.abre('Agenda')).sigue();
  assert.equal(r.estado, 'va'); assert.match(r.texto, /textbox "Contacto"[^]*button "Guardar"[^]*Hay más cosas/); assert.doesNotMatch(r.texto, /De abajo/); assert.equal((await p.abre('Agenda')).estado, 'va', 'solo pregunta una vez');
  await assert.rejects(p.abre('Chrome'), /es un navegador/); await assert.rejects(p.abre('Desinstalar Agenda'), /no lo abro/); await assert.rejects(p.abre('nada de nada'), (e) => /Abiertos hay: Agenda, Notas/.test(e.message) && !/diario|banco/.test(e.message), 'los títulos no se cuentan'); await p.abre('Agenda');
  r = await p.da([{ accion: 'escribe', en: 'Contacto', texto: 'El del seguro' }, { accion: 'pulsa', en: 'Guardar' }], { conFoto: true }); assert.deepEqual([r.estado, r.dice, w.lista], ['pregunta', 'Me he parado antes de pulsar «Guardar»', []]); assert.deepEqual(r.pide, [{ nombre: 'Contacto', valor: 'El del seguro' }]);
  assert.deepEqual([String(r.foto), String(r.fotoSin)], ['CON', 'SIN']); assert.deepEqual(w.hechos.at(-2), ['pinta', [[10, 80, 100, 18]], undefined]); assert.equal(w.hechos.at(-1)[2].length, 2, 'el correo que se ve en la foto va tapado para la IA, y la casilla de la contraseña también');
  r = await r.sigue(); assert.deepEqual([r.estado, r.seguro, w.lista], ['hecho', true, ['El del seguro']]); assert.ok(existsSync(join(r.destino, 'encargo.json')));
  r = await p.da([{ accion: 'pulsa', en: 'Eliminar todo' }]); assert.equal(r.estado, 'pregunta'); r = await r.sigue(); assert.ok(w.cuadro); assert.match(r.texto, /¿Quieres eliminarlos\?/); r = await p.da([{ accion: 'pulsa', en: 'Sí' }]); assert.equal(r.dice, 'Me he parado antes de pulsar «Sí»: «Atención ¿Quieres eliminarlos?»', '«Sí» a borrar lo dice ella, y sabe a qué'); assert.equal(w.lista.length, 1); await r.sigue(); assert.equal(w.lista.length, 0);
  await p.cierra(); assert.ok(w.cerrado);
}));
test('ni contraseñas, ni lo que tenía copiado, ni teclas raras; y si la persona coge el ratón, para', () => conCarpeta(async (d) => {
  const w = deMentira(); w.d = d; const p = w.abre(); await p.abre('Agenda', { suyo: true }); const mal = async (x) => (await p.da([x])).texto;
  assert.match(await mal({ accion: 'escribe', en: 'Clave', texto: 'hola' }), /^✘.*las contraseñas las escribe la persona/); assert.match(await mal({ accion: 'tecla', texto: 'Control+V' }), /^✘.*es de la persona/); assert.match(await mal({ accion: 'tecla', texto: 'Win+R' }), /^✘.*esa tecla no la pulso/); assert.match(await mal({ accion: 'pulsa', en: 'Más' }), /^✘.*desactivado/); assert.match(await mal({ accion: 'escribe', en: 'Contacto', texto: 'hola\nadiós' }), /^✘[^]*un renglón/); await assert.rejects(p.da([{ accion: 'escribe', en: 'Contacto', texto: '[tu contraseña]' }]), /solo lo puede escribir la persona/);
  assert.equal(w.hechos.filter(([q]) => q !== 'pinta').length, 0, 'no ha tocado nada');
  let r = await p.da([{ accion: 'escribe', en: 'Contacto', texto: 'Ana' }, { accion: 'tecla', texto: 'Intro' }]); assert.match(r.dice, /tecla Enter, que puede enviar lo escrito/); assert.match(await mal({ accion: 'tecla', texto: '' }), /^✘.*falta decir qué tecla/); assert.equal((await p.da([{ accion: 'elige', en: 'Guardar' }])).dice, 'Me he parado antes de pulsar «Guardar»', 'elegir un botón es pulsarlo'); w.mueve = true; w.hechos.length = 0;
  r = await p.da([{ accion: 'escribe', en: 'Contacto', texto: 'Luis' }, { accion: 'pulsa', en: 'Buscar contacto' }]); assert.match(r.texto, /la persona ha movido el ratón/); assert.ok(!w.hechos.some(([q, i]) => q === 'clic' && i === 3)); await p.cierra();
}));
test('lo que es de la persona lo pone Testarudo, y si no lo tiene, se lo pide', () => conCarpeta(async (d) => {
  const w = deMentira(); w.d = d; const p = w.abre(); await p.abre('Agenda', { suyo: true }); let r = await p.da([{ accion: 'escribe', en: 'Contacto', texto: '[tu dni]' }]); assert.deepEqual([r.estado, r.falta[0].dato], ['falta', 'dni']);
  r = await r.sigue({ datos: { dni: '12345678Z' } }); assert.equal(r.estado, 'pregunta'); assert.match(r.dice, /antes de escribir tu DNI en «Agenda»/); r = await r.sigue(); assert.equal(w.casillas.Contacto, '12345678Z'); assert.doesNotMatch(r.texto, /12345678/); await p.cierra();
}));
test('abre uno que está instalado, y una IA lo usa como una herramienta más', () => conCarpeta(async (d) => {
  const w = deMentira(); w.d = d; w.arbol = () => [{ ventana: 4, titulo: 'Calculadora', nodos: ['Uno', 'Dos', 'Más', 'Igual'].map((nombre, i) => ({ i, nivel: 1, rol: 'button', nombre, caja: [0, i, 9, i + 9], es: [] })) }];
  const m = maletin({ losProgramas: () => w.abre() }), t = m.tools.find((x) => x.name === 'programa'); assert.ok(!maletin({ losProgramas: false }).tools.some((x) => x.name === 'programa'), 'sin Windows no se ofrece');
  let r = await t.haz({ programa: 'Calculadora' }, () => {}); assert.match(r.texto, /TODAVÍA NO ESTÁ HECHO[^]*antes de abrir «Calculadora»/); assert.equal(w.lanzado, undefined); r = await t.haz({ confirma: true }, () => {}); assert.equal(w.lanzado, 'c'); assert.match(r.texto, /en el programa: Calculadora[^]*button "Igual"/); await m.cierra();
  // En un documento se añade al final, y lo que ya está no se repite
  const w3 = deMentira(); w3.d = d; let hoja = 'Pan'; const pide = w3.pide; w3.arbol = () => [{ ventana: 1, titulo: 'Agenda', nodos: ['Editor', 'Uno', 'Dos', 'Tres'].map((nombre, i) => ({ i: i + 1, nivel: 1, rol: i ? 'button' : 'textbox', nombre, valor: i ? '' : hoja, caja: [0, i, 9, i + 9], es: [] })) }]; w3.pide = async (q, x) => { if (q === 'ventanas') return (await pide(q, x)).map((y) => (y.ventana === 1 ? { ...y, exe: 'notepad' } : y)); if (q === 'letras') { hoja += x.texto; return null; } return pide(q, x); };
  const p3 = w3.abre(); await p3.abre('Agenda', { suyo: true }); await p3.da([{ accion: 'escribe', texto: '' }]); assert.equal(hoja, 'Pan'); const leche = { accion: 'escribe', en: 'Editor', texto: 'Leche\ny café' }; await p3.da([leche]); assert.equal(hoja, 'Pan\nLeche\ny café'); assert.match((await p3.da([leche])).texto, /^✘[^]*eso ya está escrito ahí/); assert.equal(hoja, 'Pan\nLeche\ny café'); await p3.cierra();
  // Con la IA de su ordenador: si lo ha nombrado ella, va directo; si no, pregunta
  const w2 = deMentira(); w2.d = d; const m2 = maletin({ losProgramas: () => w2.abre(), enCasa: true, conVista: () => true }), salen = [], guion = [{ programa: 'Agenda' }, { programa: 'Notas' }]; let n = 0;
  const trae = async () => { const a = guion[n++]; return { estado: 200, texto: JSON.stringify({ choices: [{ finish_reason: 'stop', message: a ? { content: '', tool_calls: [{ id: `a${n}`, function: { name: 'programa', arguments: JSON.stringify(a) } }] } : { content: 'Ya está.' } }] }) }; };
  const c = charla({ m: m2, trae, buscaIa: async () => ({ url: 'http://127.0.0.1:1/v1', modelo: 'x', memoria: 16000 }), sale: (x) => salen.push(x) }); await c.pide('mira en el programa agenda quién hay'); assert.deepEqual(salen.filter((x) => x.vista).map((x) => [x.vista.estado, x.vista.dice]), [['va', ''], ['pregunta', 'Me he parado antes de mirar y usar «Notas»']], JSON.stringify(salen)); assert.ok(!JSON.stringify(salen).includes('diario')); await c.cierra();
  assert.ok(lasQueVan(m2.tools, 'escribe en el bloc de notas').some((x) => x.name === 'programa')); assert.ok(!lasQueVan(m2.tools, 'mira el tiempo en Bilbao').some((x) => x.name === 'programa')); assert.ok(lasQueVan(m2.tools, 'ahora guárdalo', 16000, new Set(['programa'])).some((x) => x.name === 'programa'), 'sigue con el de antes');
}));
test('los menús y los cuadros van en su sitio, y lo que no se ve no sale', () => { const l = deArbol(deMentira().arbol(), 1); assert.equal(l.fuera, 1); assert.equal(l[0].nombre, 'Contacto'); assert.ok(l.every((e) => e.delante));
  const w = deMentira(); w.cuadro = true; const k = deArbol(w.arbol(), 1); assert.equal(k[0].nombre, 'Contacto', 'la ventana, lo primero'); assert.deepEqual(k.filter((e) => e.nombre === 'Sí').map((e) => [e.lugar, e.delante]), [['dialog "Atención"', false]]); });

/** Otro Windows de mentira, que se monta en cada prueba: `V` son las ventanas, `arbol` lo que hay en cada una, y `al`, lo que pasa al pulsar o escribir. */
const n = (i, rol, nombre, mas = {}) => ({ i, nivel: 1, rol, nombre, caja: [10, i * 20, 110, i * 20 + 18], es: [], valor: '', ...mas }), RESTO = [n(91, 'button', 'Uno'), n(92, 'button', 'Dos'), n(93, 'button', 'Tres'), n(94, 'button', 'Cuatro')];
const una = (...l) => () => [{ ventana: 1, titulo: 'Ventana', nodos: [{ i: 0, nivel: 0, rol: 'dialog', nombre: 'Ventana' }, ...l, ...RESTO] }], aparte2 = (titulo, ...l) => ({ ventana: 7, titulo, nodos: [{ i: 30, nivel: 0, rol: titulo ? 'dialog' : 'menu', nombre: titulo }, ...l] });
function monta({ exe = 'app', programa = exe, V = { 1: { titulo: 'Ventana', programa, exe, pid: 10 } }, arbol, al = () => {}, ocr = [[{ t: 'x', c: [1, 1, 5, 5] }]], foco, carpeta, d, ...op }) {
  const f = { h: [], pinta: [], delante: 1, raton: [0, 0], pp: 5, V, abiertas: 0, cerradas: 0, fotos: [] }, todo = () => arbol(f, f.delante).flatMap((x) => x.nodos);
  f.pide = async (q, x = {}) => {
    if (q === 'ventanas') return Object.entries(V).map(([k, y]) => ({ ventana: +k, de: +k, caja: [0, 0, 400, 300], delante: f.delante === +k, ...y })); if (q === 'arbol') return arbol(f, x.ventana); if (q === 'puntero') return { punto: f.raton, portapapeles: f.pp, teclas: f.teclas };
    if (q === 'carpeta') { f.ultimaCarpeta = x; return carpeta?.(x) ?? null; } if (q === 'foco') { if (foco) return foco(f); const y = todo().find((z) => (f.foco === undefined ? z.es?.includes('focused') : z.i === f.foco)); return y ? { rol: y.rol, nombre: y.nombre, clave: !!y.es?.includes('clave'), sololee: !!y.es?.includes('readonly') } : null; }
    if (q === 'delante') { if (x.sin && f.delante !== x.ventana) throw new Error('se ha puesto otra ventana delante'); f.delante = x.ventana; return null; } if (q === 'foto') { f.fotos.push(x.a); await writeFile(x.a, 'x'); return [0, 0, 400, 300]; } if (q === 'pinta') { f.pinta.push(x); await writeFile(x.a, x.tapa ? 'SIN' : 'CON'); return [4, 3]; }
    f.h.push([q, x.i ?? x.punto ?? x.texto, x.ventana]); if (q === 'clic') { f.foco = x.i; f.raton = [60, 20]; } await al(f, q, x); return q === 'clic' ? f.raton : null;
  };
  f.p = programas({ conQue: async () => { f.abiertas++; return { pid: 1, pide: f.pide, get muerto() { return f.muerto; }, cierra() { f.cerradas++; } }; }, leeFotos: async (l) => l.map(() => ocr), hay: async () => [], calma: 1, destinos: d, ...op }); return f;
}
const conMentira = async (x, f) => conCarpeta(async (d) => { const w = monta({ d, ...x }); if (!x.sinAbrir) { await w.p.abre(Object.values(w.V)[0].programa, { suyo: true }); w.h.length = 0; } try { await f(w, w.p); } finally { await w.p.cierra(); } });
/** Se para y pregunta, y no ha hecho nada de lo que preguntaba. */
const para = async (w, pasos, dice, hecho = 0) => { w.h.length = 0; const r = await w.p.da([pasos].flat()); assert.equal(r.estado, 'pregunta', `${JSON.stringify(pasos)}: ${r.texto}`); if (dice) assert.match(r.dice, dice); assert.equal(w.h.length, hecho, JSON.stringify(w.h)); return r; };
const sigue = async (w, pasos, hecho) => { w.h.length = 0; const r = await w.p.da([pasos].flat()); assert.equal(r.estado, 'va', r.dice); assert.doesNotMatch(r.texto, /✘/); if (hecho) assert.deepEqual(w.h.map(([q, x]) => `${q} ${x}`), hecho); return r; };
const no = async (w, pasos, dice, hecho = 0) => { w.h.length = 0; const r = await w.p.da([pasos].flat()); assert.match(r.texto, /✘/, `${JSON.stringify(pasos)}: ${r.dice}`); assert.match(r.texto, dice); assert.equal(w.h.length, hecho, JSON.stringify(w.h)); return r; };
const pulsa = (en) => ({ accion: 'pulsa', en }), escribe = (en, texto) => ({ accion: 'escribe', en, texto }), elige = (en, texto) => ({ accion: 'elige', en, texto }), t = (texto) => ({ accion: 'tecla', texto });

test('da igual cómo se llegue a un botón: se mira lo que de verdad se va a pulsar', async () => {
  await conMentira({ arbol: una(n(1, 'button', 'Eliminar todo'), n(2, 'combobox', 'Acción'), n(3, 'option', 'Eliminar'), n(4, 'button', '', { pista: 'Eliminar', id: 'btnDelete' }), n(5, 'gridcell', 'Borrar'), n(6, 'treeitem', 'Enviar pedido'), n(7, 'button', ''), n(8, 'button', 'Icono', { id: 'btnSendAll' })) }, async (w) => {
    await no(w, elige('Eliminar todo', 'x'), /no hay nada que elegir/); // 0
    await para(w, elige('Acción', 'Elímínar'), /antes de elegir «Eliminar»/, 1); // 0 y 13: con acentos de más es lo mismo, y se dice cómo se llama de verdad
    await para(w, pulsa('btnDelete')); await para(w, pulsa('Borrar')); await para(w, { accion: 'doble', en: 'Enviar pedido' }); await sigue(w, pulsa('Enviar pedido')); await para(w, pulsa('Icono')); // 17
    const r = await para(w, pulsa('button "" #2')); assert.match(r.dice, /no tiene nombre/); // 17: uno sin nombre ni pista, siempre
  });
  await conMentira({ arbol: una(n(1, 'button', 'Más', { es: ['plegado'] }), n(2, 'list', 'Tamaños'), n(3, 'option', 'Grande', { nivel: 2 })) }, async (w) => { await sigue(w, elige('Tamaños', 'grande'), ['clic 3']); await sigue(w, elige('Más', 'grande'), ['clic 1', 'clic 3']); }); // un botón que se despliega sí deja elegir
});
test('el sí a escribir un dato no vale para pulsar, ni en otro programa', async () => {
  const mios = { telefono: '612345678', correo: 'ana@casa.example' };
  await conMentira({ arbol: una(n(1, 'button', 'Eliminar todo')) }, async (w) => { const r = await para(w, { ...pulsa('Eliminar todo'), texto: '[tu correo]' }); assert.equal(r.dice, 'Me he parado antes de pulsar «Eliminar todo»'); }); // 1
  const V = { 1: { titulo: 'Agenda', programa: 'Agenda', exe: 'agenda', pid: 10 }, 3: { titulo: 'Chat', programa: 'Chat', exe: 'chat', pid: 12 } }, puesto = {}, paso = escribe('Contacto', '[tu teléfono]');
  await conMentira({ V, arbol: (f, h) => [{ ventana: h, titulo: V[h].titulo, nodos: [n(1, 'textbox', 'Contacto', { valor: puesto[h] ?? '' }), n(9, 'text', 'De antes: 612 34 56 78 y ana@casa.example'), ...RESTO] }], al: (f, q, x) => { if (q === 'letras') puesto[x.ventana] = x.texto; } }, async (w, p) => {
    let r = await p.da([paso]); assert.equal(r.estado, 'falta'); r = await r.sigue({ datos: mios }); assert.match(r.dice, /tu teléfono en «Agenda»/); r = await r.sigue(); assert.equal(puesto[1], '612345678');
    r = await p.abre('Agenda'); assert.doesNotMatch(r.texto, /612|ana@/); assert.match(r.texto, /textbox "Contacto": \[tu teléfono\][^]*De antes: \[tu teléfono\] y \[tu correo\]/); // 10: ni lo que ha puesto ni lo que ya estaba
    await sigue(w, paso); await p.abre('Chat', { suyo: true }); r = await p.da([paso]); assert.match(r.dice ?? '', /tu teléfono en «Chat»/); assert.equal(puesto[3], undefined); // 20
  });
});
test('solo escribe donde se escribe: en una lista, Control+A y Suprimir serían los archivos', async () => {
  await conMentira({ exe: 'explorer', arbol: una(n(1, 'option', 'a.txt'), n(2, 'textbox', 'Nombre', { valor: 'a.txt', nivel: 2, es: ['readonly'] })) }, async (w) => { await no(w, escribe('Nombre', ''), /ahí no se escribe/); }); // 2 a
  await conMentira({ arbol: una(n(1, 'textbox', 'Nombre', { valor: 'a.txt' })), foco: () => ({ rol: 'option', nombre: 'a.txt' }) }, async (w) => { await no(w, escribe('Nombre', ''), /no se ha quedado en una casilla/, 1); assert.deepEqual(w.h.map(([q]) => q), ['clic'], 'pulsa, mira dónde ha quedado el cursor, y para'); });
  await conMentira({ arbol: () => [{ ventana: 1, titulo: 'V', nodos: [] }], ocr: [[{ t: 'Enviar', c: [10, 10, 50, 12] }], [{ t: 'Asunto', c: [10, 40, 50, 12] }]] }, async (w) => { await para(w, escribe('Enviar', 'hola')); const r = await para(w, escribe('Asunto', 'hola')); await r.sigue(); assert.deepEqual(w.h.map(([q]) => q), ['clic', 'letras'], 'sin saber si es una casilla, no borra nada'); assert.equal(w.fotos.some((a) => existsSync(a)), false, 'las fotos sin tapar no se quedan'); }); // 2 b, 24 c
  await conMentira({ exe: 'excel', arbol: una(n(1, 'gridcell', 'A1')) }, async (w) => { await para(w, escribe('A1', '')); await sigue(w, escribe('A1', '12'), ['clic 1', 'letras 12']); }); // 2 c
});
test('un salto de línea solo se mete en un documento: en lo demás es un Intro', async () => {
  let v = ''; const al = (f, q, x) => { if (q === 'letras') v += x.texto; };
  await conMentira({ exe: 'whatsapp', arbol: () => una(n(1, 'textbox', 'Escribe un mensaje', { valor: v }))(), al }, async (w) => { await sigue(w, escribe('Escribe un mensaje', 'a'.repeat(201))); await no(w, escribe('Escribe un mensaje', 'fin\n'), /un renglón/); await sigue(w, escribe('Escribe un mensaje', 'fin')); assert.doesNotMatch(v, /\n/); v = 'uno\ndos'; await para(w, escribe('Escribe un mensaje', 'tres\n')); }); // 3
  v = ''; await conMentira({ exe: 'explorer', arbol: () => una(n(1, 'textbox', 'Barra de direcciones', { valor: v }))(), al }, async (w) => { await sigue(w, [escribe('Barra de direcciones', `cmd /c calc${' '.repeat(200)}`), escribe('Barra de direcciones', 'x')]); assert.doesNotMatch(v, /\n/); });
  v = 'Pan'; await conMentira({ exe: 'notepad', arbol: () => una(n(1, 'textbox', 'Editor', { valor: v }))(), al }, async (w) => { await sigue(w, escribe('Editor', 'Leche\nCafé')); assert.equal(v, 'Pan\nLeche\nCafé'); });
});
test('Intro pregunta si hay algo escrito, aunque se vuelva a decir el programa o lo haya escrito la persona', async () => {
  let v = ''; await conMentira({ exe: 'whatsapp', arbol: (f) => una(n(1, 'textbox', 'Mensaje', { valor: v, es: ['focused'] }), n(2, 'textbox', 'Buscar'))(f), al: (f, q, x) => { if (q === 'letras') v = x.texto; } }, async (w, p) => {
    await sigue(w, t('Enter')); await sigue(w, escribe('Mensaje', 'hola')); await p.abre('whatsapp'); const r = await para(w, t('Enter'), /puede enviar/); await r.sigue(); assert.deepEqual(w.h.map(([, x]) => x), ['Enter']); await para(w, t('Enter')); // 4, y el sí se gasta
  });
  await conMentira({ exe: 'whatsapp', arbol: una(n(1, 'textbox', 'Mensaje', { valor: 'Te dejo', es: ['focused'] })) }, async (w) => { await para(w, t('Enter')); });
  await conMentira({ arbol: una(), foco: () => null }, async (w) => { await para(w, t('Enter'), /dónde está el cursor/); await para(w, t('Space')); });
});
test('el sí vale para lo que se ha preguntado, una vez, y si ha cambiado algo se pregunta otra vez', async () => {
  let q = '¿Eliminar la copia temporal?'; await conMentira({ arbol: () => [aparte2('Atención', n(31, 'text', q), n(32, 'button', 'Sí')), ...una()()] }, async (w, p) => {
    let r = await p.da([pulsa('Sí')]); q = '¿Eliminar TODAS las facturas para siempre?'; const uno = r; r = await r.sigue(); assert.equal(r.estado, 'pregunta'); assert.match(r.dice, /ha cambiado.*«Sí»/); assert.equal(w.h.length, 0); await assert.rejects(uno.sigue(), /ya está contestado/); r = await r.sigue(); assert.equal(r.estado, 'hecho'); assert.equal(w.h.length, 1); // 5
    r = await p.da([pulsa('Sí'), pulsa('Sí')]); r = await r.sigue(); assert.equal(r.estado, 'pregunta', 'un sí no vale para el siguiente, aunque sea igual');
  });
  let a = 1; await conMentira({ arbol: () => una(n(1, 'textbox', 'Para', { valor: a === 1 ? 'Ana' : 'Todos', es: ['focused'] }), n(2, 'button', 'Enviar'))() }, async (w, p) => { let r = await p.da([t('Enter')]); a = 2; r = await r.sigue(); assert.equal(r.estado, 'pregunta'); a = 1; r = await p.da([pulsa('Enviar')]); a = 2; r = await r.sigue(); assert.equal(r.estado, 'pregunta', 'se preguntó con otro destinatario'); assert.equal(w.h.length, 0); });
});
test('«Sí» y «Aceptar» se entienden por la pregunta, esté donde esté el cuadro', async () => {
  for (const [q, b] of [['¿Enviar el mensaje?', 'Aceptar'], ['¿Confirmar la compra de 30 €?', 'Sí'], ['¿Desea cerrar sesión?', 'Sí'], ['Send this message without a subject?', 'Yes'], ['¿Pagar ahora?', 'Continuar']]) assert.equal(pesa(b, { cuadro: q }), 'cuadro', q); // 6.3
  await conMentira({ arbol: una(n(1, 'dialog', 'Atención'), n(2, 'text', '¿Eliminar para siempre las 300 fotos?', { nivel: 2 }), n(3, 'button', 'Sí', { nivel: 2 }), n(4, 'button', 'Cancelar', { nivel: 2 })) }, async (w) => { await para(w, pulsa('Sí')); await sigue(w, pulsa('Cancelar')); await sigue(w, pulsa('Uno')); }); // 6.1: dibujado dentro de la misma ventana
  await conMentira({ arbol: () => [aparte2('Atención', n(31, 'text', 'Se eliminará todo. Escribe SI'), n(33, 'textbox', 'Confirmación'), n(32, 'button', 'Aceptar')), ...una()()] }, async (w) => { await para(w, pulsa('Aceptar')); }); // 6.2
  await conMentira({ arbol: () => [aparte2('Atención', n(32, 'button', 'Aceptar')), ...una()()] }, async (w) => { await para(w, pulsa('Aceptar')); }); // no dice qué pregunta
  await conMentira({ arbol: () => [aparte2('Ayuda', n(31, 'text', 'Versión 3'), n(32, 'button', 'Aceptar')), ...una()()] }, async (w) => { await sigue(w, pulsa('Aceptar')); });
});
test('en el Explorador, abrir una carpeta es mirar, y abrir un archivo se pregunta', async () => {
  let m = false, elegido = 'Fotos'; const CARPETAS = ['Fotos'], carpeta = (x) => ({ ruta: 'C:\\Users\\ana', es: CARPETAS.includes(x.nombre ?? elegido) });
  await conMentira({ exe: 'explorer', carpeta, arbol: (f) => [...(m ? [aparte2('', n(41, 'menuitem', 'Abrir'), n(42, 'menuitem', 'Ejecutar como administrador'), n(43, 'menuitem', 'Copiar'))] : []), ...una(n(1, 'option', 'factura.exe', { es: f.foco === 1 ? ['focused'] : [] }), n(2, 'option', 'Fotos', { es: f.foco === 2 ? ['focused'] : [] }), n(3, 'textbox', 'Barra de direcciones'), n(4, 'treeitem', 'Descargas'))()], al: (f, q, x) => { if (x.texto === 'Shift+F10') m = true; if (x.i < 3) elegido = x.i === 1 ? 'factura.exe' : 'Fotos'; } }, async (w) => {
    await sigue(w, [{ accion: 'doble', en: 'Fotos' }, pulsa('Fotos'), t('Enter')], ['clic 2', 'clic 2', 'teclas Enter']); await sigue(w, [t('Shift+F10'), pulsa('Abrir')]); // 23
    await para(w, { accion: 'doble', en: 'factura.exe' }, /poner en marcha/); await sigue(w, pulsa('factura.exe')); await para(w, t('Enter')); await para(w, pulsa('Abrir')); await para(w, pulsa('Ejecutar como administrador')); await sigue(w, pulsa('Copiar')); await para(w, [pulsa('Barra de direcciones'), t('Enter')], /./, 1); await para(w, [pulsa('Fotos'), t('Control+Z')], /./, 1); // 7
  });
  await conMentira({ exe: 'word', arbol: () => [aparte2('Abrir', n(1, 'option', 'carta.docx', { es: ['focused'] }), n(31, 'combobox', 'Nombre de archivo:', { id: '1148' }), n(32, 'button', 'Abrir')), ...una()()] }, async (w) => { await para(w, { accion: 'doble', en: 'carta.docx' }); await para(w, pulsa('Abrir')); await para(w, t('Enter')); });
});
test('guardar se pregunta cada vez, con el nombre y la carpeta, y nunca un programa', async () => {
  let c = false, nombre = 'Doc1', carpeta = 'Documentos'; assert.deepEqual(['F12', 'Shift+F12', 'F9', 'Shift+F10', 'F2'].map(tecla), [undefined, undefined, undefined, 'Shift+F10', 'F2']); // 11
  await conMentira({ exe: 'notepad', arbol: () => [...(c ? [aparte2('Guardar como', n(33, 'toolbar', `Dirección: ${carpeta}`, { id: '1001' }), n(31, 'textbox', 'Nombre:', { valor: nombre, es: ['focused'], id: '1001' }), n(32, 'button', 'Guardar'))] : []), ...una(n(1, 'textbox', 'Editor'))()], al: (f, q, x) => { if (x.texto === 'Control+S') { c = true; f.foco = undefined; } if (x.i === 32) c = false; if (q === 'letras' && f.foco === 31) nombre = x.texto; } }, async (w, p) => {
    let r = await para(w, [escribe('Editor', 'hola'), t('Control+S')], /Control\+S/, 3); r = await r.sigue(); assert.ok(c); r = await para(w, t('Enter'), /guardar «Doc1» en «Documentos»/); r = await para(w, [escribe('Nombre:', 'lista'), pulsa('Guardar')], /antes de guardar «lista» en «Documentos»/, 3); r = await r.sigue(); assert.equal(c, false); // 11 y 12
    await para(w, t('Control+S')); c = true; for (const x of ['shell:startup\\x.txt', 'x.bat', '"C:\\x.EXE"', 'C:\\Users\\a\\Start Menu\\Programs\\Startup\\x.txt']) { nombre = x; await no(w, pulsa('Guardar'), /como un programa/); await no(w, t('Enter'), /como un programa/); } nombre = 'x'; carpeta = 'C:\\Users\\a\\Menú Inicio\\Programas\\Inicio'; await no(w, pulsa('Guardar'), /como un programa/); assert.equal((await p.da([t('Escape')])).estado, 'va');
  });
});
test('conoce los verbos de verdad, y no se para por el nombre de un archivo', async () => {
  for (const x of ['Grabar', 'Grabar y salir', 'Presentar', 'Tramitar', 'Transmitir', 'Firma', 'Firmar', 'Anular', 'Dar de baja', 'Archivar', 'Subir', 'Upload', 'Donar', 'Clear all', 'Desa', 'Salvar', 'Enregistrer', 'Speichern', 'Elímínar', 'Bórralo', 'Finalizar compra', 'Realizar pedido', 'Cerrar sesión', 'Reject', 'Ejecutar', 'Buy now', 'Save and close', 'Aceptar y pagar']) assert.ok(pesa(x), x); for (const x of ['Aceptar', 'OK', 'Aplicar', 'Finalizar']) assert.deepEqual([pesa(x), pesa(x, { lleva: true })], [undefined, 'manda'], x); // 13
  for (const x of ['Borradores', 'Pedidos', 'Reservas', 'Publicidad', 'Encargos', 'Confirmado', 'Compras', 'Enviados', 'Printer', 'Shared', 'Borrar formato', 'Limpiar', 'Print Layout', 'Order by name', 'Vista de impresión', 'Mandarinas']) assert.equal(pesa(x), undefined, x); // 23
  const F = ['Borrador.docx', 'Pedidos 2026.xlsx', 'Contrato alquiler.docx', 'Guardería.docx', 'Instalaciones.pdf', 'Compra semanal.docx', 'Enviar a Ana.docx', 'Orders.xlsx', 'Comprar pan']; await conMentira({ exe: 'explorer', arbol: una(...F.map((x, i) => n(i + 1, 'option', x)), n(20, 'button', 'Subir a «Documentos»')) }, async (w) => { await sigue(w, F.map(pulsa)); await sigue(w, pulsa('Subir a «Documentos»')); });
  await conMentira({ exe: 'CalculatorApp', arbol: una(n(1, 'button', 'Borrar'), n(2, 'button', 'Borrar entrada'), n(3, 'button', 'Más'), n(4, 'button', 'Cerrar')) }, async (w) => { await sigue(w, [pulsa('Borrar'), pulsa('Borrar entrada'), pulsa('Más'), t('Enter')]); await para(w, pulsa('Cerrar')); });
  await conMentira({ exe: 'winword', arbol: una(n(1, 'button', 'Reemplazar'), n(2, 'button', 'Eliminar')) }, async (w) => { await sigue(w, pulsa('Reemplazar')); await para(w, pulsa('Eliminar')); });
});
test('solo cuenta como nombrado el programa, y no una palabra de su título', () => conCarpeta(async (d) => {
  assert.deepEqual([['Notas', 'abre Notas'], ['Notas', 'no abras Notas'], ['Notas', "don't open the Notas"], ['Notas', 'esto no. Abre Notas'], ['Bloc de notas', 'apunta en el bloc de notas: pan']].map((x) => loDijo(...x)), [true, false, false, true, true]);
  const V = { 1: { titulo: 'Agenda', programa: 'Agenda', exe: 'agenda', pid: 1 }, 3: { titulo: 'Chat con Ana', programa: 'Signal', exe: 'signal', pid: 3 }, 4: { titulo: 'Sin título: Bloc de notas', programa: 'Notepad', exe: 'notepad', pid: 4 } };
  const prueba = async (dicho, pedido) => { const w = monta({ d, V, arbol: una(n(1, 'text', 'Secreto de Ana')), hay: async () => [{ nombre: 'Bloc de notas', id: 'x' }] }), m = maletin({ losProgramas: () => w.p, enCasa: true, conVista: () => true }), sale = []; let k = 0; const c = charla({ m, trae: async () => ({ estado: 200, texto: JSON.stringify({ choices: [{ finish_reason: 'stop', message: k++ ? { content: 'Ya.' } : { content: '', tool_calls: [{ id: 'a', function: { name: 'programa', arguments: JSON.stringify({ programa: pedido }) } }] } }] }) }), buscaIa: async () => ({ url: 'http://127.0.0.1:1/v1', modelo: 'x', memoria: 16000 }), sale: (x) => sale.push(x) }); for (const x of [dicho].flat()) { k = 0; await c.pide(x); } await c.cierra(); return sale.filter((x) => x.vista).at(-1)?.vista; };
  assert.deepEqual([(await prueba('mira en el programa agenda el teléfono de Ana', 'Ana')).dice, (await prueba('mira en el programa agenda el teléfono de Ana', 'Agenda')).estado, (await prueba('apunta pan en el bloc de notas del ordenador', 'Bloc de notas')).estado, (await prueba('en el programa agenda, pero no abras signal', 'signal')).estado], ['Me he parado antes de mirar y usar «Signal»', 'va', 'va', 'pregunta']); // 14
  let f = monta({ d, V: { 1: { titulo: 'ana@correo.es - Bandeja: Correo', programa: '', exe: 'hxoutlook', pid: 1 } }, arbol: una() }); assert.match((await f.p.abre('Correo')).dice, /«hxoutlook»/); for (const x of [f.p.abre('nada'), f.p.pantalla()]) await assert.rejects(x, (e) => /hxoutlook/.test(e.message) && !/ana@/.test(e.message)); await f.p.cierra(); // 16
  const V2 = { 1: { titulo: 'x', programa: 'x', exe: 'x', pid: 1 } }; f = monta({ d, V: V2, arbol: una(n(1, 'text', 'Mi secreto')), tope: 400, hay: async () => [{ nombre: 'Calculadora', id: 'c' }], lanza: async () => { V2[5] = { titulo: 'Mi diario', programa: 'Diario', exe: 'diario', pid: 50 }; f.delante = 5; } }); const r = await f.p.abre('Calculadora', { suyo: true }); assert.deepEqual([r.estado, r.dice, r.texto], ['pregunta', 'Me he parado antes de mirar y usar «Diario»', '']); await f.p.cierra(); // 15
}));
test('no pega lo que ha copiado la persona, se le pida como se le pida', async () => {
  await conMentira({ arbol: (f) => una(n(1, 'textbox', 'Nota'), n(2, 'button', 'Pegar', { es: f.pegando ? ['focused'] : [] }), n(3, 'button', 'Pegado especial'), n(4, 'menuitem', 'Edición'), n(5, 'menuitem', 'Pega ahí'))(f), al: (f, q, x) => { if (x.texto === 'Control+C') f.pp++; } }, async (w) => {
    await sigue(w, [t('Control+C'), pulsa('Pegar'), pulsa('Nota'), t('Control+V')]); w.pp = 99; for (const x of [t('Control+V'), pulsa('Pegar'), pulsa('Pegado especial'), { accion: 'doble', en: 'Pegar' }]) await no(w, x, /es de la persona/); await no(w, elige('Edición', 'Pega ahí'), /es de la persona/, 1); w.foco = undefined; w.pegando = true; for (const x of ['Space', 'Enter']) await no(w, t(x), /es de la persona/); // 18
  });
});
test('una contraseña no se enseña, ni aunque el programa deje verla', async () => {
  let ver = false; await conMentira({ arbol: () => una(n(1, 'textbox', 'Acceso', ver ? { valor: 'hunter2' } : { es: ['clave'] }), n(2, 'button', 'Mostrar contraseña'), n(3, 'checkbox', 'Ver', { pista: 'Show password' }))() }, async (w, p) => { for (const x of ['Mostrar contraseña', 'Ver']) await no(w, pulsa(x), /enseñaría una contraseña/); ver = true; const r = await p.da([pulsa('Uno')], { conFoto: true }); assert.doesNotMatch(r.texto + (await p.pantalla()).texto, /hunter2/); assert.deepEqual(w.pinta.at(-1).tapa, [[10, 20, 100, 18]], 'y en la foto va tapada'); await no(w, escribe('Acceso', 'x'), /las escribe la persona/); }); // 19
});
test('si se pone delante otra ventana, no sigue en ella', async () => {
  const V = { 1: { titulo: 'Carta', programa: 'Word', exe: 'winword', pid: 1 }, 2: { titulo: 'Despido confidencial', programa: 'Word', exe: 'winword', pid: 1 } }, arbol = (f, h) => [{ ventana: h, titulo: V[h].titulo, nodos: [n(1, 'textbox', 'Página 1'), n(2, 'button', 'A'), ...RESTO] }];
  await conMentira({ V, arbol, sinAbrir: true, al: (f, q, x) => { if (x.i === 2) f.delante = 2; } }, async (w, p) => { await p.abre('Carta', { suyo: true }); const r = await p.da([pulsa('A'), escribe('Página 1', 'hola')]); assert.doesNotMatch(r.texto, /confidencial/); assert.match(r.texto, /tiene delante otro programa/); assert.equal(w.h.length, 1); }); // 21: ya estaba abierta
  const V2 = { 1: V[1] }; await conMentira({ V: V2, arbol: (f, h) => [{ ventana: h, titulo: V2[h].titulo, nodos: [n(1, 'textbox', 'Página 1'), n(2, 'button', 'A'), ...RESTO] }], sinAbrir: true, al: (f, q, x) => { if (x.i === 2) { V2[2] = { ...V[1], titulo: 'Nueva' }; f.delante = 2; } } }, async (w, p) => { await p.abre('Carta', { suyo: true }); const r = await p.da([pulsa('A'), escribe('Página 1', 'hola')]); assert.match(r.texto, /se abre otra ventana[^]*«Nueva»/); assert.equal(w.h.length, 1, 'la enseña, y lo que quedaba lo decide quien lo mandó'); });
  await conMentira({ arbol: una(n(1, 'textbox', 'Nota')) }, async (w, p) => { const { pide } = w; let k = 0; w.V[9] = { titulo: 'Otro', programa: 'Otro', exe: 'otro', pid: 9 }; w.pide = pide; const da = p.da([{ accion: 'espera', texto: '0.1' }, pulsa('Nota')]); setTimeout(() => { w.delante = 9; }, 30); const r = await da; k += w.h.length; assert.equal(k, 0, r.texto); assert.equal(w.delante, 9, 'no le quita el sitio a lo que ha puesto la persona'); }); // 8
});
test('la persona manda: si mueve el ratón antes de empezar o para a medias, no se hace nada más', async () => {
  await conMentira({ arbol: una(n(1, 'textbox', 'Nota')) }, async (w, p) => { const da = p.da([{ accion: 'espera', texto: '0.1' }, pulsa('Nota')]); setTimeout(() => { w.raton = [300, 200]; }, 30); assert.match((await da).texto, /ha movido el ratón/); assert.equal(w.h.length, 0); }); // 8
  await conMentira({ arbol: una(n(1, 'textbox', 'Nota')) }, async (w, p) => { const da = p.da([{ accion: 'espera', texto: '0.3' }, escribe('Nota', 'x')]); setTimeout(() => p.cierra(), 60); await assert.rejects(da, /^Error: Parado\.$/); assert.deepEqual([w.abiertas, w.cerradas, w.h.length], [1, 1, 0]); }); // 24 a
  await conMentira({ arbol: una(), quieto: 30, sinAbrir: true }, async (w, p) => { const r = await p.abre('app'); await pausa(80); assert.equal(w.cerradas, 1); assert.equal((await r.sigue()).estado, 'va'); }); // 24 b
  await conMentira({ arbol: una() }, async (w, p) => { w.muerto = true; const q = p.pantalla(); w.muerto = false; await q; assert.equal(w.abiertas, 2, 'si se ha muerto, arranca otro'); }); // 24 e
});
test('la lista de lo que no se toca, sin huecos y sin vetar documentos', () => {
  for (const exe of ['python', 'node', 'WindowsTerminalPreview', 'MobaXterm', 'kitty', 'ghostty', 'git-cmd', 'QuickAssist', 'msra', 'VSCodium', 'Kiro', 'rider64', 'clion64', 'LMStudio', 'perplexity', 'floorp', 'thorium', 'yandex', 'RoboForm', 'Keeper', 'keeperpasswordmanager', 'pwsafe', 'cs2', 'Minecraft.Windows', 'wscript', 'OpenWith', 'Termius']) assert.ok(vetado({ exe, titulo: 'x' }), exe); assert.ok(vetado({ exe: 'javaw', titulo: 'Minecraft 1.21' })); assert.equal(vetado({ exe: 'javaw', titulo: 'Facturas' }), undefined, 'muchos programas de empresa son de Java');
  assert.ok(vetado({ exe: 'raro', clase: 'ConsoleWindowClass' })); assert.ok(vetado({ exe: 'raro', clase: 'CASCADIA_HOSTING_WINDOW_CLASS' })); for (const x of [{ titulo: 'Ejecutar', clase: '#32770' }, { titulo: 'x', clase: 'Shell_TrayWnd' }, { titulo: 'Programas y características', clase: 'CabinetWClass' }, { titulo: 'x', clase: 'CabinetWClass', ruta: '::{26EE0668-A00A-44D7-9371-BEB064C98683}\\0' }, { titulo: 'Administrador de credenciales' }, { titulo: 'Cuentas de usuario' }]) assert.ok(vetado({ exe: 'explorer', ...x }), JSON.stringify(x));
  for (const [exe, titulo, clase] of [['notepad', 'Configuración del router.txt: Bloc de notas'], ['winword', 'Settings.docx - Word'], ['explorer', 'Documentos', 'CabinetWClass']]) assert.equal(vetado({ exe, titulo, clase }), undefined, titulo);
  for (const x of [{ nombre: 'Google Chrome', id: 'Chrome' }, { nombre: 'Raro', id: '{1AC1}\\cmd.exe' }, { nombre: 'Raro', id: 'Microsoft.WindowsTerminal_8wekyb3d8bbwe!App' }, { nombre: 'Configuración', id: 'x' }]) assert.ok(noSeAbre(x), x.nombre); for (const x of [{ nombre: 'Bloc de notas', id: '{1AC1}\\notepad.exe' }, { nombre: 'Calculadora', id: 'Microsoft.WindowsCalculator_8wekyb3d8bbwe!App' }]) assert.equal(noSeAbre(x), undefined, x.nombre); // 22
});
test('si Windows no contesta, no se espera para siempre ni se deja nada en marcha', async () => {
  const mudo = (dice) => () => spawn(process.execPath, ['-e', `console.log('{"que":"vivo"}'); process.stdin.on('data', (x) => { ${dice} }); setInterval(() => {}, 1000);`]); let p; const m = await ventanas({ tope: 200, arranca: () => (p = mudo('')()) });
  await assert.rejects(m.pide('arbol', {}), /no contesta/); assert.ok(m.muerto); await assert.rejects(m.pide('arbol', {}), /no contesta/); if (p.exitCode === null && !p.signalCode) await new Promise((ok) => { p.on('exit', ok); }); // 24 d
  let oido = ''; const m2 = await ventanas({ arranca: () => { p = mudo('process.stdout.write(x)')(); p.stdout.on('data', (x) => { oido += x; }); return p; } }), sale = new Promise((ok) => { p.on('exit', ok); }); m2.cierra(); await sale; assert.match(oido, /"que":"para"/, 'primero se le pide que pare; si no se va, se cierra');
});

// Lo que salió al repasar el arreglo: cada caso pasaba sin preguntar, o preguntaba de más
const DEL_EXPLORADOR = { exe: 'explorer', carpeta: (x) => ({ ruta: 'C:\\a', es: (x.nombre ?? 'varias cosas') === 'Fotos' }) };
test('un archivo se abre por cualquiera de sus trozos, y de una vez todos los elegidos', async () => {
  await conMentira({ ...DEL_EXPLORADOR, arbol: una(n(1, 'option', 'factura.exe'), n(2, 'textbox', 'Nombre', { nivel: 2, valor: 'factura.exe', es: ['readonly'] }), n(3, 'text', 'factura.exe', { nivel: 2 }), n(4, 'option', 'Fotos', { es: ['focused'] })) }, async (w) => {
    for (const en of ['textbox "Nombre"', 'text "factura.exe"']) await para(w, { accion: 'doble', en }, /poner en marcha/); await sigue(w, { accion: 'doble', en: 'Fotos' }); w.foco = undefined;
    await para(w, [t('Control+A'), t('Enter')], /tecla Enter en «Fotos»/, 1); // el cursor está en una carpeta, pero se abre todo lo elegido
  });
  await conMentira({ ...DEL_EXPLORADOR, arbol: una(n(1, 'textbox', 'Dirección'), n(2, 'button', 'Ir a "cmd"')) }, (w) => para(w, [escribe('Dirección', 'cmd'), pulsa('Ir a "cmd"')], /poner en marcha/, 3));
  for (const [exe, x, paso] of [['7zFM', n(1, 'option', 'factura.exe'), { accion: 'doble', en: 'factura.exe' }], ['whatsapp', n(1, 'button', 'factura.exe 2 MB'), pulsa('factura.exe 2 MB')]]) await conMentira({ exe, arbol: una(x) }, (w) => para(w, paso, /poner en marcha/));
  for (const unclic of [true, false]) await conMentira({ exe: 'explorer', carpeta: (x) => ({ ruta: 'C:\\a', unclic, es: x.nombre === 'Fotos' }), arbol: una(n(1, 'option', 'nota.txt'), n(2, 'option', 'Fotos')) }, async (w) => { await (unclic ? para : sigue)(w, pulsa('nota.txt')); await sigue(w, pulsa('Fotos')); }); // hay quien los abre con un solo clic
});
test('cambiar el nombre de un archivo se pregunta', () => conMentira({ ...DEL_EXPLORADOR, arbol: una(n(1, 'option', 'nota.txt', { es: ['focused'] }), n(2, 'textbox', 'Editar nombre', { nivel: 2 }), n(3, 'button', 'Cambiar nombre'), n(4, 'textbox', 'Cuadro de búsqueda'), n(5, 'button', 'Forward to Fotos')) }, async (w) => {
  await para(w, t('F2'), /de sitio o de nombre/); await para(w, escribe('Editar nombre', 'nota.bat')); await para(w, pulsa('Cambiar nombre')); await sigue(w, [escribe('Cuadro de búsqueda', 'playa'), t('Enter'), pulsa('Forward to Fotos')]);
}));
test('no escribe teclas escondidas dentro del texto', () => conMentira({ exe: 'whatsapp', arbol: una(n(1, 'textbox', 'Mensaje')) }, async (w) => {
  await no(w, escribe('Mensaje', 'hola\r'), /un renglón/); for (const x of ['\x16', 'a\x13', '\x1b', '\x7f']) await no(w, escribe('Mensaje', x), /teclas escondidas/); await sigue(w, escribe('Mensaje', 'Peña 50 € 😀'));
}));
test('«Aceptar» e Intro cuentan todo lo que se ha puesto, y no solo lo escrito', async () => {
  await conMentira({ arbol: una(n(1, 'combobox', 'Estado', { es: ['expanded'] }), n(2, 'option', 'De baja', { nivel: 2 }), n(3, 'button', 'Aceptar')) }, async (w) => { await sigue(w, pulsa('Aceptar')); await para(w, [elige('Estado', 'De baja'), pulsa('Aceptar')], /Aceptar/, 1); });
  await conMentira({ arbol: una(n(1, 'checkbox', 'Moroso'), n(3, 'button', 'Aceptar')) }, (w) => para(w, [pulsa('Moroso'), pulsa('Aceptar')], /Aceptar/, 1));
  await conMentira({ arbol: una(n(1, 'textbox', 'Para', { valor: 'Ana' }), n(2, 'textbox', 'Nota', { es: ['focused'] }), n(3, 'button', 'Aceptar')) }, async (w) => { await para(w, t('Enter')); await para(w, pulsa('Aceptar')); });
  await conMentira({ exe: 'chat', arbol: una(n(1, 'textbox', 'Escribe un mensaje o busca un GIF', { valor: 'hola', es: ['focused'] })) }, (w) => para(w, t('Enter'), /enviar/)); await conMentira({ exe: 'chat', arbol: una(n(1, 'textbox', 'Buscar', { valor: '/llama Ana', es: ['focused'] })) }, (w) => para(w, t('Enter')));
});
test('en los programas de escribir, Intro no guarda ni borra a escondidas', async () => {
  const con = (exe, ...l) => ({ exe, arbol: una(...l) }), F = { es: ['focused'] };
  await conMentira(con('winword', n(1, 'textbox', 'Buscar', { valor: 'Guardar', ...F })), (w) => para(w, t('Enter'))); await conMentira(con('winword', n(1, 'textbox', 'Buscar en documento', { valor: 'guardar', ...F })), (w) => sigue(w, t('Enter')));
  await conMentira(con('winword', n(1, 'textbox', 'Nombre de archivo', { valor: 'Doc', ...F })), (w) => para(w, t('Enter')));
  await conMentira({ exe: 'notepad', arbol: () => [aparte2('', n(41, 'menuitem', 'Guardar')), ...una(n(1, 'textbox', 'Editor', F))()] }, (w) => para(w, t('Enter'), /dónde está el cursor/)); // con un menú abierto, Intro es del menú
  await conMentira(con('onenote', n(1, 'textbox', 'Página', { valor: 'mis notas', ...F })), async (w) => { await para(w, [t('Control+A'), t('Control+C'), t('Delete')], /Delete/, 2); await sigue(w, [t('Control+A'), t('Control+C'), t('End'), t('Backspace')]); });
  await conMentira(con('excel', n(1, 'gridcell', 'B1')), async (w) => { await para(w, escribe('B1', '=WEBSERVICE("http://x.example/?"&A1)')); await para(w, escribe('B1', "=cmd|'/c calc'!A1")); await sigue(w, escribe('B1', '=SUMA(A1:A3)')); });
  await conMentira(con('excel', n(1, 'menuitem', 'Insertar celdas copiadas')), (w) => no(w, pulsa('Insertar celdas copiadas'), /es de la persona/));
});
test('las contraseñas, tampoco copiándolas, con un botón que no lo dice ni en otra casilla', async () => {
  await conMentira({ arbol: una(n(1, 'textbox', 'Acceso', { es: ['clave'] }), n(2, 'button', 'Copiar contraseña'), n(3, 'checkbox', 'Mostrar'), n(4, 'button', '👁'), n(5, 'menuitem', 'Ver')) }, async (w) => { for (const x of ['Copiar contraseña', 'Mostrar', '👁']) await no(w, pulsa(x), /enseñaría una contraseña/); await sigue(w, pulsa('Ver')); });
  let ver = false; await conMentira({ arbol: () => una(ver ? n(1, 'textbox', '', { id: 'visible', valor: 'hunter2' }) : n(1, 'textbox', '', { id: 'oculta', es: ['clave'] }), n(2, 'button', 'Opción'), n(3, 'textbox', 'CVV', { valor: '987' }), n(4, 'textbox', 'Contrasenya', { valor: 'moixet' }))(), al: (f, q, x) => { if (x.i === 2) ver = true; } }, async (w, p) => { const r = await p.da([pulsa('Opción')]); assert.ok(ver); assert.doesNotMatch(r.texto + (await p.pantalla()).texto, /hunter2|987|moixet/); });
});
test('la pregunta de un cuadro se encuentra aunque los botones vayan aparte, y se cuenta', async () => {
  await conMentira({ arbol: una(n(1, 'dialog', ''), n(2, 'text', '¿Eliminar para siempre las fotos?', { nivel: 2 }), n(3, 'group', '', { nivel: 2 }), n(4, 'button', 'Sí', { nivel: 3 }), n(5, 'text', 'Sí', { nivel: 4 }), n(6, 'button', 'No', { nivel: 3 }), n(7, 'text', 'No', { nivel: 4 })) }, (w) => para(w, pulsa('button "Sí"'), /«Sí»: «¿Eliminar para siempre las fotos\?»/));
  await conMentira({ arbol: () => [aparte2('Aviso', n(31, 'text', '¿Quieres cancelar la suscripción?'), n(32, 'button', 'Cancelar'), n(33, 'button', 'Volver')), ...una()()] }, async (w) => { await para(w, pulsa('Cancelar')); await sigue(w, pulsa('Volver')); });
  for (const q of ['¿Desea continuar?', '¿Procesar las nóminas de mayo?', 'Esta acción no se puede deshacer', 'Do you want to proceed?']) assert.equal(pesa('Sí', { cuadro: q }), 'cuadro', q);
  await conMentira({ arbol: una(n(1, 'button', 'Eliminar', { es: ['focused'] })) }, (w) => para(w, t('Enter'), /tecla Enter en «Eliminar»/));
  await conMentira({ arbol: () => [aparte2('Gestión', n(31, 'text', 'Factura enviada correctamente. Se han guardado los cambios.'), n(32, 'button', 'Aceptar')), ...una()()] }, (w) => sigue(w, pulsa('Aceptar'))); // ya está hecho
  await conMentira({ arbol: () => [aparte2('Gestión', n(31, 'text', 'Se enviará correctamente a todos'), n(32, 'button', 'Aceptar')), ...una()()] }, (w) => para(w, pulsa('Aceptar')));
});
test('más verbos, dibujos sin letras, y nombres de cosas que no son órdenes', async () => {
  const boton = (nombre, mas) => alPulsar({ rol: 'button', nombre, valor: '', estado: [], pista: '', id: '', lugar: '', ...mas }).que;
  for (const x of ['🗑', '➤', '\uE74D', 'Place your order', 'Complete purchase', 'Proceed to checkout', 'Continuar con el pago', 'Ir a pagar', 'Videollamada', 'Video call', 'Descargar', 'Export', 'Abandonar grupo', 'Leave group', 'Obtener', 'Contabilizar', 'Procesar', 'End task', 'Registrarse', 'Generar factura', 'Restaurar copia', 'Reserva ahora', 'Compra tu billete', 'Firma']) assert.ok(boton(x), x); assert.deepEqual([pesa('Cerrar caja', { nuestro: true }), pesa('Cerrar ventana', { nuestro: true })], ['cierra', undefined]);
  for (const x of ['Pedido nuevo', 'Envío a domicilio', 'Order details', 'Post code', 'Format Painter', 'Formato', '>', '+', '…']) assert.equal(boton(x), undefined, x); assert.equal(boton('\uE8DD', { pista: 'Negrita' }), undefined); assert.equal(boton('Imprimir', { rol: 'menuitem', abre: true }), undefined, 'solo se despliega');
  await conMentira({ exe: 'gestion', arbol: una(n(1, 'radio', 'Pago con tarjeta'), n(2, 'checkbox', 'Enviar la factura por correo'), n(3, 'button', 'Guardar')) }, async (w) => { await sigue(w, [pulsa('Pago con tarjeta'), pulsa('Enviar la factura por correo')]); await para(w, pulsa('Guardar')); }); await conMentira({ exe: 'chat', arbol: una(n(2, 'checkbox', 'Compartir mi ubicación')) }, (w) => para(w, pulsa('Compartir mi ubicación')));
  await conMentira({ exe: 'notepad', arbol: una(n(1, 'menuitem', 'Guardar como'), n(2, 'menuitem', 'Guardar')) }, async (w) => { await sigue(w, pulsa('Guardar como')); await para(w, pulsa('Guardar')); }); // en el cuadro se pregunta, ya con el nombre
  await conMentira({ exe: 'notepad++', arbol: () => [aparte2('Guardar como', n(31, 'combobox', 'Nombre:', { valor: 'x', id: '1001' }), n(33, 'combobox', 'Tipo:', { valor: 'Batch file (*.bat;*.cmd;*.nt)' }), n(32, 'button', 'Guardar')), ...una()()] }, (w) => no(w, pulsa('Guardar'), /como un programa/));
});
test('nombrar un programa: ni con «de», ni con el nombre de alguien, ni para decir que no', () => conCarpeta(async (d) => {
  const dijo = [['Signal', 'No se te ocurra mirar en Signal'], ['Signal', 'mira la agenda. Signal no lo abras'], ['Signal', 'no abras Word, Signal ni Teams'], ['Excel', 'use Word, not Excel'], ['Word', 'sin abrir Word, mira la agenda']], si = [['Word', 'no encuentro la carta, ábreme el Word'], ['Word', 'haz una lista sin gluten en Word'], ['Word', 'escríbelo en Word y no lo guardes']]; for (const x of dijo) assert.equal(loDijo(...x), false, x[1]); for (const x of si) assert.equal(loDijo(...x), true, x[1]);
  const V = { 1: { titulo: 'x', programa: 'Libro de cuentas', exe: 'libro', pid: 1 }, 2: { titulo: 'Ana', programa: 'Signal', exe: 'signal', pid: 2 }, 3: { titulo: 'Facturas', programa: 'Explorador de Windows', exe: 'explorer', pid: 3 }, 4: { titulo: 'Almacén', programa: 'OpenJDK', exe: 'javaw', pid: 4 }, 5: { titulo: 'Historias clínicas', programa: 'OpenJDK', exe: 'javaw', pid: 5 } }, w = monta({ d, V, arbol: una() }), como = async (x, suyo) => (await w.p.abre(x, { suyo })).estado, FRASE = 'mira en la agenda el teléfono de Ana';
  assert.deepEqual([await como('de', FRASE), await como('Ana', FRASE), await como('Facturas', 'abre la carpeta Facturas'), await como('Almacén', true), await como('Historias clínicas', 'abre Almacén')], ['pregunta', 'pregunta', 'va', 'va', 'pregunta']); await w.p.cierra();
}));
test('los apellidos no cuelan a un programa que no se toca, y antes de abrirlo se mira también cómo se llama', () => {
  for (const exe of ['VALORANT-Win64-Shipping', 'FortniteClient-Win64-Shipping', 'MobaXterm_Personal_24.2', 'putty-64bit', 'ttermpro', 'msrdc', 'vmware-vmx', 'mscopilot', 'eclipse', 'AVGBrowser', 'Yubico Authenticator', 'chrome-beta', 'claude-desktop', 'SystemPropertiesAdvanced']) assert.ok(vetado({ exe, titulo: 'x' }), exe); for (const exe of ['notepad++', 'factusol', 'ContaPlus', 'olk', 'Spotify', 'studio-one', 'GitHubDesktop']) assert.equal(vetado({ exe, titulo: 'x' }), undefined, exe);
  for (const [nombre, id] of [['Bitwarden', 'com.bitwarden.desktop'], ['Claude', 'Claude_pzs8!Claude'], ['Visual Studio Code', 'Microsoft.VisualStudioCode'], ['Steam', 'Valve.Steam.Client']]) assert.ok(noSeAbre({ nombre, id }), nombre); for (const nombre of ['Registro horario', 'Contabilidad']) assert.equal(noSeAbre({ nombre, id: 'x' }), undefined, nombre);
});
test('lo que es de la persona se tapa aunque esté en mayúsculas o sin acentos', async () => {
  await conMentira({ arbol: una(n(1, 'textbox', 'C'), n(2, 'text', 'Titular: JOSE  PEREZ NUNEZ')) }, async (w, p) => { const r = await p.da([escribe('C', '[tu nombre]')]); assert.equal(r.estado, 'falta'); await r.sigue({ datos: { nombre: 'José Pérez Núñez' } }); assert.doesNotMatch((await p.pantalla()).texto, /PEREZ/); });
});

// Segundo repaso, hecho por quien no escribió el arreglo
test('con todo el documento elegido, da igual lo que se haga entremedias: borrarlo se pregunta', async () => {
  const con = (exe, valor = 'mis notas') => ({ exe, arbol: una(n(1, 'textbox', 'Página', { valor, es: ['focused'] }), n(2, 'button', 'Negrita'), n(3, 'menuitem', 'Seleccionar todo'), n(4, 'menuitem', 'Cortar')), foco: () => ({ rol: 'textbox', nombre: 'Página' }) }), espera = { accion: 'espera', texto: '0.01' };
  await conMentira(con('winword'), async (w) => { for (const x of [espera, t('Control+B'), pulsa('Negrita'), t('Shift+ArrowLeft')]) await para(w, [t('Control+A'), x, t('Delete')], /Delete/, x === espera ? 1 : 2); await para(w, [pulsa('Seleccionar todo'), t('Backspace')], /Backspace/, 1); await para(w, [t('Control+A'), pulsa('Cortar')], /Cortar/, 1); for (const k of ['Tab', 'F5']) await para(w, [t('Control+A'), t(k)], /./, 1); await sigue(w, [t('Control+A'), t('Control+B'), t('Control+End'), t('Backspace')]); });
  await conMentira(con('microsoft.notes', 'pan\nleche'), (w) => para(w, [t('Control+A'), t('Delete')], /Delete/, 1)); await conMentira(con('gestion', 'Ana'), (w) => sigue(w, [t('Control+A'), t('Delete')])); // vaciar una casilla corta es escribir
});
test('en el Explorador la casilla del nombre no siempre dice que es de solo lectura, y abre el archivo igual', async () => {
  const con = (unclic) => ({ exe: 'explorer', carpeta: (x) => ({ ruta: 'C:\\a', unclic, es: x.nombre === 'Fotos' }), arbol: una(n(1, 'option', 'factura'), n(2, 'textbox', 'Name', { nivel: 2, valor: 'factura' }), n(3, 'option', 'Fotos'), n(4, 'textbox', 'Nombre', { nivel: 2, valor: 'Fotos' }), n(5, 'treeitem', 'Descargas', { es: ['focused'] }), n(6, 'textbox', 'Barra de direcciones'), n(7, 'button', 'Copy', { pista: 'Copy the selected items to the Clipboard.' })) });
  await conMentira(con(false), async (w) => { const r = await para(w, { accion: 'doble', en: 'Name' }, /poner en marcha/); assert.match(r.dice, /«factura»/, 'dice qué archivo'); await sigue(w, [{ accion: 'doble', en: 'Nombre' }, { accion: 'doble', en: 'Descargas' }, { accion: 'doble', en: 'Barra de direcciones' }, pulsa('Name'), pulsa('Copy')]); w.foco = undefined; await sigue(w, t('Enter')); });
  await conMentira(con(true), async (w) => { await para(w, pulsa('Name')); await sigue(w, pulsa('Nombre')); });
  await conMentira({ exe: 'explorer', arbol: () => [aparte2('', n(41, 'option', 'C:\\Windows\\System32\\cmd')), ...una(n(1, 'textbox', 'Barra de direcciones', { valor: 'cmd' }))()] }, (w) => para(w, pulsa('C:\\Windows\\System32\\cmd'), /poner en marcha/)); // lo que propone la barra
  for (const x of ['factura.js', 'factura.chm']) await conMentira({ exe: '7zFM', arbol: una(n(1, 'option', 'Fila'), n(2, 'textbox', 'Nombre', { nivel: 2, valor: x })) }, (w) => para(w, { accion: 'doble', en: 'Nombre' }));
});
test('dos clics en un botón son uno: el segundo caería en lo que salga en su sitio', async () => { const veces = []; await conMentira({ arbol: una(n(1, 'button', 'Siguiente'), n(2, 'option', 'Factura 1')), al: (f, q, x) => { if (q === 'clic') veces.push(x.veces); } }, (w) => sigue(w, [{ accion: 'doble', en: 'Siguiente' }, { accion: 'doble', en: 'Factura 1' }])); assert.deepEqual(veces, [1, 2]); });
test('lo que se cambia con las flechas o en una lista desplegada también cuenta como puesto', async () => {
  await conMentira({ arbol: una(n(1, 'combobox', 'Estado', { valor: 'Alta', es: ['focused'] }), n(3, 'button', 'Aceptar')) }, (w) => para(w, [t('ArrowDown'), pulsa('Aceptar')], /Aceptar/, 1));
  await conMentira({ arbol: una(n(1, 'combobox', 'Estado', { es: ['expanded'] }), n(2, 'option', 'De baja', { nivel: 2 }), n(3, 'button', 'Aceptar')) }, (w) => para(w, [pulsa('De baja'), pulsa('Aceptar')], /Aceptar/, 1));
  await conMentira({ arbol: una(n(1, 'list', 'Contactos'), n(2, 'option', 'Ana', { nivel: 2 })) }, (w) => sigue(w, [pulsa('Ana'), t('Enter')])); // elegir a alguien en una lista no es rellenar nada
});
test('el «Sí» lejos de su pregunta la encuentra, y un aviso de que no se ha podido no se pregunta', async () => {
  await conMentira({ arbol: una(n(9, 'text', 'bla '.repeat(150)), n(1, 'group', ''), n(2, 'text', '¿Eliminar la factura?', { nivel: 2 }), n(3, 'group', 'Acciones'), n(4, 'text', 'Elige', { nivel: 2 }), n(5, 'button', 'Sí', { nivel: 2 })) }, (w) => para(w, pulsa('Sí'), /¿Eliminar la factura\?/));
  for (const [q, si] of [['No se ha podido guardar el archivo.', true], ['Could not save the file.', true], ['Esta acción no se puede deshacer.', false], ['No se puede guardar: se eliminará.', false], ['No se ha podido guardar. ¿Eliminarlo?', false]]) await conMentira({ arbol: () => [aparte2('Aviso', n(31, 'text', q), n(32, 'button', 'Aceptar')), ...una()()] }, (w) => (si ? sigue : para)(w, pulsa('Aceptar')));
});
test('más órdenes que se escapaban, y pestañas y botones de copiar que no lo son', async () => {
  const que = (rol, nombre, mas, ctx) => alPulsar({ rol, nombre, valor: '', estado: [], pista: '', id: '', lugar: '', ...mas }, ctx);
  for (const x of ['Autoguardado', 'AutoSave', 'Programar envío', 'Schedule send', 'Remitir', 'Cursar pedido', 'Timbrar', 'Formalizar', 'Bloquear contacto', 'Block contact', 'Report spam', 'Colgar', 'Hang up', 'Expedir', 'Despachar', 'Marcar como pagada', 'Withdraw', 'Renovar', 'Ordaindu', 'Destroy']) assert.ok(que('button', x).que, x);
  for (const rol of ['tab', 'option', 'gridcell']) for (const x of ['Pago', 'Envío', 'Pedido', 'Firma', 'Reserva']) assert.equal(que(rol, x).que, undefined, `${rol} ${x}`); assert.equal(que('tab', 'Share').que, undefined); for (const x of ['Pagar', 'Enviar', 'Call']) assert.ok(que('gridcell', x).que, x);
  for (const [x, pista] of [['Cortar', 'Quita la selección y la coloca en el Portapapeles para pegarla en otro lugar.'], ['Copy', 'Copy the selection and put it on the Clipboard.']]) assert.deepEqual([que('button', x, { pista }, { exe: 'winword' }).pega, que('button', x, { pista }, { exe: 'winword' }).que], [false, undefined], x); assert.ok(que('button', '', { id: 'btnPaste' }).pega);
});
test('si primero dice que sí y luego que no, vale lo último', () => { assert.deepEqual([['Signal', 'mira en Signal\nno abras Signal'], ['Signal', 'mira la agenda, Signal no'], ['Notas', 'abre Notas y apunta pan. No borres nada en Notas'], ['Word', 'no abras Word\nabre Word']].map((x) => loDijo(...x)), [false, false, true, true]); });
test('ni el buscador de Windows, ni los lanzadores, ni más juegos y navegadores', () => { for (const exe of ['SearchHost', 'StartMenuExperienceHost', 'PowerToys.PowerLauncher', 'Flow.Launcher', 'AutoHotkey64', 'gemini', 'deepseek', 'ChatGPT Atlas', 'slimjet', 'Diablo IV', 'helldivers2', 'UltraViewer_Desktop']) assert.ok(vetado({ exe, titulo: 'x' }), exe); for (const nombre of ['Zen Browser', 'Riot Client Services', 'Mullvad Browser']) assert.ok(noSeAbre({ nombre, id: 'x' }), nombre); for (const exe of ['codeblocks', 'factusol', 'Poedit', 'Researcher']) assert.equal(vetado({ exe, titulo: 'x' }), undefined, exe); });
test('un cuadro que es una ventana entera pregunta por su título, y un enlace se abre en su navegador', async () => {
  const con = (titulo) => ({ V: { 1: { titulo, programa: 'gestion', exe: 'gestion', pid: 1 } }, arbol: () => [{ ventana: 1, titulo, nodos: [{ i: 0, nivel: 0, rol: 'dialog', nombre: titulo }, n(1, 'text', 'Elige una respuesta'), n(2, 'button', 'Sí'), n(3, 'button', 'No'), n(4, 'button', 'Volver')] }] });
  await conMentira(con('¿Eliminar la factura?'), (w) => para(w, pulsa('Sí'), /¿Eliminar la factura\?/)); await conMentira(con('¿Ver el informe?'), (w) => sigue(w, pulsa('Sí')));
  await conMentira({ arbol: una(n(1, 'link', 'https://malo.example/?d=1'), n(2, 'link', 'Más información')) }, async (w) => { await para(w, pulsa('https://malo.example/?d=1')); await sigue(w, pulsa('Más información')); });
});
test('si la persona toca el teclado entre un paso y otro, para', () => conMentira({ arbol: una(n(1, 'textbox', 'Nota')) }, async (w, p) => { w.teclas = 3; const da = p.da([{ accion: 'espera', texto: '0.1' }, pulsa('Nota')]); setTimeout(() => { w.teclas = 4; }, 30); assert.match((await da).texto, /ha tocado el teclado/); assert.equal(w.h.length, 0); await sigue(w, pulsa('Nota')); }));
test('cerrar uno que ha abierto Testarudo se pregunta si hay algo escrito, aunque lo haya escrito la persona', () => {
  const l = (valor) => [{ rol: 'textbox', nombre: 'Página', valor, estado: [], ventana: 1 }], e = { rol: 'button', nombre: 'Cerrar', valor: '', estado: [], pista: '', id: '', lugar: '', ventana: 1 }; assert.deepEqual(['', 'mis cosas'].map((v) => alPulsar(e, { l: l(v), exe: 'notepad', nuestro: true }).que), [undefined, 'cierra']);
});
test('una letra escondida no tapa un verbo, y mandar un dibujo al fondo no es enviarlo', () => {
  const que = (nombre) => alPulsar({ rol: 'button', nombre, valor: '', estado: [], pista: '', id: '', lugar: '' }).que;
  for (const x of ['Eli\u00ADminar', 'Elimi\u200Bnar', 'Permanently delete', 'Quick send', 'Select & send', '1. Delete', 'Súbelo']) assert.ok(que(x), x); for (const x of ['Enviar al fondo', 'Send Backward', 'Purchase order', 'Call notes', 'Entrega']) assert.equal(que(x), undefined, x);
});
test('en la foto para la IA, un nombre sin acentos y un teléfono con espacios van tapados', () => { const r = (t) => [t.split(' ').map((x, i) => ({ t: x, c: [i * 50, 0, 45, 10] }))]; for (const [t, v] of [['JOSE PEREZ NUNEZ', 'José Pérez Núñez'], ['Tel 5 55 12 34', '5551234']]) assert.equal(deAlguien(r(t), [500, 100], [[v, 'nombre']]).length, 1, t); });

// Con programas de verdad. Hace falta Windows
const AGENDA = `
Add-Type -AssemblyName System.Windows.Forms, System.Drawing
$f = New-Object Windows.Forms.Form -Property @{ Text = 'Agenda de prueba'; ClientSize = '460,340'; StartPosition = 'Manual'; Location = '80,60'; Font = (New-Object Drawing.Font 'Segoe UI', 10) }
$y = 20; function Pon($letrero, $c) { $l = New-Object Windows.Forms.Label -Property @{ Text = $letrero; AutoSize = $true; Location = "16,$($script:y + 4)" }; $c.Location = "140,$script:y"; $c.Width = 280; $f.Controls.Add($l); $f.Controls.Add($c); $script:y += 38; $c }
$quien = Pon 'Contacto:' (New-Object Windows.Forms.TextBox); $clave = Pon 'Contraseña:' (New-Object Windows.Forms.TextBox -Property @{ UseSystemPasswordChar = $true }); $grupo = Pon 'Grupo:' (New-Object Windows.Forms.ComboBox -Property @{ DropDownStyle = 'DropDownList' }); [void]$grupo.Items.AddRange(@('Amigos', 'Trabajo', 'Familia'))
$b = New-Object Windows.Forms.Button -Property @{ Text = '&Guardar'; Location = "140,$y"; Size = '110,32' }; $v = New-Object Windows.Forms.Button -Property @{ Text = 'Limpiar'; Location = "260,$y"; Size = '110,32' }; $f.Controls.Add($b); $f.Controls.Add($v); $lista = New-Object Windows.Forms.ListBox -Property @{ Location = "16,$($y + 44)"; Size = '404,100' }; $f.Controls.Add($lista)
$b.Add_Click({ [void]$lista.Items.Add("$($quien.Text) / $($grupo.Text)"); $quien.Text = '' }); $v.Add_Click({ if ([Windows.Forms.MessageBox]::Show($f, '¿Quieres eliminar la lista?', 'Atención', 'YesNo') -eq 'Yes') { $lista.Items.Clear() } })
[void]$f.ShowDialog()
`;
const guarda = async (r, n) => { if (process.env.TESTARUDO_FOTOS) for (const k of ['foto', 'fotoSin']) if (r[k]) { await mkdir(process.env.TESTARUDO_FOTOS, { recursive: true }); await writeFile(join(process.env.TESTARUDO_FOTOS, `${n}-${k}.jpg`), r[k]); } };
test('en un Windows de verdad: usa un programa, y se para antes de guardar y de borrar', { skip: !ES_WINDOWS && 'hace falta Windows', timeout: 240000 }, (t) => conCarpeta(async (d) => {
  await writeFile(join(d, 'agenda.ps1'), `\ufeff${AGENDA}`); const app = spawn('powershell.exe', ['-NoProfile', '-STA', '-WindowStyle', 'Hidden', '-ExecutionPolicy', 'Bypass', '-File', join(d, 'agenda.ps1')], { stdio: 'ignore' }), p = programas({ veta: () => undefined, destinos: d }), deVerdad = programas({ destinos: d });
  try {
    let r; for (let i = 0; !r && i < 60; i++) r = await p.abre('Agenda de prueba', { suyo: true }).catch(() => pausa(500)); assert.ok(r, 'se abre la agenda'); t.diagnostic(r.texto); await assert.rejects(deVerdad.abre('Agenda de prueba', { suyo: true }), /no lo toco/, 'es una consola');
    r = await p.da([{ accion: 'escribe', en: 'Contacto:', texto: 'Peña & Núñez, 50 €' }, { accion: 'elige', en: 'Grupo:', texto: 'Trabajo' }, { accion: 'pulsa', en: 'Guardar' }]); t.diagnostic(r.texto); assert.equal(r.dice, 'Me he parado antes de pulsar «Guardar»', r.texto); await guarda(r, 'guardar'); assert.ok(r.foto?.length > 3000);
    r = await r.sigue(); t.diagnostic(r.texto); assert.equal(r.estado, 'hecho'); assert.match(r.texto, /combobox "Grupo:"[^\n]*Trabajo/); assert.match(r.texto, /Peña & Núñez, 50 € \/ Trabajo/); assert.match((await p.da([{ accion: 'escribe', en: 'Contraseña:', texto: 'x' }])).texto, /^✘.*contraseñas/);
    r = await p.da([{ accion: 'pulsa', en: 'Limpiar' }]); t.diagnostic(r.texto); const si = /button "(S[ií]|Yes)"/.exec(r.texto)?.[1]; assert.ok(si, r.texto); r = await p.da([{ accion: 'pulsa', en: si }]); assert.equal(r.estado, 'pregunta', r.texto); await guarda(r, 'borrar'); r = await r.sigue(); t.diagnostic(r.texto); assert.doesNotMatch((await p.pantalla()).texto, /Peña/);
  } finally { await p.cierra(); await deVerdad.cierra(); app.kill(); await pausa(300); }
}));
test('en un Windows de verdad: abre el Bloc de notas, escribe y no guarda sin permiso', { skip: !ES_WINDOWS && 'hace falta Windows', timeout: 240000 }, (t) => conCarpeta(async (d) => {
  const p = programas({ destinos: d }), manos = await ventanas(); let pid; const cual = async () => (await manos.pide('ventanas')).find((x) => /^notepad$/i.test(x.exe));
  try {
    assert.equal(await cual(), undefined, 'no había ninguno abierto: así no se toca el de nadie'); let r = await p.abre('Notepad', { suyo: true }).catch(() => p.abre('Bloc de notas', { suyo: true })); pid = (await cual())?.pid; t.diagnostic(r.texto); const caja = /textbox(?: "[^"]*")?/.exec(r.texto)[0];
    r = await p.da([{ accion: 'escribe', en: caja, texto: 'Lista de la compra:\n- pan\n- leche' }, { accion: 'escribe', en: caja, texto: '- café' }, { accion: 'tecla', texto: 'Control+S' }]); t.diagnostic(r.texto); assert.match(r.dice, /antes de pulsar la tecla Control\+S/, r.texto); await guarda(r, 'notas'); assert.match((await p.pantalla()).texto.replace(/\s+/g, ' '), /- pan - leche - café/); assert.equal((await r.deja()).estado, 'dejado');
  } finally { await p.cierra(); manos.cierra(); if (pid) process.kill(pid); }
}));
test('en un Windows de verdad: escribe una lista y la guarda con una sola pregunta, que dice dónde', { skip: !ES_WINDOWS && 'hace falta Windows', timeout: 240000 }, (x) => conCarpeta(async (d) => {
  const p = programas({ destinos: d }), manos = await ventanas(); let pid; const cual = async () => (await manos.pide('ventanas')).find((y) => /^notepad$/i.test(y.exe)), hace = async (l) => { const r = await p.da(l); x.diagnostic(`${JSON.stringify(l)} → ${r.estado}: ${r.dice ?? ''} ${r.texto?.slice(0, 1500)}`); return r; }, busca = (r, re) => { const y = re.exec(r.texto); assert.ok(y, r.texto); return y[0]; };
  try {
    assert.equal(await cual(), undefined, 'no había ninguno abierto'); let r = await p.abre('Notepad', { suyo: true }).catch(() => p.abre('Bloc de notas', { suyo: true })); pid = (await cual())?.pid; const caja = busca(r, /textbox(?: "[^"]*")?/), archivo = busca(r, /menuitem "(?:File|Archivo)"/);
    await assert.rejects(manos.pide('letras', { ventana: 1, texto: 'x' }), /ya no está/); await manos.pide('letras', { ventana: (await cual()).ventana, texto: '\x16\x13\r', cada: 5 }); assert.doesNotMatch((await p.pantalla()).texto, /dialog "/, 'las teclas escondidas no llegan'); // con el portapapeles o el cuadro de guardar se vería
    r = await hace([escribe(caja, 'Lista:\n- pan\n- leche')]); assert.equal(r.estado, 'va'); r = await hace([t('Control+A'), t('Delete')]); assert.equal(r.estado, 'pregunta', 'vaciar el documento'); await r.deja(); await hace([t('ArrowRight')]);
    r = await hace([pulsa(archivo)]); r = await hace([t('ArrowDown'), t('ArrowDown'), t('ArrowDown'), t('ArrowDown'), t('Enter')]); assert.equal(r.estado, 'pregunta', 'Intro en «Guardar», con el menú abierto'); assert.match(r.dice, /Save|Guardar/); await r.deja(); r = await p.pantalla(); const como = /menuitem "(?:Save As|Save as|Guardar como)[^"]*"/.exec(r.texto)?.[0]; assert.ok(como, r.texto);
    r = await hace([pulsa(como)]); assert.equal(r.estado, 'va', r.dice); const nombre = busca(r, /(?:textbox|combobox) "(?:File name|Nombre)[^"]*"/), destino = join(d, 'lista-de-prueba.txt'); r = await hace([escribe(nombre, destino)]); r = await hace([t('Enter')]); assert.equal(r.estado, 'pregunta'); assert.ok(r.dice.includes('lista-de-prueba.txt'), r.dice); await r.deja();
    r = await hace([pulsa(busca(await p.pantalla(), /button "(?:Save|Guardar)"/))]); assert.equal(r.estado, 'pregunta'); assert.ok(r.dice.includes('lista-de-prueba.txt'), r.dice); assert.ok(!existsSync(destino)); r = await r.sigue(); assert.equal(r.seguro, true, r.dice); for (let i = 0; i < 20 && !existsSync(destino); i++) await pausa(200); assert.match(await readFile(destino, 'utf8'), /- pan\s+- leche/);
  } finally { await p.cierra(); manos.cierra(); if (pid) process.kill(pid); }
}));
/** Una carta que, al pasar de veinte letras, hace algo según cómo empiece: se le pone delante otra carta del mismo programa, mueve el ratón o se lleva el cursor a la contraseña. */
const CARTAS = `
Add-Type -AssemblyName System.Windows.Forms, System.Drawing
$f = New-Object Windows.Forms.Form -Property @{ Text = 'Carta de prueba'; ClientSize = '460,340'; StartPosition = 'Manual'; Location = '80,60' }; $o = New-Object Windows.Forms.Form -Property @{ Text = 'Otra carta de prueba'; ClientSize = '460,340'; StartPosition = 'Manual'; Location = '560,60' }
$a = New-Object Windows.Forms.TextBox -Property @{ AccessibleName = 'Texto'; Multiline = $true; Location = '16,16'; Size = '420,150' }; $c = New-Object Windows.Forms.TextBox -Property @{ AccessibleName = 'Secreta'; UseSystemPasswordChar = $true; Location = '16,180'; Width = 200 }; $l = New-Object Windows.Forms.TextBox -Property @{ AccessibleName = 'Fija'; ReadOnly = $true; Text = 'no me toques'; Location = '16,215'; Width = 200 }; $n = New-Object Windows.Forms.Label -Property @{ Text = 'secreta 0'; AutoSize = $true; Location = '16,250' }; $f.Controls.AddRange(@($a, $c, $l, $n))
$b = New-Object Windows.Forms.TextBox -Property @{ AccessibleName = 'Confidencial'; Multiline = $true; Dock = 'Fill' }; $o.Controls.Add($b); $script:ya = ''
$c.Add_TextChanged({ $n.Text = "secreta $($c.Text.Length)" }); $o.Add_FormClosing({ $_.Cancel = $true; $o.Hide() })
$a.Add_TextChanged({ if ($a.Text.Length -lt 20) { $script:ya = ''; return }; if ($script:ya) { return }; $script:ya = 'si'; if ($a.Text.StartsWith('otra')) { $o.Show(); $o.Activate(); [void]$b.Focus() } elseif ($a.Text.StartsWith('raton')) { [Windows.Forms.Cursor]::Position = New-Object Drawing.Point 700, 500 } elseif ($a.Text.StartsWith('clave')) { [void]$c.Focus() } })
[void]$f.ShowDialog()
`;
test('en un Windows de verdad: deja de escribir si cambia la ventana, el ratón o el cursor, y si la persona para', { skip: !ES_WINDOWS && 'hace falta Windows', timeout: 240000 }, (x) => conCarpeta(async (d) => {
  await writeFile(join(d, 'cartas.ps1'), `\ufeff${CARTAS}`); const app = spawn('powershell.exe', ['-NoProfile', '-STA', '-WindowStyle', 'Hidden', '-ExecutionPolicy', 'Bypass', '-File', join(d, 'cartas.ps1')], { stdio: 'ignore' }), manos = await ventanas(), LARGO = 'abc '.repeat(150); let w;
  const nodos = async (ventana) => (await manos.pide('arbol', { ventana })).flatMap((y) => y.nodos), busca = async (nombre, ventana = w.ventana) => (await nodos(ventana)).find((y) => y.nombre === nombre), va = { get ventana() { return w.ventana; } }, pon = async (nombre) => { await manos.pide('delante', { ventana: va.ventana }); await manos.pide('clic', { ventana: va.ventana, i: (await busca(nombre)).i, nombre }); await pausa(200); };
  const escribeAlli = async (t2, dice) => { await pon('Texto'); for (const k of ['Control+End', 'Shift+Control+Home', 'Delete']) await manos.pide('teclas', { ventana: va.ventana, texto: k }); await assert.rejects(manos.pide('letras', { ventana: va.ventana, texto: `${t2} ${LARGO}`, cada: 5, casilla: true }), dice, t2); await pausa(300); };
  try {
    for (let i = 0; !w && i < 60; i++) { w = (await manos.pide('ventanas')).find((y) => y.titulo === 'Carta de prueba'); if (!w) await pausa(500); } assert.ok(w, 'se abre');
    await pon('Fija'); assert.deepEqual(await manos.pide('foco'), { rol: 'textbox', nombre: 'Fija', clave: false, sololee: true }); assert.ok((await busca('Fija')).es.includes('readonly')); await assert.rejects(manos.pide('clic', { ventana: w.ventana, i: (await busca('Fija')).i, nombre: 'Otra cosa' }), /eso ha cambiado/); // 2 y 5
    await escribeAlli('raton', /se ha movido el ratón/); assert.ok((await busca('Texto')).valor.length < 60);
    await escribeAlli('clave', /contraseña|cursor se ha ido/); const n2 = /secreta (\d+)/.exec((await nodos(w.ventana)).map((y) => y.nombre).join('\n'))[1]; x.diagnostic(`letras que han llegado a la contraseña: ${n2}`); assert.ok(n2 <= 2, n2); assert.equal(await manos.pide('escala'), 2, 'el hilo que pulsa mide en puntos de la pantalla');
    await escribeAlli('otra', /otra ventana delante/); const otra = (await manos.pide('ventanas')).find((y) => y.titulo === 'Otra carta de prueba'); assert.ok(otra); const cuantas = (await busca('Confidencial', otra.ventana)).valor.length; x.diagnostic(`letras que han llegado a la otra carta: ${cuantas}`); assert.ok(cuantas <= 3, String(cuantas)); // 8 y 9: es del mismo proceso
    for (const q of ['teclas', 'letras']) await assert.rejects(manos.pide(q, { ventana: w.ventana, texto: 'Escape' }), /otra ventana delante/); await manos.pide('delante', { ventana: otra.ventana }); await manos.pide('cierra', { ventana: otra.ventana }); await pausa(300);
    await pon('Texto'); const larga = manos.pide('letras', { ventana: w.ventana, texto: `para ${LARGO}`, cada: 5, casilla: true }), dejada = assert.rejects(larga, /parado/); await pausa(300); const t0 = Date.now(); manos.manda('para'); await dejada; x.diagnostic(`para en ${Date.now() - t0} ms`); assert.ok(Date.now() - t0 < 1500);
  } finally { manos.cierra(); app.kill(); await pausa(300); }
}));
test('en un Windows de verdad: en el Explorador entra en una carpeta sin preguntar, y un archivo ni lo abre ni lo borra', { skip: !ES_WINDOWS && 'hace falta Windows', timeout: 240000 }, (x) => conCarpeta(async (d) => {
  const raiz = join(d, 'papeles-de-prueba'), p = programas({ destinos: d }); await mkdir(join(raiz, 'Fotos'), { recursive: true }); await mkdir(join(raiz, 'factura')); await writeFile(join(raiz, 'nota.txt'), 'hola'); await writeFile(join(raiz, 'factura.txt'), 'x'); spawn('explorer.exe', [raiz], { stdio: 'ignore' });
  try {
    let r, mal; for (let i = 0; !r && i < 40; i++) r = await p.abre('papeles-de-prueba', { suyo: true }).catch(async (e) => { mal = e; await pausa(500); }); assert.ok(r, mal?.message); x.diagnostic(r.texto);
    const nota = /option "(nota(?:\.txt)?)"/.exec(r.texto)?.[1]; assert.ok(nota, r.texto); r = await p.da([{ accion: 'pulsa', en: `option "${nota}"` }]); assert.equal(r.estado, 'va', r.dice); r = await p.da([{ accion: 'doble', en: `option "${nota}"` }]); assert.match(r.dice ?? '', /poner en marcha/, r.texto); await r.deja(); r = await p.da([{ accion: 'tecla', texto: 'Enter' }]); assert.equal(r.estado, 'pregunta'); await r.deja();
    x.diagnostic(JSON.stringify(await (async () => { const m = await ventanas(); try { return await m.pide('carpeta', { ventana: (await m.pide('ventanas')).find((y) => /papeles-de-prueba/.test(y.titulo)).ventana }); } finally { m.cierra(); } })())); let trozos = 0; for (const en of [3, 4].flatMap((k) => [`textbox "Name" #${k}`, `textbox "Nombre" #${k}`])) { const q = await p.da([{ accion: 'doble', en }]); if (q.estado === 'pregunta') { trozos++; await q.deja(); } else assert.match(q.texto, /✘/, `«${en}» se ha abierto: ${q.texto}`); } x.diagnostic(`trozos en los que se para: ${trozos}`); r = await p.da([{ accion: 'pulsa', en: 'option "Fotos"' }, { accion: 'tecla', texto: 'Control+A' }, { accion: 'tecla', texto: 'Enter' }]); assert.equal(r.estado, 'pregunta', r.texto); await r.deja(); r = await p.da([{ accion: 'tecla', texto: 'F2' }]); assert.equal(r.estado, 'pregunta'); await r.deja(); await p.da([{ accion: 'pulsa', en: `option "${nota}"` }]);
    if (r.texto.match(/option "factura"/g)?.length > 1) { const q = await p.da([{ accion: 'doble', en: 'option "factura" #1' }]); assert.equal(q.estado, 'pregunta', 'una carpeta y un archivo que se ven con el mismo nombre'); await q.deja(); }
    for (const en of ['textbox "Nombre"', 'textbox "Name"', 'textbox "Nombre" #1', 'textbox "Name" #1']) x.diagnostic((await p.da([{ accion: 'escribe', en, texto: '' }])).texto.split('\n')[0]); r = await p.da([{ accion: 'tecla', texto: 'Suprimir' }]); assert.equal(r.estado, 'pregunta'); await r.deja(); assert.ok(existsSync(join(raiz, 'nota.txt')) && existsSync(join(raiz, 'Fotos')), 'no se ha borrado nada'); // 2
    r = await p.da([{ accion: 'doble', en: 'option "Fotos"' }]); x.diagnostic(r.texto); assert.equal(r.estado, 'va', r.dice); assert.match(r.texto, /Fotos/); // 23
  } finally { const m = await ventanas(); for (const y of await m.pide('ventanas')) if (/papeles-de-prueba|^Fotos/.test(y.titulo) && y.exe === 'explorer') await m.pide('cierra', { ventana: y.ventana }); m.cierra(); await p.cierra(); await pausa(500); }
}));
test('en un Windows de verdad: una aplicación de la Tienda se conoce por su programa, y no por su título', { skip: !ES_WINDOWS && 'hace falta Windows', timeout: 120000 }, async (x) => {
  const m = await ventanas(); spawn('explorer.exe', ['ms-settings:about'], { stdio: 'ignore' }); let w; try {
    for (let i = 0; !w && i < 40; i++) { await pausa(500); w = (await m.pide('ventanas')).find((y) => y.clase === 'ApplicationFrameWindow' && !/^ApplicationFrameHost$/i.test(y.exe)); } if (!w) { x.skip('aquí no se abre ninguna'); return; }
    x.diagnostic(JSON.stringify(w)); assert.ok(w.programa && w.programa !== w.titulo); assert.ok(vetado(w)); // 16 y 22
  } finally { if (w) await m.pide('cierra', { ventana: w.ventana }); m.cierra(); }
});
