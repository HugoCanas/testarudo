// Qué funciones de tu código se han ejecutado mientras se usaba la web, y cuáles no ha ejecutado nadie. Chromium lo cuenta en el archivo compilado, y el mapa que deja el compilador dice qué línea tuya es cada una.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { SourceMap } from 'node:module';
import { dirname, join, relative, resolve } from 'node:path';

/** Junta lo que se ha ejecutado una vez con lo de las demás: con que se haya ejecutado una, vale. Cada archivo lleva sus funciones: dónde empieza cada una, cuánto ocupa y si se ha ejecutado. */
export function suma(cuentas, otras = new Map()) {
  for (const [donde, funciones] of otras) {
    if (!cuentas.has(donde)) cuentas.set(donde, new Map());
    const f = cuentas.get(donde);
    for (const [desde, [largo, usada]] of funciones) f.set(desde, [largo, usada || !!f.get(desde)?.[1]]);
  }
  return cuentas;
}

/** Si una web va saltando de una página a otra. Si lleva algo en WebAssembly (un juego de Unity), se dice que no, porque vigilarla tan de cerca la haría ir muy lenta. */
export const saltarina = (raiz) => { const l = existsSync(raiz) ? todos(raiz) : []; return l.filter((f) => /\.html?$/i.test(f)).length > 1 && !l.some((f) => /\.wasm/i.test(f)); };

/** Empieza a apuntar qué funciones ejecuta esa página. Hay que tomar nota al abrir y después de cada paso, que al cambiar de página se olvida lo de la anterior: lo que devuelve es todo lo que lleva. Si la web va `saltando` de una a otra, también toma nota justo antes de cada salto. */
export async function vigila(p, saltando = false) {
  const cdp = await p.context().newCDPSession(p), van = new Map(), sitios = new Map();
  cdp.on('Debugger.scriptParsed', (e) => sitios.set(e.scriptId, [e.startLine, e.startColumn]));
  await cdp.send('Profiler.enable');
  await cdp.send('Profiler.startPreciseCoverage', { callCount: false, detailed: false }); // solo sí o no y por funciones enteras: así la página va igual de deprisa
  const toma = async () => {
    const { result } = await cdp.send('Profiler.takePreciseCoverage').catch(() => ({ result: [] })), suyos = result.filter((s) => s.url.startsWith(new URL(p.url()).origin)), suelto = (s) => !/\.m?js$/.test(new URL(s.url).pathname);
    if (!saltando && suyos.some((s) => suelto(s) && !sitios.has(s.scriptId))) { await cdp.send('Debugger.enable'); await cdp.send('Debugger.disable'); } // los escritos dentro del HTML: en qué línea empieza cada uno
    for (const s of suyos) {
      if (suelto(s) && !sitios.has(s.scriptId)) continue; // a veces quedan restos de una página que ya no está, y de esos no se sabe la línea: mejor nada que inventarla
      suma(van, new Map([[`${new URL(s.url).pathname}${suelto(s) ? `\n${sitios.get(s.scriptId)}` : ''}`, new Map(s.functions.filter(({ functionName: n, ranges: [r] }) => (n || r.startOffset) && !(suelto(s) && /^on[a-z]+$/.test(n))).map(({ ranges: [r] }) => [r.startOffset, [r.endOffset - r.startOffset, r.count > 0]]))]])); // ni el archivo entero ni los onclick="…"
    }
    return van;
  };
  if (saltando) { // cuando está a punto de irse, se para un instante, se toma nota y se la deja seguir
    await p.addInitScript(() => { if (window === top) addEventListener('beforeunload', () => { debugger; }, { once: true, capture: true }); });
    cdp.on('Debugger.paused', async () => {
      const seguro = setTimeout(() => cdp.detach().catch(() => {}), 1500); // si no contesta, se suelta: se pierde la nota, pero la web sigue
      await toma().catch(() => {}); // hay que esperarla: el «sigue» va por otra vía y se le adelantaría
      await cdp.send('Debugger.resume').catch(() => {});
      clearTimeout(seguro);
    });
    await cdp.send('Debugger.enable');
  }
  /** Al recargar, el navegador hace caso a la última conexión que tiene con él, que es esta: si no se le dice también que no hay red, vuelve a haberla. */
  toma.red = (cortada) => cdp.send('Network.emulateNetworkConditions', { offline: cortada, latency: 0, downloadThroughput: -1, uploadThroughput: -1 }).catch(() => {});
  return toma;
}

const SE_VA = /\blocation(\.href)?\s*=[^=]|\blocation\.(assign|replace|reload)\(|\.submit\(/; // lo que lleva a otra página
const inicios = (t) => { const l = [0]; for (let i = t.indexOf('\n'); i >= 0; i = t.indexOf('\n', i + 1)) l.push(i + 1); return l; };
const enLinea = (l, x) => { let a = 0, b = l.length - 1; while (a < b) { const m = (a + b + 1) >> 1; if (l[m] <= x) a = m; else b = m - 1; } return a; };
const todos = (d) => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? todos(join(d, e.name)) : [join(d, e.name)]));

/** Lo que nadie ha ejecutado, con su archivo y su línea, de la web que está en `salida`\dist. Solo tu código: ni librerías ni lo que añade el compilador. Nada si está compilada sin mapa, porque entonces no se sabe de quién es cada cosa. */
export function sinUsar(salida, cuentas, origen = '') {
  const raiz = join(salida, 'dist'), tuyas = new Map(), leidos = new Map(), cargados = new Set(), exacta = saltarina(raiz);
  const bases = existsSync(join(salida, 'doble.json')) ? JSON.parse(readFileSync(join(salida, 'doble.json'), 'utf8')).bases.map((x) => new URL(x).origin) : []; // con el doble, las direcciones del servidor se cambian al servir el archivo y todo lo de detrás se corre
  const lineas = (f) => { if (!leidos.has(f)) leidos.set(f, readFileSync(f, 'utf8').split('\n')); return leidos.get(f); };
  /** El archivo tuyo del que habla un mapa. Cada compilador lo escribe a su manera: desde el mapa (Vite) o desde el proyecto (Angular). */
  const tuyo = (mapa, fuente) => [resolve(dirname(mapa), fuente), resolve(salida, fuente)].find((f) => !/node_modules/.test(f) && f.startsWith(resolve(salida)) && !f.startsWith(resolve(raiz)) && existsSync(f));
  for (const [donde, funciones] of cuentas) {
    const [ruta, sitio] = donde.split('\n'), suyo = join(raiz, decodeURIComponent(ruta)), archivo = existsSync(suyo) && statSync(suyo).isFile() ? suyo : sitio ? join(existsSync(suyo) ? suyo : raiz, 'index.html') : undefined;
    if (!archivo || !existsSync(archivo)) continue;
    const texto = readFileSync(archivo, 'utf8'), filas = inicios(texto), mapa = `${archivo}.map`, conMapa = !sitio && existsSync(mapa);
    if (!conMapa && (existsSync(join(salida, 'package.json')) || texto.length / filas.length > 300)) continue;
    cargados.add(archivo);
    const sm = conMapa && new SourceMap(JSON.parse(readFileSync(mapa, 'utf8'))), fuentes = new Map();
    const cortes = bases.flatMap((b) => { const l = []; for (let i = texto.indexOf(b); i >= 0; i = texto.indexOf(b, i + b.length)) l.push([i, origen.length - b.length]); return l; }).sort((a, b) => a[0] - b[0]);
    const [fila, columna] = sitio ? sitio.split(',').map(Number) : [0, 0];
    for (const [desde, [largo, usada]] of funciones) {
      let x = desde + filas[fila] + columna;
      for (const [i, d] of cortes) { if (i >= x) break; x -= d; }
      if (!usada && !exacta && SE_VA.test(texto.slice(x, x + largo))) continue; // al irse, el navegador olvida que la ha ejecutado: no se puede decir que no
      let l = enLinea(filas, x), f = archivo;
      if (sm) {
        const e = sm.findEntry(l, x - filas[l]);
        if (!e.originalSource) continue;
        if (!fuentes.has(e.originalSource)) fuentes.set(e.originalSource, tuyo(mapa, e.originalSource));
        f = fuentes.get(e.originalSource); l = e.originalLine;
      }
      const codigo = f && (lineas(f)[l] ?? '').trim();
      if (!f || largo < 8 || /^@\w+\(/.test(codigo)) continue; // () => {}, y lo que genera Angular a partir de un @Component
      const clave = `${relative(sm ? salida : raiz, f).replaceAll('\\', '/')}:${l + 1}`, era = tuyas.get(clave);
      tuyas.set(clave, { archivo: clave.replace(/:\d+$/, ''), linea: l + 1, codigo: codigo.slice(0, 140), largo: Math.max(largo, era?.largo ?? 0), usada: usada || !!era?.usada });
    }
  }
  // Los trozos que ni se han llegado a cargar, como una pantalla que se carga al entrar en ella
  const vistos = new Set([...tuyas.values()].map((x) => x.archivo)), sinCargar = new Map();
  for (const mapa of cargados.size && existsSync(raiz) ? todos(raiz).filter((f) => /\.m?js\.map$/.test(f)) : []) {
    const fuentes = JSON.parse(readFileSync(mapa, 'utf8')).sources.map((s) => s && tuyo(mapa, s)).filter(Boolean).map((f) => relative(salida, f).replaceAll('\\', '/'));
    for (const a of fuentes) if (cargados.has(mapa.slice(0, -4))) vistos.add(a); else sinCargar.set(a, statSync(join(salida, a)).size);
  }
  const enteros = [...sinCargar].filter(([a]) => !vistos.has(a)).map(([archivo, largo]) => ({ archivo, linea: 1, codigo: '', largo, entero: true }));
  const l = [...tuyas.values()];
  return l.length || enteros.length ? { funciones: l.length, usadas: l.filter((x) => x.usada).length, faltan: [...enteros, ...l.filter((x) => !x.usada).sort((a, b) => b.largo - a.largo)].map(({ archivo, linea, codigo, entero }) => ({ archivo, linea, codigo, ...(entero && { entero }) })) } : undefined;
}
