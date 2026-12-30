// hoja.mjs contra hoja/. La página se compara entera, letra por letra, con el estilo y el programa que lleva dentro: `vida` es ese programa, que solo se copia.
import * as hoja from '../../hoja.mjs';
import { habla } from '../../idioma.mjs';
import { TEXTOS } from '../azar.mjs';
import { DE_DIRECCIONES } from './dicho.mjs';

export const funciones = {
  sitio: hoja.sitio, colorDe: (puntos) => hoja.colorDe(Buffer.from(puntos, 'base64')),
  recorta: (puntos, ...a) => { const d = Buffer.from(puntos, 'base64'); return [hoja.recorta(d, ...a), d.toString('base64')]; },
  textosDe: (idioma) => hoja.textosDe(habla(idioma).di),
  paginaGuia: (idioma, g, marca) => hoja.paginaGuia(g, { ...habla(idioma), marca, foto: (e) => `fotos/${e.foto}` }),
};
export const conocidas = [
  ...DE_DIRECCIONES.map(({ porque, es }) => ({ porque, es: (f, [u]) => f === 'sitio' && es(u) })),
  { porque: 'una guía que empieza en una dirección con $$, $&, $` o $ y comillas: allí el replace los toma por otra cosa y el enlace sale mal escrito (es un fallo de hoja.mjs)', es: (f, [, g]) => f === 'paginaGuia' && /\$[$&`'"<>]/.test(g.donde) },
];

const DIRECCIONES = ['https://hola.es', 'https://www.hola.es/', 'http://www.hola.es/a/b/', 'https://hola.es:8443/x?y=1#z', 'https://hola.es:443/', 'http://localhost', 'http://localhost:5173/', 'http://localhost/ruta/', 'http://127.0.0.1:80/a%20b', 'http://127.0.0.1/%E0%A4%A', 'https://hola.es/ma%C3%B1ana', 'https://hola.es/mañana y más', 'https://hola.es/%2Fa%3Fb%25', 'https://hola.es/%ff', 'https://ñandú.es/', 'https://xn--and-6ma2c.es', 'HTTPS://WWW.HOLA.ES/A', 'https://wwwhola.es', 'https://www.www.es//', 'https://usuario:clave@hola.es/', 'ftp://hola.es/a/', 'file:///C:/a/b', 'file:///a/', 'data:text/html,hola', 'about:blank', 'mailto:a@b.es', 'javascript:alert(1)', 'https://', 'http:///hola.es', 'hola.es', '//hola.es', 'https:hola.es', 'https:/hola.es/../a/./b', ' https://hola.es ', 'https://ho la.es', 'https://1.2.3', 'https://0x7f.1/', 'https://[::1]:80/a', 'https://hola.es./', 'https://hola.es\\a\\b', 'https://a.es/<b>"\'&amp;', 'https://a.es/?$&', 'https://a.es/$$', 'blob:https://a.es/1', 'https://hola.es/😀', 'https://😀.es/', 'https://hola.es/a\nb\tc', 'https://hola.es/%'];
const TROZOS = ['https://', 'http://', 'www.', 'hola', '.es', '.com', ':80', ':443', ':99999', '/', '//', '..', '.', '?', '#', '@', '%', '%20', '%C3', '%B1', '%2F', 'ñ', '😀', ' ', '\\', '[', ']', '<', '"', '$', '&', 'localhost', '127.0.0.1', '1', 'A', '\t'];

/** Una foto en puntos: un fondo liso con unas cajas de color encima, y a veces ruido. */
function puntos({ entero, uno, varias }, ancho, alto) {
  const color = () => (uno() < 0.4 ? [255, 255, 255] : uno() < 0.3 ? varias(3, () => entero(100, 110)) : varias(3, () => entero(0, 255))), d = Buffer.alloc(ancho * alto * 4), fondo = color();
  for (let i = 0; i < d.length; i++) d[i] = i % 4 === 3 ? 255 : fondo[i % 4] + (uno() < 0.1 && fondo[i % 4] < 250 ? entero(0, 4) : 0);
  for (let k = entero(0, 3); k > 0; k--) { const c = color(), y1 = entero(0, alto - 1), x1 = entero(0, ancho - 1), y2 = Math.min(alto, y1 + entero(1, Math.ceil(alto / 3))), x2 = Math.min(ancho, x1 + entero(1, ancho)); for (let y = y1; y < y2; y++) for (let x = x1; x < x2; x++) for (let j = 0; j < 3; j++) d[(y * ancho + x) * 4 + j] = c[j]; }
  if (uno() < 0.1) for (let i = 0; i < d.length; i++) d[i] = entero(0, 255);
  return d.toString('base64');
}

export function* casos(a, cuantos) {
  const { elige, entero, texto, varias, uno } = a, aveces = (n, o) => (uno() < n ? o() : {});
  for (const u of [...DIRECCIONES, ...TEXTOS]) { yield ['sitio', u]; yield ['sitio', u, 'Mi título']; }
  for (let i = 0; i < cuantos; i++) yield ['sitio', texto(9, TROZOS), elige([undefined, '', 'T'])];
  yield ['textosDe', 'es']; yield ['textosDe', 'en']; yield ['colorDe', ''];
  const mitad = () => entero(-20, 1100) / 10, caja = () => [mitad(), mitad(), entero(0, 400) / 10, entero(0, 300) / 10];
  for (let i = 0; i < cuantos / 4; i++) {
    const ancho = entero(1, 40), alto = uno() < 0.1 ? entero(300, 700) : entero(1, 60), p = puntos(a, ancho, alto);
    yield ['colorDe', p];
    yield ['recorta', p, ancho, alto, varias(entero(0, 3), () => [...caja(), ...(uno() < 0.3 ? ['correo'] : [])]), varias(entero(0, 3), () => (uno() < 0.2 ? null : caja()))];
  }
  const t = () => (uno() < 0.3 ? elige(TEXTOS) : texto(8)), direccion = () => elige(DIRECCIONES), FECHAS = ['2026-12-30T08:00:00.000Z', '2026-12-31T23:30:00.000Z', '2026-07-31T22:00:00.000Z', '2024-02-29T00:00:00.000Z', '1999-01-01T00:00:00.000Z', 'ayer', '2026-13-01T00:00:00.000Z', '2026-02-31T10:00:00.000Z', '2026-01-32T10:00:00.000Z', '2026-01-01T10:60:00.000Z', ''];
  const PROGRAMAS = ['Word', 'Excel', 'Illustrator', 'Hielo', 'hierba', 'Hi', 'HIA', 'iTunes', 'Íñigo', 'Y', '<b>', '😀', 'hía'];
  const paso = () => ({ dicho: t(), paso: { accion: 'pulsa' }, caja: uno() < 0.8 ? [entero(0, 1000) / 10, entero(0, 60) / 10, entero(0, 200) / 10, entero(0, 100) / 7] : null }), foto = () => aveces(0.75, () => ({ foto: elige(['a.jpg', '1"<.png']), mide: [entero(1, 2000), elige([800, 0.5])] }));
  for (let i = 0; i < cuantos / 4; i++) {
    const g = {
      titulo: t(), hecha: uno() < 0.4 ? elige(FECHAS) : new Date(entero(0, 4e9) * 1000).toISOString(), ...aveces(0.7, () => ({ donde: elige([direccion(), '']) })), ...aveces(0.6, () => ({ que: elige([t(), '  ', 'a\nb', '\ufeff\u0085']) })), ...aveces(0.4, () => ({ programas: varias(entero(0, 4), () => elige(PROGRAMAS)) })),
      escenas: varias(entero(0, 3), () => ({ url: direccion(), ...aveces(0.7, () => ({ titulo: t() })), pasos: varias(entero(1, 4), paso), tapa: [], ...foto() })), final: { ...aveces(0.95, () => ({ dicho: t() })), url: direccion(), titulo: t(), ...foto() },
      ...aveces(0.35, () => ({ fallo: { ...aveces(0.8, () => ({ pasa: t() })), ...aveces(0.8, () => ({ espera: t() })), ...aveces(0.6, () => ({ malos: varias(entero(0, 3), t) })), equipo: t(), ...aveces(0.6, () => ({ repite: { donde: direccion(), pasos: [t(), null, 1.5, { a: true }] } })) } })),
    };
    yield ['paginaGuia', elige(['es', 'es', 'en']), g, elige(['#123456', 'rgb(1 2 3)'])];
  }
}
