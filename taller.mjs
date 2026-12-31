// El Taller: todos los programas en una página, con un botón para cada herramienta. Hace los trabajos de uno en uno y lo para todo con otro botón.
// node taller.mjs
import { execFileSync, spawn } from 'node:child_process';
import { existsSync, readdirSync, statSync } from 'node:fs';
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import { freemem } from 'node:os';
import { basename, dirname, extname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { AJUSTES, mata } from './ajustes.mjs';
import { nombreDe } from './codigo.mjs';
import { enteroDe, servidorDe } from './doble.mjs';
import { viste } from './estilo.mjs';
import { leidas, nota } from './informe.mjs';
import { esApp } from './manos-android.mjs';
import { servidor } from './servidor.mjs';
import { aMedias, despierto } from './testarudo.mjs';
import { claveDe, direccionDe, esDireccion } from './vistazo.mjs';

const AQUI = dirname(fileURLToPath(import.meta.url)), PUERTO = 5340;
const vale = (c) => esDireccion(c) || esApp(c) || (existsSync(join(c, 'package.json')) && ['index.html', 'angular.json'].some((f) => existsSync(join(c, f)))); // Angular e Ionic tienen su index.html en src
const partes = (c) => (vale(c) || !existsSync(c) ? [c] : readdirSync(c).map((d) => join(c, d))).filter(vale); // un trabajo en grupo es una carpeta con la app, el servidor…
const json = (f, si) => readFile(f, 'utf8').then(JSON.parse).catch(() => si);

/** Todos los programas y lo que se sabe de cada uno: sale de lo que ha dejado guardado cada herramienta. */
export async function programas(casas = AJUSTES.casas, aqui = AQUI) {
  const sesiones = await leidas(join(aqui, 'sesiones')).catch(() => []), suyas = new Map(sesiones.map((s) => [s.carpeta, s])); // la última de cada carpeta
  const hechas = async (donde) => Object.groupBy((await readdir(join(aqui, donde)).catch(() => [])).sort().map((d) => join(aqui, donde, d)).filter((d) => existsSync(join(d, 'index.html'))), (d) => basename(d).slice(0, -17)); // NOMBRE-2026-12-24-03-15
  const [examenes, manuales, memorias, defensas, simulacros, entregas, vistazos, hojas, { carpetas }] = await Promise.all([hechas('examinados'), hechas('manuales'), hechas('memorias'), hechas('defensas'), hechas('simulacros'), hechas('entregas'), hechas('vistazos'), readdir(join(aqui, 'enunciados')).catch(() => []), json(join(aqui, 'taller.json'), { carpetas: [] })]);
  const todas = new Set([...carpetas, ...casas.flatMap((c) => (existsSync(c) ? readdirSync(c).map((d) => join(c, d)) : [])), ...suyas.keys()].filter(vale));
  const mirada = async (clave) => { const d = vistazos[clave]?.at(-1), j = d && (await json(join(d, 'vistazo.json'))); return j && { pagina: join(d, 'index.html'), titulo: j.titulo, rotas: j.rotas, cuando: j.acaba, foto: join(d, 'pc.jpg') }; };
  return (await Promise.all([...todas].map(async (carpeta) => {
    if (esDireccion(carpeta)) { const vistazo = await mirada(claveDe(carpeta)); return { carpeta, nombre: claveDe(carpeta), web: true, foto: vistazo && existsSync(vistazo.foto) ? vistazo.foto : undefined, cuando: Date.parse(vistazo?.cuando ?? 0), vistazo }; } // una web de la que solo se sabe la dirección
    const clave = nombreDe(carpeta), s = suyas.get(carpeta), en = s && join(aqui, 'sesiones', s.d), hoja = hojas.find((h) => h.slice(0, -extname(h).length) === clave), tarea = join(carpeta, '.agentes', 'TAREA.md');
    const manual = manuales[clave]?.at(-1), [memoria, defensa] = [memorias, defensas].map((l) => l[nombreDe(enteroDe(carpeta))]?.at(-1)), simu = simulacros[clave]?.at(-1), suya = simu && join(simu, 'examen.md'), solucion = simu && readdirSync(simu).filter((x) => x.startsWith('solucion-')).sort().map((x) => join(simu, x, 'index.html')).findLast(existsSync);
    const [doble, corregidos, ejercicio, respuestas] = await Promise.all([json(join(aqui, 'dobles', clave, 'doble.json')), Promise.all((examenes[clave] ?? []).map(async (d) => ({ pagina: join(d, 'index.html'), ...(await json(join(d, 'examen.json'))) }))), simu && json(join(simu, 'examen.json')), json(join(aqui, 'tribunales', `${clave}.json`), [])]), examen = corregidos.findLast((x) => !x.hoja?.startsWith(join(aqui, 'simulacros'))), practica = simu && corregidos.findLast((x) => x.hoja === suya), notas = respuestas.map((p) => p.intentos?.at(-1)?.nota).filter((n) => n !== undefined);
    const dada = entregas[clave] && (await json(join(entregas[clave].at(-1), 'entrega.json')));
    const medias = await aMedias(carpeta, join(aqui, 'sesiones')), vistazo = await mirada(clave);
    const quedan = s?.fallos.filter((f) => f.ahora?.estado !== 'ya no'), arreglo = quedan?.find((f) => f.arreglo?.estado === 'arreglado')?.arreglo, foto = s && ['zona-1.jpg', `${s.fallos[0]?.archivo}.png`].map((f) => join(en, f)).find(existsSync); // la primera pantalla
    return {
      carpeta, nombre: s?.nombre ?? clave, app: esApp(carpeta), foto, cuando: Math.max(Date.parse(s?.acaba ?? 0), statSync(carpeta).mtimeMs), enunciado: hoja ? join(aqui, 'enunciados', hoja) : existsSync(tarea) ? tarea : undefined,
      prueba: s && { pagina: join(en, 'index.html'), fallos: s.fallos.length, quedan: quedan.length, cuando: s.acaba, corte: s.corte, minutos: s.minutos },
      medias: medias && { hechas: medias.hechas, vueltas: medias.vueltas, fallos: medias.fallos, cuando: medias.cuando },
      arregla: arreglo && { pagina: join(en, arreglo.pagina), hechos: quedan.filter((f) => f.arreglo?.estado === 'arreglado').length },
      examina: examen && { pagina: examen.pagina, puntos: examen.puntos.length, cumple: examen.puntos.filter((p) => p.resultado === 'cumple').length },
      vistazo,
      manual: manual && { pagina: join(manual, 'index.html') },
      memoria: memoria && { pagina: join(memoria, 'index.html') },
      defensa: defensa && { pagina: join(defensa, 'index.html') },
      entrega: dada && { pagina: join(entregas[clave].at(-1), 'index.html'), titulo: dada.titulo },
      simulacro: simu && { pagina: join(simu, 'index.html'), hoja: suya, minutos: ejercicio?.minutos, correccion: practica?.pagina, nota: practica && nota(practica.puntos), solucion },
      doble: doble ? { pagina: join(aqui, 'dobles', clave, 'index.html'), peticiones: doble.grupos.flatMap((g) => g.llamadas).length, choques: doble.choques.length } : servidorDe(carpeta) ? {} : undefined,
      tribunal: notas.length ? { media: notas.reduce((a, b) => a + b) / notas.length, preguntas: notas.length } : undefined,
    };
  }))).sort((a, b) => !!b.prueba - !!a.prueba || b.cuando - a.cuando);
}

const ORDENES = { vistazo: (p) => ['vistazo.mjs', p.carpeta], prueba: (p) => ['testarudo.mjs', p.carpeta], sigue: (p) => ['testarudo.mjs', p.carpeta, '--sigue'], arregla: (p) => ['arregla.mjs', p.carpeta], examina: (p) => ['examina.mjs', p.enunciado, p.carpeta], manual: (p) => ['manual.mjs', p.carpeta], entrega: (p) => ['entrega.mjs', p.carpeta], memoria: (p) => ['memoria.mjs', p.carpeta], defensa: (p) => ['defensa.mjs', p.carpeta], tribunal: (p) => ['tribunal.mjs', p.carpeta], doble: (p) => ['doble.mjs', p.carpeta, '--otra-vez', '--solo'], usa: (p) => ['doble.mjs', p.carpeta],
  simulacro: (p) => ['simulacro.mjs', p.carpeta, ...(p.enunciado?.startsWith(join(AQUI, 'enunciados')) ? [p.enunciado] : [])], corrige: (p) => ['examina.mjs', p.simulacro.hoja, p.carpeta], resuelve: (p) => ['soluciona.mjs', dirname(p.simulacro.hoja)] }; // el examen de clase, si lo ha puesto, sirve de muestra
const QWEN = { despierto, apaga: () => { try { execFileSync('taskkill', ['/im', 'basalt.exe', '/f'], { windowsHide: true, stdio: 'ignore' }); } catch { /* ya estaba apagado */ } } };
const PC = () => spawn('shutdown', ['/s', '/t', '0'], { windowsHide: true, stdio: 'ignore' }); // la cuenta atrás la llevamos aquí: con la de Windows se cierra todo a la fuerza, también lo que tengas sin guardar

/** Abre el Taller. `casas`, `ordenes`, `qwen` y `apagaPC` se pueden cambiar para probarlo sin la IA. */
export async function taller({ puerto = PUERTO, aqui = AQUI, casas = AJUSTES.casas, ordenes = ORDENES, qwen = QWEN, ensena = (f) => spawn('explorer.exe', [f]), apagaPC = PC, margen = 120000 } = {}) {
  const cola = [], hechos = [];
  let lista = await programas(casas, aqui), ultimo = 0, estaba, abierta, luego = false, seApaga, reloj; // si hay que apagar el PC cuando acabe todo, y a qué hora, si ya ha acabado
  const noApagues = () => { luego = false; seApaga = undefined; clearTimeout(reloj); };
  const sigue = async () => {
    const t = cola[0];
    if (!t) { if (estaba === false) qwen.apaga(); estaba = undefined; if (luego) { luego = false; seApaga = Date.now() + margen; reloj = setTimeout(() => { seApaga = undefined; apagaPC(); }, margen); } return; } // si lo encendió un trabajo de aquí, al acabar deja libre la gráfica
    if (t.desde) return;
    t.desde = Date.now();
    estaba ??= await qwen.despierto();
    if (t.p.app && freemem() < 7.5 * 2 ** 30) qwen.apaga(); // con el emulador hace falta más memoria: lo enciende la herramienta en el modo que gasta menos
    if (cola[0] !== t) return;
    const h = t.h = spawn(process.execPath, ordenes[t.que](t.p), { cwd: AQUI, windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] });
    for (const x of [h.stdout, h.stderr]) x.setEncoding('utf8').on('data', (d) => { t.dice = (t.dice + d).slice(-20000); });
    h.on('close', async (n) => {
      cola.splice(cola.indexOf(t), 1);
      hechos.unshift({ ...t, h: undefined, bien: n === 0, minutos: (Date.now() - t.desde) / 60000 });
      lista = await programas(casas, aqui);
      sigue();
    });
  };
  const cierra = () => { if (abierta) mata(abierta.pid); };
  /** Abre la app con su doble. No usa la gráfica, así que no espera a la cola. */
  const usa = (p) => {
    cierra(); // siempre se abre en la misma dirección
    const h = abierta = spawn(process.execPath, ordenes.usa(p), { cwd: AQUI, windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] }); let dice = '';
    return new Promise((ok) => {
      for (const x of [h.stdout, h.stderr]) x.setEncoding('utf8').on('data', (d) => { dice += d; if (d.includes('http://')) ok({ dice: dice.trim() }); });
      h.on('close', () => ok({ fallo: dice.trim().split('\n').slice(-3).join(' ') || 'No se ha podido abrir.' }));
    });
  };
  const quita = (t) => { if (t?.h) mata(t.h.pid); else if (t) cola.splice(cola.indexOf(t), 1); };
  const para = () => { noApagues(); cola.splice(1); quita(cola[0]); estaba = undefined; qwen.apaga(); };
  const cuenta = (t) => ({ n: t.n, que: t.que, carpeta: t.p.carpeta, nombre: t.p.nombre, desde: t.desde, bien: t.bien, minutos: t.minutos, dice: t.dice.trimEnd().split('\n').slice(-40).join('\n') });
  const estado = async () => ({ cola: cola.map(cuenta), hechos: hechos.slice(0, 5).map(cuenta), despierto: await qwen.despierto(), libre: freemem() / 2 ** 30, luego, seApaga: seApaga && Math.max(0, Math.round((seApaga - Date.now()) / 1000)) });
  const pagina = viste(await readFile(join(AQUI, 'taller.html'), 'utf8'));
  const s = servidor(async (q, r) => {
    const da = (x, n = 200) => r.writeHead(n, { 'content-type': 'application/json' }).end(JSON.stringify(x)), mal = (fallo) => da({ fallo }, 400);
    if (q.headers.host !== `127.0.0.1:${s.address().port}` || (q.headers.origin && q.headers.origin !== `http://${q.headers.host}`)) return r.writeHead(403).end(); // solo esta página, no otra que esté abierta en el navegador
    const { pathname, searchParams } = new URL(q.url, 'http://x'), trozos = [];
    if (q.method === 'GET') {
      if (pathname === '/') return r.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }).end(pagina);
      if (pathname === '/estado') return da(await estado());
      if (pathname === '/programas') return da(lista.map((p) => ({ ...p, foto: !!p.foto, enunciado: p.enunciado && basename(p.enunciado) })));
      const p = pathname === '/foto' && lista.find((x) => x.carpeta === searchParams.get('de'));
      return p?.foto ? r.writeHead(200, { 'content-type': p.foto.endsWith('.png') ? 'image/png' : 'image/jpeg' }).end(await readFile(p.foto)) : r.writeHead(404).end();
    }
    for await (const x of q) trozos.push(x);
    const cuerpo = Buffer.concat(trozos);
    if (pathname === '/enunciado') { // el archivo entero, tal cual
      const p = lista.find((x) => x.carpeta === searchParams.get('de')), ext = extname(searchParams.get('nombre') ?? '').toLowerCase();
      if (!p || !['.pdf', '.md', '.txt'].includes(ext)) return mal('El enunciado tiene que ser un PDF o un texto (.md o .txt).');
      await mkdir(join(aqui, 'enunciados'), { recursive: true });
      await writeFile(p.enunciado = join(aqui, 'enunciados', nombreDe(p.carpeta) + ext), cuerpo);
      return da({});
    }
    const a = JSON.parse(cuerpo.toString() || '{}'), p = lista.find((x) => x.carpeta === a.carpeta);
    if (pathname === '/manda') {
      if (!p || !Object.hasOwn(ordenes, a.que)) return mal('Ese programa no está en la lista.');
      if (p.web && a.que !== 'vistazo') return mal('Para eso hace falta la carpeta del programa, no su dirección.');
      if (a.que === 'examina' && !p.enunciado) return mal('Falta el enunciado.');
      if (a.que === 'sigue' && !p.medias) return mal('Ese programa no tiene ninguna prueba a medias.');
      if (['corrige', 'resuelve'].includes(a.que) && !p.simulacro) return mal('Ese programa no tiene ningún simulacro.');
      if (a.que === 'usa') { const { fallo, dice } = p.doble?.pagina ? await usa(p) : { fallo: 'Ese programa no tiene doble.' }; return fallo ? mal(fallo) : da({ ...(await estado()), dice }); }
      if (!cola.some((t) => t.p.carpeta === p.carpeta && t.que === a.que)) { if (seApaga) { noApagues(); luego = true; } cola.push({ n: ++ultimo, que: a.que, p, dice: '' }); sigue(); }
    } else if (pathname === '/quita') { const t = cola.find((x) => x.n === a.n); if (t && cola.length === 1) noApagues(); quita(t); } // si paras tú el último, es que estás delante
    else if (pathname === '/apaga') { if (a.si && !cola.length) return mal('No hay nada en marcha.'); if (a.si) luego = true; else noApagues(); }
    else if (pathname === '/para') para();
    else if (pathname === '/trae') {
      const ruta = String(a.ruta ?? '').trim().replace(/^"|"$/g, ''), suelta = !existsSync(ruta) && direccionDe(ruta), suyas = suelta ? [suelta] : partes(resolve(ruta || '.')), f = join(aqui, 'taller.json');
      if (!suyas.length) return mal('Ahí no hay una web con package.json e index.html, ni una app de Android. Si está publicada, vale con su dirección.');
      await writeFile(f, JSON.stringify({ carpetas: [...new Set([...(await json(f, { carpetas: [] })).carpetas, ...suyas])] }, null, 1));
      lista = await programas(casas, aqui);
      return da({ carpeta: suyas[0] });
    } else if (pathname === '/abre') {
      const f = resolve(String(a.pagina));
      if (!f.startsWith(aqui + sep) || !/\.(html|pdf)$/.test(f) || !existsSync(f)) return mal('Esa página ya no está.');
      ensena(f);
    } else return r.writeHead(404).end();
    da(await estado());
  });
  await new Promise((ok, mal) => s.on('error', mal).listen(puerto, '127.0.0.1', ok));
  return { url: `http://127.0.0.1:${s.address().port}/`, s, cola, hechos, para, cierra, abierta: () => abierta };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const { url, cola, cierra } = await taller();
    console.log(`\n${url}\nPara cerrarlo, cierra esta ventana: se para lo que esté haciendo.\n`);
    for (const x of ['SIGINT', 'SIGHUP']) process.on(x, () => { cierra(); if (cola[0]?.h) mata(cola[0].h.pid); process.exit(); }); // SIGHUP es cerrar la ventana
    spawn('explorer.exe', [url]);
  } catch (e) {
    if (e.code !== 'EADDRINUSE') throw e;
    spawn('explorer.exe', [`http://127.0.0.1:${PUERTO}/`]); // ya estaba abierto
  }
}
