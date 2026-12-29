// Lo que comparten las páginas que Testarudo sirve en este ordenador: que una petición que salga mal no lo cierre, y que solo entre su dueño.
import { createHmac, randomBytes } from 'node:crypto';
import { chmodSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { join } from 'node:path';
import { MIO } from './ajustes.mjs';
import { di } from './idioma.mjs';

/** Un servidor que sigue en pie aunque falle al atender algo: con una dirección mal escrita contesta 400, y con lo demás dice qué ha pasado. */
export const servidor = (atiende) => createServer(async (q, r) => {
  try { await atiende(q, r); } catch (e) {
    const suya = e instanceof URIError || e.code === 'ERR_INVALID_URL'; if (!suya) console.error(e.message); // por aquí, y no por console.log: puede haber una IA leyendo lo que sale
    if (r.headersSent) r.destroy(); else r.writeHead(suya ? 400 : 500, { 'content-type': 'application/json' }).end(JSON.stringify({ fallo: di`No se ha podido: ${e.message}` }));
  }
});

/** La llave de la persona. No sale de su archivo: lo que se enseña son cosas hechas con ella. Es siempre la misma, para que la página abierta siga valiendo al volver a abrir Testarudo. */
export function llave() {
  const f = join(MIO, 'llave'), lee = () => { try { return /^[\w-]{43}$/.exec(readFileSync(f, 'utf8'))?.[0]; } catch { return undefined; } }, hay = lee(); if (hay) return hay;
  mkdirSync(MIO, { recursive: true, mode: 0o700 }); if (existsSync(f)) rmSync(f); // la que había no se entiende
  const nueva = randomBytes(32).toString('base64url'); try { writeFileSync(f, nueva, { mode: 0o600, flag: 'wx' }); return nueva; } catch (e) { const otra = lee(); if (otra) return otra; throw e; } // la acaba de poner otro Testarudo
}
/** Con esto se sabe si el que contesta en ese puerto tiene la misma llave, sin enseñársela. El puerto va dentro: así no vale lo que conteste el Testarudo de al lado y otro programa traiga aquí. */
export const firma = (reto, puerto) => createHmac('sha256', llave()).update(`${reto} ${puerto}`).digest('base64url');
/** Lo que va en la dirección de la página: sin ello no contesta a otra persona que use el mismo ordenador. Cada puerto tiene el suyo: el que se escape de uno no abre los demás. */
export const llaveDe = (puerto) => firma('página', puerto);
export const esMia = (u) => { const reto = randomBytes(16).toString('hex'), { port } = new URL(u); return fetch(`${u}soy/${reto}`, { signal: AbortSignal.timeout(3000) }).then(async (r) => (await r.text()) === firma(reto, port), () => false).catch(() => false); };

/** Lo que hay que abrir para entrar en la página. En Linux y en Mac cualquiera ve con qué se ha abierto cada programa, así que va un archivo que solo puede leer la persona y que lleva a ella. */
export function entrada(url, sistema = process.platform) {
  if (sistema === 'win32') return url;
  const f = join(MIO, 'abre.html'); mkdirSync(MIO, { recursive: true, mode: 0o700 }); rmSync(f, { force: true });
  writeFileSync(f, `<!DOCTYPE html><meta charset="utf-8"><title>Testarudo</title><meta http-equiv="refresh" content="0;url=${url}"><a href="${url}">Testarudo</a>`, { mode: 0o600, flag: 'wx' }); chmodSync(f, 0o600); return f;
}
