// El Examinador: usa un programa y dice, punto por punto, si cumple su enunciado, con la prueba de cada cosa. El programa no se toca.
// node examina.mjs ENUNCIADO(.pdf .md .txt) CARPETA [--abre]
import { execFileSync, spawn } from 'node:child_process';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { codigo, nombreDe } from './codigo.mjs';
import { pintaExamen } from './informe.mjs';
import { apaga, esApp } from './manos-android.mjs';
import { corta, resumen } from './pantalla.mjs';
import { cuaderno, cuenta, enciende, hermes, llano, manosDe, ofrece, paraHermes, pregunta } from './testarudo.mjs';

const PDF = 'C:/Program Files/Git/mingw64/bin/pdftotext.exe';
export const enunciado = async (r) => (/\.pdf$/i.test(r) ? execFileSync(PDF, ['-layout', '-enc', 'UTF-8', r, '-'], { encoding: 'utf8', windowsHide: true }) : await readFile(r, 'utf8')).replace(/\n{3,}/g, '\n\n').trim();

/** Qwen4 saca del enunciado lo que pide, punto por punto: [{ que, cita, vale }]. Lo que no copia una frase del texto se quita, que es que se lo ha inventado. */
export async function puntos(texto) {
  const r = await pregunta(`Este es el enunciado de un trabajo de programación:
<<<
${texto}
>>>

Saca la lista de lo que pide, en el orden en que sale. Cada punto es una sola cosa que se puede comprobar en el programa ya hecho: si una frase pide tres cosas que pueden fallar por separado, son tres puntos. Junta lo que se comprueba a la vez.
No pongas lo que no se puede comprobar mirando el programa ni su código (plazos, cómo se entrega, consejos), ni nada que el texto no pida.`, [], { type: 'object', additionalProperties: false, required: ['puntos'], properties: { puntos: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['que', 'cita', 'vale'], properties: {
    que: { type: 'string', description: 'Qué tiene que hacer o tener, en una frase corta' }, cita: { type: 'string', description: 'La frase o el trozo del enunciado que lo pide, copiado tal cual' }, vale: { type: ['number', 'null'], description: 'Cuántos puntos vale, solo si el enunciado lo dice' } } } } } });
  const todo = llano(texto);
  return r.puntos.filter((p) => llano(p.cita) && todo.includes(llano(p.cita)));
}

const RESULTADOS = ['cumple', 'a medias', 'falta', 'dudoso']; // empiezan distinto: con «no» y «no se sabe» el modelo se confunde
const dice = (texto) => ({ texto });
/** Las herramientas para corregir: usar el programa, leer su código y dar el resultado de cada punto. `lista` se va rellenando. */
export function mesa(c, cod, lista, tocan) {
  const quedan = () => tocan.filter((n) => !lista[n - 1].resultado);
  return {
    quedan: Infinity, prisa: 'Da ya el dictamen de los puntos que te falten.', usar: (a) => c.usar(a), busca: cod.busca, lee: cod.lee,
    herramientas: [c.herramientas.find((h) => h.name === 'usar'), ...cod.herramientas,
      { name: 'dictamen', description: 'Guarda el resultado de un punto del enunciado con su prueba: la pasada y el paso donde se ve, o el archivo y la línea del código. Para lo que falta en el código, el texto que has buscado y no está. Si te equivocas, vuelve a darlo.', inputSchema: { type: 'object', required: ['punto', 'resultado', 'porque'], properties: {
        punto: { type: 'integer' }, resultado: { type: 'string', enum: RESULTADOS }, porque: { type: 'string', description: 'Qué has visto, en una o dos frases para quien ha hecho el trabajo. Si no cumple, qué le falta exactamente' },
        pasada: { type: 'integer', description: 'La pasada más corta que lo enseña' }, paso: { type: 'integer', description: 'El paso de esa pasada donde se ve' }, archivo: { type: 'string' }, linea: { type: 'integer' }, buscado: { type: 'string', description: 'El texto que tendría que estar en el código y no está' } } } }],
    async dictamen({ punto: n, resultado, porque = '', pasada, paso, archivo, linea = 1, buscado }) {
      const p = lista[n - 1], prueba = {};
      if (!p || !tocan.includes(n)) return dice(`El punto ${n} no te toca. Los tuyos: ${tocan.join(', ')}`);
      if (!RESULTADOS.includes(resultado) || !porque) return dice(`Faltan datos: resultado (${RESULTADOS.join(', ')}) y porque.`);
      if (pasada) {
        const q = c.pasadas[pasada - 1], hasta = q && q.previos + (paso ?? q.hechos.length - q.previos);
        if (!q || !(hasta >= 0 && hasta <= q.hechos.length)) return dice(`La pasada ${pasada} no existe o no tiene paso ${paso}.`);
        const r = await c.repite(q.hechos.slice(0, hasta).map((h) => h.paso)); // desde cero: la foto es de ese paso, y no de lo que viniera después
        Object.assign(prueba, { pasos: r.hechos.map((h) => ({ dicho: c.manos.dicho(h.paso), sale: cuenta(h, r.vaiven) })), foto: r.foto, pantalla: corta(resumen(r.pantalla), 3000) });
      }
      const lee = async (archivo, l, a, b) => (await cod.lee({ archivo, desde: Math.max(1, l - a), hasta: l + b })).texto, sitios = new Map(archivo ? [[cod.suyo(archivo)[1], linea]] : []);
      if (archivo) prueba.codigo = await lee(archivo, linea, 3, 8); // en la página basta un trozo; quien lo revisa necesita ver más, y también los archivos que cita la explicación
      for (const [, f, l = 1] of porque.matchAll(/([\w./-]+\.[a-z]{2,6})(?:[:,]?\s*(?:l[ií]neas?\s*)?(\d+))?/gi)) { const suyo = cod.archivos().find((a) => a === f || a.endsWith(`/${f}`)); if (suyo && !sitios.has(suyo)) sitios.set(suyo, Number(l)); }
      if (sitios.size) prueba.cerca = (await Promise.all([...sitios].slice(0, 3).map(([f, l]) => lee(f, l, 40, 60)))).join('\n\n');
      if (buscado) prueba.busca = (await cod.busca({ texto: buscado })).texto;
      if (resultado !== 'dudoso' && !Object.keys(prueba).length) return dice('Falta la prueba: di la pasada y el paso donde se ve, o el archivo y la línea.');
      Object.assign(p, { resultado, porque, prueba });
      return dice(`Guardado el punto ${n}. ${quedan().length ? `Te quedan: ${quedan().join(', ')}` : 'Ya están todos: responde FIN.'}`);
    },
  };
}

const encargo = (nombre, texto, lista, tocan, nota) => `Corriges un trabajo de programación. Tienes su enunciado y el programa ya hecho, y dices punto por punto si lo cumple, con una prueba de cada cosa. Tienes cuatro herramientas: usar (abre el programa desde cero, hace los pasos y te cuenta qué cambia en cada uno), busca y lee (su código, solo para leerlo) y dictamen (guarda el resultado de un punto). Sus nombres enteros empiezan por mcp__testarudo__.

El programa se llama ${nombre}. Su enunciado:
<<<
${texto.slice(0, 9000)}
>>>

Los puntos que te tocan:
${tocan.map((n) => `${n}. ${lista[n - 1].que}${llano(lista[n - 1].que) === llano(lista[n - 1].cita) ? '' : ` (el enunciado dice: «${lista[n - 1].cita}»)`}${lista[n - 1].pega ? `\n   Alguien ya dijo «${lista[n - 1].pega.resultado}», pero la prueba no lo demostraba: ${lista[n - 1].pega.porque}` : ''}`).join('\n')}

Cómo trabajar:
- Empieza con usar sin pasos, para ver la pantalla entera.
- Lo que se pueda ver usando el programa, úsalo de verdad: haz lo que haría una persona y mira si pasa lo que pide la frase, entera. Que haya un botón no quiere decir que funcione. Haz tú las cuentas.
- Lo que solo se ve en el código (una librería, una tabla, un tipo de pantalla) búscalo con busca y lee. No te fíes de los comentarios ni de lo que diga un README: cuenta lo que hace.
- Da el dictamen de cada punto en cuanto lo sepas, no todos al final, con la pasada más corta que lo enseñe y el paso donde se ve.
- «cumple» es que hace todo lo que dice la frase. Si le falta una parte, «a medias», y dices cuál. Si no lo hace, «falta». Si no hay manera de comprobarlo con estas herramientas, «dudoso».${nota ? `\n- ${nota}` : ''}

Cuando todos tengan su dictamen, responde solo FIN.`;

/** La prueba de un punto, como la lee quien lo revisa. */
export const evidencia = ({ prueba: { pasos, pantalla, cerca, busca } }) => [
  pasos && (pasos.map((x, i) => `${i + 1}. ${x.dicho} → ${x.sale}`).join('\n') || 'Al abrir el programa, sin hacer nada.'),
  pantalla && `Lo que se lee entonces en la pantalla, también lo que no cabe en la foto:\n${pantalla}`,
  cerca && `El código:\n${cerca}`, busca && `Al buscar en el código: ${busca}`].filter(Boolean).join('\n\n');

/** Otra mirada, sin saber lo que ha costado: ¿la prueba demuestra lo que dice el dictamen? */
export const revisa = (p, texto) => pregunta(`Este es el enunciado de un trabajo:
<<<
${texto.slice(0, 9000)}
>>>

Una de las cosas que pide es: «${p.cita}»${p.que === p.cita ? '' : ` (${p.que})`}

Alguien ha corregido el programa y dice que ${{ cumple: 'lo cumple', 'a medias': 'lo cumple a medias', falta: 'no lo cumple' }[p.resultado]}: ${p.porque}

Su prueba:
${evidencia(p)}
${p.prueba.foto ? '\nLa foto es la pantalla al acabar esos pasos.' : ''}

¿La prueba demuestra lo que dice? Compara la frase del enunciado, entera, con lo que se ve de verdad, dato por dato: si habla de una lista, mira cada fila y haz tú la cuenta. Lo que cuenta es esa frase: si la explicación añade algún detalle que no pide y que no se ve, da igual.`, p.prueba.foto ? [p.prueba.foto] : [], { type: 'object', additionalProperties: false, required: ['porque', 'veredicto'], properties: { porque: { type: 'string', description: 'Una o dos frases cortas' }, veredicto: { type: 'string', enum: ['demostrado', 'equivocado', 'incompleto'] } } });

const TANDA = 6, TURNOS = 50;
/** Corrige el programa de esa carpeta con ese enunciado y deja el resultado en `destino`. */
export async function examina({ texto, hoja, carpeta, destino, avisa = console.log, segunda = true }) {
  carpeta = resolve(carpeta);
  const manos = manosDe(carpeta), nombre = nombreDe(carpeta), empieza = Date.now();
  await mkdir(destino, { recursive: true });
  const lista = await puntos(texto);
  if (!lista.length) throw new Error('No he sacado ningún punto de ese enunciado');
  avisa(`${lista.length} puntos:\n${lista.map((p, i) => `  ${i + 1}. ${p.que}${p.vale ? ` (${p.vale})` : ''}`).join('\n')}`);
  const { donde, nota, cierra } = await manos.prepara(carpeta, join(destino, 'copia')), c = cuaderno(donde, manos), cod = codigo(extname(carpeta) ? dirname(carpeta) : carpeta);
  const ronda = async (tocan, vez) => {
    for (let i = 0; i < tocan.length; i += TANDA) {
      const estos = tocan.slice(i, i + TANDA), m = Object.assign(mesa(c, cod, lista, estos), { quedan: TURNOS });
      const mcp = await ofrece(m, (que, a) => avisa(que === 'dictamen' ? `   ${a.punto}. ${a.resultado}: ${a.porque}` : `   ${que} ${a.pasos?.map(manos.dicho).join(' · ').slice(0, 140) ?? a.archivo ?? a.texto ?? ''}`));
      await paraHermes();
      const h = await hermes(destino, `${vez}-${i / TANDA + 1}`, encargo(nombre, texto, lista, estos, nota), TURNOS).finally(async () => { await paraHermes(); mcp.close(); mcp.closeAllConnections(); });
      if (h.corte) avisa(`   Se ha cortado: ${h.corte}`);
      if (manos.apaga) await manos.apaga(); // el emulador coge más memoria cuanto más rato lleva
    }
  };
  try {
    await ronda(lista.map((_, i) => i + 1), 1);
    for (let vez = 1; vez <= 2; vez++) {
      for (const p of lista.filter((x) => x.resultado && x.resultado !== 'dudoso' && !x.revisado)) {
        p.revisado = await revisa(p, texto).catch((e) => ({ veredicto: 'incompleto', porque: e.message }));
        avisa(`   revisado ${lista.indexOf(p) + 1}: ${p.revisado.veredicto}${p.revisado.veredicto === 'demostrado' ? '' : ` (${p.revisado.porque})`}`);
      }
      const flojos = lista.flatMap((p, i) => (!p.resultado || (p.revisado && p.revisado.veredicto !== 'demostrado') ? [i + 1] : []));
      if (!flojos.length || vez === 2 || !segunda) break;
      for (const n of flojos) { const p = lista[n - 1]; if (p.resultado) { p.pega = { resultado: p.resultado, porque: p.revisado.porque }; delete p.resultado; delete p.revisado; } }
      avisa(`Segunda vuelta con ${flojos.length}`);
      await ronda(flojos, 2);
    }
  } finally { cierra(); }
  for (const [i, p] of lista.entries()) {
    if (!p.resultado && p.pega) Object.assign(p, { resultado: p.pega.resultado, revisado: { veredicto: 'incompleto', porque: p.pega.porque } }); // en la segunda vuelta no le dio tiempo: queda lo de la primera, con su «ojo»
    if (!p.resultado) Object.assign(p, { resultado: 'dudoso', porque: 'No ha dado tiempo a comprobarlo.', prueba: {} });
    if (p.prueba.foto) { await writeFile(join(destino, `punto-${i + 1}.png`), p.prueba.foto); p.prueba.foto = `punto-${i + 1}.png`; }
  }
  await writeFile(join(destino, 'examen.json'), JSON.stringify({ nombre, carpeta, hoja, cuando: new Date().toISOString(), minutos: (Date.now() - empieza) / 60000, alto: manos.COSA.anima ? 'web' : 'movil', puntos: lista }, null, 1));
  return { lista, pagina: await pintaExamen(destino) };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [uno, otro] = process.argv.slice(2).filter((x) => !x.startsWith('--')).map((x) => resolve(x)), hoja = [uno, otro].find((x) => /\.(pdf|md|txt)$/i.test(x)), carpeta = [uno, otro].find((x) => x !== hoja);
  if (!hoja || !carpeta) { console.log('Hacen falta dos cosas: el enunciado (.pdf, .md o .txt) y la carpeta del programa.'); process.exit(1); }
  await enciende(esApp(carpeta));
  const { lista, pagina } = await examina({ texto: await enunciado(hoja), hoja, carpeta, destino: join(dirname(fileURLToPath(import.meta.url)), 'examinados', `${nombreDe(carpeta)}-${new Date().toLocaleString('sv-SE').replace(/[ :]/g, '-').slice(0, 16)}`) });
  await apaga();
  console.log(`\n${RESULTADOS.map((r) => [r, lista.filter((p) => p.resultado === r).length]).filter(([, n]) => n).map(([r, n]) => `${n} ${r}`).join(' · ')}\n${pagina}`);
  if (process.argv.includes('--abre')) spawn('explorer.exe', [pagina]);
}
