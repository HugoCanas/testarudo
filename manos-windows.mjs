// Los programas de Windows, usados poco a poco por una IA para la persona: el Bloc de notas, Word, el Explorador o el programa de la empresa. Las mismas reglas que en una web (viva.mjs), y alguna más, porque aquí todo es de ella.
// Antes de mirar un programa que ella no ha nombrado, pregunta. Antes de guardar, enviar, borrar o cerrar, también. Hay programas que no toca nunca: la terminal, los ajustes, los de contraseñas, los navegadores y los juegos en línea.
import { spawn } from 'node:child_process';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { basename, join } from 'node:path';
import { aparte, guardaEn, hoy, pide as trae, tira } from './ajustes.mjs';
import { misDatos } from './cuentas.mjs';
import { TUYO } from './ensena.mjs';
import { apodo, DE_ELLA, tapador } from './haz.mjs';
import { di, LENGUA } from './idioma.mjs';
import { dicho } from './manos-web.mjs';
import { alEscribir, alPulsar, alTeclear, esCaja, esDocumento, EXPLORADOR, liso, noSeAbre, PRESTADA, renglon, suenaAClave, tecla, vetado } from './cautela.mjs';
import { cambios, corta, firma, llamado, localiza, resumen } from './pantalla.mjs';
import { comoSeLee, deAlguien, instalados, lee, ventanas } from './ventanas.mjs';

export { pesa, tecla, vetado } from './cautela.mjs';
export const PUEDE_AQUI = ['pulsa', 'doble', 'escribe', 'elige', 'tecla', 'rueda', 'espera'];
const pausa = (ms) => new Promise((ok) => { setTimeout(ok, ms); });
const datoDe = (texto) => { const [, pedido] = /^\s*\[(.+)\]\s*$/.exec(texto ?? '') ?? []; return pedido && Object.keys(TUYO).find((k) => TUYO[k].toLowerCase() === pedido.toLowerCase() || k === pedido.toLowerCase()); };

/** Lo que hay en la ventana, como una pantalla de pantalla.mjs. Los cuadros y menús que se le han abierto encima van detrás, cada uno en su sitio. Lo que está fuera de la vista no se cuenta. */
export function deArbol(sueltos, principal) {
  // Windows los da por orden de cuál está más arriba: la principal tiene que ir primero, o un «¿Eliminar?» pasaría por la ventana de siempre
  const l = [], suya = sueltos.findIndex((x) => x.ventana === principal), trozos = suya < 0 ? sueltos : [sueltos[suya], ...sueltos.toSpliced(suya, 1)], titulos = trozos.map((x) => x.titulo), cual = (n) => `${n.rol}|${n.nombre}|${n.caja}`, deMenu = new Set(trozos.slice(1).filter((x) => !x.titulo).flatMap((x) => x.nodos.filter((n) => n.nivel && n.nombre && n.caja).map(cual))); let fuera = 0; // un menú desplegado sale dos veces: suelto y dentro de la ventana
  for (const [i, { ventana, titulo = '', nodos }] of trozos.entries()) {
    const k = principal === undefined ? i : ventana !== principal; let salta = Infinity; // un cuadro sale también dentro de la ventana de la que cuelga: con una vez basta
    const menu = !titulo, lugar = k ? (menu ? 'menu' : `dialog "${corta(titulo, 60)}"`) : ''; if (k) l.push({ nivel: 0, rol: menu ? 'menu' : 'dialog', nombre: titulo, estado: [], valor: '', lugar: '', pista: '', ventana }); const dentro = [];
    for (const [j, n] of nodos.entries()) {
      dentro.length = n.nivel ?? 0; const yo = `${i}:${j}`, padres = dentro.filter(Boolean); dentro.push(yo);
      if (n.nivel > salta) continue; salta = Infinity; if (n.nivel && n.rol === 'dialog' && n.nombre && titulos.some((t, j) => j !== i && t === n.nombre)) { salta = n.nivel; continue; } if (!k && deMenu.has(cual(n))) { salta = n.nivel; continue; }
      if (!n.nivel) continue; const es = n.es ?? [], rol = n.rol || (n.nombre && !n.nombre.endsWith(titulo || '\0') && 'group'); if (!rol) continue; if (es.includes('fuera') && !es.includes('focused')) { fuera++; continue; }
      l.push({ nivel: n.nivel - (k ? 0 : 1), rol, nombre: n.nombre ?? '', estado: es.filter((x) => !['fuera', 'clave', 'plegado'].includes(x)), valor: n.valor && n.valor !== n.nombre ? n.valor : '', lugar, pista: n.pista && n.pista !== n.nombre ? n.pista : '', id: n.id, i: n.i, caja: n.caja, ventana, clave: es.includes('clave'), abre: es.includes('plegado') || es.includes('expanded'), delante: !k, yo, dentro: padres });
    }
  }
  return Object.assign(l, { fuera });
}
/** Los letreros que se leen en la foto, para los programas que no dicen lo que tienen. Palabras muy separadas son cosas distintas. */
export function deLetras(renglones, [x0, y0], ventana) {
  const l = []; for (const r of renglones) { let u; for (const { t, c: [x, y, w, h] } of r) { if (u && x - u.x2 < h * 0.9) { u.nombre += ` ${t}`; u.x2 = x + w; } else l.push(u = { nivel: 0, rol: 'text', nombre: t, estado: [], valor: '', lugar: '', pista: '', ventana, x, y, h, x2: x + w }); } }
  return l.map(({ x, y, h, x2, ...e }) => ({ ...e, punto: [Math.round(x0 + (x + x2) / 2), Math.round(y0 + y + h / 2)], caja: [x0 + x, y0 + y, x0 + x2, y0 + y + h] }));
}
const { PNG } = trae('playwright-core/lib/utilsBundle');
/** Si dos fotos de la ventana, cada una con dónde estaba su esquina, son iguales en ese trozo de la pantalla. Si alguna no se puede mirar, no se sabe, y cuenta como que no. */
export function mismoTrozo(a, b, [x, y, x2, y2]) {
  try {
    const [p, q] = [a, b].map((f) => ({ im: PNG.sync.read(f.datos), en: f.en })); let hay = 0, mal = 0;
    for (let i = Math.round(y); i < y2; i++) for (let j = Math.round(x); j < x2; j++) {
      const [c, d] = [p, q].map(({ im, en: [x0, y0] }) => (j < x0 || i < y0 || j >= x0 + im.width || i >= y0 + im.height ? -1 : ((i - y0) * im.width + j - x0) * 4)); if (c < 0 && d < 0) continue; hay++;
      if (c < 0 || d < 0 || [0, 1, 2].some((k) => Math.abs(p.im.data[c + k] - q.im.data[d + k]) > 24)) mal++;
    }
    return hay > 0 && mal <= hay / 500;
  } catch { return false; }
}
const sinArticulo = (t) => liso(t).replace(/^((el|la|los|las|un|una|mi|the|my|a|programa|program|app|aplicacion|ventana|window|de|del) )+/, ''), nota = (t, ...qs) => { const x = liso(t); return !x ? 0 : qs.includes(x) ? 3 : qs.some((q) => q && ` ${x} `.includes(` ${q} `)) ? 2 : 0; };
/** Lo que hace algo con un solo clic: con dos, el segundo caería en lo que haya salido en su sitio. */
const DE_UN_CLIC = new Set(['button', 'link', 'menuitem', 'checkbox', 'radio', 'tab']);
/** De una lista, las que mejor responden a ese nombre. */
export function seLlaman(l, pedido, nombres) {
  const q = sinArticulo(pedido); if (!q) return []; const con = l.map((x) => [x, Math.max(...nombres(x).map((t) => nota(t, q, liso(pedido))))]), mejor = Math.max(1, ...con.map(([, n]) => n)); return con.filter(([, n]) => n === mejor).map(([x]) => x);
}
const QUE_NO = / (?:(?:no|nunca|ni|jamas|not|don t|dont|never)( \S+){0,8}|(?:sin|without) (?:abrir|mirar|tocar|usar|entrar|leer|open|look|touch|us|read)\S*( \S+){0,3}|(?:sin|excepto|salvo|menos|without|except)( (?:el|la|los|las|en|the|in))*) $/, NI_TOCARLO = /^ (no|ni|nunca|jamas|tampoco|don t|dont|never)( \S+){0,2} (abras|toques|tocarlo|mires|mirarlo|uses|entres|leas|quiero|touch|open|look|use|read)(?!\p{L})/u;
const NI_ESO = /(?<!\p{L})(abr|mir|toqu|toc|us|entr|lea|leer|open|look|touch|read)\p{L}*(?!\p{L})/u;
/** Si la persona ha dicho ese nombre, y no para decir que no: «no abras Notas», «Notas no lo toques» y «no abras Word, Notas ni Paint» no es pedirlo. Si primero lo pide y luego dice que no se abra, vale lo último. */
export const loDijo = (nombre, texto) => {
  const q = liso(nombre); let si = false; if (!q) return si;
  for (const f of String(texto).split(/[.;:!?\n]+/)) {
    let niega = false; for (const t of f.split(',')) {
      const x = ` ${liso(t)} `, i = x.indexOf(` ${q} `), antes = x.slice(0, i + 1), detras = x.slice(i + q.length + 1), solo = /^ (no|not)( gracias| thanks)? $/.test(detras), niTocarlo = NI_TOCARLO.test(detras), no = QUE_NO.test(antes);
      if (i >= 0) { if (!(no || solo || niTocarlo || (niega && /^( (el|la|los|las|the|y|o))* $/.test(antes)))) si = true; else if (solo || niTocarlo || (no && NI_ESO.test(antes))) si = false; } niega ||= QUE_NO.test(x);
    }
  }
  return si;
};
/** Palabras que salen en el nombre de muchos programas y no nombran a ninguno: decir «de» no es pedir el «Libro de cuentas». */
const SUELTAS = /^((de|del|la|el|los|las|y|a|en|para|por|con|un|una|the|of|for|and|to|my|mi|app|desktop|escritorio|microsoft|windows|google|adobe|editor|visor|viewer|manager|gestor|programa|explorador|explorer|nuevo|new|pro|free)( |$))+$/, dicePedido = (q, suyo) => !SUELTAS.test(q) && loDijo(q, suyo);
const BLOC = /^(bloc de notas|notepad)$/, DE_NOTAS = /(?<!\p{L})(notas|notes)(?!\p{L})|^(onenote|evernote|obsidian|notion|joplin|simplenote|google keep|stickynotes|sticky notes)/u;
/** «Apunta en las notas» es el Bloc de notas, si no hay otro programa de notas con el que confundirlo. «Las notas de clase» o «las notas del examen» son otra cosa. */
export const diceNotas = (suyo) => { const x = ` ${liso(String(suyo))} `; return /(?<!\p{L})(apunt|anot|escrib|pon|copi|peg|guard|write|jot|note|put|type|add|paste)\p{L}* /u.test(x) && ['en las notas', 'en notas', 'en mis notas', 'in the notes', 'in notes', 'in my notes'].some((q) => x.includes(` ${q} `) && !new RegExp(` ${q} (de|del|of|from)(?!\\p{L})`, 'u').test(x) && loDijo(q, suyo)); };
const abreInstalado = ({ id }) => new Promise((ok, no) => { const p = spawn(join(process.env.SystemRoot ?? 'C:\\Windows', 'explorer.exe'), [`shell:AppsFolder\\${id}`], { detached: true, stdio: 'ignore' }); p.on('error', no).on('spawn', () => { p.unref(); ok(); }); });

/**
 * El programa que se está usando. `abre(nombre)` se pone con uno que ya está abierto, o lo abre si está instalado, y `da(pasos)` hace cosas en él. Devuelven lo mismo que viva():
 *   va        `texto` es lo que ha pasado y lo que se ve ahora, para la IA
 *   pregunta  hay que preguntarle a la persona antes de seguir: `sigue()` lo hace y `deja()` no
 *   falta     se ha pedido un dato suyo que no está guardado
 * El ratón y el teclado son los de verdad: si la persona mueve el ratón a medias, para.
 */
export function programas({ conQue = ventanas, leeFotos = lee, hay = instalados, lanza = abreInstalado, veta = vetado, avisa = () => {}, cabe = 6000, destinos = guardaEn('encargos'), quieto = 600000, tope = 20000, calma = 250 } = {}) {
  let m, w, reloj, vez = 0, dados = [], mios = {}, nuestro = false, raton, tecleado, copiado, previas = new Set(), menu, todo, unClic = false, cuantas = 0; // `vez` cambia al cerrar: lo que estaba a medias lo ve y para
  const cual1 = (x) => (/^(javaw?|electron|pythonw?)$/i.test(x.exe) ? `${x.exe}|${x.pid}` : x.exe), dejados = new Set(), permitidos = new Set(), claves = new Set(), escrito = new Map(), tiene = () => ({ ...misDatos(), ...mios }), tapa = (t) => tapaDatos(t, tiene()), destapa = (t) => Object.entries(tiene()).reduce((s, [k, v]) => s.replaceAll(`[${TUYO[k]}]`, () => v), t);
  const parado = () => Object.assign(new Error(di`Parado.`), { parado: true }), una = (f) => { let ya; return async (x) => { if (ya) throw new Error(di`Eso ya está contestado.`); ya = true; return f(x); }; };
  const cierra = async () => { clearTimeout(reloj); const x = m; vez++; m = w = todo = undefined; dados = []; for (const y of [dejados, permitidos, claves, escrito, previas]) y.clear(); await x?.cierra(); }, descansa = () => { clearTimeout(reloj); reloj = setTimeout(cierra, quieto); reloj.unref?.(); };
  const manos = async () => { if (m?.muerto) m = undefined; if (!m) { const v = vez, x = await conQue(); if (v !== vez) { x.cierra(); throw parado(); } m ??= x; } descansa(); return m; }, pide = async (que, x) => { if (!m) throw parado(); descansa(); return m.pide(que, x); };
  const lista = async () => (await pide('ventanas', { guardadas: true })).filter((x) => x.titulo && x.de === x.ventana), nombra = (x) => x.programa || x.exe, buenas = async () => (await lista()).filter((x) => !veta(x) && !PRESTADA.test(nombra(x))); // el título no se dice: puede llevar el correo de alguien
  const SIN_ABRIR = () => di`Primero hay que decir qué programa, en «programa».`, CERRADA = () => new Error(di`Esa ventana se ha cerrado.`), COPIADO = () => new Error(di`lo que hay copiado es de la persona, y no lo pego: escríbelo`), DE_CLAVE = () => new Error(di`las contraseñas las escribe la persona`);
  /** Una carpeta para las fotos, que dura lo que se tarda en leerlas: van sin tapar. */
  const conSitio = async (f) => { const d = aparte('programa'); await mkdir(d, { recursive: true }); try { return await f(d); } finally { await tira(d); } };

  const fotoDe = async (d, ventana) => { const a = join(d, `letras-${++cuantas}.png`), en = await pide('foto', { ventana, a }); return { a, en, datos: await readFile(a) }; }, letras = async ({ a, en }, ventana) => { const [r = []] = await leeFotos([a]); return deLetras(r, en, ventana); };
  /** Si lo que se leyó en una foto sigue ahí justo antes de pulsarlo. Ese programa no dice lo que tiene, así que se mira otra vez el trozo de alrededor (más grande si es algo que ha habido que preguntar): si se ve igual, vale; si no, se vuelve a leer. */
  const sigueAhi = (x, l, pesa) => conSitio(async (d) => {
    const alto = x.caja[3] - x.caja[1], m = alto * (pesa ? 10 : 1.5), zona = [x.caja[0] - m, x.caja[1] - m, x.caja[2] + m, x.caja[3] + m], pone = (t) => t.filter((y) => y.punto && y.caja[0] < zona[2] && y.caja[2] > zona[0] && y.caja[1] < zona[3] && y.caja[3] > zona[1]).map((y) => liso(y.nombre)).sort().join('|'); let era = l.foto;
    for (let n = 0; n < 3; n++) { // leer tarda: después se mira otra vez que no haya cambiado mientras tanto. Si es algo que se mueve siempre, basta con que ponga lo mismo
      const f = await fotoDe(d, x.ventana); if (era && mismoTrozo(era, f, zona)) return true; const ahora = await letras(f, x.ventana);
      if (pone(ahora) !== pone(l) || !ahora.some((y) => liso(y.nombre) === liso(x.nombre) && Math.hypot(y.punto[0] - x.punto[0], y.punto[1] - x.punto[1]) <= alto)) return false; era = f;
    }
    return true;
  });

  /** Lo que se ve ahora, cuando deja de cambiar. Si el programa ha abierto otra ventana suya y se ha puesto en ella, sigue ahí; en una que ya estaba no, que puede ser otro documento. */
  async function mira() {
    const todas = await lista(), ahora = todas.find((x) => x.delante); if (!w) throw parado(); if (ahora && ahora.ventana !== w.ventana && !previas.has(ahora.ventana) && ahora.pid === w.pid && ahora.exe === w.exe) w = ahora; const yo = todas.find((x) => x.ventana === w.ventana); if (!yo) return undefined; w = yo;
    const suya = EXPLORADOR.test(w.exe) ? await pide('carpeta', { ventana: w.ventana }).catch(() => undefined) : undefined, ruta = suya?.ruta; unClic = suya?.unclic === true; const no = veta({ ...yo, ruta: ruta ?? '' }); if (no) { const n = nombra(yo); w = undefined; throw new Error(di`«${n}» no lo toco: ${no}.`); }
    let antes, l = []; for (const t = Date.now(); Date.now() - t < 6000; await pausa(calma)) { l = deArbol(await pide('arbol', { ventana: yo.ventana }), yo.ventana); const f = firma(l); if (f === antes && l.length) break; antes = f; }
    if (l.filter((e) => e.nombre && !/^(minimi[sz]ar|maximi[sz]ar|cerrar|minimi[sz]e|maximi[sz]e|close|restore|restaurar|sistema|system)$/i.test(e.nombre)).length < 4) await conSitio(async (d) => { const f = await fotoDe(d, yo.ventana); l.push(...await letras(f, yo.ventana)); l.foto = f; });
    // Una casilla que ha sido de contraseña lo sigue siendo, aunque ahora enseñe lo que lleva
    const cual = (e) => `${e.ventana}|${e.id || e.nombre || e.caja}`, donde = (e) => `${e.ventana}|en ${e.caja}`; for (const e of l) if (e.clave) { claves.add(cual(e)); if (e.caja) claves.add(donde(e)); } // hay programas que, para enseñarla, ponen otra casilla en el mismo sitio
    for (const e of l) if (esCaja(e) || e.rol === 'textbox') { if (claves.has(cual(e)) || /contrase|password/i.test(e.nombre)) e.clave = true; if (e.clave || claves.has(donde(e)) || suenaAClave(e.nombre)) Object.assign(e, { valor: '', oculta: true }); } else if (e.valor && /contrase|password/i.test(e.nombre)) Object.assign(e, { valor: '', oculta: true }); // una tabla con las claves de todos
    return l;
  }
  /** Dos fotos: `foto`, para la persona, con un recuadro en `aqui`; y `fotoSin`, para una IA, sin sus datos ni sus contraseñas. Si no se ha podido leer lo que pone, la IA se queda sin foto. */
  async function retrata(aqui, l = []) {
    try {
      return await conSitio(async (d) => {
        const ventana = aqui?.ventana ?? l.findLast((e) => e.rol === 'dialog' && e.lugar === '' && e.ventana !== w.ventana && e.i === undefined)?.ventana ?? w.ventana, a = join(d, 'todo.png'), [x, y, x2, y2] = await pide('foto', { ventana, a }), suya = (k) => [k[0] - x, k[1] - y, k[2] - k[0], k[3] - k[1]], k = aqui?.caja;
        await pide('pinta', { de: a, a: join(d, 'foto.jpg'), marca: k ? [suya(k)] : [] }); const foto = await readFile(join(d, 'foto.jpg')), [r = []] = await leeFotos([a]); if (!r.length) return { foto };
        const an = x2 - x, al = y2 - y, tapas = deAlguien(r, [an, al], Object.entries(tiene()).map(([c, v]) => [String(v), c])).map(([p, q, b, h]) => [(p * an) / 100, (q * al) / 100, (b * an) / 100, (h * al) / 100].map(Math.round)); await pide('pinta', { de: a, a: join(d, 'sin.jpg'), tapa: [...tapas, ...l.filter((e) => e.oculta && e.caja).map((e) => suya(e.caja))] }); return { foto, fotoSin: await readFile(join(d, 'sin.jpg')) };
      });
    } catch { return {}; }
  }
  const pantalla = (l) => `${di`Ahora estás en el programa`}: ${nombra(w)} (${di`«${corta(tapa(w.titulo), 90)}»`})\n${tapa(corta(resumen(l), cabe))}${l.fuera ? `\n(${di`Hay más cosas que ahora no se ven: con «rueda» se baja`})` : ''}`;
  const lleva = () => { const x = new Map(); for (const { paso, dato, ventana } of dados) if (['escribe', 'elige'].includes(paso.accion) && ventana === w?.ventana) x.set(paso.en, { nombre: tapa(llamado(paso.en, di).replace(/^[«“]|[»”]$/g, '')), valor: dato ? tiene()[dato] : paso.texto, ...(dato && { tapado: TUYO[dato] }) }); return [...x.values()]; };
  const base = () => ({ tapa, titulo: w ? nombra(w) : '', sitio: w ? nombra(w) : '', avisos: [], archivos: [], pide: w ? lleva() : [], cierra }), dejado = async () => ({ estado: 'dejado', titulo: base().titulo, dice: di`No lo he hecho` });
  const va = async (l, contado, conFoto, entera) => ({ ...base(), estado: 'va', pasos: contado.map((t) => tapa(t.split('\n')[0].replace(/:$/, ''))), texto: tapa([contado.join('\n'), entera ? pantalla(l) : ''].filter(Boolean).join('\n\n')), ...(conFoto && (await retrata(undefined, l))) });
  async function apunta(x) { if (!x.foto) return x; const d = join(destinos, `${apodo(x.titulo || 'programa', 30).replaceAll('_', '-')}-${hoy()}-${String(Date.now() % 60000).padStart(5, '0')}`); await mkdir(d, { recursive: true }); x.destino = d; x.ruta = join(d, 'foto.jpg'); await writeFile(x.ruta, x.foto); await writeFile(join(d, 'encargo.json'), JSON.stringify({ titulo: x.titulo, estado: 'hecho', seguro: x.seguro, dice: tapa(x.dice), cuando: new Date().toISOString(), valores: Object.fromEntries(x.pide.filter((q) => !q.tapado).map((q) => [q.nombre, q.valor])), archivos: [], foto: basename(x.ruta) }, null, 1)); return x; }

  /** Se pone con esa ventana, y cuenta lo que hay. Lo que ya se había escrito en ella no se olvida: sigue ahí, sin enviar. */
  async function entra(x, { conFoto, mio = false }) {
    nuestro = mio || (nuestro && x.ventana === w?.ventana); w = x; previas = new Set((await lista()).map((y) => y.ventana)); try { await pide('delante', { ventana: w.ventana }); } catch (e) { throw new Error(LO_QUE_DICE(e.message)); }
    const l = await mira(); if (!l) { w = undefined; throw CERRADA(); } if (!PRESTADA.test(w.exe)) dejados.add(cual1(w)); return va(l, [], conFoto, true);
  }
  const otroDeNotas = (n) => !BLOC.test(liso(n)) && DE_NOTAS.test(liso(n));
  /** Si la persona ha nombrado ese programa. Que salga en su título no basta: «Chat con Ana» no es lo que pide quien dice «el teléfono de Ana». */
  async function nombrado(x, pedido, suyo) {
    if (typeof suyo !== 'string') return suyo === true; const q = sinArticulo(pedido), suyos = [x.programa, x.programa?.replace(/^(microsoft|adobe|google) (?=\p{L}{3})/iu, ''), x.exe].filter((t) => t && !PRESTADA.test(t));
    if (EXPLORADOR.test(x.exe) && ([/^(.+?)(?: (?:y|and) \d+ .+)?(?: [-–—] |: )/u.exec(x.titulo)?.[1], 'explorador', 'explorador de archivos', 'file explorer'].some((t) => t && loDijo(t, suyo)))) return true; // «Fotos - Explorador de archivos» es la carpeta Fotos
    if (((/\S\s+\S/.test(x.titulo.trim()) || EXPLORADOR.test(x.exe)) && loDijo(x.titulo, suyo)) || suyos.some((t) => (!SUELTAS.test(liso(t)) && loDijo(t, suyo)) || (nota(t, q) && dicePedido(q, suyo)))) return true; // un chat aparte se titula «Ana»: con una palabra sola no basta, salvo en una carpeta
    if (/^notepad$/i.test(x.exe) && diceNotas(suyo) && !(await lista()).some((y) => y.ventana !== x.ventana && !/^notepad$/i.test(y.exe) && otroDeNotas(y.programa || y.exe))) return true; // de lo que está abierto, es lo único de notas
    const cola = x.titulo.split(/ [-–—] |: /).at(-1); if (!nota(cola, q) || !dicePedido(q, suyo)) return false;
    menu ??= await hay(); return menu.some((a) => liso(a.nombre) === liso(cola)); // «Sin título: Bloc de notas»: lo del final es un programa del menú Inicio
  }
  const yo = {
    get abierta() { return !!w; }, get programa() { return w && nombra(w); }, get dados() { return dados.map(({ paso, dato }) => ({ paso, dato })); }, cierra,
    /** `suyo` es lo que ha dicho la persona, con sus palabras: si ahí ha nombrado el programa, no hace falta preguntarle si se puede mirar. Con `true`, se da por nombrado. */
    async abre(pedido, { conFoto, suyo = false } = {}) {
      await manos(); const todas = await lista(), nombres = (x) => [x.programa, x.titulo, x.exe], l = seLlaman(todas, pedido, nombres), bien = l.filter((x) => !veta(x));
      if (bien.length) {
        const cuales = bien.length > 1 ? (bien.find((x) => liso(x.titulo) === liso(pedido)) ? bien.filter((x) => liso(x.titulo) === liso(pedido)) : bien) : bien, otras = new Set(cuales.map((x) => x.titulo)), [x] = cuales; let si = true; for (const y of cuales) si &&= dejados.has(cual1(y)) || (await nombrado(y, pedido, suyo));
        if (!si) return pregunta(x, (y) => (otras.size > 1 ? yo.abre(pedido, { conFoto, suyo }) : entra(y, { conFoto })), pedido);
        if (otras.size > 1) throw new Error(tapa(`${di`Hay varias ventanas así. Di cuál, con su título entero`}:\n${[...otras].slice(0, 15).map((t) => `- ${t}`).join('\n')}`)); return entra(x, { conFoto });
      }
      if (l.length) throw new Error(di`«${nombra(l[0])}» no lo toco: ${veta(l[0])}.`);
      menu = await hay(); const apps = seLlaman(menu, pedido, (x) => [x.nombre]), [a] = apps; if (!a) { const abiertos = [...new Set((await buenas()).map(nombra))]; throw new Error(`${di`No veo ningún programa que se llame «${pedido}», ni abierto ni instalado.`}${abiertos.length ? ` ${di`Abiertos hay`}: ${abiertos.join(', ')}` : ''}`); }
      if (apps.length > 1) throw new Error(`${di`Hay varios programas así. Di cuál`}:\n${apps.slice(0, 15).map((x) => `- ${x.nombre}`).join('\n')}`); const no = noSeAbre(a); if (no) throw new Error(di`«${a.nombre}» no lo abro: ${no}.`);
      const arranca = async () => {
        await manos(); avisa(di`Abro ${a.nombre}`); const antes = new Set((await lista()).map((x) => x.ventana)); await lanza(a);
        for (const t = Date.now(); Date.now() - t < tope; await pausa(300)) {
          const nuevas = (await lista()).filter((x) => !antes.has(x.ventana)), suya = seLlaman(nuevas, a.nombre, nombres)[0], x = suya ?? (Date.now() - t > tope / 4 ? nuevas.find((y) => y.delante) : undefined); if (!x) continue; const mal = veta(x); if (mal) throw new Error(di`«${nombra(x)}» no lo toco: ${mal}.`);
          if (!suya) return pregunta(x, (y) => entra(y, { conFoto })); await pausa(calma); return entra(x, { conFoto, mio: true }); // una que no se llama así puede haberla abierto ella mientras tanto
        }
        throw new Error(di`He abierto «${a.nombre}», pero no veo su ventana. Puede que esté tardando, o que ya estuviera abierto.`);
      };
      return suyo === true || (typeof suyo === 'string' && (loDijo(a.nombre, suyo) || dicePedido(sinArticulo(pedido), suyo) || (BLOC.test(liso(a.nombre)) && diceNotas(suyo) && !menu.some((y) => otroDeNotas(y.nombre))))) ? arranca() : { ...base(), estado: 'pregunta', titulo: a.nombre, sitio: a.nombre, pide: [], texto: '', dice: di`Me he parado antes de abrir «${a.nombre}» para usarlo`, sigue: una(arranca), deja: dejado };
    },
    /** Hace esos pasos, uno detrás de otro. Si uno no se puede dar, para ahí y dice por qué. `vale` son las marcas de lo que la persona ha dicho que sí: cada una es de una cosa concreta, y se gasta. */
    async da(pasos, { desde = 0, vale, contado = [], conFoto } = {}) {
      if (!w) throw new Error(SIN_ABRIR()); const mia = vez, sigo = () => { if (vez !== mia) throw parado(); }, haz = async (que, x) => { sigo(); const r = await pide(que, x); sigo(); return r; };
      await manos(); previas = new Set((await lista()).map((x) => x.ventana)); let l = await mira(), cerrada = !l; sigo(); if (cerrada) { w = undefined; throw CERRADA(); } const titulo0 = w.titulo, ventana0 = w.ventana, dichas = [...(vale ?? [])]; { const x = await haz('puntero'); raton = x.punto; tecleado = x.teclas; }
      for (const [i, crudo] of pasos.entries()) {
        if (i < desde) continue; if (i > desde) dichas.length = 0; const paso = { ...crudo }; if (typeof paso.texto === 'string') paso.texto = paso.texto.replace(/\r\n?/g, '\n'); if (!PUEDE_AQUI.includes(paso.accion)) throw new Error(di`No sé hacer «${paso.accion}». Lo que sé: ${PUEDE_AQUI.join(', ')}`); if (paso.en) paso.en = destapa(paso.en);
        const dato = paso.accion === 'escribe' ? datoDe(paso.texto) : undefined, digo = () => dicho({ ...paso, ...(dato && { texto: `[${TUYO[dato]}]` }) }, di), sigue = (marca) => una(async (x = {}) => { Object.assign(mios, x.datos); return yo.da(pasos, { desde: i, vale: x.datos ? undefined : [...(i === desde ? vale ?? [] : []), marca], contado, conFoto }); });
        if (dato && DE_ELLA.has(dato)) throw new Error(di`Eso solo lo puede escribir la persona.`); if (dato && !tiene()[dato]) return { ...base(), estado: 'falta', falta: [{ clave: dato, nombre: TUYO[dato], dato }], dice: di`Falta ${new Intl.ListFormat(LENGUA).format([TUYO[dato]])}`, sigue: sigue(), deja: dejado, ...(await retrata(undefined, l)) };
        let falla; const antes = l, v = { ventana: w.ventana };
        try {
          let e, k, lista0; if (paso.accion !== 'espera' && paso.accion !== 'tecla' && (paso.en || paso.accion !== 'rueda')) {
            if (!paso.en && paso.accion === 'escribe') { const cajas = l.filter((x) => x.rol === 'textbox' && !x.clave), sola = cajas.length === 1 ? cajas[0] : cajas.find((x) => x.estado.includes('focused')); if (sola?.nombre) paso.en = `textbox "${sola.nombre}"`; } // donde está el cursor, o la única que hay
            if (!paso.en) throw new Error(di`falta decir dónde, en «en»`); for (let n = 0; !e; n++) { const r = localiza(paso.en, l, paso.accion === 'doble' ? 'pulsa' : paso.accion); e = r.e ?? l.filter((x) => x.nombre && liso(x.nombre) === liso(r.nombre ?? ''))[(r.n ?? 1) - 1]; if (!e && n > 3) throw r.nada; if (!e) { await pausa(300); l = (await mira()) ?? []; sigo(); } }
            if (e.estado.includes('disabled')) throw new Error(di`no se puede: está desactivado`); if (!e.caja && !e.punto) throw new Error(di`no se puede: no se ve en la pantalla`); if (e.nombre) paso.en = `${e.rol} "${e.nombre}"${/#\d+\s*$/.exec(paso.en)?.[0] ?? ''}`;
          }
          if (paso.accion === 'elige' && !paso.texto?.trim() && ['menuitem', 'option', 'tab', 'radio', 'button', 'treeitem', 'checkbox'].includes(e.rol)) paso.accion = 'pulsa'; // «elige Guardar como», en un menú, es pulsarlo
          const ctx = () => ({ l, exe: w.exe, titulo: w.titulo, nuestro, todo: todo === v.ventana, lleva: (x) => (x === undefined ? escrito.has(v.ventana) : !!escrito.get(v.ventana)?.has(x)) }), anota = (x) => escrito.set(v.ventana, (escrito.get(v.ventana) ?? new Set()).add(x?.ventana ?? v.ventana)), PORQUE = { nose: paso.accion === 'escribe' ? di`no sé si ahí se escribe` : paso.accion === 'tecla' ? di`no sé dónde está el cursor` : e?.nombre.trim() ? di`el cuadro no dice qué pregunta` : di`no sé qué hace, porque no tiene nombre`, abre: di`puede poner en marcha un programa`, mueve: di`cambia tus archivos de sitio o de nombre` };
          /** Se para si lo que se va a hacer pesa y la persona no ha dicho que sí a esto mismo: la misma cosa, en la misma ventana, con lo mismo escrito y la misma pregunta. */
          const permiso = async ({ que, no, pega, cuadro = '', archivos, boton }, x, dice) => {
            if (no) throw new Error(no === 'clave' ? di`eso enseñaría una contraseña, y no lo pulso` : di`ahí no guardo: Windows lo abriría como un programa. Que lo guarde la persona`); if (pega && (copiado === undefined || (await haz('puntero')).portapapeles !== copiado)) throw COPIADO(); if (!que) return; pesaba = true;
            const iguales = x ? l.filter((y) => y.rol === x.rol && y.nombre === x.nombre && y.lugar === x.lugar) : [], marca = JSON.stringify([w.ventana, w.exe, w.titulo, paso.accion, que, k, x && [x.rol, x.nombre, x.id, x.pista, x.lugar, iguales.indexOf(x), iguales.length], cuadro, archivos, boton, paso.texto, l.filter((y) => esCaja(y) && !y.oculta).map((y) => [y.nombre, y.valor])]), n = dichas.indexOf(marca); if (n >= 0) { dichas.splice(n, 1); return; }
            const porque = que.split('+').map((q) => PORQUE[q]).find(Boolean), frase = archivos?.nombre ? (archivos.carpeta && !/^(\w:|\\\\)/.test(archivos.nombre) ? di`Me he parado antes de guardar «${archivos.nombre}» en «${archivos.carpeta}»` : di`Me he parado antes de guardar «${archivos.nombre}»`) : `${dice}${que === 'cuadro' && liso(cuadro) ? `: «${corta(cuadro.replace(/\s+/g, ' ').trim(), 160)}»` : ''}`; throw { para: `${dichas.length ? `${di`Lo que había ha cambiado, así que lo pregunto otra vez`}. ` : ''}${frase}${porque ? `: ${porque}` : ''}`, x: x?.caja ? x : undefined, marca };
          };
          const quieta = async () => { const { punto: [x, y], teclas } = await haz('puntero'); if (teclas !== tecleado) throw new Error('la persona está escribiendo'); if (Math.hypot(x - raton[0], y - raton[1]) > 40) throw new Error(di`la persona ha movido el ratón, así que he parado. Pregúntale si sigues`); };
          const listo = async () => { if (!lista0) avisa(tapa(digo())); await haz('delante', { ...v, sin: !!lista0 || i > desde }); lista0 = true; await quieta(); }; // solo se pone delante al empezar: si la persona cambia de programa a medias, no se le quita
          let pesaba = false; const clic = async (x, veces = 1) => { if (x.punto && !(await sigueAhi(x, l, pesaba))) throw new Error('eso ha cambiado'); sigo(); await quieta(); raton = await haz('clic', { ...v, ...(x.punto ? { punto: x.punto } : { i: x.i, nombre: x.nombre }), veces }); await pausa(calma); }, conCopia = async (copia, f) => { const p0 = copia && (await haz('puntero')).portapapeles; await f(); if (!copia) return; await pausa(calma); const p1 = (await haz('puntero')).portapapeles; if (p1 !== p0) copiado = p1; };
          const eligeTodo = (x) => { if (/^(seleccionar|select) (todo|all)(?!\p{L})/u.test(liso(x.nombre))) todo = v.ventana; else if (esCaja(x)) todo = undefined; }; // sigue elegido aunque entremedias se haga otra cosa
          const esCarpeta = async (x) => EXPLORADOR.test(w.exe) && (await haz('carpeta', { ...v, ...(x && { nombre: x.nombre }) }).catch(() => undefined))?.es === true, quien = e && llamado(paso.en);
          if (['pulsa', 'doble'].includes(paso.accion)) { const fila = renglon(e, l), doble = paso.accion === 'doble' || (unClic && !!fila), q = alPulsar(e, { ...ctx(), doble }), q2 = q.que === 'abre' && (await esCarpeta(doble ? fila ?? e : undefined)) ? alPulsar(e, { ...ctx(), doble, carpeta: true }) : q; await permiso(q2, e, di`Me he parado antes de pulsar ${doble && fila ? `«${fila.nombre}»` : quien}`); await listo(); eligeTodo(e); await conCopia(q2.copia, () => clic(e, paso.accion === 'doble' && !DE_UN_CLIC.has(e.rol) ? 2 : 1)); if (['checkbox', 'radio'].includes(e.rol) || (e.rol === 'option' && l.some((x) => x.rol === 'combobox' && (e.dentro?.includes(x.yo) || x.estado.includes('expanded'))))) anota(e); }
          else if (paso.accion === 'espera') { for (const t = Date.now(), n = Math.min(20, Number.parseFloat(paso.texto) || 1) * 1000; Date.now() - t < n; sigo()) await pausa(Math.min(200, n)); }
          else if (paso.accion === 'rueda') { await listo(); raton = await haz('rueda', { ...v, ...(e?.punto ? { punto: e.punto } : e ? { i: e.i } : { punto: [Math.round((w.caja[0] + w.caja[2]) / 2), Math.round((w.caja[1] + w.caja[3]) / 2)] }), cuanto: /arriba|up/i.test(paso.texto ?? '') ? 5 : -5 }); if (e && ['combobox', 'spinbutton', 'slider'].includes(e.rol)) anota(e); }
          else if (paso.accion === 'tecla') {
            if (!paso.texto?.trim()) throw new Error(di`falta decir qué tecla, en «texto»`); k = tecla(paso.texto); if (!k) throw new Error(di`esa tecla no la pulso. Busca el botón o el menú que hace lo mismo`); if (k === 'Control+V' && copiado === undefined) throw COPIADO(); await listo();
            // Dónde está el cursor justo ahora, y no cuando se miró
            const f = await haz('foco', v), mismo = (x) => x.rol === f.rol && liso(x.nombre) === liso(f.nombre), visto = l.findLast((x) => x.estado.includes('focused')), foco = !f || (!f.rol && !f.nombre) ? visto : visto && mismo(visto) ? visto : l.find(mismo) ?? { estado: [], valor: '', ...f }; if (f?.clave) throw DE_CLAVE();
            let q = alTeclear(k, foco, ctx()); if (q.que === 'abre' && foco && (await esCarpeta(foco)) && (await esCarpeta())) q = alTeclear(k, foco, { ...ctx(), carpeta: true }); const sobre = q.boton ?? (foco && !esCaja(foco) && !esDocumento(foco, w.exe) ? foco.nombre : ''); // «Intro» solo no dice qué se va a pulsar
            await permiso(q, foco, q.que !== 'nose' && sobre ? di`Me he parado antes de pulsar la tecla ${k} en «${corta(sobre, 90)}»` : di`Me he parado antes de pulsar la tecla ${k}${q.que === 'manda' ? di`, que puede enviar lo escrito` : ''}`); if (k === 'Control+A') todo = v.ventana; else if (/^(Arrow\w+|(Control\+)?(Home|End)|Page\w+|.*(Delete|Backspace|Space|Enter|Tab|F5|\+[XV]))$/.test(k)) todo = undefined; await conCopia(q.copia, () => haz('teclas', { ...v, texto: k })); if (k === 'Control+V' || (/^(Arrow|Home|End|Page)/.test(k) && ['combobox', 'spinbutton', 'radio', 'slider'].includes(foco?.rol)) || (k === 'Space' && ['checkbox', 'radio'].includes(foco?.rol))) anota(foco);
          } else if (paso.accion === 'elige') {
            if (paso.texto === undefined) throw new Error(di`falta decir qué se elige, en «texto»`); const texto = liso(destapa(paso.texto)), deLista = ['list', 'tree', 'tablist', 'grid', 'table', 'menubar', 'menu', 'toolbar'].includes(e.rol); if (!deLista && !e.abre && !['combobox', 'spinbutton', 'menuitem'].includes(e.rol)) throw new Error(di`ahí no hay nada que elegir. Si es un botón, púlsalo`);
            const busca = () => { const s = l.filter((x) => x.yo !== e.yo && ['option', 'menuitem', 'radio', 'text', 'treeitem', 'tab'].includes(x.rol) && (x.caja || x.punto) && liso(x.nombre) === texto); return s.find((x) => x.dentro?.includes(e.yo) || (x.ventana !== w.ventana && x.ventana !== e.ventana)) ?? (deLista ? undefined : s[0]); }; let o = deLista || e.estado.includes('expanded') ? busca() : undefined;
            if (!o && !deLista) { await permiso(alPulsar(e, ctx()), e, di`Me he parado antes de pulsar ${quien}`); await listo(); await clic(e); for (let n = 0; !o && n < 8; n++) { l = (await mira()) ?? []; sigo(); o = busca(); } if (!o) await haz('teclas', { ...v, texto: 'Escape' }).catch(() => {}); } if (!o) throw new Error(di`no veo esa opción`);
            const doble = unClic && !!renglon(o, l), q0 = alPulsar(o, { ...ctx(), doble }), q = q0.que === 'abre' && (await esCarpeta(renglon(o, l) ?? o)) ? alPulsar(o, { ...ctx(), doble, carpeta: true }) : q0; await permiso(q, o, di`Me he parado antes de elegir «${o.nombre}»`); await listo(); eligeTodo(o); await conCopia(q.copia, () => clic(o)); if (['combobox', 'spinbutton', 'list'].includes(e.rol)) anota(e);
          } else {
            if (paso.texto === undefined) throw new Error(di`falta decir qué se escribe, en «texto»`); if (/[\p{Cc}]/u.test(paso.texto.replace(/[\n\t]/g, ''))) throw new Error(di`eso lleva teclas escondidas, y no lo escribo`); /* una letra 22 es Control+V */ if (e.clave) throw DE_CLAVE(); const letrero = e.rol === 'text', celda = e.rol === 'gridcell'; if (!esCaja(e) && !letrero && !celda) throw new Error(di`ahí no se escribe`);
            const doc = esDocumento(e, w.exe), varios = /[\r\n]/.test(e.valor), largo = esCaja(e) && (doc || varios || e.valor.length > 200), saltos = !dato && /[\n\t]/.test(paso.texto); if (saltos && !doc && !varios) throw new Error(di`ahí solo cabe un renglón: sin saltos ni tabuladores`);
            if (largo && !dato && paso.texto.trim().length > 3 && e.valor.replace(/\s+/g, ' ').trim().endsWith(paso.texto.replace(/\s+/g, ' ').trim())) throw new Error(di`eso ya está escrito ahí`); // una IA pequeña lo repite si se le atasca lo siguiente
            const t = dato ? tiene()[dato] : paso.texto, q = letrero ? alPulsar(e, ctx()) : alEscribir(e, t, ctx()), pd = `${w.exe}|${dato}`, porque = [letrero ? q.que ?? 'nose' : q.que ? q.que : saltos && !doc ? 'manda' : celda && !t ? 'borra' : '', dato && !permitidos.has(pd) ? 'dato' : ''].filter(Boolean).join('+'); await permiso({ ...q, que: porque || undefined }, e, porque.endsWith('dato') ? di`Me he parado antes de escribir ${TUYO[dato]} en «${nombra(w)}»` : di`Me he parado antes de escribir en ${quien}`);
            if (dato) permitidos.add(pd); await listo(); todo = undefined; await clic(e); const f = await haz('foco', v); if (f?.clave) throw DE_CLAVE(); const caja = esCaja({ ...f }), enCelda = celda && f?.rol === 'gridcell'; if (!caja && !enCelda && (!letrero || !t)) throw new Error(di`el cursor no se ha quedado en una casilla, así que no he escrito`); // con Control+A y Suprimir, en una lista se borrarían los archivos
            anota(e); if (caja && !celda) await haz('teclas', { ...v, texto: largo ? 'Control+End' : 'Control+A', casilla: true }); const delante = !largo || !e.valor || /\s$/.test(e.valor) ? '' : doc ? '\n' : ' ';
            if (t) await haz('letras', { ...v, texto: `${doc && largo && e.valor && !/\n$/.test(e.valor) ? '\n' : delante}${t}`, cada: 5, casilla: caja }); else if (!largo) await haz('teclas', { ...v, texto: 'Delete', casilla: caja });
          }
          await pausa(calma);
        } catch (x) { if (x.para) return { ...base(), estado: 'pregunta', dice: x.para, texto: tapa(contado.join('\n')), sigue: sigue(x.marca), deja: dejado, ...(await retrata(x.x, l)) }; if (x.parado) throw x; falla = LO_QUE_DICE(x.message); }
        sigo(); const w0 = w; l = await mira(); sigo(); if (!l) { cerrada = true; contado.push(`${falla ? '✘' : '✔'} ${digo()}: ${falla ?? di`la ventana se ha cerrado`}`); w = w0; break; } if (falla) { contado.push(`✘ ${digo()}: ${falla}`); break; }
        dados.push({ paso, dato, ventana: v.ventana }); const otra = w.ventana !== v.ventana, c0 = otra ? [] : cambios(antes, l), apagado = c0.filter((x) => /\[disabled\]/.test(x)), c = apagado.length > 5 ? c0.filter((x) => !apagado.includes(x)) : c0, cuadro = !otra && l.find((x) => x.rol === 'dialog' && x.i === undefined && !antes.some((y) => y.ventana === x.ventana)), suyo = cuadro ? resumen(l.filter((x) => x.ventana === cuadro.ventana)) : ''; /* con un cuadro delante se apaga todo lo de detrás: no es noticia */ contado.push(`✔ ${digo()}${otra ? `: ${di`se abre otra ventana`}` : cuadro ? `:\n${suyo.length > 5000 ? `${suyo.slice(0, 2000)}…\n…${suyo.slice(-3000)}` : suyo}` /* un cuadro nuevo, entero: los botones y la casilla del nombre van al final */ : c.length ? `:\n${c.slice(0, 25).map((x) => `   ${x.replace(/(?<=: )vacío(?= → )|(?<= → )vacío$/, () => di`vacío`)}`).join('\n')}` : `: ${di`no cambia nada`}`}`);
        if (otra) break; // lo que queda se pensó para la de antes
        const fuera = (await lista()).find((x) => x.delante && x.ventana !== w.ventana); if (fuera) { contado.push(di`Ahora tiene delante otro programa. Si hay que seguir en él, dilo en «programa».`); break; }
      }
      const mal = contado.at(-1)?.startsWith('✘'), x = { ...(await va(l ?? [], contado, false, !cerrada && (w.ventana !== ventana0 || w.titulo !== titulo0 || mal || !contado.at(-1)?.includes('\n')))) };
      if (vale) { const r = await apunta({ ...x, estado: 'hecho', seguro: !mal, dice: mal ? tapa(contado.at(-1)).slice(2) : di`Hecho`, ...(!cerrada && (await retrata(undefined, l))) }); if (cerrada) w = undefined; return r; }
      if (cerrada) { w = undefined; return x; } return conFoto ? { ...x, ...(await retrata(undefined, l)) } : x;
    },
    async pantalla(conFoto) { await manos(); if (!w) { const l = [...new Set((await buenas()).map(nombra))]; throw new Error(`${SIN_ABRIR()} ${l.length ? `${di`Abiertos hay`}: ${l.join(', ')}. ` : ''}${di`También puedo abrir los que están instalados.`}`); } const l = await mira(); if (!l) { w = undefined; throw CERRADA(); } return va(l, [], conFoto, true); },
  };
  /** La primera vez que se va a mirar un programa que ella no ha nombrado. La IA todavía no ve nada de él, ni la foto. Si no se sabe cómo se llama, se dice como lo ha pedido la IA. */
  function pregunta(x, sigue, pedido) {
    const n = PRESTADA.test(nombra(x)) ? pedido ?? di`una aplicación de Windows` : nombra(x);
    return { ...base(), titulo: n, sitio: n, pide: [], texto: '', estado: 'pregunta', dice: di`Me he parado antes de mirar y usar «${n}»`, sigue: una(async () => { await manos(); const y = (await lista()).find((z) => z.ventana === x.ventana && (z.exe === x.exe || PRESTADA.test(x.exe) || PRESTADA.test(z.exe))); if (!y) throw CERRADA(); if (!PRESTADA.test(x.exe)) dejados.add(cual1(x)); return sigue(y); }), deja: dejado };
  }
  return yo;
}
/** El texto sin nada de la persona: ni lo que ha escrito Testarudo ni lo que ya ponía en la ventana. Un teléfono se reconoce aunque lleve espacios. */
function tapaDatos(t = '', datos = {}) {
  const l = Object.entries(datos).map(([k, v]) => [k, String(v).trim()]).filter(([k, v]) => v.length > 2 && TUYO[k]).sort((a, b) => b[1].length - a[1].length);
  const alto = (s) => s.toUpperCase();
  for (const [k, v] of l) { t = t.replace(v.length > 5 || /^[\d.\s-]{4,}$/.test(v) ? comoSeLee(v) : new RegExp(`(?<![\\p{L}\\d])(?:${v.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}|${alto(v).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})(?![\\p{L}\\d])`, 'gu'), `[${TUYO[k]}]`); }
  return tapador([])(t);
}
/** Lo que se queja windows/ventanas.cs, en el idioma de la persona. */
const LO_QUE_DICE = (t) => ({ 'se ha puesto otra ventana delante': di`se ha puesto otra ventana delante, así que he parado`, 'ahí va una contraseña': di`las contraseñas las escribe la persona`, 'esa ventana ya no está': di`la ventana se ha cerrado`, 'no está a la vista': di`no se puede: no se ve en la pantalla`, 'se ha movido el ratón': di`la persona ha movido el ratón, así que he parado. Pregúntale si sigues`, 'la persona está escribiendo': di`la persona ha tocado el teclado, así que he parado. Pregúntale si sigues`, 'eso ha cambiado': di`eso ya no es lo que era. Vuelve a mirar`, 'el cursor se ha ido': di`el cursor se ha ido de la casilla, así que he parado a medias`, 'parado': di`Parado.` })[t] ?? t;
