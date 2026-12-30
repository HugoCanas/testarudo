#!/usr/bin/env node
// Pone Testarudo al día desde dentro: mira en GitHub si hay una versión más nueva, dice de dónde viene, pregunta y, si algo falla, se queda la que había.
// testarudo actualiza              mira si hay otra y pregunta
// testarudo actualiza CARPETA      con el ZIP que has descargado tú, ya extraído
// testarudo actualiza --si         sin preguntar
import { execFile, spawn } from 'node:child_process';
import { createWriteStream, existsSync, readdirSync, readFileSync, realpathSync } from 'node:fs';
import { cp, mkdir, readdir, rename, rm, stat, writeFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { basename, dirname, join, relative, resolve, sep } from 'node:path';
import { createInterface } from 'node:readline/promises';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { fileURLToPath } from 'node:url';
import { aparte, candado, tira } from './ajustes.mjs';
import { di, LENGUA } from './idioma.mjs';

const AQUI = dirname(fileURLToPath(import.meta.url)), ES_WINDOWS = process.platform === 'win32', TOPE = 200e6;
const paquete = (d) => { try { return JSON.parse(readFileSync(join(d, 'package.json'), 'utf8')); } catch { return {}; } };
/** De dónde se descarga: lo dice package.json, que es también lo que usa npx. */
const sitio = (d = AQUI) => { const [, repo, rama] = /^github:([\w.-]+\/[\w.-]+)#([\w./-]+)$/.exec(paquete(d).desde ?? '') ?? []; return { repo, rama, pagina: `https://github.com/${repo}/tree/${rama}` }; };
/** De qué día es esa copia. GitHub lo apunta en hecha.txt al hacer el ZIP: en la carpeta de quien lo programa no está. */
const marca = (d) => { try { const [, sha, dia] = /^([\da-f]{40}) (\S+)/.exec(readFileSync(join(d, 'hecha.txt'), 'utf8')) ?? []; return sha && { sha, dia }; } catch { return undefined; } };
/** Con la hora, si las dos son del mismo día. */
const elDia = (x, y) => { const d = new Date(x); return y && new Date(y).toDateString() === d.toDateString() ? d.toLocaleString(LENGUA, { dateStyle: 'long', timeStyle: 'short' }) : d.toLocaleDateString(LENGUA, { dateStyle: 'long' }); };
/** Cómo ha llegado aquí esta copia, porque cada una se pone al día de una manera: la que instaló «Instalar Testarudo», una carpeta suelta, la que trae npx o la de quien lo programa. */
export function deQueTipo(d = AQUI, { windows = ES_WINDOWS, env = process.env } = {}) {
  if (existsSync(join(d, '.git'))) return 'git'; if (basename(dirname(d)) === 'node_modules') return 'npx';
  return windows ? (relative(join(env.LOCALAPPDATA ?? homedir(), 'Programs', 'Testarudo', 'programa'), d) === '' ? 'instalada' : 'suelta') : 'carpeta';
}
/** Los archivos que le faltan a una copia para abrir `desde`: sigue lo que cada uno pide a los demás. */
export function leFaltan(d = AQUI, desde = ['entra.mjs', 'casa.mjs', 'actualiza.mjs']) {
  const visto = new Set(), faltan = [], mira = (f) => { if (visto.has(f)) return; visto.add(f); let t; try { t = readFileSync(join(d, f), 'utf8'); } catch { faltan.push(f); return; } for (const [, x] of t.matchAll(/^(?:import|export) (?:[^'"\n]*from )?'\.\/([\w./-]+\.mjs)';?/gm)) mira(x); };
  for (const f of desde) mira(f); return [...faltan, ...['package.json', 'package-lock.json', 'casa.html'].filter((f) => !existsSync(join(d, f)))];
}
/** Cómo hacerlo a mano. Entra la persona con su cuenta, en su navegador: aquí no se pide ni se guarda ninguna contraseña. */
const aMano = (pagina, tipo) => `  1. ${di`Abre ${pagina} en tu navegador. Si es privado, entra con tu cuenta de GitHub.`}\n  2. ${di`Pulsa el botón verde «Code» y después «Download ZIP».`}\n  3. ${di`Haz clic derecho en el ZIP y elige «Extraer todo».`}\n  4. ${tipo === 'carpeta' ? di`Escribe: testarudo actualiza "LA CARPETA QUE SALE"` : di`En la carpeta que sale, abre «Instalar Testarudo».`}\n\n${di`Tus datos y tus guías no se tocan.`}`;

/** Mira si hay una más nueva, sin descargar nada. Solo ofrece las que han pasado sus pruebas en GitHub (pruebas.yml): lo dice GitHub a cualquiera, sin cuenta. Si no se puede saber, no se ofrece ninguna.
 * `estado`: nueva, igual, sinprobar, privado (o no está), sinred, suelta, git o npx. `dice` ya va para la persona. */
export async function hayOtra({ d = AQUI, trae = fetch, tipo = deQueTipo(d) } = {}) {
  const { repo, rama, pagina } = sitio(d), mia = marca(d), de = `github.com/${repo}`, x = { de, pagina, tipo };
  if (tipo === 'git') return { ...x, estado: 'git', dice: di`Esta copia es la de un proyecto de git: ponla al día con git pull.` };
  if (tipo === 'npx') return { ...x, estado: 'npx', dice: `${di`Esta copia la ha traído npx. Para tener la última, ciérralo y escribe:`}\n\n  npx -y ${paquete(d).desde}` };
  const api = (que) => trae(`https://api.github.com/repos/${repo}/${que}`, { headers: { accept: 'application/vnd.github+json', 'user-agent': 'testarudo' }, signal: AbortSignal.timeout(20000) });
  let r; try { r = await api(`commits?sha=${encodeURIComponent(rama)}&per_page=50`); } catch { return { ...x, estado: 'sinred', dice: di`No he podido mirar si hay otra versión: GitHub no contesta. Comprueba que tienes Internet y vuelve a probar.` }; }
  if ([401, 404].includes(r.status)) return { ...x, estado: 'privado', dice: `${di`No puedo mirar si hay otra versión: ${de} es privado, o ya no está ahí. No guardo contraseñas, así que no puedo entrar por ti. Lo puedes hacer tú:`}\n\n${aMano(pagina, tipo)}` };
  const j = r.ok ? await r.json().catch(() => undefined) : undefined, l = Array.isArray(j) ? j.map((c) => ({ sha: c?.sha, dia: c?.commit?.committer?.date })) : [], NO_DEJA = { ...x, estado: 'sinred', dice: di`GitHub no me deja mirarlo ahora. Vuelve a probar dentro de una hora.` };
  if (!l.length || l.some((c) => !/^[\da-f]{40}$/.test(c.sha ?? '') || Number.isNaN(Date.parse(c.dia)))) return NO_DEJA; if (mia?.sha === l[0].sha) return { ...x, estado: 'igual', dice: di`Ya tienes la última versión, la del ${elDia(l[0].dia)}.` };
  // Solo valen las pruebas de lo que se ha subido a este sitio: las de una propuesta de otra persona, que puede traer sus propias pruebas, no
  const p = await api(`actions/workflows/pruebas.yml/runs?branch=${encodeURIComponent(rama)}&event=push&status=success&per_page=30`).then((y) => (y.ok ? y.json() : undefined)).catch(() => undefined); if (!Array.isArray(p?.workflow_runs)) return NO_DEJA;
  const bien = new Set(p.workflow_runs.filter((y) => y.conclusion === 'success' && y.event === 'push' && y.head_branch === rama && y.head_repository?.full_name?.toLowerCase() === repo.toLowerCase()).map((y) => y.head_sha)), cual = l.findIndex((c) => bien.has(c.sha)), esta = mia ? l.findIndex((c) => c.sha === mia.sha) : -1;
  if (cual < 0) return { ...x, estado: 'sinprobar', dice: di`Hay cambios nuevos en ${de}, pero ninguno ha pasado todavía sus pruebas, así que no te los pongo. Vuelve a probar más tarde.` }; const { sha, dia } = l[cual];
  if (mia && (mia.sha === sha || (esta >= 0 ? esta < cual : Date.parse(mia.dia) > Date.parse(dia)))) return { ...x, estado: 'igual', dice: di`No hay nada que poner: la tuya es la última que ha pasado las pruebas, o es más nueva.` };
  if (tipo === 'suelta') return { ...x, estado: 'suelta', dice: `${di`Hay una versión del ${elDia(dia)}, pero esta carpeta no está instalada, así que no la cambio yo. Lo puedes hacer tú:`}\n\n${aMano(pagina, tipo)}` };
  return { ...x, estado: 'nueva', sha, dia, dice: `${mia ? di`Hay una versión del ${elDia(dia, mia.dia)}. La tuya es del ${elDia(mia.dia, dia)}.` : di`La última versión es del ${elDia(dia)}. No sé de qué día es la tuya.`} ${di`Ha pasado sus pruebas en GitHub.`}\n${SEGURO(de)}${CIERRA(tipo)}` };
}
const SEGURO = (de) => di`La saco de ${de}, la preparo aparte y compruebo que arranca antes de cambiarla. Tus datos y tus guías no se tocan. Si algo falla, se queda la que tienes.`, CIERRA = (tipo) => (tipo === 'instalada' ? `\n${di`Mientras, Testarudo se cierra, y se vuelve a abrir solo. Si está haciendo algo, espera a que acabe.`}` : '');

const corre = (que, args, mas) => new Promise((ok, no) => { execFile(que, args, { encoding: 'utf8', timeout: 900000, maxBuffer: 1e8, windowsHide: true, ...mas }, (e, sale, mal) => (e ? no(new Error(`${e.message}\n${mal}`)) : ok(sale))); });
/** Descarga justo la versión que se le ha enseñado a la persona, y la saca en una carpeta de paso. */
async function baja({ d, sha, en, trae = fetch }) {
  const { repo } = sitio(d), tar = join(en, 'testarudo.tar.gz'), sale = join(en, 'sale'), r = await trae(`https://codeload.github.com/${repo}/tar.gz/${sha}`, { headers: { 'user-agent': 'testarudo' }, signal: AbortSignal.timeout(600000) }); if (!r.ok || !r.body) throw new Error(di`GitHub no me la ha dado (${r.status}). Vuelve a probar dentro de un rato.`);
  let van = 0; await pipeline(Readable.fromWeb(r.body), async function* mide(l) { for await (const x of l) { van += x.length; if (van > TOPE) throw new Error(di`Lo que llega es demasiado grande, así que no lo uso.`); yield x; } }, createWriteStream(tar)); await mkdir(sale);
  await corre(ES_WINDOWS ? join(process.env.SystemRoot ?? 'C:\\Windows', 'System32', 'tar.exe') : 'tar', ['-xzf', tar, '-C', sale]); const l = readdirSync(sale); if (l.length !== 1) throw new Error(di`Lo que ha llegado no es Testarudo, así que no lo uso.`); return join(sale, l[0]);
}
/** Que lo de esa carpeta es Testarudo, y entero. */
function comprueba(de) {
  if (paquete(de).name !== 'testarudo') throw new Error(di`Ahí no hay ningún Testarudo: elige la carpeta que sale al extraer el ZIP.`);
  const f = leFaltan(de); if (f.length) throw new Error(di`A esa copia le faltan archivos (${f.slice(0, 3).join(', ')}). Descarga el ZIP otra vez y extráelo entero.`);
}

/** Lo que la persona tiene dentro de la carpeta del programa: es justo lo que .gitignore deja fuera. */
async function loSuyo(d) {
  if (!existsSync(join(d, '.gitignore'))) return []; const reglas = readFileSync(join(d, '.gitignore'), 'utf8').split('\n').map((x) => x.trim().replace(/\/$/, '')).filter((x) => x && !x.startsWith('#') && !['node_modules', '__pycache__'].includes(x)), van = [];
  const casa = (x, n) => new RegExp(`^${x.replace(/[.+^${}()|[\]\\]/g, '\\$&').replaceAll('*', '[^/]*')}$`).test(n), entra = async (ruta) => { for (const e of await readdir(join(d, ruta), { withFileTypes: true })) { const n = ruta ? `${ruta}/${e.name}` : e.name; if (['node_modules', '__pycache__', '.git'].includes(e.name)) continue; if (reglas.some((x) => casa(x, x.includes('/') ? n : e.name))) van.push(n); else if (e.isDirectory()) await entra(n); } };
  await entra(''); return van;
}
/** Lo que va mal, dicho con palabras. */
const enClaro = (t) => (/ENOSPC|no space left/i.test(t) ? di`No queda sitio en el disco. Haz un poco de sitio y vuelve a probar.` : /spawn npm.* ENOENT/.test(t) ? di`No encuentro npm, que viene con Node. Instala Node desde https://nodejs.org y vuelve a probar.` : t.split('\n').slice(0, 6).join('\n'));
/** Con esto se sabe que una carpeta de al lado la ha hecho Testarudo, y se puede tirar. Que dentro haya un Testarudo no basta: puede ser la copia que guarda la persona, o el ZIP que acaba de extraer. */
const HECHA = '.la-ha-hecho-testarudo', ajena = (x) => existsSync(x) && !existsSync(join(x, HECHA)) && readdirSync(x).length;
/** Cambia la carpeta entera por la nueva. La nueva se prepara al lado, y no ocupa el sitio hasta que se ha visto que arranca; la de antes se queda, con otro nombre, por si hay que volver: se vuelve dándosela a esta misma función. */
export async function cambia({ d = AQUI, de, avisa = () => {}, npm = 'npm' }) {
  comprueba(de); const nueva = `${d}-nueva`, antes = `${d}-antes`; for (const x of [nueva, antes]) if (ajena(x)) throw new Error(di`Ya hay una carpeta que se llama ${x}, y no es mía. Cámbiale el nombre y vuelve a probar.`);
  let suelta, mia = false; try { suelta = await candado(`${d}-poniendo`); } catch (e) { throw new Error(`${di`No ha podido ser, y no he cambiado nada: la versión que tenías sigue en su sitio.`}\n${enClaro(e.message)}`); } if (!suelta) throw new Error(di`Ya hay otra ventana poniéndolo al día. Espera a que acabe.`);
  try {
    await rm(nueva, { recursive: true, force: true }); await mkdir(nueva); mia = true; await writeFile(join(nueva, HECHA), ''); avisa(di`Copio la versión nueva…`); const ajenos = new Set((await loSuyo(de)).map((x) => join(de, x))); await cp(de, nueva, { recursive: true, filter: (x) => !['node_modules', '.git', HECHA].includes(basename(x)) && !ajenos.has(x) });
    avisa(di`Descargo las piezas que usa…`); await corre(npm, ['ci', '--omit=dev', '--ignore-scripts', '--no-audit', '--no-fund', '--prefer-offline'], { cwd: nueva });
    avisa(di`Compruebo que arranca…`); await corre(process.execPath, [join(nueva, 'entra.mjs'), '--version']); await corre(process.execPath, ['--input-type=module', '-e', "import('./casa.mjs').then(() => process.exit(0))"], { cwd: nueva });
    const desde = Date.now() - 2000, suyo = await loSuyo(d); for (const x of suyo) await cp(join(d, x), join(nueva, x), { recursive: true, preserveTimestamps: true });
    await corre('sync', []).catch(() => {}); // que esté escrito de verdad en el disco: si se va la luz después, que no queden archivos vacíos
    await rm(antes, { recursive: true, force: true }); await rename(d, antes); try { await rename(nueva, d); } catch (e) { await rename(antes, d); throw e; }
    await writeFile(join(antes, HECHA), '').catch(() => {}); await rm(join(d, HECHA), { force: true }).catch(() => {});
    for (const x of await loSuyo(antes).catch(() => [])) await cp(join(antes, x), join(d, x), { recursive: true, preserveTimestamps: true, filter: async (y) => { const s = await stat(y).catch(() => undefined); return !!s && (s.isDirectory() || s.mtimeMs >= desde); } }).catch(() => {}); // lo que se haya guardado mientras se copiaba
  } catch (e) { if (mia) await tira(nueva); throw new Error(`${di`No ha podido ser, y no he cambiado nada: la versión que tenías sigue en su sitio.`}\n${enClaro(e.message)}`); } finally { await suelta(); }
  return { antes };
}
/** En Windows lo hace el instalador de la versión nueva, en una ventana suya: cierra Testarudo, la prepara aparte, comprueba que arranca, la cambia y lo vuelve a abrir. Si falla, deja la que había y la ventana se queda para poder leerlo. */
export function porElInstalador(de, tirar) {
  const q = (x) => `'${x.replaceAll("'", "''")}'`, orden = `$env:PSModulePath = ''; & ${q(join(de, 'windows', 'instala.ps1'))} -Si; if ($LASTEXITCODE) { Write-Host; Read-Host ${q(`  ${di`Pulsa Intro para cerrar esta ventana`}`)} | Out-Null }${tirar ? `; Remove-Item -LiteralPath ${q(tirar)} -Recurse -Force -ErrorAction SilentlyContinue` : ''}`;
  return { orden, args: ['/d', '/s', '/c', `"start "Testarudo" "${join(process.env.SystemRoot ?? 'C:\\Windows', 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe')}" -NoProfile -ExecutionPolicy Bypass -EncodedCommand ${Buffer.from(orden, 'utf16le').toString('base64')}"`] };
}
/** Si la carpeta que da la persona es de antes que la que tiene, se le dice. */
export const deCuando = (de, d = AQUI) => { const suya = marca(de), mia = marca(d); return suya && mia && Date.parse(suya.dia) < Date.parse(mia.dia) ? `${di`Ojo: esa es más antigua que la tuya. Es del ${elDia(suya.dia, mia.dia)}, y la tuya, del ${elDia(mia.dia, suya.dia)}.`}\n` : ''; };
/** Lo hace, cuando la persona ya ha dicho que sí: con lo que hay en GitHub (`sha`) o con una carpeta suya. Devuelve qué decirle. */
export async function actualiza({ d = AQUI, sha, carpeta, tipo = deQueTipo(d), avisa = () => {}, trae, npm, lanza = spawn } = {}) {
  if (!['instalada', 'carpeta'].includes(tipo)) throw new Error((await hayOtra({ d, tipo, ...(trae && { trae }) })).dice); const en = carpeta ? undefined : aparte('testarudo-nuevo'); let deja = false;
  try {
    if (en) avisa(di`Descargo la versión nueva…`); const de = carpeta ? resolve(carpeta) : await baja({ d, sha, en, trae }).catch((e) => { throw new Error(`${di`No ha podido ser, y no he cambiado nada: la versión que tenías sigue en su sitio.`}\n${enClaro(e.message)}`); }); if (de === d || `${de}${sep}`.startsWith(`${d}${sep}`)) throw new Error(di`Esa es la carpeta que ya usas. Elige la del ZIP nuevo.`); comprueba(de);
    if (tipo === 'instalada') { lanza('cmd.exe', porElInstalador(de, en).args, { windowsVerbatimArguments: true, detached: true, stdio: 'ignore', cwd: homedir() }).unref(); deja = true; return { ventana: true, dice: di`Se abre una ventana que lo va contando. Testarudo se cierra un momento y se vuelve a abrir solo.` }; }
    const { antes } = await cambia({ d, de, avisa, npm }); return { dice: di`Hecho. Cierra Testarudo y vuelve a abrirlo. Si con la nueva algo va mal, se vuelve a la de antes con: testarudo actualiza "${antes}". Si va bien, esa carpeta se puede borrar.` };
  } finally { if (en && !deja) await tira(en); }
}

if (process.argv[1] && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) (async () => { // sin esperarlo aquí: ver pide.mjs
  const args = process.argv.slice(2), carpeta = args.find((x) => !x.startsWith('--'));
  try {
    const tipo = deQueTipo(), x = carpeta && ['instalada', 'carpeta'].includes(tipo) ? { estado: 'nueva', dice: `${deCuando(resolve(carpeta))}${SEGURO(resolve(carpeta))}${CIERRA(tipo)}` } : await hayOtra(); console.log(`\n${x.dice}`);
    if (carpeta) comprueba(resolve(carpeta)); if (x.estado !== 'nueva') process.exitCode = x.estado === 'igual' ? 0 : 1;
    else {
      let si = args.includes('--si'); if (!si && !(process.stdin.isTTY && process.stdout.isTTY)) console.log(`\n${di`Si quieres que lo haga, repítelo con --si.`}`);
      else if (!si) { const c = createInterface({ input: process.stdin, output: process.stdout }); si = /^[sy]/i.test((await c.question(`\n${di`¿La pongo?`} ${di`[s/N]`} `)).trim()); c.close(); if (!si) console.log(di`No he hecho nada.`); }
      if (si) console.log(`\n${(await actualiza({ sha: x.sha, carpeta, avisa: (t) => console.log(`   ${t}`) })).dice}`);
    }
  } catch (e) { console.log(`\n${e.message}`); process.exitCode = 1; }
})();
