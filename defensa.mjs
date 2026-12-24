// La Defensa: las diapositivas para defender un proyecto, en un PowerPoint que se puede editar, con lo que hay que decir en cada una y una demostración paso a paso.
// Todo sale de lo que ya han averiguado las otras: la Memoria (lo que hay en el código), el Manual (pasos que se sabe que funcionan) y Testarudo (lo que falla).
// node defensa.mjs CARPETA [minutos] [--abre]     Si aún no tiene la Memoria, la escribe antes.
import { execFileSync, spawn } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { copyFile, mkdir, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { dirname, extname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { codigo, nombreDe } from './codigo.mjs';
import { enteroDe, frase, junta, objeto } from './doble.mjs';
import { leidas, seguro } from './informe.mjs';
import { enciende, pregunta } from './testarudo.mjs';

const AQUI = dirname(fileURLToPath(import.meta.url)), { chromium } = createRequire('D:/IA/agentes/navegador/package.json')('playwright');
const json = (f) => (existsSync(f) ? JSON.parse(readFileSync(f, 'utf8')) : undefined);
/** La última carpeta que dejó una herramienta para ese proyecto. */
export const ultima = (donde, nombre, hoja) => { const d = join(AQUI, donde); return existsSync(d) ? readdirSync(d).sort().map((x) => join(d, x)).findLast((x) => x.slice(0, -17) === join(d, nombre) && existsSync(join(x, hoja))) : undefined; };

/** Lo que dura cada una, en minutos, si la defensa es de quince. */
const DURA = { portada: 0.4, que: 0.8, pantallas: 1, partes: 1.4, tecnologias: 1, datos: 1.4, camino: 2, demo: 4, decisiones: 1.6, pruebas: 0.7, mejoras: 0.7, fin: 0 };
const PALABRAS = 125; // las que se dicen en un minuto hablando despacio
// Lo que en un navegador no se puede enseñar, y cómo se sabe que el programa lo usa
const APARATO = { 'la cámara': /@capacitor\/camera|permission\.CAMERA|ACTION_IMAGE_CAPTURE/, 'la ubicación': /@capacitor\/geolocation|ACCESS_FINE_LOCATION/, 'la voz': /speech-recognition|RECORD_AUDIO|RecognizerIntent/, 'agitar el móvil': /@capacitor\/motion|TYPE_ACCELEROMETER/ };
// Lo que trae cualquier proyecto recién creado no cuenta nada de este
const DE_SERIE = /^(php|androidx\.(activity|appcompat|constraintlayout|core)|com\.google\.android\.material|typescript|vite|eslint|rxjs|@fontsource|ionicons|phpdocumentor|phpstan)$/, propias = (p) => { const l = p.tecnologias.filter((x) => !DE_SERIE.test(x.nombre)); return l.length > 2 ? l : p.tecnologias; };
/** Le quita a cada texto lo que sobre al final. */
const sin = (x, cola) => (typeof x === 'string' ? x.replace(cola, '') : Array.isArray(x) ? x.map((y) => sin(y, cola)) : x && typeof x === 'object' ? Object.fromEntries(Object.entries(x).map(([k, v]) => [k, sin(v, cola)])) : x);
const VOZ = 'Escribe en castellano, claro y sin adornos (nada de «robusto», «innovador», «potente» ni «moderno», ni frases hechas). No cuentes nada que no esté delante de ti.';

/** Prepara la defensa con lo que saben la memoria, el manual y la última sesión de Testarudo de ese proyecto. `cuenta`: con la que se entra en el servidor de mentira, si el manual se hizo con él. */
export async function defensa({ memoria, carpetas, manual, sesion, cuenta, destino, minutos = 15, pide = pregunta, avisa = console.log }) {
  const m = json(join(memoria, 'memoria.json')), man = manual && json(join(manual, 'manual.json')), partes = m.partes.map((p, i) => ({ ...p, carpeta: carpetas[i] }));
  await mkdir(destino, { recursive: true });
  let n = 0;
  const trae = async (de) => { const a = `foto-${++n}${extname(de)}`; await copyFile(de, join(destino, a)); return a; };
  const pantallas = partes.flatMap((p) => p.pantallas.map((x) => ({ ...x, foto: join(memoria, x.foto) }))), tablas = partes.flatMap((p) => p.tablas), api = partes.flatMap((p) => p.api.flatMap((g) => g.llamadas.map((x) => ({ ...x, parte: p }))));
  const clave = (x) => `${x.metodo} ${x.ruta}`.trim(), archivos = partes.flatMap((p) => p.codigo.map((x) => ({ ...x, clave: `${p.nombre}/${x.archivo}`, parte: p })));
  // Todo lo que se sabe va siempre delante y es lo mismo en todas las preguntas: así Qwen4 solo lo lee una vez
  const sabe = `Esto es lo que se sabe de un proyecto que se llama ${m.nombre}, que unos alumnos van a defender delante de sus profesores.\n${m.que}\n\nSe puede:\n${m.hace.map((x) => `- ${x}`).join('\n')}\n\n${partes.map((p) => `=== ${p.tipo} (${p.nombre})\n${p.que}\nHecho con ${p.tecnologias.map((x) => `${x.titulo} ${x.version} (${x.para})`).join('; ')}\n${[...p.pantallas.map((x) => `Pantalla ${x.nombre}: ${x.que}`), ...p.api.flatMap((g) => g.llamadas.map((x) => `${clave(x)}: ${x.que}`)), ...p.tablas.map((t) => `Tabla ${t.nombre}: ${t.que}`), ...p.codigo.map((x) => `${p.nombre}/${x.archivo}: ${x.que}`)].join('\n').slice(0, 16000)}`).join('\n\n')}\n\n${VOZ}\n\n---\n\n`;
  const pregunta = async (texto, forma, fotos = []) => sin(await pide(sabe + texto, fotos, objeto(forma), { tope: 8000 }), /['"\s,]+$/); // a veces deja una comilla suelta
  const dias = [], pon = (tipo, d) => dias.push({ tipo, ...sin(d, /(?<!\.)\.$/) });

  avisa('Elijo qué contar');
  const nombres = [...new Set(pantallas.map((x) => x.nombre))], cuantas = Math.min(m.movil ? 4 : 3, nombres.length), titulo = (de) => frase(`El título de la diapositiva ${de}: una frase que ya cuenta lo importante, de 4 a 9 palabras. Nada de «Arquitectura» o «Tecnologías» a secas`);
  const l = await pregunta('Prepara las diapositivas. En cada una se lee poco: lo demás se dice hablando.', {
    lema: frase('Para la portada, debajo del nombre y sin repetirlo: lo que se hace con él, de 4 a 8 palabras, empezando por un verbo'), que: frase('Qué es y para quién, en una sola frase de 12 a 22 palabras que se entienda a la primera'),
    ...(cuantas && { elegidas: { type: 'array', minItems: Math.min(cuantas + 2, nombres.length), maxItems: Math.min(cuantas + 2, nombres.length), description: 'Las pantallas que mejor enseñan lo que se hace con el programa, todas distintas y la mejor la primera. La de entrar y la de registrarse, solo si no hay otras', items: objeto({ cual: { type: 'string', enum: nombres }, pie: frase('Qué se hace ahí, de 2 a 5 palabras') }) }, titulo_pantallas: titulo('que enseña algunas de esas pantallas, sin decir cuántas') }),
    tecnologias: { ...objeto(Object.fromEntries(partes.map((p) => [p.nombre, { type: 'array', minItems: Math.min(2, p.tecnologias.length), maxItems: 4, items: objeto({ cual: { type: 'string', enum: [...new Set(propias(p).map((x) => x.titulo))] }, para: frase('Para qué, de 3 a 7 palabras') }) }]))), description: 'Las que más se notan al usarlo o al leer su código' }, titulo_tecnologias: titulo('de las tecnologías'),
    ...(tablas.length > 1 && { titulo_datos: titulo(`con el dibujo de la base de datos, que tiene ${tablas.length} tablas y es lo único que se ve en ella`) }),
  });
  // La primera es para la portada y la segunda para la siguiente; si hay pocas, se repiten
  const elegidas = [...new Map((l.elegidas ?? []).map((x) => [x.cual, x])).values()], suya = async (x) => x && trae(pantallas.find((p) => p.nombre === x.cual).foto);
  pon('portada', { titulo: m.nombre, texto: l.lema, foto: (await suya(elegidas[0])) ?? (m.portada && (await trae(join(memoria, m.portada)))) });
  pon('que', { titulo: l.que, foto: await suya(elegidas[1]) });
  if (elegidas.length) pon('pantallas', { titulo: l.titulo_pantallas, fotos: await Promise.all((elegidas.length > cuantas + 1 ? elegidas.slice(2) : elegidas).map(async (x) => ({ foto: await suya(x), pie: x.pie }))) });
  // PowerPoint no abre los SVG. Lo que enseña el dibujo solo lo puede contar quien lo mira
  const dibujo = m.dibujos.find((x) => !/\.svg$/i.test(x)), una = (p) => `${/^Servidor/.test(p.tipo) ? 'un' : 'una'} ${p.tipo[0].toLowerCase()}${p.tipo.slice(1)}`, suyas = partes.length > 1 ? new Intl.ListFormat('es').format(partes.map(una)) : `${una(partes[0])} por dentro`;
  if (dibujo) avisa('Miro el dibujo de cómo está montado');
  const { ve } = dibujo ? await pregunta('La imagen es el dibujo de cómo está montado el programa. Cuenta lo que enseña siguiendo sus flechas, desde quien lo usa hasta donde se guardan las cosas.', { ve: frase('Unas 100 palabras, solo con lo que se lee en el dibujo y sin direcciones IP') }, [readFileSync(join(memoria, dibujo))]) : {};
  if (dibujo || partes.length > 1) pon('partes', { titulo: `${suyas[0].toUpperCase()}${suyas.slice(1)}`, ...(dibujo ? { foto: await trae(join(memoria, dibujo)), ve } : { puntos: partes.map((p) => ({ titulo: p.tipo, texto: p.que })) }) });
  pon('tecnologias', { titulo: l.titulo_tecnologias, columnas: partes.map((p) => ({ titulo: p.tipo, filas: [...new Map(l.tecnologias[p.nombre].map((x) => [x.cual, x.para]))] })) });
  if (l.titulo_datos) { const p = partes.find((x) => x.tablas.length > 1); pon('datos', { titulo: l.titulo_datos, foto: await trae(join(memoria, 'base-de-datos-1.png')), grupos: p.areas.length > 1 ? p.areas.map((a) => ({ nombre: a.nombre, tablas: a.tablas.length })) : [], cuales: p.areas.map((a) => `${a.nombre || 'Las tablas'}: ${a.tablas.join(', ')}`) }); }

  // Una petición, desde que se pulsa el botón hasta que se guarda: lo que más se pregunta
  const envios = api.filter((x) => /POST|PUT/.test(x.metodo) && !/login|registro|gestion|admin/i.test(x.ruta));
  if (envios.length) {
    avisa('Sigo una petición de punta a punta');
    const { cual } = await pregunta('Elige la petición que mejor sirve para explicar cómo funciona el proyecto por dentro, de la pantalla a la base de datos.', { cual: { type: 'string', enum: envios.map(clave) } }), x = envios.find((e) => clave(e) === cual);
    const corto = x.ruta.split('/').filter((t) => t && !t.startsWith('{') && t !== 'api')[0], del = (p, si) => { const cod = codigo(p.carpeta); return cod.archivos().filter(si).map((a) => [p, cod, a]); };
    const otras = partes.filter((p) => p !== x.parte), llaman = otras.flatMap((p) => p.codigo.filter((f) => readFileSync(join(p.carpeta, f.archivo), 'utf8').includes(corto)).slice(0, 5).map((f) => [p, codigo(p.carpeta), f.archivo]));
    const lee = [...llaman, ...del(x.parte, (a) => a === x.archivo)], texto = lee.map(([p, cod, a]) => junta(cod, [a], 14000).replace(`=== ${a}`, `=== ${p.nombre}/${a}`)).join('\n').slice(0, 60000);
    const r = await pregunta(`Este es el código por donde pasa ${cual}:\n\n${texto}\n\nCuenta qué pasa desde que la persona pulsa el botón hasta que se guarda y lo ve en la pantalla, en orden y en 4 o 5 pasos. Si varias apps hacen esta petición, sigue solo una.`, { pasos: { type: 'array', minItems: 4, maxItems: 5, items: objeto({ que: frase('Qué pasa, de 5 a 14 palabras, en presente'), archivo: { type: 'string', enum: lee.map(([p, , a]) => `${p.nombre}/${a}`) } }) }, titulo: titulo('con esos pasos') });
    pon('camino', { titulo: r.titulo, texto: cual, pasos: r.pasos });
  }
  // La demostración: solo con apartados del manual, que un programa ha repetido y salen siempre igual
  if (man?.apartados.length) {
    const todo = partes.flatMap((p) => codigo(p.carpeta).archivos().map((a) => [`${p.nombre}/${a}`, readFileSync(join(p.carpeta, a), 'utf8')])), aparato = Object.keys(APARATO).map((k) => [k, todo.filter(([, t]) => APARATO[k].test(t)).map(([a]) => a)]).filter(([, l]) => l.length);
    const { titulo: t, elegidos, movil } = await pregunta(`Vais a enseñar el programa en directo durante unos ${Math.round((DURA.demo * minutos) / 15)} minutos. Esto es lo que se puede enseñar, y se ha comprobado que funciona. Lo que haga falta antes de cada cosa (entrar, llegar a la pantalla) se hace sin que lo elijas:\n${man.apartados.map((a) => `- ${a.titulo}: ${a.para}`).join('\n')}\n\nElige las tres o cuatro que mejor enseñan todo lo que se puede hacer, en el orden en que se enseñan mejor. Que cada una sea de algo distinto y que acabe consiguiendo algo, no solo mirando.${aparato.length ? `\n\nY con un móvil de verdad en la mano, además: ${aparato.map(([k, l]) => `${k} (${l.join(', ')})`).join('; ')}. Di cómo se enseña cada cosa según lo que hacen esos archivos.` : ''}`, { elegidos: { type: 'array', minItems: Math.min(3, man.apartados.length), maxItems: 4, items: { type: 'string', enum: man.apartados.map((a) => a.titulo) } }, ...(aparato.length && { movil: objeto(Object.fromEntries(aparato.map(([k]) => [k, frase('En qué pantalla se nota y qué hay que hacer para enseñarlo, de 8 a 20 palabras. Si no se nota en ninguna, dónde acaba y cómo se comprueba')]))) }), titulo: titulo('de la demostración, que es solo eso') });
    const van = [...new Set(elegidos)].map((x) => man.apartados.find((a) => a.titulo === x)).sort((a, b) => man.apartados.indexOf(a) - man.apartados.indexOf(b));
    // Los pasos de cada una, con los de lo que hace falta antes. A lo primero de todo (entrar) no se vuelve, y si se está en otra pantalla se dice a cuál hay que ir
    const cadena = (a) => [...(a.tras >= 0 ? cadena(man.apartados[a.tras]) : []), a], hechos = new Set(), pantalla = (r) => pantallas.find((x) => x.ruta === r?.replace(/\d+/g, '{id}'))?.nombre;
    let sitio;
    const pasos = (a) => {
      const l = cadena(a), sigue = l.findLastIndex((x) => hechos.has(x) && x.ruta === sitio), faltan = l.slice(sigue >= 0 ? sigue + 1 : hechos.has(l[0]) ? 1 : 0), desde = faltan[0]?.escenas[0].ruta, ve = hechos.size && desde !== sitio && pantalla(desde);
      for (const x of faltan) hechos.add(x);
      sitio = a.ruta;
      return [...(ve ? [`Ve a la pantalla «${ve}»`] : []), ...faltan.flatMap((x) => x.escenas.flatMap((e) => e.pasos.map((p) => p.dicho)))];
    };
    pon('demo', { titulo: t, ...(movil && { movil }), foto: await trae(join(manual, van.at(-1).foto)), partes: van.map((a) => ({ titulo: a.titulo, final: a.final, pasos: pasos(a) })) });
  }
  // Tres cosas de dentro que merece la pena contar: primero se eligen y luego se explican con su archivo delante
  avisa('Busco lo que merece la pena contar del código');
  const { tres } = await pregunta('Elige los tres archivos con la solución técnica más interesante de contar a un profesor: algo que costó pensar, no lo que viene hecho ni lo que hace todo el mundo. Que sean de cosas distintas.', { tres: { type: 'array', minItems: Math.min(3, archivos.length), maxItems: 3, items: { type: 'string', enum: archivos.map((x) => x.clave) } } });
  const ven = [...new Set(tres)].map((k) => archivos.find((x) => x.clave === k)), dice = await pregunta(`Este es su código:\n\n${ven.map((x) => junta(codigo(x.parte.carpeta), [x.archivo], 16000).replace(`=== ${x.archivo}`, `=== ${x.clave}`)).join('\n')}\n\nExplica lo más interesante de cada uno.`, { cosas: objeto(Object.fromEntries(ven.map((x) => [x.clave, objeto({ titulo: frase('Qué problema resuelve, de 4 a 10 palabras'), texto: frase('Cómo lo hace, de 12 a 25 palabras') })]))), titulo: titulo('que cuenta esas cosas') });
  pon('decisiones', { titulo: dice.titulo, puntos: ven.map((x) => ({ ...dice.cosas[x.clave], archivo: x.clave })) });
  const pruebas = partes.flatMap((p) => p.pruebas.filter((x) => x.nombres)), total = pruebas.reduce((s, x) => s + x.nombres.length, 0), mal = pruebas.reduce((s, x) => s + x.mal, 0);
  if (total) {
    const van = pruebas.toSorted((a, b) => b.nombres.length - a.nombres.length).slice(0, 5), { corto } = await pregunta(`Estos son los archivos de pruebas automáticas:\n${van.map((x) => `- ${x.archivo}: ${x.que}`).join('\n')}\n\nDi muy en corto qué comprueba cada uno.`, { corto: objeto(Object.fromEntries(van.map((x) => [x.archivo, frase('Lo que comprueba, de 3 a 8 palabras y sin paréntesis. Empieza por un nombre, no por un verbo: «Precios con céntimos y sin ellos»')]))) });
    pon('pruebas', { titulo: `${total} pruebas automáticas${mal ? `, y ${mal} no pasan` : ', y pasan todas'}`, puntos: van.map((x) => ({ titulo: corto[x.archivo], archivo: `${x.nombres.length} en ${x.archivo.split('/').at(-1)}` })) });
  }
  const fallos = (sesion?.fallos ?? []).filter((f) => f.ahora?.estado !== 'ya no');
  if (fallos.length) { const r = await pregunta(`Al probar el programa han salido estos fallos, que siguen sin arreglar:\n${fallos.map((f) => `- ${f.titulo}`).join('\n')}\n\nPara la diapositiva de lo que queda por hacer, di los que más importan a quien lo usa como cosas que se van a mejorar.`, { puntos: { type: 'array', minItems: Math.min(2, fallos.length), maxItems: 4, items: frase('Una mejora, de 5 a 12 palabras, empezando por un verbo') }, titulo: titulo('con esas mejoras') }); pon('mejoras', { titulo: r.titulo, puntos: r.puntos.map((titulo) => ({ titulo })) }); }
  pon('fin', { titulo: '¿Preguntas?', texto: m.nombre });

  // Lo que se dice en cada una, de una vez para que no se repita, y ajustado al tiempo que hay
  avisa('Escribo lo que hay que decir');
  const reparto = dias.map((d) => DURA[d.tipo]), por = minutos / reparto.reduce((a, b) => a + b), hablan = dias.filter((d) => !['demo', 'fin'].includes(d.tipo));
  dias.forEach((d, i) => { d.segundos = Math.round(reparto[i] * por * 60); });
  const guion = await pregunta(`Estas son las diapositivas ya hechas:\n${dias.map((d) => `[${d.tipo}] ${[d.titulo, d.texto, ...(d.fotos ?? []).map((x) => x.pie), ...(d.columnas ?? []).flatMap((c) => [c.titulo, ...c.filas.map((f) => f.join(': '))]), ...(d.cuales ?? []), d.ve && `Lo que se ve en el dibujo: ${d.ve}`, ...(d.pasos ?? []).map((x) => `${x.que} (${x.archivo})`), ...(d.puntos ?? []).map((x) => [x.titulo, x.texto, x.archivo].filter(Boolean).join('. ')), ...(d.partes ?? []).map((x) => x.titulo)].filter(Boolean).join(' | ')}`).join('\n')}\n\nEscribe lo que dicen los alumnos en cada una. Que suene a alguien hablando de lo que ha hecho («hemos», «aquí se ve»), con frases cortas. Que no lea la diapositiva: que la explique. No repitas en una lo que ya se ha dicho en otra. No te inventes por qué lo hicisteis así ni lo que os costó.`,
    Object.fromEntries(hablan.map((d) => [d.tipo, frase(`Lo que se dice: unas ${Math.max(25, Math.round((d.segundos / 60) * PALABRAS))} palabras`)])));
  for (const d of hablan) d.notas = guion[d.tipo];
  for (const d of dias.filter((x) => x.tipo === 'demo')) d.notas = `${cuenta && d.partes.some((a) => a.pasos.some((x) => x.includes(cuenta))) ? `«${cuenta}» es la cuenta del servidor de mentira con el que se hizo el manual: con el de verdad, entrad con una vuestra.\n\n` : ''}${d.partes.map((a) => `${a.titulo}\n${a.pasos.map((x, i) => `${i + 1}. ${x}`).join('\n')}\nSe ve: ${a.final}`).join('\n\n')}${d.movil ? `\n\nCon un móvil de verdad (en el navegador no se puede enseñar):\n${Object.entries(d.movil).map(([k, v]) => `- ${k[0].toUpperCase()}${k.slice(1)}: ${v}`).join('\n')}` : ''}\n\nSi algo no va en directo, poned el vídeo del manual.`;
  await writeFile(join(destino, 'defensa.json'), JSON.stringify({ nombre: m.nombre, marca: m.marca, movil: m.movil, minutos, dias }, null, 1));
  return pintaDefensa(destino);
}

const LETRA = '"Segoe UI",system-ui,sans-serif', FUERTE = '"Segoe UI Semibold","Segoe UI",system-ui,sans-serif';
const DIAS = `*{box-sizing:border-box}body{margin:0;--tinta:#1a1d24;--floja:#555b68;--raya:#d9dce3}
.dia{width:1280px;height:720px;position:relative;overflow:hidden;background:#fff;color:var(--tinta);padding:64px 80px;font:24px/1.35 ${LETRA}}
.dia h2,.dia h1,.dia p,.dia b,.dia small{margin:0;display:block}.dia h2{font:400 44px/1.12 ${FUERTE};letter-spacing:0;max-width:1080px;text-wrap:balance}.dia img{display:block}
.dia .floja{color:var(--floja)}.dia code{font:17px/1.4 Consolas,monospace;color:var(--floja);display:block}.dia b{font:400 26px/1.25 ${FUERTE}}
.llena{background:var(--marca);color:#fff}.llena h1{font:400 104px/1 ${FUERTE};width:640px}.portada p{font-size:32px;line-height:1.25;width:600px;margin-top:24px}.portada .gente{position:absolute;left:80px;bottom:64px;margin:0;font-size:22px;width:600px}
.lado{position:absolute;right:96px;top:64px;height:592px;object-fit:cover;object-position:top}.movil .lado{width:274px;border-radius:26px}.portada .lado{top:96px;height:680px;border-radius:26px 26px 0 0}.movil .portada .lado{width:340px;right:120px}body:not(.movil) .lado{width:560px;height:420px;top:150px;right:80px;border-radius:12px}
.que h2{font-size:52px;line-height:1.18;width:700px}.que{display:flex;align-items:center}
.pantallas .fila{display:flex;gap:48px;margin-top:40px}.pantallas figure{margin:0}.movil .pantallas figure{width:216px}.movil .pantallas img{width:216px;height:432px;object-fit:cover;object-position:top;border-radius:20px;outline:1px solid var(--raya)}.pantallas p{margin-top:14px;font-size:21px;line-height:1.3}
body:not(.movil) .pantallas .fila{gap:32px}body:not(.movil) .pantallas figure{width:352px}body:not(.movil) .pantallas img{width:352px;height:240px;object-fit:cover;object-position:top;border-radius:10px}
.ancha img{max-width:1120px;max-height:490px;margin:32px auto 0}.alta h2{width:440px;font-size:40px}.alta .plano{position:absolute;right:56px;top:40px;height:640px;max-width:700px;object-fit:contain}.alta ul{list-style:none;padding:0;margin:44px 0 0;width:380px;display:grid;gap:14px}.alta li{display:grid;grid-template-columns:20px 1fr auto;gap:14px;align-items:center}.alta li p{font-size:23px}.alta i{width:20px;height:20px;border-radius:5px}
.columnas{display:grid;grid-auto-flow:column;grid-auto-columns:1fr;gap:56px;margin-top:44px}.columnas h3{font:400 21px/1.3 ${LETRA};color:var(--floja);margin:0;padding-bottom:12px;border-bottom:2px solid var(--marca)}.columnas div>div{margin-top:20px}.columnas p{font-size:20px;color:var(--floja)}
.pasos{list-style:none;margin:36px 0 0;padding:0}.pasos li{display:grid;grid-template-columns:44px 1fr;gap:0 20px;padding:14px 0;border-bottom:1px solid var(--raya)}.pasos li:last-child{border:0}.pasos .n{font:400 34px/1.1 ${FUERTE};color:var(--marca)}.pasos p{font-size:25px;line-height:1.3}.pasos code{grid-column:2}
.puntos{margin-top:40px;display:grid;gap:30px}.puntos p{margin-top:6px;max-width:980px}.puntos code{margin-top:8px}.pruebas .puntos{gap:22px}.mejoras .puntos{gap:34px}.mejoras b{font-size:32px}.pruebas b{font:24px/1.35 ${LETRA}}.pruebas code{margin-top:2px}
.demo h2{width:640px}.demo .pasos{width:660px}.demo .pasos li{padding:20px 0}.demo .pasos p{font-size:30px}
.apretada :is(.fila,.columnas,.pasos,.puntos,ul){zoom:.8}
.fin{display:grid;align-content:center}.fin h1{font-size:96px;width:900px}.fin p{font-size:32px;margin-top:20px}
.dia .num{position:absolute;right:32px;bottom:22px;font-size:15px;color:var(--floja);width:40px;text-align:right}`;
const COLORES = ['#257de0', '#f47230', '#00b894', '#f2a600', '#ee7fac', '#6a4ce2']; // los del dibujo de la base de datos
const t = (x) => seguro(x ?? ''), T = 'data-t', foto = (f, clase = '', dice = '') => (f ? `<img src="${encodeURIComponent(f)}" alt="${t(dice)}"${clase && ` class="${clase}"`}>` : '');
const PUNTOS = (l) => `<div class="puntos">${l.map((x) => `<div><b ${T}>${t(x.titulo)}</b>${x.texto ? `<p class="floja" ${T}>${t(x.texto)}</p>` : ''}${x.archivo ? `<code ${T}>${t(x.archivo)}</code>` : ''}</div>`).join('')}</div>`;
const PASOS = (l) => `<ol class="pasos">${l.map((x, i) => `<li data-raya><span class="n" ${T}>${i + 1}</span><p ${T}>${t(x.que)}</p>${x.archivo ? `<code ${T}>${t(x.archivo)}</code>` : ''}</li>`).join('')}</ol>`;
const DIA = {
  portada: (d) => `<h1 ${T}>${t(d.titulo)}</h1><p ${T}>${t(d.texto)}</p><p class="gente" ${T}>Nombre y apellidos de cada uno</p>${foto(d.foto, 'lado', `${d.titulo} al abrirlo`)}`,
  que: (d) => `<h2 ${T}>${t(d.titulo)}</h2>${foto(d.foto, 'lado', 'Una de sus pantallas')}`,
  pantallas: (d) => `<h2 ${T}>${t(d.titulo)}</h2><div class="fila">${d.fotos.map((x) => `<figure>${foto(x.foto, '', x.pie)}<p ${T}>${t(x.pie)}</p></figure>`).join('')}</div>`,
  partes: (d) => `<h2 ${T}>${t(d.titulo)}</h2>${d.foto ? foto(d.foto, 'plano', 'Cómo se conectan las partes') : PUNTOS(d.puntos)}`,
  tecnologias: (d) => `<h2 ${T}>${t(d.titulo)}</h2><div class="columnas">${d.columnas.map((c) => `<div><h3 ${T} data-raya>${t(c.titulo)}</h3>${c.filas.map(([a, b]) => `<div><b ${T}>${t(a)}</b><p ${T}>${t(b)}</p></div>`).join('')}</div>`).join('')}</div>`,
  datos: (d) => `<h2 ${T}>${t(d.titulo)}</h2>${d.grupos.length ? `<ul>${d.grupos.map((g, i) => `<li><i data-raya style="background:${COLORES[i] ?? '#8a90a0'}"></i><p ${T}>${t(g.nombre)}</p><p class="floja" ${T}>${g.tablas}</p></li>`).join('')}</ul>` : ''}${foto(d.foto, 'plano', 'El dibujo de la base de datos')}`,
  camino: (d) => `<h2 ${T}>${t(d.titulo)}</h2>${PASOS(d.pasos)}`,
  demo: (d) => `<h2 ${T}>${t(d.titulo)}</h2>${PASOS([...d.partes.map((a) => ({ que: a.titulo })), ...(d.movil ? [{ que: `Con el móvil en la mano: ${new Intl.ListFormat('es').format(Object.keys(d.movil))}` }] : [])])}${foto(d.foto, 'lado', 'Cómo acaba la demostración')}`,
  fin: (d) => `<h1 ${T}>${t(d.titulo)}</h1><p ${T}>${t(d.texto)}</p>`,
};
const LISTA = (d) => `<h2 ${T}>${t(d.titulo)}</h2>${PUNTOS(d.puntos)}`, LLENAS = new Set(['portada', 'fin']);

/** Dónde ha quedado cada cosa de cada diapositiva, para ponerla igual en el PowerPoint. Se ejecuta dentro de la página. */
const mide = () => {
  // El corte de línea de los títulos, para que en el PowerPoint sea el mismo
  const conCortes = (e) => { const r = document.createRange(), n = e.firstChild; let y, s = ''; for (const p of n.data.matchAll(/\S+/g)) { r.setStart(n, p.index); r.setEnd(n, p.index + p[0].length); const t = r.getBoundingClientRect().top; s += (y === undefined ? '' : t > y + 5 ? '\v' : ' ') + p[0]; y = t; } return s; };
  const rgb = (c) => { const x = document.createElement('canvas').getContext('2d', { willReadFrequently: true }); x.fillStyle = c; x.fillRect(0, 0, 1, 1); return [...x.getImageData(0, 0, 1, 1).data].slice(0, 3); };
  return [...document.querySelectorAll('.dia')].map((d) => {
    const o = d.getBoundingClientRect(), caja = (e) => { const c = e.getBoundingClientRect(); return [c.x - o.x, c.y - o.y, c.width, c.height]; };
    return {
      fondo: rgb(getComputedStyle(d).backgroundColor),
      textos: [...d.querySelectorAll('[data-t]')].map((e) => { const s = getComputedStyle(e); return { caja: caja(e), titulo: /^h[12]$/.test(e.localName), lado: s.textAlign, alto: parseFloat(s.lineHeight) * e.currentCSSZoom, sobra: e.scrollWidth - e.clientWidth, trozos: [{ texto: /^h[12]$/.test(e.localName) ? conCortes(e) : e.textContent, letra: parseFloat(s.fontSize) * e.currentCSSZoom, fuente: s.fontFamily.split(',')[0].replaceAll('"', ''), negrita: Number(s.fontWeight) > 600, color: rgb(s.color) }] }; }),
      fotos: [...d.querySelectorAll('img')].map((e) => {
        const c = caja(e), s = getComputedStyle(e), [w, h] = [e.naturalWidth, e.naturalHeight], k = (s.objectFit === 'cover' ? Math.max : Math.min)(c[2] / w, c[3] / h), [vw, vh] = [w * k, h * k];
        if (s.objectFit === 'contain') return { src: e.src, dice: e.alt, caja: [c[0] + (c[2] - vw) / 2, c[1] + (c[3] - vh) / 2, vw, vh], corte: [0, 0, 0, 0], redondo: 0 };
        const fuera = Math.max(0, c[1] + c[3] - o.height), alto = c[3] - fuera; // lo que se sale por abajo se recorta: en PowerPoint se vería fuera
        return { src: e.src, dice: e.alt, caja: [c[0], c[1], c[2], alto], corte: [(vw - c[2]) / 2 / vw, 0, (vw - c[2]) / 2 / vw, 1 - alto / vh], redondo: fuera ? 0 : parseFloat(s.borderTopLeftRadius) * e.currentCSSZoom || 0 };
      }),
      rayas: [...d.querySelectorAll('[data-raya]')].flatMap((e) => { const s = getComputedStyle(e), c = caja(e), g = parseFloat(s.borderBottomWidth) * e.currentCSSZoom; return e.localName === 'i' ? [{ caja: c, color: rgb(s.backgroundColor) }] : g ? [{ caja: [c[0], c[1] + c[3] - g, c[2], g], color: rgb(s.borderBottomColor) }] : []; }),
      mal: [...d.querySelectorAll('[data-t],.plano')].filter((e) => { const [x, y, w, h] = caja(e); return x < 0 || y < 0 || x + w > 1281 || y + h > 700 || e.scrollWidth > e.clientWidth + 2; }).map((e) => (e.textContent || e.alt).slice(0, 60)),
    };
  });
};

const GUION = `:root{color-scheme:light dark;--fondo:light-dark(#fff,#14161b);--tinta:light-dark(#1a1d24,#eceef2);--floja:light-dark(#555b68,#a7adba);--raya:light-dark(#d9dce3,#343944)}*{box-sizing:border-box}
body{margin:0;background:var(--fondo);color:var(--tinta);font:1.0625rem/1.6 ${LETRA}}main{width:min(76rem,100% - 2.5rem);margin:0 auto;padding:clamp(2rem,5vw,4rem) 0}h1{font:600 clamp(2rem,5vw,3.25rem)/1.05 ${LETRA};letter-spacing:-.025em;margin:0}main>p{max-width:65ch;margin:1rem 0 0;color:var(--floja);text-wrap:pretty}
article{display:grid;grid-template-columns:minmax(0,30rem) minmax(0,1fr);gap:1rem 2.5rem;margin-top:3rem}article img{display:block;width:100%;height:auto;border-radius:6px;box-shadow:0 0 0 1px var(--raya)}h2{font-size:1rem;margin:0 0 .4rem;font-weight:600}h2 span{color:var(--floja);font-weight:400;margin-left:.5em}article p{margin:0;max-width:62ch;white-space:pre-line;text-wrap:pretty}
@media (max-width:52rem){article{grid-template-columns:minmax(0,1fr)}}@page{size:A4;margin:15mm}
@media print{body{font-size:10.5pt;line-height:1.45}main{width:auto;padding:0}article{grid-template-columns:72mm 1fr;gap:6mm;margin-top:7mm;break-inside:avoid}article img{box-shadow:none;border:1px solid var(--raya)}}`;
const reloj = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

/** Pinta la defensa de esa carpeta (sale entera de defensa.json): el PowerPoint, su PDF y la hoja con lo que hay que decir. */
export async function pintaDefensa(destino) {
  const m = json(join(destino, 'defensa.json')), nombre = m.nombre.replace(/[\\/:*?"<>|\s]+/g, ' ').trim(), dias = join(destino, 'diapositivas.html'), html = join(destino, 'index.html'), pptx = join(destino, `Defensa de ${nombre}.pptx`), pdf = join(destino, `Defensa de ${nombre}.pdf`), guion = join(destino, `Guion de ${nombre}.pdf`);
  await writeFile(dias, `<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><title>Defensa de ${t(m.nombre)}</title><style>@page{size:1280px 720px;margin:0}@media print{.dia{break-after:page}}${DIAS}</style></head><body style="--marca:${m.marca}"${m.movil ? ' class="movil"' : ''}>${m.dias.map((d, i) => `<section class="dia ${d.tipo}${LLENAS.has(d.tipo) ? ' llena' : ''}" lang="es">${(DIA[d.tipo] ?? LISTA)(d)}${LLENAS.has(d.tipo) ? '' : `<p class="num" ${T}>${i + 1}</p>`}</section>`).join('\n')}</body></html>`);
  const nav = await chromium.launch();
  let mal;
  try {
    const p = await nav.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1.5 });
    await p.goto(pathToFileURL(dias).href);
    // Los dibujos anchos van debajo del título; los altos, al lado
    await p.evaluate(() => { for (const e of document.querySelectorAll('.plano')) e.closest('.dia').classList.add(e.naturalWidth / e.naturalHeight > 1.5 ? 'ancha' : 'alta'); });
    for (const [i, h] of (await p.evaluate(mide)).entries()) if (h.mal.length) await p.locator('.dia').nth(i).evaluate((e) => e.classList.add('apretada'));
    const hojas = await p.evaluate(mide);
    mal = hojas.flatMap((h, i) => h.mal.map((x) => `diapositiva ${i + 1}: «${x}»`));
    for (const [i, s] of (await p.locator('.dia').all()).entries()) await s.screenshot({ path: join(destino, `dia-${i + 1}.png`) });
    await p.pdf({ path: pdf, preferCSSPageSize: true, printBackground: true, tagged: true, outline: true });
    execFileSync('python', ['-X', 'utf8', join(AQUI, 'diapositivas.py'), pptx], { input: JSON.stringify({ titulo: `Defensa de ${m.nombre}`, dias: hojas.map((h, i) => ({ ...h, notas: m.dias[i].notas ?? '', fotos: h.fotos.map((f) => ({ ...f, archivo: fileURLToPath(f.src) })) })) }) });
    let va = 0;
    await writeFile(html, `<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light dark"><title>${t(m.nombre)}: guion de la defensa</title><style>${GUION}</style></head><body><main><h1>Defensa de ${t(m.nombre)}</h1><p>${m.minutos} minutos y ${m.dias.length} diapositivas. A la derecha, lo que se dice en cada una y a qué minuto tendríais que ir. Es un borrador: dilo con tus palabras, reparte las diapositivas y pon vuestros nombres en la primera.</p>
${m.dias.map((d, i) => { const desde = va; va += d.segundos; return `<article><img src="dia-${i + 1}.png" alt="Diapositiva ${i + 1}: ${t(d.titulo)}" width="1920" height="1080"><div><h2>${reloj(desde)}<span>${d.segundos ? `dura ${reloj(d.segundos)}` : ''}</span></h2><p>${t(d.notas ?? 'Contestad con el código delante. Para practicar, el Tribunal.')}</p></div></article>`; }).join('\n')}</main></body></html>`);
    const g = await nav.newPage({ colorScheme: 'light' }); await g.goto(pathToFileURL(html).href); await g.pdf({ path: guion, preferCSSPageSize: true, printBackground: true, tagged: true });
  } finally { await nav.close(); }
  return { html, pptx, pdf, guion, mal };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [suelta, minutos] = process.argv.slice(2).filter((x) => !x.startsWith('--'));
  if (!suelta) { console.log('Falta la carpeta del proyecto.'); process.exit(1); }
  const app = resolve(suelta), entero = enteroDe(app), t0 = Date.now();
  await enciende();
  if (!ultima('memorias', nombreDe(entero), 'memoria.json')) { const { memoria } = await import('./memoria.mjs'); console.log('Antes hace falta la memoria: la escribo'); await memoria({ carpeta: entero, recuerda: join(AQUI, 'memorias', `${nombreDe(entero)}.jsonl`), destino: join(AQUI, 'memorias', `${nombreDe(entero)}-${new Date().toLocaleString('sv-SE').replace(/[ :]/g, '-').slice(0, 16)}`) }); }
  const memoria = ultima('memorias', nombreDe(entero), 'memoria.json'), suyas = json(join(memoria, 'memoria.json')).partes.map((p) => (entero === app && !existsSync(join(entero, p.nombre)) ? entero : join(entero, p.nombre)));
  const manual = suyas.map((c) => ultima('manuales', nombreDe(c), 'manual.json')).find(Boolean), sesion = (await leidas(join(AQUI, 'sesiones')).catch(() => [])).findLast((s) => suyas.includes(s.carpeta));
  if (!manual) console.log('Sin demostración: para eso hace falta antes el Manual');
  const cuenta = suyas.map((c) => json(join(AQUI, 'dobles', nombreDe(c), 'doble.json'))?.entra.usuario).find(Boolean), r = await defensa({ memoria, carpetas: suyas, manual, sesion, cuenta, minutos: Number(minutos) || 15, destino: join(AQUI, 'defensas', `${nombreDe(entero)}-${new Date().toLocaleString('sv-SE').replace(/[ :]/g, '-').slice(0, 16)}`) });
  if (r.mal.length) console.log(`No cabe bien:\n${r.mal.map((x) => `   ${x}`).join('\n')}`);
  console.log(`\nHecha en ${((Date.now() - t0) / 60000).toFixed(1)} minutos\n${r.html}\n${r.pptx}\n${r.pdf}\n${r.guion}`);
  if (process.argv.includes('--abre')) spawn('explorer.exe', [r.html]);
}
