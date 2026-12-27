// Las direcciones, como las escribe una persona: «mi-web.com», «localhost:5173» o la carpeta de un proyecto.
import { resolve } from 'node:path';
import { nombreDe } from './codigo.mjs';
import { corta } from './pantalla.mjs';

export const esDireccion = (x) => /^https?:\/\//i.test(x);
/** «mi-web.com» o «localhost:5173» como dirección entera; si no lo parece, nada. */
export const direccionDe = (x = '') => (esDireccion(x) ? URL.canParse(x) && new URL(x).href : /^(localhost|\d+(\.\d+){3}|[\w-]+(\.[\w-]+)*\.[a-z]{2,})(:\d+)?([/?#]\S*)?$/i.test(x) && URL.canParse(`https://${x}`) && new URL(`${/^(localhost|\d+\.)/i.test(x) ? 'http' : 'https'}://${x}`).href) || undefined;
/** Cómo se llama lo que se mira: el sitio de una web, o el nombre de su carpeta. */
export const claveDe = (x) => (esDireccion(x) ? corta(`${new URL(x).host}${new URL(x).pathname}`.replace(/[^\p{L}\p{N}.]+/gu, '-').replace(/^www\.|-+$/g, ''), 60).replace('…', '') : nombreDe(resolve(x)));
/** Si esa dirección es de este mismo ordenador. */
export const deCasa = (u) => /^(localhost|127\.0\.0\.1|\[::1\])$/.test(new URL(u).hostname);
