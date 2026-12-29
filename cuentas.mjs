#!/usr/bin/env node
// Lo que es tuyo: tus datos, para no escribirlos cada vez, y las webs en las que ya has entrado. Se queda en tu ordenador: ninguna IA lo ve, y no va en las guías.
// node cuentas.mjs [--olvida=mi-web.com]
import { execFileSync } from 'node:child_process';
import { chmodSync, cpSync, existsSync, mkdirSync, readdirSync, readFileSync, realpathSync, renameSync, rmSync, unlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { createInterface } from 'node:readline/promises';
import { fileURLToPath } from 'node:url';
import { hoy, MIO } from './ajustes.mjs';
import { di } from './idioma.mjs';

/** Los datos que se pueden guardar. La contraseña, los códigos y la tarjeta no: eso lo escribe siempre la persona en la web. */
export const DATOS = { nombre: di`Nombre`, apellidos: di`Apellidos`, correo: di`Correo`, telefono: di`Teléfono`, dni: di`DNI, NIE o pasaporte`, nacimiento: di`Fecha de nacimiento`, direccion: di`Dirección`, cp: di`Código postal`, usuario: di`Usuario`, iban: di`Número de cuenta (IBAN)` };

// En Windows lo cifra el propio Windows, y solo lo puede abrir la misma persona en el mismo ordenador. En los demás, solo lo puede leer su usuario
const DE_WINDOWS = process.platform === 'win32', CIFRADO = 'dpapi:';
const dpapi = (que, b) => execFileSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', `Add-Type -AssemblyName System.Security; $b = [Convert]::FromBase64String([Console]::In.ReadToEnd()); [Convert]::ToBase64String([Security.Cryptography.ProtectedData]::${que}($b, $null, 'CurrentUser'))`], { input: b, encoding: 'utf8', windowsHide: true, timeout: 20000, maxBuffer: 2 ** 27 }).trim();
function guarda(archivo, x) {
  const f = join(MIO, archivo), t = JSON.stringify(x); mkdirSync(join(f, '..'), { recursive: true, mode: 0o700 });
  writeFileSync(f, DE_WINDOWS ? CIFRADO + dpapi('Protect', Buffer.from(t).toString('base64')) : t, { mode: 0o600 }); chmodSync(f, 0o600);
}
function lee(archivo) {
  try { const t = readFileSync(join(MIO, archivo), 'utf8'); return JSON.parse(t.startsWith(CIFRADO) ? Buffer.from(dpapi('Unprotect', t.slice(CIFRADO.length)), 'base64').toString() : t); } catch { return undefined; } // si no está o es de otro ordenador, como si no hubiera
}
const quita = (archivo) => { const f = join(MIO, archivo), habia = existsSync(f); if (habia) unlinkSync(f); return habia; };

/** Tus datos: { correo, telefono… }. */
export const misDatos = () => lee('datos') ?? {};
export const guardaDatos = (x) => { const l = Object.entries(x).filter(([k, v]) => Object.hasOwn(DATOS, k) && String(v ?? '').trim()).map(([k, v]) => [k, String(v).trim().slice(0, 300)]); if (l.length) guarda('datos', Object.fromEntries(l)); else quita('datos'); };

const DE = (u) => { try { return new URL(u).host.replace(/^www\./, ''); } catch { return String(u).trim().toLowerCase().replace(/^https?:\/\//, '').replace(/^www\.|\/.*$/g, ''); } }, archivoDe = (u) => join('cuentas', DE(u).replace(/[^\w.-]/g, '_'));
/** Con qué entrar en esa web sin volver a escribir la contraseña: lo mismo que se guarda el navegador al decirle que se acuerde. */
export const sesionDe = (u) => lee(archivoDe(u));
export const recuerda = (u, estado) => guarda(archivoDe(u), estado);
export const olvida = (u) => quita(archivoDe(u));
/** Las webs en las que ya se ha entrado. */
export const recordadas = () => { const d = join(MIO, 'cuentas'); return existsSync(d) ? readdirSync(d).map((x) => x.replace(/_(\d+)$/, ':$1')) : []; };

/** Dónde está cada guía que se ha hecho en este ordenador, sea en la carpeta que sea: así las tiene todas a mano cualquier IA. */
const GUIAS = join(MIO, 'guias.json');
export const guiasApuntadas = () => { try { return JSON.parse(readFileSync(GUIAS, 'utf8')).filter((d) => existsSync(join(d, 'guia.json'))); } catch { return []; } };
export function apuntaGuia(d) { const l = guiasApuntadas(); if (l.includes(d)) return; mkdirSync(MIO, { recursive: true, mode: 0o700 }); writeFileSync(GUIAS, JSON.stringify([...l, d].slice(-300), null, 1)); }

/** Lo que se abría desde la página guardaba las sesiones, los datos y las guías en otro sitio, `viejo`, donde nadie más los veía. Se trae una vez lo que aquí falte, y lo demás se aparta sin borrarlo. */
export function traeLoViejo(viejo) {
  if (viejo === MIO || !existsSync(viejo)) return; const van = ['datos', ...(existsSync(join(viejo, 'cuentas')) ? readdirSync(join(viejo, 'cuentas')).map((x) => join('cuentas', x)) : [])].filter((x) => existsSync(join(viejo, x)) && !existsSync(join(MIO, x)));
  if (van.length) mkdirSync(join(MIO, 'cuentas'), { recursive: true, mode: 0o700 }); for (const x of van) { cpSync(join(viejo, x), join(MIO, x)); chmodSync(join(MIO, x), 0o600); rmSync(join(viejo, x)); }
  try { for (const d of JSON.parse(readFileSync(join(viejo, 'guias.json'), 'utf8'))) if (existsSync(join(d, 'guia.json'))) apuntaGuia(d); } catch { /* no había */ } const d = `${viejo}-de-antes-${hoy()}`; let va = d; for (let i = 2; existsSync(va); i++) va = `${d}-${i}`; renameSync(viejo, va);
}

if (process.argv[1] && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) {
  const cual = process.argv.find((x) => x.startsWith('--olvida='))?.slice(9), webs = () => { const l = recordadas(); console.log(l.length ? `\n${di`Webs en las que ya has entrado`}: ${l.join(', ')}\n${di`Para olvidar una: testarudo datos --olvida=${l[0]}`}` : `\n${di`Todavía no has entrado en ninguna web.`}`); };
  if (cual) console.log(olvida(cual) ? di`Olvidada: la próxima vez tendrás que entrar tú.` : di`No tengo guardada ninguna que se llame así.`);
  else if (!process.stdin.isTTY) { const l = Object.keys(misDatos()); console.log(l.length ? `${di`Datos guardados`}: ${l.map((k) => DATOS[k]).join(', ')}` : di`No hay ningún dato guardado.`); webs(); }
  else {
    const pregunta = createInterface({ input: process.stdin, output: process.stdout }), x = misDatos();
    console.log(`${di`Tus datos, para no escribirlos cada vez. Se quedan en este ordenador, y ninguna IA los ve. Intro deja lo que haya; un guion lo borra.`}\n`);
    for (const [k, t] of Object.entries(DATOS)) { const r = (await pregunta.question(`${t}${x[k] ? ` [${x[k]}]` : ''}: `)).trim(); if (r === '-') delete x[k]; else if (r) x[k] = r; }
    pregunta.close(); guardaDatos(x); console.log(`\n${di`Guardado.`}`); webs();
  }
}
