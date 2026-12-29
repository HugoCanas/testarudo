// Lo que hace Testarudo dentro de GitHub: mira la web, deja el resumen y las fotos y, si se le pide, abre un aviso cuando algo se rompe y lo cierra cuando se arregla.
// Lo llama action.yml. Para ponerlo en un proyecto tuyo: testarudo vigila https://mi-web.com --en-github
import { appendFile, cp, mkdir, rm, writeFile } from 'node:fs/promises';
import { existsSync, realpathSync } from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { di } from './idioma.mjs';
import { claveDe, direccionDe, enDatos, resumen, revisa } from './vistazo.mjs';

const marca = (clave) => `<!-- testarudo:${clave.replace(/-->/g, '')} -->`; // para reconocer el suyo entre los demás
/** Abre el aviso de esa web, lo pone al día o lo cierra. Uno por web: si sigue roto lo mismo, no molesta. Devuelve lo que ha hecho. */
export async function avisa(d, { clave, repo, llave, vez, api = 'https://api.github.com', trae = fetch }) {
  const pide = async (method, ruta, cuerpo) => {
    const r = await trae(`${api}/repos/${repo}/issues${ruta}`, { method, headers: { accept: 'application/vnd.github+json', authorization: `Bearer ${llave}`, 'x-github-api-version': '2022-11-28' }, ...(cuerpo && { body: JSON.stringify(cuerpo) }) });
    if (r.status === 410) throw new Error(di`Este repositorio tiene los issues apagados: se encienden en Settings > General > Features.`);
    if (r.status === 403 || r.status === 404) throw new Error(di`GitHub no me deja abrir avisos. En el archivo hace falta: permissions: issues: write`);
    if (!r.ok) throw new Error(di`GitHub ha contestado ${r.status} al dejar el aviso.`);
    return r.json();
  };
  let suyo; for (let n = 1, l; !suyo && (n === 1 || l.length === 100); n++) { l = await pide('GET', `?state=open&per_page=100&page=${n}`); suyo = l.find((x) => !x.pull_request && x.user?.type === 'Bot' && x.body?.includes(marca(clave))); } // vienen de cien en cien, y el suyo puede ser de los viejos
  if (!d.rotas) { if (!suyo) return 'nada'; await pide('POST', `/${suyo.number}/comments`, { body: `✔ ${di`Ya no hay nada roto.`} ${vez}` }); await pide('PATCH', `/${suyo.number}`, { state: 'closed' }); return 'cierra'; }
  const title = `${d.nombre}: ${d.titulo}`, body = `${marca(clave)}\n${resumen(d)}\n${di`Las fotos están en`} ${vez} (Artifacts).`;
  if (!suyo) { await pide('POST', '', { title, body }); return 'abre'; }
  await pide('PATCH', `/${suyo.number}`, { title, body });
  const nuevo = d.avisos.filter((a) => a.roto && a.sitios.some((x) => x.nuevo)); if (!nuevo.length) return 'igual';
  await pide('POST', `/${suyo.number}/comments`, { body: `${di`Se ha roto algo más:`}\n\n${nuevo.map((a) => `- ${a.que}`).join('\n')}\n\n${vez}` }); return 'añade';
}

/** GitHub toma por orden suya la línea que empieza por «::» y lo que lleva «##[», y ahí puede salir lo que pone una web: que no lo parezca. */
const sinOrdenes = (t) => String(t).replace(/^([\s\x85]*):(?=:)/gm, '$1: ').replaceAll('##[', '## ['), llano = (t) => String(t).replace(/\s*[\r\n]+\s*/g, ' ');
/** Mira la web y deja todo donde GitHub lo busca. `memoria` guarda lo de la última vez, que es lo que se conserva de un día para otro. */
export async function accion(e = process.env, { mira = revisa, trae, espera = 30000, dice: escribe = console.log } = {}) {
  const dice = (t) => escribe(sinOrdenes(t));
  const web = existsSync(e.WEB ?? '') ? resolve(e.WEB) : direccionDe(e.WEB); if (!web) throw new Error(di`No encuentro ${e.WEB || '«web»'}. Pon la dirección de una web (mi-web.com) o la carpeta de un proyecto.`);
  const clave = claveDe(web), raiz = join(e.RUNNER_TEMP, 'testarudo'), memoria = join(e.RUNNER_TEMP, 'testarudo-antes'), carpetas = join(raiz, 'vistazos'), sale = (k, v) => (e.GITHUB_OUTPUT ? appendFile(e.GITHUB_OUTPUT, `${k}=${v}\n`) : undefined);
  await mkdir(carpetas, { recursive: true }); if (existsSync(memoria)) await cp(memoria, carpetas, { recursive: true });
  const una = () => mira(web, { carpetas, pulsa: e.PRESS === 'true', tope: Number(e.PAGES) || undefined, avisa: dice }); let d, destino;
  try { destino = (await una().catch(async (x) => { if (!x.portada) throw x; dice(x.message); await new Promise((ok) => setTimeout(ok, espera)); return una(); })).destino; d = await enDatos(destino); } // de madrugada puede estar apagada un momento
  catch (x) { if (!x.portada) throw x; d = { nombre: clave, titulo: di`No se puede abrir`, rotas: 1, avisos: [{ que: x.message, porque: '', arreglo: '', roto: true, sitios: [] }] }; }
  if (destino) { await rm(memoria, { recursive: true, force: true }); await mkdir(join(memoria, basename(destino)), { recursive: true }); await cp(join(destino, 'vistazo.json'), join(memoria, basename(destino), 'vistazo.json')); await sale('folder', destino); }
  await sale('broken', d.rotas); await sale('name', clave.replace(/[^\w.-]/g, '-')); if (e.GITHUB_STEP_SUMMARY) await appendFile(e.GITHUB_STEP_SUMMARY, resumen(d));
  dice(`\n${d.nombre}: ${d.titulo}`); for (const a of d.avisos) dice(`${a.roto ? '✘' : '·'} ${llano(a.que)}${a.sitios.slice(0, 5).map((x) => `\n    ${llano([x.quien, x.dice].filter(Boolean).join(': ') || x.pagina)}`).join('')}`);
  if (e.ISSUE === 'true') dice({ nada: '', abre: di`He abierto un aviso en el repositorio.`, igual: di`El aviso que había sigue igual.`, 'añade': di`He añadido lo nuevo al aviso que había.`, cierra: di`He cerrado el aviso: ya está arreglado.` }[await avisa(d, { clave, repo: e.GITHUB_REPOSITORY, llave: e.GITHUB_TOKEN, api: e.GITHUB_API_URL, vez: `${e.GITHUB_SERVER_URL}/${e.GITHUB_REPOSITORY}/actions/runs/${e.GITHUB_RUN_ID}`, trae })]);
  return d;
}

const FLUJO = (paquete, web, idioma) => `# ${di`Hecho por Testarudo: cada mañana mira tu web y, si algo se rompe, abre un aviso aquí, en Issues, y GitHub te manda un correo. Cuando se arregla, lo cierra.`}
name: Testarudo
on:
  schedule:
    - cron: '23 6 * * *'
  workflow_dispatch:
permissions:
  contents: read
  issues: write
jobs:
  mira:
    runs-on: ubuntu-24.04
    timeout-minutes: 20
    steps:
      - uses: ${paquete}
        with:
          web: ${web}
          issue: true
          fail: false
          language: ${idioma}
`;
/** De «github:quien/que#rama» a como se pide en un flujo de GitHub. */
export const comoAccion = (desde) => { const [, repo, rama = 'master'] = /^github:([^#]+)(?:#(.+))?$/.exec(desde); return `${repo}@${rama}`; };
/** Deja en ese proyecto lo que hace falta para que GitHub mire esa web cada mañana, gratis y con el ordenador apagado. Devuelve el archivo. */
export async function cadaDia(web, { repo = process.cwd(), desde, idioma }) {
  if (!existsSync(join(repo, '.git'))) throw new Error(di`Esto se hace desde la carpeta de un proyecto que esté en GitHub`);
  const f = join(repo, '.github', 'workflows', 'testarudo-web.yml'); await mkdir(dirname(f), { recursive: true }); await writeFile(f, FLUJO(comoAccion(desde), JSON.stringify(web), idioma)); return f;
}

if (process.argv[1] && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) await accion().catch((e) => { console.log(`::error::${llano(e.message)}`); process.exitCode = 1; });
