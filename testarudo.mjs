// Testarudo: una IA usa una web o una app de Android como una persona hasta encontrar lo que falla. node testarudo.mjs WEB o CARPETA... [vueltas] [--sigue] [--guiada] [--libre] [--ia=…] [--modelo=…]
// La IA es la que haya en el ordenador (Ollama, LM Studio… lo mira ia.mjs) o Hermes con Qwen4, si está instalado.
// Si es pequeña, la prueba la lleva el programa y a ella le hace preguntas cortas (promesas.mjs): si se le piden más vueltas, las demás las da ella sola. Con --libre las da todas sola, y con --guiada se guía a cualquiera.
import { spawn } from 'node:child_process';
import { createWriteStream, existsSync, renameSync, writeFileSync } from 'node:fs';
import { appendFile, mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { freemem } from 'node:os';
import { basename, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { deserialize, serialize } from 'node:v8';
import { abreFuera, AJUSTES, guardaEn, hoy, mata, SUYO } from './ajustes.mjs';
import { claveDe, deCasa, direccionDe, esDireccion } from './direcciones.mjs';
import { graba } from './graba-web.mjs';
import { buscaIA, dejaFoto, elegida, encarga as conLaIA, enTerminal, flojo, fueraDe, NO_HAY, pequena, SIN_VER, turno } from './ia.mjs';
import { informe, leidas, portada } from './informe.mjs';
import * as android from './manos-android.mjs';
import * as manosWeb from './manos-web.mjs';
import { conQue, ENVIA } from './formularios.mjs';
import { cambios, corta, huella, localiza, mismo, resumen } from './pantalla.mjs';
import { guiada as laGuiada } from './promesas.mjs';
import { servidor } from './servidor.mjs';
import { suma } from './usado.mjs';

const ENTORNO = { ...process.env, HERMES_HOME: AJUSTES.datosHermes };
const PUERTO = 5320; // el mismo que en el perfil de Hermes: D:\IA\hermes\datos\profiles\testarudo\config.yaml

export const web = { ...manosWeb, graba };
/** En una web publicada no se envía nada: podría haber gente de verdad al otro lado. */
const callada = { ...web, pasada: (u, pasos, mas) => web.pasada(u, pasos, { ...mas, callada: true }), async prepara(u) { return { donde: u, promesas: '', nota: 'Está publicada y la usa gente: no se envía nada. Si algo sale como BLOQUEADO por Testarudo, es por eso y no es un fallo.', cierra() {} }; } };
const suelta = { ...web, prepara: async (u) => ({ donde: u, promesas: '', cierra() {} }) };
export const manosDe = (carpeta) => (esDireccion(carpeta) ? (deCasa(carpeta) ? suelta : callada) : android.esApp(carpeta) ? android : web);

/** Solo letras y números, para comparar una frase aunque cambien las comillas, las tildes o los espacios. */
export const llano = (t) => t.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const palabras = (t) => llano(t).split(' ').length;
/** Los cambios de uno en uno, cada uno con el sitio donde está. */
const sueltos = (l) => { let lugar = ''; return l.flatMap((x) => (/^en .*:$/.test(x) ? ((lugar = `${x} `), []) : [(x.startsWith(' ') ? lugar : '') + x.trim()])); };

/** Lo que ha hecho un paso, dicho con palabras. `vaiven` es cuánto se mueve la imagen sola. */
export const cuenta = (h, vaiven = 0) => {
  if (h.error) return `NO SE HA PODIDO: ${h.error}`;
  const partes = [...h.cambios, ...h.sucesos, ...(h.leido ? [h.leido] : []), ...(h.fuera <= Math.max(0.0003, vaiven * 2) ? ['Fuera de ese control no cambia nada: ni el texto ni la imagen'] : [])];
  if (partes.length) return partes.length === 1 ? partes[0] : `\n   ${partes.join('\n   ')}`;
  if (['espera', 'lee'].includes(h.paso.accion)) return 'nada nuevo';
  if (h.imagen > Math.max(0.005, vaiven * 1.5)) return `el texto no cambia, pero la imagen sí (un ${(h.imagen * 100).toFixed(1).replace('.', ',')} %). Pide foto para verlo`;
  const foco = ['tecla', 'teclea'].includes(h.paso.accion) && h.foco ? `. El teclado está ${h.foco}` : '';
  return `NO CAMBIA NADA: ni el texto ni la imagen${h.imagen ? ' (solo un retoque pequeño, como un resalte)' : ''}, y no se descarga nada${foco}`;
};

/** Lo que Hermes puede hacer y lo que se va sabiendo de lo que prueba. `donde` es lo que entienden esas manos: la dirección de una web o una app instalable. `promesas` es su encargo. `previo` es lo que dio `guardado` otro día, para seguir por donde iba. */
export function cuaderno(donde, manos = web, promesas = '', previo = {}) {
  const { pasada, dicho } = manos, { la } = manos.COSA;
  const { pasadas = [], fallos = [], vistos = new Map(), tocados = new Set(), zonas = new Map(), largas = new Set(), dudas = new Map(), avisados = new Set(), cuentas = new Map() } = previo;
  let { solos, vaiven = 0 } = previo; // lo que se mueve solo; se averigua en la primera pasada
  const poco = ({ foto, pantalla, zonas, tocables, ...r }) => r; // lo que ya vio Hermes no hace falta guardarlo
  const sinTocar = () => [...vistos].filter(([c]) => !tocados.has(c) && !c.startsWith('option ')).map(([, e]) => `${e.rol} "${e.nombre}"`); // con su nombre de verdad, que es como se pulsa
  const guarda = (r) => {
    for (const [c, e] of r.tocables) if (!vistos.has(c)) vistos.set(c, e);
    for (const h of r.hechos) if (h.control && !h.error) tocados.add(h.control);
    const camino = [...r.hechos.map((h) => h.zona), r.zona]; // por dónde ha ido pasando
    for (const [z, foto] of r.zonas) {
      const i = camino.indexOf(z), pasos = r.hechos.slice(0, Math.max(0, i)).map((h) => h.paso);
      if (!zonas.has(z)) zonas.set(z, { foto, toques: [], desde: camino[i - 1], pasos });
      else if (pasos.length < zonas.get(z).pasos?.length) zonas.get(z).pasos = pasos; // el camino más corto para volver a ella
    }
    for (const h of r.hechos) if (h.toque) zonas.get(h.zona)?.toques.push(h.toque);
    suma(cuentas, r.codigo); delete r.codigo;
  };
  /** La frase entera del encargo, o de alguna pantalla que se haya visto, de donde sale esa cita. Nada si no está en ningún sitio. */
  const consta = (cita) => {
    const trozos = cita.split(/…|\.\.\./).map(llano).filter((x) => x.length > 5), textos = [promesas, [...vistos.keys()].join('\n'), ...pasadas.map((r) => r.texto)];
    if (!trozos.length || !trozos.every((x) => textos.some((t) => llano(t).includes(x)))) return '';
    return textos.flatMap((t) => t.split(/(?<=[.!?])\s|\n/)).find((f) => llano(f).includes(trozos[0]))?.trim() ?? cita;
  };
  const lista = () => fallos.map((f, i) => `${i + 1}. ${f.titulo}`).join('\n') || 'ninguno';

  return {
    manos, pasadas, fallos, vistos, tocados, zonas, cuentas, sinTocar, lista, herramientas: herramientas(manos), quedan: Infinity, prisa: 'Si has visto algún fallo y no está apuntado, apúntalo ya.', // los turnos que le quedan en esta vuelta
    /** Todo lo que hace falta para seguir otro día con otro cuaderno. */
    guardado: () => ({ pasadas: pasadas.map(poco), fallos: fallos.map((f) => ({ ...poco(f), foto: f.foto })), vistos, tocados, zonas, largas, dudas, avisados, cuentas, solos, vaiven }),
    /** Sin IA: toca una vez cada botón y cada enlace que sale al abrir, en el PC y en un móvil, y devuelve los que no responden. Una IA se cansa antes de probarlos todos. A `cada` se le da cada uno según sale, con lo que ha pasado. `mas` va con cada pasada, y a la hora de `hasta` lo deja donde esté. Con `directo`, la segunda vez no encoge la ventana: la abre ya en pequeño. Los que diga `salta` no se tocan. */
    async barre(cada, { hasta = Infinity, mas, directo, salta = () => false } = {}) {
      const raros = new Map();
      for (const movil of [false, true]) {
        const previos = movil && !directo ? [{ accion: 'ventana', texto: '390x800' }] : [], suyas = directo ? { ...mas, movil } : mas, r = await pasada(donde, previos, { ...suyas, solos }), van = {}, cola = [];
        if (!solos) ({ solos, vaiven } = r);
        for (const e of r.pantalla) if (['button', 'link', 'tab', 'menuitem', 'switch', 'checkbox', 'radio'].includes(e.rol) && !salta(e)) { const q = `${e.rol} "${e.nombre}"`; van[q] = (van[q] ?? 0) + 1; if (!/selected|checked|pressed|disabled/.test(e.estado)) cola.push([q, van[q]]); }
        const escribe = r.pantalla.filter((e) => ['textbox', 'spinbutton'].includes(e.rol) && !e.valor && !/disabled/.test(e.estado)).slice(0, 8), manda = r.pantalla.find((e) => e.rol === 'button' && ENVIA.test(e.nombre) && !salta(e)), usada = escribe.length && manda ? [...escribe.map((e) => ({ accion: 'escribe', en: `${e.rol} "${e.nombre}"`, texto: conQue({ nombre: e.nombre, tipo: e.rol === 'spinbutton' ? 'number' : 'text' }) })), { accion: 'pulsa', en: `button "${manda.nombre}"` }] : [];
        await Promise.all([1, 2, 3].map(async () => {
          for (let x; Date.now() < hasta && (x = cola.shift());) {
            const en = van[x[0]] > 1 ? x.join(' #') : x[0], p = raros.has(en) ? null : await pasada(donde, [...previos, { accion: 'pulsa', en }], { ...suyas, solos }).catch(() => null), t = p ? cuenta(p.hechos.at(-1), vaiven).trim() : '';
            // «Vaciar la lista» no hace nada si la lista está vacía: antes de sospechar, otra vez con la página ya usada
            if (NADA.test(t) && usada.length && !NADA.test(await pasada(donde, [...previos, ...usada, { accion: 'pulsa', en }], { ...suyas, solos, sabidos: previos.length + usada.length }).then((r) => (r.hechos.at(-1).error ? 'NO CAMBIA NADA' : cuenta(r.hechos.at(-1), vaiven).trim()), () => 'NO CAMBIA NADA'))) continue;
            if (NADA.test(t) || /ERROR de la página|Error en la consola|no lleva a ningún sitio|lo tapa/.test(t)) { raros.set(en, `${en}${movil ? ', en un móvil' : ''} → ${t.replace(/\s+/g, ' ')}`); cada?.({ en, movil, hecho: p.hechos.at(-1), dice: t }); }
          }
        }));
      }
      return [...raros.values()];
    },
    /** Sin IA, en el móvil: repite lo que ya ha hecho Hermes girándolo después de cada paso y volviéndolo a poner derecho, que no tendría que cambiar nada. Si así la app se cierra, lo apunta con los pasos justos. Lo demás que sale distinto, lo devuelve. */
    async tuerce() {
      const gira = (texto) => ({ accion: 'gira', texto }), cae = (r) => r.hechos.at(-1)?.sucesos.find((s) => /^LA APP SE /.test(s)), nombra = (h) => `${h.zona}|${h.control ?? h.paso.accion}`, prueba = (pasos) => pasada(donde, pasos, { sabidos: pasos.length }).catch(() => ({ hechos: [] })); // si el emulador se atasca, es como si no hubiera salido nada
      const rectas = pasadas.filter((r) => r.hechos.length && !cae(r) && !r.hechos.some((h) => h.error || ['gira', 'sal', 'aspecto'].includes(h.paso.accion))), girado = new Set(), caidas = new Set(fallos.map(cae)), apuntadas = new Set(caidas), vistas = new Set(), raros = [];
      for (let vez = 0, r, desde = 0; vez < 15; vez++) {
        if (!r) {
          const faltan = (x) => new Set(x.hechos.map((x) => nombra(x)).filter((y) => !girado.has(y))).size;
          r = rectas.sort((a, b) => faltan(b) - faltan(a) || a.hechos.length - b.hechos.length)[0]; desde = 0; // la que toca más cosas que aún no se han probado girando
          if (!r || !faltan(r)) break;
          r.hechos.forEach((h) => girado.add(nombra(h)));
        }
        const suyos = r.hechos.map((h) => h.paso), n = suyos.length, pasos = [], sitio = [], giros = [];
        let tumbado = false, sigue = n;
        suyos.forEach((p, i) => {
          const nuestra = (r.hechos[i + 1]?.zona ?? r.zona).startsWith('.'); // en la cámara, que es otra app, se queda tumbado hasta volver, como al hacer una foto apaisada
          const g = i < desde || (p.accion === 'escribe' && suyos[i + 1]?.accion === 'escribe') ? [] : [...(tumbado ? [] : [gira('horizontal')]), ...(nuestra ? [gira('vertical')] : [])];
          if (g.length) tumbado = !nuestra;
          sitio.push(pasos.length); giros.push(g); pasos.push(p, ...g);
        });
        const t = await prueba(pasos), fin = t.hechos.length - 1, causa = cae(t);
        if (fin < 0) { r = null; continue; }
        for (let i = desde; i < sigue; i++) {
          const luego = giros[i].at(-1)?.texto === 'vertical' && t.hechos[sitio[i] + giros[i].length]?.pantalla, todo = luego ? sueltos(cambios(r.hechos[i].pantalla, luego)) : [], idos = todo.filter((x) => /^− (alert)?dialog/.test(x));
          const c = (idos.length ? idos : todo).filter((x) => { const q = idos.length ? r.hechos[i].zona + x : x; return !vistas.has(q) && vistas.add(q); }).sort((a, b) => b.includes(' → ') - a.includes(' → '));
          if (c.length) raros.push(`${suyos.slice(0, i + 1).slice(-2).map((x) => dicho(x)).join(' · ')} → ${corta(c.slice(0, 4).join('; '), 300)}${c.length > 4 ? ` y ${c.length - 4} cambios más` : ''}`);
          if (idos.length) sigue = i + 1; // sin ese diálogo, lo que viene detrás ya es otra cosa: se repite sin girar hasta aquí
        }
        const k = sitio.findLastIndex((x) => x <= fin), alGirar = fin > sitio[k];
        const seCae = async (l) => cae(await prueba(l.flatMap((x) => x.paso ?? []))) === causa;
        if (causa && !caidas.has(causa) && caidas.add(causa) && !(await seCae(pasos.slice(0, fin + 1).map((paso) => ({ paso }))))) raros.push(`${suyos.slice(0, k + 1).slice(-3).map((x) => dicho(x)).join(' · ')} → Una vez ha pasado esto y al repetirlo no: ${causa}`);
        else if (causa && !apuntadas.has(causa)) {
          apuntadas.add(causa);
          const esta = (en, l) => { try { return !!localiza(en, l).e; } catch { return false; } };
          const con = (l) => l.map((paso) => ({ paso })), suyo = (a, b) => suyos.slice(a, b).map((paso, i) => ({ paso, queda: r.hechos[a + i].pantalla })), abre = { queda: r.inicio }, probados = new Set();
          let justos = [abre, ...con(pasos.slice(0, fin + 1))];
          // Con un solo giro se entiende mejor: el último que la rompa
          for (let j = alGirar ? k : k - 1, van = 0; j >= desde && van < 6; j--) if (giros[j].length) { const l = [abre, ...suyo(0, j + 1), ...con(j === k ? pasos.slice(sitio[k] + 1, fin + 1) : giros[j]), ...suyo(j + 1, k + 1)]; van++; if (await seCae(l)) { justos = l; break; } }
          // Y sin rodeos: si un paso ya se podía dar antes, puede que lo de en medio sobre. Primero los rodeos más largos
          for (let van = 0; van < 12; van++) {
            const l = justos.flatMap((a, i) => justos.flatMap((b, j) => (j > i + 1 && b.paso.en && a.queda && justos.slice(i + 1, j).every((x) => x.queda) && esta(b.paso.en, a.queda) ? [justos.toSpliced(i + 1, j - i - 1)] : []))).sort((a, b) => a.length - b.length).find((x) => { const q = JSON.stringify(x.map((y) => y.paso)); return !probados.has(q) && probados.add(q); });
            if (!l) break;
            if (await seCae(l)) justos = l;
          }
          justos = justos.flatMap((x) => x.paso ?? []);
          const g = justos.findIndex((p) => p.accion === 'gira'), ultimo = dicho(justos.at(-1)), giro = `${g > 0 ? `${dicho(justos[g - 1])}${g === justos.length - 1 ? ' y gira' : ', gira'}` : 'Gira'} el móvil`, van = fallos.length;
          const titulo = `${g < 0 ? ultimo : justos.at(-1).accion === 'gira' ? giro : `${giro} y ${ultimo[0].toLowerCase()}${ultimo.slice(1)}`}: ${/CIERRA/.test(causa) ? 'la app se cierra' : 'la app se queda colgada'}`;
          await this.usar({ pasos: justos }).catch(() => {});
          if (cae(pasadas.at(-1)) === causa) for (let v = 0; v < 2 && fallos.length === van; v++) await this.apuntar({ titulo, pasada: pasadas.length, esperado: 'La app sigue abierta y hace lo mismo que con el móvil derecho.', obtenido: causa }).catch(() => {});
        }
        if (causa || t.hechos[fin].error) sigue = Math.min(sigue, Math.max(desde, alGirar ? k : k - 1) + 1);
        if (sigue < n) desde = sigue; else r = null;
      }
      return raros;
    },
    /** Lo que se vio de ese fallo, para comparar otro día cuando no se guarda una copia de la web. */
    como: (f) => ({ hechos: f.hechos.map((h) => ({ paso: h.paso, dicho: cuenta(h, vaiven), viva: h.viva, imagen: h.imagen, error: h.error })), texto: f.texto, pantalla: f.pantalla, vaiven }),
    /** Una pasada suelta, sin apuntarla en el cuaderno. */
    repite: async (pasos) => ({ ...(await pasada(donde, pasos, { solos })), vaiven }),
    async usar({ pasos = [], desde, foto, pantalla }) {
      const base = desde ? pasadas[desde - 1] : null;
      if (desde && !base) return { texto: `No hay ninguna pasada ${desde}. Van ${pasadas.length}.` };
      const antes = base?.hechos.filter((h) => !h.error).map((h) => h.paso) ?? [];
      if (antes.length + pasos.length > 80) return { texto: 'Son demasiados pasos seguidos: empieza una pasada nueva.' };
      const r = await pasada(donde, [...antes, ...pasos], { sabidos: antes.length, solos, repasa: true, codigo: true });
      if (!solos) ({ solos, vaiven } = r);
      r.previos = antes.length;
      const n = pasadas.push(r);
      guarda(r);
      const t = [`Pasada ${n}, desde cero${base ? ` (primero repite los ${antes.length} pasos de la ${desde})` : n > 1 ? ', sin nada de lo que hicieras en otras' : ''}.`, ...(r.alAbrir.length ? [`Al abrir ${la}: ${r.alAbrir.join('; ')}`] : [])];
      r.hechos.slice(antes.length).forEach((h, i) => t.push(`${i + 1}. ${dicho(h.paso)} → ${cuenta(h, vaiven)}`));
      if (r.hechos.length < antes.length) t.push(`Algo ha fallado al repetir: ${r.hechos.at(-1).error}`);
      const nuevos = (l = []) => l.filter((x) => !avisados.has(x) && avisados.add(x)), ocultos = nuevos(r.invisibles), juntos = nuevos(r.pegados); // cada uno se cuenta una vez
      if (juntos.length) t.push(`SALEN PEGADOS, dos textos distintos sin espacio en medio: ${juntos.slice(0, 8).map((x) => `«${x}»`).join(', ')}`);
      if (ocultos.length) t.push(`ESTÁ PERO NO SE VE, ni con el ratón encima (transparente, o del color del fondo): ${ocultos.slice(0, 8).map((x) => `«${x}»`).join(', ')}${ocultos.length > 8 ? ` y ${ocultos.length - 8} más` : ''}`);
      if (pantalla || !pasos.length) t.push(`La pantalla ahora:\n${resumen(r.pantalla)}`);
      const faltan = sinTocar();
      if (faltan.length) t.push(`Sin tocar todavía (${faltan.length}): ${faltan.slice(0, 10).join(', ')}`);
      return { texto: t.join('\n'), foto: foto && r.foto };
    },
    async apuntar({ titulo = '', pasada: n, paso, promesa = '', esperado = '', obtenido = '', sustituye }) {
      const p = pasadas[n - 1];
      if (!p?.hechos.length) return { texto: `La pasada ${n} no existe o no tiene pasos. Haz con usar la pasada que enseña el fallo y da su número.` };
      if (!titulo || !esperado || !obtenido) return { texto: 'Faltan datos: titulo, esperado y obtenido.' };
      if (sustituye && !fallos[sustituye - 1]) return { texto: `No hay ningún fallo ${sustituye}. Apuntados:\n${lista()}` };
      // Se corta donde se ve el fallo: lo de después no lo enseña y estorba en el vídeo.
      const hasta = p.previos + (paso ?? p.hechos.length - p.previos);
      if (!(hasta >= 1 && hasta <= p.hechos.length)) return { texto: `La pasada ${n} no tiene paso ${paso}: van del 1 al ${p.hechos.length - p.previos}.` };
      const pasos = p.hechos.slice(0, hasta).map((h) => h.paso);
      if (pasos.length > MUCHOS && !largas.has(n)) { largas.add(n); return { texto: `Todavía no lo apunto: hasta ese paso la pasada ${n} tiene ${pasos.length} y así no se ve cuál es el fallo. Haz otra desde cero (sin desde) solo con los pasos que hacen falta y apunta esa. Si hacen falta todos, vuelve a apuntar la ${n}.` }; }
      const entera = consta(promesa), medido = p.hechos[hasta - 1].sucesos.some((s) => /^ERROR|^LA APP SE |no cabe de ancho/.test(s)); // eso no depende de cómo se lea una promesa
      if (!medido && entera && palabras(entera) > palabras(promesa) + 2 && !dudas.has(n)) { dudas.set(n, promesa); return { texto: `Todavía no lo apunto. La frase entera es: «${entera}». Léela otra vez: si así ya no es un fallo, déjalo. Si lo sigue siendo, vuelve a apuntarlo igual.` }; }
      if (!medido && !entera && !dudas.has(n)) { dudas.set(n, promesa); return { texto: `Todavía no lo apunto: «${promesa}» no está ni en el encargo ni en la pantalla. Copia tal cual la frase que lo promete. Si no hay ninguna, piensa si es un fallo o solo algo que a ti te gustaría: vale si cualquiera lo daría por roto (se cierra, sale un error, se pierde lo que habías hecho, algo no se puede leer o usar). En ese caso, vuelve a apuntarlo igual.` }; }
      // En el informe sale la frase entera del encargo; si es muy larga, el trozo que citó antes de pedirle que la leyera toda.
      const antes = dudas.get(n), cita = (entera.length < 200 && promesas.includes(entera) ? entera : antes && consta(antes) ? antes : promesa).replace(/^[-*\s]+/, '').trim().replace(/^[«"]([^«»"]*)[»"]$/, '$1');
      const veces = await Promise.all([pasada(donde, pasos, { solos }), pasada(donde, pasos, { solos })]), ultimo = ({ hechos: { [hasta - 1]: h } }) => JSON.stringify([h?.error, h?.cambios, h?.sucesos.filter((x) => !x.startsWith('Sale un aviso'))]); // un aviso puede haberse oído un paso después
      // La pantalla entera solo se tiene del final de la pasada; si se corta antes, vale lo que contó ese paso.
      if (!mismo(...veces) || !mismo(veces[0], p, hasta === p.hechos.length ? huella : ultimo)) return { texto: `NO SE REPITE. He hecho los mismos ${pasos.length} pasos dos veces y no siempre sale lo mismo, así que no lo apunto. Puede depender del tiempo de espera o del azar.` };
      fallos.splice(sustituye ? sustituye - 1 : fallos.length, sustituye ? 1 : 0, { titulo, promesa: corta(cita, 300), esperado, obtenido, pasada: n, ...veces[0] });
      return { texto: `Se repite siempre: apuntado${sustituye ? ` en lugar del ${sustituye}` : ''}. Van ${fallos.length}:\n${lista()}` };
    },
  };
}

const NADA = /^NO CAMBIA NADA|la imagen sí \(un 0,|^Fuera de ese control/m; // al pulsarlo no pasa nada: como mucho, cambia el propio botón
const MUCHOS = 25; // con más pasos, el vídeo no hay quien lo siga
const herramientas = ({ ACCIONES, COSA }) => [
  { name: 'usar', description: COSA.usar,
    inputSchema: { type: 'object', required: ['pasos'], properties: { pasos: { type: 'array', items: { type: 'object', required: ['accion'], properties: {
      accion: { type: 'string', enum: Object.keys(ACCIONES) },
      en: { type: 'string', description: 'El nombre del control tal como sale en la pantalla: Guardar, o button "Guardar". Si hay varios iguales, con número: Prioridad #2' },
      texto: { type: 'string', description: COSA.texto },
      a: { type: 'string', description: COSA.a },
      ...(COSA.archivo ? { archivo: { type: 'string', description: 'sube: el nombre del archivo' } } : {}) } } }, desde: { type: 'integer', description: 'Número de una pasada anterior: repite sus pasos y sigue con estos' }, pantalla: { type: 'boolean', description: 'Enseñar al final la pantalla entera en texto' }, foto: { type: 'boolean', description: 'Enseñar al final una foto de la pantalla, para ver el aspecto' } } } },
  { name: 'apuntar', description: 'Apunta un fallo. Un programa repite dos veces los pasos de esa pasada y, si no vuelve a salir lo mismo, no lo apunta.',
    inputSchema: { type: 'object', required: ['titulo', 'pasada', 'paso', 'promesa', 'esperado', 'obtenido'], properties: { titulo: { type: 'string', description: 'Qué falla, en una frase corta' }, pasada: { type: 'integer', description: 'La pasada más corta que lo enseña' }, paso: { type: 'integer', description: 'El número del paso de esa pasada donde se ve el fallo. Los de después se quitan' }, promesa: { type: 'string', description: 'La frase que promete lo que no se cumple, copiada tal cual del encargo o de la pantalla' }, esperado: { type: 'string', description: 'Qué tendría que pasar' }, obtenido: { type: 'string', description: 'Qué pasa' }, sustituye: { type: 'integer', description: 'Si es el mismo fallo que otro ya apuntado, visto mejor o con menos pasos: el número de aquel' } } } },
];

const gasta = { usando: 0, preguntando: 0 }; // milisegundos: usando el programa, y en preguntas sueltas a Qwen4 mientras tanto, que no son usarlo
/** Hace lo que pide la IA con las herramientas de `c`: cada una es una función suya con el mismo nombre. `quedan` son los turnos que le quedan, si se saben; si no, se cuentan aquí. */
function manosPara(c, avisa = () => {}) {
  let fin = 0;
  return async ({ name, arguments: a = {}, quedan }) => {
    if (!c.herramientas.some((h) => h.name === name)) return { texto: `No existe ${name}`, mal: true };
    if (quedan !== undefined) c.quedan = quedan; else if (Date.now() - fin > 300) c.quedan--; // lo que pide a la vez es un solo turno y llega seguido; del siguiente lo separan siempre más de 700 ms
    const desde = Date.now(), preguntaba = gasta.preguntando, { texto, foto } = await c[name](a).catch((e) => ({ texto: `Error: ${e.message}` }));
    gasta.usando += Date.now() - desde - (gasta.preguntando - preguntaba);
    avisa(name, a, texto);
    fin = Date.now();
    return { texto: texto + (c.quedan < 7 ? `\n\nTe quedan ${Math.max(0, c.quedan)} turnos. ${c.prisa}` : ''), foto };
  };
}
/** Le da a Hermes las herramientas de `c` (protocolo MCP por HTTP, solo en este PC). */
export function ofrece(c, avisa = () => {}, puerto = PUERTO) {
  let cola = Promise.resolve();
  const usa = manosPara(c, avisa), atiende = async (x) => { const { texto, foto, mal } = await usa({ name: x.name, arguments: x.arguments }); return { content: [{ type: 'text', text: texto }, ...(foto ? [{ type: 'image', data: foto.toString('base64'), mimeType: 'image/png' }] : [])], ...(mal && { isError: true }) }; };
  const s = servidor(async (q, r) => {
    if (q.method !== 'POST' || q.headers.origin) return r.writeHead(405).end(); // con Origin es una página web, no Hermes
    let cuerpo = '';
    for await (const trozo of q) cuerpo += trozo;
    const m = JSON.parse(cuerpo);
    if (m.id === undefined) return r.writeHead(202).end();
    const responde = (x) => r.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify({ jsonrpc: '2.0', id: m.id, ...x }));
    if (m.method === 'initialize') return responde({ result: { protocolVersion: m.params.protocolVersion, capabilities: { tools: {} }, serverInfo: { name: 'testarudo', version: '1' } } });
    if (m.method === 'tools/list') return responde({ result: { tools: c.herramientas } });
    if (m.method === 'tools/call') return responde({ result: await (cola = cola.then(() => atiende(m.params))) }); // de una en una
    return responde(m.method === 'ping' ? { result: {} } : { error: { code: -32601, message: 'no existe' } });
  });
  return new Promise((listo, mal) => s.on('error', (e) => mal(e.code === 'EADDRINUSE' ? new Error('ya hay otro Testarudo en marcha') : e)).listen(puerto, '127.0.0.1', () => listo(s)));
}

const QWEN = 'http://127.0.0.1:8080/v1';
let lleva;
/** Quién hace las pruebas: Hermes con Qwen4, si está en este ordenador y no se ha elegido otra, o la IA que haya en marcha ({ ia }). Se averigua una vez. */
export const quienLleva = () => (lleva ??= (async () => {
  const pedida = process.env.TESTARUDO_IA || process.argv.some((x) => /^--(ia|modelo)=/.test(x)), DE_HERMES = { quien: 'Hermes y Qwen4', hermes: true };
  if (!pedida && (process.env.NODE_TEST_CONTEXT || (existsSync(AJUSTES.hermes) && !elegida().url))) return DE_HERMES;
  const ia = await buscaIA(); if (!ia) throw new Error(NO_HAY());
  return { quien: `${ia.modelo}, con ${ia.nombre}`, ia };
})().catch((e) => { lleva = undefined; throw e; }));
/** Si hay una IA que conteste. */
export const despierto = async () => ((await quienLleva().catch(() => undefined))?.ia ? true : fetch(`${QWEN}/models`, { signal: AbortSignal.timeout(2000) }).then((r) => r.ok, () => false));
/** Enciende Qwen4 si no lo está. Con `ligero`, en el modo que gasta menos memoria, para que quepa el emulador. Va en su propia ventana: sigue encendido al acabar y se apaga cerrándola. */
export async function enciende(ligero) {
  if ((await quienLleva()).ia || (await despierto())) return;
  console.log('Enciendo Qwen4…');
  spawn('explorer.exe', [join(AJUSTES.basalt, `qwen4-basalt${ligero ? '-menos-ram' : ''}.bat`)]);
  for (let i = 0; i < 60; i++) { await new Promise((ok) => setTimeout(ok, 3000)); if (await despierto()) return; }
  throw new Error(`Qwen4 no arranca. Si hay un juego abierto, ciérralo. Si no, mira ${join(AJUSTES.basalt, `basalt${ligero ? '-menos-ram' : ''}.log`)}`);
}
/** La forma de una respuesta, para leerla. El servidor usa el esquema solo para que lo que salga encaje: al modelo no le llega ni una de sus explicaciones. */
export function enClaro(f) {
  if (f.type === 'object') return `{${Object.entries(f.properties).map(([k, v]) => `"${k}": ${enClaro(v)}`).join(', ')}}`;
  if (f.type === 'array') return `[${enClaro(f.items)}, …]${f.description ? ` (${f.description})` : ''}`;
  if (f.enum?.length > 12) return `‹${f.description ? `${f.description}. ` : ''}uno de los que ya has visto, tal cual: "${f.enum[0]}"…›`;
  return f.enum ? `${f.enum.map((x) => JSON.stringify(x)).join(' o ')}${f.description ? ` (${f.description})` : ''}` : `‹${f.description ?? f.type}›`;
}
const CHINO = /[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]/; // a veces se le escapa una palabra en su idioma
/** Le hace una pregunta a Qwen4, con fotos si hace falta, y devuelve su respuesta con la forma que se le pide (un esquema JSON). Con `modelo` se le pregunta a otro de los que tenga Basalt, con sus propios ajustes. Sin forma, el texto tal cual, y con `piensa` se lo piensa antes: tarda más y acierta más. */
export async function pregunta(texto, fotos, forma, { tope = 6000, piensa = false, repetida = false, modelo = 'qwen4' } = {}) {
  const { ia } = modelo === 'qwen4' ? await quienLleva() : {};
  if (ia) {
    const desde = Date.now(), r = await turno({ ...ia, piensa: !forma && piensa }, [{ role: 'user', content: forma ? `${texto}\n\nContesta solo con un JSON así, con lo que explica cada ‹…› en su sitio:\n${enClaro(forma)}` : texto, fotos: ia.ojos === false ? undefined : fotos.map((f) => f.toString('base64')) }], { forma, tope }); gasta.preguntando += Date.now() - desde;
    if (r.corta) throw new Error(`${ia.modelo} no ha acabado de contestar: le falta sitio`);
    return forma ? flojo(r.dice.replace(/^[^[{]*|[^\]}]*$/g, '')) : r.dice;
  }
  const desde = Date.now(), r = await fetch(`${QWEN}/chat/completions`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ model: modelo, ...(modelo === 'qwen4' ? { temperature: 0 } : { seed: 1 }), max_tokens: tope,
    messages: [{ role: 'user', content: [...fotos.map((f) => ({ type: 'image_url', image_url: { url: `data:image/png;base64,${f.toString('base64')}` } })), { type: 'text', text: forma ? `${texto}\n\nContesta solo con un JSON así, con lo que explica cada ‹…› en su sitio:\n${enClaro(forma)}` : texto }] }],
    ...(!forma && { chat_template_kwargs: { enable_thinking: piensa } }), ...(forma && { response_format: { type: 'json_schema', json_schema: { name: 'respuesta', strict: true, schema: forma } } }) }) }), j = await r.json();
  gasta.preguntando += Date.now() - desde;
  if (j.choices?.[0].finish_reason !== 'stop') throw new Error(`${modelo === 'qwen4' ? 'Qwen4' : modelo} no ha contestado: ${j.error?.message ?? j.choices?.[0].finish_reason ?? r.status}`);
  const dice = j.choices[0].message.content;
  if (!repetida && CHINO.test(dice) && !CHINO.test(texto)) return pregunta(`${texto}\n\nEscribe solo en español, sin una sola palabra en otro alfabeto.`, fotos, forma, { tope, piensa, repetida: true, modelo });
  return forma ? JSON.parse(dice) : dice;
}

const CUENTAS = { leyendo: 'prompt_seconds', escribiendo: 'decode_seconds', leido: 'prompt_tokens', recordado: 'prefix_cache_hit_tokens', escrito: 'generation_tokens' };
/** Pone en marcha un cronómetro. Al pararlo dice en qué se ha ido el rato, en milisegundos: usando el programa, y leyendo y escribiendo Qwen4, que lo cuenta Basalt. Así se sabe qué merece la pena acelerar, y si un cambio se nota de verdad. */
export async function cronometro(motor = new URL(QWEN).origin) {
  const cuenta = async () => {
    const t = await fetch(`${motor}/metrics?format=prometheus`, { signal: AbortSignal.timeout(3000) }).then((r) => (r.ok ? r.text() : ''), () => ''), suma = (n) => t.matchAll(new RegExp(`^basalt_${n}_total(?:\\{.*\\})? (\\S+)$`, 'gm')).reduce((s, [, x]) => s + Number(x), 0); // una línea por modelo
    return t.includes('basalt_decode_seconds_total') ? Object.fromEntries(Object.entries(CUENTAS).map(([k, n]) => [k, suma(n) * (n.endsWith('seconds') ? 1000 : 1)])) : undefined;
  };
  const antes = await cuenta(), usaba = gasta.usando, desde = Date.now();
  return async () => {
    const total = Date.now() - desde, usando = gasta.usando - usaba, ahora = await cuenta(), con = await fetch(`${motor}/props`, { signal: AbortSignal.timeout(3000) }).then((r) => r.json(), () => ({}));
    return { total, usando, ...(antes && ahora && ahora.escribiendo >= antes.escribiendo && Object.fromEntries(Object.keys(CUENTAS).map((k) => [k, ahora[k] - antes[k]]))), modelo: con.model_path?.split(/[\\/]/).at(-1), basalt: con.basalt?.version }; // si se ha apagado y encendido por medio, sus cuentas empiezan de cero y no valen
  };
}
const enMinutos = (ms) => (ms / 60000).toLocaleString('es', { maximumFractionDigits: 1 }), porSegundo = (tokens, ms) => (ms ? Math.round(tokens / (ms / 1000)) : 0);
/** Eso mismo, en una línea. */
export const enQue = (t) => `${enMinutos(t.total)} min: ${enMinutos(t.usando)} usando el programa, ${t.leyendo === undefined ? `${enMinutos(t.total - t.usando)} pensando` : `${enMinutos(t.leyendo)} leyendo, ${enMinutos(t.escribiendo)} escribiendo (${porSegundo(t.escrito, t.escribiendo)} tokens por segundo) y ${enMinutos(Math.max(0, t.total - t.usando - t.leyendo - t.escribiendo))} en lo demás`}`;
const TIEMPOS = join(SUYO, 'tiempos.csv');
/** Una línea por encargo en tiempos.csv, que se abre con Excel. */
export async function anota(trabajo, t, archivo = TIEMPOS) {
  const nuevo = !existsSync(archivo), n = (x) => (x === undefined ? '' : x.toLocaleString('es', { maximumFractionDigits: 2, useGrouping: false })), m = (ms) => n(ms === undefined ? undefined : ms / 60000);
  await appendFile(archivo, `${nuevo ? '\ufeffcuándo;trabajo;minutos;usando el programa;leyendo;escribiendo;tokens nuevos que lee;tokens que escribe;lee por segundo;escribe por segundo;modelo;Basalt\r\n' : ''}${[new Date().toLocaleString('sv-SE'), trabajo, m(t.total), m(t.usando), m(t.leyendo), m(t.escribiendo), n(t.leido && t.leido - t.recordado), n(t.escrito), n(t.leyendo && porSegundo(t.leido - t.recordado, t.leyendo)), n(t.escribiendo && porSegundo(t.escrito, t.escribiendo)), t.modelo ?? '', t.basalt ?? ''].join(';')}\r\n`);
}

const TOPE = 25 * 60000; // una vuelta dura de 4 a 10 minutos: si pasa de aquí, Hermes está colgado
const corre = (args, salida, cwd) => new Promise((listo) => {
  const h = spawn(AJUSTES.hermes, args, { env: ENTORNO, cwd, windowsHide: true, stdio: ['ignore', salida ? 'pipe' : 'ignore', salida ? 'pipe' : 'ignore'] });
  const tope = setTimeout(() => mata(h.pid), TOPE);
  if (salida) { const f = createWriteStream(salida); h.stdout.pipe(f, { end: false }); h.stderr.pipe(f, { end: false }); h.on('close', () => f.end()); }
  h.on('close', (n) => { clearTimeout(tope); listo(n); }).on('error', () => { clearTimeout(tope); listo(-1); });
});

const TURNOS = 45, ESPERA = 60000;
const PORQUE = [[/RAM low/, 'al PC le quedaban menos de 2 GB de memoria libre'], [/too long/, 'la conversación con Qwen4 se hizo demasiado larga']];
/** Cómo acabó Hermes una vuelta: lo último que dijo, lo que dejó escrito si se quedó sin turnos, o por qué se cortó. `registro` es el jsonl de esa vuelta. */
export function acaba(registro) {
  for (const l of registro.split('\n')) { try { const r = JSON.parse(l); if (r.type === 'result') return { dice: r.text ?? '', medias: r.exit_code && !r.error ? corta(r.text, 3000) : '', corte: r.error ? PORQUE.find(([x]) => x.test(r.error))?.[1] ?? corta(r.error, 160) : '' }; } catch { /* hay líneas que no son JSON */ } }
  return { dice: '', medias: '', corte: 'Hermes no llegó a terminar' };
}
/** Un Hermes que siguiera abierto de antes podría haber dado por muertas estas herramientas: se llama al abrirlas y al cerrarlas. Si está ocupado en otra cosa, no se cierra. */
export const paraHermes = () => corre(['gateway', 'stop']);
/** Le da un encargo a Hermes, con las herramientas que estén abiertas, y espera a que acabe. Deja en `destino` el encargo y el registro. */
export async function hermes(destino, nombre, texto, turnos) {
  const registro = join(destino, `hermes-${nombre}.jsonl`);
  await writeFile(join(destino, `encargo-${nombre}.md`), texto);
  const para = await cronometro(), salida = await corre(['-p', 'testarudo', 'chat', '-Q', '--query-file', `encargo-${nombre}.md`, '-t', 'mcp-testarudo', '--max-turns', String(turnos), '--format', 'stream-json'], registro, destino);
  const tiempo = await para();
  console.log(`   ${enQue(tiempo)}`);
  await alCSV(destino, nombre, tiempo);
  return { salida, registro, tiempo, ...acaba(await readFile(registro, 'utf8').catch(() => '')) };
}
const alCSV = (destino, nombre, tiempo) => anota(`${relative(SUYO, destino)} ${nombre}`, tiempo).catch((e) => console.log(`   No se ha podido escribir tiempos.csv: ${e.message}`)); // si está abierto en Excel, no deja
/** Lo mismo que hermes(), con la IA que haya: se le habla directamente y ella pide las herramientas. */
const conOtra = (ia, c, avisa) => async (destino, nombre, texto, turnos) => {
  const suyo = texto.replaceAll('mcp__testarudo__', ''); await writeFile(join(destino, `encargo-${nombre}.md`), suyo);
  const r = await conLaIA(ia, suyo, turnos, { registro: join(destino, `ia-${nombre}.jsonl`), herramientas: c.herramientas, usa: manosPara(c, avisa), resumen: () => (c.lista ? `Llevas ${c.pasadas?.length ?? 0} pasadas. Apuntados hasta ahora:\n${c.lista()}${c.sinTocar?.().length ? `\nSin tocar todavía: ${c.sinTocar().slice(0, 20).join(', ')}` : ''}` : '') });
  console.log(`   ${enQue(r.tiempo)}`); await alCSV(destino, nombre, r.tiempo); return r;
};
/** La vuelta guiada: la lleva el programa, y a la IA solo le hace preguntas cortas. */
const conPreguntas = (ia, c, avisa, mas) => async (destino, nombre) => {
  c.quedan = Infinity; const r = await laGuiada(ia, c, { ...mas, registro: join(destino, `ia-${nombre}.jsonl`), usa: manosPara(c, avisa) }); console.log(`   ${enQue(r.tiempo)}`); await alCSV(destino, nombre, r.tiempo); return r;
};
const comprobadas = (l) => `   De ${l.length} cosas comprobadas, ${l.filter((x) => x.cumple).length} van bien, ${l.filter((x) => x.cumple === false).length} no, y de ${l.filter((x) => x.cumple === undefined).length} no se ha podido saber`;

/** Le da a la IA esas herramientas para un solo encargo, y se las quita cuando acaba. */
export async function manda(c, destino, nombre, texto, turnos, avisa) {
  const { ia } = await quienLleva(); if (ia) return conOtra(ia, Object.assign(c, { quedan: turnos }), avisa)(destino, nombre, texto, turnos);
  const mcp = await ofrece(Object.assign(c, { quedan: turnos }), avisa);
  await paraHermes();
  return hermes(destino, nombre, texto, turnos).finally(async () => { await paraHermes(); mcp.close(); mcp.closeAllConnections(); });
}

export const encargo = (c, foco, promesas, nota, medias = '', raros = [], nadie = []) => `Pruebas ${c.manos.COSA.nombre} usándola como una persona, hasta encontrar lo que falla. Tienes dos herramientas: usar (abre ${c.manos.COSA.la} desde cero, hace los pasos y te cuenta qué cambia en cada uno) y apuntar (guarda un fallo). Sus nombres enteros son mcp__testarudo__usar y mcp__testarudo__apuntar.

${promesas ? `Esto es lo que pidió su dueño. Lo que habla de código no te toca; lo que promete a quien la usa, sí:\n<<<\n${promesas}\n>>>` : 'No hay encargo escrito: fíjate en lo que prometen sus propios textos.'}

Cómo trabajar:
- Empieza con usar sin pasos, para ver la pantalla entera.
- Antes de cada pasada, piensa qué debería salir y haz tú la cuenta. Después mira si ha cambiado justo eso, ni más ni menos.
- Haz pasadas con varios pasos seguidos, como los haría una persona. Con desde sigues donde lo dejó otra pasada; sin desde, empieza de nuevo, sin nada de lo que guardaras antes. Para ver si algo se guarda, guárdalo y ${c.manos.COSA.vuelve} en la misma pasada.
- Si algo NO CAMBIA NADA y debería, es un fallo. También si un control solo se cambia a sí mismo y su efecto no se ve en ningún sitio, ni después de aplicarlo. Y si un número no es el que toca.
- Cuando algo no salga como debe, haz la pasada más corta que lo enseñe y usa apuntar con su número. Apúntalo en ese momento, no al final.
- Un mismo fallo se apunta una vez. Si después lo ves más claro o en más sitios, usa apuntar con sustituye.
- No apuntes gustos, mejoras ni cosas que ${c.manos.COSA.la} no promete.${nota ? `\n- ${nota}` : ''}

En esta vuelta: ${foco}

Ya apuntados, no los repitas:
${c.lista()}
${medias ? `\nLa vuelta anterior se quedó sin turnos y dejó esto escrito. Si cuenta algún fallo que no esté apuntado, empieza por comprobarlo y apuntarlo:\n<<<\n${medias}\n>>>\n` : ''}${raros.length ? `\n${c.manos.COSA.raros}\n${raros.slice(0, 30).map((x) => `- ${x}`).join('\n')}\n` : ''}${c.vistos.size ? `\nSin tocar todavía: ${c.sinTocar().slice(0, 25).join(', ') || 'nada'}\n` : ''}${nadie.length ? `\nDe su código, esto no se ha ejecutado todavía ninguna vez. No son fallos: es una pista de lo que falta por usar. Piensa cómo se llega a cada cosa desde la pantalla y pruébalo; si no se llega de ninguna manera, déjalo:\n${nadie.slice(0, 15).map((x) => `- ${x.archivo}${x.entero ? ', entero: puede ser una pantalla en la que no has entrado' : `, línea ${x.linea}: ${x.codigo}`}`).join('\n')}\n` : ''}
Cuando no se te ocurra nada más que probar en esta vuelta, responde solo FIN.`;

const GUIADA = 'Vuelta guiada: comprueba con preguntas cortas lo que promete';
const cual = (x) => (esDireccion(x) ? x : resolve(x));
const CUADERNO = 'cuaderno.bin', MEDIAS = 'a-medias.json'; // el cuaderno entero, y lo que se dice de él en el Taller
/** La última sesión de esa carpeta, si se quedó a medias: dónde está, cuántas vueltas acabó y cuántos fallos llevaba. */
export async function aMedias(carpeta, sesiones = guardaEn('sesiones')) {
  const d = (await readdir(sesiones).catch(() => [])).filter((x) => x.slice(0, -17) === claveDe(carpeta)).sort().at(-1), j = d && (await readFile(join(sesiones, d, MEDIAS), 'utf8').then(JSON.parse, () => undefined)); // NOMBRE-2026-12-24-03-15
  return j?.carpeta === cual(carpeta) && existsSync(join(sesiones, d, CUADERNO)) ? { destino: join(sesiones, d), ...j } : undefined;
}
/** Cuando una sesión acaba entera ya no hay nada que seguir. */
export const olvida = (destino) => Promise.all([MEDIAS, CUADERNO].map((f) => rm(join(destino, f), { force: true })));

/** Prueba esa carpeta. Con `sigue`, si la última vez se quedó a medias continúa por donde iba: la misma copia, los fallos que llevaba y las vueltas que faltan. */
export async function sesion(carpeta, vueltas, avisa = console.log, { sigue = false, pistas = false, guiada, sesiones = guardaEn('sesiones'), encarga, quien, puerto = PUERTO, espera = ESPERA } = {}) {
  carpeta = cual(carpeta); quien ??= encarga ? { quien: 'Hermes y Qwen4', hermes: true } : await quienLleva();
  const manos = manosDe(carpeta), previa = sigue ? await aMedias(carpeta, sesiones) : undefined, era = previa ? deserialize(await readFile(join(previa.destino, CUADERNO))) : {};
  const nombre = claveDe(carpeta), destino = previa?.destino ?? join(sesiones, `${nombre}-${hoy()}`), copia = join(destino, 'copia');
  const { donde, promesas = era.promesas, nota, codigo, cierra } = await (previa && !esDireccion(carpeta) ? manos.abre(copia) : manos.prepara(carpeta, copia)), guiar = era.guiar ?? !!(quien.ia && manos !== android && (guiada ?? pequena(quien.ia))), van = era.vueltas ?? vueltas, focos = guiar ? [GUIADA, ...manos.FOCOS.slice(0, (van ?? 1) - 1)] : manos.FOCOS.slice(0, van); // la guiada va primero, y si no se piden más, sola
  await mkdir(destino, { recursive: true });
  const c = cuaderno(donde, manos, promesas, era.c), empieza = Date.now() - (era.minutos ?? 0) * 60000;
  let { medias = '', hechas = 0, cola = [...focos.keys()], raros, tiempos = [], comprobado = [] } = era, corte = '', repetida = false, rotas = []; // `cola` son las vueltas que faltan, y `rotas`, las que se han cortado dos veces
  // En cada paso: si se corta (se apaga el PC, lo paras para jugar), se puede seguir otro día.
  const guarda = () => {
    const minutos = (Date.now() - empieza) / 60000, cuando = new Date().toISOString();
    try {
      writeFileSync(join(destino, 'fallos.json'), JSON.stringify(c.fallos.map((f) => ({ titulo: f.titulo, promesa: f.promesa, esperado: f.esperado, obtenido: f.obtenido, pasos: f.hechos.map((h) => h.paso) })), null, 1)); // para examen/juez.mjs
      writeFileSync(join(destino, `${CUADERNO}.nuevo`), serialize({ c: c.guardado(), promesas, vueltas: focos.length, medias, hechas, cola: [...rotas, ...cola], raros, tiempos, minutos, guiar, comprobado }));
      renameSync(join(destino, `${CUADERNO}.nuevo`), join(destino, CUADERNO)); // de golpe, para que nunca quede uno a medio escribir
      writeFileSync(join(destino, MEDIAS), JSON.stringify({ carpeta, vueltas: focos.length, hechas, fallos: c.fallos.length, minutos, cuando }));
    } catch (e) { avisa(`   No se ha podido guardar por dónde va: ${e.message}`); }
  };
  const nadie = () => { try { return c.cuentas.size ? codigo?.(c.cuentas) : undefined; } catch { return undefined; } }; // lo que no ha ejecutado nadie de su código. Es un extra: si no se puede saber, se sigue igual
  if (previa) avisa(`Sigo por donde iba: ${hechas} de ${focos.length} vueltas hechas y ${c.fallos.length} fallos apuntados`);
  const libre = (n) => (['hermes', 'ia'].some((x) => existsSync(join(destino, `${x}-${n}.jsonl`))) ? libre(`${n}b`) : `${n}`); // el registro de antes no se pisa
  const cuentaLo = (que, a, t) => { guarda(); avisa(que === 'apuntar' ? `   ${/^Se repite/.test(t) ? '✖ fallo' : '– descartado'}: ${a.titulo}` : `   ${a.pasos?.map((x) => manos.dicho(x)).join(' · ').slice(0, 150) || 'mira la pantalla'}`); };
  let mcp;
  try {
    if (quien.hermes) { mcp = await ofrece(c, cuentaLo, puerto); await paraHermes(); }
    if (!raros) {
      raros = manos !== android ? await c.barre(undefined, esDireccion(carpeta) ? { hasta: Date.now() + 120000 } : {}) : []; // en el móvil cada toque son veinte segundos, y casi todo está detrás de un login
      if (raros.length) avisa(`Al tocarlo todo una vez, no responden ${raros.length}: ${raros.map((x) => x.split(' → ')[0]).join(', ')}`);
    }
    while (cola.length) {
      const [i] = cola;
      avisa(`Vuelta ${i + 1} de ${focos.length}: ${focos[i].split(/[:.]/)[0]}`);
      c.quedan = TURNOS;
      const antes = c.pasadas.length, a = guiar && i === 0 ? await conPreguntas(quien.ia, c, cuentaLo, { promesas, nota, raros })(destino, libre(i + 1)) : await (quien.ia ? conOtra(quien.ia, c, cuentaLo) : encarga ?? hermes)(destino, libre(i + 1), encargo(c, focos[i], promesas, nota, medias, raros, pistas ? nadie()?.faltan : []), TURNOS), usada = c.pasadas.length > antes;
      const pena = (c.pasadas.length - antes < TURNOS / 2 && a.corte) || (usada ? '' : `${quien.ia ? 'La IA' : 'Hermes'} no usó ${manos.COSA.la}`), van = c.fallos.length; // cortada con media vuelta hecha, vale: repetirla entera cuesta otros 25 minutos
      if (a.comprobado) { comprobado = a.comprobado; avisa(comprobadas(comprobado)); }
      medias = a.medias; if (a.tiempo) tiempos.push({ vuelta: i + 1, ...a.tiempo });
      raros = manos === android && i === 1 && !pena ? await c.tuerce().catch(() => []) : pena ? raros : [];
      if (manos === android && i === 1 && !pena) avisa(`Al repetirlo girando el móvil salen distintas ${raros.length} cosas${c.fallos.slice(van).map((f) => `\n   ✖ fallo: ${f.titulo}`).join('')}`);
      await android.apaga(); // cuanto más rato lleva encendido, más memoria coge, y con menos de 2 GB libres Qwen4 deja de contestar. La siguiente pasada lo enciende limpio
      avisa(`   ${c.pasadas.length - antes} pasadas, ${c.fallos.length} fallos en total (salida ${a.salida})`);
      if (pena && !repetida) { avisa(`   Se ha cortado: ${pena}. Espero un minuto y repito la vuelta`); await new Promise((ok) => setTimeout(ok, espera)); repetida = true; continue; }
      cola.shift(); repetida = false;
      if (pena) { corte = pena; rotas.push(i); } else hechas++;
      if (!c.pasadas.length) throw new Error(`${pena}. Mira ${a.registro}`);
      guarda();
      if (!usada) { avisa(`   Se ha vuelto a cortar: ${pena}. Lo dejo aquí, con lo que ya había`); break; }
    }
  } catch (e) { cierra(); throw e; } // con la web todavía servida, el programa no acabaría nunca
  finally { if (quien.hermes) await paraHermes(); mcp?.close(); mcp?.closeAllConnections(); }
  return { c, quien: quien.quien, destino, nombre, carpeta, donde, cierra, vueltas: focos.length, hechas, corte, tiempos, comprobado, codigo: nadie(), minutos: (Date.now() - empieza) / 60000 };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) (async () => { // sin esperarlo aquí: lo que carga después puede necesitar este mismo archivo, y se quedarían esperándose los dos
  const [abre, arregla, sigue, pistas, guiada, libre] = ['--abre', '--arregla', '--sigue', '--pistas', '--guiada', '--libre'].map((x) => process.argv.includes(x)), carpetas = process.argv.slice(2).filter((x) => !x.startsWith('--')), vueltas = /^\d+$/.test(carpetas.at(-1)) ? Number(carpetas.pop()) : undefined;
  const sesiones = guardaEn('sesiones');
  if (!carpetas.length) { console.log('Escribe detrás la dirección de una web (mi-web.com, localhost:5173) o la carpeta de un proyecto.'); process.exit(1); }
  const quien = await quienLleva().catch((e) => { console.log(e.message); process.exit(1); });
  if (quien.ia) console.log(`Lo prueba ${quien.quien}.${quien.ia.casa ? '' : ` Ojo: esa IA no está en tu ordenador, así que lo que se vea en la pantalla se le manda a ${fueraDe(quien.ia)}.`}`);
  if (quien.ia && fueraDe(quien.ia) && !(await dejaFoto(quien.ia, enTerminal()))) console.log(SIN_VER(fueraDe(quien.ia))); // si no hay nadie delante, sigue sin fotos
  let hecho;
  for (const pedida of carpetas) {
    const carpeta = existsSync(pedida) ? pedida : direccionDe(pedida);
    console.log(`\n=== ${pedida}`);
    if (!carpeta) { console.log('No la encuentro. Pon la dirección de una web (mi-web.com) o la carpeta de un proyecto.'); process.exitCode = 1; continue; }
    const app = !esDireccion(carpeta) && android.esApp(resolve(carpeta));
    try {
      await enciende(app); // cada vez, por si se ha caído a mitad de la noche
      const memoria = freemem() / 2 ** 30; // el emulador llega a gastar 4,6 GB, Hermes medio, y Qwen4 se para si quedan menos de 2
      if (app && memoria < 7.5) throw new Error(`quedan ${memoria.toLocaleString('es', { maximumFractionDigits: 1 })} GB de memoria libre y hacen falta 7,5. Cierra lo que tengas abierto; si Qwen4 ya lo estaba, también su ventana, y lo enciendo yo con menos memoria`);
      const medias = !sigue && (await aMedias(carpeta)); if (medias) console.log(`La última vez se quedó a medias (${medias.hechas} de ${medias.vueltas} vueltas, ${medias.fallos} fallos) y esta empieza de cero. Para seguir aquella, repite lo mismo con --sigue`);
      const s = await sesion(carpeta, vueltas, console.log, { sigue, pistas, guiada: guiada || (libre ? false : undefined) }), { c, destino, minutos } = s;
      console.log('Grabo los vídeos');
      await informe(s).finally(s.cierra);
      if (!s.corte) await olvida(destino); // si le falta alguna vuelta, se puede seguir
      console.log(`\n${c.fallos.length} fallos en ${minutos.toFixed(1)} min, con ${c.pasadas.length} pasadas${s.corte ? `. INCOMPLETA, ${s.hechas} de ${s.vueltas} vueltas: ${s.corte}` : ''}\n${c.lista()}\n${join(destino, 'index.html')}`);
      if (arregla && !app && !esDireccion(carpeta)) await (await import('./arregla.mjs')).arreglaSesion(sesiones, (await leidas(sesiones)).find((x) => x.d === basename(destino))).catch((e) => console.error(`No lo he podido arreglar: ${e.message}`));
      hecho = hecho === undefined ? join(destino, 'index.html') : null; // con varias webs se abre la lista
    } catch (e) { console.error(`No se ha podido: ${e.message}`); process.exitCode = 1; } // una web que falla no para las demás
    await portada(sesiones);
  }
  await android.apaga();
  console.log(`\nTodas: ${join(sesiones, 'index.html')}`);
  if (abre && hecho !== undefined) abreFuera(hecho ?? join(sesiones, 'index.html'));
})();
