// La página de Testarudo: escribes lo que necesitas con tus palabras y lo hace. Lo sencillo lo entiende sin IA; para lo demás usa la que haya en el ordenador, o la que trae el navegador.
// node casa.mjs [--sin-abrir]     con --sin-ventana, que es como lo abre su icono en Windows, si no puede abrirse lo cuenta en un archivo de texto
// node casa.mjs --cierra          cierra el que esté abierto
import { spawn } from 'node:child_process';
import { existsSync, realpathSync, statSync } from 'node:fs';
import { mkdir, readdir, readFile, rename, writeFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { basename, dirname, extname, join, resolve, sep } from 'node:path';
import { setTimeout as pausa } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import { actualiza, hayOtra } from './actualiza.mjs';
import { abreFuera, AJUSTES, aparte, mata, MIO, SUYO, tira } from './ajustes.mjs';
import { notifica, olvidalo, pasada, pendientes } from './avisame.mjs';
import { DATOS, guardaDatos, misDatos, olvida, recordadas, traeLoViejo } from './cuentas.mjs';
import { direccionDe } from './direcciones.mjs';
import { lee as leeAviso } from './fallo.mjs';
import { conTexto, estropeada, haz, parametros, pasosDe, queHaria } from './haz.mjs';
import { apuntaFotos, buscaIA, dejaFoto, elegida, elige, fotosFuera, fueraDe, lasQueHay, prefiere, PREGUNTA_FOTO, SIN_VER, turno } from './ia.mjs';
import { viste } from './estilo.mjs';
import { di, FRASES, IDIOMA, LENGUA, SU_IDIOMA, traductor } from './idioma.mjs';
import { arma, maletin } from './mcp.mjs';
import { charla, enTexto, sinIa, sitiosDe } from './pide.mjs';
import { alMovil, apaga, conversa as conElMovil, elMovil, encargos, enciende, enlaces, ponVisto, pregunta as preguntaMovil, preguntaDe } from './movil.mjs';
import { trazo } from './qr.mjs';
import { pon as ponReloj, puesto, quita as quitaReloj } from './reloj.mjs';
import { apunta, diceCuando, dudaHora, hazla, ponHora, quitaRutina, rutinas, tanda } from './rutinas.mjs';
import { entrada, esMia, firma, llaveDe, servidor } from './servidor.mjs';
import { ES_WINDOWS } from './ventanas.mjs';
import { vista } from './vistas.mjs';

const AQUI = dirname(fileURLToPath(import.meta.url)), PUERTO = 5330;
const enHtml = (t) => t.replace(/[&<>]/g, (c) => `&#${c.charCodeAt(0)};`), json = (f) => readFile(f, 'utf8').then(JSON.parse).catch(() => undefined);
/** Lo que se puede pedir desde la página: qué programa se abre y con qué. */
export const TRABAJOS = { mira: ({ donde }) => ['vistazo.mjs', donde], ensena: ({ donde, titulo }) => ['ensena.mjs', donde, ...(titulo ? [`--titulo=${titulo}`] : [])], repite: ({ hecho }) => ['repite.mjs', hecho.carpeta], aldia: ({ hecho }) => ['repite.mjs', hecho.carpeta, '--al-dia'],
  boton: ({ donde, correo }) => ['boton.mjs', donde, '--pon', ...(correo ? [`--correo=${correo}`] : [])], fallo: ({ aviso, donde }) => ['fallo.mjs', aviso, ...(donde ? [`--donde=${donde}`] : [])], refallo: ({ hecho }) => ['fallo.mjs', hecho.carpeta],
  prueba: ({ donde, vueltas, modelo }) => ['testarudo.mjs', donde, String(vueltas), ...(modelo ? [`--modelo=${modelo}`] : [])], repasa: ({ hecho }) => ['repaso.mjs', hecho.donde] };

/** Lo que ya se ha hecho, lo último primero: sale de lo que ha dejado guardado cada herramienta. */
export async function hechos(suyo = SUYO) {
  const lee = async (clase, archivo, saca) => (await Promise.all((await readdir(join(suyo, clase)).catch(() => [])).map(async (d) => { const carpeta = join(suyo, clase, d), j = await json(join(carpeta, archivo)), rota = clase === 'guias' && existsSync(join(carpeta, archivo)) && estropeada(carpeta); if (rota) return { clase, id: `${clase}/${d}`, carpeta, nombre: rota, dice: di`Esta guía está estropeada y no la puedo usar. Enséñamela otra vez, y quita esta de la lista.`, cuando: statSync(join(carpeta, archivo)).mtime.toISOString(), rotas: 1, estropeada: true }; try { return j && { clase, id: `${clase}/${d}`, carpeta, ...saca(j, carpeta) }; } catch { console.log(di`Me salto ${carpeta}: está mal guardada.`); return undefined; } }))).filter(Boolean);
  const todo = await Promise.all([
    lee('vistazos', 'vistazo.json', (j, d) => ({ nombre: j.nombre, dice: j.titulo, donde: j.donde ?? j.carpeta, cuando: j.acaba, foto: existsSync(join(d, 'pc.jpg')) && 'pc.jpg', rotas: j.rotas, paginas: j.paginas?.length })),
    lee('guias', 'guia.json', (j, d) => ({ nombre: j.titulo, dice: di`Guía de ${j.escenas.flatMap((e) => e.pasos).length} pasos`, donde: j.donde, cuando: j.hecha, foto: existsSync(join(d, 'fotos', '1.jpg')) && 'fotos/1.jpg', guia: true, programa: !!j.programas, vigilada: j.vigilada, haz: !j.programas && !!(j.donde || (j.carpeta && existsSync(j.carpeta))) })),
    lee('fallos', 'fallo.json', (j, d) => ({ nombre: j.fallo?.dice?.split('\n')[0].slice(0, 120) || di`Algo no va`, dice: j.titulo, cuando: j.cuando, foto: existsSync(join(d, 'final.jpg')) && 'final.jpg', rotas: ['pasa', 'atascado'].includes(j.estado) ? 1 : 0, bien: j.estado === 'arreglado', fallo: true })),
    lee('sesiones', 'sesion.json', (j, d) => { const l = j.fallos?.filter((f) => !f.descartado) ?? [], quedan = l.filter((f) => f.ahora?.estado !== 'ya no').length, n = l.length; return { nombre: j.nombre, dice: `${quedan < n ? (quedan ? di`Quedan ${quedan} de ${n} fallos` : di`Ya no sale ningún fallo`) : n > 1 ? di`${n} fallos demostrados` : n ? di`1 fallo demostrado` : di`No ha encontrado fallos`}${j.corte ? di` (se quedó a medias)` : ''}`, donde: j.carpeta, cuando: j.acaba, foto: existsSync(join(d, 'zona-1.jpg')) && 'zona-1.jpg', rotas: quedan, sesion: true, repasable: n > 0 && (existsSync(join(d, 'copia')) || l.some((f) => f.como)) }; }),
    lee('mefio', 'mefio.json', (j, d) => { const f = j.abiertas?.map((a) => a.movil || a.pc).find((x) => x && existsSync(join(d, x))); return { nombre: j.texto ? di`«${j.texto.replace(/\s+/g, ' ').slice(0, 70)}${j.texto.length > 70 ? '…' : ''}»` : new URL(j.enlaces[0]).hostname, dice: j.titulo, cuando: j.cuando, foto: f, rotas: j.que === 'no' ? 1 : 0, fio: true }; }),
    lee('encargos', 'encargo.json', (j, d) => ({ nombre: j.titulo, dice: j.estado === 'hecho' ? j.dice : '', cuando: j.estado === 'hecho' && j.cuando, foto: existsSync(join(d, 'foto.jpg')) && 'foto.jpg', abre: 'foto.jpg', bien: j.seguro !== false, encargo: true, archivos: j.archivos, deGuia: j.guia })), // los que se quedaron a medias no se enseñan
  ]);
  return todo.flat().filter((x) => x.cuando).sort((a, b) => Date.parse(b.cuando) - Date.parse(a.cuando));
}

const TIPOS = { '.html': 'text/html; charset=utf-8', '.jpg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.pdf': 'application/pdf', '.webm': 'video/webm', '.mp4': 'video/mp4', '.json': 'application/json', '.md': 'text/plain; charset=utf-8', '.txt': 'text/plain; charset=utf-8' };
/** La IA que trae el navegador (la de Chrome o la de Edge): la que piensa es la página, y aquí solo se le pasa la conversación. Es pequeña y no sabe pedir herramientas, así que se le explican. */
const DEL_NAVEGADOR = (trae) => ({ trae, nombre: di`la IA de tu navegador`, modelo: 'navegador', url: 'http://localhost/navegador', casa: true, sinManos: true, sinOjos: true, memoria: 6000 });
/** Abre la página. Lo demás se puede cambiar para probarla. */
export async function casa({ puerto = PUERTO, suyo = SUYO, trabajos = TRABAJOS, papelera = join(suyo, 'papelera'), ias = lasQueHay, encarga = haz, buscaIa = buscaIA, bolsa = () => maletin({ quien: () => 'Testarudo', conVista: () => true, ia: buscaIa, enCasa: true }), cadaCuanto = 60000, alCerrar = () => {}, avisale = notifica, reloj: suReloj = { pon: ponReloj, quita: quitaReloj, puesto }, enWindows = ES_WINDOWS, alDia = { hayOtra, actualiza }, halla, quiereSaber } = {}) {
  try { traeLoViejo(join(suyo, 'mio')); } catch (e) { console.log(e.message); }
  const cola = []; let n = 0, lista = await hechos(suyo), falloMovil;
  const pieza = (await readFile(join(AQUI, 'casa.html'), 'utf8')).replace(/npx -y github:\S+ mcp|"npx", "args": \["-y", "github:[^"]+", "mcp"\]/g, (t) => (!AJUSTES.carpeta ? t : t[0] === '"' ? enHtml(`${JSON.stringify(process.execPath)}, "args": [${JSON.stringify(join(AQUI, 'entra.mjs'))}, "mcp"]`) : enHtml(`"${process.execPath}" "${join(AQUI, 'entra.mjs')}" mcp`))); // el que está instalado no necesita bajarse otro
  const html = viste(pieza).replace(/\{\{(.+?)\}\}/g, (_, t) => di(t)).replace('/*DI*/', () => `const LENGUA = '${LENGUA}', EN_WINDOWS = ${enWindows}, di = (${traductor})(${JSON.stringify(FRASES).replaceAll('<', '\\u003c')});`).replace('lang="es"', `lang="${IDIOMA}"`);
  /** Un encargo que se ha parado: qué va a hacer, con qué, y la foto. */
  const parado = ({ n, r }) => r && !['hecho', 'dejado'].includes(r.estado) ? { estado: r.estado, dice: r.dice, foto: r.ruta && `encargo/${n}/${basename(r.ruta)}`, pide: r.pide, hay: r.hay, controles: r.controles, cual: r.dato?.nombre } : undefined;
  const cuenta = ({ h, r, senal, sobra, alParar, ...t }) => ({ ...t, dice: t.dice.trimEnd().split('\n').filter(Boolean).slice(-6), parado: parado({ n: t.n, r }) }), estado = () => ({ movil: { puesto: !!elMovil(), visto: !!elMovil()?.visto, pide: !!elMovil()?.pide, mal: falloMovil }, charla: { turnos, va: !!turnos.at(-1)?.va, piensa: preguntas[0] && { id: preguntas[0].id, mensajes: preguntas[0].mensajes, forma: preguntas[0].forma } }, cola: cola.map(cuenta), rutinas: rutinas().map((x) => ({ id: x.id, nombre: x.titulo ?? x.que, cuando: diceCuando(x), duda: dudaHora(x), activa: x.activa, proxima: x.proxima, ultima: x.ultima, haciendo: haciendo.has(x.id), fallo: fallos.get(x.id) })), espera: { siempre, l: pendientes().map(({ id, titulo, cuando, donde, guia, cada, activa, vio, miro, mal: no, avisado, veces, sirve }) => ({ id, titulo, cuando, donde, cada, activa, vio, miro, mal: no, avisado, sirve, antes: veces.map((x) => x.v).filter((v, i, t) => v !== undefined && v !== t[i - 1]).slice(-4), mirando: mirando.has(id), fallo: fallos.get(id), guia: guia && lista.find((x) => x.carpeta === guia && x.haz)?.id })) }, hechos: lista.map(({ carpeta, deGuia, ...x }) => ({ ...x, ...(x.encargo && { id2: lista.find((y) => y.guia && y.carpeta === deGuia)?.id }) })) });
  /** Un encargo va aquí mismo, y no en otro programa, porque se para y espera a que la persona conteste. */
  const sigueEncargo = (t, f) => { Object.assign(t, { acaba: undefined, r: undefined, senal: t.senal ?? new AbortController() }); f(t.senal.signal).then(async (r) => { t.r = r; if (t.alParar) enMovil(t, r); t.alParar?.({ estado: { hecho: 'hecho', dejado: 'dejado', pregunta: 'espera', elige: 'espera' }[r.estado] ?? 'mal', dice: r.tapa?.(r.dice) ?? r.dice, foto: r.fotoSin }); if (r.estado === 'hecho' || r.estado === 'dejado') { const antes = new Set(lista.map((x) => x.id)); lista = await hechos(suyo); Object.assign(t, { acaba: Date.now(), bien: true, dejado: r.estado === 'dejado', hecho: r.estado === 'hecho' ? lista.find((x) => !antes.has(x.id))?.id : undefined }); await tira(t.sobra); } }, async (e) => { t.dice += `${e.message}\n`; Object.assign(t, { acaba: Date.now(), bien: false }); t.alParar?.({ estado: 'mal', dice: e.message }); await tira(t.sobra); }); };
  // Lo que se hace solo y se para a falta de un «sí», se pregunta también en el móvil. Vale lo primero que conteste, aquí o allí
  const enMovil = async (t, r) => { try { if (t.deMovil && !['pregunta', 'elige'].includes(r.estado)) await alMovil({ titulo: r.estado === 'hecho' ? di`Ya está: ${t.nombre}` : t.nombre, texto: r.tapa?.(r.dice) ?? r.dice }); const x = await preguntaDe({ titulo: t.nombre, ...r, dice: r.tapa?.(r.dice) ?? r.dice }, { sigueViva: () => t.r === r }); if (!x || t.r !== r) return; t.deMovil = true; sigueEncargo(t, () => (x.si === false ? r.deja() : r.sigue(x.valor ? { valor: x.valor } : {}))); } catch (e) { console.log(e.message); } };
  /** Los avisos, con lo que se puede hacer desde el móvil: si ha salido un hueco en algo que ya sabe hacer, se ofrece a cogerlo. */
  const avisaYa = (x, { a, sirve, estado: como } = {}) => {
    const h = sirve && lista.find((y) => y.carpeta === a.guia && y.haz), m = elMovil(), sale = h && m?.detalle && new Promise((ok) => { preguntaMovil({ ...x, opciones: [di`Cógelo`, di`Ahora no`], tope: 60 * 60000, alSalir: () => ok(true) }, m).then((n) => { if (n === 0) empiezaEncargo(h, { ...a.valores, ...sirve }, false, undefined, () => {}, true); }, (e) => { console.log(e.message); ok(false); }); });
    return avisale({ ...x, ...(sale ? { sinMovil: sale } : como === 'espera' && m?.detalle && { sinMovil: true }) });
  };
  const empiezaEncargo = (hecho, valores, ventana, sobra, alParar, deMovil) => { const t = { n: ++n, que: 'hazlo', nombre: hecho.nombre, desde: Date.now(), dice: '', sobra, alParar, deMovil }; cola.push(t); sigueEncargo(t, (senal) => encarga(hecho.carpeta, valores, { ventana, senal, ia: buscaIa, destinos: join(suyo, 'encargos'), avisa: (x) => { t.dice = `${t.dice}${x}\n`.slice(-8000); } })); };
  const empieza = (que, x, nombre, sobra) => {
    const t = { n: ++n, que, nombre, desde: Date.now(), dice: '' }; cola.push(t);
    t.h = spawn(process.execPath, trabajos[que](x), { cwd: AQUI, env: { ...process.env, TESTARUDO_IDIOMA: SU_IDIOMA, TESTARUDO_CARPETA: suyo, TESTARUDO_MIO: MIO }, windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] });
    for (const s of [t.h.stdout, t.h.stderr]) s.setEncoding('utf8').on('data', (d) => { t.dice = (t.dice + d).slice(-8000); });
    t.h.on('close', async (codigo) => { const antes = new Set(lista.map((x) => x.id)); lista = await hechos(suyo); Object.assign(t, { acaba: Date.now(), bien: codigo === 0, hecho: lista.find((x) => !antes.has(x.id))?.id ?? (['refallo', 'repasa'].includes(que) ? x.hecho.id : undefined) }); await tira(sobra); });
  };
  // Lo que se pide con palabras: una conversación, aquí mismo. Cada turno es lo que ha dicho la persona y lo que ha ido saliendo
  // Lo que está pendiente: se mira solo mientras esto esté abierto. Con la IA ocupada en la conversación, se deja para luego
  const fallos = new Map(); // por qué no se ha podido hacer lo último que se pidió con «Mirar ahora» o «Hacerla ahora»: se enseña en su fila
  const mirando = new Set(), miraYa = (cual) => { const van = pendientes().filter((a) => (cual ? a.id === cual : a.activa && a.proxima <= Date.now())); for (const a of van) { mirando.add(a.id); fallos.delete(a.id); } return van.length ? pasada({ cual, ia: buscaIa, avisale: avisaYa, enlace: (a) => a.donde ?? `http://127.0.0.1:${s.address()?.port}/#espera` }).catch((e) => { console.log(e.message); if (cual) fallos.set(cual, e.message); }).finally(() => { for (const a of van) mirando.delete(a.id); }) : undefined; };
  // Las rutinas, a su hora. Las que son una guía van a la cola, con su «¿lo hago?»: aquí sí hay quien conteste
  const haciendo = new Set(), hazYa = (cual) => { const van = rutinas().filter((x) => (cual ? x.id === cual : x.activa && x.proxima <= Date.now())); if (!van.length) return undefined; for (const x of van) fallos.delete(x.id); return tanda({ cual, ia: buscaIa, avisale: avisaYa, enlace: () => `http://127.0.0.1:${s.address()?.port}/#rutinas`, haga: async (x, mas) => { haciendo.add(x.id); try { const h = x.guia && lista.find((y) => y.carpeta === x.guia && y.haz); let ya; return await (h ? new Promise((ok) => { empiezaEncargo(h, x.valores ?? {}, false, undefined, (r) => { if (ya) apunta(x.id, r).catch(() => {}); ya = true; ok(r); }); }) : hazla(x, mas)); } finally { haciendo.delete(x.id); } } }).catch((e) => { console.log(e.message); if (cual) fallos.set(cual, e.message); }).finally(() => haciendo.delete(cual)); };
  let poniendo = false, tocando; const tic = setInterval(async () => { if (poniendo || tocando || mirando.size || turnos.at(-1)?.va) return; tocando = true; await miraYa(); await hazYa(); tocando = false; }, cadaCuanto); let siempre = await suReloj.puesto().catch(() => false); if (siempre) suReloj.pon().catch(() => {}); // por si ha cambiado de sitio
  const turnos = [], fotos = new Map(); let habla, corta, cuantas = 0, delNavegador = false;
  const sale = ({ dice, hace, escribe, hallado, mal: no, vista: v, falta, duda, texto, fotos: sinFotos, respuesta }) => {
    const t = turnos.at(-1); if (!t) return; if (hace) { t.hace = hace; return; } if (escribe !== undefined) { t.escribe = escribe; return; } const u = t.partes.at(-1); t.escribe = '';
    // de cada cita basta un trozo para la página, que esto se le manda cada poco; el móvil lo quiere en letra
    if (hallado) { t.partes.push({ k: ++cuantas, v: 1, hallado: { ...hallado, citas: hallado.citas.map((x, i) => { const n = i ? 280 : 900; return { ...x, texto: x.texto.length > n ? `${x.texto.slice(0, n)}…` : x.texto }; }), precios: hallado.precios.slice(0, 8) }, ...(t.movil && { dice: enTexto(hallado) }) }); return; }
    if (v && u?.vista?.estado === 'va' && v.vista === 'encargo') Object.assign(u, { vista: v, v: u.v + 1 }); // los pasos en una misma web se ven en el mismo sitio, según van pasando
    else t.partes.push({ k: ++cuantas, v: 1, ...(v ? { vista: v, ...(t.movil && { texto }) } : dice ? { dice, ...(respuesta && { respuesta }) } : no ? { mal: no, ...(sinFotos && { fotos: true }) } : falta ? { dice: sinIa(duda, habla.m.tools), falta: true, guia: lista.find((x) => x.carpeta === duda?.carpeta && x.haz)?.id, valores: duda?.args } : {}) });
  };
  /** Le pasa la conversación a la IA del navegador, y espera a que la página traiga lo que ha dicho. Las preguntas van en fila, y la página solo ve la primera: a cada una se le cuenta el tiempo desde que le toca. */
  const preguntas = [], leToca = () => { const [x] = preguntas; if (x) x.reloj ??= setTimeout(() => x.no(new Error(di`La IA de tu navegador no contesta.`)), 180000); };
  const alNavegador = (_, { messages, response_format: f }, { senal } = {}) => new Promise((ok, no) => {
    const fin = (g) => (x) => { clearTimeout(mia.reloj); senal?.removeEventListener('abort', para); if (preguntas.includes(mia)) preguntas.splice(preguntas.indexOf(mia), 1); leToca(); g(x); }, mia = { id: ++cuantas, mensajes: messages, forma: f?.json_schema.schema, ok: fin(ok), no: fin(no) }, para = () => mia.no(new Error(di`Parado.`));
    if (senal?.aborted) para(); else { senal?.addEventListener('abort', para); preguntas.push(mia); leToca(); }
  });
  /** Si se le puede mandar una foto a una IA que no está en este ordenador: lo contesta la persona en la página, con los botones. En el móvil no se ve qué foto es, así que ahí no se pregunta. */
  let permiso; const preguntaFoto = (de, senal) => (turnos.at(-1)?.movil ? undefined : new Promise((ok, no) => { const p = { k: ++cuantas, v: 1, permiso: { de, dice: PREGUNTA_FOTO(de) } }, fin = (si) => { senal?.removeEventListener('abort', para); permiso = undefined; Object.assign(p.permiso, { si, listo: true }); p.v++; }, para = () => { fin(); no(Object.assign(new Error(di`Parado.`), { parado: true })); }; turnos.at(-1).partes.push(p); permiso = { k: p.k, contesta(si) { fin(si); ok(si); } }; senal?.addEventListener('abort', para, { once: true }); }));
  const conversa = () => { // se prepara la primera vez que hace falta
    if (habla) return habla; const m = bolsa();
    const prueba = { name: 'prueba', title: di`Que la use una IA`, description: di`Prueba una web a fondo, como una persona, hasta encontrar lo que falla. Tarda media hora o más. Solo si te piden probarla a fondo: para mirarla por encima, «revisa».`, inputSchema: { type: 'object', properties: { donde: { type: 'string', description: di`La dirección, o la ruta de la carpeta` } }, required: ['donde'] }, async haz({ donde }, dice, _, senal) { const d = existsSync(donde) ? resolve(donde) : direccionDe(donde); if (!d) throw new Error(di`Falta decir qué web, en «donde»: una dirección o la carpeta de un proyecto.`); const suya = await buscaIa().catch(() => undefined); if (suya) await dejaFoto(suya, (de) => preguntaFoto(de, senal)); /* ahora hay quien conteste; luego, no */ empieza('prueba', { donde: d, vueltas: 2, modelo: '' }, d); return di`Empezado. Tarda un buen rato: se ve más abajo, en «En marcha».`; } };
    habla = { m, c: charla({ m, mas: [prueba], sale, preguntaFoto, halla, quiereSaber, buscaIa: async () => (await buscaIa()) ?? (delNavegador ? DEL_NAVEGADOR(alNavegador) : undefined) }) }; return habla;
  };
  const enMarchaYa = (t) => Object.assign(t, { va: true, hace: '', escribe: '', desde: Date.now() }), yaEsta = (t) => Object.assign(t, { va: false, hace: '', escribe: '' });
  // «Parar» acaba el turno al momento, aunque lo que se esté haciendo no haga caso: así nunca se queda en marcha para siempre
  const enTurno = (t, f) => { const { signal } = (corta = new AbortController()), para = new Promise((_, no) => { signal.addEventListener('abort', () => no(Object.assign(new Error(di`Parado.`), { parado: true })), { once: true }); }); enMarchaYa(t); return Promise.race([f(signal), para]).catch((e) => { t.partes.push({ k: ++cuantas, v: 1, ...(e.parado ? { mal: di`Parado.` } : { mal: e.message }) }); }).finally(async () => { lista = await hechos(suyo); yaEsta(t); }); };
  /** La persona contesta a lo que se ha parado en la conversación, en la pantalla o en el móvil. */
  const contesta = async (x) => { const t = turnos.at(-1); corta = new AbortController(); enMarchaYa(t); const { r: h, sigue } = await habla.c.contesta(x, corta.signal).catch((e) => ({ r: { mal: true, texto: e.message } })), p = turnos.flatMap((y) => y.partes).find((y) => y.vista?.id === x.id); if (p && h.vista) p.vista = h.vista; const fin = sigue ? enTurno(t, sigue) : hechos(suyo).then((l) => { lista = l; yaEsta(t); }); return { h, p, fin }; };
  // Lo que la persona escribe en el móvil entra en esta misma conversación, y se le contesta allí
  let sinVerDicho = false, sinMovil, filaMovil = Promise.resolve(); const libre = async () => { while (turnos.at(-1)?.va) await pausa(300); };
  const delMovil = async (texto) => { await libre(); const t = { n: ++cuantas, yo: texto, partes: [], movil: true }; let van = 0; const salen = () => { const l = t.partes.slice(van); van = t.partes.length; return l; }; turnos.push(t); await conElMovil(texto, { dime: async (x) => { await enTurno(t, (senal) => conversa().c.pide(x, senal)); if (habla.c.sinVer && !sinVerDicho) { sinVerDicho = true; t.partes.push({ k: ++cuantas, v: 1, dice: SIN_VER(habla.c.sinVer) }); } return salen(); }, contesta: async (a) => { const { h, fin } = await contesta(a); await fin; return [...(h.vista ? [{ vista: h.vista }] : h.texto ? [{ mal: h.texto }] : []), ...salen()]; }, sigueViva: (id) => habla?.c.espera === id }); };
  const oyeMovil = () => { sinMovil?.abort(); sinMovil = undefined; if (!elMovil()?.pide) return; sinMovil = new AbortController(); encargos((x) => { filaMovil = filaMovil.then(() => delMovil(x)).catch((e) => console.log(e.message)); }, { senal: sinMovil.signal }).catch((e) => console.log(e.message)); };
  /** Todos los modelos que hay, y el que se va a usar: el que eligió la persona o el mejor. */
  const laSuya = async () => { const todos = (await ias()).flatMap((x) => x.modelos.map((m) => ({ ...m, de: x.nombre, url: x.url ?? 'http://localhost', modelo: m.id }))), e = elegida(); return { todos, suya: todos.find((m) => m.id === e.modelo && (!e.url || m.url === e.url)) ?? (e.url && fueraDe(e) ? e : elige(todos)) }; };
  let suya, ofrecida; const s = servidor(async (q, r) => {
    const da = (x, c = 200) => r.writeHead(c, { 'content-type': 'application/json' }).end(JSON.stringify(x)), mal = (fallo) => da({ fallo }, 400), yo = `127.0.0.1:${s.address().port}`;
    if (q.headers.host !== yo || (q.headers.origin && q.headers.origin !== `http://${yo}`)) return r.writeHead(403).end(); // solo esta página, no otra que esté abierta en el navegador
    const { pathname } = new URL(q.url, 'http://x'), reto = /^\/soy\/([\da-f]{32})$/.exec(pathname)?.[1]; if (reto) return r.end(firma(reto, s.address().port));
    if (!pathname.startsWith(`/${suya}/`)) return r.writeHead(403, { 'content-type': 'text/html; charset=utf-8' }).end(`<!DOCTYPE html><meta name="viewport" content="width=device-width"><title>Testarudo</title><p>${di`Esta página solo se abre desde Testarudo. Ábrelo otra vez y sigue por aquí.`}</p>${pathname === '/' ? '<script>try { const l = localStorage.llave; if (l) location.replace(`/${encodeURIComponent(l)}/${location.hash}`); } catch {}</script>' : ''}`); // en el mismo ordenador puede haber otras personas. Al navegador que ya ha entrado le vale la dirección sin la llave, que es la que va en los avisos: la tiene apuntada él, y no en una cookie, que se la daría también a los demás puertos
    const ruta = decodeURIComponent(pathname.slice(suya.length + 1));
    if (q.method === 'GET') {
      if (ruta === '/') return r.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'content-security-policy': "frame-ancestors 'none'" }).end(html);
      if (ruta === '/estado') return da(estado());
      if (ruta === '/vista') return r.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'content-security-policy': "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:; frame-ancestors 'self'; sandbox allow-scripts" }).end(vista()); // enseña cosas de otras webs: va aparte, sin poder tocar esta página
      if (ruta === '/ias') { const { todos, suya: x } = await laSuya(), de = x && fueraDe(x); return da({ modelos: todos.map((m) => ({ id: m.id, de: m.de, manos: m.manos !== false, ojos: m.ojos, ...(fueraDe(m) && { fuera: fueraDe(m), fotos: fotosFuera(m) }) })), mejor: x?.modelo, fuera: de ?? false, fotos: x ? fotosFuera(x) : true }); }
      const [, deTurno] = /^\/foto\/(\d+)$/.exec(ruta) ?? []; if (deTurno) { const b = fotos.get(Number(deTurno)); return b ? r.writeHead(200, { 'content-type': b[0] === 0xff ? 'image/jpeg' : 'image/png', 'cache-control': 'no-store' }).end(b) : r.writeHead(404).end(); }
      if (ruta === '/campos') { // lo que se puede cambiar de una guía, para preguntarlo
        const x = lista.find((y) => y.id === new URL(q.url, 'http://x').searchParams.get('id') && y.haz), g = x && (await json(join(x.carpeta, 'guia.json'))); if (!g) return mal(di`Eso ya no está.`); const { l, paran, entrar } = pasosDe(g), hay = misDatos();
        return da({ titulo: g.titulo, para: paran.size ? queHaria(l[Math.min(...paran)]) : '', entra: entrar.hasta >= 0, campos: parametros(g).filter((y) => !y.entra).map(({ clave, nombre, dice, vale, opciones, fecha, archivo, dato }) => ({ clave, nombre: dato || !nombre ? DATOS[dato] ?? nombre : nombre, dice, vale, opciones, fecha, archivo, dato, guardado: !!(dato && hay[dato]) })) });
      }
      const dePendiente = /^\/(pendiente|rutina)\/([a-z\d]+)$/.exec(ruta); if (dePendiente) { const b = await readFile(join(MIO, `${dePendiente[1]}s`, dePendiente[2], 'foto.jpg')).catch(() => undefined); return b ? r.writeHead(200, { 'content-type': 'image/jpeg', 'cache-control': 'no-cache' }).end(b) : r.writeHead(404).end(); }
      if (ruta === '/movil') { const m = elMovil(); if (!m) return da({}); const e = enlaces(m), dibuja = (x) => { try { return trazo(x); } catch { return undefined; } }; return da({ puesto: true, servidor: new URL(m.servidor).host, canal: m.canal, detalle: m.detalle, pide: m.pide, visto: m.visto, ...e, qr: { web: dibuja(e.web), android: dibuja(e.android) } }); }
      if (ruta === '/mios') return da({ datos: Object.entries(DATOS).map(([clave, nombre]) => ({ clave, nombre, vale: misDatos()[clave] ?? '' })), webs: recordadas() });
      const deEncargo = /^\/encargo\/(\d+)\//.exec(ruta), foto = deEncargo && cola.find((t) => t.n === Number(deEncargo[1]))?.r?.ruta; if (foto) return r.writeHead(200, { 'content-type': 'image/jpeg', 'cache-control': 'no-store' }).end(await readFile(foto).catch(() => undefined));
      const f = resolve(suyo, `.${ruta.slice('/ver'.length)}`), h = ruta.startsWith('/ver/') && lista.find((x) => f.startsWith(x.carpeta + sep));
      const cuerpo = h && TIPOS[extname(f)] && (await readFile(f).catch(() => undefined));
      return cuerpo ? r.writeHead(200, { 'content-type': TIPOS[extname(f)], 'content-security-policy': `default-src 'self' data: blob: 'unsafe-inline'; connect-src 'none'; form-action 'none'${extname(f) === '.html' ? '; sandbox allow-scripts allow-popups allow-popups-to-escape-sandbox allow-downloads allow-modals' : ''}` }).end(cuerpo) : r.writeHead(404).end(); // un informe enseña cosas de otras webs: que no pueda mandar nada, ni mirar en esta página, donde están los datos de la persona
    }
    if (q.method !== 'POST' || !/^application\/json/.test(q.headers['content-type'] ?? '')) return r.writeHead(405).end();
    const trozos = []; for await (const x of q) trozos.push(x);
    let a; try { a = JSON.parse(Buffer.concat(trozos).toString() || '{}'); } catch { return mal('?'); } if (a === null) return mal('?'); // «null» también es un JSON bien escrito
    const hecho = lista.find((x) => x.id === a.id); if (poniendo && ['/pide', '/usa', '/haz', '/hazlo', '/sigue', '/espera', '/rutina', '/quita', '/mios'].includes(ruta)) return mal(di`Me estoy poniendo al día. Espera un momento a que acabe.`); // lo que se guardara ahora podría quedarse en la versión de antes
    if (ruta === '/pide') {
      const texto = String(a.texto ?? '').trim().slice(0, 20000), foto = typeof a.foto === 'string' ? Buffer.from(a.foto.slice(0, 11e6), 'base64') : undefined;
      if (foto?.length > 8e6) return mal(di`Esa foto es demasiado grande.`); if (foto && !/^(ffd8ff|89504e47)/.test(foto.toString('hex', 0, 4))) return mal(di`No puedo abrir eso como una foto. Prueba con una captura de pantalla, o con un JPG o un PNG.`);
      if (!texto) return mal(foto ? di`Escribe qué quieres saber de la foto.` : di`Escribe primero qué necesitas.`); if (turnos.at(-1)?.va) return mal(di`Todavía estoy con lo de antes. Espera a que acabe, o páralo.`);
      delNavegador = a.navegador === true; const t = { n: ++cuantas, yo: texto, partes: [], foto: !!foto }; if (foto) fotos.set(t.n, foto); turnos.push(t); enTurno(t, (senal) => conversa().c.pide(texto, senal, undefined, undefined, foto)); // la foto solo está en la memoria, hasta que se empieza otra cosa
    } else if (ruta === '/usa') { // lo que piden las pantallas de la conversación: sus fotos, y lo que ha contestado la persona
      if (!habla || !['ve', 'contesta'].includes(a.name)) return mal('?'); const x = a.arguments ?? {};
      if (a.name === 've') return da(await habla.m.tools.find((t) => t.name === 've').haz(x).then(arma, (e) => arma({ mal: true, texto: e.message })));
      if (turnos.at(-1).va) return mal(di`Todavía estoy con lo de antes. Espera a que acabe, o páralo.`); const { h, p } = await contesta(x);
      return da({ ...arma(h), v: p?.v });
    } else if (ruta === '/pensado') { const [piensa] = preguntas; if (piensa?.id === a.id) { if (typeof a.texto === 'string') piensa.ok({ estado: 200, texto: JSON.stringify({ choices: [{ finish_reason: 'stop', message: { content: a.texto } }] }) }); else piensa.no(new Error(`${di`la IA de tu navegador`}: ${String(a.mal ?? '?').slice(0, 300)}`)); } }
    else if (ruta === '/permiso') { if (permiso?.k === a.k && typeof a.si === 'boolean') permiso.contesta(a.si); }
    else if (ruta === '/fotos') { const { todos, suya: x } = await laSuya(), y = a.k ? habla?.c.ia : a.modelo ? todos.find((m) => m.id === a.modelo) : x; if (typeof a.si === 'boolean' && y && fueraDe(y)) apuntaFotos(y, a.si); } // la que no ha querido mandar hace un momento, o la que se usa
    else if (ruta === '/calla') corta?.abort();
    else if (ruta === '/nueva') { corta?.abort(); turnos.length = 0; fotos.clear(); habla?.c.nueva(); }
    else if (ruta === '/ia') { const m = (await laSuya()).todos.find((x) => x.id === a.modelo); prefiere(String(a.modelo ?? ''), m?.url, undefined, m?.nube); }
    else if (ruta === '/haz') {
      if (!Object.hasOwn(trabajos, a.que)) return mal('?');
      const llega = a.que === 'fallo' && String(a.aviso ?? '').trim(); let sobra;
      const escrito = String(a.donde ?? '').trim().replace(/^"|"$/g, '').replace(/^~(?=[\\/])/, homedir()), { webs, rutas } = sitiosDe(escrito), dentro = [...webs, ...rutas]; // «mira mi-web.com» también dice qué web es
      const donde = hecho ? hecho.donde : existsSync(escrito) && escrito ? resolve(escrito) : direccionDe(escrito) ?? (dentro.length === 1 ? dentro[0] : undefined);
      if (a.que === 'boton' && !(donde && existsSync(donde))) return mal(di`Para esto hace falta la carpeta de tu web, donde están sus archivos.`);
      if (a.que === 'boton' && a.correo && !/^[^\s"<>@]+@[^\s"<>@]+$/.test(a.correo)) return mal(di`Ese correo no está bien escrito.`);
      if (a.que === 'fallo') { // lo que se pega se guarda aparte, para dárselo al que lo repite
        if (!llega) return mal(di`Pega el aviso, o elige el archivo.`);
        if (escrito && !donde) return mal(di`No encuentro «${escrito}». Escribe la dirección de una web, como mi-web.com, o la carpeta de un proyecto tuyo.`);
        if (!/^https:\/\/github\.com\/\S+$/.test(llega)) { try { leeAviso(llega); } catch (e) { return mal(e.message); } sobra = aparte('aviso'); await writeFile(join(sobra, 'aviso.txt'), llega); }
        empieza('fallo', { aviso: sobra ? join(sobra, 'aviso.txt') : llega, donde }, sobra ? leeAviso(llega).dice.split('\n')[0].slice(0, 120) || di`Algo no va` : llega, sobra); return da(estado());
      }
      if (!hecho && !donde && !(a.que === 'ensena' && !escrito)) return mal(escrito ? di`No encuentro «${escrito}». Escribe la dirección de una web, como mi-web.com, o la carpeta de un proyecto tuyo.` : di`Escribe primero qué web quieres.`);
      if (cola.some((t) => !t.acaba && t.que === a.que && t.nombre === (hecho?.nombre ?? donde))) return mal(di`Ya está en ello.`);
      empieza(a.que, { donde: donde ?? '', titulo: a.titulo, correo: a.correo, hecho, vueltas: [1, 2, 5].includes(Number(a.vueltas)) ? Number(a.vueltas) : 2, modelo: /^[\w.:/@+ -]{1,150}$/.test(a.modelo ?? '') ? a.modelo : '' }, hecho?.nombre ?? donde ?? '');
    } else if (ruta === '/reparte') { // de un correo o una nota, a las casillas de una guía
      const g = hecho?.haz && (await json(join(hecho.carpeta, 'guia.json'))); if (!g) return mal(di`Eso ya no está.`); const ia = (await buscaIa().catch(() => undefined)) ?? (delNavegador ? DEL_NAVEGADOR(alNavegador) : undefined);
      return da({ valores: await conTexto(g, String(a.texto ?? '').slice(0, 20000), ia && (async (m, forma) => (await turno(ia, m, { forma, tope: 600 })).dice)) });
    } else if (ruta === '/hazlo') {
      const g = hecho?.haz && (await json(join(hecho.carpeta, 'guia.json'))); if (!g) return mal(di`Eso ya no está.`); if (cola.some((t) => !t.acaba && t.que === 'hazlo' && t.nombre === hecho.nombre)) return mal(di`Ya está en ello.`);
      const campos = parametros(g).filter((x) => !x.entra), valores = {}, nuevos = {}; let sobra;
      for (const x of campos) {
        const v = a.valores?.[x.clave]; if (x.archivo && v?.nombre) { sobra ??= aparte('encargo'); valores[x.clave] = join(sobra, basename(String(v.nombre)).replace(/[^\p{L}\d ._()-]/gu, '_') || 'archivo'); await writeFile(valores[x.clave], Buffer.from(String(v.datos ?? ''), 'base64')); continue; }
        if (typeof v !== 'string' || (!v.trim() && (x.dato || x.opciones))) continue; valores[x.clave] = v; if (x.dato && a.recuerda) nuevos[x.dato] = v;
      }
      if (Object.keys(nuevos).length) guardaDatos({ ...misDatos(), ...nuevos }); empiezaEncargo(hecho, valores, a.ventana === true, sobra);
    } else if (ruta === '/sigue') {
      const t = cola.find((x) => x.n === a.n && x.r?.sigue && !x.acaba); if (!t) return mal(di`Eso ya no está.`); const { r: antes } = t;
      sigueEncargo(t, () => (a.si === false ? antes.deja() : antes.sigue({ ...(typeof a.valor === 'string' && { valor: a.valor }), ...(antes.controles?.some((c) => c.en === a.ahora) && { ahora: a.ahora }) })));
    } else if (ruta === '/espera') { // mirar uno ahora, dejar de mirarlo, o que mire también con esto cerrado
      if (typeof a.siempre === 'boolean') { try { await (a.siempre ? suReloj.pon() : suReloj.quita()); siempre = a.siempre; } catch (e) { return mal(e.message); } }
      else if (a.quita) { if (!(await olvidalo(String(a.id)))) return mal(di`Eso ya no está.`); } else { if (!pendientes().some((x) => x.id === a.id)) return mal(di`Eso ya no está.`); if (!mirando.has(a.id)) miraYa(a.id); }
    } else if (ruta === '/movil') {
      try {
        if (a.apaga) { apaga(); oyeMovil(); }
        else if (a.prueba) { const m = elMovil(); if (!m) return mal(di`Eso ya no está.`); preguntaMovil({ titulo: di`Conectado con tu ordenador`, texto: di`Aquí te llegará lo que Testarudo tenga que decirte. Pulsa el botón para comprobarlo.`, opciones: [di`Me ha llegado`], tope: 180000 }, { ...m, detalle: true }).then((x) => x === 0 && ponVisto(), (e) => { falloMovil = e.message; }); falloMovil = undefined; }
        else { await enciende({ servidor: a.servidor || undefined, detalle: typeof a.detalle === 'boolean' ? a.detalle : undefined, pide: typeof a.pide === 'boolean' ? a.pide : undefined }); oyeMovil(); }
      } catch (e) { return mal(e.message); }
    } else if (ruta === '/rutina') { if (!rutinas().some((x) => x.id === a.id)) return mal(di`Eso ya no está.`); if (a.quita) await quitaRutina(a.id); else if (a.hora) { try { await ponHora(a.id, String(a.hora)); } catch (e) { return mal(e.message); } } else if (!haciendo.has(a.id)) { haciendo.add(a.id); hazYa(a.id); } } else if (ruta === '/mios') { if (a.datos) guardaDatos(a.datos); if (a.olvida) olvida(String(a.olvida)); }
    else if (ruta === '/para') { const t = cola.find((x) => x.n === a.n); if (t && !t.acaba && t.senal) { t.senal.abort(); if (t.r) { await (t.r.deja ?? t.r.cierra)?.(); cola.splice(cola.indexOf(t), 1); } } else if (t && !t.acaba) mata(t.h.pid); else if (t) cola.splice(cola.indexOf(t), 1); }
    else if (ruta === '/abre') { const hay = hecho && (await readdir(hecho.carpeta).catch(() => undefined)), pdf = hay?.find((x) => x.endsWith('.pdf')); if (!hay || (a.que === 'pdf' && !pdf)) return mal(di`Eso ya no está.`); abreFuera(a.que === 'pdf' ? join(hecho.carpeta, pdf) : hecho.carpeta); }
    else if (ruta === '/quita') { if (!hecho) return mal(di`Eso ya no está.`); await mkdir(papelera, { recursive: true }); await rename(hecho.carpeta, join(papelera, hecho.id.replace('/', '-'))); lista = await hechos(suyo); } // no se borra: se aparta
    else if (ruta === '/version') { const x = await alDia.hayOtra(); ofrecida = x.sha; return da(x); }
    else if (ruta === '/actualiza') { // solo la versión que se le acaba de enseñar
      if (!/^[\da-f]{40}$/.test(a.sha ?? '') || a.sha !== ofrecida) return mal('?'); if (poniendo) return mal(di`Ya está en ello.`); if (turnos.at(-1)?.va || mirando.size || haciendo.size || cola.some((t) => !t.acaba)) return mal(di`Estoy haciendo algo, y se quedaría a medias. Espera a que acabe, o páralo.`);
      poniendo = true; try { return da(await alDia.actualiza({ sha: a.sha })); } catch (e) { return mal(e.message); } finally { poniendo = false; }
    } else if (ruta === '/cierra') { r.on('finish', () => { cierra(); alCerrar(); }); return da({}); }
    else return r.writeHead(404).end();
    return da(estado());
  });
  await new Promise((ok, no) => s.on('error', no).listen(puerto, '127.0.0.1', () => { suya = llaveDe(s.address().port); ok(); })).catch((e) => { clearInterval(tic); sinMovil?.abort(); throw e; }); // si no se abre, que tampoco se quede mirando lo pendiente
  const cierra = () => { clearInterval(tic); sinMovil?.abort(); corta?.abort(); habla?.c.cierra(); for (const t of cola) if (!t.acaba) { if (t.senal) t.senal.abort(); else mata(t.h.pid); } s.close(); s.closeAllConnections(); };
  return { url: `http://127.0.0.1:${s.address().port}/${suya}/`, s, cola, cierra };
}

if (process.argv[1] && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) (async () => { // sin esperarlo aquí: lo que carga después puede necesitar este mismo archivo, y se quedarían esperándose los dos
  const abre = (u) => { if (!process.argv.includes('--sin-abrir')) abreFuera(entrada(u)); };
  if (process.argv.includes('--cierra')) { const hay = (await Promise.all(Array.from({ length: 10 }, async (_, i) => { const u = `http://127.0.0.1:${PUERTO + i}/`; return (await esMia(u)) && fetch(`${u}${llaveDe(PUERTO + i)}/cierra`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}', signal: AbortSignal.timeout(5000) }).then((r) => r.ok, () => false); }))).some(Boolean); console.log(hay ? di`Testarudo se ha cerrado.` : di`No estaba abierto.`); return; }
  for (let puerto = PUERTO; ; puerto++) try { // si ese sitio lo tiene otro programa, o el Testarudo de otra persona, se abre al lado
    const c = await casa({ puerto, alCerrar: () => process.exit() });
    console.log(`\n${di`Testarudo está en ${c.url}`}\n${di`Para cerrarlo, cierra esta ventana o pulsa Ctrl+C.`}\n`);
    for (const x of ['SIGINT', 'SIGHUP', 'SIGTERM']) process.on(x, () => { c.cierra(); process.exit(); });
    abre(c.url); break;
  } catch (e) {
    if (e.code !== 'EADDRINUSE' || puerto >= PUERTO + 9) throw e; const u = `http://127.0.0.1:${puerto}/`;
    if (await esMia(u)) { console.log(di`Ya estaba abierto.`); abre(`${u}${llaveDe(puerto)}/`); break; }
  }
})().catch(async (e) => {
  console.error(e); process.exitCode = 1; if (!process.argv.includes('--sin-ventana')) return;
  const f = join(MIO, di`Testarudo no se abre.txt`); await mkdir(MIO, { recursive: true }); await writeFile(f, `${di`Testarudo no ha podido abrirse. Reinicia el ordenador y prueba otra vez. Si sigue igual, vuelve a instalarlo: tus datos no se pierden.`}\r\n\r\n${e.stack}\r\n`); abreFuera(f);
});
