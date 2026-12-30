// avisame.mjs contra avisame/. Lo que abre páginas no está: aquí van las cuentas, las frases y lo que se decide con una página ya leída.
import * as a from '../../avisame.mjs';
import { TEXTOS } from '../azar.mjs';
import { vida } from './rutinas.mjs';

/** Un texto cortado por la mitad de un emoji, como queda al guardarlo: con � en vez de media letra. */
const bien = (v) => (typeof v === 'string' ? v.toWellFormed() : Array.isArray(v) ? v.map(bien) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, bien(x)])) : v);
export const funciones = { numeroDe: a.numeroDe, precioDe: (h) => bien(a.precioDe(h)), reglaDe: a.reglaDe, deQue: a.deQue, comprueba: async (r, h, mas) => bien(await a.comprueba(r, h, mas)),
  vida: (antes, pasos) => vida('pendientes', 'aviso.json', async ([que, ...x]) => a[que](...x), antes, pasos) };

const FRASES = ['bajen de 50 €', 'baje de 1.299,90 euros', 'cueste menos de 30€', 'cueste 40 € o menos', 'suba de 100 €', 'baje el precio', 'esté más barato', 'vuelva a haber', 'haya stock', 'esté disponible', 'queden entradas', 'haya más de 3 plazas', 'queden menos de 5 huecos', 'baje de 20 grados', 'ponga «Abierto»', 'ponga Abierto', 'pongan la nota', 'ya no ponga Agotado', 'deje de salir "Cerrado"', 'desaparezca el aviso', 'cambie algo', 'haya novedades', 'the price drops below $50', 'it says Open', 'it is back in stock', 'tickets are available', 'there are any seats', 'it no longer says Sold out', 'goes under 1,299.90 USD', 'haya sitio antes del martes', 'cuelguen las notas de historia', 'la web ponga Sí', 'suban de 5.000', 'baje de -3', 'cueste menos que ayer', 'haya hueco para el jueves', 'quede 1 plaza', 'están a la venta', 'restock', 'libra', 'el dólar pase de 1,10', 'haya algo nuevo', 'queden menos de 3 unidades'];
const DE_QUE = ['las zapatillas Nube', 'la entrada de Rosalía', 'el curso de Inglés B1', 'talla 42', 'Judo', '', 'la nota de Ñoño', 'el iPhone 17 Pro'];
const PRECIOS = ['79,00 €', '1.299,90 €', '1,299.90 $', '€ 50', '$1,000', '12 €', '1.000 €', '0,99€', '-5 €', '1 299,00 €', "1'299.90 CHF", '3,5 €/kg', 'Gratis', '', '€', '1.2.3', '12.', '1.500', '1500,000', '٣ €'];
const LINEAS = ['Agotado', 'Sin existencias', 'Inglés B1: quedan 17 plazas', 'Plazas: 3', 'Judo: completo', 'Yoga · Lleno', 'No quedan entradas', 'Añadir a la cesta', 'Envío gratis desde 30 €', '10:42:07', 'Visitas: 1234', 'Abierto de 10 a 20', 'Próximamente', 'Lista de espera', 'Historia: 6,5', 'Temperatura: −3 grados', '20 grados', 'Sold out', 'Cerrado', 'ABIERTO', 'cerrada por obras', 'Unidad 4', 'x'.repeat(170), `${'ñandú '.repeat(30)}😀`];

export function* casos({ elige, entero, uno, texto, varias, letra }, cuantos) {
  const limpio = (t) => t.toWellFormed(), espacios = () => elige(['', ' ', '\u00a0', '\t', '\u202f']), cifras = () => varias(entero(1, 5), () => elige(['1', '23', '000', '456', '7', '50'])).join(elige(['', '.', ',', "'", '’', ' ', '\u00a0']));
  const precio = () => elige([elige(PRECIOS), `${elige(['', '-', '−', '(', ':', ' -', 'a-'])}${espacios()}${cifras()}${elige(['', ',5', '.99', ',000', '.', ',,'])}${espacios()}${elige(['€', '', 'EUR', 'euros'])}`, limpio(texto(5))]);
  const frase = () => { const f = `${elige(DE_QUE)} ${elige(FRASES)}`, r = uno(); return r < 0.6 ? f : r < 0.75 ? f.toUpperCase() : r < 0.9 ? limpio(`${f} ${texto(4)}`) : limpio(`${elige(FRASES).split(' ').slice(entero(0, 2)).join(elige([' ', '  ', '\n']))} ${precio()} ${elige(['plazas', 'grados', '€', '', 'libras'])}`); };
  const linea = () => elige([elige(LINEAS), elige(LINEAS), precio(), `${elige(LINEAS)} ${precio()}`, limpio(texto(8)) || 'x']);
  const hoja = () => { const h = { titulo: 'Tienda', h1: '', lineas: varias(entero(0, uno() < 0.1 ? 90 : 8), linea), precios: varias(entero(0, 3), precio) }; if (uno() < 0.4) h.suyo = elige(['79.00', '1.500', '12,5', '1299.90', 'x', '', precio()]); if (uno() < 0.3) h.queda = uno() < 0.5; const f = uno(); if (f < 0.15) h.foco = null; else if (f < 0.4) h.foco = { lineas: varias(entero(0, 4), linea), precios: varias(entero(0, 2), precio), apagado: uno() < 0.3 }; return h; };
  const NUM = [0, 3, 5, 17, 50, 79, 79.01, 1299.9, -3, 1e6];
  const regla = () => elige([() => a.reglaDe(frase()) ?? { tipo: 'ia' }, () => ({ tipo: 'precio', [elige(['menos', 'mas'])]: elige(NUM) }), () => ({ tipo: 'numero', [elige(['menos', 'mas'])]: elige(NUM), pista: elige(['plazas', 'grados', 'unidades', '', 'visitas', 's', 'EUR']) }), () => ({ tipo: 'hay', ...(uno() < 0.5 && { sitio: true }) }), () => ({ tipo: 'cambia' }), () => ({ tipo: elige(['sale', 'quita']), texto: elige(['abierto', 'AGOTADO', 'plazas', 'no está', limpio(texto(2))]) }), () => ({ tipo: 'ia' }), () => ({ tipo: 'precio', baja: true })])();
  for (const t of [...TEXTOS, ...PRECIOS, ...LINEAS]) { yield ['numeroDe', t]; yield ['reglaDe', t]; yield ['deQue', t, undefined]; yield ['precioDe', { precios: [t] }]; yield ['precioDe', { suyo: t, precios: [] }]; }
  for (const f of FRASES) for (const d of DE_QUE) { yield ['reglaDe', `${d} ${f}`]; yield ['deQue', `${d} ${f}`, a.reglaDe(f)]; }
  for (let i = 0; i < cuantos; i++) {
    yield ['numeroDe', precio()]; yield ['numeroDe', `${letra()}${precio()}`]; yield ['precioDe', { ...(uno() < 0.6 && { suyo: precio() }), precios: varias(entero(0, 3), precio) }];
    const f = frase(); yield ['reglaDe', f]; yield ['deQue', f, a.reglaDe(f)];
    const h = hoja(), base = uno() < 0.6 ? h.lineas.filter(() => uno() < 0.8) : undefined; yield ['comprueba', regla(), h, { ...(base && { base }), ...(uno() < 0.3 && { ruido: ['##:##:##', 'Visitas: #', '#:#:#'] }), ...(uno() < 0.5 && { antes: elige(['Todo sigue igual', '']) }) }];
    if (i % 20 === 0) { const uno1 = (k) => [`a${k}`, uno() < 0.15 ? elige(['{', 'null', '']) : JSON.stringify({ id: `a${k}`, titulo: elige(DE_QUE), hecha: new Date(Date.UTC(2026, 0, entero(1, 300))).toISOString() })]; yield ['vida', Array.from({ length: entero(0, 5) }, (_, k) => uno1(k)), varias(entero(1, 4), () => elige([['pendientes'], ['olvidalo', elige(['a0', 'a1', 'a2', '..', '', 'no'])]]))]; }
  }
}
