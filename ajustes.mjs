// Dónde está cada cosa en este PC. En otro ordenador (o en la nube) se dice en un ajustes.json al lado de este archivo, que no se sube: solo lo que cambie.
import { execFileSync, spawn } from 'node:child_process';
import { accessSync, constants, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { rm } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { homedir, tmpdir } from 'node:os';
import { dirname, join, parse } from 'node:path';
import { fileURLToPath } from 'node:url';

const suyos = fileURLToPath(new URL('ajustes.json', import.meta.url)), CASA = process.env.LOCALAPPDATA ?? join(homedir(), ...(process.platform === 'darwin' ? ['Library', 'Caches'] : ['.cache']));
export const AJUSTES = {
  navegador: 'D:/IA/agentes/navegador/package.json', // el Playwright de los agentes, para no instalar otro
  hermes: 'D:/IA/hermes/hermes-agent/.hermes/bin/hermes.exe', datosHermes: 'D:\\IA\\hermes\\datos',
  basalt: 'D:\\IA\\basalt', // donde están sus .bat y sus registros
  casas: ['D:\\IA\\tareas', join(homedir(), 'Desktop', 'DAM2', 'DAM2', 'Android', 'Ejercicios')], // donde están sus programas; de otros sitios se añaden en el Taller
  pdf: 'C:/Program Files/Git/mingw64/bin/pdftotext.exe',
  android: join(CASA, 'Android', 'Sdk'), java: 'C:\\Program Files\\Android\\Android Studio\\jbr\\bin',
  modulos: 'D:\\IA\\tareas\\reparto\\node_modules', // los de un proyecto de Vite con sus pruebas: solo hacen falta para probar Testarudo
  ...(existsSync(suyos) ? JSON.parse(readFileSync(suyos, 'utf8')) : {}),
};
const AQUI = fileURLToPath(new URL('node_modules', import.meta.url));
if (!existsSync(AJUSTES.modulos)) AJUSTES.modulos = AQUI; // donde no están los del PC valen los de aquí: npm install
/** Para pedir Playwright y lo que trae dentro. */
export const pide = createRequire(existsSync(AJUSTES.navegador) ? AJUSTES.navegador : import.meta.url);

const PASO = process.env.HTTPS_PROXY || process.env.https_proxy; // en algunas empresas se sale a Internet por ahí. Lo de este ordenador no: el <-loopback> va el primero porque manda la última regla, y si falta lo pone Playwright al final
const NAVEGADORES = [undefined, 'chrome', 'msedge']; // el de Playwright y, si no está, el Chrome o el Edge que ya tenga el ordenador
let vale;
/** Abre un navegador sin ventana. Así se puede usar en un ordenador en el que no se ha bajado nada más. */
export async function lanza(opciones = {}) {
  const { chromium } = pide('playwright');
  for (const channel of vale ?? NAVEGADORES) {
    try { const n = await chromium.launch({ ...(PASO && { proxy: { server: PASO, bypass: '<-loopback>,localhost,127.0.0.1,[::1]' } }), ...opciones, channel }); vale = [channel]; return n; }
    catch (e) { if (!/Executable doesn't exist|is not found at|not supported on/.test(e.message)) throw e; }
  }
  throw new Error('No encuentro ningún navegador. Con esto se baja uno (150 MB): npx playwright install chromium');
}
/** Para abrir algo de lo que uno no se fía: con la caja de seguridad del navegador puesta, que Playwright quita si no se le dice, y antes con el Chrome o el Edge del ordenador, que se ponen al día solos. Si no se puede encerrar, no se abre: `sinCaja` es para los ordenadores de usar y tirar, como los de GitHub. */
export async function lanzaEncerrado(opciones = {}, sinCaja = !!process.env.TESTARUDO_SIN_CAJA) {
  if (sinCaja) return lanza(opciones); const { chromium } = pide('playwright'); let porque;
  for (const channel of [...NAVEGADORES.slice(1), undefined]) try { return await chromium.launch({ ...(PASO && { proxy: { server: PASO, bypass: '<-loopback>,localhost,127.0.0.1,[::1]' } }), ...opciones, channel, chromiumSandbox: true }); } catch (e) { if (!/Executable doesn't exist|is not found at|not supported on|sandbox/i.test(e.message)) throw e; if (/sandbox/i.test(e.message)) porque = e; }
  throw Object.assign(new Error(porque ? 'El navegador de este ordenador no se puede encerrar, y así no abro algo de lo que no te fías.' : 'No encuentro ningún navegador. Con esto se baja uno (150 MB): npx playwright install chromium'), { sinNavegador: true });
}

const DE_AQUI = dirname(fileURLToPath(import.meta.url));
/** Una carpeta en la que tenga sentido dejar algo: no la raíz del disco ni las de Windows, que es donde arrancan a veces los programas que abre otro. */
const sirve = (d) => { try { accessSync(d, constants.W_OK); return parse(d).root !== d && !/[\\/]Windows([\\/]|$)/i.test(d); } catch { return false; } };
const CARPETA = process.env.TESTARUDO_CARPETA ?? process.argv.find((x) => x.startsWith('--carpeta='))?.slice(10);
/** Dónde se deja lo que se hace: aquí mismo o, si se ha abierto con npx, en una carpeta «testarudo» donde esté la persona. */
export const SUYO = CARPETA ?? (/[\\/]node_modules[\\/]/.test(DE_AQUI) ? join(sirve(process.cwd()) ? process.cwd() : homedir(), 'testarudo') : DE_AQUI);
/** La carpeta de esa clase de cosas (vistazos, guias…). Si está dentro de un proyecto de la persona, su Git no la ve. */
export const guardaEn = (clase, suyo = SUYO) => { if (suyo !== DE_AQUI && !existsSync(join(suyo, '.gitignore'))) { mkdirSync(suyo, { recursive: true }); writeFileSync(join(suyo, '.gitignore'), '*\n'); } return join(suyo, clase); };
/** Donde se queda lo que es de la persona (sus datos, las webs en las que ha entrado): en su sitio de cada sistema, nunca dentro de un proyecto. */
export const MIO = CARPETA ? join(CARPETA, 'mio') : join(process.env.LOCALAPPDATA ?? (process.platform === 'darwin' ? join(homedir(), 'Library', 'Application Support') : process.env.XDG_CONFIG_HOME ?? join(homedir(), '.config')), 'testarudo');
/** Una carpeta de usar y tirar, y cómo se tira: en Windows, lo que se acaba de cerrar tarda un poco en soltarse. */
export const aparte = (nombre) => mkdtempSync(join(realpathSync.native(tmpdir()), `${nombre}-`));
export const tira = (d) => d && rm(d, { recursive: true, force: true, maxRetries: 5, retryDelay: 500 }).catch(() => {});
/** Ahora, como se pone detrás del nombre de una carpeta: 2026-12-24-03-15. */
export const hoy = (d = new Date()) => [d.getFullYear(), d.getMonth() + 1, d.getDate(), d.getHours(), d.getMinutes()].map((x) => String(x).padStart(2, '0')).join('-');
/** Abre un archivo, una carpeta o una dirección con el programa de siempre del ordenador. */
export const abreFuera = (que) => spawn(...(process.platform === 'win32' ? ['explorer.exe', [que]] : [process.platform === 'darwin' ? 'open' : 'xdg-open', [que]]), { stdio: 'ignore', detached: true }).on('error', () => {}).unref();

/** El ffmpeg que trae Playwright, que se llama distinto en cada sistema. */
export function ffmpeg() {
  const d = process.env.PLAYWRIGHT_BROWSERS_PATH ?? join(CASA, 'ms-playwright'), n = existsSync(d) && readdirSync(d).find((x) => x.startsWith('ffmpeg-')), suyo = n && join(d, n);
  if (!suyo) throw new Error('Falta lo que hace los vídeos. Con esto se baja: npx playwright install ffmpeg');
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
