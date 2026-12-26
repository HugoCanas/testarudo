// Dónde está cada cosa en este PC. En otro ordenador (o en la nube) se dice en un ajustes.json al lado de este archivo, que no se sube: solo lo que cambie.
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const suyos = fileURLToPath(new URL('ajustes.json', import.meta.url)), CASA = process.env.LOCALAPPDATA ?? join(homedir(), '.cache');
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

/** El ffmpeg que trae Playwright, que se llama distinto en cada sistema. */
export function ffmpeg() {
  const d = process.env.PLAYWRIGHT_BROWSERS_PATH ?? join(CASA, 'ms-playwright'), suyo = join(d, readdirSync(d).find((x) => x.startsWith('ffmpeg-')));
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
