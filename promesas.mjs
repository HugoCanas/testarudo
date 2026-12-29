// SIN TERMINAR: todavía no lo usa nada de Testarudo ni tiene pruebas.
// Una vuelta guiada para la IA de cada uno. En vez de dejarla sola con «encuentra fallos», el programa le hace preguntas cortas, de promesa en promesa:
// qué promete la web, cómo se comprueba, qué ha salido y si cuadra. Cada pregunta cabe en una IA pequeña, y al final se sabe también lo que sí cumple.
import { createWriteStream } from 'node:fs';
import { flojo, turno } from './ia.mjs';
import { corta } from './pantalla.mjs';

const texto = (description) => ({ type: 'string', description }), objeto = (properties, required = Object.keys(properties)) => ({ type: 'object', additionalProperties: false, required, properties });
const PLAN = objeto({ lista: { type: 'array', items: objeto({ promesa: texto('la frase que lo promete, copiada tal cual; si no hay ninguna, lo que daría por hecho cualquiera'), comprobar: texto('qué hacer y qué tiene que salir, con datos concretos') }) } });
const JUICIO = objeto({ tendria: texto('qué tendría que salir según la promesa, con la cuenta hecha'), sale: texto('qué ha salido de verdad, copiado de arriba'), cumple: { type: 'string', enum: ['si', 'no', 'no se ha comprobado'] }, paso: { type: 'integer', description: 'el número del paso donde se ve' }, titulo: texto('si no cumple, qué falla, en una frase corta; si cumple, vacío') });
const DUDA = objeto({ cuenta: texto('la cuenta hecha otra vez, o por qué sí o por qué no'), es_fallo: { type: 'boolean' }, repetido: { type: 'boolean', description: 'si es el mismo que otro de los ya apuntados' } });

/** Lo que un buen probador mira siempre, si la pantalla tiene con qué: [lo que hay en la pantalla, la promesa, cómo comprobarla]. */
const SIEMPRE = [
  [/total|subtotal|importe|a pagar|suma\b/i, 'El total cuadra', 'Añade dos cosas distintas, con cantidades de 2 o más si se puede y con precios distintos, y haz la cuenta de lo que tiene que dar.'],
  [/quitar|borrar|eliminar|remove|delete|a[ñn]ad|\badd\b/i, 'Al quitar una cosa se va esa, y no otra', 'Añade tres cosas distintas y quita la segunda: tienen que quedar la primera y la tercera.'],
  [/guard|recuerd|\bsave/i, 'Lo que se guarda sigue ahí al volver', 'Añade o cambia algo, recarga la página y mira si sigue.'],
  [/busca|filtr|search/i, 'Buscar encuentra lo que hay', 'Busca algo que esté, escrito en mayúsculas, y luego algo que no esté.'],
  [/orden(a|ar|ado)|sort/i, 'Ordenar pone cada cosa en su sitio', 'Con tres cosas o más, ordena y mira el orden. Con números, 10 va detrás de 9.'],
  [/spinbutton/, 'Las cantidades imposibles no se aceptan', 'Prueba con una cantidad negativa y con cero.'],
];

const pantallaDe = (t) => /\nLa pantalla ahora:\n([\s\S]*?)(?:\nSin tocar todavía|$)/.exec(t)?.[1] ?? '', pasosDe = (t) => t.replace(/^Pasada .*\n/, '').replace(/\nLa pantalla ahora:[\s\S]*$/, '');
const llano = (t) => t.toLowerCase().normalize('NFD').replace(/[^a-z0-9ñ ]+/g, '').trim();

/** Comprueba con esa IA lo que promete la web, una cosa cada vez, y apunta en el cuaderno `c` lo que no cumple. Devuelve lo mismo que una vuelta normal y, además, `comprobado`: [{ promesa, cumple, pasada, titulo }]. */
export async function guiada(ia, c, { promesas = '', nota = '', registro, usa, avisa = () => {}, trae, tope = 40 * 60000, cuantas = 10 } = {}) {
  const sale = registro && createWriteStream(registro), anota = (x) => sale?.write(`${JSON.stringify(x)}\n`), empieza = Date.now(), t = { leido: 0, recordado: 0, escrito: 0, leyendo: 0, escribiendo: 0 }, comprobado = [], usar = c.herramientas.find((h) => h.name === 'usar'); let usando = 0, corte = '', faltan = [];
  const suma = (r) => { for (const k in t) t[k] += r.cuenta[k] ?? 0; return r; };
  const pregunta = async (q, forma, mas = 1500) => { const r = suma(await turno(ia, [{ role: 'user', content: `${q}\n\nContesta solo con un JSON con estos campos, en este orden:\n${enseñaForma(forma)}` }], { forma, tope: mas, trae })), v = flojo(r.dice.replace(/^[^[{]*/, '')); anota({ type: 'pregunta', q: corta(q, 6000), dice: v, ...r.cuenta }); return v; };
  const prueba = async (args) => { const desde = Date.now(), h = await usa({ name: 'usar', arguments: { ...args, pantalla: true } }); usando += Date.now() - desde; anota({ type: 'usa', pasos: args.pasos, texto: h.texto }); return { texto: h.texto, n: Number(/^Pasada (\d+)/.exec(h.texto)?.[1]) }; };

  /** Hace los pasos que haga falta para esa promesa. Devuelve la última pasada que ha salido entera. */
  async function intenta(x, inicio, falta) {
    const mensajes = [{ role: 'system', content: 'Usas una web como una persona, para comprobar una sola cosa. Trabajas con la herramienta usar: cada vez que la llamas, la web se abre de cero y se hacen todos los pasos seguidos.' }, { role: 'user', content: `La pantalla al abrirla:\n<<<\n${inicio}\n>>>\n\nLo que promete: «${x.promesa}»\nCómo comprobarlo: ${x.comprobar}${falta ? `\nAntes no ha bastado con esto: ${falta}` : ''}${nota ? `\n${nota}` : ''}\n\nLlama una vez a usar con todos los pasos, desde el principio. Los controles se llaman como en la pantalla. Usa datos concretos y cantidades distintas de 1.` }]; let buena, nada = 0;
    for (let i = 0; i < 4; i++) {
      const r = suma(await turno(ia, mensajes, { herramientas: [usar], tope: 1500, trae, suelta: 0.2 + i * 0.2 })), p = r.llama[0]?.arguments.pasos; anota({ type: 'ia', dice: r.dice, pide: r.llama.map((y) => [y.name, y.arguments]), ...r.cuenta });
      if (!p?.length) { if (buena || ++nada > 1) break; mensajes.push({ role: 'assistant', content: r.dice || '…' }, { role: 'user', content: 'Llama a la herramienta usar con los pasos.' }); continue; }
      avisa(p); const h = await prueba({ pasos: p }), mal = /^(?:\d+\. .*)?(?:NO SE PUEDE|No se ha podido|no (?:encuentro|hay)|Error:)/im.test(pasosDe(h.texto)) || c.pasadas[h.n - 1]?.hechos.at(-1)?.error; if (!mal && h.n) buena = h;
      if (!mal && h.n) break; mensajes.push({ role: 'assistant', content: r.dice, tool_calls: r.llama.slice(0, 1) }, { role: 'tool', id: r.llama[0].id, name: 'usar', content: `${corta(h.texto, 3500)}\n\nAlgo no se ha podido hacer. Corrige ese paso y llama otra vez a usar con todos los pasos.` });
    }
    return buena;
  }
  const juzga = (x, h) => pregunta(`Se ha probado una web. Estos son los pasos, y detrás de cada → lo que ha cambiado en la pantalla:\n<<<\n${corta(pasosDe(h.texto), 5000)}\n>>>\n\nLa pantalla al final:\n<<<\n${corta(pantallaDe(h.texto), 2500)}\n>>>\n\nLo que promete: «${x.promesa}»\nLo que se quería comprobar: ${x.comprobar}\n\nPrimero di qué tendría que salir con esos datos, haciendo la cuenta. Después mira qué ha salido de verdad. Si los pasos no sirven para saberlo, no se ha comprobado.`, JUICIO);
  const segura = (x, h, j) => pregunta(`Alguien ha probado una web y dice que tiene un fallo. Comprueba si tiene razón, sin fiarte: haz tú la cuenta.\n\nLos pasos, y lo que ha cambiado con cada uno:\n<<<\n${corta(pasosDe(h.texto), 5000)}\n>>>\n\nLo que promete la web: «${x.promesa}»\nEl fallo que dice: ${j.titulo}\nTendría que salir: ${j.tendria}\nHa salido: ${j.sale}\n\nNo es un fallo si lo que ha salido es lo correcto, si el número está bien, si es solo un gusto o si los pasos no lo demuestran.${c.fallos.length ? `\n\nYa apuntados:\n${c.fallos.map((f, i) => `${i + 1}. ${f.titulo}`).join('\n')}` : ''}`, DUDA);

  try {
    const inicio = pantallaDe((await prueba({ pasos: [] })).texto) || '(vacía)', que = `${inicio}\n${promesas}`;
    const plan = await pregunta(`Esto es una web, vista como texto:\n<<<\n${corta(inicio, 6000)}\n>>>\n${promesas ? `\nY esto es lo que cuenta su dueño. Lo que habla de código no importa:\n<<<\n${corta(promesas, 5000)}\n>>>\n` : ''}\nHaz la lista de lo que hay que comprobar para saber si hace lo que promete, usándola como una persona. De 3 a 8 cosas, la más importante primero, y cada una distinta. Fíjate en las frases que prometen algo.`, PLAN, 2500).catch((e) => { anota({ type: 'pregunta', error: e.message }); return { lista: [] }; });
    const cola = [], pon = (promesa, comprobar) => { if (typeof promesa === 'string' && promesa.trim() && !cola.some((y) => llano(y.promesa) === llano(promesa))) cola.push({ promesa: promesa.replace(/^[«"']+|[»"']+$/g, '').trim(), comprobar: String(comprobar ?? '') }); };
    for (const [r, promesa, comprobar] of SIEMPRE) if (r.test(que)) pon(promesa, comprobar);
    for (const x of [plan?.lista].flat().filter(Boolean)) pon(x.promesa, x.comprobar);
    avisa(undefined, cola.slice(0, cuantas).map((x) => x.promesa)); faltan = cola.slice(0, cuantas);
    while (faltan.length) {
      if (Date.now() - empieza > tope) break;
      const [x] = faltan; let h = await intenta(x, inicio), j = h && (await juzga(x, h));
      if (h && j.cumple === 'no se ha comprobado') { h = await intenta(x, inicio, j.tendria) ?? h; j = await juzga(x, h); }
      faltan.shift(); if (!h) { comprobado.push({ ...x, cumple: undefined }); continue; }
      if (j.cumple !== 'no') { comprobado.push({ ...x, cumple: j.cumple === 'si' ? true : undefined, pasada: h.n }); continue; }
      const d = await segura(x, h, j); if (!d.es_fallo || d.repetido) { comprobado.push({ ...x, cumple: d.repetido ? false : undefined, pasada: h.n, duda: d.cuenta }); continue; }
      const paso = c.pasadas[h.n - 1].hechos.length, nota = { titulo: corta(j.titulo || `No cumple: ${x.promesa}`, 160), pasada: h.n, paso: Math.min(Math.max(1, j.paso || paso), paso), promesa: x.promesa, esperado: j.tendria, obtenido: j.sale };
      let r; for (let i = 0; i < 2; i++) { r = await usa({ name: 'apuntar', arguments: nota }); if (!/^Todavía no lo apunto/.test(r.texto)) break; } anota({ type: 'usa', name: 'apuntar', nota, texto: r.texto }); comprobado.push({ ...x, cumple: false, pasada: h.n, titulo: nota.titulo, apuntado: /^Se repite siempre/.test(r.texto) });
    }
  } catch (e) { corte = e.message; }
  const tiempo = { total: Date.now() - empieza, usando, ...(t.escribiendo ? t : {}), modelo: ia.modelo }; anota({ type: 'result', text: '', comprobado, ...(corte && { error: corte }) }); if (sale) await new Promise((ok) => sale.end(ok));
  return { salida: corte ? 1 : 0, registro, tiempo, dice: '', corte, comprobado, medias: faltan.length ? `Falta por comprobar:\n${faltan.map((x) => `- ${x.promesa}: ${x.comprobar}`).join('\n')}` : '' };
}
const enseñaForma = (f) => (f.type === 'object' ? `{${Object.entries(f.properties).map(([k, v]) => `"${k}": ${enseñaForma(v)}`).join(', ')}}` : f.type === 'array' ? `[${enseñaForma(f.items)}, …]` : f.enum ? f.enum.map((x) => JSON.stringify(x)).join(' o ') : f.type === 'boolean' ? `true o false${f.description ? ` ‹${f.description}›` : ''}` : f.type === 'integer' ? `número ‹${f.description}›` : `"‹${f.description}›"`);
