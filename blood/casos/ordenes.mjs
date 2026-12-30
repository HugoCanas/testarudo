// ordenes.mjs contra ordenes/. El idioma se elige al arrancar: para el inglés se abre otro Node.
import { execFileSync } from 'node:child_process';

const SUYO = new URL('../../ordenes.mjs', import.meta.url).href;
export const funciones = {
  todas: (idioma) => JSON.parse(execFileSync(process.execPath, ['--input-type=module', '-e', `import { ORDENES } from ${JSON.stringify(SUYO)}; process.stdout.write(JSON.stringify(ORDENES))`, '--', `--idioma=${idioma}`], { encoding: 'utf8' })),
};

export function* casos() { for (const i of ['es', 'en']) yield ['todas', i]; }
