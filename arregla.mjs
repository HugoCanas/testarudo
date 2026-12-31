// El Arreglador: Hermes y Qwen4 intentan arreglar en una copia lo que encontró Testarudo en una web de Vite, de Angular o de Ionic, o en una app de Android Studio.
// Un arreglo solo vale si el proyecto compila, pasa sus pruebas y, al repetir los pasos, el fallo ya no sale. El proyecto de verdad no se toca.
// node arregla.mjs CARPETA [número de fallo...] [--abre]   (los fallos de su última sesión)
import { execFile } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { cp, mkdir, readFile, rm, symlink, unlink, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { abreFuera } from './ajustes.mjs';
import { codigo, PRUEBA, nombreDe } from './codigo.mjs';
import { servidorDe } from './doble.mjs';
import { leidas, pinta, pintaArreglos, portada } from './informe.mjs';
import { alDoble, apaga, construye, esApp, sinLoHecho } from './manos-android.mjs';
import { compila, DE_ANGULAR, dobleDe, NG } from './manos-web.mjs';
import { otras, recorre } from './otras.mjs';
import { corta } from './pantalla.mjs';
import { compara, juzga } from './repaso.mjs';
import { cuenta, enciende, manda, manosDe } from './testarudo.mjs';

/** El archivo con el trozo cambiado aunque lo hayan copiado con otra sangría, y en qué línea. Tienen que ser líneas enteras y estar una sola vez. */
export function conSangria(todo, viejo, nuevo) {
  const l = todo.split('\n'), [v, n] = [viejo, nuevo].map((x) => x.replace(/\n$/, '').split('\n')), con = v.findIndex((x) => x.trim()), en = con < 0 ? [] : l.flatMap((_, i) => (v.every((x, k) => l[i + k]?.trim() === x.trim()) ? [i] : []));
  if (en.length !== 1) return;
  const margen = (x) => /^\s*/.exec(x)[0].length, sobra = margen(v[con]) - margen(l[en[0] + con]);
  return [l.toSpliced(en[0], v.length, ...n.map((x) => (sobra > 0 ? x.slice(Math.min(sobra, margen(x))) : x && l[en[0] + con].slice(0, -sobra) + x))).join('\n'), en[0] + 1];
}

/** Ejecuta un programa en esa carpeta. Nunca lanza: devuelve si ha ido bien, lo que ha escrito y eso mismo con las quejas. */
const ejecuta = (cwd, programa, ...args) => new Promise((listo) => execFile(programa, args, { cwd, windowsHide: true, timeout: 180000, maxBuffer: 2 ** 26, env: { ...process.env, NO_COLOR: '1', CI: '1' } }, (e, dice, mal) => listo({ bien: !e, dice, texto: `${dice}${mal}`.trim() })));
const git = (sitio, ...args) => ejecuta(sitio, 'git', '-c', 'core.autocrlf=false', '-c', 'core.safecrlf=false', '-c', 'user.name=Testarudo', '-c', 'user.email=testarudo@localhost', ...args);

/** Copia el proyecto en `sitio`, con su propio git para poder deshacer y sacar el parche. Los módulos se comparten con un enlace: hay que llamar a `cierra`. */
export async function taller(carpeta, sitio) {
  const app = esApp(carpeta), angular = existsSync(join(carpeta, 'angular.json')), sobra = new Set(['.git', '.agentes', 'node_modules', 'dist', ...(angular ? DE_ANGULAR : [])].map((d) => join(carpeta, d))), modulos = join(sitio, 'node_modules'), nodo = (...a) => ejecuta(sitio, process.execPath, ...a);
  if (!existsSync(join(carpeta, app ? 'gradle/wrapper/gradle-wrapper.jar' : join('node_modules', angular ? '@angular/cli' : 'vite')))) throw new Error('De momento solo sé arreglar proyectos de Android Studio y webs hechas con Vite o con Angular y con sus módulos instalados');
  await cp(carpeta, sitio, { recursive: true, filter: app ? sinLoHecho(carpeta) : (r) => !sobra.has(r) });
  await writeFile(join(sitio, '.gitignore'), app ? 'build\n.gradle\n.kotlin\nlocal.properties\napp.apk\ndoble.json\n' : 'node_modules\ndist\nwww\n.angular\n.pruebas.json\n.vitest\ndoble.json\n');
  if (!app) await symlink(join(carpeta, 'node_modules'), modulos, 'junction');
  if (existsSync(dobleDe(carpeta))) await cp(dobleDe(carpeta), join(sitio, 'doble.json'));
  if (app && existsSync(join(sitio, 'doble.json'))) await alDoble(sitio); // antes del primer commit: así no sale en los parches
  for (const a of [['init', '-q'], ['add', '-A'], ['commit', '-q', '-m', 'Como estaba']]) { const r = await git(sitio, ...a); if (!r.bien) throw new Error(`git ${a[0]}: ${r.texto}`); }
  return {
    sitio, manos: manosDe(carpeta),
    /** Compila, pasa las pruebas y construye la web, todo a la vez. */
    async revisa() {
      if (app) return { tipos: '', ...(await construye(sitio)) };
      const hay = (m) => existsSync(join(modulos, m)), notas = join(sitio, '.pruebas.json');
      await rm(notas, { force: true });
      const [tipos, , queja] = await Promise.all([
        !angular && hay('typescript') && existsSync(join(sitio, 'tsconfig.json')) ? nodo('node_modules/typescript/bin/tsc', '--noEmit') : { bien: true, texto: '' }, // Angular ya mira los tipos al construir
        hay('vitest') && nodo(...(angular ? ['--preserve-symlinks', `node_modules/${NG}`, 'test', '--no-watch', '--reporters=json', '--output-file=.pruebas.json'] : ['node_modules/vitest/vitest.mjs', 'run', '--reporter=json', `--outputFile=${notas}`, '--no-cache'])),
        compila(sitio, join(carpeta, 'node_modules')).then(() => '', (e) => e.message)]);
      const r = JSON.parse(await readFile(notas, 'utf8').catch(() => '{"testResults":[]}')), todas = r.testResults.flatMap((a) => (a.assertionResults.length ? a.assertionResults.map((t) => ({ archivo: a.name, nombre: t.fullName, bien: t.status !== 'failed', dice: t.failureMessages?.join('\n') ?? '' })) : [{ nombre: a.name.slice(sitio.length + 1), bien: a.status !== 'failed', dice: a.message }]));
      return { tipos: tipos.bien ? '' : tipos.texto, construye: queja, pruebas: todas };
    },
    cambiado: async () => (await git(sitio, 'add', '-A'), (await git(sitio, 'diff', '--cached', '--no-color')).dice),
    deshaz: async () => { await git(sitio, 'reset', '-q', '--hard'); await git(sitio, 'clean', '-fdq'); },
    guarda: async (que) => { await git(sitio, 'add', '-A'); await git(sitio, 'commit', '-q', '-m', que); },
    cierra: () => (app ? undefined : unlink(modulos)), // si el enlace se queda, quien borre la copia podría llevarse por delante los módulos de verdad
  };
}

const texto = (t) => ({ texto: t });
/** Leer y cambiar la copia, sin terminal ni forma de salir de ella. Si la app llama a un servidor que está al lado, también puede leerlo. `alCambiar` se llama con cada cambio. */
export function editor(t, servidor, alCambiar = () => {}) {
  const c = codigo(t.sitio), s = servidor && codigo(servidor), SUYO = /^servidor\//, app = esApp(t.sitio);
  return {
    ...c,
    herramientas: [
      ...c.herramientas,
      { name: 'cambia', description: 'Cambia un trozo de un archivo por otro. El trozo viejo tiene que estar una sola vez, copiado tal cual y sin los números de línea. Con viejo vacío, crea un archivo nuevo.', inputSchema: { type: 'object', required: ['archivo', 'viejo', 'nuevo'], properties: { archivo: { type: 'string' }, viejo: { type: 'string' }, nuevo: { type: 'string' } } } },
      { name: 'deshaz', description: 'Deja todo como estaba antes de tu primer cambio.', inputSchema: { type: 'object', properties: {} } },
    ],
    async busca(a) {
      const [aqui, alli] = [await c.busca(a), s && (await s.busca(a)).texto];
      if (!alli || / no está en el código$/.test(alli)) return aqui;
      const suyo = alli.replace(/^(?=\S+:\d+: )/gm, 'servidor/');
      return texto(/ no está en el código$/.test(aqui.texto) ? suyo : `${aqui.texto}\n${suyo}`);
    },
    lee: (a) => (s && SUYO.test(a.archivo) ? s.lee({ ...a, archivo: a.archivo.replace(SUYO, '') }) : c.lee(a)),
    async cambia({ archivo, viejo, nuevo }) {
      if (SUYO.test(archivo)) throw new Error('El servidor no se cambia: solo puedes leerlo. Haz que la app entienda lo que manda');
      const [r, corto] = c.suyo(archivo);
      if (PRUEBA.test(corto)) throw new Error('Las pruebas no se cambian: dicen cómo tiene que funcionar');
      if (!(app ? /^app\/src\/main\// : /^(src|public)\/|^index\.html$/).test(corto)) throw new Error(`Solo se puede cambiar lo que hay en ${app ? 'app/src/main' : 'src, en public y el index.html'}`);
      alCambiar();
      if (!viejo) { if (existsSync(r)) throw new Error(`${corto} ya existe: di en viejo qué trozo cambias`); await mkdir(dirname(r), { recursive: true }); writeFileSync(r, nuevo); return texto(`Creado ${corto}`); }
      const [todo, crlf] = c.abre(r), [va, viene] = [viejo, nuevo].map((x) => x.replaceAll('\r\n', '\n')), veces = todo.split(va).length - 1;
      const [queda, i] = veces === 1 ? [todo.replace(va, () => viene), todo.slice(0, todo.indexOf(va)).split('\n').length] : (!veces && conSangria(todo, va, viene)) || [];
      if (queda === undefined) throw new Error(veces ? `Ese trozo está ${veces} veces en ${corto}: copia más líneas de alrededor` : `Ese trozo no está en ${corto}. Vuelve a leerlo y copia las líneas enteras`);
      const l = queda.split('\n'), a = Math.max(1, i - 3);
      writeFileSync(r, crlf ? queda.replaceAll('\n', '\r\n') : queda);
      return texto(`Cambiado ${corto}. Ahora queda así:\n${c.numera(l.slice(a - 1, i + nuevo.split('\n').length + 3).slice(0, 80), a)}`);
    },
    async deshaz() { await t.deshaz(); alCambiar(); return texto('Hecho: todo está como al principio'); },
  };
}

/** Compila la copia y pasa sus pruebas, y dice con palabras si ha empeorado algo desde `base`, que es como estaba al empezar. */
export async function repaso(t, base) {
  const r = await t.revisa(), suspensos = new Set(base.pruebas.filter((p) => !p.bien).map((p) => p.nombre)), malas = r.pruebas.filter((p) => !p.bien && !suspensos.has(p.nombre)), faltan = Math.max(0, base.pruebas.length - r.pruebas.length), pasan = r.pruebas.filter((p) => p.bien).length;
  const dice = [...(r.tipos ? [`NO COMPILA:\n${corta(r.tipos, 2500)}`] : r.construye ? [] : ['Compila.']), malas.length || faltan ? `HAY ${malas.length || faltan} PRUEBAS QUE ANTES PASABAN Y AHORA NO:\n${malas.slice(0, 4).map((p) => `- ${p.nombre}\n  ${corta(p.dice.replace(/\n\s+at .*/g, ''), 900)}`).join('\n') || 'no llegan a ejecutarse'}` : `Pasan las ${pasan} pruebas del proyecto.`, ...(r.construye ? [`${esApp(t.sitio) ? 'NO COMPILA' : 'NO SE CONSTRUYE LA WEB'}:\n${corta(r.construye, 1500)}`] : [])];
  return { dice, abre: !r.construye, compila: !r.tipos && !r.construye, malas: malas.map((p) => p.nombre), faltan, pasan };
}

/** Las herramientas de Hermes para arreglar: cambiar la copia y comprobar el cambio repitiendo los pasos del fallo. */
export function banco(t, f, antes, ahora, base, servidor) {
  const { manos } = t, e = editor(t, servidor, () => { ultima = undefined; });
  let ultima, suyos = f.pasos; // lo último que se comprobó, para no repetirlo al acabar, y los pasos con los nombres que tienen ahora las cosas
  return {
    ...e, prisa: 'Deja hecho lo que tengas y usa comprueba.', ultima: () => ultima,
    herramientas: [...e.herramientas, { name: 'comprueba', description: 'Compila, pasa las pruebas del proyecto y repite los pasos del fallo. Dice qué hace ahora cada paso y enseña una foto del final.', inputSchema: { type: 'object', properties: { llaman: { type: 'array', description: 'Solo si con el arreglo algo de los pasos se llama ahora de otra forma: con qué nombre hay que buscarlo', items: { type: 'object', required: ['paso', 'en'], properties: { paso: { type: 'integer' }, en: { type: 'string', description: 'Tal cual sale en la lista de lo que se puede tocar' } } } } } } }],
    deshaz() { suyos = f.pasos; return e.deshaz(); },
    async comprueba({ llaman } = {}) {
      if (llaman) suyos = f.pasos.map((p, i) => ({ ...p, en: llaman.find((x) => x.paso === i + 1)?.en ?? p.en }));
      const { dice, abre, ...r } = await repaso(t, base);
      let v, pega = [];
      if (abre) {
        v = await compara(manos, antes, ahora, f.pasos, suyos);
        pega = (v.b.pegados ?? []).filter((x) => !v.a.pegados.includes(x)); // en las apps no se mira
        dice.push(`Los pasos del fallo, ahora:\n${v.b.hechos.map((h, i) => `${i + 1}. ${manos.dicho(h.paso)} → ${corta(cuenta(h, v.b.vaiven), 1200)}`).join('\n')}`, v.estado === 'sigue' ? 'TODO SALE EXACTAMENTE IGUAL QUE ANTES DE TU CAMBIO: el fallo sigue.' : `Mira tú si el último paso ya hace lo que tendría que pasar: «${f.esperado}»`);
        if (pega.length) dice.push(`TU CAMBIO ESTROPEA OTRA COSA: ahora salen pegados, uno detrás de otro sin espacio, textos que antes estaban separados: ${pega.slice(0, 5).map((x) => `«${x}»`).join(', ')}. Arréglalo también (suele ser la hoja de estilos: lo que has cambiado ya no coloca igual lo de dentro).`);
      }
      ultima = { ...r, pega, v };
      return { texto: dice.join('\n\n'), foto: v?.b.foto };
    },
  };
}

const encargo = (manos, f, hoy, archivos, promesas, previo, nota, servidor) => `Arreglas un fallo de ${manos.COSA.nombre}. Trabajas en una copia del proyecto: lo que cambies no toca el original. Tienes cinco herramientas: busca, lee, cambia, deshaz y comprueba (sus nombres enteros empiezan por mcp__testarudo__).

El fallo:
- ${f.titulo}${f.promesa ? `\n- Lo que promete ${manos.COSA.la}: «${f.promesa}»` : ''}
- Tendría que pasar: ${f.esperado}
- Pasa: ${f.obtenido}

Los pasos con los que se ve, y lo que hace hoy cada uno:
${hoy}
${nota ? `\n${nota}\n` : ''}
Los archivos del proyecto, con sus líneas:
${archivos}
${servidor ? '\nEl código del servidor de verdad está en servidor/: puedes buscar en él y leerlo, para saber qué datos manda, pero no cambiarlo.\n' : ''}${promesas ? `\nLo que pidió su dueño:\n<<<\n${corta(promesas, 5000)}\n>>>\n` : ''}
Cómo trabajar:
1. Busca la causa: encuentra y lee el código que hace eso, hasta saber por qué pasa. Antes de eso no cambies nada.
2. Haz el cambio más pequeño que quite la causa. No reescribas archivos enteros, no añadas nada que no haga falta y no toques lo que ya va bien.
3. Usa comprueba. Si algo falla, lee lo que dice y corrígelo. Si te equivocaste de causa, usa deshaz y empieza por otra. Si bien arreglado algo de los pasos se llama de otra forma, díselo a comprueba con llaman: no quites ni escondas nada solo para que el nombre cuadre.
4. Cuando comprueba diga que compila y que pasan las pruebas, y el último paso haga lo que tendría que pasar, acaba: responde solo con una o dos frases para quien usa ${manos.COSA.la}, con qué lo causaba y qué has cambiado.
${previo ? `\nYa lo ha intentado otro y no salió bien:\n${previo}\nNo repitas lo mismo.\n` : ''}`;

/**
 * Intenta arreglar esos fallos ({ titulo, promesa, esperado, obtenido, pasos }) uno detrás de otro, en la misma copia. Cada uno que sale bien se queda; lo que sale mal se deshace.
 * Con `zonas` (las pantallas de sesion.json) mira también qué cambia en las demás.
 * Deja en `destino` la copia (`taller`), los registros de Hermes y un parche por arreglo.
 */
export async function arregla({ carpeta, fallos, destino, promesas = '', zonas = [], avisa = console.log, turnos = 40, intentos = 2, encarga = manda, juez = juzga }) {
  const t = await taller(resolve(carpeta), join(destino, 'taller')), { manos } = t, servidor = servidorDe(resolve(carpeta)), salida = [];
  const apunta = async () => { await writeFile(join(destino, 'arreglos.json'), JSON.stringify({ nombre: nombreDe(resolve(carpeta)), carpeta: resolve(carpeta), arreglos: salida }, null, 1)); return pintaArreglos(destino); };
  try {
    let base = await t.revisa();
    if (base.construye) throw new Error(`El proyecto no se construye ni antes de tocarlo:\n${corta(base.construye, 800)}`);
    const vieja = await manos.prepara(esApp(t.sitio) ? join(t.sitio, 'app.apk') : resolve(carpeta), join(destino, 'antes')); // la de Android Studio puede ser de antes del último cambio
    const nueva = await manos.abre(t.sitio), antes = vieja.donde, ahora = nueva.donde, conocidas = manos.COSA.anima ? zonas.filter((z) => z.pasos) : []; // en el móvil cada una son veinte segundos
    let previas; // cómo se ven antes del arreglo que toca
    try {
      for (const [k, f] of fallos.entries()) {
        const n = f.numero ?? k + 1, empieza = Date.now(), hoy = await manos.pasada(ahora, f.pasos);
        const cada = f.pasos.map((p, i) => `${i + 1}. ${manos.dicho(p)} → ${hoy.hechos[i] ? corta(cuenta(hoy.hechos[i], hoy.vaiven), 700) : 'no se llega'}`).join('\n'), lista = codigo(t.sitio).archivos().map((a) => `${a} (${readFileSync(join(t.sitio, a), 'utf8').split('\n').length})${PRUEBA.test(a) ? ', prueba' : ''}`).join('\n');
        avisa(`${n}. ${f.titulo}`);
        let previo = '', r, visto;
        for (let vez = 1; vez <= intentos; vez++) {
          const b = banco(t, f, antes, ahora, base, servidor), h = await encarga(b, destino, `arreglo-${n}-${vez}`, encargo(manos, f, cada, lista, promesas, previo, nueva.nota, servidor), turnos, (que, a) => avisa(`   ${que} ${a.archivo ?? a.texto ?? ''}${a.desde ? `:${a.desde}` : ''}`));
          const parche = await t.cambiado();
          if (parche && !b.ultima()) await b.comprueba();
          const u = parche ? b.ultima() : undefined, rompe = u && (u.malas.length || u.faltan || u.pega.length), seguro = u?.compila && !rompe && u.v.estado !== 'sigue', dice = seguro ? await juez(manos, f, u.v).catch((e) => ({ veredicto: 'dudoso', porque: e.message })) : null;
          visto = u?.v;
          r = { numero: n, titulo: f.titulo, esperado: f.esperado, estado: !parche ? 'sin cambios' : !u.compila ? 'no compila' : rompe ? 'rompe pruebas' : u.v.estado === 'sigue' ? 'no cambia nada' : dice.veredicto, explica: h.dice, juez: dice?.porque, corte: h.corte, parche, intento: vez, pasan: u?.pasan, minutos: (Date.now() - empieza) / 60000 };
          let luego, fuera = [];
          if (r.estado === 'arreglado' && conocidas.length) {
            previas ??= await recorre(manos, antes, conocidas); luego = await recorre(manos, ahora, conocidas);
            const suyas = new Set([...u.v.a.hechos.map((x) => x.zona), u.v.a.zona]), son = conocidas.map((z) => !suyas.has(z.z)), cambian = (await otras(manos, ahora, conocidas, previas, luego)).filter((x) => son[x.i]); // las del propio fallo ya se ven en los vídeos
            fuera = cambian.flatMap((x) => x.pega);
            r.otras = { miradas: son.filter(Boolean).length, cambian: await Promise.all(cambian.map(async ({ i, fotos, ...x }, k) => { for (const [cual, foto] of ['antes', 'ahora'].entries()) if (fotos) await writeFile(join(destino, `otra-${n}-${k + 1}-${foto}.png`), fotos[cual]); return { ...x, fotos: !!fotos, pasos: conocidas[i].pasos.map((x) => manos.dicho(x)) }; })) };
            if (fuera.length) r.estado = 'rompe pruebas'; // eso nunca es a propósito
            avisa(`   en otras pantallas: ${cambian.length ? `${cambian.length === 1 ? 'cambia' : 'cambian'} ${cambian.length} de ${r.otras.miradas}` : 'nada distinto'}${fuera.length ? `, y salen pegados ${fuera.slice(0, 3).map((x) => `«${x}»`).join(', ')}` : ''}`);
          }
          avisa(`   intento ${vez}: ${r.estado}${r.juez ? ` (${r.juez})` : ''}${h.corte ? ` · se cortó: ${h.corte}` : ''}`);
          if (r.estado === 'arreglado') { previas = luego; break; }
          previo = `Cambió esto:\n${corta(parche, 2500) || '(nada)'}\nResultado: ${r.estado}${u?.malas.length ? `, dejan de pasar: ${u.malas.slice(0, 5).join('; ')}` : ''}${u?.pega.length ? `, y dejaba pegados textos que estaban separados: ${u.pega.slice(0, 3).join('; ')}` : ''}${fuera.length ? `, y en otra pantalla (${r.otras.cambian.find((x) => x.pega.length).pasos.join(' · ') || 'al abrir'}) dejaba pegados textos que estaban separados: ${fuera.slice(0, 3).join('; ')}` : ''}${r.juez ? `. ${r.juez}` : ''}`;
          await t.deshaz();
        }
        if (r.estado === 'arreglado') {
          await writeFile(join(destino, `arreglo-${n}.patch`), r.parche);
          const graba = async (donde, v, archivo) => (await writeFile(join(destino, `${archivo}.png`), v.foto), manos.graba(donde, { ...f, hechos: v.hechos, solos: v.solos, movimiento: visto.movimiento }, destino, archivo));
          Object.assign(r, { antes: await graba(antes, visto.a, `antes-${n}`), ahora: await graba(ahora, visto.b, `ahora-${n}`), frases: f.pasos.map((x) => manos.dicho(x)) });
          await t.guarda(f.titulo);
        }
        await manos.apaga?.(); // el emulador coge más memoria cuanto más rato lleva
        base = await t.revisa(); // también si no salió: lo construido era del intento que se ha deshecho
        salida.push(r); await apunta(); // si se corta, los que ya están hechos se pueden ver
      }
    } finally { vieja.cierra(); nueva.cierra(); }
  } finally { await t.cierra(); }
  return { arreglos: salida, pagina: await apunta() };
}

/** Intenta arreglar lo que encontró esa sesión (una de `leidas`) y que todavía sale, y lo deja apuntado en ella. Devuelve la página, o nada si no había qué arreglar. */
export async function arreglaSesion(sesiones, s, numeros = []) {
  const donde = join(sesiones, s.d), sello = `arreglos-${new Date().toLocaleString('sv-SE').replace(/[ :]/g, '-').slice(0, 16)}`;
  const fallos = s.fallos.map((f) => ({ ...f, numero: Number(f.archivo.split('-')[1]) })).filter((f) => f.ahora?.estado !== 'ya no' && (!numeros.length || numeros.includes(f.numero)));
  if (!fallos.length) return;
  const promesas = await readFile(join(s.carpeta, '.agentes', 'TAREA.md'), 'utf8').catch(() => readFile(join(s.carpeta, 'README.md'), 'utf8')).catch(() => '');
  const { arreglos, pagina } = await arregla({ carpeta: s.carpeta, fallos, destino: join(donde, sello), promesas, zonas: s.zonas });
  const entera = JSON.parse(await readFile(join(donde, 'sesion.json'), 'utf8'));
  for (const a of arreglos) entera.fallos.find((f) => f.archivo === `fallo-${a.numero}`).arreglo = { estado: a.estado, pagina: `${sello}/index.html#a${a.numero}` };
  await writeFile(join(donde, 'sesion.json'), JSON.stringify(entera, null, 1));
  await pinta(donde);
  await portada(sesiones);
  console.log(`\n${arreglos.filter((x) => x.estado === 'arreglado').length} de ${arreglos.length} arreglados en ${s.nombre}\n${pagina}`);
  return pagina;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) (async () => { // sin esperarlo aquí: ver arranca.test.mjs
  const [suya, ...resto] = process.argv.slice(2).filter((x) => !x.startsWith('--')), sesiones = join(dirname(fileURLToPath(import.meta.url)), 'sesiones'), s = suya && (await leidas(sesiones)).findLast((x) => x.carpeta === resolve(suya));
  if (!s) { console.log(suya ? 'Testarudo todavía no ha probado esa carpeta. Arrástrala primero a testarudo.bat.' : 'Falta la carpeta del proyecto.'); process.exit(1); }
  await enciende(esApp(s.carpeta));
  const pagina = await arreglaSesion(sesiones, s, resto.map(Number)).finally(apaga);
  if (!pagina) console.log('No hay nada que arreglar: los fallos que encontró Testarudo ya no salen.');
  else if (process.argv.includes('--abre')) abreFuera(pagina);
})();
