// Deja un trabajo listo para entregar: un ZIP sin lo que sobra, probado en una carpeta vacía como si lo abriera otra persona. Sin IA y sin tarjeta gráfica: vale también en clase.
// node entrega.mjs CARPETA [--abre]
import { isUtf8 } from 'node:buffer';
import { execFile, spawn } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, realpathSync } from 'node:fs';
import { cp, mkdir, mkdtemp, open, readdir, readFile, rm, stat, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { delimiter, dirname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { crc32, deflateRawSync } from 'node:zlib';
import { AJUSTES } from './ajustes.mjs';
import { CLAVE, nombreDe, secretos } from './codigo.mjs';
import { peso, pintaEntrega } from './informe.mjs';
import { abre, compila, dobleDe, hecha, NG, pasada, sirve, VITE } from './manos-web.mjs';
import { corta, llamado } from './pantalla.mjs';
import { cuaderno } from './testarudo.mjs';

const AQUI = dirname(fileURLToPath(import.meta.url)), corre = promisify(execFile);

/** Lo que baja o genera cada herramienta, según lo que haya en la misma carpeta. Se puede volver a hacer, así que no va. */
const GENERA = [
  [/^package\.json$/, /^(node_modules|coverage)$/], [/^(vite|next|nuxt|astro|svelte|vue|webpack|capacitor)\.config\..+$|^(angular|ionic\.config)\.json$/, /^(dist|build|www|out)$/],
  [/^composer\.json$/, /^(vendor|var)$/], [/^(build|settings)\.gradle(\.kts)?$/, /^(build|captures|local\.properties)$/], [/^pom\.xml$/, /^target$/], [/^nbproject$/, /^(build|dist)$/], [/^project\.properties$/, /^private$/],
  [/^\.classpath$/, /^bin$/], [/\.iml$|^\.idea$/, /^out$/], [/\.(sln|csproj)$/, /^(bin|obj)$/], [/^ProjectSettings$/, /^(Library|Temp|Logs|Obj|Builds?|UserSettings)$/i], [/./, /^(venv|__pycache__)$/],
];
const OCULTOS = /^\.(gitignore|gitattributes|gitkeep|editorconfig|eslintrc.*|prettier(rc.*|ignore)|stylelintrc.*|browserslistrc|babelrc.*|htaccess|nvmrc|project|classpath|settings|mvn|env\.(example|sample|dist))$/; // de lo que empieza por punto, lo que sí hace falta
const BASURA = /^(Thumbs\.db|desktop\.ini|~\$.*|.*\.(log|tmp|class|pyc))$/i, SECRETO = /^(\.env(\..+)?|.*\.(jks|keystore|p12|pfx|pem)|id_rsa|id_ed25519)$/i, DE_IDEA = /^(workspace\.xml|shelf|dataSources.*|httpRequests)$/;

/** Cuánto ocupa un archivo, o una carpeta con todo lo que tiene dentro. */
async function mide(r) {
  const s = await stat(r).catch(() => null); if (!s?.isDirectory()) return s?.size ?? 0;
  return (await Promise.all((await readdir(r, { withFileTypes: true }).catch(() => [])).map((x) => (x.isSymbolicLink() ? 0 : mide(join(r, x.name)))))).reduce((a, b) => a + b, 0);
}
/** Qué va en el ZIP y qué se queda fuera, con su motivo. */
export async function reune(raiz) {
  const van = [], fuera = [];
  const mira = async (d, dentro) => {
    const hay = (await readdir(d, { withFileTypes: true })).sort((a, b) => (a.name < b.name ? -1 : 1)), nombres = hay.map((x) => x.name);
    const suya = (n) => OCULTOS.test(n) || (/^\.env(\.(dev|test|prod))?$/.test(n) && nombres.includes('symfony.lock')) || (n === '.idea' && nombres.some((x) => /\.iml$/.test(x)) && !nombres.some((x) => /^(pom\.xml|(build|settings)\.gradle.*)$/.test(x))); // el .env de Symfony se entrega (lo secreto va en .env.local), y un proyecto sencillo de IntelliJ no se abre bien sin su .idea
    for (const x of hay) {
      const r = join(d, x.name), n = dentro + x.name;
      const motivo = x.isSymbolicLink() ? 'es un atajo a otro sitio' : suya(x.name) ? '' : SECRETO.test(x.name) ? 'tiene datos secretos' : GENERA.some(([con, que]) => que.test(x.name) && nombres.some((y) => con.test(y))) ? 'se vuelve a generar' : BASURA.test(x.name) ? 'sobra' : x.name.startsWith('.') || (dentro.endsWith('.idea/') && DE_IDEA.test(x.name)) ? 'es de tus herramientas' : '';
      if (motivo) fuera.push({ nombre: n + (x.isDirectory() ? '/' : ''), motivo, ocupa: x.isSymbolicLink() ? 0 : await mide(r) });
      else if (x.isDirectory()) await mira(r, `${n}/`);
      else if (x.isFile()) { const s = await stat(r); van.push({ nombre: n, ruta: r, ocupa: s.size, cuando: s.mtime }); }
    }
  };
  await mira(raiz, '');
  return { van, fuera };
}

/** Escribe un ZIP con esos archivos dentro de una carpeta que se llama `nombre`, y dice cuánto pesa. Va de uno en uno, para no tenerlos todos en la memoria. */
export async function zip(destino, nombre, archivos) {
  if (archivos.length > 65000 || archivos.reduce((s, a) => s + a.ocupa, 0) > 4e9) throw new Error('Son demasiados archivos, o pesan demasiado, para un ZIP normal: más de 4 GB no caben.');
  const f = await open(destino, 'w'), indice = []; let sitio = 0;
  const pon = async (...l) => { for (const b of l) { await f.write(b); sitio += b.length; } }, firma = (n) => { const b = Buffer.alloc(4); b.writeUInt32LE(n); return b; };
  try {
    for (const a of archivos) {
      const datos = await readFile(a.ruta), junto = deflateRawSync(datos), mejor = junto.length < datos.length, n = Buffer.from(`${nombre}/${a.nombre}`), t = a.cuando, c = Buffer.alloc(26), resto = Buffer.alloc(14);
      c.writeUInt16LE(20, 0); c.writeUInt16LE(0x0800, 2); c.writeUInt16LE(mejor ? 8 : 0, 4); // 0x0800: los nombres van en UTF-8, que si no se estropean las eñes
      c.writeUInt16LE((t.getHours() << 11) | (t.getMinutes() << 5) | (t.getSeconds() >> 1), 6); c.writeUInt16LE((Math.max(0, t.getFullYear() - 1980) << 9) | ((t.getMonth() + 1) << 5) | t.getDate(), 8);
      c.writeUInt32LE(crc32(datos), 10); c.writeUInt32LE(mejor ? junto.length : datos.length, 14); c.writeUInt32LE(datos.length, 18); c.writeUInt16LE(n.length, 22); resto.writeUInt32LE(((/(^|\/)(gradlew|mvnw)$|\.sh$/.test(a.nombre) ? 0o100755 : 0o100644) << 16) >>> 0, 6); resto.writeUInt32LE(sitio, 10);
      indice.push(firma(0x02014b50), Buffer.from([20, 3]), c, resto, n); // el 3 dice que viene de Unix: con el 0, el unzip de Ubuntu cree que los nombres son de MS-DOS y estropea las eñes. Así, además, gradlew se puede ejecutar
      await pon(firma(0x04034b50), c, n, mejor ? junto : datos);
    }
    const empieza = sitio, fin = Buffer.alloc(18); await pon(...indice);
    fin.writeUInt16LE(archivos.length, 4); fin.writeUInt16LE(archivos.length, 6); fin.writeUInt32LE(sitio - empieza, 8); fin.writeUInt32LE(empieza, 12);
    await pon(firma(0x06054b50), fin);
  } finally { await f.close(); }
  return sitio;
}
/** Lo descomprime con el programa del sistema, no con lo nuestro: así se sabe que lo abre cualquiera. */
export const descomprime = (f, donde) => (process.platform === 'win32' ? corre(join(process.env.SystemRoot, 'System32', 'tar.exe'), ['-xf', f, '-C', donde], { windowsHide: true }) : corre('unzip', ['-q', f, '-d', donde], { env: { ...process.env, LC_ALL: process.platform === 'darwin' ? 'en_US.UTF-8' : 'C.UTF-8' } })); // sin decirle la lengua, en algunos Linux «año» sale como a#U00f1o

const TEXTO = /\.(m?[jt]sx?|vue|s?css|html?|json|java|kts?|gradle|xml|properties|php|twig|py|cs|sql|ya?ml|sh|bat|ini|toml|env\.\w+)$/i, CODIGO = /\.(m?[jt]sx?|vue|s?css|html?|php)$/i;
const RUTA = /["'`(]((?:[A-Za-z]:(?:\\{1,2}|\/)|\/Users\/\w+\/)[^"'`)\n<>|*?]{2,})/g;
/** Dónde se pide otro archivo: los módulos, las etiquetas de HTML, los estilos y los include de PHP. */
const PIDE = [[/(?:from|import|require\()\s*\(?\s*["']([^"'\n]+)["']/g, true], [/\b(?:src|href)\s*=\s*["']([^"'\n{}$<>]+)["']/g], [/url\(\s*["']?([^"')\n{}$<>]+)["']?\s*\)/g], [/\b(?:include|require)(?:_once)?\s*\(?\s*["']([^"'\n$]+\.php)["']/g]];
const FABRICA = /This template (provides|should help)|This project was generated (using|with) \[Angular CLI\]|Getting Started with Create React App/;
const FINALES = ['', ...['ts', 'tsx', 'js', 'jsx', 'mjs', 'vue', 'css', 'scss', 'json'].map((x) => `.${x}`), ...['ts', 'tsx', 'js', 'jsx', 'html'].map((x) => `/index.${x}`)];
/** Esa ruta, contando desde esa carpeta y sin los «..». */
const une = (d, x) => { const l = d ? d.split('/') : []; for (const y of x.split('/')) if (y === '..') l.pop(); else if (y && y !== '.') l.push(y); return l.join('/'); };
/** Las carpetas de fuera de un archivo, de la más cercana a la primera. */
const padres = (n) => n.split('/').map((_, i, l) => l.slice(0, l.length - 1 - i).join('/'));

/** Lo que se ve leyendo los archivos: lo que en tu ordenador va y en otro no, y los secretos que se han quedado dentro. */
export function repasa(van, fuera, raiz) {
  const salen = [], textos = van.filter((a) => TEXTO.test(a.nombre) && a.ocupa < 1e6 && !/(^|\/)package-lock\.json$/.test(a.nombre)).map((a) => [a.nombre, readFileSync(a.ruta, 'utf8')]), linea = (n, t, i) => `${n}:${t.slice(0, i).split('\n').length}`;
  const pon = (grave, que, donde, consejo) => { const ya = salen.find((x) => x.que === que); if (ya) ya.donde.push(donde); else salen.push({ grave, que, donde: [donde], consejo }); };
  const todos = new Set(van.map((a) => a.nombre)), carpetas = new Set(['', ...van.flatMap((a) => padres(a.nombre))]), sinMayus = new Map(van.map((a) => [a.nombre.toLowerCase(), a.nombre])), suelta = (t) => { try { return decodeURI(t); } catch { return t; } };
  for (const [n, t] of textos) {
    const google = t.match(CLAVE)?.[0], hay = [...secretos(t), ...(google ? [{ de: 'de Google', clave: google, sitio: t.indexOf(google) }] : [])];
    for (const de of new Set(hay.map((x) => x.de))) { const { clave, sitio } = hay.find((x) => x.de === de); pon(de !== 'de Google', `Hay una clave ${de} a la vista`, `${linea(n, t, sitio)} (${clave.slice(0, 6)}…)`, 'Quien tenga el ZIP la puede usar, y si es de pago la pagas tú. Sácala a un archivo .env, o ponle un límite en la página donde la creaste.'); }
    for (const m of t.matchAll(RUTA)) pon(true, 'Busca algo en una carpeta que solo está en tu ordenador', `${linea(n, t, m.index)} → ${corta(m[1].trim(), 80)}`, 'Usa una ruta desde la carpeta del proyecto, como datos/notas.txt.');
    if (!CODIGO.test(n)) continue;
    const arriba = padres(n), dentro = (d, x) => (d ? `${d}/${x}` : x), proyecto = arriba.find((d) => todos.has(dentro(d, 'package.json')) || todos.has(dentro(d, 'composer.json')));
    for (const [r, modulo] of PIDE) for (const m of t.matchAll(r)) {
      const pide = suelta(m[1].replace(/[?#].*$/, '')).trim();
      if (!pide || /^([a-z][\w+.-]*:|\/\/)/i.test(pide) || (modulo && !/^\.{0,2}\//.test(pide))) continue; // de Internet, o de una librería
      const desde = pide.startsWith('/') ? [...arriba, ...(proyecto === undefined ? [] : [dentro(proyecto, 'public')])] : [arriba[0], ...(modulo || proyecto === undefined ? [] : [proyecto, dentro(proyecto, 'public'), dentro(proyecto, 'src')])];
      const formas = desde.flatMap((d) => FINALES.map((f) => une(d, pide) + f)); if (formas.some((f) => todos.has(f) || carpetas.has(f))) continue;
      const otro = formas.map((f) => sinMayus.get(f.toLowerCase())).find(Boolean);
      if (otro) pon(false, 'Un archivo no se llama igual que como lo pides: cambian las mayúsculas', `${linea(n, t, m.index)} pide «${pide}» y se llama «${otro}»`, 'En Windows da igual. En Linux, que es donde se suelen publicar las webs, no lo encuentra.');
      else if (proyecto === undefined) pon(true, 'Pide archivos que no están', `${linea(n, t, m.index)} pide «${pide}»`, 'Ponlos en la carpeta, o quita donde se piden.');
    }
  }
  // De los archivos secretos solo se miran los nombres: lo que vale cada uno no sale en ningún sitio
  const usa = new Set(textos.flatMap(([, t]) => [...t.matchAll(/(?:import\.meta|process)\.env\.(\w+)/g)].map((m) => m[1]))), dichas = textos.filter(([n]) => /(^|\/)\.env\./.test(n)).map(([, t]) => t).join('\n');
  const suyas = fuera.filter((x) => /(^|\/)(\.env[^/]*|local\.properties)$/.test(x.nombre)).flatMap((x) => [...readFileSync(join(raiz, x.nombre), 'utf8').matchAll(/^[ \t]*(?:export[ \t]+)?([\w.]+)[ \t]*=/gm)].map((m) => m[1]).filter((v) => (/\.properties$/.test(x.nombre) ? !/^(sdk|ndk)\.dir$/.test(v) : usa.has(v))));
  const faltan = [...new Set(suyas)].filter((v) => !new RegExp(`^\\s*${v}\\s*=`, 'm').test(dichas));
  if (faltan.length) salen.push({ grave: true, que: 'Usa datos de un archivo tuyo que no va en el ZIP, porque es secreto', donde: faltan, consejo: 'Pon al lado un .env.example con esos nombres y un valor de ejemplo, y dilo en el README.' });
  const explica = van.filter((a) => /^([^/]+\/)?(readme|l[eé]eme|instrucciones|memoria)[^/]*$|^[^/]+\.(pdf|docx?|odt)$/i.test(a.nombre)), deSerie = explica.every((a) => a.ocupa < 1e5 && FABRICA.test(readFileSync(a.ruta, 'utf8')));
  if (deSerie) salen.push({ grave: false, que: explica.length ? 'El README es el que viene de serie: no habla de tu trabajo' : 'No hay nada que explique cómo se pone en marcha', donde: explica.map((a) => a.nombre), consejo: 'Con cuatro líneas en un README.md vale: qué es, qué hay que tener instalado y qué se escribe para arrancarlo.' });
  return salen;
}

const NPM = ['node_modules', '../lib/node_modules'].map((d) => join(dirname(process.execPath), d, 'npm/bin/npm-cli.js')).find(existsSync), OPCIONES = { windowsHide: true, maxBuffer: 2 ** 26, timeout: 900000, env: { ...process.env, NO_COLOR: '1', NG_CLI_ANALYTICS: 'false' } };
const npm = (donde, ...a) => (NPM ? corre(process.execPath, [NPM, ...a], { ...OPCIONES, cwd: donde }) : corre('npm', a, { ...OPCIONES, cwd: donde, shell: true }));
const SIN_RED = /ENOTFOUND|EAI_AGAIN|ECONNREFUSED|ENETUNREACH|ETIMEDOUT/;
/** Lo que haría quien lo recibe: npm ci si hay package-lock.json, y si no, npm install. */
export async function instala(copia) {
  if (!existsSync(join(copia, 'package-lock.json'))) return void (await npm(copia, 'install', '--no-audit', '--no-fund', '--prefer-offline'));
  try { await npm(copia, 'ci', '--no-audit', '--no-fund', '--prefer-offline'); }
  catch (e) {
    if (!/EUSAGE|in sync/.test(`${e.stderr}${e.stdout}`)) throw e;
    await npm(copia, 'install', '--no-audit', '--no-fund', '--prefer-offline');
    return 'package.json y package-lock.json no dicen lo mismo: con npm ci no se instala, solo con npm install. En tu carpeta, haz npm install y vuelve a hacer el ZIP.';
  }
}
/** Lo que ha dicho la herramienta, sin los colores, sin las rutas de la copia y sin el relleno. */
const queDice = (e, copia) => corta(`${e.stdout ?? ''}\n${e.stderr || e.message}`.replace(/\x1b\[[\d;]*m/g, '').replaceAll(copia, '').replaceAll(copia.replaceAll(sep, '/'), '').split('\n').filter((l) => l.trim() && !/^(> |Picked up |npm (error|warn) (A complete log|path|command|code|workspace|location)|Command failed)/.test(l)).join('\n').trim(), 1800);

/** Hace cada cosa y apunta si ha ido bien, cuánto ha tardado y, si no, lo que ha dicho. Si no se ha podido saber, `bien` se queda sin poner. */
const cuaderna = (copia, avisa) => { const pasos = []; return { pasos, async da(que, hace) { avisa(`${que}…`); const t = Date.now(), p = { que }; pasos.push(p); try { p.dice = await hace(); p.bien = true; } catch (e) { if (SIN_RED.test(`${e.stdout}${e.stderr}${e.message}`)) p.dice = 'Hace falta Internet para bajar las librerías.'; else { p.dice = queDice(e, copia); if (!e.falta) p.bien = false; } } p.segundos = Math.round((Date.now() - t) / 1000); return p.bien; } }; };
const ERROR = /^(ERROR de la página|Error en la consola): /, FALTA = /^Error en la consola: Failed to load resource: .*\(Not Found\): (.+)$/;
/** Abre una página y apunta de qué se queja. Un botón que da el mismo error que ya salía al abrir no se cuenta otra vez: por eso devuelve los que han salido. */
async function abrela(url, salen, pagina) {
  const r = await pasada(url, []), ya = new Set(r.alAbrir.filter((x) => ERROR.test(x)));
  if (!r.texto.trim()) salen.push({ tipo: 'vacia', pagina });
  for (const x of ya) salen.push(FALTA.test(x) ? { tipo: 'falta', pagina, dice: FALTA.exec(x)[1] } : { tipo: /^ERROR/.test(x) ? 'abrir' : 'consola', pagina, dice: x.replace(ERROR, '') });
  return { r, ya };
}
/** Pulsa una vez cada botón y cada enlace, en el PC y en un móvil, y apunta los que no responden bien. */
const pulsalo = (url, salen, pagina, ya) => cuaderno(url).barre(({ en, movil, hecho, dice }) => {
  const quien = `${llamado(en)}${movil ? ' en el móvil' : ''}`, errores = hecho.sucesos.filter((x) => ERROR.test(x));
  if (!errores.length) return void salen.push({ tipo: /lo tapa/.test(dice) ? 'tapado' : /no lleva a ningún sitio/.test(dice) ? 'enlace' : 'nada', pagina, quien });
  for (const x of errores.filter((x) => !ya.has(x))) salen.push(FALTA.test(x) ? { tipo: 'falta', pagina, dice: FALTA.exec(x)[1] } : { tipo: /^ERROR/.test(x) ? 'pulsar' : 'consola', pagina, quien, dice: x.replace(ERROR, '') });
});

/** Una web con package.json: se instala, se compila, se abre y se pulsa cada botón una vez. `abierta` solo si se ha visto funcionar: sin eso no se dice que está listo. */
async function pruebaWeb(copia, { avisa, doble, pon }) {
  const { pasos, da } = cuaderna(copia, avisa), sale = { pasos, salen: [] }, { scripts = {} } = JSON.parse(await readFile(join(copia, 'package.json'), 'utf8')), modulos = join(copia, 'node_modules');
  if (!(await da('Instalar sus librerías', () => pon(copia)))) return sale;
  if (scripts.build) await da('Compilarla con npm run build', async () => void (await npm(copia, 'run', 'build')));
  const suya = hecha(copia), entera = suya && [...(await readFile(join(suya, 'index.html'), 'utf8')).matchAll(/(?:src|href)="([^":#?]+\.(?:m?js|css))"/g)].every(([, x]) => existsSync(join(suya, x))); // si está hecha para publicarla en una carpeta de dentro, así no se puede abrir
  if (entera && suya !== join(copia, 'dist')) await cp(suya, join(copia, 'dist'), { recursive: true });
  const usa = existsSync(join(copia, 'angular.json')) ? ['@angular/cli', NG] : (await readdir(copia)).some((x) => /^vite\.config\./.test(x)) || /\bvite\b/.test(Object.values(scripts).join(' ')) ? ['vite', VITE] : [];
  if (!entera && usa[1] && !existsSync(join(modulos, usa[1]))) { pasos.push({ que: 'Compilarla', bien: false, segundos: 0, dice: `La web usa ${usa[0]} y no está apuntado en package.json: en tu ordenador va porque ya lo tienes, pero en otro no se instala.\nSe arregla en tu carpeta con: npm install --save-dev ${usa[0]}` }); return sale; }
  if (!entera && !usa[1]) return { ...sale, noSe: 'No sé abrirla: no usa ni Vite ni Angular.' };
  if (!entera && !(await da('Prepararla para abrirla', () => compila(copia, modulos)))) return sale;
  if (existsSync(doble)) await cp(doble, join(copia, 'doble.json'));
  const casa = await abre(copia);
  try {
    let ya; if (await da('Abrirla', async () => { const x = await abrela(casa.donde, sale.salen); ya = x.ya; sale.foto = x.r.foto; sale.abierta = true; })) await da('Pulsar una vez cada botón y cada enlace, en el PC y en un móvil', () => pulsalo(casa.donde, sale.salen, undefined, ya).then(() => {}));
  } finally { casa.cierra(); }
  return sale;
}

const PAGINAS = 40, A_FONDO = 8;
/** Páginas de HTML sueltas, como las de clase: se abren todas, y en las primeras se pulsa todo. */
async function pruebaPaginas(copia, paginas, { avisa }) {
  const inicio = (p) => /(^|\/)index\.html?$/i.test(p), l = paginas.sort((a, b) => a.split('/').length - b.split('/').length || inicio(b) - inicio(a)), una = l.length === 1, s = await sirve(copia), donde = (p) => `http://127.0.0.1:${s.address().port}/${encodeURI(p)}`;
  const { pasos, da } = cuaderna(copia, avisa), sale = { pasos, salen: [] }, cola = l.slice(0, PAGINAS), errores = new Set();
  try {
    await da(una ? `Abrir ${l[0]}` : `Abrir ${l.length > PAGINAS ? `las primeras ${PAGINAS} de sus ${l.length}` : `sus ${l.length}`} páginas`, () => Promise.all([1, 2, 3].map(async () => {
      for (let p; (p = cola.shift()); ) { const { r, ya } = await abrela(donde(p), sale.salen, una ? undefined : p); ya.forEach((x) => errores.add(x)); if (p === l[0]) sale.foto = r.foto; }
    })).then(() => { sale.abierta = true; }));
    await da(`Pulsar una vez cada botón y cada enlace, en el PC y en un móvil${l.length > A_FONDO ? `, en las primeras ${A_FONDO}` : ''}`, async () => { for (const p of l.slice(0, A_FONDO)) await pulsalo(donde(p), sale.salen, una ? undefined : p, errores); });
  } finally { s.close(); s.closeAllConnections(); }
  return sale;
}

const JAVAC = [process.env.JAVA_HOME && join(process.env.JAVA_HOME, 'bin'), AJUSTES.java].filter(Boolean).flatMap((d) => ['javac', 'javac.exe'].map((x) => join(d, x))).find(existsSync) ?? 'javac';
const NO_EXISTE = /package ([\w.]+) does not exist|el paquete ([\w.]+) no existe/g;
/** Programas de Java sueltos, como los de clase: cada uno se compila por su cuenta, desde la carpeta donde empiezan sus paquetes. */
async function pruebaJava(copia, archivos, { avisa }) {
  const { pasos, da } = cuaderna(copia, avisa), salen = [], jars = readdirSync(copia, { recursive: true }).map(String).filter((x) => /\.jar$/i.test(x)).map((x) => join(copia, x)), texto = (n) => readFileSync(join(copia, n), 'utf8');
  const suyos = Object.entries(Object.groupBy(archivos, (n) => { const d = padres(n)[0], paquete = /^\s*package\s+([\w.]+)\s*;/m.exec(texto(n))?.[1].replaceAll('.', '/') ?? ''; return paquete && `/${d}`.endsWith(`/${paquete}`) ? d.slice(0, -paquete.length).replace(/\/$/, '') : d; }));
  const mal = [], cola = [...suyos.entries()], compilalo = async (i, d, l, letras = 'UTF-8') => {
    const fuera = join(dirname(copia), 'clases', String(i)), lista = join(dirname(copia), `java-${i}.txt`); await mkdir(fuera, { recursive: true });
    await writeFile(lista, l.map((n) => `"${join(copia, n).replaceAll('\\', '/')}"`).join('\n'));
    try { await corre(JAVAC, ['-encoding', letras, '-nowarn', '-proc:none', '-d', fuera, '-cp', [join(copia, d), ...jars].join(delimiter), `@${lista}`], OPCIONES); }
    catch (e) {
      if (e.code === 'ENOENT') throw Object.assign(new Error('No encuentro javac, el compilador de Java.'), { falta: true });
      const otras = letras === 'UTF-8' ? l.filter((n) => !isUtf8(readFileSync(join(copia, n)))) : [];
      if (otras.length) { salen.push(...otras.map((n) => ({ tipo: 'letras', dice: n }))); return compilalo(i, d, l, 'windows-1252'); } // así guardaban las eñes los programas de antes en Windows: se avisa, pero no es que el código esté mal
      const libres = [...new Set([...`${e.stderr}`.matchAll(NO_EXISTE)].map((m) => m[1] ?? m[2]))], sin = l.filter((n) => !libres.some((x) => texto(n).includes(x)));
      if (!libres.length || sin.length === l.length) return void mal.push(queDice(e, copia));
      salen.push(...libres.map((x) => ({ tipo: 'libreria', dice: x }))); if (sin.length) await compilalo(i, d, sin, letras); // la librería no la tenemos: se comprueba lo que no la usa
    }
  };
  await da(suyos.length === 1 ? 'Compilarlo con javac' : `Compilar sus ${suyos.length} programas de Java, cada uno por su cuenta`, async () => {
    await Promise.all([1, 2, 3].map(async () => { for (let x; (x = cola.shift()); ) await compilalo(x[0], ...x[1]); }));
    if (mal.length) throw new Error(mal.join('\n\n'));
  });
  return { pasos, salen, abierta: pasos[0].bien };
}

const SIN_PROBAR = [['la app de Android', /(^|\/)settings\.gradle(\.kts)?$/], ['lo que está en PHP', /\.php$/i], ['el proyecto de Unity', /(^|\/)ProjectSettings\//], ['las consultas de SQL', /\.sql$/i], ['lo que está en Python', /\.py$/i], ['el proyecto de Maven', /(^|\/)pom\.xml$/]];
/** Hace el ZIP de esa carpeta y lo prueba en otra vacía. Lo deja todo en `destino`, con una página que lo cuenta. `pon` instala las librerías de una web. */
export async function entrega({ carpeta, destino, avisa = console.log, pon = instala }) {
  const t0 = Date.now(), nombre = nombreDe((carpeta = resolve(carpeta))), archivo = `${nombre}.zip`, limpio = await mkdtemp(join(realpathSync.native(tmpdir()), 'entrega-')), copia = join(limpio, nombre), pruebas = [];
  try {
    await mkdir(destino, { recursive: true }); avisa('Mirar qué va en el ZIP y qué se queda fuera…');
    const { van, fuera } = await reune(carpeta); if (!van.length) throw new Error(`En ${carpeta} no hay nada que entregar.`);
    const pesa = await zip(join(destino, archivo), nombre, van), avisos = repasa(van, fuera, carpeta), hay = van.map((a) => a.nombre), mas = { avisa, pon };
    avisa(`${archivo}: ${van.length} archivos, ${peso(pesa)}. Ahora lo pruebo en una carpeta vacía, como si lo abriera otra persona.`);
    await descomprime(join(destino, archivo), limpio);
    const con = (r) => [...new Set(hay.filter((n) => r.test(n)).map((n) => padres(n)[0]))], deOtro = con(/(^|\/)(package\.json|composer\.json|pom\.xml|(build|settings)\.gradle(\.kts)?)$/), suelto = (r) => hay.filter((n) => r.test(n) && !padres(n).some((d) => deOtro.includes(d)));
    const webs = con(/(^|\/)package\.json$/).filter((d) => ['index.html', 'angular.json'].some((f) => hay.includes(d ? `${d}/${f}` : f))), paginas = suelto(/\.html?$/i), java = suelto(/\.java$/i);
    for (const d of webs) pruebas.push({ titulo: d ? `La web de ${d}` : 'La web', ...(await pruebaWeb(join(copia, d), { ...mas, doble: dobleDe(join(carpeta, d)) })) });
    if (paginas.length) pruebas.push({ titulo: 'Las páginas', ...(await pruebaPaginas(copia, paginas, mas)) });
    if (java.length) pruebas.push({ titulo: 'Lo que está en Java', ...(await pruebaJava(copia, java, mas)) });
    for (let d = dirname(limpio); webs.length && d !== dirname(d); d = dirname(d)) if (existsSync(join(d, 'node_modules'))) avisos.push({ grave: false, que: 'Una carpeta node_modules de tu ordenador puede estar tapando algo', donde: [join(d, 'node_modules')], consejo: 'Si a tu trabajo le falta apuntar una librería en package.json, aquí la encontraría en esa carpeta y no se notaría.' });
    for (const [i, p] of pruebas.entries()) if (p.foto) { await writeFile(join(destino, `foto-${i + 1}.png`), p.foto); p.foto = `foto-${i + 1}.png`; }
    await writeFile(join(destino, 'entrega.json'), JSON.stringify({ nombre, carpeta, archivo, pesa, pesaba: [...van, ...fuera].reduce((s, a) => s + a.ocupa, 0), cuantos: van.length, grandes: van.toSorted((a, b) => b.ocupa - a.ocupa).slice(0, 5).map(({ nombre, ocupa }) => ({ nombre, ocupa })), fuera, avisos, pruebas, sinProbar: SIN_PROBAR.filter(([, r]) => hay.some((n) => r.test(n))).map(([x]) => x), segundos: Math.round((Date.now() - t0) / 1000), acaba: new Date().toISOString() }, null, 1));
  } finally { await rm(limpio, { recursive: true, force: true, maxRetries: 5, retryDelay: 500 }).catch(() => {}); } // es la copia que hemos hecho aquí
  return pintaEntrega(destino);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const carpeta = process.argv.slice(2).find((x) => !x.startsWith('--'));
  if (!carpeta || !existsSync(carpeta)) { console.log('Arrastra la carpeta de tu trabajo encima de entrega.bat.'); process.exit(1); }
  const d = new Date(), destino = join(AQUI, 'entregas', `${nombreDe(resolve(carpeta))}-${[d.getFullYear(), d.getMonth() + 1, d.getDate(), d.getHours(), d.getMinutes()].map((x) => String(x).padStart(2, '0')).join('-')}`);
  try {
    const { pagina, titulo } = await entrega({ carpeta, destino }); console.log(`\n${titulo}\n${pagina}`);
    if (process.argv.includes('--abre')) spawn('explorer.exe', [pagina]);
  } catch (e) { console.error(`\nNo se ha podido: ${e.message}`); process.exitCode = 1; }
}
