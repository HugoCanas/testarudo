// reloj.mjs contra reloj/. Se hace pasar por cada sistema, con unos powershell, launchctl y systemctl de mentira que solo apuntan con qué se les llama: no se pone ninguna tarea de verdad.
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { TEXTOS } from '../azar.mjs';

const D = mkdtempSync(join(tmpdir(), 'reloj-')), CASA = join(D, 'casa'), DE_LINUX = join(D, 'ajustes'), NOTAS = join(D, 'notas'), PROGRAMAS = join(D, 'programas');
process.on('exit', () => rmSync(D, { recursive: true, force: true }));
mkdirSync(PROGRAMAS); for (const x of ['powershell.exe', 'launchctl', 'systemctl']) { const f = join(PROGRAMAS, x); writeFileSync(f, `#!/bin/sh\nprintf '%s\\0' "${x}" "$@" >> '${NOTAS}'\nprintf '\\1' >> '${NOTAS}'\n`); chmodSync(f, 0o755); }
const antes = { HOME: process.env.HOME, XDG: process.env.XDG_CONFIG_HOME };
Object.assign(process.env, { HOME: CASA, XDG_CONFIG_HOME: DE_LINUX });
const { orden, pon, quita } = await import('../../reloj.mjs?casos'); // con su propio nombre: si otro ya lo ha cargado, aquel guarda en la carpeta de verdad
process.env.HOME = antes.HOME ?? ''; if (antes.XDG === undefined) delete process.env.XDG_CONFIG_HOME; else process.env.XDG_CONFIG_HOME = antes.XDG;

const FIJO = [process.execPath, fileURLToPath(new URL('../../avisame.mjs', import.meta.url)), CASA, DE_LINUX, process.getuid?.() ?? 0];
const archivos = (d) => (existsSync(d) ? readdirSync(d, { recursive: true, withFileTypes: true }).filter((x) => x.isFile()).map((x) => join(x.parentPath, x.name)).sort() : []);
/** Lo que haga `f` creyéndose en ese sistema y con esa carpeta. */
async function como(sistema, carpeta, f) {
  const era = Object.getOwnPropertyDescriptor(process, 'platform'), { PATH, HOME, TESTARUDO_CARPETA } = process.env;
  Object.defineProperty(process, 'platform', { ...era, value: sistema }); Object.assign(process.env, { PATH: `${PROGRAMAS}:${PATH}`, HOME: CASA, TESTARUDO_CARPETA: carpeta }); if (!carpeta) delete process.env.TESTARUDO_CARPETA;
  try { return await f(); } finally { Object.defineProperty(process, 'platform', era); Object.assign(process.env, { PATH, HOME, TESTARUDO_CARPETA }); }
}
const ejecutado = () => (existsSync(NOTAS) ? readFileSync(NOTAS, 'utf8').split('\u0001').slice(0, -1).map((x) => x.split('\0').slice(0, -1)) : []);
const vacia = () => { for (const x of [CASA, DE_LINUX, NOTAS]) rmSync(x, { recursive: true, force: true }); };
export const funciones = {
  orden: (sistema, carpeta) => como(sistema, carpeta, orden),
  async pon(sistema, carpeta) { vacia(); try { await como(sistema, carpeta, pon); } catch { return undefined; } return { escribe: [CASA, DE_LINUX].flatMap(archivos).map((f) => [f, readFileSync(f, 'utf8')]), ejecuta: ejecutado(), borra: [] }; },
  async quita(sistema, carpeta) { // primero hay que tener algo que quitar
    vacia(); await como(sistema, carpeta, pon).catch(() => {}); const habia = [CASA, DE_LINUX].flatMap(archivos), van = ejecutado().length; await como(sistema, carpeta, quita);
    return ['win32', 'darwin', 'linux'].includes(sistema) ? { escribe: [], ejecuta: ejecutado().slice(van), borra: habia.filter((f) => !existsSync(f)) } : undefined;
  },
};

export function* casos({ elige, texto }, cuantos) {
  const vale = (t) => t.toWellFormed().replaceAll('\0', '').replaceAll('\u0001', ''), SISTEMAS = ['win32', 'darwin', 'linux', 'aix'];
  for (const s of SISTEMAS) for (const c of ['', '/una carpeta/con «cosas»', "C:\\Users\\O'Brien\\100% $HOME", '"; rm -rf ~; "', ...TEXTOS.slice(0, 40)]) for (const f of Object.keys(funciones)) yield [f, s, vale(c), ...FIJO];
  for (let i = 0; i < cuantos / 20; i++) yield [elige(Object.keys(funciones)), elige(SISTEMAS), vale(texto(12)), ...FIJO];
}
