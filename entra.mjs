#!/usr/bin/env node
// La puerta de Testarudo: testarudo abre su página; testarudo mi-web.com la revisa; y testarudo ayuda dice todo lo demás.
import { spawn } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { leFaltan } from './actualiza.mjs';
import { AJUSTES } from './ajustes.mjs';
import { di } from './idioma.mjs';
import { ORDENES } from './ordenes.mjs';

const AQUI = dirname(fileURLToPath(import.meta.url)), [que = '', ...resto] = process.argv.slice(2), sin = (t) => t.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
const ayuda = () => {
  const { version } = JSON.parse(readFileSync(join(AQUI, 'package.json'), 'utf8')), l = ORDENES.filter((o) => !o.callada), ancho = Math.max(...l.map((o) => o.como.length)) + 3;
  return `Testarudo ${version}\n\n  ${'testarudo'.padEnd(ancho + 10)}${di`Abre su página, con todo a mano`}\n${l.map((o) => `  testarudo ${o.como.padEnd(ancho)}${o.dice}${o.ia ? ` (${di`necesita una IA`})` : ''}`).join('\n')}\n\n${di`Ejemplo`}: ${di`testarudo mi-web.com`}`;
};
/** Las opciones están en español; quien habla inglés las puede escribir en el suyo. En «haz» cada guía pone las suyas, y ahí solo se cambian las que no chocan. */
const OPCIONES = { language: 'idioma', lang: 'idioma', yes: 'si', always: 'siempre', 'only-open': 'solo-abierto', 'on-github': 'en-github', where: 'donde', send: 'envia', forget: 'olvida', email: 'correo', ai: 'ia', sure: 'seguro', 'no-ai': 'sin-ia', pages: 'paginas', strict: 'exige', open: 'abre', close: 'cierra' };
const enEspanol = (l, archivo) => l.map((x) => { const [, n, v = ''] = /^--([a-z-]+)(=[^]*)?$/.exec(x) ?? [], s = Object.hasOwn(OPCIONES, n) && (archivo !== 'haz.mjs' || ['language', 'lang', 'yes'].includes(n)) && OPCIONES[n]; return s ? `--${s}${v}` : x; });
/** Lo que le falta a esta carpeta para funcionar, dicho para quien ha descargado el ZIP y no sabe qué es un módulo. */
const falla = (archivo) => {
  const l = leFaltan(AQUI, ['entra.mjs', archivo]); if (l.length) return di`A esta carpeta de Testarudo le faltan archivos (${l.slice(0, 3).join(', ')}). Descarga el ZIP otra vez y extráelo entero, sin abrirlo por dentro.`;
  const hay = (de) => { try { const r = createRequire(de); return ['playwright', 'playwright-core/lib/utilsBundle'].every((x) => r.resolve(x)); } catch { return false; } }; if (archivo === 'actualiza.mjs' || hay(import.meta.url) || (existsSync(AJUSTES.navegador) && hay(AJUSTES.navegador))) return undefined;
  return process.platform === 'win32' ? di`Esta carpeta está sin preparar: abre «Instalar Testarudo», que está aquí dentro, y él descarga lo que falta.` : `${di`A esta carpeta le faltan las piezas que usa Testarudo. Escribe esto y vuelve a probar:`}\n\n  cd "${AQUI}"\n  npm ci --omit=dev --ignore-scripts`;
};
/** Llama a la herramienta en su propio programa, con lo que se ha escrito detrás. */
const llama = (archivo, args) => { const mal = falla(archivo); if (mal) { console.log(mal); process.exitCode = 1; return; } spawn(process.execPath, [join(AQUI, archivo), ...enEspanol(args, archivo)], { stdio: 'inherit' }).on('close', (n) => { process.exitCode = n ?? 1; }); };

const orden = ORDENES.find((o) => o.nombres.some((n) => sin(n) === sin(que)));
if (/^(-h|--help|--ayuda|ayuda|help)$/.test(que)) console.log(ayuda());
else if (/^(-v|--version)$/.test(que)) console.log(JSON.parse(readFileSync(join(AQUI, 'package.json'), 'utf8')).version);
else if (orden) llama(orden.archivo, [...(orden.antes ?? []), ...resto]);
else if (!que || que.startsWith('--')) llama('casa.mjs', process.argv.slice(2));
else if (existsSync(que) || /[.:]/.test(que) || /^localhost/.test(que)) llama('vistazo.mjs', process.argv.slice(2)); // una dirección o una carpeta, sin más: lo de siempre
else { console.log(`${di`No sé qué es «${que}».`}\n\n${ayuda()}`); process.exitCode = 1; }
