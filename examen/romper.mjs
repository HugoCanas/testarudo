// Compila una app sin escribir nada en su carpeta: sana, con cada fallo por separado y con todos los que tocan.
// node romper.mjs trama          y, después del sorteo, solo la que se examina: node romper.mjs trama rotas
import { cpSync } from 'node:fs';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { APPS, FALLOS, PUESTOS } from './fallos.mjs';

const [app, solo = ''] = process.argv.slice(2), root = APPS[app].proyecto, deLaApp = (f) => f.app === app;
process.chdir(root); // Tailwind busca las clases desde aquí
const { build } = await import(pathToFileURL(`${root}/node_modules/vite/dist/node/index.js`));
for (const [carpeta, fallos] of [[`sanas/${app}`, []], [`rotas/${app}`, PUESTOS.filter(deLaApp)], ...FALLOS.filter(deLaApp).map((f) => [`sueltas/${f.id}`, [f]])].filter(([c]) => c.startsWith(solo))) {
  const puestos = new Set();
  await build({
    root, base: './', logLevel: 'warn',
    build: { outDir: fileURLToPath(new URL(carpeta, import.meta.url)), emptyOutDir: true },
    plugins: [{
      name: 'romper', enforce: 'pre',
      transform(codigo, id) {
        for (const { id: cual, cambio: [archivo, bien, mal] } of fallos) {
          if (!id.replaceAll('\\', '/').endsWith(archivo)) continue;
          if (codigo.replaceAll('\r\n', '\n').split(bien).length !== 2) throw new Error(`${cual}: el texto original no está una sola vez`);
          codigo = codigo.replaceAll('\r\n', '\n').replace(bien, () => mal);
          puestos.add(cual);
        }
        return { code: codigo, map: null };
      },
    }],
  });
  if (puestos.size !== fallos.length) throw new Error(`Faltan fallos por poner: ${fallos.map((f) => f.id).filter((x) => !puestos.has(x))}`);
  cpSync(`${root}/.agentes/TAREA.md`, new URL(`${carpeta}/.agentes/TAREA.md`, import.meta.url)); // lo que se pidió: Testarudo lo lee
  console.log(app, carpeta, [...puestos].join(' ') || 'sin fallos');
}
