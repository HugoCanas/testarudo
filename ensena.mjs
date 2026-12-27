// Enséñaselo una vez: haces algo en una web como siempre, en una ventana de verdad, y sale la guía hecha: los pasos escritos, con una foto de cada uno, en una página y en PDF.
// Sin IA. Las fotos se hacen mientras lo haces, así que vale también para webs en las que hay que entrar con tu cuenta.
// node ensena.mjs [mi-web.com o CARPETA] [--titulo="Pedir cita"]
import { existsSync, realpathSync } from 'node:fs';
import { mkdir, readFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { abreFuera, aparte, guardaEn, hoy, lanza, tira } from './ajustes.mjs';
import { di, FRASES, LENGUA, traductor } from './idioma.mjs';
import { guardaGuia } from './guia.mjs';
import { prepara } from './manos-web.mjs';
import { oye } from './oye.mjs';
import { corta, llamado } from './pantalla.mjs';
import { direccionDe, esDireccion } from './vistazo.mjs';

const pausa = (ms) => new Promise((ok) => { setTimeout(ok, ms); });
/** Lo que es de cada uno no se escribe en la guía: se dice qué hay que poner. */
export const TUYO = { clave: di`tu contraseña`, codigo: di`el código que te llegue`, tarjeta: di`los datos de tu tarjeta`, iban: di`tu número de cuenta`, dni: di`tu DNI`, correo: di`tu correo`, telefono: di`tu teléfono`, cp: di`tu código postal`, direccion: di`tu dirección`, nacimiento: di`tu fecha de nacimiento`, apellidos: di`tus apellidos`, usuario: di`tu usuario`, nombre: di`tu nombre` };
const TECLA = { Enter: di`Intro`, Escape: 'Esc', ArrowDown: di`Flecha abajo`, ArrowUp: di`Flecha arriba` };
const sinIconos = (t) => t.replace(/[\p{Co}\p{So}\u{FE0F}\u{200D}]/gu, '').replace(/\s+/g, ' ').replace(/« /g, '«').replace(/ »/g, '»').trim();

/** El paso, dicho para quien lea la guía. */
export function frasea({ accion, en = '', letrero, texto = '', dato, a = '', veces = 1, intro, hasta, pestana, baja }) {
  const solo = sinIconos(letrero ? `«${letrero}»` : llamado(en.replace(/ #\d+$/, ''))), sinNombre = !/«.*[\p{L}\d].*»/u.test(solo), q = corta(solo, 90), rol = /^\w+/.exec(en)?.[0];
  const pon = dato ? TUYO[dato] : `«${corta(texto.replace(/\s+/g, ' ').trim(), 120)}»`, bis = veces === 2 ? ` ${di`dos veces`}` : veces > 2 ? ` ${di`${veces} veces`}` : '';
  const dicho = {
    pulsa: () => (sinNombre ? di`Pulsa aquí` : rol === 'checkbox' || rol === 'switch' ? di`Marca o desmarca ${q}` : rol === 'radio' || rol === 'option' ? di`Elige ${q}` : di`Pulsa ${q}`) + bis,
    doble: () => (sinNombre ? di`Haz doble clic aquí` : di`Haz doble clic en ${q}`), menu: () => (sinNombre ? di`Haz clic derecho aquí` : di`Haz clic derecho en ${q}`),
    escribe: () => (hasta ? (sinNombre ? di`Muévelo hasta ${pon}` : di`Mueve ${q} hasta ${pon}`) : !dato && !texto ? (sinNombre ? di`Borra lo que pone aquí` : di`Borra lo que pone en ${q}`) : sinNombre ? di`Escribe aquí ${pon}` : di`En ${q} escribe ${pon}`),
    elige: () => (sinNombre ? di`Elige aquí ${pon}` : di`En ${q} elige ${pon}`), tecla: () => di`Pulsa la tecla ${TECLA[texto] ?? texto.replace('Control', 'Ctrl')}` + bis,
    sube: () => (sinNombre ? di`Pulsa aquí y elige tu archivo` : di`Pulsa ${q} y elige tu archivo`), arrastra: () => di`Arrastra ${q} hasta ${corta(sinIconos(llamado(a.replace(/ #\d+$/, ''))), 90)}`,
    ve: () => di`Entra en ${texto.replace(/^https?:\/\/(www\.)?|\/$/g, '')}`, atras: () => di`Vuelve atrás`,
  }[accion]?.() ?? accion;
  return dicho + (intro ? ` ${di`y pulsa Intro`}` : '') + (pestana ? `. ${di`Se abre otra pestaña`}` : '') + (baja ? `. ${di`Se descarga «${baja}»`}` : '');
}

const ESCRIBE = new Set(['escribe', 'elige']), SIN_MAS = /^(typed|address_bar|generated|auto_bookmark|keyword|keyword_generated)$/;
const COMPRA = /compra|paga|pedido|encarg|reserv|contrat|publica|borr|elimin|buy|pay|order|checkout|book|publish|delete|remove/i, ENVIA = /confirm|acepta|guarda|env[ií]a|suscri|apunt|inscri|reg[ií]str|send|submit|save|subscribe|sign.?up|accept/i;
/**
 * Escucha lo que pasa en todas las pestañas de `ctx` y lo va juntando en escenas: { foto, mide, url, titulo, tapa, pasos: [{ paso, caja, envia }] }.
 * Lo que se escribe y el botón que se pulsa después van en la misma foto. La foto es la de justo antes de pulsar: lo que veía la persona.
 */
export async function grabadora(ctx, { cambia = () => {}, acaba = () => {}, avisa = () => {}, fiate = false } = {}) {
  const escenas = [], hojas = new Map(), mios = new Map(), g = { escenas, pausado: false }; let abierta, cola = Promise.resolve(), ultimo = 0, actual;
  const todos = () => escenas.flatMap((e) => e.pasos), cierra = () => { clearTimeout(abierta?.reloj); abierta = undefined; };
  /** Lo que ha provocado un paso (abrir una pestaña, mandar algo, bajar un archivo) se sabe cuando ya se ha apuntado: es del último que se dio antes. */
  const deQuien = (f) => { const t = Date.now(); cola = cola.then(() => { const u = todos().findLast((p) => p.t <= t && t - p.t < 3000); if (u) { f(u); cambia(g); } }); };
  const nueva = (h, m) => { const e = { h, url: m.url, titulo: m.titulo, pasos: [] }; escenas.push(e); return e; };
  const pon = (e, m, foto) => { Object.assign(e, { tapa: m.tapa, ...(foto && { foto: foto.data, mide: foto.mide }) }); for (const p of e.pasos) p.caja = m.cajas[p.quien] ?? p.caja; };

  function apunta(h, x, m) {
    const { accion, en, letrero, texto, dato, quien, sel, a, aSel, archivo, hasta, otra, marco } = x, paso = { accion, en, ...(letrero && { letrero }), ...(texto !== undefined && { texto }), ...(dato && { dato }), ...(a && { a, aSel }), ...(archivo && { archivo }), ...(hasta && { hasta }), ...(marco && { marco }), sel }, uno = { quien, paso, caja: m.caja, t: m.t }, u = todos().at(-1);
    actual = h; ultimo = Date.now();
    if (ESCRIBE.has(accion)) { // lo que se va escribiendo es un solo paso
      if (abierta && (abierta.h !== h || !abierta.pasos.every((p) => m.cajas[p.quien]))) cierra(); // lo de antes ya no se ve entero: otra foto
      abierta ??= nueva(h, m);
      const ya = abierta.pasos.find((p) => p.quien === quien && p.paso.accion === accion), e = abierta;
      if (ya) Object.assign(ya, { paso, t: m.t }); else abierta.pasos.push(uno);
      pon(e, m, e.foto ? undefined : h.antesDe(m.t));
      clearTimeout(e.reloj); e.reloj = setTimeout(() => pon(e, m, h.ultima()), 250);
      return;
    }
    if (accion === 'tecla' && texto === 'Enter' && abierta?.h === h && abierta.pasos.at(-1).quien === quien) { Object.assign(abierta.pasos.at(-1), { t: m.t }).paso.intro = true; pon(abierta, m, h.antesDe(m.t)); return cierra(); }
    if (u?.quien === quien && u.paso.accion === accion && ['pulsa', 'tecla'].includes(accion) && u.paso.texto === texto) { // otra vez lo mismo: el «+» de una cantidad, o un doble clic en algo que no es un botón
      if (otra && /^"/.test(en)) u.paso.accion = 'doble'; else u.paso.veces = (u.paso.veces ?? 1) + 1;
      u.t = m.t; return;
    }
    if (u?.quien === quien && accion === 'sube' && u.paso.accion === 'pulsa') { u.paso = paso; return; }
    const cabe = abierta?.h === h && abierta.pasos.every((p) => m.cajas[p.quien]);
    if (!cabe) cierra();
    const e = abierta ?? nueva(h, m);
    e.pasos.push(uno); pon(e, m, h.antesDe(m.t)); cierra();
  }

  /** Lo de un marco de dentro (un pago, un mapa), contado desde la página entera. */
  async function enGrande(p, f, m) {
    const c = await f.frameElement().then((x) => x.boundingBox()).catch(() => null), [W, H] = hojas.get(p).vista(), va = (k) => k && c && [...[(c.x + (k[0] / 100) * m.vista[0]) / W, (c.y + (k[1] / 100) * m.vista[1]) / H, ((k[2] / 100) * m.vista[0]) / W, ((k[3] / 100) * m.vista[1]) / H].map((v) => Math.round(v * 1e4) / 100), ...k.slice(4)];
    return { ...m, caja: va(m.caja), cajas: Object.fromEntries(Object.entries(m.cajas).map(([k, v]) => [k, va(v)])), tapa: m.tapa.map(va).filter(Boolean) };
  }
  /** Lo que conviene tapar en los demás marcos de la página. */
  const deOtros = async (p, f) => (await Promise.all(p.frames().filter((x) => x !== f && !x.isDetached()).map((x) => Promise.race([x.evaluate(() => window.testarudoOye?.momento()).then((m) => (m && x !== p.mainFrame() ? enGrande(p, x, m) : m)).catch(() => null), pausa(400)])))).flatMap((m) => m?.tapa ?? []);

  await ctx.exposeBinding('testarudoCuenta', ({ page, frame }, x) => { // con `fiate`, el que pulsa es Testarudo
    if (x.que === 'datos') return [...mios];
    if (x.que === 'mio') { for (const [k, d] of mios) if (d === x.dato) mios.delete(k); if (x.valor) mios.set(x.valor, x.dato); return undefined; }
    if (x.que === 'fallo') return avisa(x.dice);
    if (g.pausado || !hojas.has(page)) return undefined;
    cola = cola.then(async () => { // de uno en uno, en el orden en que pasan. Un momento, por si la foto de justo antes todavía está llegando
      await pausa(70); let m = x.momento; await hojas.get(page)?.hazla().catch(() => {}); // si no ha llegado ninguna, se hace una
      if (page.frames().length > 1) { const mas = await deOtros(page, frame); if (frame !== page.mainFrame()) m = await enGrande(page, frame, m); m = { ...m, tapa: [...m.tapa, ...mas] }; }
      if (frame !== page.mainFrame()) x = { ...x, marco: frame.url().split(/[?#]/)[0] };
      apunta(hojas.get(page), x, m); cambia(g);
    }).catch((e) => avisa(e.message));
    return undefined;
  });
  await ctx.addInitScript({ content: `if (window.testarudoCuenta && /^(https?|file):/.test(location.protocol)) { (${oye})((x) => window.testarudoCuenta(x), { fiate: ${fiate} }); window.testarudoCuenta({ que: 'datos' }).then((l) => window.testarudoOye?.sabe(l)); }` });

  /** Va guardando lo último que se ha visto en esa pestaña. */
  const enganches = new Map(), engancha = (p) => { if (!enganches.has(p)) enganches.set(p, mira(p)); return enganches.get(p); };
  async function mira(p) {
    const mete = (t, b, vista) => { let i = 2; while (i < b.length && !(b[i] === 0xff && b[i + 1] >= 0xc0 && b[i + 1] <= 0xc2)) i += 2 + b.readUInt16BE(i + 2); fotos.push({ t, data: b, mide: [b.readUInt16BE(i + 7), b.readUInt16BE(i + 5)], vista }); if (fotos.length > 90) fotos.splice(0, 30); };
    const fotos = [], h = { hazla: async () => { if (!fotos.length) mete(Date.now(), await p.screenshot({ type: 'jpeg', quality: 90 }), await p.evaluate(() => [innerWidth, innerHeight])); }, p, ultima: () => fotos.at(-1), vista: () => fotos.at(-1)?.vista ?? [1280, 800], antesDe: (t) => fotos.findLast((f) => f.t <= t) ?? fotos[0] }, cdp = await ctx.newCDPSession(p);
    hojas.set(p, h); actual ??= h;
    cdp.on('Page.screencastFrame', ({ data, metadata: m, sessionId }) => {
      mete(m.timestamp * 1000, Buffer.from(data, 'base64'), [m.deviceWidth, m.deviceHeight]);
      cdp.send('Page.screencastFrameAck', { sessionId }).catch(() => {});
    });
    for (let i = 0; i < 8; i++) try { await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 90, everyNthFrame: 1 }); break; } catch { await pausa(150); } // mientras cambia de página no se puede
    // Si va a una página escribiendo su dirección, o vuelve atrás, no ha pulsado nada: se apunta por el historial
    const visitas = new Set(); let donde;
    p.on('framenavigated', async (f) => {
      if (f !== p.mainFrame() || g.pausado) return;
      const { currentIndex: i, entries } = await cdp.send('Page.getNavigationHistory').catch(() => ({ entries: [] })), e = entries[i]; if (!e || e.id === donde || !/^https?:/.test(e.url)) return;
      const vuelta = visitas.has(e.id), primera = !visitas.size; donde = e.id; visitas.add(e.id);
      if (primera || (!vuelta && !SIN_MAS.test(e.transitionType)) || Date.now() - ultimo < 1500) return;
      cierra(); escenas.push({ h, url: e.url, titulo: e.title, pasos: [{ paso: vuelta ? { accion: 'atras' } : { accion: 've', texto: e.url }, caja: null }], tapa: [], sinFoto: true }); ultimo = Date.now(); cambia(g);
    });
    p.on('dialog', () => {}); // que lo conteste la persona: si nadie escucha, Playwright dice que no por su cuenta
    p.on('request', (q) => { if (!/^(GET|HEAD|OPTIONS)$/.test(q.method()) && !/ping|beacon/.test(q.resourceType()) && !/"query"\s*:\s*"\s*(query|\{)/.test(q.postData() ?? '')) deQuien((u) => { u.envia = true; }); });
    p.on('download', (d) => deQuien((u) => { u.paso.baja = d.suggestedFilename(); }));
    p.on('close', () => { hojas.delete(p); if (actual === h) actual = [...hojas.values()].at(-1); if (!hojas.size) acaba(); });
  }
  ctx.on('page', (p) => { deQuien((u) => { u.paso.pestana = true; }); engancha(p).then(() => { actual = hojas.get(p) ?? actual; }).catch(() => {}); });
  for (const p of ctx.pages()) await engancha(p);

  return Object.assign(g, {
    engancha,
    /** Quita el último paso de la guía. En la web, lo hecho, hecho está. */
    quita() { cierra(); const e = escenas.at(-1); e?.pasos.pop(); if (e && !e.pasos.length) escenas.pop(); cambia(g); },
    /** Cómo ha quedado todo: la última foto, lo que se lee en grande y los pasos. */
    async fin() {
      await cola; await pausa(300); clearTimeout(abierta?.reloj); if (abierta) pon(abierta, { tapa: abierta.tapa, cajas: {} }, abierta.h.ultima()); cierra();
      const h = actual ?? [...hojas.values()].at(-1), m = await h?.p.evaluate(() => ({ ...window.testarudoOye?.momento(), titulares: window.testarudoOye?.titulares() })).catch(() => undefined), f = h?.ultima();
      return { escenas: escenas.map(({ h, reloj, ...e }) => ({ ...e, sinFoto: !e.foto })), final: { foto: f?.data, mide: f?.mide, url: h?.p.url(), titulo: m?.titulo ?? '', tapa: m?.tapa ?? [], titulares: m?.titulares ?? [] } };
    },
  });
}

/** Hasta dónde puede repetirlo solo el vigilante: antes de lo primero que compre, envíe o borre algo. Entrar con la cuenta o buscar no cuentan. */
export function dondePara(escenas) {
  const l = escenas.flatMap((e) => e.pasos), i = l.findIndex(({ paso, envia }, k) => envia && ['pulsa', 'doble'].includes(paso.accion) && (COMPRA.test(paso.en) || (ENVIA.test(paso.en) && !l.slice(Math.max(0, k - 2), k).some((x) => x.paso.dato === 'clave'))));
  return i < 0 ? undefined : i;
}
/** De lo grabado, la guía: con sus textos, lista para retocar. */
export function redacta({ escenas, final }, { titulo, donde }) {
  const l = escenas.map(({ foto, mide, url, titulo, tapa, pasos, sinFoto }) => ({ foto, mide, url, titulo, tapa, sinFoto, pasos: pasos.map(({ paso, caja, envia }) => ({ dicho: frasea(paso), paso, caja, ...(envia && { envia }) })) })), n = dondePara(l);
  l.flatMap((e) => e.pasos).forEach((p, i) => { if (i === n) p.para = true; });
  return { titulo, donde, hecha: new Date().toISOString(), escenas: l, final: { ...final, dicho: final.titulares?.[0] ? di`Al acabar pone «${final.titulares[0]}».` : di`Al acabar queda así.` } };
}

/** Dónde se guarda la guía que se llama así. */
export const carpetaGuia = (titulo, carpetas = guardaEn('guias')) => { const d = join(carpetas, `${titulo.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^a-z\d]+/g, '-').replace(/^-|-$/g, '').slice(0, 50) || 'guia'}-${hoy()}`); for (let i = 0; ; i++) if (!existsSync(i ? `${d}-${i + 1}` : d)) return i ? `${d}-${i + 1}` : d; };

const HOJA = 'https://testarudo.local/', AQUI = fileURLToPath(new URL('.', import.meta.url));
/** Las ventanas: la de Testarudo, con la pregunta y luego la guía para retocarla, y la de la web. `alGrabar` deja a las pruebas hacer de persona. */
export async function ensena({ donde = '', titulo = '', carpetas = guardaEn('guias'), avisa = console.log, sinVentana, alGrabar, alEditar } = {}) {
  const nav = await lanza({ headless: !!sinVentana, args: ['--window-size=1180,860'] }); let g, suya, casa, copia, carpeta, guia, destino, hecho, fase = 'pregunta', listo, falla;
  const acabado = new Promise((ok, mal) => { listo = ok; falla = mal; });
  try {
    const mando = await nav.newContext({ viewport: sinVentana ? { width: 1280, height: 900 } : null, colorScheme: 'light' }), m = await mando.newPage();
    const html = (await readFile(join(AQUI, 'ensena.html'), 'utf8')).replace(/\{\{(.+?)\}\}/g, (_, t) => di(t)).replace('/*DI*/', () => `const di = (${traductor})(${JSON.stringify(FRASES).replaceAll('<', '\\u003c')});`);
    await m.route(`${HOJA}**`, (r) => {
      const [, i] = /\/foto\/(\w+)/.exec(r.request().url()) ?? [], f = i === 'final' ? guia?.final : guia?.escenas[i];
      return i ? r.fulfill(f?.foto ? { contentType: 'image/jpeg', body: f.foto } : { status: 404 }) : r.fulfill({ contentType: 'text/html; charset=utf-8', body: html });
    });
    const pinta = () => m.evaluate((e) => window.pinta(e), { fase, titulo, donde, pausado: g?.pausado, dichos: (g?.escenas ?? []).flatMap((e) => e.pasos.map((p) => frasea(p.paso))), ...(guia && { guia: { ...guia, escenas: guia.escenas.map(({ foto, ...e }) => ({ ...e, hayFoto: !!foto })), final: { ...guia.final, foto: undefined, hayFoto: !!guia.final.foto } } }), hecho }).catch(() => {});
    const guarda = async () => { hecho = await guardaGuia(destino, guia); return hecho; };
    const hace = {
      async empieza(x) {
        titulo = x.titulo.trim() || di`Cómo se hace`; const pedido = x.donde.trim(), suyo = existsSync(pedido) ? resolve(pedido) : direccionDe(pedido);
        if (!suyo) return { mal: di`Eso no parece la dirección de una web. Tiene que ser algo como mi-web.com` };
        if (!esDireccion(suyo)) { copia = aparte('ensena'); casa = await prepara(suyo, copia); }
        donde = casa?.donde ?? suyo; carpeta = casa && suyo;
        suya = await nav.newContext({ viewport: sinVentana ? { width: 1280, height: 800 } : null, locale: LENGUA });
        g = await grabadora(suya, { cambia: pinta, acaba: () => hace.acaba(), avisa });
        const p = await suya.newPage();
        if (!sinVentana && x.pantalla) { const cdp = await suya.newCDPSession(p), { windowId } = await cdp.send('Browser.getWindowForTarget'); await cdp.send('Browser.setWindowBounds', { windowId, bounds: { left: 0, top: 0, width: Math.min(1320, x.pantalla[0]), height: Math.min(900, x.pantalla[1]) } }).catch(() => {}); }
        try { await p.goto(donde, { timeout: 30000, waitUntil: 'domcontentloaded' }); }
        catch (e) { g = undefined; await suya.close(); return { mal: di`No se puede abrir ${donde}: ${/ERR_[A-Z_]+/.exec(e.message)?.[0] ?? e.message.split('\n')[0]}` }; }
        fase = 'graba'; await p.bringToFront(); await pinta();
        avisa(di`Haz en la ventana lo que quieras enseñar. Cuando acabes, pulsa «Terminar».`);
        alGrabar?.(p, suya, hace).catch(falla);
        return {};
      },
      quita: () => g?.quita(), async pausa() { if (g) g.pausado = !g.pausado; await pinta(); return g?.pausado; },
      async acaba() {
        if (fase !== 'graba') return;
        fase = 'espera'; await pinta();
        const visto = await g.fin(); await suya.close().catch(() => {});
        if (!visto.escenas.length) { fase = 'pregunta'; g = undefined; return void (await pinta()); }
        guia = { ...redacta(visto, { titulo, donde: casa ? undefined : donde }), ...(carpeta && { carpeta }) }; // la carpeta solo sirve para repetirla en este ordenador
        destino = carpetaGuia(titulo, carpetas);
        await mkdir(destino, { recursive: true }); await guarda(); // ya está guardada: si cierra la ventana sin tocar nada, no se pierde
        fase = 'edita'; await m.bringToFront(); await pinta(); avisa(di`Guía hecha: ${hecho.html}`); alEditar?.(m, hace).catch(falla);
      },
      async guarda(x) {
        const elige = (e, i) => ({ ...guia.escenas[i], tapa: e.tapa, pasos: e.pasos.map((p) => ({ ...guia.escenas[i].pasos[p.i], dicho: p.dicho, para: p.para })) });
        const antes = guia; guia = { ...guia, titulo: x.titulo, que: x.que, escenas: x.escenas.map((e) => elige(e, e.i)).filter((e) => e.pasos.length), final: { ...guia.final, dicho: x.final.dicho, tapa: x.final.tapa } };
        try { await guarda(); } catch (e) { return { mal: e.message.split('\n')[0] }; } finally { guia = antes; }
        return { hecho };
      },
      abre: (que) => { if (hecho?.[que]) abreFuera(hecho[que]); }, cierra: () => listo(),
    };
    await m.exposeFunction('testarudoPide', async (que, x) => { try { return await hace[que]?.(x); } catch (e) { return { mal: e.message.split('\n')[0] }; } });
    m.on('close', () => { if (fase === 'graba') hace.acaba().finally(listo); else listo(); }); nav.on('disconnected', listo);
    await m.goto(HOJA); await pinta();
    if (alGrabar) await m.click('#va');
    await acabado;
    return hecho && { ...hecho, destino };
  } finally { await nav.close().catch(() => {}); casa?.cierra(); await tira(copia); }
}

if (process.argv[1] && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) {
  const [que = ''] = process.argv.slice(2).filter((x) => !x.startsWith('--')), titulo = process.argv.find((x) => x.startsWith('--titulo='))?.slice(9);
  const r = await ensena({ donde: que, titulo }).catch((e) => { console.log(e.message); process.exitCode = 1; });
  if (r) console.log(`\n${r.html}\n${r.pdf}`);
  process.exit();
}
