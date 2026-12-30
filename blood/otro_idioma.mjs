// Llamar a las funciones de un módulo de Testarudo en otro idioma. El idioma se elige una vez, al arrancar: por eso van en un hilo aparte, arrancado con --idioma=.
import { isMainThread, parentPort, Worker, workerData } from 'node:worker_threads';

/** Las funciones que exporta un archivo de casos como `suyas`, en ese idioma. Dan promesas. */
export function enIdioma(idioma, casos) {
  if (!isMainThread) return () => { throw new Error('ya estamos en el otro hilo'); };
  let hilo; const esperan = new Map(); let n = 0;
  const abre = () => {
    hilo = new Worker(new URL(import.meta.url), { workerData: { casos }, argv: [`--idioma=${idioma}`] });
    hilo.on('message', ({ id, r, fallo }) => { const { bien, mal } = esperan.get(id); esperan.delete(id); if (!esperan.size) hilo.unref(); if (fallo !== undefined) mal(new Error(fallo)); else bien(r); });
    hilo.on('error', (e) => { for (const { mal } of esperan.values()) mal(e); });
  };
  return (f, ...args) => new Promise((bien, mal) => { if (!hilo) abre(); esperan.set(++n, { bien, mal }); hilo.ref(); hilo.postMessage({ id: n, f, args }); });
}

if (!isMainThread && workerData?.casos) (async () => { // suelto se quedaría esperando: el archivo de casos carga también este
  const { suyas } = await import(workerData.casos);
  parentPort.on('message', async ({ id, f, args }) => { try { parentPort.postMessage({ id, r: await suyas[f](...args) }); } catch (e) { parentPort.postMessage({ id, fallo: e.message }); } });
})();
