// Las manos de Testarudo en una app de Android, sin IA: la abre como recién instalada, hace los pasos como una persona y cuenta qué cambia en cada uno.
// Usa el emulador del PC sin guardar nada en él. Nunca toca un móvil de verdad que esté enchufado.
import { execFile, spawn, spawnSync } from 'node:child_process';
import { once } from 'node:events';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { copyFile, cp, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { connect } from 'node:net';
import { freemem, homedir, tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { codigo } from './codigo.mjs';
import { dobleDe, notaDoble, sirve } from './manos-web.mjs';
import { cambios, control, distancia, distinta, firma, frase, hacia, llamado, localiza, mismo, quien, salto, TOCABLES, zona } from './pantalla.mjs';

const corre = promisify(execFile), AQUI = dirname(fileURLToPath(import.meta.url));
const SDK = join(process.env.LOCALAPPDATA, 'Android', 'Sdk'), JAVA = 'C:\\Program Files\\Android\\Android Studio\\jbr\\bin';
const ADB = join(SDK, 'platform-tools', 'adb.exe'), PUERTO = 5580, SERIE = `emulator-${PUERTO}`; // un puerto propio, para no confundirlo con el que abra Android Studio
const ultimo = (d) => join(d, readdirSync(d).filter((x) => /\d/.test(x)).sort((a, b) => a.localeCompare(b, 'en', { numeric: true })).at(-1));
const duerme = (ms) => new Promise((ok) => setTimeout(ok, ms));

/** Compila una app de un solo archivo de Java si ha cambiado, con las herramientas de Android Studio. */
export async function compila(carpeta) {
  const apk = join(carpeta, 'app.apk'), fuente = join(carpeta, readdirSync(carpeta).find((f) => f.endsWith('.java'))), manifiesto = join(carpeta, 'AndroidManifest.xml');
  if (existsSync(apk) && [fuente, manifiesto].every((f) => statSync(f).mtimeMs < statSync(apk).mtimeMs)) return apk;
  const taller = await mkdtemp(join(tmpdir(), 'testarudo-')), sdk = join(ultimo(join(SDK, 'platforms')), 'android.jar'), bt = ultimo(join(SDK, 'build-tools')), java = join(JAVA, 'java.exe'), medio = join(taller, 'medio.apk');
  await mkdir(join(taller, 'clases'));
  await corre(join(JAVA, 'javac.exe'), ['-nowarn', '--release', '11', '-encoding', 'UTF-8', '-cp', sdk, '-d', join(taller, 'clases'), fuente]);
  await corre(java, ['-cp', join(bt, 'lib', 'd8.jar'), 'com.android.tools.r8.D8', '--release', '--min-api', '30', '--lib', sdk, '--output', taller, ...readdirSync(join(taller, 'clases'), { recursive: true }).filter((c) => c.endsWith('.class')).map((c) => join(taller, 'clases', c))]);
  await corre(join(bt, 'aapt2.exe'), ['link', '-o', medio, '--manifest', manifiesto, '-I', sdk, '--min-sdk-version', '30', '--target-sdk-version', '36']);
  await corre(join(JAVA, 'jar.exe'), ['uf', medio, '-C', taller, 'classes.dex']);
  await corre(join(bt, 'zipalign.exe'), ['-f', '4', medio, apk]);
  await corre(java, ['-jar', join(bt, 'lib', 'apksigner.jar'), 'sign', '--ks', join(homedir(), '.android', 'debug.keystore'), '--ks-pass', 'pass:android', '--v4-signing-enabled', 'false', apk]); // la firma de pruebas que Android Studio pone a todo
  return apk;
}

/** Compila una copia de un proyecto de Android Studio y pasa sus pruebas, sin Internet. Deja la app en `app.apk`. Devuelve las quejas del compilador (vacío si va bien) y las pruebas. */
export async function construye(sitio) {
  const hecho = join(sitio, 'app', 'build'), apk = join(hecho, 'outputs', 'apk', 'debug', 'app-debug.apk'), notas = join(hecho, 'test-results', 'testDebugUnitTest');
  await Promise.all([apk, notas].map((r) => rm(r, { recursive: true, force: true }))); // lo de la vez anterior
  if (freemem() < 5 * 2 ** 30) await apaga(); // el emulador y Gradle a la vez no caben al lado de Qwen4
  // Un Gradle solo para esto: como pide menos memoria no comparte el de Android Studio, y se apaga solo a los tres minutos de no usarlo.
  const queja = await corre(join(JAVA, 'java.exe'), ['-cp', join(sitio, 'gradle', 'wrapper', 'gradle-wrapper.jar'), 'org.gradle.wrapper.GradleWrapperMain', 'assembleDebug', 'testDebugUnitTest', '--continue', '--offline', '--console=plain', '-q', '-Dorg.gradle.jvmargs=-Xmx1g', '-Dorg.gradle.daemon.idletimeout=180000'], { cwd: sitio, windowsHide: true, timeout: 600000, maxBuffer: 2 ** 26, env: { ...process.env, JAVA_HOME: dirname(JAVA), ANDROID_HOME: SDK } }).then(() => '', (e) => `${e.stdout ?? ''}\n${e.stderr ?? ''}`.trim() || e.message);
  const limpio = (t) => t.replaceAll('&lt;', '<').replaceAll('&gt;', '>').replaceAll('&quot;', '"').replaceAll('&#10;', '\n').replaceAll('&amp;', '&');
  const xml = existsSync(notas) ? readdirSync(notas).filter((f) => f.endsWith('.xml')).map((f) => readFileSync(join(notas, f), 'utf8')).join('') : '';
  const pruebas = [...xml.matchAll(/<testcase name="([^"]*)" classname="([^"]*)"[^>]*?(?:\/>|>([^]*?)<\/testcase>)/g)].map(([, nombre, clase, dentro = '']) => ({ archivo: join(sitio, 'app', 'src', 'test', 'java', `${clase.replaceAll('.', '/')}.java`), nombre: `${clase.split('.').at(-1)} ${limpio(nombre)}`, bien: !/<(failure|error)\b/.test(dentro), dice: limpio(/<(?:failure|error)\b[^>]*message="([^"]*)"/.exec(dentro)?.[1] ?? '') }));
  if (existsSync(apk)) { await copyFile(apk, join(sitio, 'app.apk')); return { construye: '', pruebas }; }
  return { construye: queja.replaceAll(`${sitio}\\`, '').split(/\r?\n/).filter((l) => l.trim() && !/^(Note: |Picked up )/.test(l)).join('\n'), pruebas };
}

const DOBLE = 5351; // donde contesta el doble mientras se usa la app: el mismo puerto en el móvil y en el PC
/** Cambia el código de esa copia para que la app llame a su doble (`doble.json`) en vez de a su servidor. */
export async function alDoble(sitio) {
  const { bases } = JSON.parse(await readFile(join(sitio, 'doble.json'), 'utf8')), c = codigo(sitio), manifiesto = 'app/src/main/AndroidManifest.xml', lee = (a) => readFile(join(sitio, a), 'utf8');
  for (const a of c.archivos().filter((x) => /\.(java|kts?|gradle|xml)$/.test(x))) { const t = await lee(a), n = bases.reduce((s, b) => s.replaceAll(new URL(b).origin, `http://127.0.0.1:${DOBLE}`), t); if (n !== t) await writeFile(join(sitio, a), n); }
  // Sin https, Android solo deja llamar a donde diga la app
  const t = await lee(manifiesto), red = /android:networkSecurityConfig="@xml\/(\w+)"/.exec(t)?.[1];
  if (red) await writeFile(join(sitio, 'app/src/main/res/xml', `${red}.xml`), '<network-security-config><base-config cleartextTrafficPermitted="true"/></network-security-config>\n');
  else await writeFile(join(sitio, manifiesto), t.replace(/\s+android:usesCleartextTraffic="\w+"/, '').replace('<application', '<application android:usesCleartextTraffic="true"'));
}

/** Contesta de una en una: cada petición espera a que acabe la anterior. */
const enFila = (haz) => { let cola = Promise.resolve(); return (...a) => (cola = cola.catch(() => {}).then(() => haz(...a))); };

/** Una terminal abierta en el móvil: mucho más rápida que llamar a adb cada vez. */
function terminal() {
  const h = spawn(ADB, ['-s', SERIE, 'shell'], { windowsHide: true, stdio: ['pipe', 'pipe', 'ignore'] });
  let dicho = '', avisa, n = 0;
  h.stdout.setEncoding('utf8').on('data', (d) => { dicho += d; avisa?.(); });
  return Object.assign(enFila((orden) => new Promise((listo, mal) => {
    const fin = `__fin${++n}__`, corta = setTimeout(() => mal(new Error(`el móvil no contesta a: ${orden}`)), 30000);
    avisa = () => { const i = dicho.indexOf(fin); if (i < 0) return; clearTimeout(corta); const t = dicho.slice(0, i).split(/__fin\d+__/).at(-1); dicho = ''; avisa = null; listo(t.trim()); };
    h.stdin.write(`{ ${orden}; } </dev/null; echo ${fin}\n`);
  })), { hijo: h });
}

let encendido;
/** El emulador, encendido y listo. Es siempre el mismo hasta que se apaga, y se apaga con el programa si lo ha encendido él. */
export const movil = () => (encendido ??= enciende());
/** Suelta las terminales del emulador, que si no el programa no acaba, y lo apaga del todo si lo ha encendido este programa. */
export async function apaga() {
  if (!encendido) return;
  const m = await encendido.catch(() => null); encendido = instalada = undefined; m?.hijos.forEach((h) => h.kill());
  if (m?.mio?.exitCode !== null) return;
  const fin = once(m.mio, 'exit', { signal: AbortSignal.timeout(20000) }).catch(() => {}); await m.adb('emu', 'kill').catch(() => {}); await fin; // si se vuelve a encender antes de que acabe, contesta el que se está apagando
}
async function enciende() {
  const adb = (...a) => corre(ADB, ['-s', SERIE, ...a], { maxBuffer: 1e8 }).then((r) => r.stdout.trim());
  const vivo = () => adb('shell', 'getprop sys.boot_completed; pm path android').then((t) => /^1\s+package:/.test(t), () => false);
  let mio;
  if (!(await vivo())) {
    const exe = join(SDK, 'emulator', 'emulator.exe'), avd = (await corre(exe, ['-list-avds'])).stdout.split(/\s+/).filter((x) => x && !/^INFO/.test(x))[0];
    if (!avd) throw new Error('No hay ningún emulador. Se crea en Android Studio, en Device Manager');
    // -read-only: lo que se instale o se borre desaparece al apagarlo. -m: si no, coge 4 GB, y con Qwen4 encendido no caben. Sin ventana y pintando con el procesador, que la tarjeta gráfica la usa Qwen4.
    mio = spawn(exe, ['-avd', avd, '-port', PUERTO, '-read-only', '-no-snapshot', '-no-window', '-no-audio', '-no-boot-anim', '-no-metrics', '-gpu', 'software', '-qemu', '-m', '2560'], { windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] });
    const adios = () => spawnSync(ADB, ['-s', SERIE, 'emu', 'kill'], { windowsHide: true });
    process.once('exit', adios); // si el programa se rompe, que no se quede encendido sin que se vea
    let queja = '', muerto = false;
    for (const s of [mio.stdout, mio.stderr]) s.setEncoding('utf8').on('data', (d) => { queja = (queja + d).slice(-1500); });
    mio.on('exit', () => { muerto = true; process.off('exit', adios); });
    for (let i = 0; !(await vivo()); i++) { if (muerto || i > 120) throw new Error(`El emulador no arranca${muerto ? '' : ' en cuatro minutos'}. Si lo tienes abierto en Android Studio, ciérralo.\n${queja}`); await duerme(2000); }
  }
  await adb('install', '-r', '-t', await compila(join(AQUI, 'android')));
  const sh = terminal();
  await sh('settings put global window_animation_scale 0; settings put global transition_animation_scale 0; settings put global animator_duration_scale 0; settings put global hide_error_dialogs 1');
  // Lo que Google deja funcionando de fondo se come la memoria que necesita la app, y el teclado tarda en salir y mueve la pantalla cuando ya se va a tocar otra cosa. Al apagar el emulador todo vuelve a estar como antes.
  await sh('for p in com.android.vending com.google.android.as com.google.android.as.oss com.google.android.apps.wellbeing com.google.android.settings.intelligence com.google.android.googlequicksearchbox $(ime list -s | cut -d/ -f1); do pm disable-user --user 0 $p; done');
  // Recién encendido se queda sin memoria y va cerrando cosas, hasta la pantalla de inicio, que es quien pinta la barra de abajo: la app se estira y se encoge sola. Se espera a que no la cierre en cuatro segundos.
  if (mio) {
    await sh('timeout 25 am wait-for-broadcast-idle');
    await sh('p=$(cmd package resolve-activity --brief -a android.intent.action.MAIN -c android.intent.category.HOME | tail -n 1 | cut -d/ -f1); a=; n=0; for i in $(seq 25); do b=$(pidof $p); [ -n "$b" ] && [ "$b" = "$a" ] && n=$((n+1)) || n=0; [ $n = 4 ] && break; a=$b; sleep 1; done');
  }
  // El modo demostración de Android: el reloj, la batería y la cobertura se quedan quietos. Si no, al cambiar el minuto parece que la app ha hecho algo.
  await sh('settings put global sysui_demo_allowed 1; for c in enter "clock -e hhmm 1200" "battery -e level 100 -e plugged false"; do am broadcast -a com.android.systemui.demo -e command $c; done');
  let ojos, queja = '', s, pide;
  const mirando = () => { const h = spawn(ADB, ['-s', SERIE, 'shell', 'am', 'instrument', '-w', 'testarudo.manos/.Manos'], { windowsHide: true, stdio: ['ignore', 'pipe', 'ignore'] }); h.stdout.setEncoding('utf8').on('data', (d) => { queja = (queja + d).slice(-600); }); return h.on('exit', () => { if (ojos === h) ojos = null; }); };
  const puerto = Number(await adb('forward', 'tcp:0', 'localabstract:testarudo'));
  const abre = () => new Promise((listo, mal) => { s = connect(puerto, '127.0.0.1'); let hay = Buffer.alloc(0), avisa; s.on('data', (d) => { hay = Buffer.concat([hay, d]); avisa?.(); }).on('error', mal).on('close', () => mal(new Error('cerrado')));
    const manda = enFila((orden) => new Promise((ok, no) => { const corta = setTimeout(() => { avisa = null; no(new Error(`las manos no contestan a: ${orden}`)); }, 20000); avisa = () => { if (hay.length < 4 || hay.length < 4 + hay.readInt32BE()) return; const n = hay.readInt32BE(), r = hay.subarray(4, 4 + n); hay = hay.subarray(4 + n); clearTimeout(corta); avisa = null; ok(r); }; s.write(`${orden}\n`); }));
    const pide = async (orden) => { const r = await manda(orden); if (r.subarray(0, 6).toString() === 'ERROR ') throw new Error(r.toString().slice(6)); return r; };
    pide('mira 0').then(() => listo(pide), mal); });
  const empieza = async () => {
    s?.destroy(); pide = null; await sh('am force-stop testarudo.manos');
    for (let i = 0; !pide; i++) { ojos ??= mirando(); pide = await abre().catch((e) => { s.destroy(); if (i > 60) throw new Error(`Las manos no arrancan en el móvil: ${queja.trim() || e.message}`); }); if (!pide) await duerme(500); }
  };
  await empieza();
  // Si Android las cierra por falta de memoria, se arrancan otras y se vuelve a pedir. Un toque no, que puede que sí llegara.
  const insiste = (orden) => pide(orden).catch(async (e) => { if (!SIN_MANOS.test(e.message)) throw e; await empieza(); if (/^(dedo|pon)/.test(orden)) throw e; return pide(orden); });
  const [ancho, alto] = (await sh('wm size')).match(/\d+/g).slice(-2).map(Number);
  return { adb, sh, pide: insiste, mio, pantalla: [0, 0, ancho, alto], hijos: [sh.hijo, { kill() { ojos?.kill(); s.destroy(); } }] };
}
const SIN_MANOS = /^las manos no contestan/, SIN_MEMORIA = 'Android ha cerrado la app por falta de memoria';

const ROLES = { Button: 'button', ImageButton: 'button', EditText: 'textbox', AutoCompleteTextView: 'textbox', MultiAutoCompleteTextView: 'textbox', CheckBox: 'checkbox', Switch: 'switch', ToggleButton: 'switch', RadioButton: 'radio', Spinner: 'combobox', SeekBar: 'slider', RatingBar: 'slider', ProgressBar: 'progressbar', ListView: 'list', GridView: 'list', RecyclerView: 'list', ExpandableListView: 'list', ScrollView: 'region', NestedScrollView: 'region', HorizontalScrollView: 'region', ViewPager: 'region', ViewPager2: 'region' };
const PRESTADAS = ['com.android.camera2', 'com.google.android.photopicker', 'com.google.android.providers.media.module', 'com.google.android.documentsui']; // la cámara y los selectores de fotos y archivos: la app los abre y espera lo que se elija
const SISTEMA = new Set(['android', 'com.android.permissioncontroller', 'com.google.android.permissioncontroller', 'com.android.packageinstaller', 'com.android.intentresolver', ...PRESTADAS]); // sus ventanas salen por algo que ha hecho la app

const superficie = ([a, b, c, d]) => (c - a) * (d - b);

/** Pasa lo que ven los ojos del móvil a una lista de cosas con nombre, como las leería alguien que no ve. `area` es lo que mide la pantalla: una ventana más pequeña es un diálogo. */
export function entradas(ventanas, paquete, area) {
  const suyas = ventanas.filter((v) => v.tipo === 1 && (v.paquete === paquete || SISTEMA.has(v.paquete))), salida = []; // la primera es la que está encima
  suyas.reverse().forEach((v, i) => {
    const arbol = [], pila = [];
    for (const n of v.nodos) { const x = { ...n, hijos: [], es: new Set(n.es) }; pila.length = n.nivel; (pila.at(-1)?.hijos ?? arbol).push(x); pila.push(x); }
    const tapado = i < suyas.length - 1, titulo = v.titulo.replace(/^Popup ?Window.*/, '') || 'desplegable', lugar = superficie(v.caja) > area * 0.75 ? '' : `dialog "${titulo}"`;
    let detras = false; // con un menú lateral abierto, Android marca lo que queda detrás como que no cuenta: está, pero el dedo no llega
    const pon = (e) => { salida.push({ nombre: '', valor: '', estado: [], tapado: tapado || detras, ...e }); return salida.at(-1); };
    if (lugar) pon({ nivel: 0, rol: 'dialog', nombre: titulo, lugar: '', caja: v.caja });
    const toca = (n) => ['pulsable', 'mantenible', 'editable'].some((x) => n.es.has(x)), dentro = (n) => n.hijos.flatMap((h) => [h, ...dentro(h)]);
    const letras = (n) => (n.dice || n.texto ? [n.dice || n.texto] : n.hijos.filter((h) => !toca(h)).flatMap(letras));
    const escondido = (n) => { const l = [n, ...dentro(n)]; return l.some(toca) && l.every((x) => x.es.has('no cuenta') || !(toca(x) || x.texto)); };
    const anda = (n, nivel, lugar, enLista) => {
      const era = detras; detras ||= escondido(n);
      const clase = n.clase.split(/[.$]/).at(-1), estado = [[n, ...(toca(n) ? dentro(n).filter((h) => !toca(h)) : [])].some((x) => x.es.has('marcado')) && 'checked', n.es.has('elegido') && 'selected', n.es.has('desactivado') && 'disabled'].filter(Boolean), base = { nivel, lugar, caja: n.caja, tipo: n.tipo, id: n.id };
      let rol = ROLES[clase] ?? (n.es.has('editable') ? 'textbox' : undefined);
      if (rol === 'textbox') pon({ ...base, rol, nombre: n.letrero || n.pista || n.dice || n.id, valor: n.texto, estado, ...(n.letrero && { pista: n.pista }) });
      else if (rol === 'combobox') pon({ ...base, rol, nombre: n.letrero || n.dice || n.id, valor: n.hijos.flatMap(letras).join(' '), estado });
      else if (rol === 'slider' || rol === 'progressbar') pon({ ...base, rol, nombre: n.letrero || n.dice || n.texto || n.id, valor: n.rango, estado });
      else if (rol === 'list' || rol === 'region') {
        // De una lista larga solo existe lo que se ve: hay que decir si sigue.
        const lado = /Pager|Horizontal/.test(clase), sigue = [n.es.has('sigue') && `hay más: desliza ${lado ? 'derecha' : 'abajo'}`, n.es.has('empieza antes') && `hay más ${lado ? 'a la izquierda' : 'arriba'}`].filter(Boolean), nombre = n.dice || (rol === 'list' || sigue.length ? n.id : '');
        if (nombre || sigue.length) pon({ ...base, rol, nombre, estado: sigue });
        const l = nombre ? [lugar, `${rol} "${nombre}"`].filter(Boolean).join(' › ') : lugar;
        for (const h of n.hijos) anda(h, nivel + 1, l, rol === 'list');
      } else if (toca(n) && dentro(n).filter(toca).length < 4) { // con más dentro no es una fila, es la pantalla entera: muchas se dejan tocar para cerrar el teclado
        rol ??= enLista ? 'option' : 'button';
        const dentroToca = dentro(n).filter(toca), nombre = letras(n).join(' · ') || (n.id ? `${n.id}` : '');
        if (nombre || !dentroToca.length) pon({ ...base, rol, nombre, estado: [...estado, ...(letras(n).length || !n.id ? [] : ['sin texto: es un dibujo'])] }); // sin nombre y con botones dentro es solo lo que los envuelve
        if (dentroToca.length) for (const h of n.hijos) if (toca(h) || dentro(h).some(toca)) anda(h, nombre ? nivel + 1 : nivel, !nombre ? lugar : [lugar, `fila "${nombre.slice(0, 60)}"`].filter(Boolean).join(' › '));
      } else if (n.texto || n.dice) { pon(clase === 'ImageView' ? { ...base, rol: 'img', nombre: n.dice || n.texto } : { ...base, rol: 'text', valor: n.texto || n.dice, estado }); for (const h of n.hijos) if (h.hijos.length || h.texto !== (n.texto || n.dice)) anda(h, nivel + 1, lugar); }
      else { if (clase === 'ImageView' && n.id) pon({ ...base, rol: 'img', nombre: n.id }); for (const h of n.hijos) anda(h, nivel, lugar, enLista && !n.hijos.length); }
      if (n.error) pon({ ...base, rol: 'alert', nombre: n.error, lugar: [lugar, quien(salida.at(-1))].filter(Boolean).join(' › ') });
      detras = era;
    };
    for (const n of arbol) anda(n, lugar ? 1 : 0, lugar);
  });
  return salida;
}

const centro = ({ caja: [a, b, c, d], punto }) => punto ?? [Math.round((a + c) / 2), Math.round((b + d) / 2)];
/** Dónde se puede tocar `e` sin darle a otra cosa: el centro, o un sitio cerca si ahí hay algo encima. Lo que va después en la lista se pinta encima. */
export function punto(e, l) {
  const [a, b, c, d] = e.caja, encima = ([x, y]) => l.findLast((o) => !o.tapado && TOCABLES.has(o.rol) && x >= o.caja[0] && x < o.caja[2] && y >= o.caja[1] && y < o.caja[3]);
  const sitios = [0.5, 0.2, 0.8, 0.05, 0.95].flatMap((v) => [0.5, 0.2, 0.8, 0.05, 0.95].map((h) => [Math.round(a + (c - a) * h), Math.round(b + (d - b) * v)])), libre = sitios.find((s) => encima(s) === e);
  if (!libre) throw new Error(`no se puede tocar: lo tapa ${quien(encima(sitios[0]))}`);
  return libre;
}
const TECLAS = { intro: 66, enter: 66, tab: 61, tabulador: 61, atrás: 4, atras: 4, borrar: 67, retroceso: 67, inicio: 3 };
const LADOS = { abajo: [0, -1], arriba: [0, 1], derecha: [-1, 0], izquierda: [1, 0] }; // «abajo» es ver lo de más abajo: el dedo sube
const dedo = async ({ pide }, e, { hasta = centro(e), veces = 1, quieto = 60, mueve = 0 } = {}) => { await pide(['dedo', veces, ...centro(e), ...hasta, quieto, mueve].map((x) => (typeof x === 'number' ? Math.round(x) : x)).join(' ')); };
const comillas = (t) => `'${t.replaceAll("'", "'\\''")}'`;
// Con eso Android vuelve a crear la pantalla, y hasta que acaba aún se ve la de antes. Cuándo acaba lo dice su registro.
const renace = (cambia) => `logcat -c -b events; ${cambia}; sleep 0.3; for i in $(seq 40); do logcat -d -b events | grep -oE 'wm_relaunch|wm_on_resume_called' | tail -n 1 | grep -q relaunch || break; sleep 0.1; done`;

export const ACCIONES = {
  pulsa: (m, e) => dedo(m, e),
  doble: (m, e) => dedo(m, e, { veces: 2 }),
  manten: (m, e) => dedo(m, e, { quieto: 900 }),
  async escribe(m, e, { texto = '' }) {
    if (e.rol !== 'textbox') throw new Error('no es una caja de escribir');
    // En una caja de números, el teclado solo deja números: se teclea de verdad. En las demás se pone de golpe, que así valen tildes y emojis.
    const teclas = [2, 3, 4].includes(e.tipo & 15);
    await m.pide(`pon ${centro(e).join(' ')} ${JSON.stringify(teclas ? '' : texto)}`);
    if (teclas && texto) await m.sh(`input text ${comillas(texto.replaceAll(' ', '%s'))}`);
  },
  tecla: ({ sh }, _, { texto = '' }) => { const n = TECLAS[texto.trim().toLowerCase()]; if (!n) throw new Error(`no conozco la tecla «${texto}». Hay: ${Object.keys(TECLAS).join(', ')}`); return sh(`input keyevent ${n}`); },
  async elige(m, e, { texto = '' }, mira) {
    if (e.rol !== 'combobox') throw new Error('no es una lista desplegable: usa pulsa');
    await dedo(m, e);
    const l = (await mira()).filter((x) => !x.tapado && x.rol !== 'dialog'), o = l.find((x) => (x.nombre || x.valor).trim() === texto.trim());
    if (!o) { await m.sh('input keyevent 4'); throw new Error(`no tiene la opción «${texto}». Hay: ${l.map((x) => x.nombre || x.valor).filter(Boolean).slice(0, 20).join(', ')}`); }
    await dedo(m, o);
  },
  async desliza(m, e, { texto = 'abajo' }, mira) {
    const lado = /abajo|arriba|derecha|izquierda/i.exec(texto)?.[0].toLowerCase() ?? 'abajo', [dx, dy] = LADOS[lado];
    e ??= (await mira()).filter((x) => !x.tapado && x.estado.some((s) => s.startsWith('hay más') && s.includes(lado))).sort((x, y) => superficie(y.caja) - superficie(x.caja))[0]; // la lista más grande que siga hacia ese lado
    const [a, b, c, d] = e?.caja ?? m.caja, [x, y] = centro({ caja: [a, b, c, d] }), lx = dx * (c - a) * 0.3, ly = dy * (d - b) * 0.3;
    await dedo(m, { caja: [x - lx, y - ly, x - lx, y - ly] }, { hasta: [x + lx, y + ly], mueve: 400 });
  },
  async arrastra(m, e, { a }, mira, busca) { if (!a) throw new Error('falta decir hasta dónde, en «a»'); const d = distancia(a), [x, y] = centro(e); await dedo(m, e, { hasta: d ? [x + d[0], y + d[1]] : centro(await busca(a)), quieto: 700, mueve: 600 }); },
  atras: ({ sh }) => sh('input keyevent 4'),
  // Tarda un poco en girar, y si se sigue antes, uno de ida y vuelta no llega a pasar
  gira: ({ sh }, _, { texto = '' }) => sh(renace(`n=${/vertical/i.test(texto) ? 0 : /horizontal/i.test(texto) ? 1 : '$((1 - $(settings get system user_rotation)))'}; settings put system user_rotation $n; for i in $(seq 20); do dumpsys window displays | grep -q "mRotation=$n" && break; sleep 0.1; done`)),
  sal: ({ sh, abre, mata }, _, { texto = '' }) => sh(`input keyevent 3; sleep 1; ${/rato/i.test(texto) ? `${mata}; sleep 1; ` : ''}${abre}`), // al rato, Android cierra las apps que no se ven y luego las abre donde estaban
  aspecto: ({ sh }, _, { texto = '' }) => sh(renace(`settings put system font_scale ${/grande/i.test(texto) ? 1.5 : 1}; cmd uimode night ${/oscuro/i.test(texto) ? 'yes' : 'no'}`)),
  conexion: ({ red }, _, { texto = '' }) => red(!CORTADA.test(texto)),
  ubicacion({ adb }, _, { texto = '' }) { const [latitud, longitud] = texto.match(/-?\d+(\.\d+)?/g) ?? []; if (!longitud) throw new Error('falta decir dónde: 43.263,-2.935'); return adb('emu', 'geo', 'fix', longitud, latitud); }, // el permiso lo pide la app en la pantalla
  reloj: ({ adelanta }, _, { texto }) => adelanta(salto(texto)),
  async agita({ adb }) { for (const v of ['25:25:25', '-25:-25:-25', '25:25:25', '-25:-25:-25', '0:9.8:0']) await adb('emu', 'sensor', 'set', 'acceleration', v); }, // el último lo deja quieto y de pie
  espera: (m, _, { texto = '1' }) => duerme(Math.min(Number.parseFloat(texto) || 1, 10) * 1000),
  lee: () => {},
};
const CORTADA = /cort|sin/i, SIN_SITIO = new Set(['tecla', 'atras', 'gira', 'sal', 'aspecto', 'conexion', 'ubicacion', 'reloj', 'agita', 'espera']);

/** El paso, dicho para una persona. */
export function dicho({ accion, en = '', texto = '', a = '' }) {
  const e = llamado(en), d = distancia(a);
  return { pulsa: `Toca ${e}`, doble: `Toca dos veces ${e}`, manten: `Mantén pulsado ${e}`, escribe: texto ? `En ${e} escribe «${texto}»` : `Borra lo que pone en ${e}`, tecla: `Pulsa la tecla ${texto}`, elige: `En ${e} elige «${texto}»`, desliza: `Desliza para ver lo de más ${texto || 'abajo'}${en ? ` en ${e}` : ''}`,
    arrastra: `Arrastra ${e} ${d ? hacia(d) : `hasta ${llamado(a)}`}`, atras: 'Pulsa el botón Atrás', gira: `Gira el móvil${texto ? ` a ${texto}` : ''}`, sal: `Sal a la pantalla de inicio y vuelve a la app${/rato/i.test(texto) ? ' después de un buen rato (Android la ha cerrado)' : ''}`, aspecto: `Pon el móvil con ${texto || 'aspecto normal'}`, conexion: CORTADA.test(texto) ? 'Quita la conexión a Internet' : 'Vuelve a poner la conexión a Internet', ubicacion: `Ponte en ${texto}`, reloj: `Adelanta el reloj ${texto}`, agita: 'Agita el móvil', espera: `Espera ${texto || 1} s`, lee: `Mira ${e}` }[accion] ?? accion;
}

/** Por qué se ha cerrado la app: el error y la línea del código de la app donde salta. */
export function cierre(t, paquete) {
  const suyo = t.split('FATAL EXCEPTION').slice(1).find((x) => new RegExp(`^Process: ${paquete.replaceAll('.', '\\.')}[,:]`, 'm').test(x));
  if (!suyo) return '';
  const l = suyo.split('\n').map((x) => x.trim()), causa = l.findLast((x) => x.startsWith('Caused by:'))?.slice(11) ?? l.find((x) => /^[\w.$]+(Exception|Error)\b/.test(x)) ?? 'sin explicación';
  const sitio = l.slice(l.findLastIndex((x) => x.startsWith('Caused by:')) + 1).find((x) => x.startsWith(`at ${paquete}`)) ?? l.find((x) => x.startsWith(`at ${paquete}`)), [, metodo, donde] = /\.([\w$<>-]+)\(([^)]+)\)/.exec(sitio ?? '') ?? [];
  return `LA APP SE CIERRA: ${causa.slice(0, 220)}${donde ? ` (en ${donde}, ${metodo.split('$').find((x) => /^[^\d]/.test(x) && x !== 'lambda')})` : ''}`; // lambda$onCreate$8 es un trozo de onCreate
}

const enOrden = enFila((haz) => haz()); // hay un solo móvil

/**
 * Instala `app` ({ apk, paquete, actividad, nombre, internet }), la abre como recién instalada y hace los pasos. Devuelve lo mismo que la `pasada` de las webs.
 */
// shortcut: no se averigua qué cambia solo (un reloj, una cuenta atrás), así que en esas apps cada paso parecerá que cambia algo. Si hace falta, llevar aquí `vivos` de las webs.
export const pasada = (app, pasos, opciones = {}) => enOrden(async () => { for (let vez = 1; ; vez++) {
  const casa = app.doble && (await sirve(dirname(app.apk), { doble: app.doble, puerto: DOBLE })); // uno nuevo cada vez: con los datos del principio
  try { return await haz(app, pasos, opciones, casa); } catch (e) { if (vez === 3 || e.message !== SIN_MEMORIA) throw e; } finally { casa?.close(); casa?.closeAllConnections(); }
} });
async function haz(app, pasos, { sabidos = 0, mira } = {}, casa) {
  const m = { ...(await movil()), mata: `am kill ${app.paquete}`, abre: `am start -n ${app.paquete}/${app.actividad} -a android.intent.action.MAIN -c android.intent.category.LAUNCHER` }, { sh, pide, adb } = m, area = superficie(m.pantalla);
  const esta = `${app.apk} ${statSync(app.apk).mtimeMs}`; // el Arreglador la vuelve a compilar en el mismo sitio
  if (instalada !== esta) {
    await adb('install', '-r', '-t', app.apk); instalada = esta;
    // Instalar despierta a medio Android a la vez: no le cabe todo en la memoria y cierra lo que sea, también la app. Se espera a que deje de abrir y cerrar cosas.
    for (let antes, i = 0; i < 12; i++) { const van = await sh('logcat -d -b events | grep -cE "am_proc_start|killinfo"'); if (van === antes) break; antes = van; await duerme(1500); }
  }
  /** Con conexión llega a su doble; a Internet, solo si se ha pedido. Al cortarla se cierran también las llamadas que ya tenía abiertas. */
  m.red = async (hay) => {
    if (casa) { await adb('reverse', ...(hay ? [] : ['--remove']), ...Array(hay ? 2 : 1).fill(`tcp:${DOBLE}`)); if (!hay) casa.closeAllConnections(); }
    await sh(`cmd connectivity airplane-mode ${hay && app.internet ? 'disable' : 'enable'}`);
  };
  let van = 0;
  m.adelanta = (ms) => { van += ms; casa?.adelanta(van); return sh(`cmd alarm set-time ${Date.now() + van}`); }; // para su doble pasa el mismo tiempo
  await m.red(true); await m.adelanta(0);
  let sucesos = [], fuera = '', muda, fondo, rehace = '', oido = 0;
  const ve = async (quieta = 300) => {
    const j = JSON.parse(await pide(`mira ${quieta}`)), encima = j.ventanas.find((v) => v.tipo === 1);
    muda = j.muda; if (j.avisos.length) oido = Date.now();
    sucesos.push(...j.avisos.map((t) => `Sale un aviso que se va solo: «${t.endsWith(` ${app.nombre}`) ? t.slice(0, -app.nombre.length - 1) : t}»`)); // Android le pega detrás el nombre de la app
    fuera = encima && encima.paquete !== app.paquete && !SISTEMA.has(encima.paquete) ? encima.paquete : '';
    m.caja = encima?.caja ?? m.pantalla;
    // Con una ventana encima, Android deja de enseñar la pantalla que hay debajo: se pone la última que se vio.
    const suya = j.ventanas.find((v) => v.tipo === 1 && v.paquete === app.paquete && superficie(v.caja) > area * 0.75);
    if (suya) { if (fondo?.desde) sucesos.push(`La pantalla de debajo del diálogo no se veía desde «${fondo.desde}»: si en ella falta o sale algo, puede venir de entonces y no de este paso`); fondo = suya; }
    else if (fondo && encima && !fuera) { fondo.desde ||= rehace; j.ventanas.push(fondo); }
    return Object.assign(entradas(j.ventanas, app.paquete, area), { viva: j.viva });
  };
  const delante = () => sh('dumpsys activity activities | grep -m1 -i ResumedActivity'), actividad = async () => /\/([\w.$]+)/.exec(await delante())?.[1].replace(app.paquete, '') ?? '';
  // En un móvil lo diría Android a los cinco segundos, pero en el emulador espera varios minutos.
  const error = async () => {
    if (await sh(`logcat -d -s lowmemorykiller | grep "Kill '${app.paquete}'.* oom_score_adj 0 "`)) throw new Error(SIN_MEMORIA); // con la app delante; si está detrás de la cámara, en un móvil también pasa
    return cierre(await sh('logcat -d -b crash -v raw'), app.paquete) || (muda && (await delante()).includes(`${app.paquete}/`) ? 'LA APP SE QUEDA COLGADA: lleva diez segundos sin contestar' : '');
  };
  const retrato = (formato) => pide(`foto ${formato}`).then(Buffer.from);
  const ventanas = () => sh(`dumpsys window windows | grep -c 'package=${app.paquete} '`).then(Number);

  await pide('tactil');
  let antes;
  for (let vez = 0; vez < 3; vez++) {
    // Primero se pone en vertical, con la app aún abierta: con la pantalla de inicio delante, Android vuelve a tumbarlo al abrir la app.
    // Lo que ella hubiera abierto (la cámara, la pregunta de un permiso) se cierra antes que ella: si no, Android lo quita un poco después y mata con ello la app recién abierta.
    await sh(`settings put system accelerometer_rotation 0; settings put system user_rotation 0; ${[...SISTEMA, app.paquete].filter((p) => p !== 'android').map((p) => `am force-stop ${p}`).join('; ')}; pm clear ${app.paquete}; settings put system font_scale 1; cmd uimode night no; logcat -c -b crash -b main; ${m.abre}`);
    antes = await ve(600);
    for (let i = 0; i < 10 && !antes.length && !(await error()); i++) antes = await ve(300); // la primera vez tarda
    if ((await sh('settings get system user_rotation')) === '0') break;
  }
  antes = await ve(300); // al principio aún se ve el dibujo de arranque de Android
  let sitio = await actividad(), imagen = await retrato('png'), escrito = [];
  const roto = await error(), hechos = [], alAbrir = [...sucesos.splice(0), ...(roto ? [roto] : [])], zonas = new Map([[zona(sitio, antes, escrito), await retrato('jpeg')]]), tocables = new Map();
  const apunta = (l) => l.filter((e) => TOCABLES.has(e.rol) && !e.tapado).forEach((e) => tocables.set(control(e, escrito), e));
  apunta(antes);
  const inicio = antes.filter((e) => !e.tapado);
  await mira?.(m, 'abierta', {});
  for (const [i, paso] of (roto ? [] : pasos).entries()) {
    const deprisa = i < sabidos - 1, estaba = fuera, hecho = { paso, cambios: [], sucesos: [], zona: zona(sitio, antes, escrito) };
    hechos.push(hecho); rehace = ['gira', 'sal', 'aspecto'].includes(paso.accion) ? dicho(paso) : ''; // con eso la app vuelve a pintar la pantalla entera
    // Lo que aún no ha salido se espera un poco, como haría cualquiera: la cámara tarda en enseñar la foto que acaba de hacer.
    const busca = async (en) => { for (const tope = Date.now() + 3000; ; antes = await ve()) { const { e, nada } = localiza(en, antes.filter((x) => !x.tapado)); if (e) return TOCABLES.has(e.rol) ? { ...e, punto: punto(e, antes) } : e; if (Date.now() > tope) throw nada; } };
    const habia = paso.accion === 'doble' ? await ventanas() : 0;
    try {
      const hazlo = ACCIONES[paso.accion];
      if (!hazlo) throw new Error(`no conozco la acción «${paso.accion}». Hay: ${Object.keys(ACCIONES).join(', ')}`);
      if (!SIN_SITIO.has(paso.accion) && paso.accion !== 'desliza' && !paso.en) throw new Error('falta decir dónde, en «en»');
      const e = paso.en && !SIN_SITIO.has(paso.accion) ? await busca(paso.en) : undefined;
      if (e) { hecho.control = control(e, escrito); hecho.letrero = e.rol === 'img' || e.estado.some((x) => /^sin texto/.test(x)) ? '' : e.nombre; const [x, y] = centro(e), w = Math.min(x - e.caja[0], e.caja[2] - x), h = Math.min(y - e.caja[1], e.caja[3] - y); hecho.toque = { x: (x - w) / 2, y: (y - h) / 2, w, h }; hecho.hoja = [imagen.readUInt32BE(16), imagen.readUInt32BE(20)]; } // el ancho y el alto van al principio de un PNG
      await mira?.(m, 'antes', { i, paso, hecho });
      if (e?.estado.includes('disabled') && paso.accion !== 'lee') throw new Error('no se puede: está desactivado');
      if (paso.accion === 'lee') hecho.leido = frase(e);
      await hazlo(m, e, paso, ve, busca);
    } catch (e) { hecho.error = e.message; }
    if (paso.texto?.length > 2 && paso.accion === 'escribe') escrito = [...escrito, paso.texto].sort((a, b) => b.length - a.length);
    let ahora = await ve(deprisa ? 150 : 300);
    const visto = () => { hecho.cambios = cambios(antes, ahora); hecho.viva = ahora.viva || (paso.accion === 'espera' && hecho.cambios.length > 0); hecho.sucesos.push(...sucesos.splice(0)); };
    visto();
    // Android enseña los avisos de uno en uno: si acaba de salir otro, el de este paso puede estar esperando
    while (i === pasos.length - 1 && Date.now() < oido + 4000) { await duerme(oido + 4000 - Date.now()); ahora = await ve(); visto(); }
    if (habia && await ventanas() > habia + 1) hecho.sucesos.push('Cada toque ha abierto lo suyo: hay dos iguales, una encima de otra, y solo se ve la de encima');
    if (!deprisa) {
      if (!hecho.cambios.length && !hecho.sucesos.length && !hecho.error && !['espera', 'lee'].includes(paso.accion)) { await duerme(500); ahora = await ve(); visto(); }
      const nueva = await retrato('png');
      hecho.imagen = distinta(imagen, nueva); imagen = nueva;
    }
    const roto = await error(), otro = await actividad();
    if (roto) { hecho.sucesos = [roto]; hecho.cambios = []; ahora = []; if (SIN_MANOS.test(hecho.error)) delete hecho.error; } // lo que se vea después ya no es la app, y si estaba colgada, el toque se queda esperándola
    else if (fuera) { if (fuera !== estaba) hecho.sucesos.push(`Se sale de la app: ahora se ve ${fuera}. Con atras se vuelve`); }
    else if (estaba) hecho.sucesos.push('Se vuelve a la app');
    else if (otro !== sitio) hecho.sucesos.push(`Se abre la pantalla ${otro}`);
    antes = ahora; sitio = otro;
    if (!roto) hecho.pantalla = antes.filter((e) => !e.tapado);
    apunta(antes);
    const z = zona(sitio, antes, escrito);
    if (!zonas.has(z)) zonas.set(z, await retrato('jpeg'));
    await mira?.(m, 'despues', { i, paso, hecho });
    if (hecho.error || roto) break; // después de cerrarse, los pasos que quedan ya no dicen nada
  }
  const final = { hechos, alAbrir, inicio, pantalla: antes.filter((e) => !e.tapado), foto: await retrato('png'), zonas, zona: zona(sitio, antes, escrito), tocables, escrito, texto: firma(antes), solos: new Set(), vaiven: 0, invisibles: [] };
  await mira?.(m, 'fin', final);
  return final;
}
let instalada;

/** Repite los pasos de un fallo despacio y graba el móvil. Devuelve en qué segundo empieza cada paso. */
export async function graba(app, f, carpeta, nombre) {
  const cinta = join(tmpdir(), 'testarudo.webm').replaceAll('\\', '/');
  let v;
  // Si despacio no sale igual, es que algo no espera (un aviso que se va solo): se graba otra vez casi sin pausas, y vale esa si así sí sale.
  for (const pausa of [Math.max(300, Math.min(1000, 15000 / f.hechos.length)), 90]) {
    const tiempos = [];
    let empieza;
    const r = await pasada(app, f.hechos.map((h) => h.paso), { async mira(m, momento) {
      // La del emulador, no la de Android: esa no graba nada mientras la pantalla está quieta, y «pulso y no pasa nada» no saldría.
      if (momento === 'abierta') { await m.adb('emu', 'screenrecord', 'start', '--size', '540x1200', '--bit-rate', '3M', '--fps', '15', cinta); empieza = Date.now(); await duerme(1200); } // para sola a los tres minutos
      if (momento === 'antes') { tiempos.push(Date.now()); await duerme(pausa); }
      if (momento === 'despues') await duerme(pausa);
      if (momento === 'fin') { tiempos.push(Date.now()); await duerme(2500); await m.adb('emu', 'screenrecord', 'stop'); }
    } }), igual = mismo(r, f);
    if (!v || igual) {
      await copyFile(cinta, join(carpeta, `${nombre}.webm`));
      // Dónde toca, en tanto por ciento del vídeo. Girado, el móvil sale pequeño en el centro.
      const toques = r.hechos.map(({ toque: t, hoja: [w, h] = [] }) => { if (!t) return null; const k = Math.min(540 / w, 1200 / h); return [50 + ((t.x + t.w / 2 - w / 2) * k) / 5.4, 50 + ((t.y + t.h / 2 - h / 2) * k) / 12].map((x) => Number(x.toFixed(1))); });
      v = { tiempos: tiempos.map((t) => (t - empieza) / 1000), toques, igual, video: `${nombre}.webm`, ancho: 540, alto: 1200 };
    }
    if (igual) break;
  }
  return v;
}

/** Lo mismo que en las manos de la web: una foto y dónde está en ella lo que toca cada paso. Mientras se escribe, aquí no se mueve nada. */
export async function enfoca(m, hechos) {
  return { foto: Buffer.from(await m.pide('foto png')), cajas: hechos.map(({ hecho: { toque: t, hoja: [w, h] = [] } }) => (t ? [t.x / w, t.y / h, t.w / w, t.h / h].map((v) => Math.round(v * 1e4) / 100) : null)) };
}

/** Lo que cambia en lo que se le dice a Hermes según lo que se pruebe. */
export const COSA = {
  nombre: 'una app de Android', la: 'la app', vuelve: 'usa sal con rato',
  raros: 'Un programa ha repetido lo que llevas hecho girando el móvil después de cada paso y volviéndolo a poner derecho. Eso no tendría que cambiar nada, y detrás de estos pasos sale distinto. Empieza por aquí: si quien la usa pierde algo, haz la pasada más corta que lo enseñe y apúntalo.',
  usar: 'Abre la app como recién instalada, hace los pasos en orden como una persona y cuenta qué ha cambiado en cada uno. Sin pasos, enseña la pantalla entera. pulsa toca una cosa y manten la deja pulsada un rato; escribe cambia lo que pone en una caja; desliza mueve la pantalla para ver más; atras es el botón Atrás del móvil; gira lo pone en horizontal o en vertical; sal va a la pantalla de inicio y vuelve a la app (con texto rato, vuelve cuando Android ya la ha cerrado para ahorrar); aspecto cambia el tamaño de la letra y el modo oscuro; lee enseña cómo está una cosa.',
  texto: 'escribe: lo que se escribe. tecla: Intro, Tab o Borrar. elige: la opción. desliza: hacia dónde quieres ver más (abajo, arriba, derecha, izquierda). gira: horizontal o vertical. aspecto: letra grande, oscuro o normal. sal: rato. conexion: cortada o normal, para usarla sin Internet. ubicacion: dónde está la persona, 43.263,-2.935. reloj: cuánto se adelanta, +2 días o +3 horas. espera: segundos',
  a: 'arrastra: hasta dónde. Otro control, o una distancia en píxeles: +200,-50 es 200 a la derecha y 50 hacia arriba',
};
export const FOCOS = [
  'Recorre la app entera como quien la abre por primera vez: usa cada cosa al menos una vez, con datos normales.',
  'Coge una por una las promesas de la app (las de su encargo y las de sus propios textos) y comprueba cada una con datos que puedas calcular tú.',
  'Eres una persona descuidada: giras el móvil a mitad de escribir, vuelves atrás, sales y vuelves a entrar, dejas cajas vacías, escribes textos larguísimos, tildes, letras o negativos donde van números, y tocas dos veces seguidas.',
  'Mezcla cosas: haz seguidas dos o tres acciones que se puedan estorbar (elegir y luego borrar, abrir algo, volver y abrir otra cosa, repetir lo mismo dos veces, girar con un aviso abierto).',
  'Pon el móvil en horizontal, después con la letra grande y después en modo oscuro, y mira fotos de cada pantalla: textos cortados, cosas montadas unas encima de otras, botones que no se ven o a los que no se llega.',
];

/** Una app de Android: un .apk o la carpeta de un proyecto de Android Studio. */
export const esApp = (carpeta) => /\.apk$/i.test(carpeta) || existsSync(join(carpeta, 'app', 'src', 'main', 'AndroidManifest.xml'));

/** Cómo se abre la app que dejó `prepara` en `salida`. */
export async function abre(salida) {
  const apk = join(salida, 'app.apk'), t = (await corre(join(ultimo(join(SDK, 'build-tools')), 'aapt2.exe'), ['dump', 'badging', apk])).stdout, paquete = /^package: name='([^']+)'/m.exec(t)?.[1], actividad = /^launchable-activity: name='([^']+)'/m.exec(t)?.[1], nombre = /^application-label:'(.*)'/m.exec(t)?.[1];
  if (!actividad) throw new Error('Esa app no tiene ninguna pantalla que se pueda abrir');
  const pide = t.includes("name='android.permission.INTERNET'"), internet = process.argv.includes('--internet'), doble = await readFile(join(salida, 'doble.json'), 'utf8').then(JSON.parse, () => undefined);
  if (doble) return { donde: { apk, paquete, actividad, nombre, internet, doble }, nota: notaDoble(doble, COSA.la), cierra() {} };
  if (pide && !internet) console.warn('Esta app usa Internet y la pruebo sin él, para que no mande nada a ningún sitio. Si quieres dejárselo, añade --internet');
  return { donde: { apk, paquete, actividad, nombre, internet }, nota: pide && !internet ? 'El móvil está sin Internet a propósito. Que no carguen fotos o datos de Internet no es un fallo; que por eso la app se cierre o no avise de nada, sí.' : '', cierra() {} };
}

/** Para copiar un proyecto de Android Studio sin lo que genera al compilar. */
export const sinLoHecho = (carpeta) => { const sobra = new Set(['.git', '.agentes', 'build', join('app', 'build'), '.gradle', '.idea', '.kotlin'].map((d) => join(carpeta, d))); return (r) => !sobra.has(r); };

/** Encuentra la app compilada y la copia en `salida`: si luego cambia, se puede comparar con la de entonces. Si tiene un doble, compila una copia que le llama a él. */
// shortcut: usa la última que compiló Android Studio y avisa si es vieja. Compilar una copia aquí, como con las webs, pide un par de gigas y varios minutos.
export async function prepara(carpeta, salida, dobles) {
  let apk = carpeta;
  const suelta = /\.apk$/i.test(carpeta), doble = suelta ? join(dirname(carpeta), 'doble.json') : dobleDe(carpeta, dobles);
  await mkdir(salida, { recursive: true });
  if (existsSync(doble)) await copyFile(doble, join(salida, 'doble.json'));
  if (!suelta && existsSync(doble)) {
    const copia = join(salida, 'proyecto');
    await cp(carpeta, copia, { recursive: true, filter: sinLoHecho(carpeta) });
    await copyFile(doble, join(copia, 'doble.json')); await alDoble(copia);
    const { construye: queja } = await construye(copia);
    if (queja) throw new Error(`${carpeta} no compila:\n${queja.slice(0, 1500)}`);
    apk = join(copia, 'app.apk');
  } else if (!suelta) {
    const fecha = (f) => statSync(f).mtimeMs, fuentes = join(carpeta, 'app', 'src', 'main');
    apk = ['outputs', 'intermediates'].map((d) => join(carpeta, 'app', 'build', d, 'apk', 'debug', 'app-debug.apk')).filter(existsSync).sort((a, b) => fecha(b) - fecha(a))[0];
    if (!apk) throw new Error(`${carpeta} no está compilada. Ábrela en Android Studio y dale a Run`);
    const nuevos = readdirSync(fuentes, { recursive: true, withFileTypes: true }).filter((f) => f.isFile()).map((f) => join(f.parentPath, f.name)).filter((f) => fecha(f) > fecha(apk) + 10 * 60000); // al copiar un proyecto entero todos los archivos quedan con casi la misma hora
    if (nuevos.length) console.warn(`OJO: hay ${nuevos.length} archivos cambiados después de compilar la app. Pruebo la que está compilada: dale a Run en Android Studio para probar la de ahora`);
  }
  await copyFile(apk, join(salida, 'app.apk'));
  const suya = suelta ? dirname(apk) : carpeta, promesas = await readFile(join(suya, '.agentes', 'TAREA.md'), 'utf8').catch(() => readFile(join(suya, 'README.md'), 'utf8')).catch(() => '');
  return { promesas: promesas.slice(0, 7000), ...(await abre(salida)) };
}
