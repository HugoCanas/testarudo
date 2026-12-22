// Compila una app sana, con todos los fallos y con cada fallo por separado, sin escribir nada en su carpeta: node romper.mjs celdas|flujo
import { cpSync } from 'node:fs';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { APPS, FALLOS } from './fallos.mjs';

const app = process.argv[2], root = APPS[app].proyecto, suyos = FALLOS.filter((f) => f.app === app);
process.chdir(root); // Tailwind busca las clases desde aquí
const { build } = await import(pathToFileURL(`${root}/node_modules/vite/dist/node/index.js`));
for (const [carpeta, fallos] of [[`sanas/${app}`, []], [`rotas/${app}`, suyos], ...suyos.map((f) => [`sueltas/${f.id}`, [f]])]) {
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
