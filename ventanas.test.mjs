// node --test ventanas.test.mjs — lo que se hace en un programa de Windows sale explicado paso a paso
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { test } from 'node:test';
import { aparte, pide, tira } from './ajustes.mjs';
import { ensena, frasea } from './ensena.mjs';
import { datoDe, deAlguien, ES_WINDOWS, grabaVentanas, lee, loQuePone, ventanas } from './ventanas.mjs';

const { jpegjs } = pide('playwright-core/lib/utilsBundle'), pausa = (ms) => new Promise((ok) => { setTimeout(ok, ms); });
const dichos = (l) => l.flatMap((e) => e.pasos.map((p) => frasea(p.paso))), palabras = (t, y = 100, h = 20, hueco = 8) => { let x = 40; return t.split(' ').map((w) => { const c = [x, y, w.length * 10, h]; x += w.length * 10 + hueco; return { t: w, c }; }); };

test('sabe qué es de la persona y qué no, por la casilla y por lo que pone', () => {
  assert.equal(datoDe('Correo electrónico', 'ana@ejemplo.es'), 'correo'); assert.equal(datoDe('Contacto', 'ana@ejemplo.es'), 'correo'); assert.equal(datoDe('Nombre'), 'nombre');
  assert.equal(datoDe('Nombre del producto', 'Tornillo'), undefined); assert.equal(datoDe('Nombre:', 'informe.docx', '1001'), undefined, 'al guardar un archivo'); assert.equal(datoDe('Notas', 'Llamar mañana al 612345678 por lo del coche'), undefined, 'un texto largo que lleva un teléfono no es un teléfono');
  const r = [palabras('Cliente: ana@ejemplo.es 612 34 56 78'), palabras('Gracias, Ana Ruiz', 200), palabras('Total: 1.234.567,89')], t = deAlguien(r, [1000, 500], [['Ana Ruiz', 'nombre']]);
  assert.deepEqual(t.map((x) => x[4]), ['correo', 'telefono', 'nombre']); assert.ok(t[0][0] > 12 && t[0][0] < 14 && t[0][2] > 14 && t[0][1] < 20 && t[0][1] + t[0][3] > 24, JSON.stringify(t[0]));
});
test('si un programa no dice cómo se llama lo que se pulsa, lo lee de la foto', () => {
  const barra = [{ t: 'Archivo', c: [10, 10, 60, 16] }, { t: 'Guardar', c: [100, 10, 60, 16] }, { t: 'como', c: [166, 11, 40, 16] }, { t: 'Ver', c: [260, 10, 30, 16] }];
  assert.equal(loQuePone([barra], [400, 200], [35, 9]).nombre, 'Guardar como'); assert.equal(loQuePone([barra], [400, 200], [70, 9]).nombre, 'Ver'); assert.equal(loQuePone([barra], [400, 200], [50, 70]), undefined);
});

/** Un Windows de mentira: cuenta lo que se le diga como si lo hubiera hecho una persona. */
async function deMentira(d) {
  const foto = join(d, 'f.jpg'), im = { width: 400, height: 300, data: Buffer.alloc(400 * 300 * 4, 230) }; for (let i = 0; i < 4 * 400 * 280; i += 44) im.data[i] = 20; await writeFile(foto, jpegjs.encode(im, 90).data);
  let di; const cajas = {}, w = { dichas: [], ordenes: [], lee: async (l) => l.map(() => [palabras('Archivo Editar Ver', 10, 14, 20)]) };
  w.abre = async ({ oye }) => { di = oye; return { manda: (q, x) => { w.ordenes.push([q, x]); if (q === 'dichos') w.dichas = x.lista; if (q === 'acaba') oye({ que: 'fin', momento: { t: Date.now(), ventana: 1, titulo: 'Agenda', programa: 'Agenda', foto, mide: [400, 300], cajas: {}, caja: null } }); }, cierra() {} }; };
  w.haz = async (pasos) => { let t = Date.now(); for (const { quien, ...x } of pasos) { t += 1000; const caja = [10, (quien.charCodeAt(0) % 20) * 4, 20, 5]; if (x.que === 'corrige') di({ ...x, quien, t }); else { di({ que: 'paso', quien, sel: '', clave: false, ...x, momento: { t, ventana: 1, titulo: 'Agenda', programa: 'Agenda', foto, mide: [400, 300], cajas: { ...cajas }, caja, punto: x.punto ?? [50, 50], ...x.momento } }); cajas[quien] = caja; } await pausa(5); } };
  w.pulsa = (cual) => di({ que: 'mando', cual }); return w;
}
test('junta lo que se hace en un programa como en una web: lo escrito y el botón van en la misma foto, y lo de cada uno no sale', async () => {
  const d = aparte('ventanas'); await mkdir(d, { recursive: true });
  try {
    const w = await deMentira(d), g = await grabaVentanas({ carpeta: d, frasea, avisa: (t) => assert.fail(t), abre: w.abre, lee: w.lee }); await w.haz([
      { accion: 'pulsa', en: 'menuitem "Archivo"', quien: 'a' }, { accion: 'pulsa', en: 'textbox "Nombre"', quien: 'n' }, { accion: 'escribe', en: 'textbox "Nombre"', quien: 'n', texto: 'Ana Ruiz' }, { accion: 'pulsa', en: 'textbox "Notas"', quien: 'o' }, { accion: 'escribe', en: 'textbox "Notas"', quien: 'o', texto: 'Del gimnasio' },
      { accion: 'escribe', en: 'textbox "Clave"', quien: 'c', texto: '', clave: true }, { accion: 'pulsa', en: 'button "Guardar"', quien: 'g' }, { accion: 'pulsa', en: 'combobox "Grupo"', quien: 'z' }, { accion: 'pulsa', en: 'option "Trabajo"', quien: 't' }, { accion: 'pulsa', en: 'option "Ana"', quien: 'l' }, { accion: 'doble', en: 'option "Ana"', quien: 'l' },
      { accion: 'pulsa', en: 'textbox "Hoja"', quien: 'h' }, { que: 'corrige', accion: 'selecciona', quien: 'h', texto: 'Mi título' }, { accion: 'pulsa', en: '""', quien: 'x', punto: [39, 6] }, { accion: 'pulsa', en: 'option "Foto.png"', quien: 'f' }, { que: 'corrige', accion: 'arrastra', quien: 'f', a: 'treeitem "Viaje"' }, { accion: 'escribe', en: '""', quien: 'j', texto: null }, { accion: 'tecla', en: '""', quien: 'j', texto: 'Control+S' }]);
    const { escenas, programas } = await g.fin(), { dichas } = w;
    assert.deepEqual(dichos(escenas), ['Pulsa «Archivo»', 'En «Nombre» escribe tu nombre', 'En «Notas» escribe «Del gimnasio»', 'En «Clave» escribe tu contraseña', 'Pulsa «Guardar»', 'Pulsa «Grupo»', 'Elige «Trabajo»', 'Haz doble clic en «Ana»', 'Selecciona «Mi título»', 'Pulsa «Editar»', 'Arrastra «Foto.png» hasta «Viaje»', 'Escribe aquí', 'Pulsa la tecla Ctrl+S']);
    assert.equal(escenas[1].pasos.length, 4, 'las tres casillas y el botón, en la misma foto'); assert.deepEqual(programas, ['Agenda']); assert.equal(dichas.length, 13); assert.ok(!JSON.stringify(escenas.map(({ foto, ...e }) => e)).includes('Ana Ruiz'));
  } finally { await tira(d); }
});

test('la ventana de «Enséñamelo una vez» pregunta si es en un programa, y la guía dice con cuál se hace', async () => {
  const d = aparte('ventanas'), carpetas = join(d, 'guias'); await mkdir(d, { recursive: true });
  try {
    const w = await deMentira(d), dicho = [], r = await ensena({ titulo: 'Guardar un contacto', programa: true, carpetas, sinVentana: true, avisa: (t) => dicho.push(t), conVentanas: { abre: w.abre, lee: w.lee }, async alGrabar(g, m) {
      assert.equal(await m.textContent('#graba [data-en]:not([hidden])'), 'Haz en el programa lo que quieras enseñar, como siempre. Cuando acabes, pulsa Terminar.'); const [, x] = w.ordenes.find(([q]) => q === 'graba'); assert.equal(x.ajenos.length, 2, 'ni Testarudo ni su ventana salen en la guía');
      await w.haz([{ accion: 'pulsa', en: 'button "Nuevo"', quien: 'a' }, { accion: 'escribe', en: 'textbox "Teléfono:"', quien: 'b', texto: '612 34 56 78' }, { accion: 'pulsa', en: 'button "Borrar todo"', quien: 'c' }]); w.pulsa('quita'); w.pulsa('pausa'); await w.haz([{ accion: 'pulsa', en: 'button "Otra cosa"', quien: 'd' }]); w.pulsa('pausa');
      await w.haz([{ accion: 'pulsa', en: 'button "Guardar"', quien: 'e' }]); await m.waitForFunction(() => document.querySelectorAll('#graba .dichos li').length === 3); w.pulsa('acaba');
    }, async alEditar(m) { assert.ok(await m.locator('#edita').isVisible()); await m.close(); } });
    const g = JSON.parse(await readFile(join(r.destino, 'guia.json'), 'utf8')), html = await readFile(r.html, 'utf8'); assert.deepEqual(g.escenas.flatMap((e) => e.pasos.map((p) => p.dicho)), ['Pulsa «Nuevo»', 'En «Teléfono» escribe tu teléfono', 'Pulsa «Guardar»']);
    assert.deepEqual(g.programas, ['Agenda']); assert.match(html, /Se hace con Agenda\. Son 3 pasos\./); assert.match(await readFile(r.md, 'utf8'), /Se hace con Agenda\./); assert.ok(!existsSync(join(r.destino, 'prueba.spec.js')), 'no es una web'); assert.ok(!html.includes('612 34')); assert.ok(existsSync(r.pdf));
  } finally { await tira(d); }
});

// Con un programa de verdad, y el ratón y el teclado de verdad. Hace falta Windows
const AGENDA = `
Add-Type -AssemblyName System.Windows.Forms, System.Drawing
$f = New-Object Windows.Forms.Form -Property @{ Text = 'Agenda'; ClientSize = '460,380'; StartPosition = 'Manual'; Location = '80,60'; Font = (New-Object Drawing.Font 'Segoe UI', 10) }
$menu = New-Object Windows.Forms.MenuStrip; $archivo = $menu.Items.Add('&Archivo'); $limpia = $archivo.DropDownItems.Add('&Vaciar la lista'); $f.Controls.Add($menu); $f.MainMenuStrip = $menu
$y = 40; function Pon($letrero, $c) { $l = New-Object Windows.Forms.Label -Property @{ Text = $letrero; AutoSize = $true; Location = "16,$($script:y + 4)" }; $c.Location = "140,$script:y"; $c.Width = 280; $f.Controls.Add($l); $f.Controls.Add($c); $script:y += 38; $c }
$quien = Pon 'Contacto:' (New-Object Windows.Forms.TextBox); $correo = Pon 'Correo:' (New-Object Windows.Forms.TextBox); $clave = Pon 'Contraseña:' (New-Object Windows.Forms.TextBox -Property @{ UseSystemPasswordChar = $true })
$grupo = Pon 'Grupo:' (New-Object Windows.Forms.ComboBox -Property @{ DropDownStyle = 'DropDownList' }); [void]$grupo.Items.AddRange(@('Amigos', 'Trabajo', 'Familia'))
$b = New-Object Windows.Forms.Button -Property @{ Text = '&Guardar'; Location = "140,$y"; Size = '110,32' }; $f.Controls.Add($b); $lista = New-Object Windows.Forms.ListBox -Property @{ Location = "16,$($y + 44)"; Size = '404,100' }; $f.Controls.Add($lista)
$b.Add_Click({ [void]$lista.Items.Add("$($quien.Text) · $($correo.Text)"); $quien.Text = ''; $correo.Text = ''; $clave.Text = '' }); $limpia.Add_Click({ $lista.Items.Clear() })
[void]$f.ShowDialog()
`;
const MIRA = String.raw`Add-Type -AssemblyName System.Drawing, System.Windows.Forms
Add-Type @'
using System; using System.Text; using System.Runtime.InteropServices;
public static class V { public delegate bool F(IntPtr h, IntPtr l); [DllImport("user32.dll")] public static extern bool EnumWindows(F f, IntPtr l); [DllImport("user32.dll")] public static extern bool IsWindowVisible(IntPtr h); [DllImport("user32.dll", CharSet=CharSet.Unicode)] public static extern int GetWindowText(IntPtr h, StringBuilder s, int n); [DllImport("user32.dll", CharSet=CharSet.Unicode)] public static extern int GetClassName(IntPtr h, StringBuilder s, int n); [DllImport("user32.dll")] public static extern bool GetWindowRect(IntPtr h, int[] r); [DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(IntPtr h, out uint p); [DllImport("user32.dll")] public static extern int GetWindowLong(IntPtr h, int i);
public static string Todas() { var o = new StringBuilder(); EnumWindows((h, l) => { if (!IsWindowVisible(h)) return true; var a = new StringBuilder(200); var b = new StringBuilder(200); GetWindowText(h, a, 200); GetClassName(h, b, 200); var r = new int[4]; GetWindowRect(h, r); uint p; GetWindowThreadProcessId(h, out p); string n = "?"; try { n = System.Diagnostics.Process.GetProcessById((int)p).ProcessName; } catch {} o.AppendLine("#v " + n + " | " + a + " | " + b + " | " + string.Join(",", r) + " | ex " + GetWindowLong(h, -20).ToString("x")); return true; }, IntPtr.Zero); return o.ToString(); } }
'@
[V]::Todas()
$p = [System.Windows.Forms.Cursor]::Position; "#raton $($p.X),$($p.Y)"
$s = [System.Windows.Forms.Screen]::PrimaryScreen.Bounds; $b = New-Object System.Drawing.Bitmap $s.Width, $s.Height; [System.Drawing.Graphics]::FromImage($b).CopyFromScreen(0, 0, 0, 0, $b.Size)
$m = New-Object System.IO.MemoryStream; (New-Object System.Drawing.Bitmap $b, 640, 480).Save($m, [System.Drawing.Imaging.ImageFormat]::Jpeg); "#jpg " + [Convert]::ToBase64String($m.ToArray())
`;
test('en un Windows de verdad: se hace algo en un programa y sale la guía, con sus fotos', { skip: !ES_WINDOWS && 'hace falta Windows', timeout: 100000 }, async (t) => {
  const d = aparte('ventanas'), fotos = join(d, 'fotos'); await mkdir(fotos, { recursive: true }); await writeFile(join(d, 'agenda.ps1'), `\ufeff${AGENDA}`);
  const app = spawn('powershell.exe', ['-NoProfile', '-STA', '-WindowStyle', 'Hidden', '-ExecutionPolicy', 'Bypass', '-File', join(d, 'agenda.ps1')], { stdio: 'ignore' }); let manos, g;
  try {
    const t0 = Date.now(); manos = await ventanas(); t.diagnostic(`arranca en ${Date.now() - t0} ms`); let w;
    for (let i = 0; !w && i < 60; i++) { w = (await manos.pide('ventanas')).find((x) => x.titulo === 'Agenda'); if (!w) await pausa(500); } assert.ok(w, 'se abre la agenda');
    const ve = async (ventana) => (await manos.pide('arbol', { ventana })).flatMap((x) => x.nodos), busca = async (rol, nombre, ventana = w.ventana) => { for (let i = 0; i < 10; i++) { const n = (await ve(ventana)).find((x) => x.rol === rol && x.nombre === nombre && x.caja); if (n) return n; await pausa(200); } throw new Error(`no veo ${rol} "${nombre}": ${JSON.stringify((await ve(ventana)).map((x) => `${x.rol} "${x.nombre}"`))}`); };
    const toca = async (rol, nombre, ventana) => { await manos.pide('clic', { i: (await busca(rol, nombre, ventana)).i }); await pausa(400); }, escribe = async (texto, teclado) => { await manos.pide('letras', { texto, cada: 30, teclado }); await pausa(150); };
    await manos.pide('delante', { ventana: w.ventana }); const avisos = [];
    g = await grabaVentanas({ carpeta: fotos, ajenos: [manos.pid], frasea, avisa: (x) => { avisos.push(x); t.diagnostic(`aviso: ${x}`); } }); await pausa(3000);
    await toca('textbox', 'Contacto:'); await escribe('El del seguro', true); await toca('textbox', 'Correo:'); await escribe('ana@ejemplo.es'); /* sin teclado: como si lo dictara */ await manos.pide('teclas', { texto: 'Tab' }); await pausa(300); await escribe('secreto1', true);
    await toca('combobox', 'Grupo:'); await pausa(500); await toca('option', 'Trabajo'); await toca('button', 'Guardar'); await pausa(600); await toca('menuitem', 'Archivo'); await pausa(400); await toca('menuitem', 'Vaciar la lista'); await pausa(1200);
    const { escenas, final, programas } = await g.fin(), l = dichos(escenas); t.diagnostic(l.join(' | ')); t.diagnostic(JSON.stringify(programas)); t.diagnostic(JSON.stringify(escenas.map((e) => ({ mide: e.mide, tapa: e.tapa, cajas: e.pasos.map((p) => p.caja) }))));
    if (process.env.TESTARUDO_FOTOS) { await mkdir(process.env.TESTARUDO_FOTOS, { recursive: true }); for (const [i, e] of [...escenas, final].entries()) if (e.foto) await writeFile(join(process.env.TESTARUDO_FOTOS, `${i}.jpg`), e.foto); }
    assert.deepEqual(l, ['En «Contacto» escribe «El del seguro»', 'En «Correo» escribe tu correo', 'En «Contraseña» escribe tu contraseña', 'Pulsa «Grupo»', 'Elige «Trabajo»', 'Pulsa «Guardar»', 'Pulsa «Archivo»', 'Pulsa «Vaciar la lista»']);
    assert.ok(escenas.every((e) => e.foto?.length > 3000 && e.pasos.every((p) => p.caja)), 'cada paso con su foto y su sitio'); assert.ok(!JSON.stringify(escenas.map(({ foto, ...e }) => e)).match(/ana@|secreto1/), 'lo de cada uno no sale'); assert.ok(final.foto);

    // Lo mismo, entero: la ventana de Testarudo, que se aparta y vuelve, y el botón de Terminar de su ventanita
    g.cierra(); g = undefined; const cual = async (titulo) => (await manos.pide('ventanas')).find((x) => x.titulo.startsWith(titulo)), pantalla = async (n) => { if (process.env.TESTARUDO_FOTOS) await manos.pide('pantalla', { a: join(process.env.TESTARUDO_FOTOS, `${n}.png`) }); };
    const r = await ensena({ titulo: 'Guardar un contacto', programa: true, carpetas: join(d, 'guias'), avisa: (x) => t.diagnostic(x), async alGrabar() {
      const di2 = (x) => console.log(`#${((Date.now() - t0) / 1000).toFixed(1)} ${x}`); setTimeout(async () => { try { const { execFileSync } = await import('node:child_process'); di2(JSON.stringify((await manos.pide('ventanas')).map((x) => [x.titulo, x.exe, x.caja]))); await writeFile(join(d, 'mira.ps1'), MIRA); console.log(execFileSync('powershell.exe', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', join(d, 'mira.ps1')], { encoding: 'utf8', maxBuffer: 1e8 })); } catch (e) { di2(e.message); } }, 45000).unref(); di2('graba'); await pausa(3000); await manos.pide('delante', { ventana: w.ventana }); di2('delante'); await toca('textbox', 'Contacto:'); di2('toca'); await escribe('Fontanero', true); di2('escribe'); await toca('button', 'Guardar'); await pausa(800);
      const mando = await cual('Grabando'); assert.ok(mando, 'se ve la ventanita'); assert.ok(!(await cual('Guardar un contacto')), 'la ventana de Testarudo se ha apartado'); await pantalla('grabando'); di2('va a terminar'); await toca('button', 'Terminar', mando.ventana); di2('terminar pulsado');
    }, async alEditar(m) { await pausa(1500); assert.ok(await cual('Guardar un contacto'), 'y al acabar vuelve'); await pantalla('retocar'); await m.close(); } });
    const guia = JSON.parse(await readFile(join(r.destino, 'guia.json'), 'utf8')); assert.deepEqual(guia.escenas.flatMap((e) => e.pasos.map((p) => p.dicho)), ['En «Contacto» escribe «Fontanero»', 'Pulsa «Guardar»']); assert.equal(guia.programas.length, 1);
  } finally { g?.cierra(); manos?.cierra(); app.kill(); await pausa(300); await tira(d); }
});
