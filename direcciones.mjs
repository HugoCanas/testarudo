// Las direcciones, como las escribe una persona: «mi-web.com», «localhost:5173» o la carpeta de un proyecto.
import { resolve } from 'node:path';
import { nombreDe } from './codigo.mjs';
import { di } from './idioma.mjs';
import { deCasa } from './juzga.mjs';
import { corta } from './pantalla.mjs';

export { deCasa };
/** Esa dirección, ya entendida; si está mal escrita, nada. No se pregunta con URL.canParse: en Node 22, después de unas miles de veces, dice que no a las que llevan eñes o acentos. */
export const urlDe = (x, base) => { try { return new URL(x, base); } catch { return undefined; } };
export const esDireccion = (x) => /^https?:\/\//i.test(x);
/** «mi-web.com» o «localhost:5173» como dirección entera; si no lo parece, nada. */
export const direccionDe = (x = '') => (esDireccion(x) ? urlDe(x)?.href : /^(localhost|\d+(\.\d+){3}|[\w-]+(\.[\w-]+)*\.[a-z]{2,})(:\d+)?([/?#]\S*)?$/i.test(x) && urlDe(`${/^(([\w-]+\.)*localhost\.?(?![\w.-])|\d+\.)/i.test(x) ? 'http' : 'https'}://${x}`)?.href) || undefined;
/** Cómo se llama lo que se mira: el sitio de una web, o el nombre de su carpeta. */
export const claveDe = (x) => (esDireccion(x) ? corta(`${new URL(x).host}${new URL(x).pathname}`.replace(/[^\p{L}\p{N}.]+/gu, '-').replace(/^www\.|-+$/g, ''), 60).replace('…', '') : nombreDe(resolve(x)));

/** En qué se nota, por lo que dice el navegador, por qué no se abre una web. Cada uno lo cuenta con sus palabras. */
export const NO_ABRE = { noExiste: /ERR_NAME_NOT_RESOLVED/, sinInternet: /ERR_INTERNET_DISCONNECTED/, tarda: /ERR_(CONNECTION_)?TIMED_OUT|Timeout \d+ms/, noContesta: /ERR_CONNECTION_(REFUSED|RESET|CLOSED|ABORTED|FAILED)|ERR_EMPTY_RESPONSE|ERR_ADDRESS_UNREACHABLE/, certificado: /ERR_CERT|ERR_SSL/ };
/** Por qué no se ha podido abrir esa web, para ponerlo detrás de «No se puede abrir…:». El código del navegador, solo si no se sabe qué es. */
export function porQueNoAbre({ message: t }) {
  if (NO_ABRE.noExiste.test(t)) return di`no existe ninguna web con esa dirección. Mira si está bien escrita`;
  if (NO_ABRE.sinInternet.test(t)) return di`no hay Internet`;
  if (NO_ABRE.tarda.test(t)) return di`tarda demasiado en contestar`;
  if (NO_ABRE.noContesta.test(t)) return di`no contesta. Mira si está encendida`;
  if (NO_ABRE.certificado.test(t)) return di`su certificado de seguridad no es válido`;
  return /ERR_[A-Z_]+/.exec(t)?.[0] ?? t.split('\n')[0];
}
