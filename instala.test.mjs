// node --test instala.test.mjs
// La instalación de verdad, de principio a fin, solo se prueba en los Windows de GitHub, que son de usar y tirar: pone iconos, una tarea y una entrada en Configuración. En los demás sitios se mira lo que se puede mirar sin instalar nada.
import assert from 'node:assert/strict';
import { execFile, execFileSync, spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { dirname, join } from 'node:path';
import { after, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import { aparte, tira } from './ajustes.mjs';
import { NOMBRE } from './reloj.mjs';

const AQUI = fileURLToPath(new URL('.', import.meta.url)), D = aparte('instala-prueba'), lee = (f, como = 'utf8') => readFileSync(join(AQUI, f), como), pausa = (ms) => new Promise((ok) => { setTimeout(ok, ms); });
const corre = (que, args, { entra, ...mas } = {}) => new Promise((ok) => { const h = execFile(que, args, { encoding: 'utf8', timeout: 400000, maxBuffer: 1e8, ...mas }, (e, sale, mal) => ok({ codigo: e ? e.code ?? 'cortado' : 0, sale: `${sale}${mal}` })); h.stdin?.end(entra ?? ''); });
after(() => tira(D));

it('los archivos de Windows van escritos como Windows los entiende, también en el ZIP de GitHub', () => {
  const ps = lee('windows/instala.ps1'), cmd = lee('Instalar Testarudo.cmd'); assert.equal(ps[0], '\uFEFF', 'sin el BOM, el PowerShell de Windows lee mal los acentos'); assert.doesNotMatch(cmd, /[^\x00-\x7f]/); assert.match(lee('.gitattributes'), /^\*\.cmd text eol=crlf$/m);
  if (process.platform === 'win32') assert.ok(cmd.split('\n').slice(0, -1).every((l) => l.endsWith('\r')));
  const codigo = ps.split('\n').filter((l) => !/^\s*(#|<#)/.test(l)).join('\n'); assert.doesNotMatch(codigo.replace(/'(?:[^']|'')*'/g, ''), /[“”‘’]/, 'para PowerShell son comillas'); assert.doesNotMatch(codigo, /[‘’]/);
  for (const [, es, en] of codigo.matchAll(/\(T '((?:[^']|'')*)' '((?:[^']|'')*)'\)/g)) { assert.doesNotMatch(en.replaceAll('Instalar Testarudo', ''), /[«»¿¡ñáéíóú]/, en); assert.deepEqual(es.match(/\{\d\}/g), en.match(/\{\d\}/g), es); } assert.equal([...codigo.matchAll(/\(T '/g)].length, [...codigo.matchAll(/\(T '(?:[^']|'')*' '(?:[^']|'')*'\)/g)].length, 'cada frase, en los dos idiomas');
  assert.match(ps, new RegExp(`\\$Tarea = '${NOMBRE}'`), 'es la tarea que pone reloj.mjs');
});
it('el icono de Windows lleva los mismos dibujos que la extensión', () => { const ico = lee('windows/testarudo.ico', null); for (const n of [16, 32, 48, 128]) assert.ok(ico.includes(lee(`extension/iconos/${n}.png`, null)), `el de ${n}`); });

it('lo instalado guarda lo que se hace fuera del programa, y los datos donde siempre', async () => {
  const d = join(D, 'suelto'), suya = join(D, 'Lo de Íñigo'); mkdirSync(d); for (const f of ['ajustes.mjs', 'idioma.mjs', 'frases.mjs', 'en.mjs']) cpSync(join(AQUI, f), join(d, f)); writeFileSync(join(d, 'package.json'), '{"type":"module"}'); writeFileSync(join(d, 'ajustes.json'), JSON.stringify({ carpeta: suya }));
  const env = { ...process.env, LOCALAPPDATA: join(D, 'local') }; delete env.TESTARUDO_CARPETA; delete env.TESTARUDO_MIO; const { sale } = await corre(process.execPath, ['--input-type=module', '-e', "const a = await import('./ajustes.mjs'); console.log(JSON.stringify([a.SUYO, a.guardaEn('guias'), a.MIO]))"], { cwd: d, env });
  assert.deepEqual(JSON.parse(sale), [suya, join(suya, 'guias'), join(D, 'local', 'testarudo')]);
});
it('Testarudo se cierra desde la terminal, aunque se abriera sin ventana', async () => {
  const env = { ...process.env, TESTARUDO_CARPETA: join(D, 'cierra'), TESTARUDO_IDIOMA: 'es' }, h = spawn(process.execPath, [join(AQUI, 'casa.mjs'), '--sin-abrir'], { env, stdio: ['ignore', 'pipe', 'inherit'] }), fin = new Promise((ok) => { h.on('close', ok); });
  try { await new Promise((ok) => { h.stdout.on('data', (x) => /Testarudo está en/.test(x) && ok()); }); assert.match((await corre(process.execPath, [join(AQUI, 'entra.mjs'), '--cierra'], { env })).sale, /Testarudo se ha cerrado/); assert.equal(await fin, 0); assert.match((await corre(process.execPath, [join(AQUI, 'entra.mjs'), '--close'], { env })).sale, /No estaba abierto/); } finally { h.kill(); }
});

it('si no se puede abrir y no hay ventana donde decirlo, lo cuenta en un archivo', { skip: process.platform === 'win32' && 'abriría el Bloc de notas' }, async () => {
  const ocupan = await Promise.all(Array.from({ length: 10 }, (_, i) => new Promise((ok) => { const s = createServer((q, r) => r.end('otro')); s.on('error', () => ok()).listen(5330 + i, '127.0.0.1', () => ok(s)); }))), d = join(D, 'noabre'), r = (...a) => corre(process.execPath, [join(AQUI, 'casa.mjs'), '--sin-abrir', ...a], { env: { ...process.env, TESTARUDO_CARPETA: d, TESTARUDO_IDIOMA: 'es', PATH: '' } });
  try { assert.equal((await r()).codigo, 1); assert.ok(!existsSync(join(d, 'mio', 'Testarudo no se abre.txt'))); assert.equal((await r('--sin-ventana')).codigo, 1); assert.match(readFileSync(join(d, 'mio', 'Testarudo no se abre.txt'), 'utf8'), /tus datos no se pierden[^]*EADDRINUSE/); } finally { for (const s of ocupan) s?.close(); }
});

const DE_USAR = process.platform === 'win32' && !!process.env.GITHUB_ACTIONS;
it('en un Windows: se instala con doble clic, se abre desde su icono, se pone al día abierto y se quita dejando lo de la persona', { skip: !DE_USAR && 'pone iconos y una tarea: solo en los Windows de GitHub', timeout: 20 * 60000 }, async (t) => {
  // Una persona con acentos y con una letra que el Windows de España no tiene, y una carpeta de descargas de las difíciles
  const suya = join(D, 'Łucía Muñoz'), local = join(suya, 'AppData', 'Local'), de = join(suya, 'Descargas & más (1)', 'testarudo [mejoras]'), base = join(local, 'Programs', 'Testarudo'), programa = join(base, 'programa'), datos = join(local, 'testarudo'), hecho = join(suya, 'testarudo'); mkdirSync(local, { recursive: true });
  const env = { ...process.env, LOCALAPPDATA: local, USERPROFILE: suya, TESTARUDO_IDIOMA: 'es' }; for (const x of ['PSModulePath', 'TESTARUDO_CARPETA', 'TESTARUDO_MIO', 'NODE_TEST_CONTEXT', 'NODE_OPTIONS']) delete env[x];
  for (const f of execFileSync('git', ['-C', AQUI, 'ls-files', '-z'], { encoding: 'utf8' }).split('\0').filter((x) => x && !x.startsWith('.claude/'))) { mkdirSync(dirname(join(de, f)), { recursive: true }); cpSync(join(AQUI, f), join(de, f)); writeFileSync(`${join(de, f)}:Zone.Identifier`, '[ZoneTransfer]\r\nZoneId=3\r\n'); } // como lo deja el Explorador al extraer un ZIP de Internet
  const cmd = join(de, 'Instalar Testarudo.cmd'), porCmd = (linea, mas) => corre('cmd.exe', ['/d', '/s', '/c', `"${linea}"`], { windowsVerbatimArguments: true, env, ...mas }), instala = async (args = '-Si -SinAbrir', mas) => { const c = Date.now(), r = await porCmd(`"${cmd}" ${args}`, mas); t.diagnostic(`${args}: ${r.codigo}, ${Math.round((Date.now() - c) / 1000)} s\n${r.sale}${r.codigo === 2 ? `[instalacion.txt] ${registro()}` : ''}`); return r; };
  const ps = async (codigo) => { const r = await corre('powershell.exe', ['-NoProfile', '-EncodedCommand', Buffer.from(`$ProgressPreference='SilentlyContinue';[Console]::OutputEncoding=[Text.UTF8Encoding]::new($false);${codigo}`, 'utf16le').toString('base64')], { env }); return r.sale.trim(); };
  const menu = await ps("[Environment]::GetFolderPath('Programs', 'DoNotVerify')") + '\\Testarudo', icono = await ps("[Environment]::GetFolderPath('DesktopDirectory', 'DoNotVerify')") + '\\Testarudo.lnk', clave = 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\Testarudo', apuntado = async () => { const j = await ps(`Get-ItemProperty '${clave}' -ErrorAction SilentlyContinue | ConvertTo-Json`); return j ? JSON.parse(j) : undefined; };
  const suyos = async () => (await ps(`Get-CimInstance Win32_Process -Filter "Name='node.exe'" | Where-Object { $_.ExecutablePath -like '*\\Programs\\Testarudo\\*' } | ForEach-Object { $_.ProcessId }`)).split(/\s+/).filter(Boolean).map(Number), registro = () => (existsSync(join(base, 'instalacion.txt')) ? readFileSync(join(base, 'instalacion.txt'), 'utf8') : '');
  process.env.TESTARUDO_MIO = datos; const suelta = `file:///${AQUI.replaceAll('\\', '/')}servidor.mjs`, llaves = async () => (await corre(process.execPath, ['--input-type=module', '-e', `const s = await import(${JSON.stringify(suelta)}); console.log(JSON.stringify([5330, 5331, 5332].map(s.llaveDe)))`], { env: { ...env, TESTARUDO_MIO: datos } })).sale;
  /** La página, si contesta: con la llave de esta persona. */
  const pagina = async (espera = 40000) => { for (const c = Date.now(); ; await pausa(500)) { if (existsSync(join(datos, 'llave'))) for (const [i, k] of JSON.parse(await llaves()).entries()) { const r = await fetch(`http://127.0.0.1:${5330 + i}/${k}/`).catch(() => undefined); if (r?.ok) return r.text(); } if (Date.now() - c > espera) return undefined; } };
  const pulsa = (lnk) => ps(`Start-Process -FilePath '${lnk.replaceAll("'", "''")}'`), tarea = () => ps(`$t = Get-ScheduledTask -TaskName '${NOMBRE}' -ErrorAction SilentlyContinue; if ($t) { $t.Actions[0].Arguments }`);
  let web;
  try {
    await t.test('abierto desde dentro del ZIP, dice que primero hay que extraerlo', async () => { const solo = join(D, 'Temp1_testarudo.zip'); mkdirSync(solo); cpSync(cmd, join(solo, 'Instalar Testarudo.cmd')); const r = await porCmd(`"${join(solo, 'Instalar Testarudo.cmd')}"`); assert.equal(r.codigo, 1); assert.match(r.sale, /Extraer todo[^]*Extract all/); });
    await t.test('si dice que no, no se hace nada', async () => { const r = await instala('', { entra: 'n\r\n\r\n' }); assert.equal(r.codigo, 3, r.sale); assert.match(r.sale, /solo para ti[^]*Configuración > Aplicaciones[^]*No he hecho nada/); assert.ok(!existsSync(base)); assert.match((await instala('-Idioma en-US', { entra: '\r\n\r\n' })).sale, /only for you[^]*I have not done anything/); });
    await t.test('sin Internet, o si lo que llega no es lo que publica nodejs.org, no instala nada', async () => {
      const zip = Buffer.alloc(300000, 'x'), nombre = 'node-v24.0.0-win-x64.zip', suma = createHash('sha256').update(zip).digest('hex'); let como; web = createServer((q, r) => { if (q.url.endsWith('.txt')) return r.end(`${como === 'otro' ? 'a'.repeat(64) : suma}  ${nombre}\n`); r.writeHead(200, { 'content-length': zip.length }); if (como === 'corta') { r.write(zip.subarray(0, 1000)); return setTimeout(() => r.destroy(), 200); } return r.end(zip); }); await new Promise((ok) => { web.listen(0, '127.0.0.1', ok); }); const u = `http://127.0.0.1:${web.address().port}`;
      for (const [c, dice] of [['otro', /no es igual que lo que publica nodejs\.org/], ['corta', /No he podido descargar/]]) { como = c; const r = await instala(`-Si -SinAbrir -NodeSuyo -DeNode ${u}`); assert.equal(r.codigo, 2, r.sale); assert.match(r.sale, dice); assert.ok(!existsSync(programa) && !existsSync(join(base, 'nuevo'))); }
      const r = await instala('-Si -SinAbrir -NodeSuyo -DeNode http://127.0.0.1:9'); assert.equal(r.codigo, 2); assert.match(r.sale, /[^.]\. Comprueba que tienes Internet/); assert.ok(!existsSync(icono) && !(await apuntado()));
    });
    await t.test('sin Node en el ordenador, lo descarga y se instala', async () => {
      const r = await instala('-Si -SinAbrir -NodeSuyo', { env: { ...Object.fromEntries(Object.entries(env).filter(([k]) => k.toUpperCase() !== 'PATH')), PATH: `${process.env.SystemRoot}\\System32;${process.env.SystemRoot}` } }); assert.equal(r.codigo, 0, r.sale + registro()); assert.match(r.sale, /Descargo Node 24\.[^]*Listo\. Testarudo está instalado/);
      for (const x of [icono, `${menu}\\Testarudo.lnk`, `${menu}\\Cerrar Testarudo.lnk`, `${menu}\\Desinstalar Testarudo.lnk`, join(programa, 'node', 'node.exe'), join(programa, 'node_modules', 'playwright'), join(programa, 'extension', 'iconos', '16.png')]) assert.ok(existsSync(x), x);
      for (const x of ['node_modules/typescript', '.claude', 'examen', 'casa.test.mjs', 'Instalar Testarudo.cmd']) assert.ok(!existsSync(join(programa, x)), x); assert.deepEqual(readdirSync(base).sort(), ['instalacion.txt', 'npm', 'programa']); assert.equal(JSON.parse(readFileSync(join(programa, 'ajustes.json'), 'utf8')).carpeta, hecho);
      const a = await apuntado(); assert.equal(a.DisplayName, 'Testarudo'); assert.ok(existsSync(a.DisplayIcon) && a.EstimatedSize > 10000 && a.UninstallString.includes(programa), JSON.stringify(a)); assert.equal((await corre('node.exe', ['--version'])).codigo, 0);
    });
    await t.test('el icono del escritorio abre la página, sin ventana negra', async () => {
      await pulsa(icono); const p = await pagina(); assert.match(p ?? '', /Cerrar Testarudo/, 'la página contesta'); assert.ok(p.includes('mcp add testarudo -- "') && p.includes(join(programa, 'entra.mjs')) && !/npx -y github/.test(p), 'para usarlo desde otra IA dice el que está instalado');
      const [n] = await suyos(); assert.ok(n); const ventanas = await ps(`Get-Process node, conhost, OpenConsole, WindowsTerminal -ErrorAction SilentlyContinue | Where-Object { $_.MainWindowHandle -ne 0 -and $_.MainWindowTitle -match 'node|casa|Testarudo' } | ForEach-Object { "$($_.Name) $($_.MainWindowTitle)" }`); assert.equal(ventanas, '');
      await pulsa(`${menu}\\Cerrar Testarudo.lnk`); for (let i = 0; i < 40 && (await suyos()).length; i++) await pausa(500); assert.deepEqual(await suyos(), [], 'y desde el menú Inicio se cierra');
    });
    await t.test('se pone al día estando abierto: lo de la persona sigue, y la tarea de los avisos pasa a este', async () => {
      await pulsa(`${menu}\\Testarudo.lnk`); assert.ok(await pagina()); const antes = await suyos(); mkdirSync(join(hecho, 'guias', 'mía'), { recursive: true }); writeFileSync(join(hecho, 'guias', 'mía', 'guia.json'), '{}'); writeFileSync(join(datos, 'datos'), 'lo mío'); mkdirSync(join(programa, 'sesiones', 'clase'), { recursive: true }); writeFileSync(join(programa, 'sesiones', 'clase', 'a.txt'), 'deberes'); writeFileSync(join(programa, 'ajustes.json'), JSON.stringify({ carpeta: hecho, java: 'el mío' }));
      assert.equal((await corre(process.execPath, [join(AQUI, 'avisame.mjs'), '--siempre'], { env })).codigo, 0); assert.ok(!(await tarea()).includes(programa)); rmSync(icono); const j = JSON.parse(readFileSync(join(de, 'package.json'), 'utf8')); writeFileSync(join(de, 'package.json'), JSON.stringify({ ...j, version: '9.9.9' }));
      const r = await instala('-Si'); assert.equal(r.codigo, 0, r.sale + registro()); assert.match(r.sale, /Ya tienes Testarudo[^]*Listo/); assert.ok(await pagina(), 'se vuelve a abrir solo'); const ahora = await suyos(); assert.ok(ahora.length && !ahora.some((x) => antes.includes(x)), 'es otro');
      assert.equal((await apuntado()).DisplayVersion, '9.9.9'); assert.equal(JSON.parse(readFileSync(join(programa, 'ajustes.json'), 'utf8')).java, 'el mío'); assert.ok(existsSync(join(programa, 'sesiones', 'clase', 'a.txt'))); assert.ok(!existsSync(icono), 'quien quitó el icono no lo quiere'); assert.ok(!existsSync(join(base, 'antes')));
      const a = await tarea(); assert.ok(a.includes(join(programa, 'avisame.mjs')) && a.includes(join(programa, 'node', 'node.exe')), a);
    });
    await t.test('se pone al día desde dentro, con el instalador de la nueva en su ventana, y se vuelve a abrir', async () => {
      const j = JSON.parse(readFileSync(join(de, 'package.json'), 'utf8')); writeFileSync(join(de, 'package.json'), JSON.stringify({ ...j, version: '9.9.10' })); const antes = await suyos(), r = await corre(join(programa, 'node', 'node.exe'), [join(programa, 'actualiza.mjs'), de, '--si'], { env }); t.diagnostic(r.sale); assert.match(r.sale, /Tus datos y tus guías no se tocan[^]*Se abre una ventana/);
      for (const c = Date.now(); Date.now() - c < 300000 && (await apuntado())?.DisplayVersion !== '9.9.10'; await pausa(3000)); t.diagnostic(registro()); assert.equal((await apuntado()).DisplayVersion, '9.9.10'); assert.ok(await pagina(), 'se vuelve a abrir solo'); const ahora = await suyos(); assert.ok(ahora.length && !ahora.some((x) => antes.includes(x))); assert.ok(existsSync(join(hecho, 'guias', 'mía', 'guia.json'))); assert.equal(JSON.parse(readFileSync(join(programa, 'ajustes.json'), 'utf8')).java, 'el mío'); assert.ok(existsSync(join(de, 'casa.mjs')), 'la carpeta de la persona no se borra');
    });
    await t.test('si la versión nueva no arranca, sigue la de antes y se vuelve a abrir', async () => {
      const bueno = readFileSync(join(de, 'entra.mjs')); writeFileSync(join(de, 'entra.mjs'), 'throw new Error("rota");'); const r = await instala(); assert.equal(r.codigo, 2, r.sale); assert.match(r.sale, /no arranca[^]*La versión que tenías sigue en su sitio/); writeFileSync(join(de, 'entra.mjs'), bueno); assert.ok(await pagina()); assert.ok(!existsSync(join(base, 'nuevo')));
    });
    await t.test('se quita desde Configuración, estando abierto, y deja lo de la persona', async () => {
      const r = await porCmd((await apuntado()).QuietUninstallString); t.diagnostic(r.sale); assert.equal(r.codigo, 0, r.sale); assert.ok(r.sale.includes(hecho) && r.sale.includes(datos), 'dice dónde queda'); assert.deepEqual(await suyos(), []); for (const x of [base, menu, icono]) assert.ok(!existsSync(x), `${x}: ${existsSync(x) && readdirSync(x)}`); assert.equal(await apuntado(), undefined); assert.equal(await tarea(), '');
      assert.equal(readFileSync(join(datos, 'datos'), 'utf8'), 'lo mío'); assert.ok(existsSync(join(hecho, 'guias', 'mía', 'guia.json'))); assert.equal(readFileSync(join(hecho, 'sesiones', 'clase', 'a.txt'), 'utf8'), 'deberes', 'lo de clase, que estaba al lado del programa, se aparta');
    });
  } finally { web?.close(); web?.closeAllConnections(); if (existsSync(join(programa, 'windows', 'instala.ps1'))) { t.diagnostic(registro()); await corre('powershell.exe', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', join(AQUI, 'windows', 'instala.ps1'), '-Quita', '-Si'], { env }); }
    await corre('taskkill.exe', ['/F', '/T', '/IM', 'msedge.exe'], { env }); // la página se ha abierto en el Edge de GitHub (esto no se pasa en otro sitio): si se queda ahí, sus cuadros se comen los clics de las pruebas de después
  }
});
