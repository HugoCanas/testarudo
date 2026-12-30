// La vuelta guiada, para la IA de cada uno. Con «encuentra fallos» a secas, una IA pequeña se pierde. Aquí lleva la prueba el programa: rellena, añade, quita, recarga y hace las cuentas él,
// y a la IA solo le pregunta lo que hay que entender leyendo, de una cosa en una cosa: qué número tendría que salir, qué límite pone esta frase, si esto es un fallo. Al final se sabe también lo que la web sí cumple.
import { createWriteStream } from 'node:fs';
import { conQue } from './casillas.mjs';
import { endereza, flojo, turno } from './ia.mjs';
import { corta, frase, resumen, sinCifras, TOCABLES } from './pantalla.mjs';

const texto = (description) => ({ type: 'string', description }), elige = (l, description) => ({ type: 'string', enum: l, description }), lista = (items, maxItems) => ({ type: 'array', maxItems, items }), objeto = (properties) => ({ type: 'object', additionalProperties: false, required: Object.keys(properties), properties });
const DUDA = objeto({ porque: texto('en una frase corta, por qué sí o por qué no'), es_fallo: { type: 'boolean' } });
const ACEPTA = objeto({ porque: texto('en una frase corta, qué dice la frase de ese valor'), tiene_que: { type: 'string', enum: ['aceptarlo', 'aceptarlo sin la ventaja', 'no aceptarlo'] } });
const FRASE = objeto({ es: { type: 'string', enum: ['una norma', 'algo gratis o con descuento', 'otra cosa'] } });
const RAZON = objeto({ porque: texto('en una frase, qué es ese número y cómo se saca'), razon: { type: 'string', enum: ['la web', 'la persona', 'no se sabe'] } });
const JUICIO = objeto({ tendria: texto('qué tendría que pasar según la frase, en pocas palabras'), pasa: texto('qué ha pasado de verdad, en pocas palabras'), cumple: { type: 'string', enum: ['si', 'no', 'no se sabe'] }, falla: texto('si no cumple, qué falla, en una frase corta; si cumple, vacío') });

// ——— Lo que sabe hacer el programa sin preguntar a nadie ———

/** Hace una cuenta escrita con letras: «2*9 + 10 %». NaN si no es una cuenta. */
export function calcula(t) {
  const s = String(t).split('=')[0].replace(/[€$£]|euros?/gi, '').replace(/[×x]/gi, '*').replace(/[÷:]/g, '/').replace(/[−–]/g, '-').replace(/(\d),(\d)/g, '$1.$2').replace(/%/g, '/100').replace(/\s+/g, ''); let i = 0;
  const uno = () => { if (s[i] === '-') { i++; return -uno(); } if (s[i] === '(') { i++; const v = suma(); if (s[i++] !== ')') return NaN; return v; } const n = /^\d+(\.\d+)?/.exec(s.slice(i))?.[0]; if (!n) return NaN; i += n.length; return Number(n); };
  const por = () => { let v = uno(); while (s[i] === '*' || s[i] === '/') { const o = s[i++], b = uno(); v = o === '*' ? v * b : v / b; } return v; }, suma = () => { let v = por(); while (s[i] === '+' || s[i] === '-') { const o = s[i++], b = por(); v = o === '+' ? v + b : v - b; } return v; };
  const v = suma(); return i === s.length ? v : NaN;
}
const NUMERO = /-?\d{1,3}(?:\.\d{3})+(?:,\d+)?(?!\d)|-?\d+(?:[.,]\d+)?/g;
/** Si ese número, tal como sale en la pantalla, es el de la cuenta. Un céntimo arriba o abajo es el redondeo. */
export const cuadra = (puesto, v) => { const des = /[.,](\d+)$/.exec(puesto)?.[1].length ?? 0, lee = [puesto.replace(/\./g, '').replace(',', '.'), puesto.replace(',', '.')].map(Number); return lee.some((x) => Math.abs(x - v) <= (des ? 1.01 * 10 ** -des : 0.5)); };

const CAJAS = new Set(['textbox', 'searchbox', 'spinbutton', 'combobox']), MARCA = new Set(['checkbox', 'switch']), BUSCA = /busca|filtr|search|find/i, VACIA = /vac[ií]a|limpi|de nuevo|desde cero|reinici|restablec|(borr|elimin|quit)\w* (todo|toda|la|las|los|el)\b|clear|reset/i, QUITA = /quit|borr|elimin|supr|descart|remove|delete|^\s*[x×✕✖🗑]/iu, NUEVA = /nuev|a[ñn]ad|crea|agreg|^\s*\+|\bnew\b|\badd\b/i, PARTE = /hech|complet|marcad|selecc|terminad|acabad|done|selected/i, PENDIENTE = /pendient|(por|sin|que) hacer|falta|remaining|\bleft\b|to.?do\b/i, GUARDA = /guard|recuerd|aunque (la )?cierres|cuando vuelvas|\bsave|remember/i;
const CUANTOS = /cu[aá]nt[oa]s|cantidad|unidad|person|gente|plaza|noche|d[ií]as|horas|veces|copias|entradas|raciones|edad|a[ñn]os|quantity|how many|people/i, DINERO = /precio|importe|euro|€|coste|cuesta|cuenta|gasto|sueldo|price|amount|cost/i, NEGADO = /falta|error|no (se )?(es|son|val|pued|pod|hay)|no v[aá]lid|inv[aá]lid|incorrect|obligatori|tiene que|debe|required|must|please/i, ROTO = /\b(NaN|undefined|Infinity)\b|\[object Object\]|(?:^|: )null\b/;
const COSAS = ['Pera', 'Arroz', 'Miel'], GENTE = ['Rosa', 'Blas', 'Luis'];

const tiene = (e, x) => e.estado.some((y) => y.startsWith(x)), palabras = (e) => [e.nombre, e.valor].filter(Boolean).join(': ');
/** Cómo se llama un control para que no haya duda de cuál es: con su número si hay varios iguales. */
export const señala = (l, e) => { const suyos = l.filter((x) => x.rol === e.rol && (!e.nombre || x.nombre === e.nombre)); return `${e.rol}${e.nombre ? ` "${e.nombre}"` : ''}${suyos.length > 1 || !e.nombre ? ` #${suyos.indexOf(e) + 1}` : ''}`; };
const opciones = (l, e) => { const r = []; for (let i = l.indexOf(e) + 1; l[i]?.nivel > e.nivel; i++) if (l[i].rol === 'option') r.push(l[i]); return r; };
/** Lo que se lee, sin lo que se toca. */
const leido = (l) => l.filter((e, i) => !TOCABLES.has(e.rol) && palabras(e) && (e.valor || !(l[i + 1]?.nivel > e.nivel)));
const renglones = (l) => leido(l).map(palabras), nuevos = (a, b) => { const van = a.map(frase); return b.filter((e) => { const i = van.indexOf(frase(e)); if (i < 0) return true; van.splice(i, 1); return false; }); };

/** Las fichas de una pantalla: unas casillas y el botón que viene detrás. Las de buscar y los botones de vaciar no cuentan. */
export function fichas(l) {
  const sale = []; let cajas = [];
  for (const e of l) {
    if ((CAJAS.has(e.rol) || MARCA.has(e.rol)) && e.rol !== 'searchbox' && !BUSCA.test(e.nombre) && !tiene(e, 'disabled')) cajas.push(e);
    else if (e.rol === 'button' && cajas.length && !tiene(e, 'disabled') && !VACIA.test(e.nombre) && !QUITA.test(e.nombre)) { sale.push({ cajas, boton: e }); cajas = []; }
  }
  if (cajas.some((e) => CAJAS.has(e.rol) && e.rol !== 'combobox')) sale.push({ cajas }); // sin botón: se calcula según se escribe, o con Enter
  return sale;
}
/** Qué se escribe en cada casilla la vez `k`: cosas distintas y números que no se confundan. `n` es el número de casilla de texto. */
function dato(l, e, k, n) {
  if (e.rol === 'combobox') { const o = opciones(l, e), van = o.filter((x) => !/^\s*$|^(elige|selecciona|escoge|choose|select|--)/i.test(x.nombre)); return !o.length ? undefined : (van[k === 2 ? van.length - 1 : k] ?? van.at(-1))?.nombre; }
  if (MARCA.has(e.rol)) return tiene(e, 'checked') || k === 2 || conQue({ tipo: 'checkbox', nombre: e.nombre }) ? 'sí' : 'no'; // marcada, la tercera vez
  if (e.rol === 'spinbutton' || (CUANTOS.test(e.nombre) && !DINERO.test(e.nombre))) return CUANTOS.test(e.nombre) && !/€|euro/i.test(e.nombre) ? ['2', '3', '4'][k] : DINERO.test(e.nombre) ? ['9', '12', '2,5'][k] : ['20', '8', '35'][k];
  if (DINERO.test(e.nombre)) return ['9', '12', '25'][k];
  if (/fecha|\bd[ií]a\b|\bdate\b/i.test(e.nombre)) return ['2030-03-15', '2030-04-20', '2030-05-25'][k];
  const v = conQue({ nombre: e.nombre }); if (/@|^\+?\d|^http/.test(v)) return v; if (n > 0) return [`Bien ${k + 1}`, `Mejor ${k + 1}`, `Normal ${k + 1}`][k];
  return (/nombre|persona|cliente|alumn|invitad|jugador|name/i.test(e.nombre) ? GENTE : COSAS)[k];
}
/** Los pasos para usar esa ficha una vez, y lo que se ha metido, dicho con palabras. `cambia` pone otro valor en alguna casilla: { señal: valor }. */
function usarla(f, k, cambia = {}) {
  const pasos = [], mete = []; let n = 0;
  for (const e of f.cajas) { const en = señala(f.l, e), es = e.rol === 'textbox' && !CUANTOS.test(e.nombre) && !DINERO.test(e.nombre), v = cambia[en] ?? dato(f.l, e, k, es ? n++ : 0); if (v === undefined) continue; mete.push([e.nombre || 'Dato', v]); if (MARCA.has(e.rol)) { if (v === 'sí' && !tiene(e, 'checked')) pasos.push({ accion: 'pulsa', en }); continue; } const op = e.rol === 'combobox' && opciones(f.l, e); if (!op || !op.find((o) => o.nombre === v && tiene(o, 'selected')) || f.van) pasos.push({ accion: op ? 'elige' : 'escribe', en, texto: v }); }
  pasos.push(f.boton ? { accion: 'pulsa', en: señala(f.l, f.boton) } : { accion: 'tecla', texto: 'Enter' }); return { pasos: [...(f.antes ?? []), ...pasos], mete };
}

const ENSEÑA = (f) => (f.type === 'object' ? `{${Object.entries(f.properties).map(([k, v]) => `"${k}": ${ENSEÑA(v)}`).join(', ')}}` : f.type === 'array' ? `[${ENSEÑA(f.items)}, …]` : f.type === 'boolean' ? 'true o false' : f.enum && f.enum.length < 5 && !f.description ? f.enum.map((x) => JSON.stringify(x)).join(' o ') : `"‹${f.description}›"`);
const pasosDe = (t) => t.replace(/^Pasada .*\n/, '').replace(/\n(?:La pantalla ahora|Sin tocar todavía|SALEN PEGADOS|ESTÁ PERO)[\s\S]*$/, '').replace(/(Recarga la página → )NO CAMBIA NADA.*/g, '$1sigue todo igual que antes de recargar').replace(/\n +Fuera de ese control no cambia nada.*/g, '');

/** Prueba la web con esa IA, una pregunta corta cada vez, y apunta en el cuaderno `c` lo que no cumple. Devuelve lo mismo que una vuelta normal y, además, `comprobado`: [{ promesa, cumple, pasada, titulo }]. `cumple` va sin poner si no se ha podido saber; con `opina` lo dice la IA, no el programa, y `sospecha` es lo que le parece que falla. */
export async function guiada(ia, c, { promesas = '', nota = '', raros = [], registro, usa, avisa = () => {}, trae, tope = 40 * 60000, sueltas = 3 } = {}) {
  const sale = registro && createWriteStream(registro), anota = (x) => sale?.write(`${JSON.stringify(x)}\n`), empieza = Date.now(), t = { leido: 0, recordado: 0, escrito: 0, leyendo: 0, escribiendo: 0 }, comprobado = [], dichas = new Set(), miradas = new Set(), cambian = new Set(), { la } = c.manos.COSA; let usando = 0, corte = '', preguntas = 0; const faltan = [];
  const queda = () => Date.now() - empieza < tope;
  const pregunta = async (q, forma, { suelta = 0.1, mas = 700 } = {}) => {
    const r = await turno(ia, [{ role: 'user', content: `${q}\n\nContesta solo con este JSON:\n${ENSEÑA(forma)}` }], { forma, tope: mas, trae, suelta }); for (const k in t) t[k] += r.cuenta[k] ?? 0; preguntas++;
    let v; try { v = flojo(r.dice.replace(/^[^[{]*/, '')); } catch { v = {}; } anota({ type: 'pregunta', q: corta(q, 6000), dice: v, ...r.cuenta }); return v;
  };
  /** Hace esos pasos y devuelve la pasada. `mal`, si alguno no se ha podido dar. */
  const prueba = async (pasos) => {
    const desde = Date.now(), van = c.pasadas.length; avisa(pasos); const h = await usa({ name: 'usar', arguments: { pasos, pantalla: true } }); usando += Date.now() - desde; anota({ type: 'usa', pasos, texto: h.texto }); if (c.pasadas.length === van) throw new Error(h.texto);
    const p = c.pasadas.at(-1), r = { n: c.pasadas.length, l: p.pantalla, texto: h.texto, hechos: p.hechos, mal: p.hechos.find((x) => x.error)?.error, sucesos: p.hechos.flatMap((x) => x.sucesos) }; r.parada = r.sucesos.some((x) => /BLOQUEADO por Testarudo/.test(x)); await rota(r); return r;
  };
  const cumple = (promesa, si, r, mas) => { comprobado.push({ promesa, cumple: si, pasada: r?.n, ...mas }); return si; };
  /** Apunta el fallo, siempre con algo que ha visto el programa y no solo con lo que opina la IA: las herramientas repiten los pasos dos veces, y si no sale siempre lo mismo no cuenta. */
  async function falla(promesa, { titulo, cita = '', esperado, obtenido, paso }, r) {
    const args = { titulo: corta(titulo, 160), pasada: r.n, paso: paso ?? r.hechos.length, promesa: cita, esperado, obtenido }; let x; const desde = Date.now(); if (c.fallos.some((f) => f.titulo === args.titulo)) return cumple(promesa, false, r, { titulo: args.titulo, apuntado: true }); // de una vuelta que se cortó
    for (let i = 0; i < 3; i++) { x = await usa({ name: 'apuntar', arguments: args }); if (!/^Todavía no lo apunto/.test(x.texto)) break; } usando += Date.now() - desde; const si = /^Se repite siempre/.test(x.texto);
    anota({ type: 'usa', name: 'apuntar', nota: args, texto: x.texto }); const ya = si ? comprobado.findIndex((y) => y.promesa === cita && y.cumple) : -1; if (ya >= 0) comprobado.splice(ya, 1); // no puede estar bien lo que acaba de fallar
    return cumple(promesa, si ? false : undefined, r, { titulo: args.titulo, apuntado: si });
  }
  /** Lo que está roto se mire como se mire: un error de la página, o un NaN a la vista. */
  async function rota(r) {
    for (const [i, h] of r.hechos.entries()) for (const x of [...h.sucesos.filter((y) => /^ERROR de la página/.test(y)), ...h.cambios.filter((y) => ROTO.test(y) && !y.includes('textbox'))]) { const k = sinCifras(x.trim()); if (dichas.has(k)) continue; dichas.add(k); await falla('No sale ningún error', { titulo: `Sale «${corta(x.trim().replace(/^\+ \w+: /, ''), 90)}»`, esperado: 'Un resultado que se entienda, o un aviso de lo que hay que corregir', obtenido: x.trim(), paso: i + 1 }, r); }
  }
  const pone = (l) => renglones(l).filter((x) => /\p{L}{3}/u.test(x));
  const web = (l) => `Esto pone en ${la}:\n${corta([...new Set([...pone(l), ...(promesas ? promesas.split('\n').filter((x) => x.trim()) : [])])].map((x) => `- ${x}`).join('\n'), 3500)}`;
  const duda = async (q, veces = 1) => { let d; for (let i = 0; i < veces; i++) { d = await pregunta(q, DUDA, { suelta: 0.1 + i * 0.6 }); if (d.es_fallo !== true) break; } return d; };

  try {
    const ini = await prueba([]), inicio = ini.l, citas = [...new Set(leido(inicio).filter((e) => e.valor).flatMap((e) => e.valor.split(/(?<=[.!?])\s+/)))].filter((x) => x.match(/\p{L}{2,}/gu)?.length > 2); // las frases que se leen: los títulos sueltos no prometen nada
    const cita = (r) => citas.find((x) => r.test(x)) ?? '';

    // 1. Las fichas que funcionan: se rellenan y se mira qué sale
    let l = inicio, antes; const buenas = [], gastadas = new Set();
    if (!fichas(l).length) for (const e of inicio.filter((x) => x.rol === 'button' && NUEVA.test(x.nombre)).slice(0, 2)) { const r = await prueba([{ accion: 'pulsa', en: señala(inicio, e) }]); if (!r.mal && fichas(r.l).length) { l = r.l; antes = [{ accion: 'pulsa', en: señala(inicio, e) }]; break; } }
    for (const f of fichas(l).slice(0, 3)) {
      Object.assign(f, { l, antes }); const u = usarla(f, 0), r = await prueba(u.pasos); if (r.mal || r.parada || r.sucesos.some((x) => /no deja enviarlo/.test(x))) { cumple(`Se puede usar ${f.boton ? `«${f.boton.nombre}»` : 'la primera casilla'}`, undefined, r); continue; }
      const suyas = new Set(f.cajas.map((e) => señala(l, e))), fuera = (x) => x.filter((e) => !((CAJAS.has(e.rol) || MARCA.has(e.rol)) && suyas.has(señala(x, e))) && e.rol !== 'option'); Object.assign(f, { fuera, uno: { ...r, mete: u.mete }, da: nuevos(fuera(l), fuera(r.l)), nombre: u.mete.find(([, v]) => [...COSAS, ...GENTE].includes(v))?.[1] });
      if (!f.da.length || f.da.every((e) => NEGADO.test(palabras(e)))) continue; buenas.push(f);
    }
    for (const f of buenas) { await unaFicha(f, { inicio, cita, citas, gastadas }); if (!queda()) break; }

    // 2. Los botones que no han hecho nada al tocarlos todos
    for (const x of raros.slice(0, 5)) {
      if (!queda()) break; const [en, que] = x.split(' → '); if (/en un móvil/.test(en)) continue; const r = await prueba([{ accion: 'pulsa', en }]); if (r.mal) continue;
      const d = await duda(`${web(inicio)}\n\nAl abrir ${la} y pulsar ${en}, ha pasado esto: ${que}\n\n¿Es un fallo? No lo es si ese botón no tiene nada que hacer todavía, porque falta escribir algo o no hay nada que borrar.`, 2); if (d.es_fallo === true) await falla(`${en} hace algo`, { titulo: `Al pulsar ${en} no pasa nada`, cita: en.replace(/^\w+ "(.*)"$/, '$1'), esperado: 'Que haga lo que dice su nombre', obtenido: que }, r);
    }

    // 3. Lo demás que prometa la web, frase a frase
    const libres = [...citas, ...promesas.split(/\n|(?<=[.!?])\s+/).map((x) => x.replace(/^[-*#\s]+/, '').trim()).filter((x) => x.length > 15)].filter((x) => !gastadas.has(x) && !cambian.has(sinCifras(x))).slice(0, 30);
    if (queda() && libres.length && inicio.some((e) => TOCABLES.has(e.rol))) {
      const p = await pregunta(`Esta es ${la}, vista como texto:\n<<<\n${corta(resumen(inicio), 4000)}\n>>>\n\nDe estas frases, elige las que prometen algo que se puede comprobar usándola, y di cómo:\n${libres.map((x) => `- ${x}`).join('\n')}\n\nLas que solo explican o saludan, no las pongas.`, objeto({ lista: lista(objeto({ frase: elige(libres, 'la frase, tal cual'), comprobar: texto('qué hacer, con datos concretos, en una frase corta') }), sueltas) }));
      const cola = [p.lista].flat().filter((x, i, l) => x && libres.includes(x.frase) && l.findIndex((y) => y?.frase === x.frase) === i); avisa(undefined, cola.map((x) => x.frase));
      for (const x of cola) { if (!queda()) { faltan.push(x); continue; } await suelta(x, inicio, buenas[0]); }
    }
  } catch (e) { corte = e.message; }

  /** Todo lo que se puede saber de una ficha que añade cosas a una lista, o que calcula o envía algo. */
  async function unaFicha(f, { inicio, cita, citas, gastadas }) {
    const { fuera } = f, hay = (l, x) => fuera(l).some((e) => palabras(e).includes(x)); let r = f.uno, juegos = [{ mete: [f.uno.mete], r: f.uno }];
    if (f.antes && f.cajas.every((e) => r.l.some((x) => x.rol === e.rol && x.nombre === e.nombre))) f.antes = undefined; // la ficha sigue abierta: no hay que volver a abrirla
    const veces = (...ks) => { const van = ks.map((k, i) => usarla({ ...f, van: i > 0 }, k)); return { pasos: van.flatMap((x) => x.pasos), mete: van.map((x) => x.mete) }; }, NOMBRES = GENTE.includes(f.nombre) ? GENTE : COSAS, [A, B, C] = NOMBRES;
    const tres = veces(0, 1, 2), r3 = f.nombre && hay(f.uno.l, A) ? await prueba(tres.pasos) : undefined, esLista = r3 && !r3.mal && NOMBRES.every((x) => hay(r3.l, x));
    if (esLista) {
      f.lista = true; juegos = [{ mete: tres.mete, r: r3 }, { mete: [f.uno.mete], r: f.uno }]; cumple(`«${f.boton?.nombre ?? 'Enter'}» añade cada cosa a la lista`, true, r3); let quitar;
      // Quitar la de en medio: se va esa y no otra, y lo demás queda como si nunca se hubiera añadido
      const nuevosBotones = nuevos(inicio, r3.l).filter((e) => e.rol === 'button'), deQuitar = nuevosBotones.filter((e) => QUITA.test(e.nombre)), suyo = deQuitar.find((e) => e.nombre.includes(B)) ?? (deQuitar.length === 3 ? deQuitar[1] : undefined);
      if (suyo) {
        quitar = [...tres.pasos, { accion: 'pulsa', en: señala(r3.l, suyo) }]; const q = await prueba(quitar), que = 'Al quitar una cosa se va esa, y no otra', van = fuera(r3.l).filter((e) => palabras(e).includes(B)).map(frase), sigue = fuera(q.l).some((e) => van.includes(frase(e))), idas = [A, C].filter((x) => !hay(q.l, x));
        if (q.mal || q.l.some((e) => /^(alert)?dialog$/.test(e.rol))) { cumple(que, undefined, q); quitar = undefined; } else if (sigue || idas.length) { quitar = undefined; await falla(que, { titulo: idas.length ? `Al quitar «${B}» se va «${idas.join('» y «')}»` : `«${suyo.nombre}» no quita nada`, cita: suyo.nombre, esperado: `Que se vaya «${B}» y se queden «${A}» y «${C}»`, obtenido: `Quedan: ${NOMBRES.filter((x) => hay(q.l, x)).map((x) => `«${x}»`).join(' y ') || 'ninguna'}` }, q); } else {
          cumple(que, true, q); const dos = await prueba(veces(0, 2).pasos); await iguales('Al quitar una cosa, lo que se cuenta también cambia', q, dos, `Al quitar «${B}»`);
        }
      }
      // Lo que se guarda sigue ahí
      const promete = cita(GUARDA); if (promete) gastadas.add(promete);
      if (promete || GUARDA.test(f.boton?.nombre ?? '')) {
        const g = await prueba([...tres.pasos, { accion: 'recarga' }]), idas = NOMBRES.filter((x) => !hay(g.l, x)), que = promete || 'Lo que se guarda sigue ahí al volver';
        if (g.mal) cumple(que, undefined, g); else if (idas.length) await falla(que, { titulo: 'Lo guardado se pierde al recargar la página', cita: promete || f.boton.nombre, esperado: `Que sigan «${NOMBRES.join('», «')}»`, obtenido: `Ya no están: «${idas.join('», «')}»` }, g); else {
          cumple(que, true, g); await iguales('Al volver, las cuentas siguen igual', g, r3, 'Al recargar');
          if (quitar) { const v = await prueba([...quitar, { accion: 'recarga' }]); if (!v.mal && hay(v.l, B)) await falla('Lo que se quita no vuelve', { titulo: `Lo que se quita vuelve a salir al recargar`, cita: promete, esperado: `Que «${B}» no vuelva`, obtenido: `Vuelve a salir «${B}»` }, v); else if (!v.mal) cumple('Lo que se quita no vuelve al recargar', true, v); }
        }
      }
      await marcarla(f, r3, tres, NOMBRES, promete, inicio); await buscarla(f, r3, tres, NOMBRES, hay, cita, gastadas); await ordenarla(f, r3, tres, NOMBRES, cita, gastadas);
    } else for (const k of [1, 2]) { const u = usarla(f, k), x = await prueba(u.pasos); if (!x.mal && !x.parada && !x.sucesos.some((y) => /no deja enviarlo/.test(y))) juegos.push({ mete: [u.mete], r: x }); }

    // Vaciar o empezar de nuevo: no queda nada de lo que ha salido
    r = juegos[0].r; const base = juegos[0].mete.length > 1 ? tres.pasos : usarla(f, 0).pasos;
    for (const e of r.l.filter((x) => x.rol === 'button' && VACIA.test(x.nombre) && !PARTE.test(x.nombre) && !NOMBRES.some((y) => x.nombre.includes(y))).slice(0, 2)) {
      const v = await prueba([...base, { accion: 'pulsa', en: señala(r.l, e) }]); if (v.mal || v.l.some((x) => /^(alert)?dialog$/.test(x.rol))) continue; const estaban = nuevos(fuera(inicio), fuera(r.l)).map(frase), quedan = fuera(v.l).filter((x) => !TOCABLES.has(x.rol) && palabras(x) && estaban.includes(frase(x))), que = `«${e.nombre}» lo deja como al principio`; citas.filter((x) => x.toLowerCase().includes(e.nombre.toLowerCase()) || VACIA.test(x)).forEach((x) => gastadas.add(x));
      if (!quedan.length) {
        const g = f.lista ? await prueba([...base, { accion: 'pulsa', en: señala(r.l, e) }, { accion: 'recarga' }]) : undefined, vuelven = g && !g.mal ? NOMBRES.filter((x) => hay(g.l, x)) : [];
        if (vuelven.length) await falla(que, { titulo: `Lo que se borra con «${e.nombre}» vuelve al recargar la página`, cita: e.nombre, esperado: 'Que siga vacío', obtenido: `Vuelven: «${vuelven.join('», «')}»` }, g); else cumple(que, true, v); continue;
      } const d = await duda(`${web(inicio)}\n\nDespués de usarla, se ha pulsado «${e.nombre}». Al principio no salía nada de esto, y después de pulsarlo sigue ahí:\n${quedan.slice(0, 5).map((x) => `- ${palabras(x)}`).join('\n')}\n\nSegún lo que promete ese botón, ¿tendría que haberse quitado? Si tendría que haberse quitado, es un fallo.`);
      if (d.es_fallo === true) await falla(que, { titulo: `«${e.nombre}» no quita lo que había: sigue «${corta(palabras(quedan[0]), 60)}»`, cita: citas.find((x) => x.toLowerCase().includes(e.nombre.toLowerCase())) ?? e.nombre, esperado: 'Que se quite todo lo que había salido', obtenido: `Sigue ahí: ${quedan.slice(0, 4).map((x) => `«${palabras(x)}»`).join(', ')}` }, v); else cumple(que, undefined, v);
    }
    if (queda()) await cuentas(juegos.toReversed(), inicio, fuera, f.lista);
    if (queda()) await limites(f, { inicio, citas, gastadas });
  }
  /** Dos maneras de llegar a lo mismo tienen que dar los mismos números. */
  async function iguales(que, r, otra, al) {
    if (r.mal || otra.mal) return; const son = new Map(renglones(otra.l).filter((x) => !/\d:\d\d/.test(x)).map((x) => [sinCifras(x), x])), veces = renglones(otra.l).map(sinCifras), mal = renglones(r.l).find((x) => son.has(sinCifras(x)) && veces.filter((y) => y === sinCifras(x)).length === 1 && son.get(sinCifras(x)) !== x), quien = mal && [...COSAS, ...GENTE].some((x) => mal.includes(x));
    if (!mal || quien) return /\d/.test([...son.values()].join()) ? cumple(que, true, r) : undefined; return falla(que, { titulo: `${al} pone «${corta(mal, 60)}» y tendría que poner «${corta(son.get(sinCifras(mal)), 60)}»`, cita: mal, esperado: `«${son.get(sinCifras(mal))}», que es lo que sale al hacer lo mismo por otro camino`, obtenido: `«${mal}»` }, r);
  }
  /** En una lista de tareas: lo que se marca sigue marcado al volver, y lo que se cuenta tiene que tenerlo en cuenta. */
  async function marcarla(f, r3, tres, [A, B, C], promete, inicio) {
    const casillas = nuevos(inicio, r3.l).filter((e) => MARCA.has(e.rol)), e = casillas.find((x) => x.nombre.includes(B)) ?? (casillas.length === 3 ? casillas[1] : undefined); if (!e) return; const en = señala(r3.l, e), pasos = [...tres.pasos, { accion: 'pulsa', en }], r = await prueba(pasos), marcada = (l) => l.some((x) => MARCA.has(x.rol) && x.nombre === e.nombre && tiene(x, 'checked')); if (r.mal || !marcada(r.l) || !e.nombre) return;
    if (promete) { const v = await prueba([...pasos, { accion: 'recarga' }]); if (!v.mal && v.l.some((x) => x.nombre === e.nombre)) { if (marcada(v.l)) cumple('Lo que se marca sigue marcado al volver', true, v); else await falla('Lo que se marca sigue marcado al volver', { titulo: 'Lo que se marca se desmarca al recargar la página', cita: promete, esperado: `Que «${B}» siga marcada`, obtenido: `«${B}» sale sin marcar` }, v); } }
    const q = r.l.find((x) => x.rol === 'button' && QUITA.test(x.nombre) && PARTE.test(x.nombre) && !x.nombre.includes(B)); if (q) { const v = await prueba([...pasos, { accion: 'pulsa', en: señala(r.l, q) }]), van = [A, B, C].filter((x) => f.fuera(v.l).some((y) => palabras(y).includes(x))), que = `«${q.nombre}» quita solo las marcadas`; if (!v.mal && !v.l.some((x) => /^(alert)?dialog$/.test(x.rol))) { if (van.join() === [A, C].join()) cumple(que, true, v); else await falla(que, { titulo: `«${q.nombre}» no quita solo la marcada`, cita: q.nombre, esperado: `Que se vaya «${B}» y se queden «${A}» y «${C}»`, obtenido: van.length ? `Quedan: «${van.join('», «')}»` : 'No queda ninguna' }, v); } }
    const son = (l) => renglones(l).filter((x) => PENDIENTE.test(x) && /^\D*3\D*$/.test(x)), igual = son(r3.l).find((x) => son(r.l).includes(x)); // con una de las tres hecha, no pueden faltar tres
    if (igual) return falla('Al marcar una como hecha, ya no cuenta como pendiente', { titulo: `Con una marcada, sigue poniendo «${igual}»`, cita: igual, esperado: `${igual.replace('3', '2')}, porque «${B}» ya está marcada`, obtenido: igual }, r);
    await cuentas([{ mete: tres.mete, hace: `Ha añadido «${A}», «${B}» y «${C}», y después ha marcado «${B}» y ha dejado sin marcar las otras dos.`, r }], inicio, f.fuera, true);
  }
  async function buscarla(f, r3, tres, [A, B, C], hay, cita, gastadas) {
    const caja = r3.l.find((e) => ['searchbox', 'textbox'].includes(e.rol) && (e.rol === 'searchbox' || BUSCA.test(`${e.nombre} ${e.pista ?? ''}`))); if (!caja) return; const en = señala(r3.l, caja), dice = cita(/busc|encuentr|filtr|search/i); if (dice) gastadas.add(dice);
    let fin = [], bien = false, r; const busca = (x) => prueba([...tres.pasos, { accion: 'escribe', en, texto: x }, ...fin]), solo = (x) => !x.mal && f.fuera(x.l).some((e) => palabras(e).includes(B)) && !hay(x.l, A) && !hay(x.l, C);
    for (fin of [[], [{ accion: 'tecla', texto: 'Enter' }]]) { r = await busca(B); if ((bien = solo(r))) break; }
    if (!bien) return !r.mal && !hay(r.l, B) ? falla('Buscar encuentra lo que hay', { titulo: `Al buscar «${B}» no sale, y está en la lista`, cita: dice, esperado: `Que salga «${B}»`, obtenido: 'No sale' }, r) : cumple('Buscar encuentra lo que hay', undefined, r);
    for (const x of [B.toUpperCase(), B.toLowerCase()]) { const m = await busca(x); if (!m.mal && !hay(m.l, B)) return falla('Se puede buscar en mayúsculas o en minúsculas', { titulo: `Si se busca «${x}» no sale «${B}»`, cita: dice, esperado: `Que salga «${B}», como al buscarlo escrito «${B}»`, obtenido: 'No sale nada' }, m); }
    const nada = await busca('zzzz'), sobra = [A, B, C].filter((x) => hay(nada.l, x)); if (!nada.mal && sobra.length) return falla('Buscar algo que no está no enseña nada', { titulo: 'Al buscar algo que no está, sale igualmente', cita: dice, esperado: 'Que no salga ninguna', obtenido: `Sale «${sobra.join('», «')}»` }, nada);
    return cumple(dice || 'Buscar encuentra lo que hay, en mayúsculas y en minúsculas', true, r);
  }
  async function ordenarla(f, r3, tres, nombres, cita, gastadas) {
    for (const e of r3.l.filter((x) => x.rol === 'button' && /orden|\bsort/i.test(x.nombre)).slice(0, 3)) {
      const que = `«${e.nombre}» pone cada cosa en su sitio`, boton = { accion: 'pulsa', en: señala(r3.l, e) }, num = (t) => (/^[\d,.]+$/.test(t) ? Number(t.replace(',', '.')) : t); let { mete } = tres, r;
      const sitio = (x) => f.fuera(r.l).findIndex((y) => palabras(y).includes(x)), estan = () => !r.mal && nombres.every((x) => sitio(x) >= 0), por = mete[0].findIndex(([n]) => n.length > 2 && e.nombre.toLowerCase().includes(n.toLowerCase().slice(0, 5)));
      if (por >= 0 && typeof num(mete[0][por][1]) === 'number') { // con 9, 12 y 3 se ve si ordena los números como si fueran palabras, y no están ya en orden
        const caja = f.cajas.find((x) => x.nombre === mete[0][por][0]), van = caja && ['9', '12', '3'].map((v, i) => usarla({ ...f, van: i > 0 }, i, { [señala(f.l, caja)]: v })); if (van) { r = await prueba([...van.flatMap((x) => x.pasos), boton]); if (estan()) mete = van.map((x) => x.mete); else r = undefined; }
      }
      r ??= await prueba([...tres.pasos, boton]); if (!estan()) { cumple(que, undefined, r); continue; } const sale = nombres.toSorted((a, b) => sitio(a) - sitio(b));
      const vale = por >= 0 ? (x) => num(mete[nombres.indexOf(x)][por][1]) : /\ba\b.*\bz\b|alfab|nombre|name/i.test(e.nombre) ? (x) => x : undefined; if (!vale) { cumple(que, undefined, r); continue; }
      const con = (x) => (typeof vale(x) === 'number' ? `${x} (${String(vale(x)).replace('.', ',')})` : x), bien = nombres.toSorted((a, b) => (typeof vale(a) === 'number' ? vale(a) - vale(b) : vale(a).localeCompare(vale(b), 'es'))), deja = cita(/orden|sort/i); if (deja) gastadas.add(deja); if ([bien, bien.toReversed()].some((x) => x.join() === sale.join())) { cumple(que, true, r); continue; }
      await falla(que, { titulo: `«${e.nombre}» no las deja en orden`, cita: e.nombre, esperado: bien.map(con).join(', '), obtenido: sale.map(con).join(', ') }, r);
    }
  }
  /** Cada número que sale: la IA dice qué cuenta es cada uno, sin ver el resultado y todos a la vez, para que no los confunda, y las cuentas las hace el programa. Solo es un fallo si dos veces dice lo mismo, ninguna vez sale lo que pone, y no es lo que iba en otro renglón. */
  async function cuentas(juegos, inicio, fuera, deLista) {
    const van = new Map(), era = new Map(renglones(inicio).map((x) => [sinCifras(x), x]));
    for (const { mete, r, hace } of juegos) {
      if (!queda()) return; const lleva = new Set(mete.flat().map(([, v]) => v.replace(',', '.'))), lineas = [...new Set(leido(nuevos(fuera(inicio), fuera(r.l))).map(palabras))].filter((x) => /\d/.test(x) && !/\d:\d\d/.test(x) && !(deLista && [...COSAS, ...GENTE].some((y) => x.includes(y))));
      const huecos = lineas.flatMap((linea, i) => { const nums = [...linea.matchAll(NUMERO)], solos = nums.filter(([x]) => !lleva.has(String(Number(x.replace(',', '.'))))); return (solos.length ? solos.slice(0, 2) : nums.slice(-1)).map((es) => ({ linea, r, mete, hace, pone: es[0], hueco: `${linea.slice(0, es.index)}▢${linea.slice(es.index + es[0].length)}`, clave: nums.length > 1 ? `renglón ${i}, ${nums.indexOf(es)}` : sinCifras(linea), votos: [], dicen: [] })); }).filter((x) => (hace && deLista) || !miradas.has(x.hueco)).slice(0, 5); if (!huecos.length) continue;
      for (const x of huecos) cambian.add(sinCifras(x.linea)); // «Te quedan 0» no es una promesa: es lo que hay ahora
      const forma = objeto(Object.fromEntries(huecos.map((x) => [corta(x.hueco, 70), texto('la cuenta de este ▢')]))), bien = (x) => (deLista && !hace && x.pone === String(mete.length)) || x.votos.some((v) => cuadra(x.pone, v)), // «3 notas» después de poner tres no hay que preguntarlo
         acuerdo = (x) => x.votos.find((v, i) => x.votos.some((y, j) => j > i && Math.abs(y - v) < 0.006));
      const q = `${web(inicio)}\n\nUna persona ha ${hace ? 'hecho' : 'metido'} esto${mete.length > 1 ? `, ${mete.length} veces, y todo sigue ahí` : ''}:\n${hace ?? mete.map((x, i) => `${i + 1}. ${x.map(([a, b]) => `${a}: ${b}`).join(' · ')}`).join('\n')}\n\nAhora ${la} enseña ${huecos.length > 1 ? 'estos números' : 'este número'}, donde está ▢:\n${huecos.map((x) => `- ${x.hueco}${era.has(sinCifras(x.linea)) ? ` (antes ponía «${era.get(sinCifras(x.linea))}»)` : ''}`).join('\n')}\n\nEscribe qué cuenta hay que hacer para cada ▢, con los números de arriba y sin resolverla. Cada uno es solo lo que dice su letrero. Por ejemplo: (4 + 6) * 3. Y un 5 % de 40 es: 40 * 5 / 100`;
      for (let i = 0; i < 4 && huecos.some((x) => !bien(x) && acuerdo(x) === undefined); i++) { const v = await pregunta(q, forma, { suelta: 0.1 + i * 0.2 }); for (const x of huecos) { const y = calcula(v[corta(x.hueco, 70)]); if (Number.isFinite(y)) { x.votos.push(y); x.dicen.push(v[corta(x.hueco, 70)]); } } }
      const vale = (x) => Number(x.pone.replace(/\.(?=\d{3}\b)/g, '').replace(',', '.')), puestos = mete.flat().map(([, v]) => Number(v.replace(',', '.'))).filter((k) => k > 1);
      // Si lo que pone es la suma de lo de los otros renglones, o es la cuenta de la IA por algo que la persona ha metido, a quien se le ha olvidado algo es a la IA: «30 € por persona» y tres noches.
      const olvida = (x, seria) => puestos.some((k) => cuadra(x.pone, seria * k)) || (huecos.length > 2 && cuadra(x.pone, huecos.reduce((n, y) => n + (y === x ? 0 : vale(y)), 0)));
      for (const x of huecos) {
        const seria = acuerdo(x); let va = bien(x) ? { ...x, bien: true } : seria !== undefined && !olvida(x, seria) && !huecos.some((y) => y !== x && !bien(y) && y.votos.some((v) => Math.abs(v - seria) < 0.006)) ? { ...x, mal: true, seria: seria.toLocaleString('es', { maximumFractionDigits: 2 }) } : x;
        for (let i = 0; va.mal && i < 2; i++) { const d = await pregunta(`${q.split('\n\nAhora ')[0]}\n\n${la[0].toUpperCase()}${la.slice(1)} pone «${x.linea}». Una persona dice que tendría que ser ${va.seria}, porque hace esta cuenta: ${x.dicen[x.votos.indexOf(seria)]}\n\n¿Quién tiene razón?`, RAZON, { suelta: 0.1 + i * 0.5 }); if (d.razon !== 'la persona') va = x; }
        if (!van.has(x.clave) || va.mal || (va.bien && !van.get(x.clave).mal)) van.set(x.clave, van.get(x.clave)?.mal ? van.get(x.clave) : va);
      }
    }
    let salen = 0; for (const { r, linea, bien, mal, seria, hueco, mete, hace } of van.values()) { miradas.add(hueco); if (mal) salen++; const que = `Está bien la cuenta de «${corta(linea, 70)}»`; if (mal) await falla(que, { titulo: `Pone «${corta(linea, 60)}» y tendría que ser ${seria}`, cita: linea, esperado: `${hueco.replace('▢', seria)}, ${hace ? 'después de eso' : `con ${mete.map((x) => x.map(([a, b]) => `${a} ${b}`).join(', ')).join('; ')}`}`, obtenido: linea }, r); else cumple(que, bien, r); } return salen;
  }
  /** Los límites que pone la web: la IA dice qué valor los rompe, y el programa mira si lo acepta igual que uno bueno. */
  async function limites(f, { inicio, citas, gastadas }) {
    const cajas = f.cajas.filter((e) => CAJAS.has(e.rol) && e.rol !== 'combobox'), nombres = cajas.map((e) => señala(f.l, e)), de = Object.fromEntries(nombres.map((x, i) => [cajas[i].nombre || x, x])), prueban = [], forma = (l) => l.map((e) => `${e.rol}|${e.lugar}|${sinCifras(palabras(e)).replace(/s\b/g, '')}`), bueno = new Set(forma(f.da));
    const acepta = async (cambia) => { const r = await prueba(usarla(f, 0, cambia).pasos); if (r.mal || r.parada) return { r }; if (r.sucesos.some((x) => /no deja enviarlo|no válido/.test(x))) return { r, si: false }; const da = nuevos(f.fuera(f.l), f.fuera(r.l)), igual = forma(da).filter((x) => bueno.has(x)).length / bueno.size; return { r, da, si: igual >= 0.5 ? true : !igual || da.some((e) => NEGADO.test(palabras(e))) ? false : undefined }; };
    if (!nombres.length) return; const frases = citas.filter((x) => !gastadas.has(x)), p = frases.length ? await pregunta(`Una web tiene estas casillas: ${Object.keys(de).join(', ')}. Y pone estas frases:\n${frases.map((x) => `- ${x}`).join('\n')}\n\nBusca solo las frases que dicen que algo NO se puede escribir o que algo hace falta: un máximo, un mínimo, algo obligatorio, algo que tiene que llevar. Para cada una, di la casilla, un valor que NO se pueda y otro que sí. Si no hay ninguna, deja la lista vacía.`, objeto({ limites: lista(objeto({ frase: elige(frases, 'la frase, tal cual'), casilla: elige(Object.keys(de), 'el nombre de la casilla'), no_vale: texto('un valor que rompe esa frase; vacío si lo que no se puede es dejarla vacía'), vale: texto('un valor que la cumple') }), 4) })) : {};
    for (const x of [p.limites].flat().filter((y) => y && frases.includes(y.frase) && de[y.casilla])) prueban.push({ ...x, en: de[x.casilla], que: `${x.frase} (en «${x.casilla}»)` });
    cajas.forEach((e, i) => { if (CUANTOS.test(e.nombre) && !DINERO.test(e.nombre)) prueban.push({ frase: '', casilla: e.nombre, en: nombres[i], no_vale: '-2', vale: '2', que: `En «${e.nombre}» no se puede poner una cantidad negativa` }); });
    for (const x of prueban) {
      if (!queda()) return; if (x.frase) gastadas.add(x.frase); if (x.no_vale === x.vale) continue; const a = await acepta({ [x.en]: String(x.vale) }); if (a.si !== true) { cumple(x.que, undefined, a.r); continue; }
      const b = await acepta({ [x.en]: String(x.no_vale) }); if (b.si !== true) { cumple(x.que, b.si === false ? true : undefined, b.r); continue; } const puso = x.no_vale === '' ? 'se deja vacía' : `se escribe «${x.no_vale}»`;
      const d = x.frase ? await pregunta(`Una web dice: «${x.frase}»\nUna persona, en la casilla «${x.casilla}», ${x.no_vale === '' ? 'no escribe nada: la deja vacía' : `escribe «${x.no_vale}»`}, y pulsa el botón.\n\nSegún esa frase, ¿qué tiene que hacer la web? Una oferta, un precio o un descuento no prohíbe nada: sin llegar, se acepta igual, pero sin la ventaja.`, ACEPTA) : { tiene_que: 'no aceptarlo' };
      if (d.tiene_que === 'no aceptarlo' && !(x.frase && (await pregunta(`Una web dice: «${x.frase}»\n\n¿Qué es esa frase? Una norma dice que algo no se puede, hace falta o tiene un tope.`, FRASE)).es === 'algo gratis o con descuento')) await falla(x.que, { titulo: `Si en «${x.casilla}» ${puso}, lo acepta`, cita: x.frase, esperado: x.frase ? `Que no lo acepte: «${x.frase}»` : 'Que avise de que esa cantidad no puede ser', obtenido: `Lo acepta: ${b.da.slice(0, 3).map((e) => `«${palabras(e)}»`).join(', ')}` }, b.r); // si no, esa frase no prohibía ese valor, y no hay nada que decir
    }
  }
  /** Una promesa suelta: la IA elige los pasos entre los controles que hay de verdad, los da el programa, y luego dice qué le parece. */
  async function suelta(x, inicio, f) {
    let l = inicio, pasos = [], r, j; const ACCIONES = ['escribe', 'pulsa', 'elige', 'recarga'], ejemplo = f && usarla(f, 0).pasos;
    for (let i = 0; i < 3; i++) { const ACCION = ACCIONES.slice(0, i ? 4 : 3); // recargar antes de hacer nada no sirve
      const estan = l.filter((e) => TOCABLES.has(e.rol) && !tiene(e, 'disabled') && e.rol !== 'option').slice(0, 40).map((e) => señala(l, e)); if (!estan.length) break;
      const forma = objeto({ pasos: lista(objeto({ accion: { type: 'string', enum: ACCION }, en: elige(estan, 'el control, tal como sale en la lista'), texto: texto('lo que se escribe o la opción que se elige; si no, vacío') }), 12) });
      const v = await pregunta(`${la[0].toUpperCase()}${la.slice(1)} promete esto: «${x.frase}»\nPara comprobarlo: ${x.comprobar}${nota ? `\n${nota}` : ''}\n\n${pasos.length ? `Ya se ha hecho:\n${corta(pasosDe(r.texto), 2500)}\n\nLa pantalla ahora` : 'La pantalla al abrirla'}:\n<<<\n${corta(resumen(l), 3000)}\n>>>\n\nControles: ${estan.join(' · ')}${ejemplo && !i ? `\n\nEjemplo de pasos que funcionan aquí: ${JSON.stringify(ejemplo)}` : ''}\n\n${pasos.length ? 'Di los pasos que faltan, o deja la lista vacía si ya se puede saber.' : 'Di los pasos, desde el principio.'}`, forma, { mas: 900 });
      const mas = (endereza({ pasos: v.pasos ?? [] }, { properties: { pasos: { type: 'array', items: { type: 'object', properties: { accion: { type: 'string', enum: ACCION }, en: { type: 'string' }, texto: { type: 'string' } } } } } }).pasos ?? []).map((p) => (p.accion === 'recarga' ? { accion: 'recarga' } : p.accion === 'pulsa' ? { accion: 'pulsa', en: p.en } : p)); if (!mas.length) break;
      r = await prueba([...pasos, ...mas]); if (r.mal) { r.hechos.splice(-1); if (i === 2) break; } pasos = r.hechos.filter((h) => !h.error).map((h) => h.paso); l = r.l; if (r.mal) continue;
      const cajas = (y) => y.filter((e) => !CAJAS.has(e.rol) && e.rol !== 'option'); if (!f && await cuentas([{ mete: [pasos.filter((p) => p.texto).map((p) => [p.en, p.texto])], hace: pasos.map((p, i) => `${i + 1}. ${c.manos.dicho(p)}`).join('\n'), r }], inicio, cajas)) return undefined; // si hay un número, manda la cuenta
      j = await pregunta(`Se ha probado ${la}. Los pasos, y detrás de cada → lo que ha cambiado:\n<<<\n${corta(pasosDe(r.texto), 4000)}\n>>>\n\nLa pantalla al final:\n<<<\n${corta(resumen(l), 2500)}\n>>>\n\nLo que promete: «${x.frase}»\n\nSi los pasos no sirven para saber si lo cumple, contesta "no se sabe".`, JUICIO); if (j.cumple !== 'no se sabe') break;
    }
    return cumple(x.frase, j?.cumple === 'si' ? true : undefined, r, { opina: true, ...(j?.cumple === 'no' && j.falla && { sospecha: corta(j.falla, 200) }) }); // lo que solo opina una IA pequeña no llega a fallo: se equivoca demasiado. Se dice aparte, para que lo mire la persona
  }

  const tiempo = { total: Date.now() - empieza, usando, ...(t.escribiendo ? t : {}), modelo: ia.modelo }; anota({ type: 'result', text: '', comprobado, preguntas, ...(corte && { error: corte }) }); if (sale) await new Promise((ok) => sale.end(ok));
  return { salida: corte ? 1 : 0, registro, tiempo, dice: '', corte, comprobado, preguntas, medias: faltan.length ? `Falta por comprobar:\n${faltan.map((x) => `- ${x.frase}: ${x.comprobar}`).join('\n')}` : '' };
}
