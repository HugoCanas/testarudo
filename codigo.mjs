// Leer el código de un proyecto sin salir de su carpeta: lo que comparten el Arreglador y el Examinador.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { basename, dirname, extname, join, resolve, sep } from 'node:path';
import { secretos } from './juzga.mjs';
import { corta } from './pantalla.mjs';

export { secretos };

const TEXTO = new Set(['.ts', '.tsx', '.js', '.jsx', '.mjs', '.css', '.html', '.json', '.svg', '.md', '.java', '.kt', '.kts', '.xml', '.gradle', '.py', '.cs', '.php', '.twig', '.scss', '.yaml', '.yml', '.sql']);
export const SOBRA = /^(node_modules|dist|build|www|vendor|var|coverage|package-lock\.json|doble\.json|\..*)$/; // lo que baja o genera una herramienta
export const CLAVE = /\bAIza[\w-]{30,}/g; // las claves de Google no salen en ningún informe

export const PRUEBA = /\.(test|spec)\.\w+$|(^|\/)(tests?|__tests__|androidTest)\//;

/** Cómo se llama el programa de esa carpeta. Si se llama como su herramienta (ionic, android, backend), lleva delante el de la carpeta de arriba. */
export const nombreDe = (carpeta) => { const n = basename(carpeta).replace(/\.apk$/i, ''); return /^(ionic|android|angular|symfony|backend|frontend|server|servidor|cliente?|client|api|web|app)$/i.test(n) ? `${basename(dirname(carpeta))}-${n}` : n; };

export function codigo(raiz) {
  raiz = resolve(raiz);
  const corto = (r) => r.slice(raiz.length + 1).replaceAll(sep, '/'), numera = (l, i) => l.map((x, k) => `${i + k}│${x}`).join('\n');
  const movil = readdirSync(raiz).some((f) => /^capacitor\.config\./.test(f)) ? ['android', 'ios'].map((d) => join(raiz, d)) : []; // los genera Capacitor
  const busca = (d) => readdirSync(d, { withFileTypes: true }).filter((f) => !SOBRA.test(f.name) && !movil.includes(join(d, f.name))).flatMap((f) => (f.isDirectory() ? busca(join(d, f.name)) : f.isFile() && TEXTO.has(extname(f.name).toLowerCase()) ? [corto(join(d, f.name))] : []));
  const suyo = (archivo = '') => {
    const r = resolve(raiz, archivo), c = corto(r);
    if (!r.startsWith(raiz + sep) || c.split('/').some((x) => SOBRA.test(x)) || !TEXTO.has(extname(r).toLowerCase())) throw new Error(`«${archivo}» no es un archivo del proyecto`);
    return [r, c];
  };
  /** El texto con saltos de línea sencillos, y si en el disco los tiene de Windows. */
  const abre = (r) => { const crudo = readFileSync(r, 'utf8'); return [crudo.replaceAll('\r\n', '\n'), crudo.includes('\r\n')]; };
  return {
    raiz, suyo, abre, numera,
    archivos: () => busca(raiz),
    herramientas: [
      { name: 'busca', description: 'Busca un texto en el código (sin distinguir mayúsculas) y dice en qué archivo y línea está.', inputSchema: { type: 'object', required: ['texto'], properties: { texto: { type: 'string' } } } },
      { name: 'lee', description: 'Enseña un archivo con las líneas numeradas, 250 como mucho cada vez.', inputSchema: { type: 'object', required: ['archivo'], properties: { archivo: { type: 'string', description: 'Su ruta: src/App.tsx' }, desde: { type: 'integer', description: 'Primera línea' }, hasta: { type: 'integer', description: 'Última línea' } } } },
    ],
    async busca({ texto }) {
      const salen = busca(raiz).flatMap((a) => abre(join(raiz, a))[0].split('\n').flatMap((l, i) => (l.toLowerCase().includes(texto.toLowerCase()) ? [`${a}:${i + 1}: ${corta(l.trim(), 200)}`] : [])));
      return { texto: salen.length ? (salen.slice(0, 40).join('\n') + (salen.length > 40 ? `\n… y ${salen.length - 40} más: busca algo más concreto` : '')).replace(CLAVE, 'AIza…') : `«${texto}» no está en el código` };
    },
    async lee({ archivo, desde = 1, hasta = desde + 249 }) {
      const [r, c] = suyo(archivo);
      if (!existsSync(r)) throw new Error(`No existe ${c}`);
      const l = abre(r)[0].split('\n'), fin = Math.min(hasta, desde + 249, l.length);
      return { texto: `${c}, líneas ${desde} a ${fin} de ${l.length}:\n${numera(l.slice(desde - 1, fin), desde)}`.replace(CLAVE, 'AIza…') };
    },
  };
}
