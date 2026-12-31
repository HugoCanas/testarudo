// El Tribunal: lee un proyecto y hace las preguntas que haría un profesor al defenderlo. Se contesta escribiendo y dice qué ha faltado, con la línea delante.
// node tribunal.mjs CARPETA
import { spawn } from 'node:child_process';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { codigo, PRUEBA, nombreDe } from './codigo.mjs';
import { viste } from './estilo.mjs';
import { servidor } from './servidor.mjs';
import { enciende, llano, pregunta } from './testarudo.mjs';

const AQUI = dirname(fileURLToPath(import.meta.url)), PUERTO = 5330, TANTAS = 10, TOPE = 150000; // letras de código: unas 42.000 fichas de las 64.000 que le caben a Qwen4

/** El código del proyecto en un solo texto: primero los programas y luego las pantallas y los ajustes, hasta donde quepa. Las pruebas y los documentos, no. */
export async function leeTodo(cod, tope = TOPE) {
  const orden = (a) => ({ '.java': 0, '.kt': 0, '.ts': 0, '.tsx': 0, '.js': 0, '.jsx': 0, '.mjs': 0, '.py': 0, '.cs': 0, '.php': 0, '.sql': 0, '.html': 1, '.twig': 1, '.xml': 1, '.kts': 1, '.gradle': 1, '.css': 2, '.scss': 2, '.yaml': 2, '.json': 2 })[extname(a).toLowerCase()];
  const l = cod.archivos().filter((a) => !PRUEBA.test(a) && !/(^|\/)(androidTest|test|diseno|docs?|[Mm]igrations|fixtures)\/|(^|\/)assets\/.*\.json$|^config\/reference\.php$/.test(a) && orden(a) !== undefined).sort((a, b) => orden(a) - orden(b)), dentro = [], fuera = [];
  let texto = '';
  for (const a of l) { const t = `=== ${a}\n${cod.abre(join(cod.raiz, a))[0].replace(/\bAIza[\w-]{30,}/g, 'AIza…').trim()}\n\n`; if (texto.length + t.length > tope) fuera.push(a); else { texto += t; dentro.push(a); } }
  if (!dentro.length) throw new Error('En esa carpeta no hay código que pueda leer');
  return { texto, dentro, fuera };
}

const TEMAS = [
  'cómo funciona: tres cosas que el programa hace a la vista de quien lo usa. Pregunta cómo lo consigue el código, de qué parte a qué parte va.',
  'por qué así: tres líneas de este código que tienen un motivo (una condición, un orden, una clase elegida, un método del ciclo de vida, un hilo aparte). Pregunta por qué están así y no de la manera más sencilla.',
  'qué pasaría si: tres líneas que, si se quitan o se cambian por otra cosa concreta, estropean algo. Pregunta qué vería quien usa el programa y por qué.',
  'puntos débiles: tres cosas que de verdad están mal resueltas o le faltan a este código. Pregunta de forma que el alumno tenga que darse cuenta del problema y decir cómo lo arreglaría, sin decírselo tú.',
];
const frase = (description) => ({ type: 'string', description }), objeto = (properties) => ({ type: 'object', additionalProperties: false, required: Object.keys(properties), properties });
const PROFESOR = (nombre, texto) => `Eres profesor de Desarrollo de Aplicaciones Multiplataforma. Un alumno defiende delante de ti su proyecto, «${nombre}». Este es su código:\n\n${texto}`;

/** Tres preguntas de un tema. Cada una lleva una línea del código, que se comprueba que existe, y las ideas que tiene que decir quien conteste. */
async function tres(cod, nombre, texto, tema, ya) {
  const r = await pregunta(`${PROFESOR(nombre, texto)}Prepara tres preguntas para saber si entiende su propio código. El tema de estas tres es ${tema}

- Son sobre este código en concreto, no teoría suelta, y cada una sobre algo distinto.
- Se contestan en dos a cinco frases. Nada de aprenderse de memoria nombres, números o colores.
- La pregunta no da pistas de la respuesta.
- Las claves son lo que tiene que decir sí o sí una buena respuesta: de dos a cuatro ideas, cada una en una frase, y todas ciertas en este código. Nada que la pregunta no pida.
${ya.length ? `\nYa están hechas estas, no las repitas ni preguntes por lo mismo:\n${ya.map((p) => `- ${p.pregunta}`).join('\n')}` : ''}`, [], objeto({ preguntas: { type: 'array', minItems: 3, maxItems: 3, items: objeto({
    archivo: frase('La ruta del archivo del que va la pregunta, como sale detrás de ==='), linea: frase('Una línea de ese archivo copiada tal cual: la que el alumno tendrá delante al contestar'), pregunta: frase('La pregunta, hablándole de tú'), claves: { type: 'array', minItems: 2, maxItems: 4, items: { type: 'string' } }, respuesta: frase('Una buena respuesta, como la diría un alumno que lo entiende, en dos a cinco frases') }) } }));
  return r.preguntas.flatMap((p) => {
    let archivo; try { [, archivo] = cod.suyo(p.archivo); } catch { return []; }
    const l = cod.abre(join(cod.raiz, archivo))[0].split('\n'), n = l.findIndex((x) => llano(x) && llano(x) === llano(p.linea)) + 1 || l.findIndex((x) => llano(p.linea).length > 7 && llano(x).includes(llano(p.linea))) + 1;
    return n ? [{ ...p, archivo, linea: n }] : [];
  });
}

/** Otro profesor la mira sin saber quién la ha hecho: quita las claves que no son verdad. Si no quedan dos, la pregunta no vale. */
async function repasa(nombre, texto, p) {
  const r = await pregunta(`${PROFESOR(nombre, texto)}Otro profesor ha preparado esta pregunta sobre ${p.archivo}, línea ${p.linea}:
«${p.pregunta}»
Y espera que el alumno diga:
${p.claves.map((c, i) => `${i + 1}. ${c}`).join('\n')}

Compruébalo con el código delante, idea por idea: ¿es verdad en este código, sin exagerar, y responde a lo que se pregunta? Si hay algo que no es exactamente así, es falsa.`, [], objeto({ ideas: { type: 'array', minItems: p.claves.length, maxItems: p.claves.length, items: objeto({ porque: frase('En qué parte del código se ve, o qué es lo que no cuadra'), es: { type: 'string', enum: ['cierta', 'falsa'] } }) } }));
  return { ...p, claves: p.claves.filter((_, i) => r.ideas[i].es === 'cierta') };
}

const VALE = { dicha: 1, 'a medias': 0.5, falta: 0 };
/** Pone nota a lo que ha contestado: idea por idea, con lo que haya dicho que no es verdad y, la primera vez, otra pregunta que le ayude a llegar. */
export async function corrige(p, trozo, dichos, pide = pregunta) {
  const r = await pide(`Un alumno defiende su proyecto de programación. Le preguntan: «${p.pregunta}»

El código que tiene delante, ${p.archivo}:
${trozo}

Una buena respuesta diría estas ideas:
${p.claves.map((c, i) => `${i + 1}. ${c}`).join('\n')}

Lo que ha contestado:
<<<
${dichos.join('\n\nDespués, al insistirle, ha añadido:\n')}
>>>

Mira idea por idea si la ha dicho:
- «dicha» si lo que ha escrito quiere decir lo mismo, aunque use otras palabras, no diga el nombre técnico o tenga faltas.
- «a medias» si se acerca pero le falta la parte importante.
- «falta» si no la dice. Repetir la pregunta o hablar en general no cuenta. No des por dicho lo que tú sabes y él no ha escrito.
Si ha dicho algo que no es verdad, explícalo en error; si no, déjalo vacío.
En comentario háblale de tú, en una o dos frases: qué ha estado bien y qué le falta entender.
En insiste, una pregunta corta que le ayude a llegar a lo que le falta sin decírselo. Si no le falta nada, vacío.`, [], objeto({ ideas: { type: 'array', minItems: p.claves.length, maxItems: p.claves.length, items: objeto({ porque: frase('Qué ha dicho de eso, en pocas palabras'), nota: { type: 'string', enum: Object.keys(VALE) } }) }, error: frase('Lo que ha dicho que no es verdad, y cómo es'), comentario: frase('Para el alumno'), insiste: frase('Otra pregunta') }));
  const nota = r.ideas.reduce((s, x) => s + VALE[x.nota], 0) / r.ideas.length * 10;
  return { ideas: r.ideas.map((x, i) => ({ ...x, clave: p.claves[i] })), error: r.error.trim(), comentario: r.comentario, insiste: nota < 10 && dichos.length < 2 ? r.insiste.trim() : '', nota };
}

/** Las que tocan hoy: primero las que la última vez no llegaron a siete, y luego las que nunca han salido. */
export const tocan = (l) => { const ultima = (p) => p.intentos?.at(-1)?.nota; return [...l.filter((p) => ultima(p) < 7), ...l.filter((p) => ultima(p) === undefined)].slice(0, TANTAS); };

/** Abre el tribunal para esa carpeta. `ideas` son las llamadas a Qwen4, para poder probarlo sin él. */
export async function tribunal(carpeta, { puerto = PUERTO, guarda = join(AQUI, 'tribunales'), avisa = console.log, ideas = { tres, repasa, corrige } } = {}) {
  carpeta = resolve(carpeta);
  const cod = codigo(carpeta), nombre = nombreDe(carpeta), hoja = join(guarda, `${nombre}.json`), { texto, dentro, fuera } = await leeTodo(cod);
  await mkdir(guarda, { recursive: true });
  const todas = await readFile(hoja, 'utf8').then(JSON.parse, () => []), hoy = [], salva = () => writeFile(hoja, JSON.stringify(todas, null, 1));
  const trozo = (p, lados) => { const l = cod.abre(join(cod.raiz, p.archivo))[0].split('\n'), desde = Math.max(1, p.linea - lados); return { desde, lineas: l.slice(desde - 1, p.linea + lados) }; };
  let preparando = false, fallo = '', corrigiendo = Promise.resolve(), listo;
  // Se van preparando mientras contesta. Qwen4 hace una cosa cada vez: si hay una respuesta por corregir, va antes.
  const prepara = async () => {
    for (let vuelta = 0; hoy.length < TANTAS && vuelta < TEMAS.length * 2; vuelta++) {
      await corrigiendo;
      for (const p of await ideas.tres(cod, nombre, texto, TEMAS[vuelta % TEMAS.length], todas)) {
        await corrigiendo;
        const buena = await ideas.repasa(nombre, texto, p);
        if (buena.claves.length < 2) { avisa(`  Descartada: ${p.pregunta}`); continue; }
        todas.push(buena); await salva();
        if (hoy.length < TANTAS) hoy.push(buena);
        avisa(`  ${hoy.length}. ${buena.pregunta}`);
      }
    }
  };
  const empieza = () => {
    hoy.splice(0, hoy.length, ...tocan(todas));
    if (preparando || hoy.length === TANTAS) return;
    preparando = true; fallo = '';
    listo = prepara().catch((e) => { fallo = e.message; avisa(`No he podido preparar más preguntas: ${e.message}`); }).finally(() => { preparando = false; });
  };
  empieza();
  const web = viste(await readFile(join(AQUI, 'tribunal.html'), 'utf8'));
  const s = servidor(async (q, r) => {
    const da = (x, n = 200) => r.writeHead(n, { 'content-type': 'application/json' }).end(JSON.stringify(x));
    if (q.headers.host !== `127.0.0.1:${s.address().port}` || (q.headers.origin && q.headers.origin !== `http://${q.headers.host}`)) return r.writeHead(403).end(); // solo esta página, no otra que esté abierta en el navegador
    if (q.url === '/') return r.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }).end(web);
    const resumen = () => ({ nombre, archivos: dentro.length, fuera: fuera.length, lineas: texto.split('\n').length, tantas: TANTAS, preparando, fallo, preguntas: hoy.map((p) => ({ pregunta: p.pregunta, archivo: p.archivo, linea: p.linea, repetida: !!p.intentos?.length, ...trozo(p, 40) })) });
    if (q.url === '/preguntas') return da(resumen());
    if (q.method === 'POST' && q.url === '/otra') { empieza(); return da(resumen()); }
    if (q.method !== 'POST' || q.url !== '/responde') return r.writeHead(404).end();
    let cuerpo = ''; for await (const x of q) cuerpo += x;
    const { n, dichos } = JSON.parse(cuerpo), p = hoy[n];
    if (!p || !Array.isArray(dichos)) return da({ fallo: 'Esa pregunta no existe' }, 400);
    const nada = { ideas: p.claves.map((clave) => ({ clave, nota: 'falta', porque: '' })), error: '', comentario: '', insiste: '', nota: 0 };
    const nota = dichos.length ? ideas.corrige(p, trozo(p, 25).lineas.join('\n'), dichos.map((d) => String(d).slice(0, 4000))) : Promise.resolve(nada);
    corrigiendo = nota.catch(() => {});
    try {
      const c = await nota;
      if (dichos.length > 1) p.intentos.pop(); // la segunda respuesta a la misma pregunta cuenta como una sola
      (p.intentos ??= []).push({ cuando: new Date().toISOString(), dichos, nota: c.nota }); await salva();
      da({ ...c, respuesta: p.respuesta });
    } catch (e) { da({ fallo: `No se ha podido corregir: ${e.message}` }, 500); }
  });
  await new Promise((ok, mal) => s.on('error', (e) => mal(e.code === 'EADDRINUSE' ? new Error('ya hay otro tribunal abierto') : e)).listen(puerto, '127.0.0.1', ok));
  return { url: `http://127.0.0.1:${s.address().port}/`, s, hoy, todas, listo: () => listo };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const carpeta = process.argv[2];
  if (!carpeta) { console.log('Falta la carpeta del proyecto.'); process.exit(1); }
  await enciende();
  const { url } = await tribunal(carpeta);
  console.log(`\n${url}\nPara acabar, cierra esta ventana.\n`);
  spawn('explorer.exe', [url]);
}
