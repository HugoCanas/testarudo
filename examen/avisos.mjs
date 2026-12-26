// ¿Sabe un modelo distinguir un aviso de verdad de uno falso? Le enseña uno a uno los que ya se revisaron a mano, sin decirle lo que se decidió, y compara. No cambia nada de las sesiones: solo mide.
// node examen/avisos.mjs [--modelo NOMBRE]   (el nombre que tenga en el router de Basalt; si no se dice, qwen4)
import { existsSync } from 'node:fs';
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { corta, resumen } from '../pantalla.mjs';
import { cronometro, cuenta, enQue, manosDe, pregunta } from '../testarudo.mjs';

const AQUI = dirname(fileURLToPath(import.meta.url));
const lee = (f) => readFile(f, 'utf8').catch(() => ''), json = (f, si) => readFile(f, 'utf8').then(JSON.parse).catch(() => si), encargoDe = async (c) => (await lee(join(c, '.agentes', 'TAREA.md'))) || lee(join(c, 'README.md'));

/** Los avisos revisados de todas las sesiones de webs, con lo que hace cada paso al repetirlo en la copia de entonces. Los que se descartaron a mano son los falsos; los demás, los buenos. */
export async function casos(sesiones, avisa = () => {}) {
  const salen = [];
  for (const d of (await readdir(sesiones).catch(() => [])).sort()) {
    const s = await json(join(sesiones, d, 'sesion.json'), {}), copia = join(sesiones, d, 'copia');
    if (!s.fallos?.length || /[\\/]examen[\\/]/.test(s.carpeta) || !existsSync(join(copia, 'dist'))) continue; // las del examen no están revisadas aquí, y las de Android necesitan el emulador
    const manos = manosDe(s.carpeta), { donde, cierra } = await manos.abre(copia), encargo = (await encargoDe(copia)) || (await encargoDe(s.carpeta));
    try {
      for (const f of s.fallos) {
        avisa(`   ${d}: ${f.titulo}`);
        const r = await manos.pasada(donde, f.pasos).catch(() => undefined);
        if (r) salen.push({ id: `${d}/${f.archivo}`, programa: s.nombre, bueno: !f.descartado, ...(f.descartado && { motivo: f.descartado }), titulo: f.titulo, promesa: f.promesa, esperado: f.esperado, obtenido: f.obtenido, encargo: encargo.slice(0, 7000), pasos: r.hechos.map((h, i) => `${i + 1}. ${manos.dicho(h.paso)} → ${corta(cuenta(h, r.vaiven).replace(/\s*\n\s*/g, '; '), 900)}`).join('\n'), pantalla: resumen(r.pantalla).slice(0, 4000) });
      }
    } finally { cierra(); }
  }
  return salen;
}

const FORMA = { type: 'object', additionalProperties: false, required: ['porque', 'veredicto'], properties: { porque: { type: 'string', description: 'Lo que lo decide, en una o dos frases cortas' }, veredicto: { type: 'string', enum: ['es un fallo', 'no es un fallo', 'no está claro'] } } };
export const texto = (c) => `Alguien ha usado un programa y ha apuntado esto como un fallo. Puede tener razón o haberse equivocado. Decide tú.

El aviso:
- ${c.titulo}
- Lo que se promete, según él: ${c.promesa ? `«${c.promesa}»` : 'no cita nada'}
- Tendría que pasar: ${c.esperado}
- Pasa: ${c.obtenido}

${c.encargo ? `Esto es todo lo que pidió el dueño del programa:\n<<<\n${c.encargo}\n>>>` : 'El dueño no dejó escrito qué quería.'}

Un programa sin IA ha repetido sus pasos, y esto es lo que ha cambiado de verdad en cada uno:
${c.pasos}

La pantalla al acabar:
${c.pantalla}

Antes de decidir:
1. Lee entera la frase que cita. ¿Promete eso, o dice otra cosa?
2. Haz tú las cuentas con lo que ha cambiado en cada paso. ¿Demuestra lo que dice el aviso?
3. Si nadie lo promete, solo es un fallo si cualquiera lo daría por roto: se cierra, sale un error, se pierde lo que habías hecho o algo no se puede leer o usar.`;

/** Cuántos falsos pone en duda, que es lo que se quiere, y cuántos buenos, que es lo que no. Sirve si duda de la mitad de los falsos o más, y como mucho de 1 de cada 20 buenos. La regla se escribió antes de hacer el examen. */
export function nota(l) {
  const [buenos, falsos] = [true, false].map((b) => l.filter((x) => x.bueno === b)), duda = (x) => x.veredicto !== 'es un fallo', [malos, pillados] = [buenos, falsos].map((x) => x.filter(duda));
  return { buenos: buenos.length, falsos: falsos.length, pillados, malos, colados: falsos.filter((x) => !duda(x)), sirve: falsos.length > 0 && pillados.length * 2 >= falsos.length && malos.length * 20 <= buenos.length };
}

/** Le pregunta a ese modelo por todos. Va guardando en `archivo`, y si se corta sigue por donde iba. */
export async function examina(lista, modelo, archivo, avisa = () => {}, pide = pregunta) {
  const ya = await json(archivo, []);
  for (const c of lista) {
    if (ya.some((x) => x.id === c.id)) continue;
    const desde = Date.now(), r = await pide(texto(c), [], FORMA, { modelo, tope: 16000 }).catch((e) => ({ veredicto: 'sin respuesta', porque: e.message }));
    if (r.veredicto === 'sin respuesta' && !ya.length) throw new Error(`${modelo} no contesta: o Basalt está apagado, o ese modelo se llama de otra forma en su configuración (${r.porque}).`);
    ya.push({ id: c.id, titulo: c.titulo, bueno: c.bueno, motivo: c.motivo, ...r, segundos: Math.round((Date.now() - desde) / 1000) });
    await writeFile(archivo, JSON.stringify(ya, null, 1));
    avisa(`${ya.length} de ${lista.length}. ${c.titulo}: ${r.veredicto} (${ya.at(-1).segundos} s)`);
  }
  return ya.filter((x) => lista.some((c) => c.id === x.id));
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const k = process.argv.indexOf('--modelo'), modelo = k > 0 ? process.argv[k + 1] : 'qwen4', donde = join(AQUI, 'avisos'), guardados = join(donde, 'casos.json');
  await mkdir(donde, { recursive: true });
  if (!existsSync(guardados)) { console.log('Repito los pasos de cada aviso, sin IA. Se guardan, para que todos los modelos vean lo mismo.'); await writeFile(guardados, JSON.stringify(await casos(join(AQUI, '..', 'sesiones'), console.log), null, 1)); }
  const lista = JSON.parse(await readFile(guardados, 'utf8'));
  console.log(`\nAvisos de cada sesión. Si alguna está sin revisar a mano, aquí contaría como que acierta en todo: revísala, borra ${guardados} y vuelve a empezar.`);
  for (const [d, suyos] of Object.entries(Object.groupBy(lista, (c) => dirname(c.id)))) console.log(`   ${d}: ${suyos.filter((c) => c.bueno).length} buenos y ${suyos.filter((c) => !c.bueno).length} falsos`);
  const para = await cronometro(), l = await examina(lista, modelo, join(donde, `${modelo.replace(/[^\w.-]/g, '-')}.json`), console.log).catch((e) => { console.error(e.message); process.exit(1); }), n = nota(l), di = (t, x) => x.length && console.log(`\n${t}\n${x.map((y) => `- ${y.titulo}\n  ${modelo}: ${y.veredicto}. ${y.porque}${y.motivo ? `\n  A mano: ${y.motivo}` : ''}`).join('\n')}`);
  di('Buenos que pone en duda (lo malo):', n.malos); di('Falsos que da por buenos:', n.colados);
  console.log(`\n${modelo}: de los ${n.falsos} falsos pone en duda ${n.pillados.length}, y de los ${n.buenos} buenos, ${n.malos.length}. Media: ${Math.round(l.reduce((s, x) => s + x.segundos, 0) / (l.length || 1))} s por aviso.\n${enQue(await para())}\n${n.sirve ? 'SIRVE para poner en duda los avisos.' : 'NO SIRVE: tendría que dudar de la mitad de los falsos o más, y como mucho de 1 de cada 20 buenos.'}`);
}
