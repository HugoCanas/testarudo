// El Simulacro: escribe un examen práctico nuevo sobre un proyecto, para practicar, con su tiempo y sus puntos. Luego lo corrige el Examinador.
// node simulacro.mjs CARPETA [EXAMEN_DE_MUESTRA(.pdf .md .txt)] [MINUTOS] [--abre]
import { spawn } from 'node:child_process';
import { statSync } from 'node:fs';
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { codigo, nombreDe } from './codigo.mjs';
import { enunciado } from './examina.mjs';
import { pagina, seguro } from './informe.mjs';
import { enciende, pregunta } from './testarudo.mjs';
import { leeTodo } from './tribunal.mjs';

const AQUI = dirname(fileURLToPath(import.meta.url)), CUANTOS = 5, RONDAS = 4;
const frase = (description) => ({ type: 'string', description }), objeto = (properties) => ({ type: 'object', additionalProperties: false, required: Object.keys(properties), properties });
const n = (x) => x.toLocaleString('es-ES', { maximumFractionDigits: 2 });

const PROFESOR = (nombre, texto) => `Eres profesor de Desarrollo de Aplicaciones Multiplataforma. En tus exámenes prácticos cada alumno añade cosas nuevas a su propio proyecto. Este es el código del proyecto de un alumno, «${nombre}»:\n\n${texto}`;

/** Ejercicios nuevos para completar el examen. `ya` son los que se quedan y `malos` los que no han valido, con su porqué. */
async function propone(profe, muestra, minutos, ya, malos, pide) {
  const faltan = CUANTOS - ya.length, quedan = minutos - ya.reduce((s, e) => s + e.minutos, 0);
  const r = await pide(`${profe}${muestra ? `Así son los exámenes de su clase. Copia su estilo, su nivel y la clase de cosas que piden, pero no sus ejercicios:\n<<<\n${muestra.slice(0, 12000)}\n>>>\n\n` : ''}Escribe ${ya.length ? `${faltan} ejercicios para acabar su examen` : `un examen de ${faltan} ejercicios`}, de menos a más difícil. Entre todos tienen que poder hacerse en ${quedan} minutos, conociendo el proyecto.

- Cada ejercicio pide una cosa nueva que se nota al usar el programa y que el proyecto todavía no hace. Aprovecha lo que ya hay (sus pantallas, sus datos) y se hace con lo que ya usa el proyecto, sin descargar nada, sin cuentas y sin servidores nuevos.
- Dice exactamente qué tiene que pasar, con los textos que salen y los casos que importan (si está vacío, si se repite, si se cancela), para que dos profesores pusieran la misma nota. No dice cómo hacerlo ni en qué archivo.
- Los criterios son lo que se mira para poner la nota: de dos a cuatro cosas que pide el enunciado y que se comprueban usando el programa, cada una en una frase y sin repetirse.
- Cada ejercicio va de una cosa distinta y se puede hacer sin haber hecho los otros.${ya.length ? `\n\nYa están puestos estos:\n${ya.map((e) => `- ${e.titulo}: ${e.enunciado}`).join('\n')}` : ''}${malos.length ? `\n\nEstos no han valido, no los repitas:\n${malos.map((e) => `- ${e.titulo}: ${e.pega}`).join('\n')}` : ''}`, [], objeto({ ejercicios: { type: 'array', minItems: faltan, maxItems: faltan, items: objeto({
    titulo: frase('Lo que se añade, en pocas palabras'), enunciado: frase('Qué hay que añadir y cómo se tiene que portar, en tres a seis frases, hablándole de tú'), minutos: { type: 'integer', minimum: 5, maximum: 60 },
    criterios: { type: 'array', minItems: 2, maxItems: 4, items: objeto({ que: frase('Lo que se comprueba'), peso: { type: 'integer', minimum: 1, maximum: 4, description: 'Cuánto vale al lado de los demás criterios del examen' } }) },
    pista: frase('Una ayuda para quien se atasque: qué parte de su propio proyecto se parece a esto, sin darle la solución') }) } }), { tope: 9000 });
  return r.ejercicios;
}

/** Otro profesor lo lee con el código delante: si el proyecto ya lo hace, o no se entiende, o no se puede hacer, fuera. */
const repasa = (profe, e, pide) => pide(`${profe}Otro profesor propone este ejercicio para su examen:

${e.titulo}
${e.enunciado}
Se comprueba:
${e.criterios.map((c) => `- ${c.que}`).join('\n')}

Compruébalo con el código delante. No vale si el proyecto ya hace eso, entero o casi entero; si pide algo que con este proyecto no se puede hacer sin descargar librerías o sin un servidor nuevo; si se apoya en una pantalla o un dato que el proyecto no tiene; o si no se sabe exactamente qué tiene que pasar.`, [], objeto({ mirado: frase('Qué hay ya en el código que tenga que ver con esto, con el nombre del archivo'), veredicto: { type: 'string', enum: ['vale', 'ya lo hace', 'imposible', 'confuso'] }, pega: frase('Si no vale, por qué, en una frase. Si vale, vacío') }));

/** Reparte los 10 puntos según los pesos, en cuartos, y que sumen justo 10. */
export function puntua(ejercicios) {
  const todos = ejercicios.flatMap((e) => e.criterios), suma = todos.reduce((s, c) => s + c.peso, 0);
  for (const c of todos) c.puntos = Math.max(0.25, Math.round((c.peso / suma) * 40) / 4);
  for (let sobra = todos.reduce((s, c) => s + c.puntos, 0) - 10; sobra; sobra -= Math.sign(sobra) * 0.25) todos.toSorted((a, b) => (b.puntos - a.puntos) * Math.sign(sobra))[0].puntos -= Math.sign(sobra) * 0.25;
  return ejercicios.map((e) => ({ ...e, puntos: e.criterios.reduce((s, c) => s + c.puntos, 0) }));
}

/** Escribe el examen de un proyecto y lo deja en `destino`: examen.md, que es lo que lee el Examinador, e index.html con el reloj. */
export async function simulacro({ carpeta, muestra = '', minutos = 120, destino, avisa = console.log, pide = pregunta }) {
  const nombre = nombreDe(carpeta), profe = PROFESOR(nombre, (await leeTodo(codigo(carpeta))).texto), ya = [], malos = [];
  for (let vez = 0; vez < RONDAS && ya.length < CUANTOS; vez++) {
    avisa(ya.length ? `Faltan ${CUANTOS - ya.length}` : 'Leo el proyecto y escribo el examen');
    for (const e of await propone(profe, muestra, minutos, ya, malos, pide)) {
      const r = await repasa(profe, e, pide);
      if (r.veredicto === 'vale') ya.push(e); else malos.push({ ...e, pega: r.pega || r.mirado });
      avisa(`   ${r.veredicto === 'vale' ? 'Vale' : `Fuera, ${r.veredicto}`}: ${e.titulo}${r.veredicto === 'vale' ? '' : ` (${r.pega || r.mirado})`}`);
    }
  }
  if (ya.length < 3) throw new Error('No he conseguido escribir un examen que valga para ese proyecto');
  const ejercicios = puntua(ya.sort((a, b) => a.minutos - b.minutos)), total = Math.ceil(ejercicios.reduce((s, e) => s + e.minutos, 0) / 5) * 5;
  await mkdir(destino, { recursive: true });
  await writeFile(join(destino, 'examen.json'), JSON.stringify({ nombre, carpeta: resolve(carpeta), minutos: total, ejercicios, malos }, null, 1));
  await writeFile(join(destino, 'examen.md'), `# Examen práctico: ${nombre}\n\nTiempo: ${total} minutos. Se añade todo a tu propio proyecto.\n\n${ejercicios.map((e, i) => `## Ejercicio ${i + 1}. ${e.titulo} (${n(e.puntos)} puntos)\n\n${e.enunciado}\n\nSe comprueba:\n${e.criterios.map((c) => `- ${c.que} (${n(c.puntos)} puntos)`).join('\n')}`).join('\n\n')}\n`);
  const f = join(destino, 'index.html');
  await writeFile(f, hoja({ nombre, total, ejercicios }));
  return { pagina: f, ejercicios, total, malos };
}

const hoja = ({ nombre, total, ejercicios }) => pagina(`${seguro(nombre)}: examen de práctica`, `<style>
.reloj{position:sticky;top:0;z-index:1;background:var(--fondo);border-bottom:1px solid var(--raya)}.reloj>div{width:min(84rem,100% - 2.5rem);margin-inline:auto;display:flex;flex-wrap:wrap;align-items:center;gap:.4rem 1.5rem;padding-block:.6rem}
.reloj strong{font:600 1.75rem/1.2 var(--titulos);font-variant-numeric:tabular-nums}.reloj .juntos{margin:0}.acabado strong{color:var(--rojo)}
.fallo{scroll-margin-top:5rem}.fallo p{max-width:68ch;margin:0 0 1.25rem;white-space:pre-line}.vale{margin:0 0 1.25rem;padding:0;list-style:none;max-width:68ch}.vale li{display:grid;grid-template-columns:4.5rem 1fr;padding-block:.35rem;border-top:1px solid var(--raya)}.vale b{font-variant-numeric:tabular-nums}
.dato{color:var(--floja)}details p{margin-top:.75rem!important}
@media print{.reloj,details,footer{display:none}header{background:none;color:inherit;padding-block:0 1.5rem}main{padding-block:0}h1{font-size:2rem}.fallo{break-inside:avoid}.fallo+.fallo{margin-top:2rem}body{font-size:11pt}}
</style><header><div><h1>Examen de práctica</h1><p>${seguro(nombre)} · ${total} minutos · ${ejercicios.length} ejercicios · 10 puntos</p><p>Se hace sobre tu propio proyecto: guarda antes una copia. Puedes hacerlos en el orden que quieras.</p>
<ol class="indice">${ejercicios.map((e, i) => `<li><a href="#e${i + 1}"><span>${i + 1}</span><span>${seguro(e.titulo)} (${n(e.puntos)})</span></a></li>`).join('')}</ol></div></header>
<div class="reloj" id="reloj"><div><strong id="queda" role="timer"></strong><button type="button" class="juntos" id="boton">Empezar</button><span class="dato" id="dice" role="status"></span></div></div>
<main>${ejercicios.map((e, i) => `<article class="fallo" id="e${i + 1}"><h2><span class="num">${i + 1}</span><span>${seguro(e.titulo)}</span></h2><p class="dato">${n(e.puntos)} ${e.puntos === 1 ? 'punto' : 'puntos'}, unos ${e.minutos} minutos</p><p>${seguro(e.enunciado)}</p><ul class="vale">${e.criterios.map((c) => `<li><b>${n(c.puntos)}</b><span>${seguro(c.que)}</span></li>`).join('')}</ul><details><summary>Una pista</summary><p>${seguro(e.pista)}</p></details></article>`).join('')}</main>
<footer>Al acabar, arrastra juntos la carpeta de tu proyecto y el archivo examen.md de esta carpeta encima de examinar.bat, y te lo corrige. Lo ha escrito una IA en este PC leyendo tu código: si algo no tiene sentido, no es culpa tuya.</footer>
<script type="module">
const TODO = ${total * 60}, clave = 'reloj ' + location.pathname, $ = (id) => document.getElementById(id), forma = new Intl.DurationFormat('es', { style: 'digital', hoursDisplay: 'auto' });
let r = { queda: TODO }; try { r = JSON.parse(localStorage.getItem(clave)) ?? r; } catch { /* sin permiso para guardar: el reloj va igual */ }
const queda = () => Math.max(0, Math.round(r.fin ? (r.fin - Date.now()) / 1000 : r.queda)), guarda = () => { try { localStorage.setItem(clave, JSON.stringify(r)); } catch {} };
function pinta() {
  const s = queda(), t = forma.format({ hours: Math.floor(s / 3600), minutes: Math.floor(s / 60) % 60, seconds: s % 60 });
  $('queda').textContent = t; $('reloj').className = s ? 'reloj' : 'reloj acabado'; document.title = r.fin && s ? t + ' · Examen' : 'Examen de práctica';
  $('boton').textContent = !s ? 'Empezar de nuevo' : r.fin ? 'Pausar' : s < TODO ? 'Seguir' : 'Empezar';
  const d = !s ? 'Se acabó el tiempo.' : r.fin && s <= 600 ? 'Quedan menos de diez minutos.' : ''; if ($('dice').textContent !== d) $('dice').textContent = d;
}
$('boton').onclick = () => { const s = queda(); r = !s ? { queda: TODO } : r.fin ? { queda: s } : { fin: Date.now() + s * 1000 }; guarda(); pinta(); };
pinta(); setInterval(pinta, 500);
</script>`);

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const cosas = process.argv.slice(2).filter((x) => !x.startsWith('--')), minutos = Number(cosas.find((x) => /^\d+$/.test(x)) ?? 120), rutas = cosas.filter((x) => !/^\d+$/.test(x)).map((x) => resolve(x)), carpeta = rutas.find((x) => statSync(x).isDirectory()), muestra = rutas.find((x) => /\.(pdf|md|txt)$/i.test(extname(x)));
  if (!carpeta) { console.log('Falta la carpeta del proyecto.'); process.exit(1); }
  await enciende();
  const { pagina: f, total } = await simulacro({ carpeta, minutos, muestra: muestra && (await enunciado(muestra)), destino: join(AQUI, 'simulacros', `${nombreDe(carpeta)}-${new Date().toLocaleString('sv-SE').replace(/[ :]/g, '-').slice(0, 16)}`) });
  console.log(`\nExamen de ${total} minutos: ${f}`);
  if (process.argv.includes('--abre')) spawn('explorer.exe', [f]);
}
