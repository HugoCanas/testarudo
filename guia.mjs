// La guía: pinta lo que se ha enseñado una vez en una página que se puede mandar suelta, en un PDF y en un texto para pegar donde haga falta.
// Todo sale de guia.json: se puede volver a pintar con node guia.mjs CARPETA
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { realpathSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { guardaEn, lanza, pide } from './ajustes.mjs';
import { apuntaGuia } from './cuentas.mjs';
import { paginaGuia, recorta, sitio } from './hoja.mjs';
import { habla } from './idioma.mjs';
import { color, imprime } from './manual.mjs';
import { enPlaywright } from './prueba.mjs';

const { jpegjs } = pide('playwright-core/lib/utilsBundle');

/** Tapa esos trozos de la foto y le quita lo que le sobre por abajo si está vacío. Devuelve también qué parte del alto queda. */
export function apana(foto, tapa = [], cajas = []) {
  const im = jpegjs.decode(foto, { maxMemoryUsageInMB: 1024 }), queda = recorta(im.data, im.width, im.height, tapa, cajas);
  if (queda === im.height) return tapa.length ? { foto: jpegjs.encode(im, 88).data, alto: queda, queda: 1 } : { foto, alto: queda, queda: 1 };
  return { foto: jpegjs.encode({ data: im.data.subarray(0, queda * im.width * 4), width: im.width, height: queda }, 90).data, alto: queda, queda: queda / im.height };
}

/** Guarda en `destino` la guía, con sus fotos ya tapadas, y la pinta. */
export async function guardaGuia(destino, g) {
  await mkdir(join(destino, 'fotos'), { recursive: true });
  const pon = async (e, n) => {
    if (!e.foto) return { ...e, foto: undefined };
    const { tapa, ...x } = e, { foto, alto, queda } = apana(e.foto, tapa, e.pasos?.map((p) => p.caja)), baja = (c) => c && [c[0], c[1] / queda, c[2], c[3] / queda].map((v) => Math.round(v * 100) / 100);
    await writeFile(join(destino, 'fotos', `${n}.jpg`), foto);
    return { ...x, foto: `fotos/${n}.jpg`, mide: [e.mide[0], alto], ...(e.pasos && { pasos: e.pasos.map((p) => ({ ...p, caja: baja(p.caja) })) }) };
  };
  const l = []; for (const [i, e] of g.escenas.entries()) l.push(await pon(e, i + 1));
  await writeFile(join(destino, 'guia.json'), JSON.stringify({ ...g, escenas: l, final: await pon(g.final, 'final') }, null, 1));
  if (dirname(resolve(destino)) === resolve(guardaEn('guias'))) try { apuntaGuia(resolve(destino)); } catch { /* sin apuntar vale igual: está en su carpeta */ }
  return pintaGuia(destino);
}

/** Pinta la guía de esa carpeta: una página suelta con todo dentro, el PDF y el texto con sus fotos para una wiki o un README. */
export async function pintaGuia(destino) {
  const g = JSON.parse(await readFile(join(destino, 'guia.json'), 'utf8')), conFoto = g.escenas.find((e) => e.foto) ?? g.final, lee = async (f) => readFile(join(destino, f)), marca = conFoto.foto ? color(await lee(conFoto.foto)) : 'rgb(32 36 46)';
  const h = habla(g.idioma), { di } = h, van = new Map(); for (const e of [...g.escenas, g.final]) if (e.foto) van.set(e, `data:image/jpeg;base64,${(await lee(e.foto)).toString('base64')}`);
  const donde = g.donde && sitio(g.donde), que = g.que?.trim() || di`Son ${g.escenas.flatMap((e) => e.pasos).length} pasos.`, html = join(destino, 'index.html'), pdf = join(destino, `${g.titulo.replace(/[\\/:*?"<>|\s]+/g, ' ').trim().slice(0, 80) || 'guia'}.pdf`), md = join(destino, 'guia.md');
  await writeFile(html, paginaGuia(g, { ...h, marca, foto: (e) => van.get(e) }));
  const suyos = g.escenas.flatMap((e) => e.pasos), k = suyos.findIndex((p) => p.para); // la misma guía, como prueba de Playwright, para quien programa
  if (!g.programas && suyos.every((p) => p.paso)) await writeFile(join(destino, 'prueba.spec.js'), enPlaywright({ titulo: g.titulo, casa: g.donde ?? 'http://localhost:5173/', pasos: suyos.map((p) => p.paso), frases: suyos.map((p) => p.dicho), para: k < 0 ? undefined : k, pone: k < 0 ? g.final.titulares ?? [] : [] }));
  const nav = await lanza();
  try {
    const p = await nav.newPage({ colorScheme: 'light' }); await p.goto(pathToFileURL(html).href);
    const fotos = await p.evaluate(() => window.conMarcas()); let i = 0, n = 0;
    await mkdir(join(destino, 'fotos-con-marcas'), { recursive: true });
    const saca = async (e) => { if (!e.foto) return ''; const f = `fotos-con-marcas/${i + 1}.jpg`; await writeFile(join(destino, f), Buffer.from(fotos[i++].split(',')[1], 'base64')); return `\n![](${f})\n`; };
    let t = `# ${g.titulo}\n\n${donde ? `${di`Empieza en ${`[${donde}](${g.donde})`}.`} ` : g.programas?.length ? `${di`Se hace con ${new Intl.ListFormat(h.LENGUA).format(g.programas)}.`} ` : ''}${que}\n`;
    for (const e of g.escenas) t += `\n${e.pasos.map((x) => `${++n}. ${x.dicho}`).join('\n')}\n${await saca(e)}`;
    await writeFile(md, `${t}\n${g.final.dicho}\n${await saca(g.final)}`);
    await imprime(p, pdf);
  } finally { await nav.close(); }
  return { html, pdf, md, carpeta: destino };
}

if (process.argv[1] && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) console.log(Object.values(await pintaGuia(resolve(process.argv[2]))).join('\n'));
