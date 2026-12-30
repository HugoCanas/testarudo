// El vigilante: repite él solo lo que se enseñó una vez, y avisa si ya no sale igual. Se para antes de comprar, enviar o borrar nada.
// Si lo que ha cambiado es un botón, busca cuál hace ahora lo mismo (con la IA del ordenador, si la hay), lo comprueba llegando hasta el final y pone la guía al día.
// node repite.mjs CARPETA-DE-LA-GUIA [--al-dia: vuelve a hacer las fotos] [--sin-tocar: que solo avise] [--como-antes: deshace el último arreglo] [--ventana: para verlo]
import { existsSync, readdirSync, readFileSync, realpathSync, statSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { cadaDia } from './accion.mjs';
import { aparte, guardaEn, hoy, lanza, tira } from './ajustes.mjs';
import { guiasApuntadas } from './cuentas.mjs';
import { porQueNoAbre } from './direcciones.mjs';
import { frasea, grabadora, redacta, TUYO } from './ensena.mjs';
import { suenaA } from './escenas.mjs';
import { guardaGuia } from './guia.mjs';
import { buscaIA } from './ia.mjs';
import { di, IDIOMA, LENGUA, LENGUA_WEB } from './idioma.mjs';
import { ACCIONES, aria, busca, porque, prepara } from './manos-web.mjs';
import { llamado, sinCifras } from './pantalla.mjs';
import { pasosDe } from './paradas.mjs';
import { DE_PRUEBA } from './prueba.mjs';
import { arregla, comoAntes, controles, loHecho, remedio, saca } from './remienda.mjs';
import { direccionDe, revisa } from './vistazo.mjs';

export const pausa = (ms) => new Promise((ok) => { setTimeout(ok, ms); });
const PIXEL = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');

/** Encuentra lo que toca ese paso, aunque tarde en salir. Si ya no se llama igual pero sigue en su sitio, vale, y se dice. */
export async function halla(p, paso, tope = 8000) {
  const f = (paso.marco && p.frames().find((x) => x.url().startsWith(paso.marco))) || p, fin = Date.now() + tope; let mal;
  const seVe = async (l) => { if (await l.isVisible().catch(() => false)) return true; await l.evaluate((e) => { for (let x = e.parentElement; x; x = x.parentElement) if (x.checkVisibility()) return void x.setAttribute('data-testarudo-encima', ''); }).catch(() => {}); await f.locator('[data-testarudo-encima]').first().hover({ timeout: 1000 }).catch(() => {}); await f.locator('[data-testarudo-encima]').evaluateAll((l) => l.forEach((e) => e.removeAttribute('data-testarudo-encima'))).catch(() => {}); return l.isVisible().catch(() => false); }; // un menú que se abre al pasar el ratón
  for (let i = 0; Date.now() < fin; i++) {
    if (paso.en) try { const [l] = await busca(f, paso.en, await aria(f)); if (await seVe(l)) return { l }; const letrero = (await l.evaluateHandle((e) => e.labels?.[0] ?? null, undefined, { timeout: 500 }).catch(() => null))?.asElement(); if (await letrero?.isVisible()) return { l: letrero }; /* una casilla dibujada a mano: se pulsa su letrero */ mal = new Error(di`está, pero no se ve`); } catch (e) { mal = e; }
    const l = paso.sel && f.locator(paso.sel); // por su sitio: enseguida si se llama igual y solo está escondido, y al cabo de un rato si ha cambiado de nombre
    if (l && await l.count().catch(() => 0) === 1) {
      const ahora = await l.evaluate((e) => `"${(e.innerText || e.textContent || e.ariaLabel || e.placeholder || '').replace(/\s+/g, ' ').trim().slice(0, 80)}"`).catch(() => ''), igual = !paso.en || (ahora.length > 2 && paso.en.includes(ahora.slice(1, -1)));
      if ((igual || i > 4 || Date.now() > fin - 700) && (await seVe(l))) return { l, ...(!igual && { ahora }) };
    }
    await pausa(300);
  }
  throw mal ?? new Error(di`ya no está`);
}

const valor = (paso, datos) => {
  if (!paso.dato) return paso.texto ?? '';
  const v = datos[`TESTARUDO_${paso.dato.toUpperCase()}`] ?? DE_PRUEBA[paso.dato];
  if (v === undefined) throw new Error(di`hace falta ${TUYO[paso.dato] ?? di`ese dato`}. Se le da en la variable ${`TESTARUDO_${paso.dato.toUpperCase()}`}`);
  return v;
};
async function haz(p, l, paso, datos) {
  const x = { ...paso, texto: valor(paso, datos) };
  if (paso.accion === 've') return p.goto(paso.texto, { waitUntil: 'domcontentloaded' });
  if (paso.accion === 'atras') return p.goBack({ waitUntil: 'domcontentloaded' });
  if (paso.accion === 'recarga') return p.reload({ waitUntil: 'domcontentloaded' });
  if (paso.accion === 'sube' && paso.ruta) return l.setInputFiles(paso.ruta);
  if (paso.accion === 'sube') return l.setInputFiles((paso.archivo || 'prueba.txt').split(', ').map((name) => ({ name, mimeType: /\.(png|jpe?g|webp|gif)$/i.test(name) ? 'image/png' : 'text/plain', buffer: /\.(png|jpe?g|webp|gif)$/i.test(name) ? PIXEL : Buffer.from('Prueba') })));
  if (paso.accion === 'escribe' && paso.hasta) return l.fill(x.texto);
  if (paso.accion === 'elige') { // por su sitio en la lista: su texto puede llevar espacios raros
    const hay = await l.evaluate((e) => [...e.options].map((o) => o.label.replace(/\s+/g, ' ').trim())), cuales = hay.includes(x.texto) ? [x.texto] : x.texto.split(', '), falta = cuales.find((t) => !hay.includes(t)); // «Rojo, Verde» son dos, pero «Martes 12, 12:40» puede ser una sola
    if (falta !== undefined) throw new Error(di`ya no se puede elegir «${falta}»`);
    return l.selectOption(cuales.map((t) => ({ index: hay.indexOf(t) })));
  }
  if (paso.accion === 'arrastra') return l.dragTo((await halla(p, { en: paso.a, sel: paso.aSel })).l);
  if (paso.accion === 'pulsa') x.texto = '';
  for (let i = 0; i < (paso.veces ?? 1); i++) await ACCIONES[paso.accion](p, l, x);
  if (paso.intro) await p.keyboard.press('Enter');
  return undefined;
}

/**
 * Da esos pasos en ese navegador, uno a uno, buscando cada cosa por su nombre. En el que diga `para` se queda, sin darlo: para seguir luego, `desde` ese paso y `en` esa pestaña. `oido` es la grabadora, si se están haciendo fotos.
 * `antes` de cada paso se puede decir otra cosa: { salta: a qué paso ir } o { paso: con qué cambiarlo }. Si `tras` darlo dice que sí, se queda en él. Y `contesta` responde a lo que pregunte la web en una ventanita.
 * Devuelve { p, parado, mal }: la pestaña en la que acaba, en qué paso se ha parado a propósito y, si uno no se ha podido dar, cuál y por qué. A `cambia` le cuenta cómo se llama ahora lo que ya no se llama igual.
 */
const CON_OJO = new WeakSet();
export async function anda(ctx, casa, pasos, { datos = process.env, tope, oido, para = () => false, cambia = () => {}, cada = () => {}, antes: mira = () => {}, tras = () => false, contesta = (d) => d.accept(), calma = 60, desde = 0, en } = {}) {
  const hojas = [], ojo = (p) => { hojas.push(p); p.setDefaultTimeout(5000); if (!CON_OJO.has(p)) { CON_OJO.add(p); p.on('dialog', (d) => Promise.resolve(contesta(d)).catch(() => {})); } p.on('close', () => hojas.splice(hojas.indexOf(p), 1)); };
  ctx.on('page', ojo); let p = en; if (en) for (const x of ctx.pages()) ojo(x); else { p = await ctx.newPage(); await oido?.engancha(p); }
  if (!en) try { const r = await p.goto(casa, { waitUntil: 'domcontentloaded', timeout: 30000 }); if (r?.status() >= 400) return { p, noAbre: di`La web contesta con un error ${r.status()}` }; }
  catch (e) { return { p, noAbre: di`No se puede abrir ${casa}: ${porQueNoAbre(e)}` }; }
  for (let i = desde; i < pasos.length; i++) try {
    const otro = await mira(p, i); if (otro?.salta !== undefined) { i = otro.salta - 1; p = hojas.at(-1) ?? p; continue; } const paso = otro?.paso ?? pasos[i];
    const { l, ahora } = ['ve', 'atras', 'recarga', 'tecla'].includes(paso.accion) ? {} : await halla(p, paso, otro?.tope ?? tope), antes = frasea(paso), luego = ahora && frasea({ ...paso, en: ahora, letrero: undefined }); if (ahora && antes !== luego) cambia({ paso: i + 1, antes, ahora: luego });
    await cada(p, i, l);
    if (para(i)) { if (l && !(await l.isEnabled())) throw new Error(di`está desactivado`); if (oido && l) { await l.evaluate((e) => window.testarudoOye.toca(e)); await pausa(400); } return { p, parado: i }; }
    const habia = hojas.length; await haz(p, l, paso, datos);
    if (paso.pestana) for (let k = 0; k < 40 && hojas.length === habia; k++) await pausa(100);
    p = hojas.at(-1) ?? p; await p.waitForLoadState('domcontentloaded').catch(() => {}); await pausa(oido ? 350 : calma);
    if (await tras(p, i)) return { p, parado: i };
  } catch (e) { return { p, mal: { i, porque: porque(e, di) } }; }
  return { p };
}

/** Dónde está la web de esa guía: en su dirección o, si es de una carpeta de este ordenador, en una copia que se sirve desde aquí. */
export async function sitioDe(g, donde) {
  if (g.programas) throw new Error(di`Esta guía es de un programa de Windows, y esos todavía no los repito.`);
  if (donde ?? g.donde) return { casa: donde ?? g.donde, async cierra() {} };
  if (!g.carpeta || !existsSync(g.carpeta)) throw new Error(di`Esta guía es de una web de tu ordenador: di dónde está con --donde=http://localhost:5173`);
  const copia = aparte('repite'); try { const aqui = await prepara(g.carpeta, copia); return { casa: aqui.donde, async cierra() { aqui.cierra(); await tira(copia); } }; } catch (e) { await tira(copia); throw e; }
}

/**
 * Repite la guía de esa carpeta. Con `alDia` vuelve a hacer las fotos y la pinta de nuevo, con los textos que se hubieran retocado.
 * Con `cura`, si algo ya no está busca qué hace ahora lo mismo y sigue. Lo da por bueno solo si con eso llega hasta el final, y entonces pone la guía al día (con `toca`; si no, lo dice y ya está).
 * Devuelve { bien, dice, paso, cambiados, curados, hasta }: en qué paso se ha quedado, qué botones se llaman ahora de otra manera, qué ha tenido que cambiar y si se ha parado antes de enviar algo.
 */
export async function repite(carpeta, { alDia, cura, toca = !process.env.CI, ia = buscaIA, ...mas } = {}) {
  if (!cura) return unaVez(carpeta, { ...mas, alDia });
  const no = new Map(), probados = []; let r, primero;
  for (let vez = 0; vez < 3; vez++) { // si con lo que ha elegido no llega, se empieza otra vez sin ello
    r = await unaVez(carpeta, { ...mas, no, ia: ia = typeof ia === 'function' ? aLaPrimera(ia) : ia, cura }); primero ??= r.antes ?? r; const u = r.curas?.at(-1); if (r.bien || !u) break;
    probados.push(u.cambia ?? u.abre); no.set(u.i, [...(no.get(u.i) ?? []), probados.at(-1)]);
  }
  if (!r.bien) return { ...primero, ...(probados.length && { dice: `${primero.dice}. ${di`He probado con ${new Intl.ListFormat(LENGUA).format([...new Set(probados)].map((x) => llamado(x)))}, y no es lo mismo`}` }) };
  const { curas = [], antes: _, ...x } = r; if (!curas.length && !(toca && (alDia || r.cambiados.length))) return x;
  if (!toca) return { ...x, dice: di`La web ha cambiado: he llegado hasta el final, pero no con los mismos botones` };
  if (curas.length) { const m = new Map(); for (const c of curas) m.set(c.i, { ...m.get(c.i), ...(c.cambia && { ahora: c.cambia, sel: c.sel }), ...(c.antes && { antes: c.antes }) }); await arregla(carpeta, m); }
  const nueva = await unaVez(carpeta, { ...mas, alDia: true }).catch((e) => ({ dice: e.message })); // y las fotos, que serán otras
  if (!nueva.bien) { if (curas.length) await comoAntes(carpeta); return { ...x, dice: `${x.dice}. ${di`No he tocado la guía: al hacer las fotos otra vez, ${nueva.dice}`}` }; }
  return { ...x, dice: curas.length ? di`La web ha cambiado y he arreglado la guía: llega hasta el final, con las fotos de ahora` : x.dice };
}
/** Se busca la IA solo si hace falta, y una vez. */
const aLaPrimera = (f) => { let ya; return () => (ya ??= Promise.resolve(f()).catch(() => undefined)); };

async function unaVez(carpeta, { alDia, ventana, datos = process.env, donde, avisa = () => {}, tope, cura, no = new Map(), ia } = {}) {
  const g = JSON.parse(await readFile(join(carpeta, 'guia.json'), 'utf8')), todos = g.escenas.flatMap((e) => e.pasos), t0 = Date.now(), errores = [], cambiados = [], curas = [], curados = [], sitio = await sitioDe(g, donde), { casa } = sitio; let nav, atasco;
  const { l, paran } = pasosDe(g), paradas = new Set([...paran].map((i) => l[i].n)), para = (i) => !!todos[i].para || paradas.has(i) || curas.some((c) => c.i === i && c.cambia && suenaA(c.cambia)); // lo que se escribe y se manda con Intro cuenta entero: ni se escribe
  try {
    nav = await lanza({ headless: !ventana });
    const ctx = await nav.newContext({ viewport: { width: 1280, height: 800 }, locale: LENGUA_WEB }); ctx.on('page', (x) => x.on('pageerror', (e) => errores.push(e.message.split('\n')[0])));
    const pasos = todos.map((x) => x.paso), oido = alDia && (await grabadora(ctx, { fiate: true, avisa })), ops = { datos, tope, oido, para, cambia: (x) => cambiados.push(x) }; let { p, parado, mal, noAbre } = await anda(ctx, casa, pasos, ops);
    for (let vez = 0; cura && mal && vez < 8 && curas.length < 4; vez++) {
      let { i } = mal; const marco = () => (pasos[i].marco && p.frames().find((f) => f.url().startsWith(pasos[i].marco))) || p, hay = await controles(marco()), queda = JSON.stringify([p.url(), hay.map((x) => x.en)]), u = curas.at(-1), noEra = (c) => no.set(c.i, [...(no.get(c.i) ?? []), c.cambia ?? c.abre]);
      if (u?.queda === queda && i > u.i) { curas.pop(); curados.pop(); noEra(u); i = u.i; pasos[i] = todos[i].paso; } // no ha hecho nada: no era ese
      const x = await remedio({ titulo: g.titulo, pasos: todos.map((t, k) => ({ ...t, paso: pasos[k] })), i, hay, ia: await (typeof ia === 'function' ? ia() : ia), no: [...(no.get(i) ?? []), ...curas.filter((c) => c.i === i).map((c) => c.cambia ?? c.abre)], avisa }); if (!x) break;
      atasco ??= await cuenta({ bien: false, paso: i + 1, dice: di`Se queda en el paso ${i + 1}, «${todos[i].dicho}»: ${mal.porque}` }); avisa(di`Pruebo con ${llamado(x.cambia ?? x.abre)}`);
      const antes = await saca(marco(), x); if (antes === false) { noEra({ i, ...x }); continue; } curas.push({ i, ...x, antes, queda }); curados.push(loHecho(i, todos[i].dicho, todos[i].paso, x, antes));
      if (x.cambia) pasos[i] = { ...pasos[i], en: x.cambia, sel: x.sel, letrero: undefined }; ({ p, parado, mal, noAbre } = await anda(ctx, casa, pasos, { ...ops, desde: i, en: ctx.pages().at(-1) }));
    }
    async function cuenta(mas) { const foto = await p.screenshot({ type: 'jpeg', quality: 85 }).catch(() => undefined); return { titulo: g.titulo, ...mas, foto, cambiados, ...(cura && { curas, curados, antes: atasco }), errores: [...new Set(errores)].slice(0, 5), segundos: Math.round((Date.now() - t0) / 100) / 10 }; }
    if (noAbre) return await cuenta({ bien: false, dice: noAbre });
    if (mal) return await cuenta({ bien: false, paso: mal.i + 1, dice: di`Se queda en el paso ${mal.i + 1}, «${todos[mal.i].dicho}»: ${mal.porque}` });
    if (oido) await alDiaDe(carpeta, g, await oido.fin(), parado);
    if (parado !== undefined) return await cuenta({ bien: true, hasta: parado + 1, dice: cambiados.length ? di`Sigue funcionando, pero hay cosas que ya no se llaman igual` : di`Sigue funcionando. Me he parado antes de «${todos[parado].dicho}», para no hacerlo de verdad` });
    const quiere = (g.final.titulares ?? []).map(sinCifras), lee = () => p.evaluate(() => [...document.querySelectorAll('h1,h2,h3,[role=alert],[role=status],[role=heading]')].map((e) => e.innerText.replace(/\s+/g, ' ').trim()).filter(Boolean)).catch(() => []);
    let l = await lee(); for (let i = 0; i < 20 && quiere.length && !l.some((t) => quiere.includes(sinCifras(t))); i++) { await pausa(300); l = await lee(); }
    if (quiere.length && !l.some((t) => quiere.includes(sinCifras(t)))) return await cuenta({ bien: false, dice: di`Llega al final, pero ya no pone lo mismo: antes ponía «${g.final.titulares[0]}» y ahora «${l[0] ?? di`nada`}»` });
    return await cuenta({ bien: true, dice: cambiados.length ? di`Sigue funcionando, pero hay cosas que ya no se llaman igual` : di`Sigue funcionando` });
  } finally { await nav?.close(); await sitio.cierra(); }
}

/** La guía de antes con las fotos de ahora. Los textos que retocó la persona se quedan, y desde donde se ha parado se queda lo de antes. */
async function alDiaDe(carpeta, g, visto, parado) {
  const viejos = g.escenas.flatMap((e) => e.pasos), quedan = parado === undefined ? viejos.length : viejos[parado].paso.accion === 'tecla' ? parado : parado + 1, van = visto.escenas.flatMap((e) => e.pasos).length;
  if (van !== quedan) throw new Error(di`No se han podido hacer las fotos otra vez: han salido ${van} pasos y tenían que ser ${quedan}. La guía se queda como estaba`);
  const nueva = redacta(visto, g), lee = async (e) => ({ ...e, tapa: [], ...(e.foto && { foto: await readFile(join(carpeta, e.foto)) }) }); let i = 0;
  for (const e of nueva.escenas) for (const p of e.pasos) { const v = viejos[i++]; if (!v) continue; if (i - 1 === parado) { if (v.envia) p.envia = true; if (!['pulsa', 'doble'].includes(v.paso.accion)) { p.paso = v.paso; p.dicho = v.dicho; } } /* no se ha dado: solo se ha señalado */ if (v.dicho !== frasea(v.paso) || frasea(v.paso) === p.dicho) p.dicho = v.dicho; if (v.para) p.para = true; else delete p.para; p.paso = { ...p.paso, ...(v.paso.dato && { dato: v.paso.dato, texto: undefined }) }; }
  let k = 0; const resto = []; for (const e of g.escenas) { k += e.pasos.length; if (parado !== undefined && k > quedan) resto.push(await lee({ ...e, pasos: e.pasos.slice(Math.max(0, e.pasos.length - (k - quedan))) })); }
  await guardaGuia(carpeta, { ...g, hecha: nueva.hecha, escenas: [...nueva.escenas, ...resto], final: parado === undefined ? { ...nueva.final, dicho: g.final.dicho } : await lee(g.final) });
}

const ACCION = (guias, paquete) => `# ${di`Hecho por Testarudo: cada mañana repite estas guías y, si algo ha dejado de funcionar, GitHub te manda un correo.`}
name: ${di`Vigilante`}
on:
  schedule:
    - cron: '17 6 * * *'
  workflow_dispatch:
permissions:
  contents: read
jobs:
  vigila:
    runs-on: ubuntu-24.04
    timeout-minutes: 20
    steps:
      - uses: actions/checkout@v5
        with:
          persist-credentials: false
      - uses: actions/setup-node@v5
        with:
          node-version: 24
      - run: npx -y playwright@1.56.1 install --with-deps chromium
      - run: npx -y ${paquete} vigila ${guias}
        env: # lo tuyo se guarda en los secretos del repositorio, en Settings > Secrets and variables > Actions
          TESTARUDO_CLAVE: \${{ secrets.TESTARUDO_CLAVE }}
          TESTARUDO_CORREO: \${{ secrets.TESTARUDO_CORREO }}
          TESTARUDO_USUARIO: \${{ secrets.TESTARUDO_USUARIO }}
      - uses: actions/upload-artifact@v5
        if: failure()
        with:
          name: ${di`fotos`}
          path: ${guias}/**/vigila-*.jpg
`;
/** De dónde se baja Testarudo, para los que lo usen desde GitHub. */
const DESDE = () => JSON.parse(readFileSync(new URL('package.json', import.meta.url), 'utf8')).desde;
/** Deja en ese repositorio de Git lo que hace falta para que GitHub repita la guía cada mañana, gratis y con el ordenador apagado. */
export async function enGitHub(carpeta, repo = process.cwd()) {
  if (!existsSync(join(repo, '.git'))) throw new Error(di`Esto se hace desde la carpeta de un proyecto que esté en GitHub`);
  const suya = join(repo, '.testarudo', basename(resolve(carpeta)).replace(/(-\d+){5,6}$/, '')), desde = DESDE(), flujo = join(repo, '.github', 'workflows', 'testarudo.yml');
  await mkdir(suya, { recursive: true }); await mkdir(dirname(flujo), { recursive: true });
  const { carpeta: _, ...g } = JSON.parse(await readFile(join(carpeta, 'guia.json'), 'utf8')); for (const e of g.escenas) for (const p of e.pasos) delete p.paso.entre; /* lo demás que había en la pantalla no hace falta, y un repositorio lo puede leer cualquiera */ await writeFile(join(suya, 'guia.json'), JSON.stringify(g, null, 1)); await writeFile(flujo, ACCION('.testarudo', desde));
  return [flujo, suya];
}

/** Las guías que hay en esa carpeta: ella misma o las que lleve dentro. */
export const guiasDe = (d) => (existsSync(join(d, 'guia.json')) ? [d] : existsSync(d) ? readdirSync(d).map((x) => join(d, x)).filter((x) => existsSync(join(x, 'guia.json'))) : []);

/** Todas las que se han hecho en este ordenador, la última la primera. */
export const misGuias = () => [...new Set([...guiasDe(guardaEn('guias')), ...guiasApuntadas()].map((d) => resolve(d)))].map((d) => [d, statSync(join(d, 'guia.json')).mtimeMs]).sort((a, b) => b[1] - a[1]).map(([d]) => d);

if (process.argv[1] && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) {
  const que = process.argv.slice(2).filter((x) => !x.startsWith('--')), tiene = (x) => process.argv.includes(`--${x}`), donde = process.argv.find((x) => x.startsWith('--donde='))?.slice(8), l = que.flatMap((x) => guiasDe(resolve(x)));
  const web = !l.length && que[0] && !existsSync(que[0]) && direccionDe(que[0]);
  if (web) try { // no es una guía: es una web entera
    if (tiene('en-github')) { const f = await cadaDia(web, { desde: DESDE(), idioma: IDIOMA }); console.log(`${f}\n${di`Súbelo a GitHub y ya está: cada mañana la mirará y, si algo se rompe, te llegará un correo.`}`); process.exit(); }
    const r = await revisa(web, { avisa: console.log }); console.log(`\n${r.titulo}\n${r.nuevas || r.arregladas ? di`Desde la otra vez: ${r.arregladas} arregladas y ${r.nuevas} nuevas.` : di`No ha cambiado nada desde la otra vez, o es la primera.`}\n${r.pagina}`); process.exit(r.rotas ? 1 : 0);
  } catch (e) { console.log(`\n${e.message}`); process.exit(1); }
  if (!l.length) { console.log(di`Di qué guía quieres repetir (la carpeta que hizo Enseña) o qué web quieres vigilar (su dirección).`); process.exit(1); }
  for (const d of l) {
    if (tiene('en-github')) { console.log((await enGitHub(d)).join('\n')); continue; }
    if (tiene('como-antes')) { console.log((await comoAntes(d)) ? di`Ya está como antes: ${d}` : di`Aquí no hay ningún arreglo que deshacer: ${d}`); continue; }
    const r = await repite(d, { alDia: tiene('al-dia'), cura: !tiene('sin-tocar'), ventana: tiene('ventana'), donde, avisa: console.log });
    if (!r.bien) { process.exitCode = 1; if (r.foto) { const f = join(d, `vigila-${hoy()}.jpg`); await writeFile(f, r.foto); r.dice += `\n   ${f}`; } }
    console.log(`${r.bien ? '✔' : '✘'} ${r.titulo}: ${r.dice}${[...r.cambiados, ...(r.curados ?? [])].map((c) => `\n   ${di`Paso ${c.paso}`}: ${c.antes} → ${c.ahora}`).join('')}${r.errores.map((e) => `\n   ${di`La web ha dado este error`}: ${e}`).join('')}`);
  }
}
