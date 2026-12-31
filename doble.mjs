// El Doble: hace un servidor de mentira leyendo el código de una app (y el de su servidor, si está), para usarla y probarla sin el de verdad.
// node doble.mjs CARPETA_DE_LA_APP [CARPETA_DEL_SERVIDOR]     lo hace la primera vez y abre la app con él. Con --otra-vez, lo vuelve a hacer
import { execFile } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdir, mkdtemp, readFile, rm, unlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { abreFuera, tira } from './ajustes.mjs';
import { codigo, nombreDe, PRUEBA } from './codigo.mjs';
import { urlDe } from './direcciones.mjs';
import { pintaDoble } from './informe.mjs';
import { esApp } from './manos-android.mjs';
import { sirve, web } from './manos-web.mjs';
import { motor } from './motor.mjs';
import { enciende, pregunta } from './testarudo.mjs';

const AQUI = dirname(fileURLToPath(import.meta.url)), PUERTO = 5350, VECES = 3;
const LLAMA = /\bfetch\s*\(|\baxios\b|\bHttpClient\b|XMLHttpRequest|\bretrofit2\.http\b|\bokhttp3\.Request\b|\bHttpURLConnection\b|\bandroid\.volley\b/, TIPOS = /(^|\/)(models?|types?|interfaces?|environments?|api|services?|interceptors?|modelos?|datos)\//;
const DE_LA_APP = /\.(tsx?|jsx?|mjs|java|kts?|gradle)$/, MODELOS = (a) => /\.(tsx?|java|kt)$/.test(a) && !PRUEBA.test(a) && /(^|\/)(models?|types?|interfaces?|modelos?)\//.test(a);
export const frase = (description) => ({ type: 'string', description }), objeto = (properties) => ({ type: 'object', additionalProperties: false, required: Object.keys(properties), properties }), lista = (items, mas = {}) => ({ type: 'array', items, ...mas });
/** El texto de esos archivos, uno detrás de otro, hasta donde quepa. */
export const junta = (cod, archivos, tope = 90000) => { let t = ''; for (const a of archivos) { const x = `=== ${a}\n${cod.abre(join(cod.raiz, a))[0].trim()}\n\n`; if (t.length + x.length <= tope) t += x; } return t; };
/** El código que haya escrito: lo de dentro de ``` si lo ha puesto así. */
const soloCodigo = (t) => (/```\w*\n([^]*?)```/.exec(t)?.[1] ?? t).trim().replace(/^(export\s+default|module\.exports\s*=|(export\s+)?const\s+\w+\s*=)\s*/, '').replace(/;\s*$/, '');
const COMO = { GET: 'pide', POST: 'manda', PUT: 'cambia', PATCH: 'cambia', DELETE: 'borra' };

/** Qué le pide la app al servidor. Cada llamada tiene que estar escrita en el código. */
export async function llamadas(cod, pide = pregunta) {
  const todos = cod.archivos().filter((a) => DE_LA_APP.test(a) && !PRUEBA.test(a)), lee = (a) => cod.abre(join(cod.raiz, a))[0], piden = todos.filter((a) => LLAMA.test(lee(a)));
  const usan = piden.filter((a) => /\.(java|kt)$/.test(a)).flatMap((a) => { const n = new RegExp(`\\b${basename(a).replace(/\.\w+$/, '')}\\b`); return todos.filter((b) => !piden.includes(b) && n.test(lee(b))); }); // con Retrofit, la interfaz solo dice la ruta: lo que se manda lo arma quien la usa
  const texto = junta(cod, [...new Set([...todos.filter((a) => /environment|config|gradle/i.test(a)), ...piden, ...usan, ...todos.filter((a) => TIPOS.test(a))])]);
  if (!piden.length) throw new Error('Esa app no le pide nada a ningún servidor');
  const r = await pide(`Este es el código con el que una app habla con su servidor:\n\n${texto}\nHaz la lista de TODAS las peticiones que la app le hace a su propio servidor, una por cada método y ruta distintos. Las de otros sitios (mapas, traductores) no cuentan. No te dejes ninguna: repasa los archivos uno a uno.`, [], objeto({
    bases: lista(frase('Dirección del servidor copiada tal cual del código, hasta donde empiezan las rutas: https://algo.com/api. Si hay una para desarrollo y otra para producción, las dos'), { minItems: 1 }),
    llamadas: lista(objeto({ metodo: { type: 'string', enum: Object.keys(COMO) }, ruta: frase('/pedidos/{id}: sin la dirección del servidor ni lo que va detrás de ?'), manda: frase('Los campos que manda, en la dirección o en el cuerpo, con su tipo. Si no manda nada, vacío'), tipo: frase('El tipo que la app espera de vuelta, como está escrito: Pagina<Producto>. Si no lo dice o no espera nada, unknown'), archivo: { type: 'string', enum: piden }, grupo: frase('De qué va, en una palabra y en minúsculas: productos, pedidos, sesión. Las que comparten datos, en el mismo') }), { minItems: 1 }),
  }), { tope: 12000 });
  const todo = todos.map(lee).join('\n'), bases = [...new Set(r.bases)].filter((b) => todo.includes(b) && urlDe(b)).map((b) => b.replace(/\/$/, ''));
  if (!bases.length) throw new Error(`No encuentro en el código la dirección del servidor (${r.bases.join(', ')})`);
  const prefijo = new URL(bases[0]).pathname.replace(/\/$/, ''), limpia = (r) => { const x = `/${r.replace(/^https?:\/\/[^/]+/, '').replace(/\?.*$/, '').replace(/\$\{[^}]*?(\w+)\}|:(\w+)/g, (_, a, b) => `{${a ?? b}}`).replace(/^\/+/, '')}`; return prefijo && x.startsWith(`${prefijo}/`) ? x.slice(prefijo.length) : x; };
  return { bases, usan, llamadas: [...new Map(r.llamadas.map((l) => { const ruta = limpia(l.ruta); return [`${l.metodo} ${ruta.replace(/\{\w+\}/g, '{}')}`, { ...l, ruta, clave: `${l.metodo} ${ruta}` }]; })).values()] };
}

/** De todos los archivos del servidor, los que hay que leer para cada cosa. */
async function reparte(servidor, grupos, pide) {
  const archivos = servidor.archivos().filter((a) => !PRUEBA.test(a) && !/\.(css|scss|svg|md|html|twig)$|(^|\/)([Mm]igrations|tests?|docs?|public)\//.test(a));
  const de = (que, n) => ({ ...lista({ type: 'string', enum: archivos }, { maxItems: n }), description: que });
  const r = await pide(`Estos son los archivos del servidor de una app:\n${archivos.map((a) => `${a} (${servidor.abre(join(servidor.raiz, a))[0].split('\n').length} líneas)`).join('\n')}\n\nLa app le hace estas peticiones, por grupos:\n${Object.entries(grupos).map(([g, l]) => `${g}: ${l.map((x) => x.clave).join(', ')}`).join('\n')}\n\nVoy a hacer otro servidor que conteste igual. Dime qué archivos hay que leer: solo los que de verdad deciden lo que se contesta.`, [], objeto({
    ejemplos: de('Los que traen datos de ejemplo o de prueba para llenar el servidor (fixtures, seeds, un .sql). Si no hay ninguno, vacío', 4),
    tablas: de('Los que dicen qué se guarda de cada cosa que pide la app (entidades, tablas)', 24),
    comunes: de('Los que usan todos los grupos: cómo son los errores, las páginas, quién puede entrar', 5),
    grupos: objeto(Object.fromEntries(Object.keys(grupos).map((g) => [g, de(`Los que contestan a las peticiones de ${g} y dan forma a lo que devuelven`, 7)]))),
  }));
  // El que nombran varios grupos (la clase que hace los errores y las páginas) hace falta seguro, lo haya elegido o no
  const lee = (a) => servidor.abre(join(servidor.raiz, a))[0], cuantos = (a) => { const n = new RegExp(`\\b${basename(a).replace(/\.\w+$/, '')}\\b`); return Object.values(r.grupos).filter((l) => l.some((x) => x !== a && n.test(lee(x)))).length; };
  const usados = archivos.filter((a) => /\.(php|[jt]sx?|mjs|java|kt|py|cs|rb|go)$/.test(a) && ![...r.tablas, ...r.ejemplos].includes(a)).map((a) => [cuantos(a), a]).filter(([n]) => n > 1).sort((a, b) => b[0] - a[0]).slice(0, 4);
  return { ...r, comunes: [...new Set([...usados.map(([, a]) => a), ...r.comunes])] };
}

const UTIL = `Tienes estas ayudas, que ya existen: datos (las listas de arriba; se pueden cambiar), id('pedidos') da el siguiente número de esa lista, responde(codigo, json) para contestar con otro código que no sea 200 (json es el cuerpo entero: un error va con la misma forma y los mismos campos que le da el servidor de verdad, no solo su mensaje), token(usuario) da su ficha de sesión, ahora() da la fecha y hora de este momento en ISO, hace(dias) la de hace esos días (con un número negativo, la de dentro de esos días).
Cada función recibe { params, query, body, yo }: params son los trozos entre llaves de la ruta y query lo que va detrás de ? (los dos, siempre textos); body es lo que manda la app, ya leído, y si manda un archivo es { url, nombre }; yo es el usuario de la sesión, o undefined si no ha entrado.
Lo que sale de otros datos (un total, cuántos hay, si algo está devuelto o retrasado) calcúlalo cada vez que contestes, con la misma regla que el servidor de verdad, y no lo apuntes en ningún sitio: las demás funciones no se enterarían.`;

/** Lo que guarda el servidor: un objeto de JavaScript con sus listas, y con qué usuario se entra. */
async function inventa(que, app, servidor, archivos, pide) {
  let mal = '', dice;
  for (let vez = 0; vez < VECES; vez++) {
    dice = soloCodigo(await pide(`Voy a hacer un servidor de mentira para usar una app sin el de verdad. La app le pide esto:\n${que.map((l) => `- ${l.clave} → ${l.tipo}`).join('\n')}\n\nLos tipos de la app:\n${app}\n${servidor ? `Lo que guarda el servidor de verdad y sus datos de ejemplo:\n${junta(servidor, [...new Set([...archivos.ejemplos, ...archivos.tablas])], 70000)}\n` : ''}Escribe lo que tiene guardado: un objeto de JavaScript con una lista por cada cosa ({ usuarios: [...], productos: [...] }), y nada más. Solo el objeto, sin funciones ni explicaciones.
- Cada elemento lleva su id y los campos con los nombres que espera la app. Para lo que esté en otra lista guarda su id (usuario_id: 1).
- Lo que sale de otros datos no se guarda, porque se quedaría viejo al cambiarlos: un total, cuántos pedidos tiene alguien, un estado que depende de unas fechas. Eso se calcula luego, al contestar.
- ${servidor ? 'Si el servidor trae datos de ejemplo, usa esos mismos: los nombres, los precios y todo lo demás. ' : ''}Tiene que haber bastante para que ninguna pantalla salga vacía: de 12 a 16 en la lista principal, variados y con algún caso raro (uno agotado, uno sin foto), y de 2 a 5 en las demás.
- El primero de la lista de usuarios es el de prueba: uno de los que esta app deja entrar. Tiene de todo: algo de cada cosa que la app enseña de un usuario, en distintos estados. Las contraseñas van sin cifrar.
- Todo en castellano y creíble. Para las fechas usa hace(dias), que ya existe y da la fecha en ISO de hace esos días: hace(3), y hace(-2) es dentro de dos días.${mal && `\n\nEsto habías escrito:\n${dice}\n\nNo vale: ${mal}`}`, [], undefined, { tope: 16000 }));
    try {
      const { datos } = motor({ bases: ['http://x'], datos: dice, grupos: [] }).monta(), listas = Object.keys(datos).filter((k) => Array.isArray(datos[k]) && datos[k].length);
      if (!listas.length) throw new Error('no hay ninguna lista');
      const r = await pide(`En un servidor de mentira hay guardado esto:\n${resume(datos)}\n\nCon el primer usuario se prueba la app. ¿En qué lista están los usuarios, y qué hay que escribir para entrar?`, [], objeto({ usuarios: { type: 'string', enum: listas }, usuario: frase('Lo que se escribe en la primera casilla, copiado de los datos: su correo o su nombre de usuario'), clave: frase('Su contraseña, copiada de los datos'), ve: objeto(Object.fromEntries(listas.map((k) => [k, { type: 'string', enum: ['cualquiera', 'solo su dueño'], description: 'quién puede ver cada una' }]))) }));
      return { datos: dice, usuarios: r.usuarios, suyos: listas.filter((k) => k !== r.usuarios && r.ve[k] === 'solo su dueño'), entra: { usuario: r.usuario, clave: r.clave } };
    } catch (e) { mal = e.message; }
  }
  throw new Error(`No ha sabido inventar los datos: ${mal}`);
}
const resume = (datos) => Object.entries(datos).map(([k, l]) => (Array.isArray(l) ? `${k}: ${l.length}, como estos:\n${l.slice(0, 2).map((x) => `  ${JSON.stringify(x)}`).join('\n')}` : `${k}: ${JSON.stringify(l).slice(0, 400)}`)).join('\n');

/** Qué hay mal en un grupo de respuestas: las llama con ejemplos y mira si encajan con lo que espera la app. */
async function revisa(doble, g, ejemplos, tipos) {
  const ajeno = motor({ ...doble, ajeno: true }), fuera = motor(doble), hechos = []; // el mismo con todo de otra persona, y el mismo sin haber entrado
  let m; try { m = motor(doble); const { rutas } = m.monta(), faltan = g.llamadas.filter((l) => !rutas.some((r) => r.metodo === l.metodo && r.forma.test(l.ruta.replace(/\{\w+\}/g, '1')))); if (faltan.length) return { mal: faltan.map((l) => `falta ${l.clave}`), quejas: [], hechos }; } catch (e) { return { mal: [`no se puede ejecutar: ${e.message}`], quejas: [], hechos }; }
  const { datos } = m.monta(), prefijo = new URL(doble.bases[0]).pathname.replace(/\/$/, ''), cabeceras = { authorization: `Bearer ${m.ficha(datos[doble.usuarios]?.[0] ?? { id: 1 })}` }, mal = [], bien = [];
  for (const e of ejemplos) {
    const [metodo] = e.llamada.split(' '), l = g.llamadas.find((x) => x.clave === e.llamada);
    let body; try { body = JSON.parse(e.cuerpo || '{}'); } catch { body = {}; }
    const ruta = e.ruta.replace(/^https?:\/\/[^/]+/, ''), url = new URL(ruta.startsWith(`${prefijo}/`) ? ruta : prefijo + ruta, doble.bases[0]), r = m.contesta('', metodo, url, cabeceras, body);
    if (!r.error) hechos.push({ llamada: e.llamada, ruta: (url.pathname + url.search).slice(prefijo.length), manda: body, codigo: r.responde, json: r.json, sesion: fuera.contesta('', metodo, url, {}, body).responde === 401 });
    if (r.error || r.responde >= 400) mal.push(`${metodo} ${e.ruta}${e.cuerpo ? ` con ${e.cuerpo}` : ''} → ${r.error ? `se rompe: ${r.error}` : `contesta ${r.responde} ${JSON.stringify(r.json).slice(0, 300)}, y tendría que ir bien`}`);
    else if (r.json !== undefined) bien.push([l, JSON.parse(JSON.stringify(r.json))]);
    const sin = (x) => (JSON.stringify(x.json) ?? '').replace(/"usuario_id":[^,}]*/g, ''), t = sin(r);
    if (metodo === 'GET' && !r.error && /"id":/.test(t) && doble.suyos?.some((k) => url.pathname.split('/').includes(k)) && t === sin(ajeno.contesta('', metodo, url, cabeceras, body))) mal.push(`${metodo} ${e.ruta}: a otro usuario le enseña lo mismo que al primero, y cada uno solo puede ver lo suyo (mira usuario_id)`);
  }
  // Y cuando algo no va bien: si contesta con un 200, la app se cree que ha ido bien
  for (const l of g.llamadas) for (const [cuando, toca, c] of [['con un número que no existe', l.ruta.includes('{') && l.metodo !== 'DELETE', cabeceras], ['sin haber entrado', l.metodo === 'GET' && doble.suyos?.some((k) => l.ruta.split('/').includes(k)), {}]]) if (toca) {
    const r = m.contesta('', l.metodo, new URL(prefijo + l.ruta.replace(/\{\w+\}/g, '987654321'), doble.bases[0]), c, {});
    if (r.error || r.responde < 400 || typeof r.json === 'string') mal.push(`${l.clave} ${cuando} ${r.error ? `se rompe: ${r.error}` : `contesta ${r.responde} ${`${JSON.stringify(r.json)}`.slice(0, 300)}`}, y tendría que contestar el mismo error que el servidor de verdad: responde(codigo, { ... })`);
  }
  return { mal, quejas: await tipos(bien), hechos };
}

/** De lo que la app no espera, lo que el servidor de verdad contesta igual: ahí no se equivoca el doble, es que los dos no se entienden. */
async function choca(suyo, base, quejas, pide) {
  const r = await pide(`${base}\nHe hecho el servidor de mentira y a la app no le encaja lo que contesta:\n${quejas.map((q, i) => `${i + 1}. ${q}`).join('\n')}\n\nPuede ser un error del de mentira, o que la app y el servidor de verdad no se entiendan. Mira en el código del servidor de verdad qué mandaría él en ese mismo caso, y compáralo con lo que espera la app.`, [], objeto({ quejas: lista(objeto({ numero: { type: 'integer' }, linea: frase('La línea del servidor de verdad que decide ese campo, copiada tal cual'), manda: frase('Qué mandaría el servidor de verdad en ese dato: su valor'), entonces: { type: 'string', enum: ['a la app le vale', 'falla igual'], description: 'si lo que manda el servidor de verdad es del tipo que espera la app' }, que: frase('Si falla igual, para quien ha hecho los dos: qué espera la app, qué le manda el servidor de verdad y cuándo. Dos frases cortas, sin copiar código ni nombrar el de mentira') }), { minItems: quejas.length }) }));
  return r.quejas.flatMap(({ numero, linea, entonces, que }) => {
    const l = linea.trim(), [a, n] = (l.length > 8 && suyo.archivos().map((x) => [x, suyo.abre(join(suyo.raiz, x))[0].split('\n').findIndex((y) => y.includes(l)) + 1]).find(([, i]) => i)) || [];
    return entonces === 'falla igual' && a && quejas[numero - 1] ? [{ queja: quejas[numero - 1], que, donde: `${a}:${n}` }] : [];
  });
}

/** Comprueba con el TypeScript de la propia app que cada respuesta es del tipo que espera. Devuelve lo que no encaja. */
export function comprobador(cod) {
  const tsc = join(cod.raiz, 'node_modules', 'typescript', 'bin', 'tsc'), fuentes = cod.archivos().filter((a) => /\.tsx?$/.test(a) && !PRUEBA.test(a)).map((a) => [a, cod.abre(join(cod.raiz, a))[0]]);
  const donde = (n) => fuentes.find(([, t]) => new RegExp(`export\\s+(declare\\s+)?(interface|type|class|enum)\\s+${n}\\b`).test(t))?.[0];
  return async (respuestas) => {
    const suyas = respuestas.map(([l, j]) => [l, Array.isArray(j) ? j.slice(0, 4) : j, [...new Set(l.tipo.match(/[A-Z]\w+/g) ?? [])].filter((n) => !['Array', 'Record', 'Partial', 'Promise', 'Observable', 'Date'].includes(n))]).filter(([l, , n]) => l.tipo !== 'unknown' && l.tipo !== 'void' && n.every(donde));
    if (!suyas.length || !existsSync(tsc)) return [];
    const d = await mkdtemp(join(tmpdir(), 'doble-')), nombres = [...new Set(suyas.flatMap(([, , n]) => n))];
    await writeFile(join(d, 'tipos.ts'), `${nombres.map((n) => `import type { ${n} } from ${JSON.stringify(join(cod.raiz, donde(n)).replaceAll('\\', '/').replace(/\.tsx?$/, ''))};`).join('\n')}\ntype M<T> = T extends readonly (infer U)[] ? M<U>[] : T extends object ? { -readonly [K in keyof T]: M<T[K]> } : T;\n${suyas.map(([l, j], i) => `const j${i} = ${JSON.stringify(j ?? null)}${j == null ? '' : ' as const'}; export const r${i}: ${l.tipo} = j${i} as unknown as M<typeof j${i}>;`).join('\n')}\n`);
    const { stdout } = await promisify(execFile)(process.execPath, [tsc, '--noEmit', '--strict', '--skipLibCheck', '--target', 'es2022', '--module', 'esnext', '--moduleResolution', 'bundler', '--experimentalDecorators', '--lib', 'es2022,dom', 'tipos.ts'], { cwd: d, windowsHide: true, maxBuffer: 1e7 }).catch((e) => e).finally(() => tira(d));
    const antes = nombres.length + 1; // cada respuesta va en una línea, detrás de los import
    if (/^error TS/m.test(stdout)) throw new Error(`No puedo comprobar los tipos: ${stdout.slice(0, 300)}`);
    // TypeScript va de fuera a dentro: lo que está mal de verdad lo dice al final
    return stdout.split(/\r?\n(?=\S)/).flatMap((x) => { const m = /tipos\.ts\((\d+),\d+\): error TS\d+: ([^]*)/.exec(x), l = m && suyas[m[1] - antes - 1]?.[0]; return l ? [`${l.clave}: lo que contesta no es ${l.tipo}. ${m[2].trim().split(/\r?\n\s*/).slice(-2).join(' ').slice(0, 500)}`] : []; });
  };
}

/** La misma API en OpenAPI, que es lo que abren Postman y Swagger. */
function openapi({ nombre, bases, grupos }) {
  const paths = {}, trozo = (json) => ({ 'application/json': { example: json } });
  for (const g of grupos) for (const l of g.llamadas) {
    const e = g.ejemplos.find((x) => x.llamada === l.clave), manda = Object.entries(e?.manda ?? {}), en = (donde) => ([name, example]) => ({ name, in: donde, required: donde === 'path', schema: { type: 'string' }, example }), deRuta = l.ruta.split('/').flatMap((x, i) => (/^\{\w+\}$/.test(x) ? [[x.slice(1, -1), e?.ruta.split(/[/?]/)[i]]] : []));
    const cuerpo = manda.some(([, v]) => v?.url && v.nombre) ? { 'multipart/form-data': { schema: { type: 'object', properties: Object.fromEntries(manda.map(([k, v]) => [k, v?.url ? { type: 'string', format: 'binary' } : { type: 'string', example: v }])) } } } : trozo(e?.manda);
    (paths[l.ruta] ??= {})[l.metodo.toLowerCase()] = {
      tags: [g.titulo], parameters: [...deRuta.map(en('path')), ...[...new URL(e?.ruta ?? '/', 'http://x').searchParams].map(en('query'))], ...(manda.length && { requestBody: { content: cuerpo } }), ...(e?.sesion && { security: [{ sesion: [] }] }),
      responses: { [e?.codigo ?? 200]: { description: l.tipo === 'unknown' ? 'Bien' : l.tipo, ...(e?.json !== undefined && { content: trozo(e.json) }) } },
    };
  }
  return { openapi: '3.0.3', info: { title: nombre, version: '1.0.0', description: 'Sacada del código por el Doble, con sus respuestas de ejemplo' }, servers: [{ url: `http://127.0.0.1:${PUERTO}${new URL(bases[0]).pathname}`.replace(/\/$/, '') }], components: { securitySchemes: { sesion: { type: 'http', scheme: 'bearer' } } }, paths };
}

/** Deja en `destino` el doble y lo que se lee de él: la página de la API y el archivo para Postman. */
export async function guarda(destino, doble) {
  await mkdir(destino, { recursive: true });
  await writeFile(join(destino, 'doble.json'), JSON.stringify(doble, null, 1));
  await writeFile(join(destino, 'openapi.json'), doble.bases.reduce((t, b) => t.replaceAll(new URL(b).origin, `http://127.0.0.1:${PUERTO}`), JSON.stringify(openapi(doble), null, 1)));
  await pintaDoble(destino);
}

/** Hace el doble de una app y lo deja en `destino`\doble.json. */
export async function hazDoble({ carpeta, servidor, destino, avisa = console.log, pide = pregunta }) {
  const cod = codigo(carpeta), suyo = servidor && codigo(servidor), empieza = Date.now();
  avisa('Leo qué le pide la app al servidor');
  const { bases, usan, llamadas: que } = await llamadas(cod, pide), porGrupo = Object.groupBy(que, (l) => l.grupo.toLowerCase().normalize('NFD').replace(/[^a-z]/g, '') || 'otros');
  avisa(`   ${que.length} peticiones: ${Object.entries(porGrupo).map(([g, l]) => `${g} ${l.length}`).join(', ')}`);
  const app = junta(cod, cod.archivos().filter(MODELOS), 30000), archivos = suyo && (await reparte(suyo, porGrupo, pide));
  avisa(`Invento los datos${suyo ? ', con los de ejemplo del servidor' : ''}`);
  let nombre; try { nombre = JSON.parse(cod.abre(join(cod.raiz, 'package.json'))[0]).name; } catch { /* no tiene */ }
  const doble = { nombre: nombre ?? nombreDe(carpeta), bases, ...(await inventa(que, app, suyo, archivos, pide)), grupos: [], publico: ['public', 'static', 'www'].map((d) => servidor && join(resolve(servidor), d)).find((d) => d && existsSync(d)) }, { datos } = motor(doble).monta(), tipos = comprobador(cod);
  avisa(`   ${Object.entries(datos).filter(([, l]) => Array.isArray(l)).map(([k, l]) => `${k} ${l.length}`).join(', ')}`);
  const dudas = [], choques = [], sabidas = (t) => choques.some((c) => c.queja === t);
  for (const [nombre, suyas] of Object.entries(porGrupo)) {
    avisa(`Escribo ${nombre}: ${suyas.map((l) => l.clave).join(', ')}`);
    const g = { nombre, titulo: suyas[0].grupo.toLowerCase(), llamadas: suyas, codigo: '' }, base = `Estás haciendo un servidor de mentira para usar una app sin el de verdad. Tiene que contestar igual que el de verdad: los mismos campos, las mismas comprobaciones y los mismos mensajes de error.

Lo que hay guardado:\n${resume(datos)}\n\n${UTIL}

Lo que pide la app en esta parte:\n${suyas.map((l) => `- ${l.clave} → ${l.tipo}${l.manda && `. Manda: ${l.manda}`}`).join('\n')}

Cómo lo pide:\n${junta(cod, [...new Set([...suyas.map((l) => l.archivo), ...usan])], 25000)}\nLos tipos de la app:\n${app}
${suyo ? `Cómo contesta el servidor de verdad:\n${junta(suyo, [...new Set([...archivos.grupos[nombre], ...archivos.comunes])], 55000)}` : ''}`;
    const ponEjemplos = async (malos = '') => (await pide(`${base}\nPara probarlo, escribe un ejemplo de cada petición que tenga que ir bien con lo que hay guardado, hecha por el primer usuario de ${doble.usuarios}, que ya ha entrado. En orden: primero las que piden, luego las que crean y al final las que cambian o borran.${malos}`, [], objeto({ ejemplos: lista(objeto({ llamada: { type: 'string', enum: suyas.map((l) => l.clave) }, ruta: frase('Con números de verdad y lo que vaya detrás de ?: /productos/3 o /productos?q=mando'), cuerpo: frase('Lo que manda, en JSON y con datos correctos. Un archivo va dentro del campo con el que lo manda la app: {"imagen":{"url":"https://x/1.jpg","nombre":"1.jpg"}}. Si no manda nada, vacío') }), { minItems: suyas.length }) }))).ejemplos;
    let mal = [], ejemplos;
    for (let vez = 0; vez < VECES; vez++) {
      g.codigo = soloCodigo(await pide(`${base}\nEscribe solo código de JavaScript, sin explicaciones ni import, con esta forma exacta:

({ datos, id, token, responde, ahora, hace }) => {
  // aquí, las funciones que necesites
  return {
    'GET /cosas/{id}': ({ params, query, body, yo }) => { ... return loQueSeContesta; },
  };
}

Las claves son: ${suyas.map((l) => `'${l.clave}'`).join(', ')}. Los cambios se guardan de verdad en datos, y lo que se crea sale luego en las listas. Si hace falta haber entrado y no hay yo, contesta con el error que daría el servidor.${mal.length ? `\n\nEsto habías escrito:\n${g.codigo}\n\nLo he probado y falla:\n${mal.map((m) => `- ${m}`).join('\n')}\n\nEscríbelo entero otra vez, corregido.` : ''}`, [], undefined, { tope: 14000, piensa: vez === VECES - 1 }));
      const junto = { ...doble, grupos: [...doble.grupos, g] };
      ejemplos ??= await ponEjemplos();
      let r = await revisa(junto, g, ejemplos, tipos);
      const igual = r.mal.filter((m) => mal.includes(m));
      if (igual.length) { ejemplos = await ponEjemplos(`\n\nNo valían los que escribiste antes: el código se ha corregido y siguen fallando, así que mira bien qué manda la app y con qué nombres.\n${igual.map((m) => `- ${m}`).join('\n')}`); r = await revisa(junto, g, ejemplos, tipos); }
      g.ejemplos = r.hechos;
      const nuevas = r.quejas.filter((q) => !sabidas(q));
      if (suyo && nuevas.length) choques.push(...(await choca(suyo, base, nuevas, pide)));
      mal = [...r.mal, ...r.quejas.filter((q) => !sabidas(q))];
      if (!mal.length) break;
      avisa(`   ${vez + 1 < VECES ? 'lo corrijo' : 'queda mal'}: ${mal.map((m) => m.slice(0, 160)).join(' · ')}`);
    }
    if (mal.length) dudas.push(...mal);
    doble.grupos.push(g);
  }
  await guarda(destino, { ...doble, dudas, choques, minutos: (Date.now() - empieza) / 60000 });
  avisa(`Hecho en ${((Date.now() - empieza) / 60000).toFixed(1)} minutos${dudas.length ? `, con ${dudas.length} cosas que no he sabido arreglar` : ''}`);
  if (choques.length) avisa(`\nLa app y su servidor no se entienden en esto:\n${choques.map((c) => `- ${c.que} (${c.donde})`).join('\n')}`);
  return { ...doble, dudas, choques };
}

/** La carpeta del trabajo entero: si al lado de la app está su servidor, la que los tiene a los dos. */
export const enteroDe = (app) => (servidorDe(app) ? dirname(app) : app);
/** La carpeta del servidor de la app, si está al lado, como en los trabajos en grupo. */
export const servidorDe = (app) => ['backend', 'servidor', 'server', 'api', 'symfony'].map((d) => join(dirname(app), d)).find(existsSync);

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) (async () => { // sin esperarlo aquí: ver arranca.test.mjs
  const [app, otra] = process.argv.slice(2).filter((x) => !x.startsWith('--')).map((x) => resolve(x));
  if (!app) { console.log('Falta la carpeta de la app.'); process.exit(1); }
  const servidor = otra ?? servidorDe(app), destino = join(AQUI, 'dobles', nombreDe(app)), hoja = join(destino, 'doble.json'), copia = join(destino, 'app');
  if (!existsSync(hoja) || process.argv.includes('--otra-vez')) { await enciende(); await hazDoble({ carpeta: app, servidor, destino }); }
  if (process.argv.includes('--solo')) process.exit();
  const doble = JSON.parse(await readFile(hoja, 'utf8'));
  const local = doble.bases.map((b) => new URL(b)).find((u) => /^(10\.0\.2\.2|localhost|127\.0\.0\.1)$/.test(u.hostname)), entrar = `Para entrar: ${doble.entra.usuario} / ${doble.entra.clave}`;
  if (esApp(app)) { // la abre Android Studio
    const puerto = Number(local?.port) || PUERTO;
    await sirve(destino, { doble, puerto }).catch((e) => { console.log(e.code === 'EADDRINUSE' ? `Ya hay algo contestando en el puerto ${puerto}: ¿está encendido el servidor de verdad?` : e.message); process.exit(1); });
    console.log(`El doble ya contesta en http://127.0.0.1:${puerto}. ${local ? 'Tu app ya llama a este PC, así que no hay que cambiar nada: ábrela en el emulador con Run.' : `Para usarlo en el emulador, pon en tu app http://10.0.2.2:${puerto}${new URL(doble.bases[0]).pathname} como dirección del servidor y dale a Run.`} ${entrar}.`);
  } else {
    console.log('Preparo la app');
    await unlink(join(copia, 'node_modules')).catch(() => {}); // si una vez se cortó a medias, el enlace a los módulos de verdad sigue ahí
    await rm(copia, { recursive: true, force: true });
    const { raiz } = await web(app, copia), s = await sirve(raiz, { doble, puerto: PUERTO }), url = `http://127.0.0.1:${s.address().port}`;
    console.log(`\n${url}\n${entrar}\n\nSi trabajas con «ionic serve» o «npm run dev», pon esta dirección en vez de la del servidor: ${url}${new URL(doble.bases[0]).pathname}\nPara acabar, cierra esta ventana.\n`);
    abreFuera(url);
  }
})();
