// El Solucionario: el examen de práctica, resuelto en una copia de tu proyecto. Hermes hace cada ejercicio y comprueba cada punto usando el programa, como el profesor. Qwen4 explica cada cambio.
// node soluciona.mjs CARPETA_DEL_PROYECTO(su último simulacro) o CARPETA_DEL_SIMULACRO [número de ejercicio...] [--abre]
import { spawn } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { editor, repaso, taller } from './arregla.mjs';
import { CLAVE, codigo, nombreDe, PRUEBA } from './codigo.mjs';
import { ultima } from './defensa.mjs';
import { frase, objeto, servidorDe } from './doble.mjs';
import { mesa, revisa } from './examina.mjs';
import { COPIA, orden, pagina, seguro } from './informe.mjs';
import { apaga, esApp } from './manos-android.mjs';
import { inventadas } from './memoria.mjs';
import { corta } from './pantalla.mjs';
import { cuaderno, enciende, manda, pregunta } from './testarudo.mjs';

/** Un parche en trozos, cada uno con el archivo al que pertenece. */
export const trozos = (parche) => parche.split(/^diff --git .*\n/m).slice(1).flatMap((x) => { const archivo = /^\+\+\+ b\/(.+)$/m.exec(x)?.[1]; return archivo ? x.split(/^@@ .*\n/m).slice(1).map((t) => ({ archivo, nuevo: /^new file/m.test(x), texto: t.trimEnd().replace(CLAVE, 'AIza…') })) : []; });

const CUMPLE = { name: 'cumple', description: 'Guarda la prueba de que un punto ya se cumple: repite esos pasos desde cero con el programa como está ahora, y otro profesor mira si demuestran la frase entera. Si le falta algo te lo dice.', inputSchema: { type: 'object', required: ['punto', 'porque'], properties: {
  punto: { type: 'integer' }, porque: { type: 'string', description: 'Qué se ve que demuestra que se cumple, en una o dos frases' }, pasada: { type: 'integer', description: 'La pasada más corta que lo enseña entero. Solo vale una: si el punto nombra varios casos, haz antes una que pase por todos, uno detrás de otro' }, paso: { type: 'integer', description: 'El último paso que hace falta: los que vengan después no se guardan' },
  archivo: { type: 'string', description: 'Solo si usándolo no se puede ver: el archivo que lo hace' }, linea: { type: 'integer' } } } };

/** Las herramientas para hacer un ejercicio: cambiar la copia, usar el programa y guardar la prueba de cada punto, que `mira` otro. Lo que se cambia se compila antes de usarlo. */
function obra(t, c, lista, base, servidor, mira) {
  const e = editor(t, servidor, () => { sucio = true; for (const p of lista) p.vieja = true; }), m = mesa(c, e, lista, lista.map((_, i) => i + 1));
  let sucio = false, hecho;
  /** Compila si ha cambiado algo. Devuelve lo que hay que contar de eso, y si así no se puede usar. */
  const alDia = async () => {
    const nuevo = sucio;
    if (sucio) { hecho = await repaso(t, base); sucio = false; }
    return hecho && !hecho.compila ? { mal: true, dice: hecho.dice.filter((x) => /^NO /.test(x)).join('\n\n') } : { dice: nuevo ? `${hecho.dice.join(' ')}\n\n` : '' };
  };
  return {
    ...m, cambia: e.cambia, deshaz: e.deshaz, herramientas: [...m.herramientas.slice(0, -1), CUMPLE], prisa: 'Guarda ya con cumple lo que hayas comprobado.',
    async usar(a) {
      const { mal, dice } = await alDia(), r = mal ? { texto: '' } : await c.usar(a);
      return { ...r, texto: dice + r.texto.replace(/\nSin tocar todavía.*/, '') };
    },
    async cumple({ punto, ...a }) {
      const { mal, dice } = await alDia(), p = lista[punto - 1], antes = p?.prueba;
      if (mal) return { texto: dice };
      const r = await m.dictamen({ ...a, punto, resultado: 'cumple' });
      if (!p || p.prueba === antes) return r;
      Object.assign(p, { da: a, vieja: false, revisado: await mira(p).catch((x) => ({ veredicto: 'incompleto', porque: x.message })) });
      if (p.revisado.veredicto === 'demostrado') return r;
      p.resultado = undefined; // sigue pendiente
      return { texto: `Otro profesor ha mirado la prueba y no le basta: ${p.revisado.porque}\nSi funciona, guarda una que lo enseñe entero; si no, corrígelo. Te quedan: ${lista.flatMap((x, i) => (x.resultado ? [] : [i + 1])).join(', ')}` };
    },
    /** Cómo ha quedado el programa después del último cambio. Lo que se comprobó antes de ese cambio se vuelve a comprobar. */
    async acaba() {
      const { mal } = await alDia();
      if (!mal) for (const [i, p] of lista.entries()) if (p.prueba && p.vieja) await this.cumple({ ...p.da, punto: i + 1 });
      return hecho;
    },
  };
}

const encargo = (manos, e, lista, archivos, nota, servidor, previo) => `Haces un ejercicio de un examen de programación en ${manos.COSA.nombre} que ya funciona. Trabajas en una copia del proyecto: lo que cambies no toca el original. Tienes seis herramientas: busca y lee (el código), cambia y deshaz (para tocarlo), usar (compila si has cambiado algo, abre ${manos.COSA.la} desde cero, hace los pasos y te cuenta qué cambia en cada uno) y cumple (guarda la prueba de un punto). Sus nombres enteros empiezan por mcp__testarudo__.

El ejercicio: ${e.titulo}
<<<
${e.enunciado}
>>>${e.pista ? `\nUna pista: ${e.pista}` : ''}

Los puntos que se comprueban:
${lista.map((p, i) => `${i + 1}. ${p.que}`).join('\n')}

Los archivos del proyecto, con sus líneas:
${archivos}
${servidor ? '\nEl código del servidor de verdad está en servidor/: puedes buscar en él y leerlo, para saber qué datos manda, pero no cambiarlo.\n' : ''}
Cómo trabajar:
1. Antes de escribir nada, busca y lee cómo hace ya el proyecto lo que más se parezca a esto, y la parte que vas a tocar.
2. Hazlo igual que está hecho lo demás: las mismas piezas, los mismos nombres y el mismo idioma. Tiene que poder escribirlo un alumno en un examen: sencillo, corto y entero. Sin librerías nuevas, sin rehacer lo que ya va bien y sin nada que el enunciado no pida. No reescribas archivos enteros: cambia trozos.
3. Si cambias cómo se guardan los datos, quien ya usaba ${manos.COSA.la} no puede perder los suyos ni encontrarse con que no se abre.
4. Úsalo como lo haría el profesor para poner la nota: los pasos de una persona, con los casos que nombra el enunciado. Si algo no sale, corrígelo.
5. En cuanto veas que un punto se cumple entero, guarda su prueba con cumple: la pasada más corta que lo enseñe, con todos los casos que nombre uno detrás de otro, y el último paso que hace falta.${nota ? `\n6. ${nota}` : ''}
${previo ? `\nYa hay una parte hecha. Sigue desde ahí, no empieces de nuevo:\n${previo}\n` : ''}
Cuando todos los puntos tengan su prueba, responde solo FIN.`;

/** Explica cada trozo del parche para quien tiene que aprender a hacerlo. Si nombra algo que no está en el código, otra vez. */
async function explica(e, l, todo, pide) {
  const archivos = [...new Set(l.map((x) => x.archivo))];
  const texto = `Este es un ejercicio de un examen de Desarrollo de Aplicaciones Multiplataforma. Cada alumno lo hace en su propio proyecto:
<<<
${e.titulo}
${e.enunciado}
>>>

Así se resuelve, y ya se ha comprobado que funciona. Con + va lo que se añade y con - lo que se quita:

${l.map((x, i) => `[${i + 1}] ${x.nuevo ? 'Archivo nuevo, ' : ''}${x.archivo}\n${x.texto}`).join('\n\n')}

Explícaselo a un compañero de clase que conoce el proyecto pero se ha atascado. Escribe en castellano, claro, de tú y sin adornos. No cuentes nada que no esté en el código de arriba.`;
  const forma = objeto({
    idea: frase('Cómo se resuelve, en dos o tres frases, sin entrar en los archivos'),
    trozos: objeto(Object.fromEntries(l.map((_, i) => [`${i + 1}`, objeto({ que: frase('Qué hace ese trozo, en una o dos frases'), porque: frase('Por qué hace falta o por qué se hace así, en una frase') })]))),
    orden: { type: 'array', minItems: archivos.length, maxItems: archivos.length, items: { type: 'string', enum: archivos }, description: 'Los archivos, en el orden en que conviene escribirlos' },
    cuidado: frase('Dónde es más fácil equivocarse al hacerlo y cómo se nota, en una o dos frases'),
    preguntas: { type: 'array', minItems: 3, maxItems: 3, items: objeto({ pregunta: frase('Lo que el profesor podría preguntar sobre este código para ver si lo entiendes'), respuesta: frase('La respuesta, en una a tres frases') }) },
  });
  const r = await pide(texto, [], forma, { tope: 9000 }), mal = inventadas(JSON.stringify(Object.values(r)), todo);
  return mal.length ? pide(`${texto}\nEn el código no existe nada que se llame ${mal.join(', ')}: no lo nombres.`, [], forma, { tope: 9000 }) : r;
}

const RONDAS = 3, TURNOS = 45;
const conHermes = (destino, nombre, texto, b, avisa) => manda(b, destino, nombre, texto, TURNOS, (que, a) => avisa(`   ${que} ${a.pasos?.map((p) => b.manos.dicho(p)).join(' · ').slice(0, 140) ?? a.archivo ?? a.texto ?? a.porque ?? ''}`));

/** Resuelve esos ejercicios (todos, si no se dice cuáles) uno detrás de otro en la misma copia. Lo que sale se queda en ella; lo que no, se deshace. */
export async function soluciona({ examen, numeros = [], destino, avisa = console.log, trabaja = conHermes, pide = pregunta }) {
  const { carpeta } = examen, t = await taller(carpeta, join(destino, 'taller')), { manos } = t, servidor = servidorDe(carpeta), hechos = [];
  const apunta = async () => { await writeFile(join(destino, 'solucion.json'), JSON.stringify({ nombre: examen.nombre, carpeta, taller: t.sitio, app: esApp(carpeta), ejercicios: hechos }, null, 1)); return pintaSolucion(destino); };
  try {
    let base = await t.revisa();
    if (base.construye) throw new Error(`El proyecto no se construye ni antes de tocarlo:\n${corta(base.construye, 800)}`);
    const { donde, nota, cierra } = await manos.abre(t.sitio);
    try {
      for (const [k, e] of examen.ejercicios.entries()) {
        const n = k + 1, empieza = Date.now(), lista = e.criterios.map(({ que, puntos }) => ({ que, cita: que, puntos })), c = cuaderno(donde, manos), b = Object.assign(obra(t, c, lista, base, servidor, (p) => revisa(p, e.enunciado, pide)), { manos });
        if (numeros.length && !numeros.includes(n)) continue;
        avisa(`${n}. ${e.titulo}`);
        let previo = '', faltan, sano, parche;
        for (let ronda = 1; ronda <= RONDAS; ronda++) {
          const archivos = codigo(t.sitio).archivos().map((a) => `${a} (${readFileSync(join(t.sitio, a), 'utf8').split('\n').length})${PRUEBA.test(a) ? ', prueba' : ''}`).join('\n');
          const h = await trabaja(destino, `ejercicio-${n}-${ronda}`, encargo(manos, e, lista, archivos, nota, servidor, previo), b, avisa), va = await b.acaba();
          await manos.apaga?.(); // el emulador coge más memoria cuanto más rato lleva
          faltan = lista.filter((p) => p.revisado?.veredicto !== 'demostrado'); sano = !!va?.compila && !va.malas.length && !va.faltan; parche = await t.cambiado();
          const pega = !va ? 'Todavía no se ha cambiado nada.' : sano ? '' : va.dice.filter((x) => /^(NO|HAY) /.test(x)).join('\n');
          avisa(`   ronda ${ronda}: ${lista.length - faltan.length} de ${lista.length}${pega ? `. ${corta(pega, 300)}` : ''}${h.corte ? ` · se cortó: ${h.corte}` : ''}${faltan.map((p) => `\n      falta: ${p.que}${p.revisado ? ` (${p.revisado.porque})` : ''}`).join('')}`);
          if (sano && !faltan.length) break;
          previo = `${parche ? `Lo que ya está cambiado:\n<<<\n${corta(parche, 7000)}\n>>>\n` : ''}${pega ? `${pega}\n` : ''}${lista.map((p, i) => `${i + 1}. ${!faltan.includes(p) ? 'Ya está demostrado.' : p.revisado ? `No está claro que se cumpla: ${p.revisado.porque}` : 'Falta comprobarlo.'}`).join('\n')}${h.medias ? `\nLo último que dejó dicho:\n${h.medias}` : ''}`;
        }
        const van = lista.length - faltan.length, r = { numero: n, titulo: e.titulo, enunciado: e.enunciado, puntos: e.puntos, estado: !sano || !van ? 'sin resolver' : faltan.length ? 'a medias' : 'resuelto', minutos: (Date.now() - empieza) / 60000, alto: !manos.COSA.anima };
        r.criterios = await Promise.all(lista.map(async ({ que, puntos, prueba, porque, revisado }, i) => {
          const foto = prueba?.foto && `ejercicio-${n}-${i + 1}.png`;
          if (foto) await writeFile(join(destino, foto), prueba.foto);
          return { que, puntos, bien: revisado?.veredicto === 'demostrado', porque: revisado && revisado.veredicto !== 'demostrado' ? revisado.porque : porque, pasos: prueba?.pasos?.map((x) => x.dicho), codigo: prueba?.codigo, foto };
        }));
        if (r.estado === 'sin resolver') await t.deshaz();
        else {
          await writeFile(join(destino, `ejercicio-${n}.patch`), parche);
          const larga = lista.filter((p) => p.prueba?.pasos?.length).toSorted((x, y) => y.prueba.pasos.length - x.prueba.pasos.length)[0];
          if (larga) { avisa('   Grabo el vídeo'); const v = await c.repite(larga.prueba.pasos.map((x) => x.paso)); r.video = { ...(await manos.graba(donde, { ...v, titulo: e.titulo, esperado: larga.que, pedido: true }, destino, `ejercicio-${n}`)), frases: larga.prueba.pasos.map((x) => x.dicho) }; }
          avisa('   Escribo la explicación');
          const cod = codigo(t.sitio), l = trozos(parche), suyo = await explica(e, l, cod.archivos().map((a) => `${a}\n${readFileSync(join(t.sitio, a), 'utf8')}`).join('\n'), pide), archivos = [...new Set([...suyo.orden, ...l.map((x) => x.archivo)])];
          Object.assign(r, { idea: suyo.idea, cuidado: suyo.cuidado, preguntas: suyo.preguntas, archivos: archivos.map((archivo) => ({ archivo, nuevo: l.some((x) => x.archivo === archivo && x.nuevo), trozos: l.flatMap((x, i) => (x.archivo === archivo ? [{ texto: x.texto, ...suyo.trozos[i + 1] }] : [])) })) });
          await t.guarda(e.titulo);
        }
        await manos.apaga?.();
        base = await t.revisa(); // si no ha salido, lo construido era de lo que se ha deshecho
        hechos.push(r); await apunta(); // son horas: si se corta, lo que ya está hecho se puede ver
        avisa(`   ${r.estado} en ${Math.round(r.minutos)} minutos`);
      }
    } finally { cierra(); }
  } finally { await t.cierra(); }
  return { ejercicios: hechos, pagina: await apunta() };
}

const n = (x) => x.toLocaleString('es-ES', { maximumFractionDigits: 2 }), SALE = { resuelto: ['Resuelto', 'ok'], 'a medias': ['A medias', 'duda'], 'sin resolver': ['Sin resolver', ''] };
const parche = (t) => t.split('\n').map((l) => (l.startsWith('+') ? `<ins>${seguro(l)}</ins>` : l.startsWith('-') ? `<del>${seguro(l)}</del>` : seguro(l))).join('\n');
/** La página con el examen resuelto, a partir de solucion.json. */
export async function pintaSolucion(destino) {
  const { nombre, carpeta, taller: copia, app, ejercicios } = JSON.parse(readFileSync(join(destino, 'solucion.json'), 'utf8')), bien = ejercicios.filter((e) => e.estado === 'resuelto').length, f = join(destino, 'index.html');
  await writeFile(f, pagina(`${seguro(nombre)}: examen resuelto`, `<style>
.enunciado{max-width:68ch;margin:0 0 1.75rem;white-space:pre-line}.fallo h3{margin:2.5rem 0 .75rem}.fallo h3+p,.trozo p{max-width:68ch;margin:0 0 .75rem}
.puntos{list-style:none;margin:0;padding:0}.puntos>li{border-top:1px solid var(--raya);padding:.7rem 0}.puntos summary{font-weight:400;display:grid;grid-template-columns:1.6rem 1fr auto 1rem;gap:.25rem}.puntos summary::after{content:'›';justify-self:end;color:var(--floja)}.puntos [open] summary::after{rotate:90deg}.oculto{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}.puntos summary::before{content:'✓';color:light-dark(#17663a,#7fd6a0);font-weight:700}.puntos .mal summary::before{content:'✗';color:var(--rojo)}.puntos summary small{font-size:inherit;color:var(--floja);font-variant-numeric:tabular-nums}
.puntos ol{margin:.5rem 0;padding-inline-start:3rem;color:var(--floja)}.puntos details p{margin:.5rem 0 0 1.85rem;max-width:62ch}.puntos img{display:block;width:auto;max-width:100%;max-height:34rem;height:auto;margin:.75rem 0 0 1.85rem;border-radius:8px;outline:1px solid var(--raya)}
.hazlo{list-style:none;margin:0;padding:0;counter-reset:a}.hazlo>li{counter-increment:a;padding-block:1.25rem;border-top:1px solid var(--raya)}.hazlo h4{font:600 1.0625rem/1.4 "Cascadia Code",Consolas,monospace;margin:0 0 .75rem;overflow-wrap:anywhere}.hazlo h4::before{content:counter(a) '. ';color:var(--rojo)}.hazlo h4 small{font:400 .9375rem "Segoe UI Variable Text","Segoe UI",sans-serif;color:var(--floja)}
.trozo+.trozo{margin-top:1.5rem}.trozo pre{max-height:32rem}.trozo .parche{margin:0}.porque{color:var(--floja)}
.preguntas{max-width:68ch}.preguntas details{border-top:1px solid var(--raya);padding:.7rem 0}.preguntas p{margin:.5rem 0 0}
</style><header><div><h1>Examen resuelto</h1><p>${seguro(nombre)}. Hermes ha hecho ${bien} de ${ejercicios.length} ${ejercicios.length === 1 ? 'ejercicio' : 'ejercicios'} en una copia de tu proyecto y ha comprobado cada punto usándola. Inténtalo antes tú: esto es para cuando te atasques o quieras comparar.</p>
<ol class="indice">${ejercicios.map((e) => `<li><a href="#e${e.numero}"><span>${e.numero}</span><span>${SALE[e.estado][0]}: ${seguro(e.titulo)}</span></a></li>`).join('')}</ol></div></header>
<main>${ejercicios.map((e) => `<article class="fallo" id="e${e.numero}"><h2><span class="num">${e.numero}</span><span>${seguro(e.titulo)}</span></h2><span class="estado ${SALE[e.estado][1]}">${SALE[e.estado][0]}: ${e.criterios.filter((c) => c.bien).length} de ${e.criterios.length} puntos comprobados</span><p class="enunciado">${seguro(e.enunciado)}</p>
<div class="${e.video ? `cine${e.alto ? ' de-pie' : ''}` : 'solo'}">${e.video ? `<div class="cinta"><video src="${e.video.video}" poster="${e.criterios.find((c) => c.foto).foto}" width="${e.video.ancho}" height="${e.video.alto}" style="aspect-ratio:${e.video.ancho}/${e.video.alto}" controls muted playsinline preload="metadata" loading="lazy" aria-label="Vídeo del ejercicio ${e.numero} funcionando"></video></div>` : ''}
<ul class="puntos">${e.criterios.map((c) => `<li${c.bien ? '' : ' class="mal"'}><details><summary><span><span class="oculto">${c.bien ? 'Se cumple:' : 'No está demostrado:'}</span> ${seguro(c.que)}</span><small>${c.puntos ? n(c.puntos) : ''}</small></summary>${c.porque ? `<p>${seguro(c.porque)}</p>` : ''}${c.pasos?.length ? `<ol>${c.pasos.map((x) => `<li>${seguro(x)}</li>`).join('')}</ol>` : ''}${c.codigo ? `<pre>${seguro(c.codigo)}</pre>` : ''}${c.foto ? `<img src="${c.foto}" alt="La pantalla al acabar esos pasos" loading="lazy">` : ''}</details></li>`).join('')}</ul></div>
${e.archivos ? `<h3>Cómo se hace</h3><p>${seguro(e.idea)}</p><ol class="hazlo">${e.archivos.map((a) => `<li><h4>${seguro(a.archivo)}${a.nuevo ? ' <small>(archivo nuevo)</small>' : ''}</h4>${a.trozos.map((x) => `<div class="trozo"><p>${seguro(x.que)} <span class="porque">${seguro(x.porque)}</span></p><pre class="parche" tabindex="0">${parche(x.texto)}</pre></div>`).join('')}</li>`).join('')}</ol>
<h3>Dónde es fácil equivocarse</h3><p>${seguro(e.cuidado)}</p><h3>Lo que te pueden preguntar</h3><div class="preguntas">${e.preguntas.map((q) => `<details><summary>${seguro(q.pregunta)}</summary><p>${seguro(q.respuesta)}</p></details>`).join('')}</div>
<h3>Para tenerlo en tu proyecto</h3><p>Guarda antes una copia. Los ejercicios están hechos uno encima de otro: si quieres varios, ponlos en orden.</p>${orden(carpeta, join(destino, `ejercicio-${e.numero}.patch`))}` : '<p>Hermes no ha conseguido que funcione entero, así que aquí no hay solución.</p>'}</article>`).join('')}</main>
<footer>Hecho por Hermes y Qwen4 en este PC. Tu proyecto sigue como estaba. ${app ? `La copia con todo hecho se puede abrir con Android Studio: ${seguro(copia)}` : ''}</footer>
${COPIA}`, bien === ejercicios.length ? 'bien' : ''));
  return f;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const cosas = process.argv.slice(2).filter((x) => !x.startsWith('--')), numeros = cosas.filter((x) => /^\d+$/.test(x)).map(Number), ruta = cosas.find((x) => !/^\d+$/.test(x)), suyo = ruta && resolve(ruta), donde = suyo && (existsSync(join(suyo, 'examen.json')) ? suyo : ultima('simulacros', nombreDe(suyo), 'examen.json'));
  if (!donde) { console.log(ruta ? 'Ese proyecto todavía no tiene ningún examen de práctica. Arrástralo antes a simulacro.bat.' : 'Falta la carpeta del proyecto.'); process.exit(1); }
  const examen = JSON.parse(readFileSync(join(donde, 'examen.json'), 'utf8'));
  await enciende(esApp(examen.carpeta));
  const { ejercicios, pagina: f } = await soluciona({ examen, numeros, destino: join(donde, `solucion-${new Date().toLocaleString('sv-SE').replace(/[ :]/g, '-').slice(0, 16)}`) }).finally(apaga);
  console.log(`\n${ejercicios.filter((e) => e.estado === 'resuelto').length} de ${ejercicios.length} resueltos\n${f}`);
  if (process.argv.includes('--abre')) spawn('explorer.exe', [f]);
}
