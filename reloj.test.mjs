// node --test reloj.test.mjs
// Lo del sistema de verdad (la tarea y el aviso) solo se prueba en los ordenadores de GitHub, que son de usar y tirar: en el de una persona no se toca nada.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdir, mkdtemp, readFile, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { it } from 'node:test';

process.env.TESTARUDO_CARPETA = await mkdtemp(join(tmpdir(), "reloj d'aquí ")); // con espacios, comilla y acento, como las de mucha gente
const { NOMBRE, orden, pon, puesto, quita } = await import('./reloj.mjs'), { EL_AVISA, notifica, pendientes } = await import('./avisame.mjs'), pausa = (ms) => new Promise((ok) => { setTimeout(ok, ms); });
const DE_USAR = !!process.env.CI && !(process.platform === 'linux' && (() => { try { execFileSync('systemctl', ['--user', 'show-environment'], { stdio: 'ignore' }); return false; } catch { return true; } })());

it('la tarea del sistema mira lo que toca con Testarudo cerrado, y se quita sin dejar rastro', { skip: !DE_USAR && 'toca el ordenador: solo en los de GitHub' }, async () => {
  assert.equal(await puesto(), false); const web = createServer((q, r) => r.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }).end('<title>Parque</title><main><h1>El parque</h1><p>Abierto</p></main>')); await new Promise((ok) => { web.listen(0, '127.0.0.1', ok); });
  const d = join(process.env.TESTARUDO_CARPETA, 'mio', 'pendientes', 'a1'); await mkdir(d, { recursive: true }); await writeFile(join(d, 'aviso.json'), JSON.stringify({ id: 'a1', titulo: 'El parque', cuando: 'ponga «Abierto»', donde: `http://127.0.0.1:${web.address().port}/`, regla: { tipo: 'sale', texto: 'Abierto' }, cada: 60, hecha: new Date().toISOString(), activa: true, fallos: 0, veces: [], proxima: 0 }));
  try {
    await pon(); assert.equal(await puesto(), true); await pon(); // ponerla dos veces no hace dos
    const ya = { win32: ['schtasks.exe', ['/Run', '/TN', NOMBRE]], darwin: ['launchctl', ['kickstart', `gui/${process.getuid?.()}/${NOMBRE}`]], linux: ['systemctl', ['--user', 'start', '--no-block', `${NOMBRE}.service`]] }[process.platform]; execFileSync(...ya, { stdio: 'inherit' }); // sin esperar a la media hora
    for (let i = 0; i < 120 && pendientes()[0].activa && !pendientes()[0].sinAviso; i++) await pausa(500); const [a] = pendientes(); console.log(JSON.stringify(a)); assert.equal(a.vio, 'Abierto');
    if (process.platform === 'linux') assert.deepEqual([a.activa, a.sinAviso?.veces], [true, 1], 'el Linux de GitHub no tiene pantalla: el aviso no ha salido, así que no se da por hecho'); else assert.equal(a.activa, false);
  } finally { await quita(); web.close(); web.closeAllConnections(); }
  assert.equal(await puesto(), false);
});

it('el aviso sale en el sistema, diga lo que diga la web', { skip: (!DE_USAR || process.platform === 'linux') && 'hace falta un escritorio de los de GitHub' }, async () => {
  assert.equal(await notifica({ titulo: 'Ya está: "Zapatillas" & <b>más</b>', texto: `49,95 €. ¡Corre! $(rm -rf /) '; exit 1 #`, donde: 'https://tienda.example/a?b=1&c="2"' }), true);
  if (process.platform === 'win32') { const n = execFileSync('powershell.exe', ['-NoProfile', '-Command', "[Windows.UI.Notifications.ToastNotificationManager,Windows.UI.Notifications,ContentType=WindowsRuntime]>$null; [Console]::OutputEncoding=[Text.Encoding]::UTF8; [Windows.UI.Notifications.ToastNotificationManager]::History.GetHistory('" + EL_AVISA + "') | ForEach-Object { $_.Content.GetXml() }"], { encoding: 'utf8' }); assert.match(n, /Ya está: "Zapatillas" &amp; &lt;b&gt;más&lt;\/b&gt;[^]*49,95 €\. ¡Corre! \$\(rm -rf \/\) '; exit 1 #/); assert.match(n, /launch="https:\/\/tienda\.example\/a\?b=1&amp;c=&quot;2&quot;"/); }
});

it('la orden lleva este mismo Node y la carpeta de la persona', async () => { const o = orden(); assert.equal(o[0], process.execPath); assert.ok(o.includes('--mira') && o.at(-1) === `--carpeta=${process.env.TESTARUDO_CARPETA}`); await readFile(o[1]); });

it('la tarea del sistema va en el idioma de la persona, aunque los textos todavía salgan en español', () => {
  const de = (idioma) => execFileSync(process.execPath, ['--input-type=module', '-e', `console.log((await import(${JSON.stringify(new URL('reloj.mjs', import.meta.url).href)})).orden().join('\\n'))`], { encoding: 'utf8', env: { ...process.env, TESTARUDO_IDIOMA: idioma } }).split('\n').find((x) => x.startsWith('--idioma')); assert.deepEqual([de('en-US'), de('ca-ES')], ['--idioma=en', '--idioma=es']);
});
