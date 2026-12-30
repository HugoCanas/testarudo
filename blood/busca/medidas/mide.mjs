// Mide cuántas veces sale primero el documento que contesta, contra buscar las palabras a pelo.
//   blood build testarudo.busca.main -o salida/busca && node busca/medidas/mide.mjs [--fallos]
// La mitad de las preguntas (las impares) se guardan aparte: de esas solo se dice el número, nunca cuáles fallan.
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync, realpathSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { DOCS } from './documentos.mjs';
import { PREGUNTAS, NO_ESTAN, APARTE } from './preguntas.mjs';
import { archivo } from './archivos.mjs';

const programa = path.resolve(import.meta.dirname, '../../salida', process.platform === 'win32' ? 'busca.exe' : 'busca');
const raiz = realpathSync(mkdtempSync(path.join(tmpdir(), 'busca-mide-'))), docs = path.join(raiz, 'docs');
const env = { ...process.env, BUSCA_CARPETA: path.join(raiz, 'indice'), TESTARUDO_IDIOMA: 'es' };
const textos = new Map();
for (const [nombre, t] of Object.entries(DOCS)) {
  const [ruta, datos] = archivo(nombre, t), f = path.join(docs, ruta);
  mkdirSync(path.dirname(f), { recursive: true }); writeFileSync(f, datos); textos.set(ruta, `${ruta}\n${t}`.toLowerCase());
}
/** Como haría alguien con grep: las palabras de más de tres letras, tal cual, y primero el que tenga más de ellas. Ve el texto de todos los formatos, que ya es darle ventaja. */
function aPelo(pregunta) {
  const p = [...new Set(pregunta.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [])].filter((w) => w.length > 3);
  return [...textos].map(([ruta, t]) => { const n = p.map((w) => t.split(w).length - 1); return [ruta, n.filter(Boolean).length * 1000 + n.reduce((a, b) => a + b, 0)]; })
    .filter(([, n]) => n).sort((a, b) => b[1] - a[1]).map(([r]) => r);
}
const pregunta = (q) => JSON.parse(spawnSync(programa, ['--json', '--', q], { env, encoding: 'utf8' }).stdout);
const plano = (s) => s.toLowerCase().normalize('NFD').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
try {
  execFileSync(programa, ['añade', docs], { env });
  const cuenta = () => ({ n: 0, uno: 0, tres: 0, frase: 0, dos: 0, perdida: 0, aparte: 0, peloUno: 0, peloTres: 0 }), mitad = [cuenta(), cuenta()];
  PREGUNTAS.forEach(([q, donde, trozo], i) => {
    const m = mitad[+APARTE(i)], vale = [donde].flat().map((d) => d.replace(/^(win|utf16|b64):/, '')), r = pregunta(q), salen = r.documentos.map((d) => path.relative(docs, d.archivo).replaceAll('\\', '/'));
    const pelo = aPelo(q), k = salen.findIndex((s) => vale.includes(s)), dice = (c) => k === 0 && plano(c ?? '').includes(plano(trozo)), frase = dice(r.documentos[0]?.cita), dos = frase || dice(r.documentos[0]?.otra_cita);
    m.n++; m.uno += k === 0; m.tres += k >= 0 && k < 3; m.frase += frase; m.dos += dos; m.perdida += !r.encontrado && !r.parecido; m.aparte += r.parecido; m.peloUno += vale.includes(pelo[0]); m.peloTres += pelo.slice(0, 3).some((s) => vale.includes(s));
    if (process.argv.includes('--fallos') && !APARTE(i) && !(dos && r.encontrado)) console.log(`${r.encontrado ? '' : 'NO DICE '}${k + 1}º ${q}\n    se quería ${vale[0]}: ${trozo}\n    y sale ${salen[0]}: ${r.documentos[0]?.cita.slice(0, 140)}`);
  });
  const p = (a, n) => `${a}/${n} (${Math.round(100 * a / n)} %)`;
  for (const [i, que] of [[0, 'Con las que se ha ajustado'], [1, 'Con las guardadas aparte']]) {
    const m = mitad[i];
    console.log(`${que}: el documento, primero ${p(m.uno, m.n)}, entre los tres ${p(m.tres, m.n)}; la frase que contesta, la primera ${p(m.frase, m.n)}, una de las dos ${p(m.dos, m.n)}; dice que no está y sí está: ${m.perdida}, y lo enseña aparte, con palabras que se parecen: ${m.aparte}`);
    console.log(`   Con las palabras a pelo: primero ${p(m.peloUno, m.n)}, entre los tres ${p(m.peloTres, m.n)}`);
  }
  const mal = [0, 0], van = [0, 0];
  NO_ESTAN.forEach((q, i) => { const a = +APARTE(i), r = pregunta(q); van[a]++; if (r.encontrado) { mal[a]++; if (!a && process.argv.includes('--fallos')) console.log(`  DICE QUE SÍ: ${q} → ${r.documentos[0].cita.slice(0, 120)}`); } });
  console.log(`De lo que no está en ninguno, lo reconoce: ajuste ${p(van[0] - mal[0], van[0])}, aparte ${p(van[1] - mal[1], van[1])}`);
} finally { rmSync(raiz, { recursive: true, force: true }); }
