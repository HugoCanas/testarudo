// Enséñaselo una vez: haces algo en una web como siempre, en una ventana de verdad, y sale la guía hecha: los pasos escritos, con una foto de cada uno, en una página y en PDF. En Windows vale también para cualquier programa.
// Sin IA. Las fotos se hacen mientras lo haces, así que vale también para webs en las que hay que entrar con tu cuenta.
// node ensena.mjs [mi-web.com o CARPETA] [--titulo="Pedir cita"] [--programa: en un programa de Windows]
import { existsSync, realpathSync } from 'node:fs';
import { mkdir, readFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { setTimeout as pausa } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import { abreFuera, aparte, carpetaNueva, guardaEn, hoy, lanza, tira } from './ajustes.mjs';
import { conCambios, dondePara, escenario, redacta as deEscenas } from './escenas.mjs';
import { viste } from './estilo.mjs';
import { fraseador } from './frases.mjs';
import { di, FRASES, LENGUA_WEB, traductor } from './idioma.mjs';
import { porQueNoAbre } from './direcciones.mjs';
import { guardaGuia } from './guia.mjs';
import { prepara } from './manos-web.mjs';
import { OYE } from './oye.mjs';
import { ES_WINDOWS, grabaVentanas } from './ventanas.mjs';
import { direccionDe, esDireccion } from './vistazo.mjs';

export const { TUYO, frasea } = fraseador(di);
export { dondePara };
/** Los que cuentan visitas no son la web haciendo algo: que manden un aviso con cada clic no quiere decir que ese clic envíe nada. */
const CUENTA_VISITAS = /(google-analytics|analytics\.google|googletagmanager|doubleclick|googlesyndication|googleadservices|clarity\.ms|hotjar|segment\.(io|com)|mixpanel|amplitude|posthog|plausible|matomo|sentry\.io|datadoghq|nr-data|newrelic|cookielaw|onetrust|cookiebot|hs-analytics|facebook\.com\/tr|analytics\.tiktok|px\.ads\.linkedin|bat\.bing)/i;
const SIN_MAS = /^(typed|address_bar|generated|auto_bookmark|keyword|keyword_generated)$/;
/**
 * Escucha lo que pasa en todas las pestañas de `ctx` y lo va juntando en escenas: { foto, mide, url, titulo, tapa, pasos: [{ paso, caja, envia }] }.
 * Lo que se escribe y el botón que se pulsa después van en la misma foto. La foto es la de justo antes de pulsar: lo que veía la persona.
 */
export async function grabadora(ctx, { cambia = () => {}, acaba = () => {}, avisa = () => {}, fiate = false } = {}) {
  const obra = escenario(), { escenas } = obra, hojas = new Map(), mios = new Map(), g = { escenas, pausado: false }; let cola = Promise.resolve(), ultimo = 0, actual;
  /** Lo que ha provocado un paso (abrir una pestaña, mandar algo, bajar un archivo) se sabe cuando ya se ha apuntado: es del último que se dio antes. */
  const deQuien = (f) => { const t = Date.now(); cola = cola.then(() => { const u = obra.deQuien(t); if (u) { f(u); cambia(g); } }); };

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
      actual = hojas.get(page); ultimo = Date.now(); obra.apunta(actual, x, m); cambia(g);
    }).catch((e) => avisa(e.message));
    return undefined;
  });
  await ctx.addInitScript({ content: `if (window.testarudoCuenta && /^(https?|file):/.test(location.protocol)) { ${OYE}((x) => window.testarudoCuenta(x), { fiate: ${fiate}, opciones: true }); window.testarudoCuenta({ que: 'datos' }).then((l) => window.testarudoOye?.sabe(l)); }` });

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
      obra.va(h, { url: e.url, titulo: e.title, vuelta }); ultimo = Date.now(); cambia(g);
    });
    p.on('dialog', () => {}); // que lo conteste la persona: si nadie escucha, Playwright dice que no por su cuenta
    p.on('request', (q) => { if (!/^(GET|HEAD|OPTIONS)$/.test(q.method()) && !/ping|beacon/.test(q.resourceType()) && !CUENTA_VISITAS.test(q.url()) && !/"query"\s*:\s*"\s*(query|\{)/.test(q.postData() ?? '')) deQuien((u) => { u.envia = true; }); });
    p.on('websocket', (w) => w.on('framesent', ({ payload: t }) => { if (t.length > 24 && !/heartbeat|"?ping|keep-?alive/i.test(String(t).slice(0, 200))) deQuien((u) => { u.envia = true; }); })); // hay webs que lo mandan todo por ahí
    p.on('download', (d) => deQuien((u) => { u.paso.baja = d.suggestedFilename(); }));
    p.on('close', () => { hojas.delete(p); if (actual === h) actual = [...hojas.values()].at(-1); if (!hojas.size) acaba(); });
  }
  ctx.on('page', (p) => { deQuien((u) => { u.paso.pestana = true; }); engancha(p).then(() => { actual = hojas.get(p) ?? actual; }).catch(() => {}); });
  for (const p of ctx.pages()) await engancha(p);

  return Object.assign(g, {
    engancha,
    quita() { obra.quita(); cambia(g); },
    /** Cómo ha quedado todo: la última foto, lo que se lee en grande y los pasos. */
    async fin() {
      await cola; await pausa(300); const l = obra.acaba();
      const h = actual ?? [...hojas.values()].at(-1), m = await h?.p.evaluate(() => ({ ...window.testarudoOye?.momento(), titulares: window.testarudoOye?.titulares() })).catch(() => undefined), f = h?.ultima();
      return { escenas: l, final: { foto: f?.data, mide: f?.mide, url: h?.p.url(), titulo: m?.titulo ?? '', tapa: m?.tapa ?? [], titulares: m?.titulares ?? [] } };
    },
  });
}

/** De lo grabado, la guía: con sus textos, lista para retocar. */
export const redacta = (visto, x) => deEscenas(visto, x, { di, frasea });

/** La carpeta de la guía que se llama así, ya creada. */
export const carpetaGuia = (titulo, carpetas = guardaEn('guias')) => carpetaNueva(join(carpetas, `${titulo.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^a-z\d]+/g, '-').replace(/^-|-$/g, '').slice(0, 50) || 'guia'}-${hoy()}`));

const HOJA = 'https://testarudo.local/', AQUI = fileURLToPath(new URL('.', import.meta.url));
/** Las ventanas: la de Testarudo, con la pregunta y luego la guía para retocarla, y la de la web. En un programa de Windows, la de la web no hace falta. Si se corta con `senal`, se cierran y no se guarda nada a medias. `alGrabar` deja a las pruebas hacer de persona, y `conVentanas`, de Windows. */
const SONDA = (x) => console.log(`SONDA ${new Date().toISOString().slice(14, 23)} ${x}`);
export async function ensena({ donde = '', titulo = '', programa = false, carpetas = guardaEn('guias'), avisa = console.log, sinVentana, alGrabar, alEditar, conVentanas, senal } = {}) {
  const nav = await lanza({ headless: !!sinVentana, args: ['--window-size=1180,860'] }); let g, suya, casa, copia, carpeta, guia, destino, hecho, fase = 'pregunta', listo, falla;
  const acabado = new Promise((ok, mal) => { listo = ok; falla = mal; }), corta = () => falla(new Error(di`Parado.`)); acabado.catch(() => {}); // puede fallar antes de que se espere
  if (senal?.aborted) corta(); else senal?.addEventListener('abort', corta, { once: true });
  try {
    const mando = await nav.newContext({ viewport: sinVentana ? { width: 1280, height: 900 } : null, colorScheme: 'light' }), m = await mando.newPage();
    const retoca = await readFile(join(AQUI, 'retoca.mjs'), 'utf8'), html = viste(await readFile(join(AQUI, 'ensena.html'), 'utf8')).replace(/\{\{(.+?)\}\}/g, (_, t) => di(t)).replace('/*DI*/', () => `const di = (${traductor})(${JSON.stringify(FRASES).replaceAll('<', '\\u003c')});`);
    await m.route(`${HOJA}**`, (r) => {
      const [, i] = /\/foto\/(\w+)/.exec(r.request().url()) ?? [], f = i === 'final' ? guia?.final : guia?.escenas[i];
      if (r.request().url().endsWith('/retoca.mjs')) return r.fulfill({ contentType: 'text/javascript; charset=utf-8', body: retoca });
      return i ? r.fulfill(f?.foto ? { contentType: 'image/jpeg', body: f.foto } : { status: 404 }) : r.fulfill({ contentType: 'text/html; charset=utf-8', body: html });
    });
    const pinta = () => m.evaluate((e) => window.pinta(e), { fase, titulo, donde, programa, deWindows: ES_WINDOWS || !!conVentanas, pausado: g?.pausado, dichos: (g?.escenas ?? []).flatMap((e) => e.pasos.map((p) => frasea(p.paso))), ...(guia && { guia: { ...guia, escenas: guia.escenas.map(({ foto, ...e }) => ({ ...e, hayFoto: !!foto })), final: { ...guia.final, foto: undefined, hayFoto: !!guia.final.foto } } }), hecho }).catch(() => {});
    const mide = async (p, bounds) => { const cdp = await p.context().newCDPSession(p), { windowId } = await cdp.send('Browser.getWindowForTarget'); await cdp.send('Browser.setWindowBounds', { windowId, bounds }); await cdp.detach(); };
    /** Lo que se haga en los programas de este ordenador. Esta ventana se aparta, y no sale en la guía aunque se vuelva a ella. */
    async function enPrograma() {
      const cdp = await nav.newBrowserCDPSession(), { processInfo } = await cdp.send('SystemInfo.getProcessInfo').catch(() => ({ processInfo: [] })); copia = aparte('ensena'); await mkdir(copia, { recursive: true });
      g = await grabaVentanas({ ...conVentanas, carpeta: copia, ajenos: processInfo.filter((x) => x.type === 'browser').map((x) => x.id), frasea, cambia: pinta, acaba: () => hace.acaba(), avisa });
      fase = 'graba'; await pinta(); if (!sinVentana) await mide(m, { windowState: 'minimized' }).catch(() => {});
      avisa(di`Haz en el programa lo que quieras enseñar. Cuando acabes, pulsa «Terminar».`); alGrabar?.(g, m, hace).catch(falla);
    }
    const guarda = async () => { hecho = await guardaGuia(destino, guia); return hecho; };
    const hace = {
      async empieza(x) {
        titulo = x.titulo.trim() || di`Cómo se hace`; programa = x.en === 'programa'; if (programa) { await enPrograma(); return {}; }
        const pedido = x.donde.trim(), suyo = existsSync(pedido) ? resolve(pedido) : direccionDe(pedido);
        if (!suyo) return { mal: di`Eso no parece la dirección de una web. Tiene que ser algo como mi-web.com` };
        if (!esDireccion(suyo)) { copia = aparte('ensena'); casa = await prepara(suyo, copia); if (!nav.isConnected()) { casa.cierra(); return {}; } /* se ha cerrado todo mientras tanto */ }
        donde = casa?.donde ?? suyo; carpeta = casa && suyo;
        suya = await nav.newContext({ viewport: sinVentana ? { width: 1280, height: 800 } : null, locale: LENGUA_WEB });
        g = await grabadora(suya, { cambia: pinta, acaba: () => hace.acaba(), avisa });
        const p = await suya.newPage();
        if (!sinVentana && x.pantalla) await mide(p, { left: 0, top: 0, width: Math.min(1320, x.pantalla[0]), height: Math.min(900, x.pantalla[1]) }).catch(() => {});
        try { await p.goto(donde, { timeout: 30000, waitUntil: 'domcontentloaded' }); }
        catch (e) { g = undefined; await suya.close(); return { mal: di`No se puede abrir ${donde}: ${porQueNoAbre(e)}` }; }
        fase = 'graba'; await p.bringToFront(); await pinta();
        avisa(di`Haz en la ventana lo que quieras enseñar. Cuando acabes, pulsa «Terminar».`);
        alGrabar?.(p, suya, hace).catch(falla);
        return {};
      },
      quita: () => g?.quita(), async pausa() { if (g?.pausa) g.pausa(); else if (g) g.pausado = !g.pausado; await pinta(); return g?.pausado; },
      async acaba() {
        if (fase !== 'graba' || senal?.aborted) return;
        SONDA('acaba'); fase = 'espera'; await pinta(); SONDA('pintado');
        const visto = await g.fin(); SONDA(`fin ${visto.escenas.length}`); if (senal?.aborted) return; await suya?.close().catch(() => {}); if (programa && !sinVentana) await mide(m, { windowState: 'normal' }).catch(() => {}); SONDA('ventana de vuelta');
        if (!visto.escenas.length) { fase = 'pregunta'; g = undefined; return void (await pinta()); }
        guia = { ...redacta(visto, { titulo, donde: casa || programa ? undefined : donde }), ...(programa && { programas: visto.programas }), ...(carpeta && { carpeta }) }; // la carpeta solo sirve para repetirla en este ordenador
        destino = carpetaGuia(titulo, carpetas); await guarda(); SONDA('guardada'); // ya está guardada: si cierra la ventana sin tocar nada, no se pierde
        fase = 'edita'; await m.bringToFront().catch(() => {}); SONDA('delante'); /* puede que la haya cerrado */ await pinta(); avisa(di`Guía hecha: ${hecho.html}`); alEditar?.(m, hace).catch(falla);
      },
      async guarda(x) {
        const antes = guia; guia = conCambios(guia, x);
        try { await guarda(); } catch (e) { return { mal: e.message.split('\n')[0] }; } finally { guia = antes; }
        return { hecho };
      },
      abre: (que) => { if (hecho?.[que]) abreFuera(hecho[que]); }, cierra: () => listo(),
    };
    await m.exposeFunction('testarudoPide', async (que, x) => { try { return await hace[que]?.(x); } catch (e) { return { mal: e.message.split('\n')[0] }; } });
    m.on('dialog', () => {}); // si quedan cambios sin guardar, al cerrar se pregunta: que lo conteste la persona
    m.on('close', () => { if (fase === 'graba') hace.acaba().then(listo, falla); else listo(); }); nav.on('disconnected', listo);
    await m.goto(HOJA); await pinta();
    if (alGrabar) { if (programa) await m.check('[name=en][value=programa]'); await m.click('#va'); }
    await acabado;
    return hecho && { ...hecho, destino };
  } catch (e) { SONDA(`mal ${e.message}`); throw e; } finally { SONDA('cierra'); await nav.close().catch(() => {}); SONDA('cerrado'); casa?.cierra(); g?.cierra?.(); await tira(copia); }
}

if (process.argv[1] && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) {
  const [que = ''] = process.argv.slice(2).filter((x) => !x.startsWith('--')), titulo = process.argv.find((x) => x.startsWith('--titulo='))?.slice(9);
  const r = await ensena({ donde: que, titulo, programa: process.argv.includes('--programa') }).catch((e) => { console.log(e.message); process.exitCode = 1; });
  if (r) console.log(`\n${r.html}\n${r.pdf}`);
  process.exit();
}
