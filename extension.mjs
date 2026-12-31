// La extensión del navegador: guías, avisos de fallos y revisar la página abierta, sin instalar nada más.
// node extension.mjs                → pone al día la carpeta extension/ con los trozos que comparte con el programa
// testarudo extension [CARPETA]     → deja ahí la extensión y dice cómo ponerla en Chrome, Edge o Brave
import { existsSync, readdirSync, readFileSync, realpathSync } from 'node:fs';
import { cp, mkdir, readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { abreFuera, guardaEn } from './ajustes.mjs';
import { ayudas, recoge, sobra } from './dentro.mjs';
import { BASE } from './estilo.mjs';
import { di } from './idioma.mjs';
import { OYE, oyeErrores, sinSuyo } from './oye.mjs';

const AQUI = dirname(fileURLToPath(import.meta.url)), SUYA = join(AQUI, 'extension');
const COMUNES = ['apuntes.mjs', 'casillas.mjs', 'en.mjs', 'enganos.mjs', 'escenas.mjs', 'estilo.mjs', 'frases.mjs', 'hoja.mjs', 'juzga.mjs', 'retoca.mjs']; // los que no necesitan nada de fuera
const HECHO = '// Hecho por extension.mjs con los trozos de Testarudo: no lo cambies aquí.\n';

/** Lo que corre en las pestañas que se graban: oye lo que se hace y avisa de cada cambio, para saber cuándo hacer la foto. */
function oido(oye) {
  if (window.testarudoOido) return; window.testarudoOido = true;
  let graba, t = 0, luego, sobre; const espera = [], dice = (x) => { try { chrome.runtime.sendMessage(x).catch(() => {}); } catch { /* han quitado la extensión con la página abierta */ } }, manda = (x) => { if (graba) dice(x); else if (graba === undefined) espera.push(x); };
  const cambia = (mas) => { const n = Date.now(); clearTimeout(luego); if (n - t > 90) { t = n; manda({ que: 'cambia', t: n, ...mas }); } else luego = setTimeout(() => cambia(mas), 95 - (n - t)); }, ojo = new MutationObserver(() => cambia());
  const l = oye(manda); ojo.observe(document, { subtree: true, childList: true, attributes: true, characterData: true });
  const oyen = [['pointerdown', () => manda({ que: 'baja', t: Date.now() })], ['scroll', () => cambia({ desliza: true })], ['pointerover', () => { clearTimeout(sobre); sobre = setTimeout(cambia, 120); }], ...['load', 'resize', 'input', 'focusin', 'transitionend', 'animationend'].map((e) => [e, () => cambia()]), ['testarudo-mal', (ev) => { try { manda(JSON.parse(ev.detail)); } catch { /* no es nuestro */ } }]];
  for (const [e, f] of oyen) addEventListener(e, f, true);
  const calla = () => { graba = false; espera.length = 0; ojo.disconnect(); clearTimeout(luego); l.calla(); for (const [e, f] of oyen) removeEventListener(e, f, true); delete window.testarudoOido; };
  const n = performance.getEntriesByType('navigation')[0]; chrome.runtime.onMessage.addListener((x) => { if (x.que === 'calla') calla(); });
  chrome.runtime.sendMessage({ que: 'hola', nueva: document.readyState === 'loading', tipo: n?.type, de: document.referrer, url: location.href, titulo: document.title }).then((r) => { if (!r?.graba) return calla(); graba = true; l.sabe(r.mios); for (const x of espera.splice(0)) dice(x); cambia(); }, calla);
}
/** Lo que mira de la página abierta, de una vez. */
async function miraTodo(recoge, enSuLengua) {
  const d = await recoge(), { violations = [] } = await window.axe.run(document, { resultTypes: ['violations'], iframes: false, runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] }).catch(() => ({}));
  const busca = (sel) => { try { const e = document.querySelector(sel); return e ? [window.vistazo.llama(e), window.vistazo.html(e)] : []; } catch { return []; } };
  return { ...d, axe: violations.flatMap((v) => v.nodes.slice(0, 8).map((n) => [{ id: v.id, impact: v.impact, help: enSuLengua?.[v.id] ?? v.help }, { target: n.target, any: n.any.slice(0, 1).map((x) => ({ data: x.data && { contrastRatio: x.data.contrastRatio, expectedContrastRatio: x.data.expectedContrastRatio } })) }, busca(n.target.flat().at(-1))])),
    pesan: performance.getEntriesByType('resource').map((x) => [x.name, x.encodedBodySize]), salta: window.vistazo.salta(), guiones: [...document.scripts].map((s) => s.src).filter((s) => /^https?:/.test(s)), html: document.documentElement.outerHTML.slice(0, 3e6),
    ancho: [document.documentElement, document.body].some((e) => /hidden|clip/.test(getComputedStyle(e).overflowX)) ? 0 : document.documentElement.scrollWidth - document.documentElement.clientWidth };
}
/** Lo que falla dentro, contado al otro lado: el código de la página y el de la extensión no se ven, pero comparten la página. */
const errores = (oyeErrores, sinSuyo) => { if (!window.testarudoErrores) { window.testarudoErrores = true; oyeErrores((x) => dispatchEvent(new CustomEvent('testarudo-mal', { detail: JSON.stringify(x) })), sinSuyo); } };

/** Los archivos que salen de los del programa: { ruta: contenido }. */
export function compartidos() {
  const version = JSON.parse(readFileSync(join(AQUI, 'package.json'), 'utf8')).version, axe = createRequire(import.meta.url), manifiesto = {
    manifest_version: 3, name: 'Testarudo', version, description: '__MSG_dice__', default_locale: 'es', minimum_chrome_version: '123', icons: Object.fromEntries([16, 32, 48, 128].map((n) => [n, `iconos/${n}.png`])),
    action: { default_title: 'Testarudo' }, side_panel: { default_path: 'panel.html' }, background: { service_worker: 'fondo.js' }, // 123: el primero que entiende light-dark(). unlimitedStorage: que el navegador no borre las guías si falta sitio
    permissions: ['sidePanel', 'scripting', 'unlimitedStorage'], optional_host_permissions: ['<all_urls>'] };
  return {
    'manifest.json': `${JSON.stringify(manifiesto, null, 2)}\n`,
    '_locales/es/messages.json': `${JSON.stringify({ dice: { message: 'Haz algo en una web y queda explicado con fotos, cuenta un fallo con sus pasos y revisa la página que estás viendo.' } }, null, 2)}\n`,
    '_locales/en/messages.json': `${JSON.stringify({ dice: { message: 'Turn what you do on a website into a photo guide, report a bug with its steps and check the page you are looking at.' } }, null, 2)}\n`,
    'cara.css': `/* Hecho por extension.mjs con estilo.mjs: no lo cambies aquí. */\n${BASE}\n`,
    'oido.js': `${HECHO}(${oido})(${OYE});\n`, 'errores.js': `${HECHO}(${errores})(${oyeErrores}, ${sinSuyo});\n`,
    'mira.js': `${HECHO}(() => { (${ayudas})(); window.testarudoSobra = ${sobra}; window.testarudoMira = (enSuLengua) => (${miraTodo})(${recoge}, enSuLengua); })();\n`,
    'axe.js': readFileSync(axe.resolve('axe-core/axe.min.js'), 'utf8'), 'axe-es.json': JSON.stringify(Object.fromEntries(Object.entries(JSON.parse(readFileSync(axe.resolve('axe-core/locales/es.json'), 'utf8')).rules).map(([k, x]) => [k, x.help])), null, 1), // solo los nombres: traducir axe entero necesita eval, y en una extensión no se puede
    ...Object.fromEntries(COMUNES.map((f) => [`comun/${f}`, readFileSync(join(AQUI, f), 'utf8')])),
  };
}
/** Pone al día la carpeta de la extensión. */
export async function alDia(destino = SUYA) { for (const [f, t] of Object.entries(compartidos())) { await mkdir(dirname(join(destino, f)), { recursive: true }); await writeFile(join(destino, f), t); } return destino; }

const PASOS = (d) => di`La extensión está en ${d}

Para ponerla en Chrome, Edge o Brave:
1. Abre chrome://extensions (en Edge, edge://extensions).
2. Arriba a la derecha, activa «Modo de desarrollador».
3. Pulsa «Cargar descomprimida» y elige esa carpeta.
4. Pulsa la pieza de puzle, junto a la dirección, y fija Testarudo con la chincheta.

Desde ahí, púlsalo en cualquier web.`;
if (process.argv[1] && existsSync(process.argv[1]) && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) {
  const [donde] = process.argv.slice(2).filter((x) => !x.startsWith('--'));
  if (!donde && existsSync(join(AQUI, '.git'))) console.log(await alDia()); // en el propio proyecto, solo se pone al día
  else { const d = resolve(donde ?? guardaEn('extension')); await cp(SUYA, d, { recursive: true }); console.log(PASOS(d)); if (!donde) abreFuera(d); }
}
