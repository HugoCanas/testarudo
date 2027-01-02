// prueba.mjs contra prueba/: pasos inventados de todas las clases, con nombres raros.
import { enPlaywright, INVENTADO } from '../../prueba.mjs';
import { IDIOMA } from '../../idioma.mjs';
import { TEXTOS } from '../azar.mjs';

export const funciones = { inventado: (d) => (Object.hasOwn(INVENTADO, d) ? INVENTADO[d] : ''), enPlaywright: (idioma, x) => enPlaywright(x).toWellFormed() };

const ACCIONES = ['ve', 'atras', 'recarga', 'tecla', 'pulsa', 'pulsa', 'pulsa', 'doble', 'menu', 'escribe', 'escribe', 'elige', 'arrastra', 'sube', 'otra', ''];
const ENS = ['button "Guardar"', 'link "Ver más" #3', 'checkbox "Acepto"', 'radio "Uno" #1', 'switch "Luz"', 'spinbutton "Precio"', 'textbox "Correo"', '"Un letrero"', '"Cortado…"', 'button ""', 'Button "x"', '#boton', '', 'button "a\nb"', 'button "a\'b\\c"', 'button "x" #0', 'button "x" #12', 'region "a" › button "b"', 'combobox "País"'];
const TEXTO = ['Hola', '', '12,50', '-3,5', '1,2,3', 'uno, dos', 'https://a.es/x?y=1', 'Enter', 'Control+A', 'd\'aquí', 'a\\b', '"comillas"', '</script>', '\u2028', 'línea\nsegunda', '😀', '\t', '\u0000', '\u001f\u007f', '${x}'];
const ARCHIVOS = ['', 'foto.PNG', 'a.jpeg', 'b.pdf', 'a.png, b.txt', 'x.webp.bak', 'ñ.gif'];
const DATOS = ['clave', 'correo', 'telefono', 'cp', 'direccion', 'nacimiento', 'apellidos', 'nombre', 'usuario', 'dni', 'codigo', 'tarjeta', 'iban', 'otro', ''];

export function* casos({ elige, entero, uno, texto, varias }, cuantos) {
  for (const d of [...DATOS, ...TEXTOS]) yield ['inventado', d];
  const raro = () => (uno() < 0.8 ? elige(TEXTO) : texto(10).toWellFormed());
  const paso = () => {
    const p = { accion: elige(ACCIONES), en: uno() < 0.85 ? elige(ENS) : raro(), texto: raro() };
    if (uno() < 0.2) delete p.en; if (uno() < 0.1) delete p.texto;
    for (const [k, prob, v] of [['sel', 0.4, () => elige(['#a', 'div > b', '', "[name='x']"])], ['a', 0.5, () => elige(ENS)], ['aSel', 0.3, () => '.c'], ['dato', 0.2, () => elige(DATOS)], ['marco', 0.1, () => elige(['https://pago.es/x', ''])], ['pestana', 0.1, () => true], ['intro', 0.15, () => true], ['veces', 0.15, () => elige([1, 2, 3, 20])], ['archivo', 0.5, () => elige(ARCHIVOS)], ['entre', 0.15, () => (uno() < 0.5 ? { es: p.texto ?? 'x' } : {})]]) if (uno() < prob) p[k] = v();
    return p;
  };
  for (const t of TEXTOS) yield ['enPlaywright', IDIOMA, { titulo: t, cuenta: t, casa: t, pasos: [{ accion: 'pulsa', en: `button "${t}"` }], frases: [t], pone: [t] }];
  for (let i = 0; i < cuantos; i++) {
    const pasos = varias(entero(0, 6), paso), x = { titulo: uno() < 0.1 ? 'Largo '.repeat(40) : raro(), casa: elige(['http://localhost:5173/', 'https://a.es/o\'s', '']), pasos, frases: pasos.slice(0, entero(0, pasos.length)).map(raro) };
    if (uno() < 0.4) x.cuenta = uno() < 0.2 ? 'palabra  muy\n'.repeat(60) : raro();
    if (uno() < 0.3 && pasos.length) x.para = entero(0, pasos.length - 1);
    if (uno() < 0.3) x.nada = true;
    if (uno() < 0.3) x.pone = varias(entero(0, 2), raro);
    if (uno() < 0.4) x.equipo = { vista: [entero(240, 3000), entero(200, 2400)], ...(uno() < 0.5 && { oscuro: true }), ...(uno() < 0.5 && { lengua: elige(['es-ES', 'en', '', 'a,b}c']) }), ...(uno() < 0.5 && { dedo: true }) };
    yield ['enPlaywright', IDIOMA, x];
  }
}
