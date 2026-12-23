// Qué fallo puesto enseña cada aviso, sin IA: repite sus pasos en la copia sana y en las que tienen un solo fallo, y mira dónde acaba distinto.
// node juez.mjs celdas ../sesiones/X/fallos.json
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { sirve } from '../testarudo.mjs';
import { dicho, pasada } from '../manos-web.mjs';
import { huella } from '../pantalla.mjs';
import { PUESTOS } from './fallos.mjs';

const [app, archivo] = process.argv.slice(2), suyos = PUESTOS.filter((f) => f.app === app), avisos = JSON.parse(await readFile(archivo, 'utf8'));
const copias = Object.fromEntries(await Promise.all([['sana', `sanas/${app}`], ['rota', `rotas/${app}`], ...suyos.map((f) => [f.id, `sueltas/${f.id}`])].map(async ([id, carpeta]) => {
  const s = await sirve(fileURLToPath(new URL(carpeta, import.meta.url)));
  return [id, `http://127.0.0.1:${s.address().port}/`];
})));
const cola = avisos.flatMap((f, i) => Object.keys(copias).map((id) => [i, id])), sale = avisos.map(() => ({}));
await Promise.all(Array.from({ length: 8 }, async () => { for (let x; (x = cola.shift());) sale[x[0]][x[1]] = await pasada(copias[x[1]], avisos[x[0]].pasos, { solos: new Set() }); }));
const cuenta = (r) => { const h = r.hechos.at(-1); return ((h.error ?? [...h.cambios, ...h.sucesos, h.leido ?? ''].join(' | ').trim()) || 'no cambia nada').slice(0, 260); };
avisos.forEach((f, i) => {
  const { sana, rota, ...sueltas } = sale[i], son = Object.keys(sueltas).filter((id) => huella(sueltas[id]) !== huella(sana));
  console.log(`\n${i + 1}. ${f.titulo}\n   esperado: ${f.esperado}\n   obtenido: ${f.obtenido}\n   ${f.pasos.length} pasos; último: ${dicho(f.pasos.at(-1))}\n   rota: ${cuenta(rota)}\n   sana: ${huella(sana) === huella(rota) ? 'IGUAL que la rota' : cuenta(sana)}\n   => ${son.length ? `enseña ${son.join(', ')}` : 'ninguno de los puestos'}`);
});
process.exit();
