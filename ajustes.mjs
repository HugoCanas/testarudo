// Dónde está cada cosa en este PC. En otro ordenador (o en la nube) se dice en un ajustes.json al lado de este archivo, que no se sube: solo lo que cambie.
import { execFileSync, spawn } from 'node:child_process';
import { accessSync, constants, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { readFile, rename, rm, stat, unlink, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { homedir, tmpdir } from 'node:os';
import { dirname, join, parse } from 'node:path';
import { setTimeout as pausa } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import { di } from './idioma.mjs';

const suyos = fileURLToPath(new URL('ajustes.json', import.meta.url)), CASA = process.env.LOCALAPPDATA ?? join(homedir(), ...(process.platform === 'darwin' ? ['Library', 'Caches'] : ['.cache']));
export const AJUSTES = {
  navegador: 'D:/IA/agentes/navegador/package.json', // el Playwright de los agentes, para no instalar otro
  hermes: 'D:/IA/hermes/hermes-agent/.hermes/bin/hermes.exe', datosHermes: 'D:\\IA\\hermes\\datos',
  basalt: 'D:\\IA\\basalt', // donde están sus .bat y sus registros
  casas: ['D:\\IA\\tareas', join(homedir(), 'Desktop', 'DAM2', 'DAM2', 'Android', 'Ejercicios')], // donde están sus programas; de otros sitios se añaden en el Taller
  pdf: 'C:/Program Files/Git/mingw64/bin/pdftotext.exe',
  android: join(CASA, 'Android', 'Sdk'), java: 'C:\\Program Files\\Android\\Android Studio\\jbr\\bin',
  modulos: 'D:\\IA\\tareas\\reparto\\node_modules', // los de un proyecto de Vite con sus pruebas: solo hacen falta para probar Testarudo
  carpeta: undefined, // dónde dejar lo que se hace. Lo pone windows/instala.ps1: en lo instalado no puede ser al lado del programa, que se cambia entero al ponerlo al día
  ...(existsSync(suyos) ? JSON.parse(readFileSync(suyos, 'utf8')) : {}),
};
const AQUI = fileURLToPath(new URL('node_modules', import.meta.url));
if (!existsSync(AJUSTES.modulos)) AJUSTES.modulos = AQUI; // donde no están los del PC valen los de aquí: npm install
/** Para pedir Playwright y lo que trae dentro. */
export const pide = createRequire(existsSync(AJUSTES.navegador) ? AJUSTES.navegador : import.meta.url);

/** Cómo se baja lo que falte. Con su versión: sin ella se baja la última, y este Playwright solo usa la suya. */
const comoSeBaja = (que) => `npx -y playwright@${pide('playwright/package.json').version} install ${que}`, sinNinguno = () => di`No encuentro ningún navegador. Con esto se baja uno (150 MB): ${comoSeBaja('chromium')}`;

export const PASO = process.env.HTTPS_PROXY || process.env.https_proxy; // en algunas empresas se sale a Internet por ahí. Lo de este ordenador no: el <-loopback> va el primero porque manda la última regla, y si falta lo pone Playwright al final
const AQUI_MISMO = '<-loopback>,localhost,localhost.,*.localhost,*.localhost.,0.0.0.0,127.0.0.1,127.0.0.0/8,[::1],[::]'; // lo mismo que deCasa, en juzga.mjs. Lo que Playwright pide sin navegador no entiende el /8, y por eso va también el 127.0.0.1
const NAVEGADORES = [undefined, 'chrome', 'msedge']; // el de Playwright y, si no está, el Chrome o el Edge que ya tenga el ordenador
const POR_AHI = PASO && { proxy: { server: PASO, bypass: AQUI_MISMO } };
/** El Chrome y el Edge de siempre ya no abren lo que va por http: ponen su aviso, y a un programa le dicen ERR_BLOCKED_BY_CLIENT. Aquí hay que verlo para poder contarlo, y solo cambia en el navegador aparte. De dos `--disable-features` Chrome hace caso al último: por eso se repiten los de Playwright. */
function conHttp(o) {
  let suyos = ['HttpsUpgrades']; try { const P = createRequire(pide.resolve('playwright')); suyos = P(join(dirname(P.resolve('playwright-core/package.json')), 'lib/server/chromium/chromiumSwitches.js')).chromiumSwitches().find((x) => x.startsWith('--disable-features=')).slice(19).split(','); } catch { /* otro Playwright, que los guarda en otro sitio */ }
  return { ...o, args: [...(o.args ?? []), `--disable-features=${[...suyos, 'HttpsFirstBalancedMode', 'HttpsFirstBalancedModeAutoEnable', 'HttpsFirstModeIncognito'].join()}`] };
}
let vale;
/** Abre un navegador sin ventana. Así se puede usar en un ordenador en el que no se ha bajado nada más. */
export async function lanza(opciones = {}) {
  const { chromium } = pide('playwright');
  for (const channel of vale ?? NAVEGADORES) {
    try { const n = await chromium.launch({ ...POR_AHI, ...conHttp(opciones), channel }); vale = [channel]; return n; }
    catch (e) { if (!/Executable doesn't exist|is not found at|not supported on/.test(e.message)) throw e; }
  }
  throw new Error(sinNinguno());
}
/** Para abrir algo de lo que uno no se fía: con la caja de seguridad del navegador puesta, que Playwright quita si no se le dice, y antes con el Chrome o el Edge del ordenador, que se ponen al día solos. Si no se puede encerrar, no se abre: `sinCaja` es para los ordenadores de usar y tirar, como los de GitHub. */
export async function lanzaEncerrado(opciones = {}, sinCaja = !!process.env.TESTARUDO_SIN_CAJA) {
  if (sinCaja) return lanza(opciones); const { chromium } = pide('playwright'); let porque;
  for (const channel of [...NAVEGADORES.slice(1), undefined]) try { return await chromium.launch({ ...POR_AHI, ...conHttp(opciones), channel, chromiumSandbox: true }); } catch (e) { if (!/Executable doesn't exist|is not found at|not supported on|sandbox/i.test(e.message)) throw e; if (/sandbox/i.test(e.message)) porque = e; }
  throw Object.assign(new Error(porque ? di`El navegador de este ordenador no se puede encerrar, y así no abro algo de lo que no te fías.` : sinNinguno()), { sinNavegador: true });
}
/** Para las webs de fuera: encerrado y con el navegador al día. Donde no se puede encerrar, como en un contenedor, se abre como siempre: son webs que ha dicho la persona. */
export const lanzaDeFuera = (opciones) => lanzaEncerrado(opciones).catch((e) => { if (!e.sinNavegador) throw e; return lanza(opciones); });

const DE_AQUI = dirname(fileURLToPath(import.meta.url));
/** Una carpeta en la que tenga sentido dejar algo: no la raíz del disco ni las de Windows, que es donde arrancan a veces los programas que abre otro. */
const sirve = (d) => { try { accessSync(d, constants.W_OK); return parse(d).root !== d && !/[\\/]Windows([\\/]|$)/i.test(d); } catch { return false; } };
const CARPETA = process.env.TESTARUDO_CARPETA ?? process.argv.find((x) => x.startsWith('--carpeta='))?.slice(10);
/** Dónde se deja lo que se hace: aquí mismo, donde diga ajustes.json o, si se ha abierto con npx, en una carpeta «testarudo» donde esté la persona. */
export const SUYO = CARPETA ?? AJUSTES.carpeta ?? (/[\\/]node_modules[\\/]/.test(DE_AQUI) ? join(sirve(process.cwd()) ? process.cwd() : homedir(), 'testarudo') : DE_AQUI);
/** La carpeta de esa clase de cosas (vistazos, guias…). Si está dentro de un proyecto de la persona, su Git no la ve. */
export const guardaEn = (clase, suyo = SUYO) => { if (suyo !== DE_AQUI && !existsSync(join(suyo, '.gitignore'))) { mkdirSync(suyo, { recursive: true }); writeFileSync(join(suyo, '.gitignore'), '*\n'); } return join(suyo, clase); };
/** Donde se queda lo que es de la persona (sus datos, las webs en las que ha entrado): en su sitio de cada sistema, nunca dentro de un proyecto. TESTARUDO_MIO es para lo que abre la página, que guarda lo que hace en otro sitio pero usa los mismos datos. */
export const MIO = process.env.TESTARUDO_MIO || (CARPETA ? join(CARPETA, 'mio') : join(process.env.LOCALAPPDATA ?? (process.platform === 'darwin' ? join(homedir(), 'Library', 'Application Support') : process.env.XDG_CONFIG_HOME ?? join(homedir(), '.config')), 'testarudo'));
/** Una carpeta de usar y tirar, y cómo se tira: en Windows, lo que se acaba de cerrar tarda un poco en soltarse. */
export const aparte = (nombre) => mkdtempSync(join(realpathSync.native(tmpdir()), `${nombre}-`));
export const tira = (d) => d && rm(d, { recursive: true, force: true, maxRetries: 5, retryDelay: 500 }).catch(() => {});
/** Ahora, como se pone detrás del nombre de una carpeta: 2026-12-24-03-15. */
export const hoy = (d = new Date()) => [d.getFullYear(), d.getMonth() + 1, d.getDate(), d.getHours(), d.getMinutes()].map((x) => String(x).padStart(2, '0')).join('-');
/** Crea esa carpeta. Si ya hay una que se llama así, le pone detrás -2, -3… Devuelve cuál ha sido. */
export function carpetaNueva(d) { mkdirSync(dirname(d), { recursive: true }); for (let i = 1; ; i++) { const va = i > 1 ? `${d}-${i}` : d; try { mkdirSync(va); return va; } catch (e) { if (e.code !== 'EEXIST') throw e; } } }
let escritos = 0;
/** Guarda un archivo de una vez: quien lo lea a la vez encuentra lo de antes o lo de ahora, nunca la mitad. En Windows, si otro lo está leyendo, hay que insistir. */
export async function guardaEntero(archivo, texto, opciones) {
  const va = `${archivo}.${process.pid}-${++escritos}`;
  try { await writeFile(va, texto, opciones); for (let i = 0; ; i++) try { await rename(va, archivo); return; } catch (e) { if (!['EPERM', 'EACCES', 'EBUSY'].includes(e.code) || i > 9) throw e; await pausa(30 * (i + 1)); } }
  catch (e) { await rm(va, { force: true }).catch(() => {}); throw e; }
}
/** Para que dos Testarudos abiertos no hagan lo mismo a la vez. Devuelve cómo soltarlo, o nada si en `espera` milisegundos no lo suelta el otro. Si el otro se cerró de golpe ya no cuenta; y a los veinte minutos tampoco, porque el sistema le da su número a otro programa. */
export async function candado(archivo, espera = 0) {
  const mio = `${process.pid} ${++escritos}`, dentro = () => readFile(archivo, 'utf8').catch(() => undefined);
  for (const t = Date.now(); ; await pausa(300)) {
    try { await writeFile(archivo, mio, { flag: 'wx' }); return async () => { if ((await dentro()) === mio) await unlink(archivo).catch(() => {}); }; } catch (e) { if (e.code !== 'EEXIST') throw e; }
    const de = await dentro(), pid = parseInt(de, 10), puesto = await stat(archivo).catch(() => undefined); let vive = true; if (!puesto) continue; // lo acaba de soltar
    if (pid) try { process.kill(pid, 0); } catch (e) { vive = e.code !== 'ESRCH'; }
    if (!vive || Date.now() - puesto.mtimeMs > 20 * 60000) { if ((await dentro()) !== de || (await unlink(archivo).then(() => true, () => false))) continue; }
    if (Date.now() - t >= espera) return undefined;
  }
}
/** Abre un archivo, una carpeta o una dirección con el programa de siempre del ordenador. */
export const abreFuera = (que) => spawn(...(process.platform === 'win32' ? ['explorer.exe', [que]] : [process.platform === 'darwin' ? 'open' : 'xdg-open', [que]]), { stdio: 'ignore', detached: true }).on('error', () => {}).unref();

/** El ffmpeg que trae Playwright, que se llama distinto en cada sistema. */
export function ffmpeg() {
  const d = process.env.PLAYWRIGHT_BROWSERS_PATH ?? join(CASA, 'ms-playwright'), n = existsSync(d) && readdirSync(d).find((x) => x.startsWith('ffmpeg-')), suyo = n && join(d, n);
  if (!suyo) throw new Error(di`Falta lo que hace los vídeos. Con esto se baja: ${comoSeBaja('ffmpeg')}`);
  return join(suyo, readdirSync(suyo).find((x) => /^ffmpeg-(win|linux|mac)/.test(x)));
}

/** Para un programa y todo lo que haya abierto él. Si ya no está, no pasa nada. */
export function mata(pid) {
  try {
    if (process.platform === 'win32') return void execFileSync('taskkill', ['/pid', String(pid), '/t', '/f'], { windowsHide: true, stdio: 'ignore' });
    let hijos = ''; try { hijos = execFileSync('pgrep', ['-P', String(pid)], { encoding: 'utf8' }); } catch { /* no tiene */ }
    for (const h of hijos.split('\n').filter(Boolean)) mata(h);
    process.kill(Number(pid), 'SIGKILL');
  } catch { /* ya no estaba */ }
}
