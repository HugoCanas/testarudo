// node --test manos-windows.test.mjs — una IA usa un programa de Windows por la persona, y se para donde hay que parar
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { test } from 'node:test';
import { aparte, tira } from './ajustes.mjs';
import { deArbol, pesa, programas, seLlaman, tecla, vetado } from './manos-windows.mjs';
import { maletin } from './mcp.mjs';
import { charla, lasQueVan } from './pide.mjs';
import { ES_WINDOWS, ventanas } from './ventanas.mjs';

const pausa = (ms) => new Promise((ok) => { setTimeout(ok, ms); });

test('hay programas que no toca nunca: ni la terminal, ni las contraseñas, ni los ajustes, ni los navegadores', () => {
  for (const exe of ['cmd', 'WindowsTerminal', 'powershell', 'regedit', 'SystemSettings', 'KeePassXC', 'Bitwarden', 'chrome', 'msedge', 'Code', 'claude', 'steamwebhelper', 'Taskmgr']) assert.ok(vetado({ exe, titulo: 'x' }), exe);
  for (const exe of ['notepad', 'WINWORD', 'explorer', 'EXCEL', 'CalculatorApp', 'mspaint', 'contabilidad']) assert.equal(vetado({ exe, titulo: 'Documento' }), undefined, exe);
  assert.ok(vetado({ exe: 'explorer', titulo: 'Panel de control\\Programas' })); assert.ok(vetado({ exe: '', titulo: 'x' })); assert.ok(vetado({ exe: 'notepad', cerrado: true }));
});
test('sabe qué hay que preguntar antes de pulsarlo', () => {
  for (const [n, q] of [['Guardar como', 'guarda'], ['Eliminar', 'borra'], ['No guardar', 'borra'], ["Don't save", 'borra'], ['Enviar', 'manda'], ['Imprimir', 'manda'], ['Habilitar contenido', 'manda'], ['Cerrar', 'cierra'], ['Salir', 'cierra'], ['Archivo', undefined], ['Negrita', undefined], ['Diseño de página', undefined], ['Borde', undefined], ['Ordenar', undefined], ['Nueva pestaña', undefined], ['Border', undefined], ['Bookmarks', undefined]]) assert.equal(pesa(n), q, n);
  assert.equal(pesa('Sí', { cuadro: '¿Quieres reemplazar el archivo?' }), 'cuadro'); assert.equal(pesa('No', { cuadro: '¿Guardar los cambios?' }), 'cuadro'); assert.equal(pesa('Cancelar', { cuadro: '¿Eliminar este archivo?' }), undefined); assert.equal(pesa('Sí', { cuadro: '¿Ver la ayuda?' }), undefined);
  assert.equal(pesa('Guardar', { guardado: true }), undefined, 'ya ha dicho que sí en esta ventana'); assert.equal(pesa('Sí', { guardado: true, cuadro: 'Ya existe. ¿Reemplazarlo?' }), 'cuadro', 'pero no a pisar otro'); assert.equal(pesa('', { lleva: true }), 'nose'); assert.equal(pesa('Cerrar', { nuestro: true }), undefined);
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
    if (que === 'ventanas') return Object.entries(V).map(([k, x]) => ({ ventana: +k, de: +k, caja: [0, 0, 400, 300], delante: w.delante === +k, ...x })); if (que === 'arbol') return w.arbol(); if (que === 'puntero') return { punto: w.raton, portapapeles: 5 };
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
  assert.deepEqual([String(r.foto), String(r.fotoSin)], ['CON', 'SIN']); assert.deepEqual(w.hechos.at(-2), ['pinta', [[10, 80, 100, 18]], undefined]); assert.equal(w.hechos.at(-1)[2].length, 1, 'el correo que se ve en la foto va tapado para la IA');
  r = await r.sigue(); assert.deepEqual([r.estado, r.seguro, w.lista], ['hecho', true, ['El del seguro']]); assert.ok(existsSync(join(r.destino, 'encargo.json')));
  r = await p.da([{ accion: 'pulsa', en: 'Eliminar todo' }]); assert.equal(r.estado, 'pregunta'); r = await r.sigue(); assert.ok(w.cuadro); assert.match(r.texto, /¿Quieres eliminarlos\?/); r = await p.da([{ accion: 'pulsa', en: 'Sí' }]); assert.equal(r.dice, 'Me he parado antes de pulsar «Sí»', '«Sí» a borrar lo dice ella'); assert.equal(w.lista.length, 1); await r.sigue(); assert.equal(w.lista.length, 0);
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
