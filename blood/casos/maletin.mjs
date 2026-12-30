// Lo que elige `cual` de haz.mjs: qué cosa es la que se pide con otras palabras. Lo usa mcp.mjs para las guías, los avisos y las rutinas.
import { cual } from '../../haz.mjs';
import { TEXTOS } from '../azar.mjs';

export const funciones = { cual };
const PALABRAS = ['Mirar', 'el', 'la', 'periódico', 'PERIODICO', 'cada', 'mañana', 'Pedir', 'cita', 'médico', 'primera', 'primero', 'first', 'factura', 'luz', 'de', '2', '50€', 'Año', '日本', 'ñandú', 'per', 'ci', '😀', '-', 'lo'];
export function* casos({ elige, entero, uno, texto, varias }, cuantos) {
  const frase = () => (uno() < 0.1 ? texto(6).toWellFormed() : varias(entero(0, 4), () => elige(PALABRAS)).join(elige([' ', ' ', '  ', ', ', '-'])));
  for (const t of TEXTOS) for (const u of ['', 'la primera', t]) yield ['cual', ['', t.toWellFormed(), 'Mirar'], u.toWellFormed()];
  for (let i = 0; i < cuantos * 4; i++) { const l = varias(entero(0, 5), frase); yield ['cual', l, l.length && uno() < 0.4 ? elige(l).split(' ').slice(0, entero(1, 3)).join(' ').slice(0, entero(1, 20)).toWellFormed() : frase(), uno() < 0.3]; }
}
