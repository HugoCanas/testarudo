// La Memoria: la documentación técnica de un proyecto, para entregarla. Las tablas, las rutas, las versiones y las pruebas las saca un programa del código, así que son las que hay;
// Qwen4 solo escribe para qué sirve cada cosa, con el archivo donde está delante. No necesita a Hermes.
// node memoria.mjs CARPETA [--abre]     una app, o la carpeta de un trabajo en grupo con la app, el servidor…
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { appendFile, copyFile, mkdir, readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { basename, dirname, extname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { taller } from './arregla.mjs';
import { CLAVE, codigo, nombreDe, PRUEBA } from './codigo.mjs';
import { enteroDe, frase, junta, objeto } from './doble.mjs';
import { leidas, seguro } from './informe.mjs';
import { esApp } from './manos-android.mjs';
import { color, imprime, TAPA } from './manual.mjs';
import { dibuja, PLANOS, rutas, tablas, tecnologias } from './planos.mjs';
import { enciende, manosDe, pregunta } from './testarudo.mjs';

const AQUI = dirname(fileURLToPath(import.meta.url)), { chromium } = createRequire('D:/IA/agentes/navegador/package.json')('playwright');
const json = (f) => (existsSync(f) ? JSON.parse(readFileSync(f, 'utf8')) : undefined), cuantos = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;
/** Sin direcciones de internet ni claves: ni las lee la IA ni salen en el documento. */
const sinSecretos = (t) => t.replace(CLAVE, '…').replace(/\bhttps?:\/\/[^\s'"`<>)\\]+/g, 'https://…').replace(/\b\d{1,3}(\.\d{1,3}){3}\b/g, '…');

function tipoDe(c) {
  if (esApp(c)) return 'App de Android';
  const npm = json(join(c, 'package.json')), php = json(join(c, 'composer.json'))?.require, usa = { ...npm?.dependencies, ...npm?.devDependencies };
  if (npm) return usa['@ionic/angular'] ? 'App híbrida con Ionic y Angular' : usa['@angular/core'] ? 'Web con Angular' : usa.react ? 'Web con React' : 'Web';
  return php && (php['symfony/framework-bundle'] ? 'Servidor con Symfony' : 'Servidor con PHP');
}
const partesDe = (raiz) => (tipoDe(raiz) ? [raiz] : readdirSync(raiz).map((d) => join(raiz, d))).flatMap((carpeta) => { const tipo = tipoDe(carpeta); return tipo ? [{ carpeta, nombre: basename(carpeta), tipo }] : []; }).sort((a, b) => /^Servidor/.test(b.tipo) - /^Servidor/.test(a.tipo));

/** Los nombres de código que salen en ese texto y no están en el proyecto. */
export const inventadas = (texto, todo) => { const t = todo.toLowerCase(); return [...new Set(texto.match(/\b(?:[a-z]+(?:[A-Z][a-z0-9]*)+|(?:[A-Z][a-z0-9]+){2,}|[a-z0-9]+(?:_[a-z0-9]+)+)\b/g) ?? [])].filter((x) => !t.includes(x.toLowerCase())); };

/** Lo que hay que escribir para ponerlo en marcha, según con qué esté hecho. */
function marcha(c) {
  const npm = json(join(c, 'package.json')), usa = json(join(c, 'composer.json')), hay = (p) => usa?.require?.[p] ?? usa?.['require-dev']?.[p], consola = (x) => `php bin/console ${x}`;
  if (esApp(c)) return [['Abre la carpeta con Android Studio y pulsa Run. Para crear el APK sin abrirlo:', 'gradlew assembleDebug']];
  if (npm) { const s = npm.scripts ?? {}, corre = (x) => (/^(start|test)$/.test(x) ? `npm ${x}` : `npm run ${x}`), abre = ['dev', 'start', 'serve'].find((x) => s[x]); return [['Instala lo que necesita', 'npm install'], abre && ['Ábrela mientras la programas', corre(abre)], s.build && ['Crea la versión final', corre('build')], s.test && ['Pasa las pruebas', corre('test')]].filter(Boolean); }
  return [['Instala lo que necesita', 'composer install'], hay('doctrine/orm') && ['Crea un archivo .env.local con la dirección de tu base de datos en DATABASE_URL, y con eso crea la base de datos y sus tablas', `${consola('doctrine:database:create')}\n${consola('doctrine:migrations:migrate')}`],
    hay('doctrine/doctrine-fixtures-bundle') && ['Llénala con los datos de ejemplo', consola('doctrine:fixtures:load')], hay('lexik/jwt-authentication-bundle') && ['Crea las claves con las que se firman las sesiones', consola('lexik:jwt:generate-keypair')],
    hay('symfony/messenger') && existsSync(join(c, 'src', 'MessageHandler')) && ['En otra ventana, lo que se hace en segundo plano', consola('messenger:consume async')], ['Arráncalo', 'php -S 127.0.0.1:8000 -t public']].filter(Boolean);
}

const VOZ = 'Escribe en castellano, como quien explica su propio proyecto en la memoria que entrega a su profesor: frases cortas, sin adornos ni alabanzas (nada de «robusto», «eficiente» o «moderno») y sin contar nada que no esté delante de ti. Siempre en impersonal: «Muestra los pedidos», nunca «uso», «usamos» ni «me permite». Lo que no se sepa se deja vacío, sin explicar que falta. No copies contraseñas.';
const CODIGO = /\.(tsx?|jsx?|mjs|java|kt|php|py)$/, SIN_CONTAR = /\.d\.ts$|(^|\/)([Mm]igrations|public|bin|config)\/|(^|\/)[\w.-]+\.config\.\w+$/;
const LENGUAS = { ts: 'TypeScript', tsx: 'TypeScript', js: 'JavaScript', jsx: 'JavaScript', mjs: 'JavaScript', java: 'Java', kt: 'Kotlin', php: 'PHP', py: 'Python' };
const clave = (r) => `${r.metodo} ${r.ruta}`.trim();
const porClave = (l, clave, forma) => objeto(Object.fromEntries(l.map((x) => [clave(x), forma(x)])));

/** Las pantallas que se conocen de un programa, con la foto que les hizo el Manual o Testarudo al usarlo. Manda lo último; de lo de antes, solo lo que falte. */
export async function pantallasDe(carpeta, casa = AQUI) {
  const l = new Map(), dir = join(casa, 'manuales'), s = (await leidas(join(casa, 'sesiones')).catch(() => [])).findLast((x) => x.carpeta === carpeta && x.zonas?.length), cuando = (x) => x.d.slice(-16);
  const m = (existsSync(dir) ? readdirSync(dir) : []).map((d) => ({ d, ...json(join(dir, d, 'manual.json')) })).filter((x) => x.carpeta === carpeta).sort((a, b) => cuando(a).localeCompare(cuando(b))).at(-1);
  const fotos = [s && { d: s.d, l: s.zonas.map(({ z }, i) => [z.split(' | ')[0], join(casa, 'sesiones', s.d, `zona-${i + 1}.jpg`)]) }, m && { d: m.d, l: m.apartados.flatMap((a) => [...a.escenas, a].map((x) => [x.ruta, join(dir, m.d, x.foto)])) }];
  for (const [ruta, de] of fotos.filter(Boolean).sort((a, b) => cuando(b).localeCompare(cuando(a))).flatMap((x) => x.l)) { const k = ruta.replace(/\d+/g, '{id}'); if (!l.has(k)) l.set(k, { ruta: k, de }); }
  return [...l.values()];
}

/** Las pantallas de una parte. Si no la ha usado nadie, solo la primera. */
async function fotografia(p, destino) {
  const l = await pantallasDe(p.carpeta);
  if (l.length) return Promise.all(l.map(async ({ ruta, de }, i) => { const foto = `${p.nombre}-${i + 1}.jpg`; await copyFile(de, join(destino, foto)); return { ruta, foto }; }));
  if (!/^(Web|App híbrida)/.test(p.tipo)) return [];
  const manos = manosDe(p.carpeta), { donde, cierra } = await manos.prepara(p.carpeta, join(destino, `copia-${p.nombre}`));
  try { const foto = `${p.nombre}-1.png`; await writeFile(join(destino, foto), (await manos.pasada(donde, [])).foto); return [{ ruta: '/', foto }]; } finally { cierra(); }
}

/** Pasa las pruebas del proyecto en una copia: [{ archivo, nombres, mal }]. Si no puede pasarlas, solo dice cuáles hay. */
async function pruebasDe(p, destino) {
  const hay = codigo(p.carpeta).archivos().filter((a) => /\.(test|spec)\.\w+$/.test(a)), solo = hay.map((archivo) => ({ archivo }));
  if (!hay.length || !existsSync(join(p.carpeta, 'node_modules', 'vitest'))) return solo;
  const sitio = join(destino, `pruebas-${p.nombre}`), t = await taller(p.carpeta, sitio);
  try {
    const { pruebas } = await t.revisa(), l = [...Map.groupBy(pruebas.filter((x) => x.archivo), (x) => x.archivo.replaceAll('\\', '/').split(`/pruebas-${p.nombre}/`).at(-1))];
    return l.length ? l.map(([archivo, x]) => ({ archivo, nombres: x.map((y) => y.nombre), mal: x.filter((y) => !y.bien).length })) : solo;
  } finally { await t.cierra(); }
}

/** Guarda en un archivo lo que se va contestando: a la misma pregunta no se contesta dos veces, y si algo se corta, se sigue por donde iba. */
const conMemoria = (pide, archivo) => {
  const sabe = new Map(existsSync(archivo) ? readFileSync(archivo, 'utf8').trim().split('\n').map((l) => JSON.parse(l)) : []);
  return async (texto, fotos, forma, como) => {
    const k = createHash('sha256').update(texto + JSON.stringify(forma)).update(Buffer.concat(fotos)).digest('hex');
    if (!sabe.has(k)) { sabe.set(k, await pide(texto, fotos, forma, como)); await appendFile(archivo, `${JSON.stringify([k, sabe.get(k)])}\n`); }
    return sabe.get(k);
  };
};

export async function memoria({ carpeta, destino, recuerda, avisa = console.log, pide = pregunta }) {
  if (recuerda) pide = conMemoria(pide, recuerda);
  const raiz = resolve(carpeta), partes = partesDe(raiz), todo = [];
  if (!partes.length) throw new Error('No encuentro ahí ninguna app, ni web, ni servidor');
  await mkdir(destino, { recursive: true });
  /** Le pide a Qwen4 que escriba. Si nombra algo que no está en el código, otra vez. */
  const escribe = async (texto, forma, fotos = [], tope) => {
    const r = await pide(`${texto}\n\n${VOZ}`, fotos, forma, { tope }), mal = inventadas(JSON.stringify(Object.values(r)), todo.join('\n') + Object.keys(forma.properties).join('\n'));
    return mal.length ? pide(`${texto}\n\n${VOZ}\nEn el código no existe nada que se llame ${mal.join(', ')}: no lo nombres.`, fotos, forma, { tope }) : r;
  };
  for (const p of partes) {
    const cod = codigo(p.carpeta), { abre } = cod;
    cod.abre = (r) => { const [t, w] = abre(r); return [sinSecretos(t), w]; };
    p.cod = cod; p.archivos = cod.archivos().map((a) => [a, cod.abre(join(p.carpeta, a))[0]]);
    todo.push(...p.archivos.flat());
  }
  for (const p of partes) {
    const { cod, archivos } = p, texto = new Map(archivos), lengua = Object.entries(Object.groupBy(archivos.filter(([a]) => CODIGO.test(a)), ([a]) => LENGUAS[a.split('.').at(-1)])).sort((a, b) => b[1].length - a[1].length)[0]?.[0], es = `${p.tipo}${lengua ? `, escrito en ${lengua}` : ''}`;
    avisa(`${p.tipo} (${p.nombre})`);
    Object.assign(p, { tecnologias: tecnologias(p.carpeta), tablas: tablas(archivos), rutas: rutas(archivos), marcha: marcha(p.carpeta) });
    // Con qué está hecho
    if (p.tecnologias.length) {
      const importan = archivos.filter(([a]) => CODIGO.test(a) && !SIN_CONTAR.test(a)).map(([a, t]) => [a, (t.match(/^\s*(import|use|require|\} from)\b.*/gm) ?? []).join('\n').toLowerCase()]);
      const usa = (x) => { const claves = x.paquetes.flatMap((q) => q.toLowerCase().split(/[^a-z0-9]+/)).filter((w) => w.length > 3 && !/^(android|google|github|bundle|community|test|core|common)$/.test(w)); return importan.filter(([, t]) => claves.some((w) => t.includes(w))).map(([a]) => a).slice(0, 5); };
      const r = await escribe(`Un proyecto (${es}) está hecho con estos paquetes:\n${p.tecnologias.map((x) => `- ${x.nombre}: ${x.paquetes.join(', ')}${usa(x).length ? `. Lo usan ${usa(x).join(', ')}` : ''}`).join('\n')}\n\nDi cómo se llama cada tecnología para una persona («Angular», «Leaflet») y para qué se usa aquí.`, porClave(p.tecnologias, (x) => x.nombre, () => objeto({ nombre: frase('Su nombre, sin versión'), para: frase('Para qué se usa, en una frase corta') })));
      for (const x of p.tecnologias) Object.assign(x, { titulo: r[x.nombre].nombre, para: r[x.nombre].para });
    }
    // La base de datos: primero de qué trata cada tabla, y luego tabla por tabla
    if (p.tablas.length) {
      avisa(`   ${cuantos(p.tablas.length, 'tabla', 'tablas')} y ${cuantos(p.tablas.flatMap((t) => t.columnas.filter((c) => c.ajena)).length, 'relación', 'relaciones')}`);
      const lista = (l) => l.map((t) => `${t.nombre} (${t.columnas.map((c) => c.nombre).join(', ')})`).join('\n');
      const grupos = p.tablas.length > 6 && (await escribe(`Estas son las tablas de una base de datos:\n${lista(p.tablas)}\n\nRepártelas en grupos de las que tratan de lo mismo, de 3 a 6 grupos con más de una tabla cada uno. Di primero cómo se llama cada grupo («Pedidos», «Personas») y luego en cuál va cada tabla.`, objeto({ grupos: { type: 'array', items: frase('Nombre del grupo, corto') }, tablas: porClave(p.tablas, (t) => t.nombre, () => frase('Su grupo, igual que arriba')) }))).tablas;
      const areas = [...Map.groupBy(p.tablas, (t) => grupos?.[t.nombre] ?? '')].map(([nombre, l]) => ({ nombre, tablas: l.map((t) => t.nombre) })), buenas = areas.filter((a) => a.tablas.length > 1).slice(0, 6);
      p.areas = areas.length > 1 && buenas.length ? [...buenas, { nombre: 'Otras tablas', tablas: areas.filter((a) => !buenas.includes(a)).flatMap((a) => a.tablas) }].filter((a) => a.tablas.length) : [{ nombre: '', tablas: p.tablas.map((t) => t.nombre) }];
      for (const a of p.areas) {
        const l = p.tablas.filter((t) => a.tablas.includes(t.nombre));
        const r = await escribe(`Este es el código de unas tablas de una base de datos:\n\n${junta(cod, [...new Set(l.map((t) => t.archivo))])}\nDi qué guarda cada tabla y qué es cada columna. De las columnas, de dos a ocho palabras: qué es ese dato. No digas su tipo, ni si es clave, ni si puede faltar, porque ya sale al lado.`, porClave(l, (t) => t.nombre, (t) => objeto({ que: frase('Qué guarda y para qué, en una frase'), columnas: porClave(t.columnas, (c) => c.nombre, () => frase('Qué es ese dato')) })), [], 9000);
        for (const t of l) { t.que = r[t.nombre].que; for (const c of t.columnas) c.que = r[t.nombre].columnas[c.nombre]; }
      }
    }
    // Lo que contesta el servidor, archivo por archivo
    if (p.rutas.length) avisa(`   ${cuantos(p.rutas.length, 'ruta', 'rutas')}`);
    p.api = [];
    for (const [archivo, l] of Map.groupBy(p.rutas, (r) => r.archivo)) {
      const r = await escribe(`Este es el código de una parte de un servidor:\n\n${sinSecretos(texto.get(archivo))}${/\.ya?ml$/.test(archivo) ? `\n\nDe esas rutas se encarga esto otro, de config/packages/security.yaml:\n\n${texto.get('config/packages/security.yaml') ?? ''}` : ''}\n\nExplica estas peticiones: ${l.map(clave).join(', ')}.`, objeto({ titulo: frase('De qué tratan todas ellas, en una a tres palabras: «Pedidos»'), peticiones: porClave(l, clave, () => objeto({ que: frase('Qué hace, en una frase'), recibe: frase('Los datos que hay que mandarle, con su nombre y separados por comas. Si no necesita ninguno, vacío'), devuelve: frase('Qué contesta cuando va bien, en pocas palabras') })) }), [], 7000);
      p.api.push({ titulo: r.titulo, archivo, llamadas: l.map((x) => { const y = r.peticiones[clave(x)]; return { ...x, ...y, recibe: y.recibe.replace(/^(ningun[oa]?|nada)\b.*/i, '') }; }) });
    }
    // Para qué sirve cada archivo, de unos pocos en unos pocos
    const suyos = archivos.filter(([a, t]) => CODIGO.test(a) && !PRUEBA.test(a) && !SIN_CONTAR.test(a) && !p.tablas.some((x) => x.archivo === a) && t.trim().split('\n').length > 5), tandas = [];
    for (const [a, t] of suyos) { const u = tandas.at(-1); if (u && u.l.length < 8 && u.n + t.length < 26000) { u.l.push(a); u.n += t.length; } else tandas.push({ l: [a], n: t.length }); }
    p.codigo = [];
    for (const [i, { l }] of tandas.entries()) {
      if (!(i % 5)) avisa(`   archivos: ${p.codigo.length} de ${suyos.length}`);
      const r = await escribe(`Estos son unos archivos de un proyecto (${es}):\n\n${junta(cod, l, 60000)}\nDi qué hace cada uno, en una frase de 25 palabras como mucho.`, porClave(l, (a) => a, () => frase('Qué hace')));
      p.codigo.push(...l.map((a) => ({ archivo: a, lineas: texto.get(a).trimEnd().split('\n').length, que: r[a] })));
    }
    // Las pantallas y las pruebas
    p.pantallas = await fotografia(p, destino).catch((e) => { avisa(`   Sin fotos de sus pantallas: ${e.message.split('\n')[0]}`); return []; });
    for (const x of p.pantallas) Object.assign(x, await escribe(`Esta es una pantalla de un programa. Su dirección es ${x.ruta}.`, objeto({ nombre: frase('Cómo la llamaría quien lo usa: «Tienda», «Mis pedidos»'), que: frase('Qué se ve y qué se puede hacer en ella, en una frase') }), [await readFile(join(destino, x.foto))]));
    p.pruebas = await pruebasDe(p, destino).catch((e) => { avisa(`   Sin pasar sus pruebas: ${e.message.split('\n')[0]}`); return []; });
    if (p.pruebas.some((x) => x.nombres)) { const r = await escribe(`Estas son las pruebas automáticas de un proyecto:\n\n${p.pruebas.map((x) => `${x.archivo}\n${x.nombres.map((n) => `- ${n}`).join('\n')}`).join('\n\n')}\n\nDi qué comprueba cada archivo.`, porClave(p.pruebas, (x) => x.archivo, () => frase('Qué comprueba, en una frase'))); for (const x of p.pruebas) x.que = r[x.archivo]; }
  }
  avisa('Escribo el resumen');
  const textos = [raiz, ...partes.map((p) => p.carpeta)].flatMap((d) => readdirSync(d).filter((f) => /\.md$/i.test(f)).map((f) => join(d, f))).map((f) => sinSecretos(readFileSync(f, 'utf8'))).join('\n\n').slice(0, 9000), viejo = await manualDe(partes);
  const r = await escribe(`Escribes el principio de la memoria de un proyecto que se llama ${viejo?.nombre ?? nombreDe(raiz)}.${textos.trim() ? `\n\nLo que ya hay escrito sobre él:\n<<<\n${textos}\n>>>` : ''}\n\n${partes.map((p) => `=== ${p.nombre}: ${p.tipo}\n${[...p.pantallas.map((x) => `Pantalla ${x.nombre}: ${x.que}`), ...p.api.flatMap((g) => g.llamadas.map((x) => `${clave(x)}: ${x.que}`)), ...p.tablas.map((t) => `Tabla ${t.nombre}: ${t.que}`), ...p.codigo.map((x) => `${x.archivo}: ${x.que}`)].join('\n').slice(0, 14000)}`).join('\n\n')}`, objeto({
    nombre: frase('El nombre del programa, tal y como sale en sus pantallas o en sus textos'), que: frase('Qué es y para quién, en dos o tres frases, sin hablar de cómo está programado'),
    hace: { type: 'array', minItems: 4, maxItems: 14, items: frase('Una cosa que se puede hacer con él, empezando por un verbo: «Alquilar un videojuego y devolverlo»') },
    partes: porClave(partes, (p) => p.nombre, () => frase('Cómo está organizada por dentro esa parte y con cuáles de las otras habla, en dos o tres frases')),
  }), [], 4000);
  const dibujos = existsSync(join(raiz, 'docs')) ? readdirSync(join(raiz, 'docs'), { recursive: true }).filter((f) => /\.(png|jpe?g|svg)$/i.test(f) && /arquitect|diagrama|esquema/i.test(f) && !/dark|oscuro/i.test(f)).slice(0, 4) : [], suyos = [];
  for (const [i, f] of dibujos.entries()) { suyos.push(`dibujo-${i + 1}-${basename(f)}`); await copyFile(join(raiz, 'docs', f), join(destino, suyos.at(-1))); }
  const tapa = viejo?.foto ?? partes.flatMap((p) => p.pantallas).map((x) => join(destino, x.foto))[0], portada = tapa && `portada${extname(tapa)}`;
  if (portada) await copyFile(tapa, join(destino, portada));
  const marca = viejo?.marca ?? (tapa ? color(await readFile(tapa)) : 'rgb(38 50 72)');
  await writeFile(join(destino, 'memoria.json'), JSON.stringify({ ...r, marca, portada, movil: partes.some((p) => /^App/.test(p.tipo)), dibujos: suyos, fecha: new Date().toISOString(), partes: partes.map(({ cod, archivos, carpeta, rutas, ...p }) => ({ ...p, que: r.partes[p.nombre] })) }, null, 1));
  return pintaMemoria(destino);
}
/** El último manual de una de las partes: su portada es mejor foto que ninguna, y su nombre, el que sale en la pantalla. */
async function manualDe(partes) {
  const hechos = existsSync(join(AQUI, 'manuales')) ? readdirSync(join(AQUI, 'manuales')).sort() : [];
  for (const p of partes) { const d = hechos.findLast((x) => x.startsWith(`${nombreDe(p.carpeta)}-20`) && existsSync(join(AQUI, 'manuales', x, 'manual.json'))), m = d && json(join(AQUI, 'manuales', d, 'manual.json')); if (m) return { nombre: m.nombre, marca: m.marca, foto: join(AQUI, 'manuales', d, m.portada) }; }
}

const ESTILO = `${TAPA}
section{margin-top:clamp(4rem,9vw,6.5rem);scroll-margin-top:1.5rem}h2{font-size:clamp(1.75rem,3.6vw,2.6rem);line-height:1.1;font-weight:650}h2 span{margin-right:.35em}
h3{font:650 1.45rem/1.2 "Segoe UI Variable Display","Segoe UI",system-ui,sans-serif;letter-spacing:-.015em;margin:3rem 0 .5rem}h4{font-size:1.0625rem;margin:2rem 0 .3rem}h4 code{font-size:1.05em;font-weight:700}
main p{max-width:68ch;margin:.5rem 0 1rem;text-wrap:pretty}main .que{margin-bottom:2.5rem}.flojo,small{color:var(--floja)}h3 small{font-size:1rem;font-weight:400;letter-spacing:0;margin-left:.4em}
code{font-family:Consolas,"Cascadia Mono",monospace;font-size:.92em;overflow-wrap:anywhere}pre{margin:.4rem 0 1.4rem;padding:.8rem 1rem;border-radius:8px;background:color-mix(in oklab,var(--tinta) 6%,var(--fondo));overflow-x:auto}pre code{overflow-wrap:normal}
.hace{padding:0;margin:1.5rem 0 0;list-style:none;columns:2 22rem;column-gap:3rem}.hace li{break-inside:avoid;padding:.5rem 0;border-bottom:1px solid var(--raya)}
.cuadro{container-type:inline-size;margin:1rem 0 1.75rem}table{border-collapse:collapse;width:100%;font-size:.95rem;line-height:1.45}
th,td{text-align:left;vertical-align:top;padding:.5rem 1.25rem .5rem 0;border-bottom:1px solid var(--raya)}thead th{color:var(--floja);font-weight:600;font-size:.875rem}tbody th{font-weight:400}td:last-child{padding-right:0}.grupo th{padding-top:1.4rem;font-weight:700}
.rutas tbody th{width:17rem}.rutas b{display:block;font-size:.8rem;font-weight:700;color:light-dark(var(--marca),color-mix(in oklch,var(--marca),#fff 55%))}.columnas tbody th,.columnas td:nth-child(2){width:13rem}.archivos tbody th{width:20rem}.archivos td:nth-child(2){width:5rem;font-variant-numeric:tabular-nums}.tecnologias tbody th{width:14rem}.tecnologias td:nth-child(2){width:6rem;font-variant-numeric:tabular-nums}
@container (width<37rem){table,tbody,tr,th,td{display:block;width:auto!important}thead{display:none}tr{padding:.6rem 0;border-bottom:1px solid var(--raya)}th,td{border:0;padding:.15rem 0}td:not(:empty)::before{color:var(--floja)}td:nth-child(2)::before{content:var(--l2) ": "}td:nth-child(3)::before{content:var(--l3) ": "}td:nth-child(4)::before{content:var(--l4) ": "}}
figure{margin:1.5rem 0 2rem}figcaption{color:var(--floja);font-size:.95rem;margin-top:.6rem;max-width:68ch}figure img{display:block;max-width:100%;height:auto;border-radius:8px}
.ancha{width:min(100vw - 2.5rem,104rem);margin-inline:50%;translate:-50%}.ancha figcaption{width:min(72rem,100%);max-width:none;margin-inline:auto}.plano{overflow-x:auto}${PLANOS}
.color{display:inline-block;width:.85em;height:.85em;margin:0 .35em 0 .1em;vertical-align:-.05em;border-radius:3px;border:1px solid var(--c);background:color-mix(in oklab,var(--c) 35%,var(--fondo))}
.pantallas{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,13rem),1fr));gap:2.5rem 1.75rem;margin-top:1.5rem}.pantallas figure{margin:0}.pantallas img{width:100%;box-shadow:0 0 0 1px var(--raya)}.movil .pantallas img{aspect-ratio:390/844;object-fit:cover;object-position:top;border-radius:14px}.pantallas b{display:block;color:var(--tinta);font-size:1.0625rem}
.falta{border:1px solid var(--raya);border-radius:12px;padding:1.5rem 1.75rem}.falta h2{font-size:1.5rem}.falta ul{margin:.75rem 0 0;padding-left:1.2rem}footer{margin-top:4rem;color:var(--floja);font-size:.95rem}
@media print{
  .falta{display:none}main{width:auto;padding:0}.que{font-size:13pt}section{margin-top:0;break-before:page}#hace{break-before:auto;break-inside:avoid;margin-top:12mm}h2{font-size:22pt}h3{font-size:14.5pt;margin:8mm 0 1.5mm}h4{font-size:11pt;margin:5mm 0 .5mm}main p{margin:1mm 0 2.5mm}
  table{font-size:9pt;line-height:1.35}th,td{padding:1.3mm 4mm 1.3mm 0}thead th{font-size:8.5pt}tr,figure,.hace li,pre{break-inside:avoid}h2,h3,h4,h4+p,p:has(+pre),.grupo{break-after:avoid}.grupo th{padding-top:3.5mm}.cuadro{margin:1.5mm 0 4mm;container-type:normal}.rutas tbody th{width:56mm}.columnas tbody th{width:48mm}.columnas td:nth-child(2){width:42mm}.archivos tbody th{width:62mm}.archivos td:nth-child(2){width:14mm}.tecnologias tbody th{width:44mm}.tecnologias td:nth-child(2){width:19mm}
  .ancha{width:auto;margin-inline:0;translate:none}.ancha figcaption{font-size:9pt}.planos{max-height:228mm;width:auto;margin-inline:auto}.ancha .planos{max-height:196mm}.plano{overflow:visible}figure{margin:3mm 0 5mm}
  .pantallas{grid-template-columns:repeat(4,1fr);gap:6mm 5mm}.pantallas figcaption{font-size:8.5pt;line-height:1.35}.pantallas b{font-size:9.5pt}.pantallas img{box-shadow:none;border:1px solid var(--raya)}pre{border:1px solid var(--raya);background:none;padding:2mm 3mm}
}`;
/** Una tabla. Una fila que es solo un texto pone nombre a las que van debajo. */
const cuadro = (clase, cab, filas) => `<div class="cuadro ${clase}"><table style="${cab.map((c, i) => `--l${i + 1}:'${c}'`).join(';')}"><thead><tr>${cab.map((c) => `<th scope="col">${c}</th>`).join('')}</tr></thead><tbody>${filas.map((f) => typeof f === 'string' ? `<tr class="grupo"><th scope="colgroup" colspan="${cab.length}">${f}</th></tr>` : `<tr>${f.map((x, i) => (i ? `<td>${x}</td>` : `<th scope="row">${x}</th>`)).join('')}</tr>`).join('')}</tbody></table></div>`;
const porCarpetas = (l, fila) => [...Map.groupBy(l, (x) => dirname(x.archivo))].flatMap(([d, suyos]) => [d === '.' ? 'Carpeta principal' : mono(d), ...suyos.map(fila)]);
const mono = (t) => `<code>${seguro(t)}</code>`, muestra = (n) => `<i class="color" data-color="${n}"></i>`, mayuscula = (t) => t.charAt(0).toUpperCase() + t.slice(1);

/** Lo que hay en la página, en Markdown: para retocarlo o ponerlo de README. Se ejecuta dentro de ella. */
const enMarkdown = () => {
  const dentro = (n) => [...n.childNodes].map((x) => (x.nodeType === 3 ? x.data.replace(/\s+/g, ' ') : x.localName === 'code' ? `\`${x.textContent}\`` : x.localName === 'b' ? `**${dentro(x).trim()}** ` : x.localName === 'br' ? ' ' : dentro(x))).join('');
  const bloque = (n) => {
    const t = n.localName;
    if (/^h[1-4]$/.test(t)) return [`${'#'.repeat(t[1])} ${dentro(n).trim()}`];
    if (t === 'p' || t === 'figcaption' || t === 'footer') return [dentro(n).trim()];
    if (n.className === 'indice' || t === 'style') return [];
    if (t === 'ul' || t === 'ol') return [[...n.children].map((x) => `- ${dentro(x).trim()}`).join('\n')];
    if (t === 'pre') return [`\`\`\`\n${n.textContent.trim()}\n\`\`\``];
    if (t === 'table') { const f = [...n.rows].map((r) => `| ${[...r.cells].map((c) => dentro(c).trim().replaceAll('|', '\\|')).join(' | ')} |`); return [[f[0], `|${' --- |'.repeat(n.rows[0].cells.length)}`, ...f.slice(1)].join('\n')]; }
    if (t === 'figure') { const i = n.querySelector('img'), c = n.querySelector('figcaption'); return [`![${i?.alt ?? n.querySelector('svg').getAttribute('aria-label')}](${n.dataset.png ?? i.getAttribute('src')})`, ...(c ? [dentro(c).trim()] : [])]; }
    return [...n.children].flatMap(bloque);
  };
  return `${[...document.querySelectorAll('.tapa h1, .tapa p, main')].flatMap(bloque).filter(Boolean).join('\n\n')}\n`;
};

/** Pinta la memoria de esa carpeta (sale entera de memoria.json) en una página, en un PDF para entregar y en Markdown para retocarla. */
export async function pintaMemoria(destino) {
  const m = json(join(destino, 'memoria.json')), titulo = m.nombre.replace(/[\\/:*?"<>|\s]+/g, ' ').trim(), html = join(destino, 'index.html'), pdf = join(destino, `Memoria de ${titulo}.pdf`), md = join(destino, `Memoria de ${titulo}.md`);
  const varias = m.partes.length > 1, con = (k) => m.partes.filter((p) => p[k]?.length), de = (p) => (varias ? `<h3>${seguro(p.tipo)} <small>${seguro(p.nombre)}</small></h3>` : '');
  let planos = 0;
  const plano = (l, color, clase = '', dice = '') => `<figure class="plano ${clase}" data-png="base-de-datos-${++planos}.png">${dibuja(l, color)}${dice && `<figcaption>${dice}</figcaption>`}</figure>`;
  const DATOS = (p) => {
    const area = new Map(p.areas.flatMap((a, i) => a.tablas.map((t) => [t, i + 1]))), color = (t) => (p.areas.length > 1 ? area.get(t.nombre) ?? 0 : 0), claves = (t) => ({ ...t, columnas: t.columnas.filter((c) => c.clave || c.ajena) }), relaciones = p.tablas.flatMap((t) => t.columnas.filter((c) => c.ajena)).length;
    const TABLA = (t) => `<h4>${mono(t.nombre)}</h4><p>${seguro(t.que)}</p>${cuadro('columnas', ['Columna', 'Tipo', 'Qué es'], t.columnas.map((c) => [mono(c.nombre), `${mono(c.tipo)}${c.clave ? ' <small>clave</small>' : ''}${c.nula ? ' <small>puede faltar</small>' : ''}${c.unica && !c.clave ? ' <small>no se repite</small>' : ''}`, `${seguro(mayuscula(c.que))}${c.ajena ? ` <small>→ ${mono(`${c.ajena.tabla}.${c.ajena.columna}`)}</small>` : ''}`]))}`;
    return `${de(p)}<p>${cuantos(p.tablas.length, 'tabla', 'tablas')}${relaciones ? ` y ${cuantos(relaciones, 'relación', 'relaciones')}` : ''}, sacadas de las clases que las definen en el código.</p>
${p.areas.length > 1 ? plano(p.tablas.map(claves), color, 'ancha', `Todas las tablas, solo con sus claves. La punta con tres líneas marca el lado donde puede haber muchos; la línea discontinua, que puede faltar. Cada color es un grupo:${p.areas.map((a, i) => ` ${muestra(i + 1)}${seguro(a.nombre)}`).join(',')}.`) : ''}
${p.areas.map((a) => { const l = p.tablas.filter((t) => a.tablas.includes(t.nombre)), fuera = [...new Set(l.flatMap((t) => t.columnas.flatMap((c) => (c.ajena && !a.tablas.includes(c.ajena.tabla) ? [c.ajena.tabla] : []))))].flatMap((n) => p.tablas.filter((t) => t.nombre === n)).map((t) => ({ ...t, columnas: t.columnas.filter((c) => c.clave) })); return `${a.nombre ? `<h3>${muestra(p.areas.indexOf(a) + 1)}${seguro(a.nombre)}</h3>` : ''}${plano([...l, ...fuera], (t) => (fuera.includes(t) ? 0 : color(t)))}${l.map(TABLA).join('\n')}`; }).join('\n')}`;
  };
  const API = (p) => p.api.map((g) => `<h3>${seguro(mayuscula(g.titulo))} <small>${mono(g.archivo)}</small></h3>${cuadro('rutas', ['Petición', 'Qué hace', 'Recibe', 'Devuelve'], g.llamadas.map((x) => [`${x.metodo ? `<b>${x.metodo}</b> ` : ''}${mono(x.ruta)}`, `${seguro(mayuscula(x.que))}${x.entra === 'cualquiera' ? '' : ` <small>${x.entra === 'con sesión' ? 'Hay que haber entrado.' : `Solo ${mono(x.entra)}.`}</small>`}`, seguro(x.recibe), seguro(mayuscula(x.devuelve))]))}`).join('\n');
  const CODIGO = (p) => `${de(p)}${cuadro('archivos', ['Archivo', 'Líneas', 'Qué hace'], porCarpetas(p.codigo, (x) => [mono(basename(x.archivo)), x.lineas, seguro(mayuscula(x.que))]))}`;
  const PRUEBAS = (p) => { const n = p.pruebas.reduce((s, x) => s + (x.nombres?.length ?? 0), 0), mal = p.pruebas.reduce((s, x) => s + (x.mal ?? 0), 0); return `${de(p)}<p>${n ? `${cuantos(n, 'prueba automática', 'pruebas automáticas')}, pasadas el ${dia}: ${mal ? `${mal} no pasan` : 'pasan todas'}.` : `Hay ${cuantos(p.pruebas.length, 'archivo', 'archivos')} de pruebas.`}</p>${cuadro('archivos', ['Archivo', 'Pruebas', 'Qué comprueba'], porCarpetas(p.pruebas, (x) => [mono(basename(x.archivo)), x.nombres ? `${x.nombres.length}${x.mal ? ` (${x.mal} mal)` : ''}` : '', seguro(x.que ?? '')]))}`; };
  const dia = new Date(m.fecha).toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' });
  const l = [
    ['hace', 'Qué se puede hacer', `<ul class="hace">${m.hace.map((x) => `<li>${seguro(mayuscula(x))}</li>`).join('')}</ul>`],
    ['hecho', 'Cómo está hecho', `${m.dibujos.map((f) => `<figure><img src="${encodeURIComponent(f)}" alt="Diagrama que ya estaba en la carpeta docs del proyecto"></figure>`).join('')}${m.partes.map((p) => `<h3>${seguro(p.tipo)}${varias ? ` <small>${seguro(p.nombre)}</small>` : ''}</h3><p>${seguro(p.que)}</p>${p.tecnologias.length ? cuadro('tecnologias', ['Tecnología', 'Versión', 'Para qué'], p.tecnologias.map((x) => [seguro(x.titulo), seguro(x.version), seguro(x.para)])) : ''}`).join('\n')}`],
    con('tablas').length && ['datos', 'La base de datos', con('tablas').map(DATOS).join('\n')],
    con('api').length && ['api', 'Lo que contesta el servidor', con('api').map(API).join('\n')],
    con('pantallas').length && ['pantallas', 'Las pantallas', con('pantallas').map((p) => `${de(p)}<div class="pantallas">${p.pantallas.map((x) => `<figure><img src="${encodeURIComponent(x.foto)}" alt="Pantalla ${seguro(x.nombre)}"><figcaption><b>${seguro(x.nombre)}</b>${seguro(x.que)}</figcaption></figure>`).join('')}</div>`).join('\n')],
    ['codigo', 'El código', con('codigo').map(CODIGO).join('\n')],
    con('pruebas').length && ['pruebas', 'Las pruebas', con('pruebas').map(PRUEBAS).join('\n')],
    ['marcha', 'Ponerlo en marcha', m.partes.map((p) => `${de(p)}${p.marcha.map(([dice, orden]) => `<p>${seguro(dice)}</p><pre><code>${seguro(orden)}</code></pre>`).join('')}`).join('\n')],
  ].filter(Boolean);
  await writeFile(html, `<!DOCTYPE html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light dark"><title>${seguro(m.nombre)}: memoria técnica</title><style>${ESTILO}</style></head>
<body style="--marca:${m.marca}"${m.movil ? ' class="movil"' : ''}><header class="tapa"><div><h1>${seguro(m.nombre)}</h1><p>Memoria técnica</p>${m.portada ? `<img src="${m.portada}" alt="${seguro(m.nombre)} al abrirlo">` : ''}</div></header>
<main><p class="que">${seguro(m.que)}</p><nav aria-label="Índice"><ol class="indice">${l.map(([id, t], i) => `<li><a href="#${id}"><span>${i + 1}</span><span>${t}</span></a></li>`).join('')}</ol></nav>
${l.map(([id, t, dentro], i) => `<section id="${id}"><h2><span>${i + 1}</span> ${t}</h2>${dentro}</section>`).join('\n')}
<section class="falta"><h2>Lo que solo puedes escribir tú</h2><p>Esto no está en el código, así que aquí no sale. Añádelo en el archivo .md antes de entregarla:</p><ul><li>Los objetivos y lo que os pedían</li><li>Quién ha hecho cada parte</li><li>Los problemas que han salido y por qué lo habéis resuelto así</li><li>Las conclusiones y lo que mejoraríais</li></ul></section>
<footer>Escrita por una IA a partir del código, el ${dia}. Repásala antes de entregarla.</footer></main></body></html>`);
  const nav = await chromium.launch();
  try {
    const p = await nav.newPage({ colorScheme: 'light', deviceScaleFactor: 2, viewport: { width: 1800, height: 1000 } });
    await p.goto(pathToFileURL(html).href);
    await imprime(p, pdf);
    await writeFile(md, await p.evaluate(enMarkdown));
    await p.addStyleTag({ content: '.planos{max-width:none!important;background:#fff}.plano{overflow:visible!important;width:max-content!important;translate:none!important;margin:0!important}' });
    for (const [i, f] of (await p.locator('.plano svg').all()).entries()) await f.screenshot({ path: join(destino, `base-de-datos-${i + 1}.png`) });
  } finally { await nav.close(); }
  return { html, pdf, md };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  let carpeta = process.argv.slice(2).find((x) => !x.startsWith('--'));
  if (!carpeta) { console.log('Falta la carpeta del proyecto.'); process.exit(1); }
  carpeta = enteroDe(resolve(carpeta)); // de un trabajo en grupo se cuenta todo, no solo la app
  await enciende();
  const t0 = Date.now(), { html, pdf, md } = await memoria({ carpeta, recuerda: join(AQUI, 'memorias', `${nombreDe(carpeta)}.jsonl`), destino: join(AQUI, 'memorias', `${nombreDe(carpeta)}-${new Date().toLocaleString('sv-SE').replace(/[ :]/g, '-').slice(0, 16)}`) });
  console.log(`\nHecha en ${((Date.now() - t0) / 60000).toFixed(1)} minutos\n${html}\n${pdf}\n${md}`);
  if (process.argv.includes('--abre')) spawn('explorer.exe', [html]);
}
