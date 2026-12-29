// Repite los fallos que Testarudo ya encontró, en la versión de entonces y en la de ahora, y dice cuáles siguen saliendo. No necesita la IA; si Qwen4 está encendido, mira él los que un programa no puede decidir.
// node repaso.mjs [CARPETA o DIRECCIÓN...] [--abre]
import { existsSync } from 'node:fs';
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { abreFuera, guardaEn } from './ajustes.mjs';
import { direccionDe, esDireccion } from './direcciones.mjs';
import { pinta, pintaRepaso, portada } from './informe.mjs';
import { apaga } from './manos-android.mjs';
import { cambios, corta as recorta, distinta } from './pantalla.mjs';
import { cuenta, despierto, manosDe, pregunta } from './testarudo.mjs';

/** Hace los mismos pasos en las dos versiones y dice en qué se diferencian. De una web por su dirección no hay copia de la de entonces: `antes` es lo que se apuntó aquel día. `suyos` son esos pasos con los nombres que tienen ahora las cosas, si alguno ha cambiado. */
export async function compara(manos, antes, ahora, pasos, suyos = pasos) {
  const r = await enfrenta(manos, antes, ahora, pasos, suyos);
  if (!manos.COSA.anima || antes.hechos || !['sigue', 'mira'].includes(r.estado)) return r;
  // Las manos usan la web sin animaciones. Si así no está claro, puede que lo arreglado sea justo una animación.
  const con = await enfrenta(manos, antes, ahora, pasos, suyos, { movimiento: true });
  return con.estado === 'ya no' || (r.estado === 'sigue' && con.estado !== 'sigue') ? { ...con, movimiento: true } : r;
}

async function enfrenta(manos, antes, ahora, pasos, suyos, mas) {
  const [a, primera] = await Promise.all([antes.hechos ? antes : manos.pasada(antes, pasos, mas), manos.pasada(ahora, suyos, mas)]);
  let b = primera;
  // Donde había un «Funciones» ahora puede haber dos, porque se ha añadido otro más abajo.
  // shortcut: vale el primero. Si el nuevo está delante, saldrá que los pasos ya no se pueden dar o que pasa otra cosa.
  for (let vez = 0; vez < 3 && /^Hay \d+ «/.test(b.hechos.at(-1)?.error); vez++) { const i = b.hechos.length - 1; suyos = suyos.with(i, { ...suyos[i], en: `${suyos[i].en} #1` }); b = await manos.pasada(ahora, suyos, mas); }
  // Con algo en marcha (un contador, un entrenamiento) los números salen distintos cada vez: entonces no cuentan. El tanto por ciento de imagen se mira aparte.
  const viva = [a, b].some((r) => r.hechos.some((h) => h.viva)), sin = (t) => (viva ? t.replace(/\d[\d.,]*/g, '#') : t.replace(/un [\d,]+ %/g, ''));
  const cambian = pasos.flatMap((_, i) => {
    const [x, y] = [a, b].map((r) => r.hechos[i]);
    if (!x || !y) return [];
    const [dx, dy] = [x.dicho ?? cuenta(x, a.vaiven), cuenta(y, b.vaiven)];
    return sin(dx) !== sin(dy) || (!viva && Math.abs((x.imagen ?? 0) - (y.imagen ?? 0)) > 0.02) ? [{ paso: i, antes: dx, ahora: dy }] : [];
  });
  const foto = distinta(a.foto, b.foto), corta = a.hechos.length < pasos.length || (!!b.hechos.at(-1)?.error && !a.hechos.at(-1)?.error); // si ni la de entonces llega al final, los pasos ya no valen y que salga igual no dice nada
  const otra = sin(a.texto) !== sin(b.texto) || (!mas && foto > (viva ? 0.08 : 0.0005)); // con las animaciones puestas la foto nunca sale igual
  // El fallo se ve en el último paso. Si ese hace otra cosa, ya no sale; si lo distinto está en otra parte, o si ese paso solo mira, lo tiene que decir alguien.
  return { a, b, pasos: suyos, cambian, foto, previa: () => manos.pasada(ahora, suyos.slice(0, -1), mas).then((p) => p.foto), estado: corta ? 'corta' : cambian.some((c) => c.paso === pasos.length - 1) && pasos.at(-1).accion !== 'lee' ? 'ya no' : cambian.length || otra ? 'mira' : 'sigue' };
}

/** Le enseña a Qwen4 las dos versiones y le pregunta si el fallo sigue ahí: { porque, veredicto }. */
export async function juzga(manos, f, { a, b, pasos, cambian, previa }) {
  const cada = pasos.map((p, i) => { const c = cambian.find((x) => x.paso === i), dicho = manos.dicho(p), viejo = manos.dicho(a.hechos[i]?.paso ?? p); return `${i + 1}. ${dicho}${viejo === dicho ? '' : ` (en la de antes, ${viejo})`}: ${c ? `\n   ANTES: ${recorta(c.antes, 1500)}\n   AHORA: ${recorta(c.ahora, 1500)}` : b.hechos[i] ? `igual en las dos (${recorta(cuenta(b.hechos[i], b.vaiven), 300)})` : 'ya no se ha llegado a este paso'}`; });
  const final = cambios(a.pantalla, b.pantalla, true);
  return pregunta(`Alguien encontró este fallo en un programa:
- Título: ${f.titulo}${f.promesa ? `\n- Lo que promete el programa: «${f.promesa}»` : ''}
- Tendría que pasar: ${f.esperado}
- Pasaba: ${f.obtenido}

Después han cambiado el programa. He repetido los mismos pasos en la versión de antes y en la de ahora, y esto cuenta cada uno:
${cada.join('\n')}

${final.length ? `En la pantalla del final, lo que ha cambiado de una versión a otra (+ es nuevo, − ya no está):\n${recorta(final.join('\n'), 3000)}` : 'La pantalla del final dice lo mismo en las dos versiones.'}

La primera foto es el final en la versión de antes. La segunda, en la de ahora. La tercera, la de ahora justo antes del último paso: al compararla con la segunda se ve qué hace ese paso.

¿El fallo sigue estando en la versión de ahora? Que hayan cambiado otras cosas no quiere decir que esté arreglado: busca justo lo que tendría que pasar y mira si ahora pasa.`, [a.foto, b.foto, await previa()], { type: 'object', additionalProperties: false, required: ['porque', 'veredicto'], properties: { porque: { type: 'string', description: 'Qué pasa ahora, en una o dos frases cortas para quien usa el programa' }, veredicto: { type: 'string', enum: ['arreglado', 'sigue', 'dudoso'] } } }); // ninguna respuesta empieza por «no»: quería decir «no, ya no falla» y le salía «no se puede saber»
}

/** Repasa los fallos de todas las sesiones, o solo los de esas carpetas, y lo deja escrito en cada sesion.json. `juez` decide lo que un programa no puede: por defecto Qwen4, si está encendido. */
export async function repasa(sesiones, carpetas = [], avisa = console.log, juez = async (...a) => ((await despierto()) ? juzga(...a) : null)) {
  const quiere = carpetas.map((c) => (existsSync(c) ? resolve(c) : direccionDe(c) ?? resolve(c)));
  for (const d of await readdir(sesiones)) {
    const destino = join(sesiones, d), s = JSON.parse(await readFile(join(destino, 'sesion.json'), 'utf8').catch(() => '{}')), suelta = !!s.carpeta && esDireccion(s.carpeta), fallos = s.fallos?.filter((f) => !f.descartado && (!suelta || f.como)) ?? [];
    if (!fallos.length || (!suelta && !existsSync(join(destino, 'copia'))) || /[\\/]examen[\\/]/.test(s.carpeta) || (quiere.length && !quiere.includes(s.carpeta))) continue;
    avisa(`\n${s.nombre}`);
    const manos = manosDe(s.carpeta), abiertas = [];
    try {
      const antes = !suelta && (await manos.abre(join(destino, 'copia'))); if (antes) abiertas.push(antes);
      const ahora = await manos.prepara(s.carpeta, join(destino, 'ahora')); abiertas.push(ahora);
      const uno = async (f) => {
        const r = await compara(manos, antes ? antes.donde : { ...f.como, foto: await readFile(join(destino, `${f.archivo}.png`)) }, ahora.donde, f.pasos), { b, pasos, cambian, foto, movimiento } = r, ia = r.estado === 'sigue' ? null : await juez(manos, f, r).catch(() => null);
        // Al juez solo se le cree cuando dice que está arreglado: ahí no falló ninguna de las 50 veces que se le examinó. Cuando dice que sigue, a veces es que en la foto no se ve.
        const estado = !ia ? r.estado : ia.veredicto === 'arreglado' ? 'ya no' : 'mira', archivo = f.archivo.replace('fallo', 'ahora');
        await writeFile(join(destino, `${archivo}.png`), b.foto);
        f.ahora = { estado, porque: ia?.porque, cuando: new Date().toISOString(), cambian: cambian.map((c) => ({ dicho: manos.dicho(pasos[c.paso]), ...c })), foto, ...(estado !== 'sigue' && (await manos.graba(ahora.donde, { titulo: f.titulo, esperado: f.esperado, hechos: b.hechos, solos: b.solos, movimiento }, destino, archivo))) };
        avisa(`   ${{ sigue: '✖ sigue saliendo', 'ya no': '✔ ya no sale', mira: '? hay que mirarlo', corta: '? los pasos ya no se pueden dar' }[estado]}: ${f.titulo}`);
      };
      for (let i = 0; i < fallos.length; i += 3) await Promise.all(fallos.slice(i, i + 3).map(uno)); // en el móvil se ponen solos en fila
      await writeFile(join(destino, 'sesion.json'), JSON.stringify(s, null, 1));
      await pinta(destino);
    } catch (e) { avisa(`   No se ha podido: ${e.message}`); process.exitCode = 1; } // uno que falla no para los demás
    finally { for (const x of abiertas) x.cierra(); }
  }
  await apaga();
  await portada(sesiones);
  return pintaRepaso(sesiones);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) (async () => { // sin esperarlo aquí: ver arranca.test.mjs
  const pagina = await repasa(guardaEn('sesiones'), process.argv.slice(2).filter((x) => !x.startsWith('--')));
  console.log(`\n${pagina}`);
  if (process.argv.includes('--abre')) abreFuera(pagina);
})();
