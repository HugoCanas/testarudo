// Una web abierta que una IA va usando poco a poco por la persona: busca, lee, rellena, avanza. Antes de comprar, enviar o borrar se para, y contesta la persona.
// Lo que hace queda apuntado: se puede guardar como guía, y desde entonces se repite solo, sin IA y con otros datos.
import { mkdir, writeFile } from 'node:fs/promises';
import { basename, join } from 'node:path';
import { guardaEn, hoy, lanza, lanzaDeFuera, tira } from './ajustes.mjs';
import { misDatos } from './cuentas.mjs';
import { deCasa, porQueNoAbre } from './direcciones.mjs';
import { TUYO } from './ensena.mjs';
import { suenaA } from './escenas.mjs';
import { apodo, DE_ELLA, HAY_PANTALLA, PIDE_PERSONA, retrata, tapador } from './haz.mjs';
import { di, LENGUA, LENGUA_WEB } from './idioma.mjs';
import { vetos } from './juzga.mjs';
import { ACCIONES, aria, busca, dicho, porque } from './manos-web.mjs';
import { cambios, firma, llamado, resumen } from './pantalla.mjs';
import { ofrecidas, queOfrece } from './paraia.mjs';

/** Lo que se puede hacer: poco y claro, para que lo entienda también una IA pequeña. */
export const PUEDE = ['pulsa', 'escribe', 'elige', 'tecla', 'rueda', 'atras', 'espera', 'usa'];
const SIN_SITIO = new Set(['tecla', 'atras', 'espera']), BORRA = /borr|elimin|cancel|cerrar? .*(cuenta|sesi[oó]n)|dar(me|se)? de baja|delete|remove|unsubscribe|(close|cancel) .*account|(log|sign) ?out/i, COOKIES = /^(rechaz\S+( tod[oa]s?)?|(aceptar )?s[oó]lo (las )?(necesarias|esenciales)|(continuar|seguir) sin aceptar|denegar( tod[oa]s?)?|reject( all)?( cookies)?|decline( all)?|(only )?(necessary|essential)( cookies)?( only)?|deny( all)?)( (las |todas las )?cookies( opcionales)?)?$/i;
/** Botones que hacen algo serio de una vez, sin haber escrito nada antes: repetir un pedido, devolverlo, salir en directo, juntar el código de otro o meter datos de fuera. */
const DE_GOLPE = /(?<!\p{L})(devu[eé]lv|devolver|repetir (el |mi |este |[uú]ltimo )*(pedido|compra)|volver a (pedir|comprar)|reorder|order again|buy again|refund|go live|(emitir|salir|transmitir) en directo|merge(?! (cells|column))|fusionar|import(ar?)?(?!\p{L}))/iu;
/** Lo que solo cambia cómo se ve un texto, y se deshace con otro clic: «Quitar negrita» no quita nada de la persona. */
const DE_ESTILO = /(?<!\p{L})(negritas?|cursivas?|subrayados?|tachados?|sangr[ií]as?|vi[ñn]etas?|bold|italics?|underlin\w*|strikethrough|indent\w*|bullets?)"?$/iu;
/** De quién es lo que hay que escribir: «[tu correo]» es el correo de la persona. */
const datoDe = (texto) => { const [, pedido] = /^\s*\[(.+)\]\s*$/.exec(texto ?? '') ?? []; return pedido && Object.keys(TUYO).find((k) => TUYO[k].toLowerCase() === pedido.toLowerCase() || k === pedido.toLowerCase()); };
/** Va dentro de la página: hace una de las cosas que ofrece la propia web, y da lo que conteste, como texto. */
const LA_WEB = async ([nombre, datos]) => { const r = await window.testarudoOfrece.get(nombre).hace(datos, { signal: AbortSignal.timeout(30000) }), l = Array.isArray(r?.content) ? r.content : undefined; return typeof r === 'string' ? r : l ? l.map((x) => x.text ?? '').filter(Boolean).join('\n') : JSON.stringify(r) ?? ''; };
const pausa = (ms) => new Promise((ok) => { setTimeout(ok, ms); }), corta = (t, n) => (t.length > n ? `${t.slice(0, n).trimEnd()}…` : t);

/** Va dentro de la página: qué pasaría al pulsar eso. `e` es el control o, con Intro, donde está el cursor. */
const QUE_ES = (e) => {
  const enlace = e.closest('a[href]'), boton = e.closest('button,input[type=submit],input[type=image],[role=button]'), f = (boton ?? e).form ?? e.closest('form'), escrito = 'input:not([type=hidden],[type=submit],[type=button],[type=reset],[type=image]),textarea,select';
  return { enlace: !!enlace && /^https?:/.test(enlace.href), busca: !!(e.closest('[role=search],search') || f?.matches('[role=search]') || f?.querySelector('input[type=search]')), manda: !!f && (!boton || ['submit', 'image'].includes(boton.type)), post: f?.method === 'post', cajas: f ? [...f.elements].filter((x) => x.matches(escrito)).length : 0 };
};
/** Si hacer eso compra, envía o borra algo. Buscar, pasar de página o quitar el aviso de las cookies, no. `lleva` es si ya se ha escrito o elegido algo: sin eso no hay nada que enviar. */
export const pesaMucho = (nombre, { enlace, busca, manda, post, cajas }, lleva) => !/filtr|b[uú]squeda|search|cookie/i.test(nombre) && !DE_ESTILO.test(nombre) && (BORRA.test(nombre) || (!enlace && !busca && DE_GOLPE.test(nombre)) || (!enlace && !busca && lleva && (suenaA(nombre) || (manda && (post || cajas > 1)))));

/**
 * La web que hay abierta. `abre(donde)` va a esa dirección y `da(pasos)` hace cosas en ella. Las dos devuelven en qué ha quedado, como haz():
 *   va        `texto` es lo que ha pasado y lo que se ve ahora, para la IA
 *   pregunta  el paso siguiente compra, envía o borra: `sigue()` lo da y `deja()` no
 *             también si va a escribir datos que la persona tiene guardados en un sitio en el que aún no ha dicho que sí
 *   falta     se ha pedido un dato de la persona que no está guardado: `falta` dice cuál, y `sigue()` lo pone cuando lo haya dado
 * La IA no ve los datos de la persona: los pide como [tu correo], y los pone Testarudo.
 */
export function viva({ sinVentana = !HAY_PANTALLA, ventana = false, avisa = () => {}, cabe = 6000, destinos = guardaEn('encargos'), quieto = 600000 } = {}) {
  let nav, encerrado, ctx, p, reloj, inicio = '', dados = [], permiso = false, sale = '', mios = {}, archivos = [], destino, puestos = new Map();
  const permitidos = new Set(); // en qué sitio ha dicho la persona que se puede escribir cada dato suyo
  const avisos = [], bajando = [], suyos = () => Object.entries({ ...misDatos(), ...mios }).filter(([k]) => puestos.has(k)).map(([k, v]) => [v, k]), tapa = (t) => tapador(suyos())(t);
  const cierra = async () => { clearTimeout(reloj); const n = nav; nav = p = undefined; permitidos.clear(); await n?.close().catch(() => {}); };
  const carpeta = async () => { destino ??= join(destinos, `${apodo(new URL(inicio || 'http://web').hostname.replace(/^www\./, ''), 30).replaceAll('_', '-')}-${hoy()}-${String(Date.now() % 60000).padStart(5, '0')}`); await mkdir(destino, { recursive: true }); return destino; };
  async function empieza(fuera) {
    nav = await (fuera ? lanzaDeFuera : lanza)({ headless: sinVentana || !ventana }); encerrado = fuera; ctx = await nav.newContext({ viewport: { width: 1280, height: 800 }, locale: LENGUA_WEB, acceptDownloads: true, reducedMotion: 'reduce' }); await ctx.addInitScript(ofrecidas);
    ctx.on('page', (x) => {
      x.setDefaultTimeout(5000); if (p) p = x; // lo que se abre en otra pestaña se sigue en ella
      x.on('close', () => { if (p === x) p = ctx.pages().at(-1); });
      x.on('dialog', (d) => { if (d.type() === 'confirm' && !permiso) { sale = d.message(); return d.dismiss(); } if (d.type() !== 'beforeunload') avisos.push(d.message()); return d.accept(); }); // «¿Seguro?»: a eso solo dice que sí la persona
      x.on('download', (d) => bajando.push((async () => { const f = join(await carpeta(), d.suggestedFilename().replace(/[^\p{L}\d ._()-]/gu, '_').slice(-120) || 'archivo'); await d.saveAs(f); if (!archivos.includes(f)) archivos.push(f); })().catch(() => {})));
    });
    // Un formulario que manda lo escrito y cambia de página no sale sin permiso, se llame como se llame su botón
    await ctx.route((u) => /^https?:$/.test(u.protocol), (r) => { const q = r.request(); if (q.method() !== 'POST' || !q.isNavigationRequest() || permiso || !dados.length) return r.fallback(); sale ||= di`quiere enviar lo que se ha escrito a ${new URL(q.url()).host}`; return r.abort(); });
    p = await ctx.newPage();
  }
  /** Espera a que la página deje de cambiar, y da lo que se ve. */
  async function mira() {
    await p.waitForLoadState('domcontentloaded', { timeout: 10000 }).catch(() => {}); let antes, l = [];
    for (const t = Date.now(); Date.now() - t < 5000; await pausa(200)) { l = await aria(p).catch(() => []); const f = firma(l); if (f === antes && l.length) break; antes = f; } return l;
  }
  /** Si la página quiere comprobar que hay una persona. Eso no se salta: si no enseña nada más, ahí se acaba; si es parte de un formulario, se puede leer, pero no enviar. */
  const humano = async () => !!(await p.locator(PIDE_PERSONA).filter({ visible: true }).count().catch(() => 0)), SOLO_ELLA = () => di`${new URL(p.url()).host} quiere comprobar que eres una persona, y eso solo lo puedes hacer tú.`;
  /** Lo que la web ofrece hacer a las IA (WebMCP): va más rápido que ir pulsando, y no se equivoca de botón. */
  const ofrece = async () => (await p.evaluate(queOfrece).catch(() => [])).filter((x) => !x.formulario).slice(0, 20), loQueOfrece = (l) => (l.length ? `\n${di`Esta web tiene esto preparado para las IA. Es mejor que ir pulsando: acción «usa», en «en» el nombre y en «texto» los datos, en JSON`}:\n${l.map((x) => `- ${x.nombre} ${JSON.stringify(Object.fromEntries(Object.entries(x.forma?.properties ?? {}).map(([k, v]) => [k, v.enum ?? v.description ?? v.type ?? ''])))}: ${corta(x.titulo && x.que ? `${x.titulo}. ${x.que}` : x.que || x.titulo, 200)}`).join('\n')}` : '');
  /** Lo que ve la IA: dónde está y la pantalla en pocas letras. */
  const pantalla = async (l) => `${di`Ahora estás en`}: ${p.url()} (${di`«${corta(await p.title().catch(() => ''), 90)}»`})\n${tapa(corta(resumen(l), cabe))}${(await humano()) ? `\n(${di`Para enviar algo desde aquí hay que demostrar que se es una persona: lo tiene que hacer ella.`})` : ''}${loQueOfrece(await ofrece())}`;
  const foto = (aqui) => retrata(p, Object.entries({ ...misDatos(), ...mios }).map(([k, v]) => [v, k]), aqui);
  const descansa = () => { clearTimeout(reloj); reloj = setTimeout(cierra, quieto); reloj.unref?.(); };
  const titulo = async () => corta((await p.title().catch(() => '')) || new URL(p.url()).host, 80), sitio = () => new URL(p.url()).host.replace(/^www\./, ''), conTodo = async (x, aqui) => ({ titulo: await titulo(), sitio: sitio(), tapa, url: p.url(), avisos: avisos.splice(0), archivos: [...archivos], pide: lleva(), destino, cierra, ...x, ...(await foto(aqui)) });
  const deSitio = (u) => new URL(u).host.replace(/^www\./, ''), permite = (claves, donde) => { for (const k of claves) permitidos.add(`${donde} ${k}`); };
  /** Lo que se ha escrito y elegido en esta página, para enseñárselo a la persona. */
  const lleva = () => { const m = new Map(); for (const { paso: x, dato, url } of dados) if (['escribe', 'elige'].includes(x.accion) && url === p.url()) m.set(x.en, { nombre: llamado(x.en).replace(/^[«“]|[»”]$/g, ''), valor: dato ? { ...misDatos(), ...mios }[dato] : x.texto, ...(dato && { tapado: TUYO[dato] }) }); return [...m.values()]; };
  /** Se apunta como algo hecho, con su foto, para poder mirarlo otro día. */
  async function apunta(x) { if (!x.foto) return x; const d = await carpeta(); x.destino = d; x.ruta = join(d, 'foto.jpg'); await writeFile(x.ruta, x.foto); await writeFile(join(d, 'encargo.json'), JSON.stringify({ titulo: x.titulo, estado: 'hecho', seguro: true, dice: tapa(x.dice), cuando: new Date().toISOString(), url: x.url, valores: Object.fromEntries(x.pide.filter((q) => !q.tapado).map((q) => [q.nombre, q.valor])), archivos: archivos.map((f) => basename(f)), foto: 'foto.jpg' }, null, 1)); return x; }

  const yo = {
    get abierta() { return !!p; }, get url() { return p?.url(); }, get inicio() { return inicio; }, get dados() { return dados.map(({ paso, dato, pregunto, cookies }) => ({ paso, dato, pregunto, cookies })); }, cierra,
    async abre(u, { conFoto } = {}) {
      const fuera = !deCasa(u); if (p && fuera && !encerrado) await cierra(); /* el de casa no lleva la caja de seguridad */ if (!p) await empieza(fuera); descansa(); avisa(di`Abro ${u}`);
      if (fuera) { const r = await ctx.request.get(new URL('/robots.txt', u).href, { timeout: 8000 }).catch(() => undefined); if (r?.ok() && /text\/plain/.test(r.headers()['content-type'] ?? '') && vetos(await r.text())('/')) throw new Error(di`${new URL(u).host} pide que no entren programas, así que ahí no entro.`); }
      const r = await p.goto(u, { waitUntil: 'domcontentloaded', timeout: 30000 }).catch((e) => { throw new Error(di`No se puede abrir ${u}: ${porQueNoAbre(e)}`); });
      if ([401, 403, 429].includes(r?.status())) throw new Error(di`${new URL(u).host} no deja entrar a los programas automáticos (contesta ${r.status()}).`);
      inicio = u; dados = []; puestos = new Map(); let l = await mira();
      const quita = l.find((e) => e.rol === 'button' && COOKIES.test(e.nombre.trim())); if (quita) { const [b] = await busca(p, `button "${quita.nombre}"`, l, 'pulsa').catch(() => []); if (await b?.click({ timeout: 2000 }).then(() => true, () => false)) { dados.push({ paso: { accion: 'pulsa', en: `button "${quita.nombre}"` }, url: p.url(), cookies: true }); l = await mira(); } } // el aviso de las cookies: siempre que no
      if (l.length < 12 && (await humano())) throw new Error(SOLO_ELLA());
      return { estado: 'va', tapa, titulo: await titulo(), sitio: sitio(), pasos: [], texto: await pantalla(l), ...(conFoto && (await foto())) };
    },
    /** Hace esos pasos, uno detrás de otro. Si uno no se puede dar, para ahí y dice por qué. */
    async da(pasos, { desde = 0, vale = false, contado = [], conFoto } = {}) {
      if (!p) throw new Error(di`Primero hay que abrir una web, con «donde».`); descansa(); let l = await mira(), dijo; const url0 = p.url();
      for (const [i, crudo] of pasos.entries()) {
        if (i < desde) continue;
        const paso = { ...crudo }, seguro = vale && i === desde, donde = p.url(), sigue = async (x = {}) => { Object.assign(mios, x.datos); if (x.datos) permite(Object.keys(x.datos), deSitio(donde)); /* los acaba de dar para esta web */ return yo.da(pasos, { desde: i, vale: x.datos ? false : true, contado, conFoto }); }, deja = async () => ({ estado: 'dejado', titulo: await titulo(), dice: di`No lo he hecho` });
        if (!PUEDE.includes(paso.accion)) throw new Error(di`No sé hacer «${paso.accion}». Lo que sé: ${PUEDE.join(', ')}`);
        const faltan = (claves) => { const tiene = { ...misDatos(), ...mios }, no = [...new Set([...claves, ...pasos.slice(i + 1).map((x) => datoDe(x.texto))].filter((k) => k && !DE_ELLA.has(k) && !tiene[k]))]; return conTodo({ estado: 'falta', falta: no.map((k) => ({ clave: k, nombre: TUYO[k], dato: k })), dice: di`Falta ${new Intl.ListFormat(LENGUA).format(no.map((k) => TUYO[k]))}`, sigue, deja }); }; // todos los que hagan falta, de una vez
        if (paso.accion === 'usa') { // algo que ofrece la propia web
          const hay = await ofrece(), t = hay.find((x) => x.nombre === paso.en?.trim()); let datos; try { datos = JSON.parse(paso.texto?.trim() || '{}'); } catch { /* se dice abajo */ }
          if (!t || typeof datos !== 'object') { contado.push(`✘ ${di`usa`} «${paso.en ?? ''}»: ${t ? di`en «texto» van los datos en JSON, así: {"nombre":"valor"}` : hay.length ? di`la web no ofrece eso. Ofrece: ${hay.map((x) => x.nombre).join(', ')}` : di`esta web no tiene nada preparado para las IA`}`); break; }
          const como = `«${corta(t.titulo || t.nombre, 60)}»`, claves = Object.values(datos).map((v) => typeof v === 'string' && datoDe(v)).filter(Boolean), tiene = { ...misDatos(), ...mios }; if (claves.some((k) => DE_ELLA.has(k))) throw new Error(di`Eso solo lo puede escribir la persona. Que entre ella: dile que te lo enseñe una vez con «ensena».`); if (claves.some((k) => !tiene[k])) return faltan(claves);
          const pide = Object.entries(datos).map(([nombre, v]) => { const k = typeof v === 'string' && datoDe(v); return { nombre: t.forma?.properties?.[nombre]?.title ?? nombre, valor: k ? tiene[k] : typeof v === 'string' ? v : JSON.stringify(v), ...(k && { tapado: TUYO[k] }) }; }), lee = t.notas?.readOnlyHint === true || t.notas?.effectHint === 'none';
          if (!seguro && (!lee || claves.length || suenaA(`button "${t.nombre} ${t.titulo}"`))) return conTodo({ estado: 'pregunta', dice: di`Me he parado antes de ${como}, que lo hace la propia web`, pide, texto: tapa(contado.join('\n')), sigue, deja }); // la web dice si solo mira o si hace algo, pero no hay por qué creerla del todo
          avisa(di`La web hace ${como}`); for (const k of claves) puestos.set(k, tiene[k]); permiso = seguro; sale = ''; let falla; dijo = await p.evaluate(LA_WEB, [t.nombre, Object.fromEntries(Object.entries(datos).map(([k, v]) => [k, typeof v === 'string' && datoDe(v) ? tiene[datoDe(v)] : v]))]).catch((e) => { falla = porque(e, di); }); l = await mira(); permiso = false;
          if (falla) { contado.push(`✘ ${como}: ${falla}`); break; } dados.push({ paso, url: donde, ...(seguro && { pregunto: true }) }); contado.push(`✔ ${como}: ${corta(dijo || di`hecho`, cabe)}`); continue;
        }
        // Lo que es de la persona se pide por su nombre: [tu correo]
        const dato = datoDe(paso.texto); let falla, corto; const digo = () => dicho({ ...paso, ...(dato && { texto: `[${TUYO[dato]}]` }), ...(corto && { en: `"${corto}"` }) }, di);
        if (dato && DE_ELLA.has(dato)) throw new Error(di`Eso solo lo puede escribir la persona. Que entre ella: dile que te lo enseñe una vez con «ensena».`);
        const tieneYa = (k) => ({ ...misDatos(), ...mios })[k], suyo = dato && tieneYa(dato); if (dato && !suyo) return faltan([dato]);
        try {
          const encuentra = async (en, accion) => { for (let k = 0; ; k++) try { return await busca(p, en, l, accion); } catch (e) { if (k > 7) throw e; await pausa(300); l = await aria(p); } };
          if (!SIN_SITIO.has(paso.accion) && paso.accion !== 'rueda' && !paso.en) throw new Error(di`falta decir dónde, en «en»`);
          if (paso.accion === 'escribe' && paso.texto === undefined) throw new Error(di`falta decir qué se escribe, en «texto»`);
          const [en, e] = paso.en && !SIN_SITIO.has(paso.accion) ? await encuentra(paso.en, paso.accion) : [], intro = paso.accion === 'tecla' && /^(enter|intro)$/i.test(paso.texto?.trim() ?? ''), toca = paso.accion === 'pulsa' ? en : intro ? p.locator(':focus') : undefined;
          if (paso.accion === 'pulsa' && en) { const [t = ''] = ((await en.evaluate((x) => x.innerText).catch(() => '')) ?? '').trim().split('\n'); if (t.length > 1 && e?.nombre.length > t.length) corto = t.trim(); } // «Pedir cita», y no todo lo que pone debajo
          if (e) paso.en = `${e.rol} "${e.nombre}"${/#\d+\s*$/.exec(paso.en)?.[0] ?? ''}`.replace(/ ""(?= #)/, '');
          if (suyo) { // una web se puede quedar con lo que se escribe sin que nadie pulse «Enviar»: antes de escribir lo guardado, pregunta una vez por todo lo que falta
            const ahi = sitio(), claves = [...new Set(pasos.slice(i).map((x) => datoDe(x.texto)))].filter((k) => k && !DE_ELLA.has(k) && tieneYa(k) && !permitidos.has(`${ahi} ${k}`));
            if (claves.includes(dato)) return conTodo({ estado: 'pregunta', dice: di`Me he parado antes de escribir ${new Intl.ListFormat(LENGUA).format(claves.map((k) => TUYO[k]))} en ${ahi}`, pide: [...lleva(), ...claves.map((k) => ({ nombre: TUYO[k], valor: tieneYa(k), tapado: TUYO[k] }))], texto: tapa(contado.join('\n')), sigue: async () => { permite(claves, ahi); return yo.da(pasos, { desde: i, contado, conFoto }); }, deja }, en);
          }
          if (toca && !seguro) { const es = await toca.evaluate(QUE_ES).catch(() => ({})); if (pesaMucho(paso.en ?? '', es, dados.some((x) => ['escribe', 'elige'].includes(x.paso.accion)))) { if (await humano()) { contado.push(`✘ ${digo()}: ${SOLO_ELLA()}`); break; } await toca.scrollIntoViewIfNeeded().catch(() => {}); return conTodo({ estado: 'pregunta', dice: intro ? di`Me he parado antes de enviarlo` : di`Me he parado antes de pulsar ${corto ? `«${corto}»` : llamado(paso.en)}`, texto: tapa(contado.join('\n')), sigue, deja }, toca); } }
          avisa(tapa(digo())); if (suyo) puestos.set(dato, suyo); permiso = seguro; sale = '';
          await ACCIONES[paso.accion](p, en, { ...paso, ...(suyo && { texto: suyo }) }, encuentra); await pausa(120);
        } catch (e) { falla = porque(e, di); }
        const antes = l; l = await mira(); permiso = false;
        if (sale && !seguro) { const dice = sale; sale = ''; return conTodo({ estado: 'pregunta', dice: di`Me he parado: la web ${/\?|¿/.test(dice) ? di`pregunta «${dice}»` : dice}`, texto: tapa(contado.join('\n')), sigue, deja }); }
        if (falla) { contado.push(`✘ ${digo()}: ${falla}`); break; } if (l.length < 12 && p.url() !== donde && (await humano())) { contado.push(`✘ ${SOLO_ELLA()}`); break; }
        if (paso.accion === 'atras') { const k = dados.findLastIndex((x) => x.cambia); dados.splice(Math.max(k, 0)); } else if (!['espera', 'rueda'].includes(paso.accion)) dados.push({ paso, dato, url: donde, cambia: p.url() !== donde, ...(seguro && { pregunto: true }) });
        const otra = p.url() !== donde, c = otra ? [] : cambios(antes, l); contado.push(`✔ ${digo()}${otra ? `: ${di`se abre otra página`}` : c.length ? `:\n${c.slice(0, 25).map((x) => `   ${x.replace(/(?<=: )vacío(?= → )|(?<= → )vacío$/, () => di`vacío`)}`).join('\n')}` : `: ${di`no cambia nada`}`}`);
      }
      if (bajando.length) await Promise.race([Promise.all(bajando.splice(0)), new Promise((ok) => { setTimeout(ok, 60000).unref(); })]); const nuevos = archivos.length, x = { estado: 'va', tapa, titulo: await titulo(), sitio: sitio(), pasos: contado.map((t) => tapa(t.split('\n')[0].replace(/:$/, ''))), texto: tapa(`${contado.join('\n')}${avisos.length ? `\n${di`La web dice`}: ${avisos.splice(0).join(' · ')}` : ''}${archivos.map((f) => `\n${di`Descargado`}: ${f}`).join('')}${p.url() !== url0 || !contado.at(-1)?.includes('\n') ? `\n\n${await pantalla(l)}` : ''}`) };
      if (vale || nuevos) { const [pone] = l.filter((e) => e.rol === 'heading' || e.rol === 'alert' || e.rol === 'status').map((e) => e.nombre || e.valor).filter(Boolean); return apunta(await conTodo({ ...x, estado: 'hecho', seguro: true, dice: contado.at(-1)?.startsWith('✘') ? tapa(contado.at(-1)).slice(2) : dijo ? di`Hecho. La web dice: ${tapa(corta(dijo, 160))}` : pone ? di`Hecho. Ahora pone «${corta(pone, 120)}»` : di`Hecho` })).finally(() => { destino = undefined; archivos = []; }); }
      return conFoto ? { ...x, ...(await foto()) } : x;
    },
    async pantalla(conFoto) { if (!p) throw new Error(di`Primero hay que abrir una web, con «donde».`); descansa(); return { estado: 'va', tapa, titulo: await titulo(), sitio: sitio(), pasos: [], texto: await pantalla(await mira()), ...(conFoto && (await foto())) }; },
    async tira() { await cierra(); await tira(destino); },
  };
  return yo;
}
