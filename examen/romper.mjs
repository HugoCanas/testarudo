// Compila una app dos veces, sana y con los fallos puestos, sin escribir nada en su carpeta: node romper.mjs celdas|flujo
import { pathToFileURL, fileURLToPath } from 'node:url';
import { APPS, FALLOS } from './fallos.mjs';

const app = process.argv[2], root = APPS[app].proyecto, suyos = FALLOS.filter((f) => f.app === app);
process.chdir(root); // Tailwind busca las clases desde aquí
const { build } = await import(pathToFileURL(`${root}/node_modules/vite/dist/node/index.js`));
for (const [carpeta, fallos] of [['sanas', []], ['rotas', suyos]]) {
  const puestos = new Set();
  await build({
    root, base: './', logLevel: 'warn',
    build: { outDir: fileURLToPath(new URL(`${carpeta}/${app}`, import.meta.url)), emptyOutDir: true },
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
  console.log(app, carpeta, [...puestos].join(' ') || 'sin fallos');
}
