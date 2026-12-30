// Lo que elige `cual` de haz.mjs: qué cosa es la que se pide con otras palabras. Lo usa mcp.mjs para las guías, los avisos y las rutinas.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { cual, diceEstropeadas, estropeada } from '../../haz.mjs';
import { TEXTOS } from '../azar.mjs';

const bien = (t) => t?.toWellFormed(); // al cortar un título por mitad de un emoji queda media letra
export const funciones = { cual, estropeada: (d) => bien(estropeada(d)), diceEstropeadas: (l) => bien(diceEstropeadas(l)) };
const PALABRAS = ['Mirar', 'el', 'la', 'periódico', 'PERIODICO', 'cada', 'mañana', 'Pedir', 'cita', 'médico', 'primera', 'primero', 'first', 'factura', 'luz', 'de', '2', '50€', 'Año', '日本', 'ñandú', 'per', 'ci', '😀', '-', 'lo'];
/** Lo que puede haber en cada sitio de una guía cambiada a mano. */
const COSAS = [undefined, null, '', 'hola', 0, 5, true, false, [], ['a'], {}, 'https://uno.es', 'http://localhost:3000/x', 'http://a b', '/x/y'], CARPETAS = ['pedir-cita', 'pedir-cita-2026-12-30', 'pedir-cita-2026-12-30-10-15', '2026-12-30', 'año-ñandú-1-2', 'una sola'];
export function* casos({ elige, entero, uno, texto, varias }, cuantos) {
  let k = 0; const deja = (t) => { const d = join(process.env.TESTARUDO_CARPETA, 'mano', String(++k), elige(CARPETAS)); mkdirSync(d, { recursive: true }); if (t !== undefined) writeFileSync(join(d, 'guia.json'), typeof t === 'string' ? t : JSON.stringify(t)); return d; };
  const cosa = () => elige(COSAS), titulo = () => (uno() < 0.8 ? elige(['Pedir cita', '  Pagar la luz ', 'x'.repeat(79) + '😀 y', `${'largo '.repeat(14)}`, '', '  ']) : cosa()), paso = () => ({ dicho: 'Pulsa', paso: { accion: elige(['pulsa', 'pulsa', 'escribe', 'elige', 'sube', 'tecla', 've']), en: elige(['button "Pagar"', 'button "Enviar"', 'textbox "Nombre"', 'button ""', '', undefined]), ...(uno() < 0.6 && { texto: 'Ana' }), ...(uno() < 0.2 && { dato: elige(['correo', 'clave', 'raro', '']) }), ...(uno() < 0.2 && { intro: true }) }, envia: uno() < 0.4 });
  /** Una guía buena a la que, casi siempre, se le ha estropeado una cosa. */
  const guia = () => {
    const g = { titulo: titulo(), donde: uno() < 0.8 ? 'https://uno.es/x' : cosa(), ...(uno() < 0.3 && { carpeta: uno() < 0.5 ? '/x/y' : cosa() }), ...(uno() < 0.3 && { que: uno() < 0.5 ? 'Para eso' : cosa() }), escenas: varias(entero(0, 2), () => ({ pasos: varias(entero(0, 3), paso) })) }, e = g.escenas[0], p = e?.pasos.at(-1);
    elige([() => {}, () => {}, () => { g.escenas = cosa(); }, () => { if (e) g.escenas[0] = cosa(); }, () => { if (e) e.pasos = cosa(); }, () => { if (p) e.pasos[0] = cosa(); }, () => { if (p) p.paso = cosa(); }, () => { if (p) p.paso.en = cosa(); }, () => { if (p) p.paso.texto = cosa(); }, () => { if (p) p.paso.accion = cosa(); }, () => { if (p) p.paso.dato = cosa(); }, () => { if (p) p.dicho = cosa(); }])(); return g;
  };
  for (const t of [undefined, '', '{', '{"titulo":"A med', 'null', '[]', '5', '"hola"', '{}']) yield ['estropeada', deja(t)];
  for (let i = 0; i < cuantos; i++) { yield ['estropeada', deja(guia())]; if (i % 20 === 0) yield ['diceEstropeadas', varias(entero(0, 4), () => deja(uno() < 0.3 ? '{' : guia()))]; }
  const frase = () => (uno() < 0.1 ? texto(6).toWellFormed() : varias(entero(0, 4), () => elige(PALABRAS)).join(elige([' ', ' ', '  ', ', ', '-'])));
  for (const t of TEXTOS) for (const u of ['', 'la primera', t]) yield ['cual', ['', t.toWellFormed(), 'Mirar'], u.toWellFormed()];
  for (let i = 0; i < cuantos * 4; i++) { const l = varias(entero(0, 5), frase); yield ['cual', l, l.length && uno() < 0.4 ? elige(l).split(' ').slice(0, entero(1, 3)).join(' ').slice(0, entero(1, 20)).toWellFormed() : frase(), uno() < 0.3]; }
}
