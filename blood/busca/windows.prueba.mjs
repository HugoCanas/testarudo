// Lo que solo pasa en Windows: la letra del disco, los archivos que están en la nube, los que tiene abiertos otro
// programa, los Documentos llevados a otro sitio, el doble clic. En los demás no hace nada.
//   node --test busca/windows.prueba.mjs
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { after, test } from 'node:test';
import { fileURLToPath } from 'node:url';

const skip = process.platform !== 'win32' && 'es de Windows', BUSCA = fileURLToPath(new URL('../salida/busca.exe', import.meta.url)), raiz = realpathSync.native(mkdtempSync(join(tmpdir(), 'busca-win-'))), espera = (ms) => new Promise((ok) => { setTimeout(ok, ms); });
after(() => rmSync(raiz, { recursive: true, force: true, maxRetries: 20, retryDelay: 200 }));
/** Un guion de PowerShell. Va en un archivo, para no pelearse con las comillas. */
function ps(t, env = process.env) { const f = join(raiz, 'guion.ps1'); writeFileSync(f, `\uFEFF$ErrorActionPreference = 'Stop'\n[Console]::OutputEncoding = [Text.Encoding]::UTF8\n${t}`); const r = spawnSync('powershell.exe', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', f], { env, encoding: 'utf8', timeout: 120000 }); assert.equal(r.status, 0, r.stderr + r.stdout); return r.stdout.trim(); }
const entre = (t) => `'${t.replaceAll("'", "''")}'`;
let van = 0;
function sitio(archivos = {}) {
  const d = join(raiz, `p${++van}`), docs = join(d, 'docs'), suya = join(d, 'suya'), env = { ...process.env, BUSCA_CARPETA: suya, TESTARUDO_IDIOMA: 'es', BUSCA_NAVEGADOR: join(d, 'no-hay.exe') }; mkdirSync(docs, { recursive: true });
  const pon = (n, t) => { const f = join(docs, n); mkdirSync(dirname(f), { recursive: true }); writeFileSync(f, t); return f; }, di = (...a) => spawnSync(BUSCA, a, { env, encoding: 'utf8', timeout: 100000 }), json = (q) => JSON.parse(di('--json', '--', q).stdout);
  for (const [n, t] of Object.entries(archivos)) pon(n, t); return { d, docs, suya, env, pon, di, json, anade: (c = docs) => { const r = di('añade', c); assert.equal(r.status, 0, r.stderr + r.stdout); return r.stdout; } };
}
/** Abre la ventana y habla con ella como lo haría la página. */
async function ventana(s) {
  const r = s.di(), url = new URL(/http:\/\/127\.0\.0\.1:\d+\/entra\/\w{64}/.exec(r.stderr)?.[0] ?? assert.fail(r.stderr + r.stdout)), llave = /let llave = '(\w{64})'/.exec(await (await fetch(url)).text())[1];
  const pide = async (que, datos = {}) => (await fetch(new URL(`/${que}`, url), { method: 'POST', headers: { origin: url.origin, 'x-busca': llave, 'content-type': 'application/json' }, body: JSON.stringify({ pagina: 'prueba', ...datos }) })).json();
  const alDia = async () => { for (let i = 0; i < 200; i++) { const e = await pide('estado'); if (e.marcha.que === 'hecho') return e; await espera(100); } return assert.fail('no acaba'); }; return { url, pide, alDia };
}
const procesos = () => JSON.parse(ps(`ConvertTo-Json -Compress @(Get-CimInstance Win32_Process | Where-Object { $_.ParentProcessId -and ($_.Name -eq 'busca.exe' -or $_.Name -eq 'conhost.exe') } | ForEach-Object { @{ id = $_.ProcessId; padre = $_.ParentProcessId; nombre = $_.Name; orden = $_.CommandLine; ventana = [string](Get-Process -Id $_.ProcessId -ErrorAction SilentlyContinue).MainWindowHandle } })`) || '[]');

test('letra del disco en mayúscula y en minúscula, barras del revés, nombres con acentos y rutas larguísimas', { skip }, () => {
  const s = sitio({ 'Año 2024/Señal del piso ñandú.txt': 'La señal del piso fueron 900 euros.' }), hondo = `${Array(12).fill('carpeta con un nombre largo').join('/')}/hondo.txt`; s.pon(hondo, 'El tesoro está muy hondo.'); assert.ok(join(s.docs, hondo).length > 300);
  s.anade(s.docs[0].toLowerCase() + s.docs.slice(1)); assert.match(s.anade(s.docs[0].toUpperCase() + s.docs.slice(1)), /Ya se buscaba ahí/); assert.match(s.anade(s.docs.replaceAll('\\', '/')), /Ya se buscaba ahí/); assert.match(s.anade(s.docs.toUpperCase()), /Ya se buscaba ahí/);
  const [x] = s.json('señal del piso').documentos; assert.ok(x.archivo.endsWith('Año 2024\\Señal del piso ñandú.txt'), x.archivo); assert.equal(x.archivo[1], ':'); assert.doesNotMatch(x.archivo, /^\\\\\?/); assert.match(s.json('tesoro hondo').documentos[0].archivo, /hondo\.txt$/); assert.match(s.di('carpetas').stdout, /2 documentos/);
  for (const c of ['C:\\', 'C:\\Windows', 'C:\\Program Files']) assert.equal(s.di('añade', c).status, 2, c);
});

test('en la consola de siempre los acentos se ven bien', { skip }, () => {
  const s = sitio({ 'Señal ñandú.txt': 'La señal del piso, «¿cuánto?».' }), sale = join(s.d, 'sale.txt'); s.anade();
  // Una consola de verdad, y se lee lo que ha quedado escrito en ella
  const dentro = join(s.d, 'dentro.ps1'); writeFileSync(dentro, `\uFEFFchcp 850 | Out-Null\n& ${entre(BUSCA)} 'señal'\n$r = $Host.UI.RawUI; $b = $r.GetBufferContents((New-Object System.Management.Automation.Host.Rectangle 0, 0, ($r.BufferSize.Width - 1), 40)); $t = for ($y = 0; $y -le 40; $y++) { -join (0..($r.BufferSize.Width - 1) | ForEach-Object { $b[$y, $_].Character }) }\n[IO.File]::WriteAllLines(${entre(sale)}, [string[]]$t)\n`);
  ps(`Start-Process powershell.exe -ArgumentList '-NoProfile -ExecutionPolicy Bypass -File "${dentro}"' -WindowStyle Hidden -Wait`, s.env); const t = readFileSync(sale, 'utf8'); console.log(t.trim()); assert.match(t, /Señal ñandú\.txt/); assert.match(t, /«La señal del piso, «¿cuánto\?»\.»/);
});

test('lo que está en la nube no se descarga, y se dice', { skip }, () => {
  const s = sitio({ 'aqui.txt': 'El tesoro está aquí.', 'sin conexión.txt': 'El tesoro está fuera.' }); ps(`attrib +O ${entre(join(s.docs, 'sin conexión.txt'))}`);
  // Uno como los de OneDrive de verdad, hecho con lo mismo que usa OneDrive: pesa, pero no está, y nadie lo puede traer
  const como = ps(`Add-Type -TypeDefinition @'
using System; using System.Runtime.InteropServices;
public static class Nube {
  [StructLayout(LayoutKind.Sequential, CharSet = CharSet.Unicode)] public struct Quien { public uint T; [MarshalAs(UnmanagedType.LPWStr)] public string N; [MarshalAs(UnmanagedType.LPWStr)] public string V; public IntPtr I; public uint IL; public IntPtr F; public uint FL; public Guid G; }
  [StructLayout(LayoutKind.Sequential)] public struct Como { public uint T; public ushort H, HM, P, PM; public uint S, L, M; }
  [StructLayout(LayoutKind.Sequential, CharSet = CharSet.Unicode)] public struct Hueco { [MarshalAs(UnmanagedType.LPWStr)] public string N; public long C, A, W, H; public uint At, Pad; public long Len; public IntPtr I; public uint IL, F; public int R; public long U; }
  [DllImport("cldapi.dll", CharSet = CharSet.Unicode)] static extern int CfRegisterSyncRoot(string p, ref Quien q, ref Como c, uint f);
  [DllImport("cldapi.dll", CharSet = CharSet.Unicode)] static extern int CfCreatePlaceholders(string p, [In, Out] Hueco[] h, uint n, uint f, out uint van);
  public static string Haz(string d, string n) {
    var q = new Quien { N = "Prueba", V = "1", G = Guid.NewGuid() }; q.T = (uint)Marshal.SizeOf(q); var c = new Como { H = 2, P = 3 }; c.T = (uint)Marshal.SizeOf(c);
    int a = CfRegisterSyncRoot(d, ref q, ref c, 0); long t = DateTime.Now.ToFileTime(); var id = Marshal.AllocHGlobal(4);
    var h = new[] { new Hueco { N = n, C = t, A = t, W = t, H = t, At = 0x80, Len = 5000, I = id, IL = 4, F = 2 } }; uint van; int b = CfCreatePlaceholders(d, h, 1, 0, out van); return a.ToString("x") + " " + b.ToString("x") + " " + h[0].R.ToString("x");
  }
}
'@
[Nube]::Haz(${entre(s.docs)}, 'de la nube.txt'); $f = ${entre(join(s.docs, 'de la nube.txt'))}; if ([IO.File]::Exists($f)) { '{0:x}' -f [int][IO.File]::GetAttributes($f) }`); console.log('archivo de la nube:', como);
  const antes = Date.now(); s.anade(); assert.ok(Date.now() - antes < 20000, 'no se queda esperando'); const sin = s.di('sin-leer').stdout; console.log(sin); assert.match(sin, /sin conexión\.txt\n.*en la nube/); assert.equal(s.json('tesoro').documentos.length, 1);
  if (existsSync(join(s.docs, 'de la nube.txt'))) { assert.match(sin, /de la nube\.txt\n.*en la nube/); assert.match(ps(`'{0:x}' -f [int][IO.File]::GetAttributes(${entre(join(s.docs, 'de la nube.txt'))})`), /^4\w{5}$/, 'sigue sin estar'); }
  ps(`attrib -O ${entre(join(s.docs, 'sin conexión.txt'))}`); assert.equal(s.di('pone-al-dia').status, 0); assert.equal(s.json('tesoro').documentos.length, 2, 'cuando ya está, se lee');
  ps(`attrib +O ${entre(join(s.docs, 'aqui.txt'))}`); assert.equal(s.di('pone-al-dia').status, 0); const x = s.json('tesoro aquí').documentos.find((y) => /aqui/.test(y.archivo)); assert.ok(x, 'lo que ya se sabía se guarda'); assert.equal(x.cita, ''); assert.match(s.di('tesoro aquí').stdout, /en la nube/);
});

test('con el archivo abierto en Word se lee, y si otro programa no lo suelta se dice y se intenta luego', { skip }, () => {
  const s = sitio({ 'abierto.txt': 'El tesoro lo está escribiendo alguien.', 'agarrado.txt': 'El tesoro no se puede mirar.' });
  ps(`$a = [IO.File]::Open(${entre(join(s.docs, 'abierto.txt'))}, 'Open', 'ReadWrite', 'Read'); $b = [IO.File]::Open(${entre(join(s.docs, 'agarrado.txt'))}, 'Open', 'ReadWrite', 'None'); & ${entre(BUSCA)} pone-al-dia; $env:BUSCA_CARPETA = ${entre(s.suya)}; & ${entre(BUSCA)} añade ${entre(s.docs)}; $a.Close(); $b.Close()`, s.env);
  const sin = s.di('sin-leer').stdout; assert.match(sin, /agarrado\.txt\n.*sin leer/); assert.doesNotMatch(sin, /abierto\.txt/); assert.equal(s.json('tesoro').documentos.length, 1); s.di('pone-al-dia'); assert.equal(s.json('tesoro').documentos.length, 2, 'cuando lo suelta, se lee');
});

test('la ventana: los Documentos llevados a otro sitio, abrir con el programa de siempre y cerrarse sola', { skip }, async () => {
  const s = sitio(), aparte = join(s.d, 'Otro disco', 'Papeles de ñu'), CLAVE = 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Explorer\\User Shell Folders', raro = 'Factura, 100%20 & más #1 (ñ) %TEMP%; x.md'; mkdirSync(aparte, { recursive: true }); writeFileSync(join(aparte, raro), 'El tesoro está en la cueva.');
  const antes = ps(`(Get-Item ${entre(CLAVE)}).GetValue('Personal', '', 'DoNotExpandEnvironmentNames')`), anota = join(s.d, 'anota.cjs'), visto = join(s.d, 'visto.txt'); writeFileSync(anota, `require('fs').writeFileSync(${JSON.stringify(visto)}, process.argv.slice(2).join('\\n'))`); s.env.BUSCA_RARA = join(s.d, 'Otro disco');
  try {
    // Los .md se abren con un programa de mentira, que apunta qué le han dado
    ps(`Set-ItemProperty ${entre(CLAVE)} Personal ${entre('%BUSCA_RARA%\\Papeles de ñu')} -Type ExpandString\n$k = 'HKCU:\\Software\\Classes'; New-Item "$k\\.md" -Force -Value 'BuscaPrueba.md' | Out-Null; New-Item "$k\\BuscaPrueba.md\\shell\\open\\command" -Force -Value ${entre(`"${process.execPath}" "${anota}" "%1"`)} | Out-Null`);
    const v = await ventana(s), e = await v.pide('estado'); console.log(JSON.stringify(e.usuales)); assert.equal(e.usuales.find((u) => u.nombre === 'Documentos')?.ruta, aparte); assert.equal((await v.pide('anade', { carpeta: `"${aparte}"` })).carpetas.length, 1); await v.alDia();
    const { documentos: [x] } = await v.pide('busca', { pregunta: 'tesoro cueva', cuantos: 5 }); assert.equal(x.archivo, join(aparte, raro)); assert.equal(await v.pide('abre', { archivo: x.archivo }), null); for (let i = 0; i < 100 && !existsSync(visto); i++) await espera(100); assert.equal(readFileSync(visto, 'utf8'), x.archivo);
    assert.equal(await v.pide('abre', { archivo: x.archivo, carpeta: true }), null); await espera(3000); console.log('ventanas de carpetas:', ps(`@((New-Object -ComObject Shell.Application).Windows() | ForEach-Object { "$($_.LocationURL) [$(@($_.Document.SelectedItems() | ForEach-Object { $_.Name }) -join ';')]" }) -join ' | '`));
    const l = procesos(), suyo = l.find((p) => p.nombre === 'busca.exe' && /--ventana/.test(p.orden)); console.log(JSON.stringify(l)); assert.ok(suyo); assert.equal(suyo.ventana, '0', 'no se ve ninguna ventana negra'); assert.ok(!l.some((p) => p.nombre === 'conhost.exe' && p.padre === suyo.id), 'ni tiene consola');
    await v.pide('adios'); let sigue = true; for (let i = 0; i < 40 && sigue; i++) { await espera(500); sigue = await fetch(new URL('/', v.url)).then(() => true, () => false); } assert.equal(sigue, false);
  } finally { ps(`Set-ItemProperty ${entre(CLAVE)} Personal ${entre(antes)} -Type ExpandString\nRemove-Item 'HKCU:\\Software\\Classes\\.md', 'HKCU:\\Software\\Classes\\BuscaPrueba.md' -Recurse -Force -ErrorAction SilentlyContinue`); }
});

test('con doble clic se abre el navegador de siempre y la consola se cierra', { skip }, async () => {
  const s = sitio({ 'a.txt': 'El tesoro.' }); s.anade(); const env = { ...s.env }; delete env.BUSCA_NAVEGADOR;
  const segundos = Number(ps(`$t = Get-Date; $p = Start-Process -FilePath ${entre(BUSCA)} -PassThru; if (-not $p.WaitForExit(30000)) { throw 'sigue abierta' }; if ($p.ExitCode) { throw "ha acabado con $($p.ExitCode)" }; [int]((Get-Date) - $t).TotalSeconds`, env)); console.log(`ha tardado ${segundos} s`); assert.ok(segundos < 20);
  await espera(5000); console.log('navegadores:', ps(`@(Get-CimInstance Win32_Process | Where-Object { $_.CommandLine -match '127\\.0\\.0\\.1:\\d+/entra/' } | ForEach-Object { $_.Name }) -join ' '`) || 'ninguno');
});

test('el índice, en la carpeta de la persona, solo lo ve ella', { skip }, () => {
  const s = sitio({ 'a.txt': 'El tesoro.' }), casa = join(process.env.USERPROFILE, `busca-prueba-${process.pid}`); s.env.HOME = casa; delete s.env.BUSCA_CARPETA; mkdirSync(casa);
  try { s.anade(); const t = ps(`(Get-Acl ${entre(join(casa, '.busca'))}).Access | ForEach-Object { "$($_.IdentityReference) $($_.FileSystemRights)" }`); console.log(t); assert.doesNotMatch(t, /Everyone|Todos|BUILTIN\\(Users|Usuarios)|Authenticated Users/); } finally { rmSync(casa, { recursive: true, force: true, maxRetries: 10 }); }
});
