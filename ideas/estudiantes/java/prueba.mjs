// Prueba de concepto: usa el programa de consola como lo haría una persona torpe, sin IA, y dice dónde se rompe.
import { spawn } from 'node:child_process';
import { delimiter } from 'node:path'; import { fileURLToPath } from 'node:url';
const AQUI = fileURLToPath(new URL('.', import.meta.url));
export function abre(clases, principal) {
  const env = { ...process.env }; delete env.JAVA_TOOL_OPTIONS; delete env._JAVA_OPTIONS;
  const p = spawn('java', ['-Dfile.encoding=UTF-8', '-cp', [`${AQUI}clases`, clases].join(delimiter), 'Manos', principal], { env, stdio: ['pipe', 'pipe', 'inherit'] });
  const cola = [], esperan = []; let resto = '';
  p.stdout.setEncoding('utf8').on('data', (t) => { const l = (resto + t).split('\n'); resto = l.pop(); for (const x of l) { const m = JSON.parse(x); (esperan.shift() ?? ((y) => cola.push(y)))(m); } });
  const otro = (ms) => cola.length ? Promise.resolve(cola.shift()) : new Promise((ok) => { const f = (m) => { clearTimeout(r); ok(m); }, r = setTimeout(() => { esperan.splice(esperan.indexOf(f), 1); ok(null); }, ms); esperan.push(f); });
  const manda = (...o) => p.stdin.write(`${o.join('\t')}\n`);
  /** Todo lo que pasa hasta que el programa pide algo, acaba o se queda dando vueltas. */
  async function hasta(que, ms = 1500) { const l = []; for (;;) { const m = await otro(ms); if (!m) { manda('pila'); const q = await otro(1000); return { l, como: 'colgado', en: q?.pila }; } l.push(m); if (que.some((k) => m[k] !== undefined)) return { l, como: que.find((k) => m[k] !== undefined), ...m }; } }
  return { manda, hasta, otro, cierra: () => p.kill('SIGKILL') };
}
const texto = (l) => l.map((m) => m.sale ?? m.error ?? '').join('');

/** Repite esas entradas desde cero y cuenta cómo acaba. */
export async function usa(clases, principal, entradas) {
  const m = abre(clases, principal), dicho = []; let r = await m.hasta(['espera', 'fin']);
  dicho.push(texto(r.l));
  for (const e of entradas) { if (r.como !== 'espera') break; m.manda('escribe', e); r = await m.hasta(['espera', 'fin']); dicho.push(`⟨${e}⟩\n${texto(r.l)}`); }
  const rompe = r.l.find((x) => x.rompe); m.cierra();
  return { como: rompe ? 'rompe' : r.como, rompe: rompe?.rompe, en: rompe?.en ?? r.en, dicho: dicho.join(''), pide: texto(r.l).split('\n').at(-1) };
}
if (process.argv[2] === 'consola') {
  const t0 = Date.now(), malos = ['hola', '', '-1', '0', '7', '1'], vistos = new Map(), fallos = new Map(); let pasadas = 0;
  // Va por los menús como un explorador: de cada sitio nuevo en el que pide algo, prueba todo lo raro.
  const cola = [[]];
  while (cola.length && pasadas < 260) {
    await Promise.all(cola.splice(0, 6).map(async (camino) => {
      const r = await usa(`${AQUI}consola/out`, 'Main', camino); pasadas++;
      if (r.como === 'rompe') { const k = `${r.rompe.replace(/".*"/, '…')} en ${r.en}`; if (!fallos.has(k) || fallos.get(k).length > camino.length) fallos.set(k, camino); return; }
      if (r.como === 'colgado') { fallos.set(`Se queda dando vueltas en ${r.en}`, camino); return; }
      if (r.como !== 'espera' || camino.length > 7) return;
      const donde = `${r.pide}|${/Guardado/.test(r.dicho)}`; if ((vistos.get(donde) ?? 0) > 1) return; vistos.set(donde, (vistos.get(donde) ?? 0) + 1);
      for (const x of [...malos, ...(/Opcion/.test(r.pide) ? ['2', '3'] : [])]) cola.push([...camino, x]);
    }));
  }
  console.log(`${pasadas} veces usado en ${((Date.now() - t0) / 1000).toFixed(1)} s`);
  for (const [k, c] of fallos) console.log(`✖ ${k}\n    escribiendo: ${c.map((x) => x || '(nada)').join(' ⏎ ')}`);
  console.log('\n--- Y como lo usaría una persona:');
  const r = await usa(`${AQUI}consola/out`, 'Main', ['1', 'Ana', '2', '7', '8', '2', 'Ana', '3', '0']); console.log(r.dicho);
}
