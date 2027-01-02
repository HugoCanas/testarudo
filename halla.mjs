// Averiguar algo leyendo Internet, sin IA: «dime el 11 inicial del Athletic», «el precio más barato de 32 GB de RAM».
// La primera mitad no toca la red ni el navegador, ni mira la hora ni usa el azar: con lo mismo sale siempre lo mismo. La segunda busca y lee.
import { setTimeout as pausa } from 'node:timers/promises';
import { lanzaDeFuera, PASO } from './ajustes.mjs';
import { aduana as abreAduana } from './aduana.mjs';
import { urlDe } from './direcciones.mjs';
import { esDentro } from './enganos.mjs';
import { HAY_PANTALLA, PIDE_PERSONA } from './haz.mjs';
import { di, LENGUA_WEB, SU_IDIOMA } from './idioma.mjs';
import { deCasa } from './juzga.mjs';
import { paraFuera } from './mefio.mjs';

// ───── La mitad sin red ─────

/** Sin acentos y en minúsculas, letra por letra: así una posición vale igual en el texto de antes y en este. */
const plano = (t) => [...t].map((c) => (c.length > 1 ? c : c.normalize('NFD')[0].toLowerCase()[0])).join('');
const liso = (t) => String(t).normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
const VACIAS = new Set('a al ante algo como con cual cuales cuando cuanto cuanta cuantos cuantas de del desde dime donde el ella en entre es esta este estos estas ese esa eso fue hay la las le lo los mas me mi muy o para pero por que quien quienes se ser si sin sobre son su sus tal te tiene un una unos unas y ya hoy ahora the an and are at be by did do does for from how in is it its of on or that this to was what when where which who with me my please'.split(' '));
const palabras = (t) => liso(t).match(/[\p{L}\d]+/gu) ?? [];

const CORTESIA = /^(?:(?:oye|hola|hey|hi|hello|buenas|buenos dias|por favor|porfa|porfi|testarudo|please|vale|ok|perdona|a ver)\s+)+/;
const PUEDES = /^(?:(?:me\s+)?(?:puedes|podrias|podras|sabes|can you|could you|would you)\s+(?:me\s+)?(?:please\s+)?|(?:(?:quiero|necesito) que me|me gustaria que me)\s+|(?:quiero|necesito|me gustaria|querria|quisiera|i want to|i need to|id like to)\s+(?=\S*(?:ar|er|ir|arme|irme|erme|me)\b|know|find|search))/;
const HACER = String.raw`(?:compra\p{L}*|reserva(?:r|me)?|encarga(?:r|me)?|pide(?:me)?|pidas|pedir(?:me)?|envia(?:r|me)?|manda(?:r|me|le)?|escribe(?:le|me)?|escribir|borra(?:r|me)?|elimina(?:r)?|rellena(?:r|me)?|descarga(?:r|me)?|bajame|apunta(?:r|me)?|anota(?:r|me)?|abre(?:me)?|abrir(?:me)?|haz(?:me|lo)?|hacer|pon(?:me)?|poner|guarda(?:r|me)?|paga(?:r|me)?|cancela(?:r|me)?|revisa(?:r|me)?|comprueba|comprobar|analiza(?:r)?|pulsa|entra|instala(?:r|me)?|arregla(?:r|me)?|crea(?:r|me)?|traduce(?:me)?|traducir|resume(?:me)?|recuerda(?:me)?|llama|imprime(?:me)?|sube|publica|copia|mueve|cierra|anade|sign|buy|book|order|send|write|delete|remove|fill|download|open|make|save|pay|cancel|check|fix|create|translate|remind|call|print|upload|post|copy|move|close|add|set|log)`;
const ACCION = new RegExp(String.raw`(?:^|\s(?:y|and|luego|then)\s+)${HACER}(?!\p{L})`, 'u');
const PREGUNTA = /^(?:que|cual|cuales|quien|quienes|cuanto|cuanta|cuantos|cuantas|cuando|donde|como|por que|para que|a que|en que|de que|what|whats|which|who|whos|how|when|where|why|is|are|does|did|will|was)\b/;
const BUSCA = /^(?:(?:me\s+)?(?:dices|dime|diga|digas|dinos|decirme|decir|buscame|busca|buscar|busques|buscarme|averigua\p{L}*|encuentra(?:me)?|encontrar(?:me)?|investiga(?:r|me)?|quiero saber|necesito saber|saber|cuentame|explicame|tell me|find(?: me)?|search(?: for)?|look up|google|know)(?!\p{L})\s*)+/u;
const PRECIO = /\b(?:precios?|barat[oa]s?|cuesta[ns]?|cuanto (?:vale|valen)|coste|ofertas?|comparador|prices?|cheap(?:er|est)?|cost|how much|deals?)\b/;
/** Lo que se entiende de otra manera, o no está en Internet: que no se lo quede. */
const NO_ES = [
  /\b(?:avisa\p{L}*|aviseme|vigila\p{L}*|pendiente de|notifica\p{L}*|alert me|notify|let me know|warn me|remind me)\b|^tell me (?:when|if) .*(?:drops?|available|there is|goes|changes)/u,
  /\b(?:me fio|de fiar|estafa|timo|fraude|engano|phishing|scam|legit|trustworthy|can i trust)\b/,
  /\b(?:una guia|guia de como|tutorial|ensename|muestrame como|show me how|a guide)\b/,
  /\b(?:mi|mis|my) (?:correo|email|cita|pedido|factura|cuenta|web|pagina|archivo|carpeta|ordenador|foto|nota|banco|contrasena|calendario|agenda|movil|programa|escritorio|documento|mensaje|paquete|computer|file|folder|account|order|password|photo|website|appointment)/,
  /\b(?:en|on|at|in)(?: la| el)? (?:amazon|ebay|wallapop|wikipedia|youtube|google(?! shopping)|idealista|pccomponentes|mediamarkt|aliexpress|booking|renfe|twitter|instagram|facebook|tiktok|milanuncios|vinted|biblioteca|sede|web de|pagina de)\b/,
  /\b(?:roto|rotos|rota|rotas|broken)\b.*\b(?:web|pagina|site)\b|\b(?:web|pagina|site)\b.*\b(?:roto|rota|broken)\b/,
  /\bsiguen? (?:funcionando|valiendo|yendo)\b|\bstill work/,
  /^(?:y|and)\s|^(?:quien eres|que eres|que puedes|que sabes hacer|como estas|que tal|who are you|what can you|how are you)\b/,
  /\b(?:esto|eso|aquello|ahi|aqui|here)\b|(?<!\b(?:al|el) )\b(?:este|ese|esa) (?!(?:ano|temporada|mes|fin|siglo|mundial|verano|invierno|otono)\b)|\b(?:de|en|a|con|sobre|in|on|of|about) (?:esta|this|that) (?!(?:semana|tarde|noche|manana|liga|temporada|primavera|jornada|eurocopa|year|season|week|month|weekend|morning|evening|summer|winter)\b)|\b(?:esta|this|that) (?:foto|web|pagina|imagen|carta|pantalla|photo|page|picture|message|website)\b/,
];
const RUTINA = /\b(?:cada|every|each) (?:\d+|media|dia|manana|tarde|noche|hora|semana|mes|lunes|martes|miercoles|jueves|viernes|sabado|domingo|day|morning|night|hour|week|month|monday|friday)|\btod[oa]s l[oa]s\b|\ba diario\b|\brutina\b|\bdaily\b|\ba las? \d/;
const SITIO = /https?:|\bwww\.|[\p{L}\d-]+\.(?:com|es|org|net|eu|io|example|top|info|gov|edu|cat|eus|gal|uk|de|fr|it|pt|mx|ar|co)(?![\p{L}\d])|\blocalhost\b|\b\d{1,3}(?:\.\d{1,3}){3}\b|[a-z]:\\|(?:^|\s)[~.]{0,2}\/[\p{L}.]/iu;

/** Quita del principio (o del final) de `o` lo que `re` encuentre en su versión sin acentos. */
const sinPrincipio = (o, re) => o.slice(re.exec(plano(o))?.[0].length ?? 0).trim();
const sinFinal = (o, re) => { const m = re.exec(plano(o)); return m ? o.slice(0, m.index).trim() : o; };

/** Si la persona pregunta algo, o pide buscar algo que se contesta leyendo Internet, sin nombrar una web ni pedir que se haga nada: { que, precio }. Si no, nada. */
export function quiereSaber(texto) {
  const dicho = String(texto ?? '').trim(); if (!dicho || dicho.length > 300 || dicho.includes('\n') || SITIO.test(dicho)) return undefined;
  let o = [...dicho.normalize('NFC').replace(/['’]/g, '')].map((c) => (/[\p{L}\d+€$.,/*=-]/u.test(c) ? c : ' ')).join('').replace(/(?<!\d)[.,]|[.,](?!\d)/g, ' ').replace(/\s+/g, ' ').trim();
  o = sinFinal(sinPrincipio(o, CORTESIA), /\s+(?:por favor|porfa|please|gracias|thanks)$/); o = sinPrincipio(sinPrincipio(o, PUEDES), CORTESIA);
  const t = plano(o), precio = PRECIO.test(t);
  if (!t || ACCION.test(t) || NO_ES.some((r) => r.test(t)) || (!PREGUNTA.test(t) && RUTINA.test(t)) || (!precio && /\b(?:bloc de notas|word|excel|powerpoint|outlook|paint|calculadora|explorador|notepad|calculator)\b/.test(t))) return undefined;
  if (!(/\?/.test(dicho) || PREGUNTA.test(t) || BUSCA.test(t) || precio)) return undefined;
  let que = sinPrincipio(o, BUSCA);
  que = sinFinal(que, /\s+(?:en|con|usando|mirando|on|in|using)(?: un| algun| el| a| the)? (?:comparador(?: de precios)?|price comparison(?: site| website)?|internet|la web|google)$/);
  if (precio) {
    que = sinPrincipio(que, /^(?:(?:cual es |what is |whats )?(?:el |la |los |las |the )?(?:(?:mejor |best )?(?:precios?|coste|ofertas?|price|deals?)(?: mas (?:barat[oa]|bajo|economico))?|(?:mas barat[oa]|cheapest|lowest) price|cheapest)(?: que (?:haya|encuentres))? (?:de |del |para |of |for |en )?|cuanto (?:me )?(?:cuesta|vale|cuestan|valen) |how much (?:is|are|does|do) )+/);
    que = sinFinal(sinFinal(que, /\s+cost$/), /\s+(?:mas barat[oa]s?|barat[oa]s?|mas economic[oa]s?|al mejor precio|de oferta|cheap(?:est)?)$/);
  }
  que = sinPrincipio(que, /^(?:el|la|los|las|un|una|unos|unas|the|a|an|de|del|si) /);
  return consulta(que) && !/^[\d\s+*/=.,-]+$/.test(plano(que).replace(/^cuanto (?:es|son) |^(?:what is|whats) /, '')) ? { que, precio } : undefined;
}

/** Las palabras con las que se busca: sin las de relleno ni «de este año», que no dicen nada. */
export function consulta(texto) {
  return String(texto ?? '').replace(/(?:\bde )?\b(?:est[ea]|this) (?:año|temporada|year|season)\b/giu, ' ').split(/[^\p{L}\d.,-]+|[.,](?!\d)/u).filter((w) => w && !VACIAS.has(liso(w))).join(' ');
}

/** Con qué palabras se pide el equipo que sale a jugar. */
export const ONCE = /(?<![\p{L}\d])(?:11(?: inicial)?|once(?: inicial)?|onces?|alineaci[oó]n(?:es)?|titulares|plantilla|equipo inicial|line-?up|starting (?:11|xi|eleven)|squad)(?![\p{L}\d])/giu;
const DE_AHORA = /\b(?:est[ea]|this) (?:año|temporada|year|season)\b|\b(?:actual|ahora|hoy|current|today)\b/iu;
/** La temporada de fútbol y demás en esa fecha («2027-01-02»): empieza en julio. */
export function temporada(hoy) { const a = Number(hoy.slice(0, 4)) - (Number(hoy.slice(5, 7)) < 7 ? 1 : 0); return `${a}-${String((a + 1) % 100).padStart(2, '0')}`; }
const VERBO = /^(?:gan(?:o|aron)|venci\w+|mide[n]?|pesa[n]?|naci(?:o|eron)|muri(?:o|eron)|falleci\w+|invent(?:o|aron)|descubri\w+|escribi\w+|pint[oa]\w*|tiene[n]?|vive[n]?|esta[n]?|hizo|hicieron|won|wins|born|died|invented|discovered|wrote|painted|tall|does|has|have|lives?)$/;
/** Con qué palabras se busca en Wikipedia, lo mejor primero. `hoy` es la fecha, «2027-01-02». */
export function variantes(que, hoy, idioma = 'es') {
  const once = new RegExp(ONCE.source, 'iu').test(que), base = consulta(once ? que.replace(ONCE, ' ') : que) || consulta(que), t = temporada(hoy);
  if (once || /\b(?:temporada|season)\b/i.test(que)) return [idioma === 'es' ? `${base} temporada ${t}` : `${t.replace('-', '–')} ${base} season`, base];
  // Wikipedia pide que estén todas las palabras, y «ganó» o «mide» no suelen estar en el artículo
  const sin = base.split(' ').filter((w) => !VERBO.test(liso(w))).join(' ');
  return [...new Set([...(DE_AHORA.test(que) ? [`${base} ${hoy.slice(0, 4)}`] : []), base, sin || base])];
}

/** La raíz de una palabra: sin plural y, si es larga, sus cinco primeras letras. */
const raiz = (w) => (/^\d/.test(w) ? w : (w.length > 4 ? w.replace(/(?<=[lnrdz])es$|s$/, '') : w).slice(0, 5));

/** De los títulos que ha dado cada búsqueda, los que más se parecen a lo que se pide. */
export function mejoresTitulos(listas, que, hoy) {
  const q = new Set(palabras(variantes(que, hoy).at(-1)).map(raiz)), t = temporada(hoy), puntos = new Map(), pide = liso(que);
  for (const l of listas) for (const [i, titulo] of l.entries()) {
    const s = liso(titulo).replace(/–/g, '-'), w = new Set(palabras(titulo).map(raiz)), comunes = [...q].filter((x) => w.has(x)).length;
    const otro = (/\(([^)]*)\)|\b(femenin\w*|juvenil|women|baloncesto|basketball)\b|\sb$/.exec(s)?.[0] ?? '').replace(/[()]/g, '').trim();
    const suma = comunes * 3 + (comunes && s.includes(t) ? 4 : 0) - (otro && !pide.includes(otro) ? 5 : 0) - (s.match(/\d{4}/) && !s.includes(t) && !pide.includes(s.match(/\d{4}/)[0]) ? 4 : 0) + 2 / (i + 1);
    puntos.set(titulo, Math.max(suma, puntos.get(titulo) ?? -99));
  }
  // Si hay uno que se llama justo así, los que solo se parecen son otros: el Athletic Club no es el Athletic Club Ajaccien
  const es = (x) => liso(x) === liso(variantes(que, hoy).at(-1)), justo = [...puntos.keys()].some(es);
  return [...puntos].sort((a, b) => b[1] - a[1]).filter(([x, p]) => p > 0 && (!justo || es(x) || x.replace(/–/g, '-').includes(t))).map(([x]) => x);
}

const ENTIDADES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', ndash: '–', mdash: '—', euro: '€' };
/** El HTML de un artículo de Wikipedia como texto: los apartados con «## » delante, y cada fila de una tabla en una línea. */
export function deHtml(html) {
  return String(html).replace(/ data-mw=(?:'[^']*'|"[^"]*")/g, '').split(/<(?:table|div)[^>]*class="[^"]*\bnavbox/)[0].replace(/\s+/g, ' ') // data-mw lleva dentro la receta de la plantilla, con sus propios «>»
    .replace(/<(style|script)\b.*?<\/\1>|<!--.*?-->|<sup\b[^>]*class="[^"]*reference.*?<\/sup>|<ol class="references".*?<\/ol>|<span class="mw-editsection".*?\]<\/span><\/span>|<span\b[^>]*display: ?none[^>]*>[^<]*<\/span>/g, '')
    .replace(/<tr\b[^>]*>(?:(?!<tr\b|<\/tr>).)*<\/tr>/g, (f) => `\n${f.replace(/<\/?(?:p|div|br|li|ul)\b[^>]*>/g, ' ').replace(/<\/t[dh]> *(?=<t[dh])/g, ' | ')}\n`)
    .replace(/<h[1-6]\b[^>]*>/g, '\n## ').replace(/<\/?(?:p|div|br|li|ul|ol|table|caption|h[1-6]|dl|dd|dt)\b[^>]*>/g, '\n').replace(/<[^>]*>/g, '')
    .replace(/&(#x?[\da-f]+|\w+);/gi, (f, x) => { if (x[0] !== '#') return Object.hasOwn(ENTIDADES, x) ? ENTIDADES[x] : f; const n = /^#(?:\d+|x[\da-f]+)$/i.test(x) ? Number(`0${x.slice(1)}`) : NaN; return n <= 0x10ffff && !(n >= 0xd800 && n < 0xe000) ? String.fromCodePoint(n) : f; }) // una mal escrita se queda como está
    .split('\n').map((x) => x.replace(/ +/g, ' ').trim()).filter((x) => x && x !== '##' && x !== '|').join('\n');
}

/** Lo que quiere decir lo mismo al preguntar. */
const IGUALES = ['11 once alineacion titulares lineup plantilla squad', 'inicial titular once alineacion', 'gano campeon ganador vencio won winner', 'nacio nacimiento born', 'mide altura metros altitud tall height', 'murio fallecio muerte died', 'entrenador tecnico coach manager'].map((g) => g.split(' ').map(raiz));
const NOMBRE = /^\p{Lu}[\p{L}'’.-]*(?:\s+(?:de\s+|del\s+|van\s+)?\p{Lu}[\p{L}'’.-]*){0,3}$/u;
/** Cuántos nombres seguidos hay, como en una alineación. */
const nombres = (t) => t.replace(/^[^:|]{0,80}:\s*/, '').split(/\s*[,;|]\s*|\s+[-–]\s+|\s+(?:y|and)\s+/).filter((x) => NOMBRE.test(x.replace(/\s*\([^)]*\)|\.$/g, '').trim())).length;

/** La página en trozos: frases, y las listas y las tablas enteras. Cada uno con el apartado en el que está. */
function enTrozos(pagina) {
  const sale = []; let lista = [], tabla = [], apartado = '';
  const pon = (texto, entero) => sale.push({ texto, apartado, entero });
  const suelta = () => { if (lista.length > 3) pon(lista.join(', '), true); else for (const x of lista) pon(x); if (tabla.length) pon(tabla.join('; '), true); lista = []; tabla = []; };
  for (const cruda of String(pagina).split('\n')) {
    const x = cruda.replace(/\t+/g, ' | ').replace(/\s+/g, ' ').trim(); if (!x) continue;
    if (x.startsWith('## ')) { suelta(); apartado = x.slice(3); }
    else if (x.includes(' | ')) { if (lista.length || tabla.length > 39) suelta(); tabla.push(x.split('|').map((c) => c.trim()).filter((c) => c && !c.endsWith(' !')).join(' | ')); } // «España !» es lo que usa Wikipedia para ordenar las banderas
    else if (x.length < 45 && !/[.!?…]$/.test(x) && x.split(' ').length < 6) { if (tabla.length && tabla.length < 40) { tabla.push(x); continue; } if (tabla.length || lista.length > 39) suelta(); lista.push(x); } // «Porteros», «Defensas»: una fila de una sola casilla no parte la tabla
    else { suelta(); for (const f of x.length > 200 ? x.split(/(?<=[.!?…])\s+(?=[\p{Lu}¿¡"«\d])/u) : [x]) pon(f); }
  }
  suelta(); return sale;
}

/** La tabla de una plantilla, solo con los nombres: «Porteros: Unai Simón, Álex Padilla; Defensas: …». Los dorsales, la edad y de dónde vienen confunden a una IA pequeña. Si no es una de esas, tal cual. */
function enNombres(tabla) {
  const sale = []; let cuantos = 0;
  for (const fila of tabla.split('; ')) {
    const c = fila.split(' | '); if (c.length === 1) { if (c[0].length > 3) sale.push([c[0], []]); continue; } if (!/\d/.test(fila)) continue;
    const quien = c.find((x) => NOMBRE.test(x) && !/^\p{Lu}{2,4}$/u.test(x)); if (!quien) continue;
    if (!sale.length) sale.push(['', []]); sale.at(-1)[1].push(quien); cuantos++;
  }
  return cuantos > 10 ? sale.filter(([, l]) => l.length).map(([de, l]) => `${de ? `${de}: ` : ''}${l.join(', ')}`).join('; ') : tabla;
}

const APARTADO_ONCE = /alineaci|\bonce\b|titulares|plantilla|squad|line-?up/i;
const recorta = (t, n) => (t.length > n ? `${t.slice(0, n).trimEnd()}…` : t);
/** Los `n` trozos de la página que mejor contestan a `que`, los mejores primero: { texto, puntos }. */
export function trozos(pagina, que, n = 3, hoy = '') {
  const grupos = [...new Set(palabras(consulta(que)).map(raiz))].map((w) => new Set([w, ...IGUALES.filter((g) => g.includes(w)).flat()]));
  if (!grupos.length) return [];
  const once = new RegExp(ONCE.source, 'iu').test(que), l = enTrozos(pagina).map((x) => { const w = palabras(x.texto).map(raiz); return { ...x, w, tiene: new Set(w), de: new Set(palabras(x.apartado).map(raiz)) }; });
  const toca = (s, g) => { for (const w of g) if (s.has(w)) return true; return false; };
  const peso = grupos.map((g) => Math.log(1 + l.length / (1 + l.filter((x) => toca(x.tiene, g)).length)));
  const valen = [];
  for (const [i, x] of l.entries()) {
    let propias = 0, cerca = 0, puntos = 0;
    for (const [k, g] of grupos.entries()) if (toca(x.tiene, g)) { propias++; puntos += peso[k]; } else if (toca(x.de, g) || (i && toca(l[i - 1].tiene, g))) { cerca++; puntos += peso[k] / 2; } // lo de justo antes y el apartado son su título
    const deOnce = once && nombres(x.texto) > 8, suApartado = once && x.entero && APARTADO_ONCE.test(x.apartado);
    if (!(suApartado && nombres(x.texto) > 8) && !(deOnce && propias + cerca) && (!propias || propias + cerca < Math.min(2, grupos.length))) continue;
    for (let k = 1; k < grupos.length; k++) if (x.w.some((w, j) => j && grupos[k].has(w) && grupos[k - 1].has(x.w[j - 1]))) puntos += 1;
    if (deOnce) puntos += suApartado ? (/alineaci|\bonce\b|titulares|line-?up/i.test(x.apartado) ? 30 : 26) : 12;
    puntos /= 1 + Math.max(0, x.w.length - 60) / (x.entero ? 2000 : 200);
    valen.push({ texto: recorta(x.entero && x.apartado ? `${x.apartado}: ${suApartado ? enNombres(x.texto) : x.texto}` : x.texto, x.entero ? 3200 : 900), puntos, deOnce });
  }
  // La historia de un club está llena de onces de hace años: si está el de esta temporada, los otros confunden
  const t = once && hoy && !/\b(?:19|20)\d\d\b/.test(que) ? temporada(hoy) : '', deAhora = (x) => x.texto.replace(/–/g, '-').includes(t), hay = t && valen.some((x) => x.deOnce && deAhora(x)), vistos = new Set();
  return valen.filter((x) => !hay || !x.deOnce || deAhora(x)).sort((a, b) => b.puntos - a.puntos).filter((x) => !vistos.has(x.texto) && vistos.add(x.texto)).slice(0, n).map(({ texto, puntos }) => ({ texto, puntos }));
}

const CIFRA = String.raw`\d{1,3}(?:[.,  ]\d{3})+(?:[.,]\d{1,2})?|\d+(?:[.,]\d{1,2})?`;
const DINERO = new RegExp(String.raw`(?:(€|\$|£)\s?(${CIFRA})|(?<![\d.,])(${CIFRA})\s?(€|\$|£|EUR\b|USD\b|GBP\b|euros?\b))`, 'giu');
/** «1.299», «1,299.00», «129,99»: los grupos de tres son miles, y lo que queda detrás, céntimos. */
const numero = (t) => { const [, entero, cent = '0'] = /^(.*?)(?:[.,](\d{1,2}))?$/.exec(t); return Number(`${entero.replace(/\D/g, '')}.${cent}`); };
const MONEDA = { $: '$', usd: '$', '£': '£', gbp: '£' };
const UNIDAD = String.raw`(gb|tb|mb|mhz|ghz|hz|mah|w|pulgadas|inch(?:es)?|"|kg|litros|l|ml|cm|mm)(?![\p{L}\d])`;
/** Lo que mide cada cosa en un texto: «32gb», y «2x16 GB» cuenta como 32. */
function medidas(t) {
  const sale = new Set(), pon = (n, u) => sale.add(`${Number(String(n).replace(',', '.'))}${u.replace(/^(?:pulgadas|inch|inches)$/, '"').replace(/^litros$/, 'l')}`);
  const resto = liso(t).replace(new RegExp(String.raw`(\d+)\s*x\s*(\d+)\s*${UNIDAD}`, 'gu'), (_, a, b, u) => { pon(a * b, u); return ' '; }).replace(new RegExp(String.raw`(\d+)\s*${UNIDAD}\s*x\s*(\d+)(?!\s*${UNIDAD})`, 'gu'), (_, b, u, a) => { pon(a * b, u); return ' '; });
  for (const [, n, u] of resto.matchAll(new RegExp(String.raw`(\d+(?:[.,]\d+)?)\s*${UNIDAD}`, 'gu'))) pon(n, u);
  return sale;
}
const OTRA_COSA = /^(?:portatil|ordenador|pc|mini ?pc|sobremesa|laptop|movil|smartphone|tablet|funda|cable|adaptador|soporte|disipador)\b/;
const RUIDO = /env[ií]o|stock|valoraci|opinion|ofertas?$|^tienda|a[nñ]adir|^comprar|^ver |iva inc|cuota|ahorra|^antes|entrega|rec[ií]belo|cup[oó]n|shipping|add to|reviews/i;
/** Si ese producto es lo que se pide: con sus mismas cifras y alguna de sus palabras. */
function sirve(que) {
  const pide = liso(que), cifras = medidas(pide), modelos = pide.replace(new RegExp(String.raw`\d+(?:[.,]\d+)?\s*(?:x\s*\d+\s*)?${UNIDAD}`, 'gu'), ' ').match(/\d+/g) ?? [];
  const con = palabras(pide).filter((w) => !VACIAS.has(w) && !/\d/.test(w) && !new RegExp(`^${UNIDAD}$`, 'u').test(w) && !/^(?:precio|barat|comparador|price|cheap)/.test(w)).map(raiz);
  return (nombre) => {
    const t = liso(nombre), suyas = medidas(t), p = new Set(palabras(t).map(raiz)), otra = OTRA_COSA.exec(t)?.[0];
    if ([...cifras].some((c) => !suyas.has(c)) || modelos.some((m) => !new RegExp(`(?<!\\d)${m}(?!\\d)`).test(t)) || (otra && !pide.includes(otra))) return false;
    if (con.includes('ram')) return /\bram\b|ddr\d?|dimm/.test(t) && !/\b(?:usb|pendrive|micro ?sd)\b/.test(t);
    return !con.length || con.some((w) => p.has(w));
  };
}

/** Los productos de la página con su precio: { nombre, precio, moneda }. Sin cuotas al mes, envíos, precios de antes ni lo que no cumpla las cifras pedidas. */
export function preciosDe(pagina, que) {
  const vale = sirve(que), sale = []; let vistos = [];
  const sobra = (t) => t.replace(/(?:\s*\|)?\s*(?:(?:desde|from|precio|price|ahora|now|oferta|por|solo)\b)?[\s:|–-]*$/i, '').trim();
  const esNombre = (t) => t.length > 7 && t.length < 220 && !RUIDO.test(t) && (t.match(/\p{L}{2,}/gu)?.length ?? 0) > 1;
  for (const cruda of String(pagina).split('\n')) {
    const x = cruda.replace(/\t+/g, ' | ').replace(/\s+/g, ' ').trim(), todos = [...x.matchAll(DINERO)];
    if (!todos.length) { if (esNombre(x)) vistos = [...vistos.slice(-3), x]; continue; }
    const buenos = []; let fin = 0;
    for (const m of todos) {
      const antes = x.slice(Math.max(fin, m.index - 30), m.index), despues = x.slice(m.index + m[0].length, m.index + m[0].length + 20); fin = m.index + m[0].length;
      if (/^\s*(?:\/\s*mes|al mes|por mes|\/\s*month|per month|a month|x \d+ mes|(?:de )?(?:env[ií]o|gastos|portes|shipping|descuento|dto|off))/i.test(despues)) continue;
      if (/(?:cuotas? de|\d\s*x|env[ií]o[^€$£]{0,12}|portes[^€$£]{0,8}|shipping[^€$£]{0,8}|antes|pvpr?|was|precio anterior|ahorras?|descuento|save|(?:^|\s)-)[\s:]*$/i.test(antes)) continue;
      const precio = numero(m[2] ?? m[3]); if (precio > 0) buenos.push({ precio, moneda: MONEDA[(m[1] ?? m[4]).toLowerCase()] ?? '€' });
    }
    if (!buenos.length) continue;
    const delante = sobra(x.slice(0, todos[0].index)), nombre = esNombre(delante) ? (vale(delante) ? delante : undefined) : vistos.findLast(vale);
    vistos = [];
    if (nombre) sale.push({ nombre, ...buenos.sort((a, b) => a.precio - b.precio)[0] });
  }
  return sale;
}

/** De menor a mayor, y sin repetir el mismo producto al mismo precio en el mismo sitio. */
export function ordena(precios) {
  const vistos = new Set();
  return [...precios].sort((a, b) => a.precio - b.precio || (a.nombre < b.nombre ? -1 : a.nombre > b.nombre ? 1 : 0)).filter((x) => { const k = `${x.sitio}|${liso(x.nombre)}|${x.precio}`; return !vistos.has(k) && vistos.add(k); });
}

// ───── La mitad que busca y lee ─────

const ROBOT = /just a moment|checking (if the site|your browser)|attention required|verif(y|ying|ica|icando) (that )?(you are|que eres) (a )?hum|verificaci[oó]n de seguridad|security verification|are you (a )?(robot|human)|eres un robot|access denied|acceso denegado|captcha|bots use duckduckgo|unusual traffic|enable javascript and cookies/i;
const COMPARAN = /(^|\.)(idealo|pccomponentes|coolmod|neobyte|wipoid|pcbox|alternate|geizhals|chollometro|amazon|mediamarkt|ebay|elcorteingles|fnac|newegg|pcpartpicker|pricespy|kelkoo|ldlc)\./;
const NO_LEER = /(^|\.)(duckduckgo\.com|duck\.ai|play\.google\.com|apps\.apple\.com|wikipedia\.org|youtube\.com|facebook\.com|instagram\.com|tiktok\.com|twitter\.com|x\.com)$/;
const sitioDe = (u) => new URL(u).hostname.replace(/^www\./, '');
/** Lo que no se abre: nada que no sea http o https, ni de este ordenador ni de la red de casa. */
export const vedada = (u) => { const x = urlDe(u); return !x || !/^https?:$/.test(x.protocol) || esDentro(x.hostname) || deCasa(x.href) || x.hostname === '[::]'; };

/** Va dentro de la página: el texto de lo principal, sin menús, avisos ni precios tachados. */
const LEE = (tope) => {
  for (const e of document.querySelectorAll('body *')) if (getComputedStyle(e).textDecorationLine.includes('line-through')) e.remove();
  for (const e of document.querySelectorAll('nav,aside,footer,body>header,script,style,noscript,template,[role=navigation],[aria-hidden=true],[id*=cookie i],[class*=cookie i]')) if (e !== document.body && e !== document.documentElement) e.remove();
  const uno = document.querySelector('main,[role=main]') ?? (document.querySelectorAll('article').length === 1 ? document.querySelector('article') : null), t = uno?.innerText ?? '';
  return (t.length > 500 ? t : document.body?.innerText ?? '').slice(0, tope);
};
/** Va dentro de la página de resultados: las direcciones de fuera. */
const RESULTADOS = () => {
  const suyos = [...document.querySelectorAll('article[data-testid=result] a[data-testid=result-title-a]')];
  return (suyos.length ? suyos : [...document.querySelectorAll('a[href^=http]')].filter((a) => a.host !== location.host && a.textContent.trim().length > 15)).map((a) => ({ url: a.href, titulo: a.textContent.trim() }));
};

/**
 * Busca `que` en Wikipedia y en DuckDuckGo a la vez, abre como mucho 5 páginas y da lo que contesta, con sus fuentes. Acaba en `tope` milisegundos con lo que tenga.
 * El navegador se abre a la vista, como cuando navega por la persona: el buscador no quiere programas escondidos, y así se ve lo que hace.
 * `buscar` es la dirección de la búsqueda, para que la persona la abra si no se ha encontrado bastante. `lanza` abre el navegador. Lo demás es para las pruebas: las direcciones, `prohibida`, la fecha y `puerta` (la aduana, que mira que ningún nombre de fuera lleve a casa).
 */
export async function halla({ que, precio = false }, { avisa = () => {}, senal, lanza = lanzaDeFuera, trae = fetch, wikipedia = `https://${SU_IDIOMA}.wikipedia.org/w/api.php`, buscador = 'https://duckduckgo.com/', prohibida = vedada, puerta = abreAduana, escondido = !HAY_PANTALLA, tope = 25000, hoy = new Date().toISOString().slice(0, 10) } = {}) {
  const fallos = [], leidas = [], corta = new AbortController(), para = () => corta.abort(), reloj = setTimeout(para, tope), hasta = Date.now() + tope;
  if (senal?.aborted) para(); else senal?.addEventListener('abort', para, { once: true });
  const seAcabo = new Promise((ok) => { if (corta.signal.aborted) ok(); else corta.signal.addEventListener('abort', ok, { once: true }); });
  const es = SU_IDIOMA === 'es', palabrasDe = `${consulta(que) || que}${DE_AHORA.test(que) ? ` ${hoy.slice(0, 4)}` : ''}${precio ? (es ? ' precio comparador' : ' price comparison') : ''}`;
  const buscar = `${buscador}?${new URLSearchParams({ q: palabrasDe, kl: es ? 'es-es' : 'uk-en' })}`;
  let nav, ad;
  /** Una petición a Wikipedia. Si dice que se espere y cabe en el tiempo, se espera una vez; si no, se deja. Nada, si no existe. */
  const pide = async (url) => {
    for (let vez = 0; ; vez++) {
      const r = await trae(url, { signal: corta.signal, headers: { 'user-agent': 'Testarudo' } }), t = await r.text();
      if (r.ok && t) return t; if (r.status === 404) return undefined;
      const espera = (Number(r.headers.get('retry-after')) || 1.5) * 1000;
      if (r.status !== 429 && !r.ok) throw new Error(di`contesta con un error ${r.status}`);
      if (vez || Date.now() + espera > hasta - 3000) throw new Error(di`ahora mismo no deja pedirle más`);
      await pausa(espera, undefined, { signal: corta.signal });
    }
  };
  // Los precios no están en una enciclopedia
  const deWikipedia = async () => {
    if (precio) return; const listas = [], q = variantes(que, hoy, SU_IDIOMA); let no;
    for (const srsearch of q) try { listas.push(JSON.parse((await pide(`${wikipedia}?${new URLSearchParams({ format: 'json', formatversion: '2', action: 'query', list: 'search', srsearch, srlimit: '8' })}`)) ?? '{}').query?.search?.map((x) => x.title) ?? []); } catch (e) { no = e; break; } // de una en una, como pide Wikipedia, y si ya hay con qué seguir, se sigue
    // Si su buscador no deja, el artículo que se llame igual sí se puede leer
    const titulos = listas.length ? mejoresTitulos(listas, que, hoy) : [...new Set([q.at(-1).replace(/(?<![\p{L}\d])\p{L}/gu, (c) => c.toUpperCase()), q.at(-1)])]; let leidos = 0;
    for (const titulo of titulos.slice(0, 3)) {
      const url = new URL(`/wiki/${encodeURIComponent(titulo.replaceAll(' ', '_'))}`, wikipedia).href; let html; try { html = await pide(url); } catch (e) { no ??= e; break; } if (!html) continue; leidos++;
      const dentro = html.slice(Math.max(0, html.search(/<[^<>]*id="mw-content-text"/))).split('class="printfooter"')[0];
      leidas.push({ texto: `## ${titulo}\n${deHtml(dentro)}`.slice(0, 300000), titulo, url, sitio: sitioDe(url), mas: titulo.replace(/–/g, '-').includes(temporada(hoy)) ? 3 : 0 });
    }
    if (no && !leidos) throw no;
  };
  const deLaWeb = async () => {
    ad = puerta ? await puerta() : undefined; if (corta.signal.aborted) return;
    const n = await lanza({ ...(ad && paraFuera(ad.url ?? PASO)), headless: escondido }); if (corta.signal.aborted) return void n.close().catch(() => {}); nav = n;
    const ctx = await nav.newContext({ locale: LENGUA_WEB, acceptDownloads: false, serviceWorkers: 'block' });
    await ctx.route('**/*', async (r) => { const q = r.request(), u = q.url(); if (['image', 'media', 'font'].includes(q.resourceType()) || prohibida(u) || (ad && !ad.url && !(await ad.mira(new URL(u).hostname)))) return r.abort(); return r.fallback(); });
    await ctx.routeWebSocket(() => true, (w) => w.close());
    /** Abre una dirección y da lo que saque `saca`. Si la página quiere comprobar que hay una persona, se deja. */
    const abre = async (url, saca, arg, antes) => {
      const p = await ctx.newPage();
      const r = await p.goto(url, { waitUntil: 'domcontentloaded', timeout: 8000 }); if (prohibida(p.url())) throw new Error(di`lleva a una dirección que no abro`);
      if ([401, 403, 418, 429].includes(r?.status()) || /static-pages|home-error/.test(p.url())) throw new Error(di`no deja entrar a los programas, y eso no me lo salto`);
      if (r && r.status() >= 400) throw new Error(di`contesta con un error ${r.status()}`);
      if (antes) await p.waitForSelector(antes, { timeout: 5000 }).catch(() => {}); else await p.waitForLoadState('load', { timeout: 1500 }).catch(() => {});
      const visto = (await p.evaluate(() => `${document.title}\n${document.body?.innerText ?? ''}`)).slice(0, 1500);
      if (visto.length < 900 && (ROBOT.test(visto) || (await p.locator(PIDE_PERSONA).filter({ visible: true }).count()) > 0)) throw new Error(di`pide comprobar que eres una persona, y eso no me lo salto`);
      return p.evaluate(saca, arg);
    };
    const motivo = (e) => (/Timeout/i.test(e.message) ? di`tarda demasiado en contestar` : e.message.split('\n')[0]);
    let hay; try { hay = await abre(buscar, RESULTADOS, undefined, 'article[data-testid=result]'); } catch (e) { if (!corta.signal.aborted) fallos.push(di`El buscador no me deja: ${motivo(e)}`); return; }
    const vistos = new Set(), van = hay.filter((x) => { if (prohibida(x.url)) return false; const s = sitioDe(x.url); if (NO_LEER.test(s) || vistos.has(s)) return false; return vistos.add(s); });
    if (precio) van.sort((a, b) => COMPARAN.test(sitioDe(b.url)) - COMPARAN.test(sitioDe(a.url)));
    const cinco = van.slice(0, 5); if (!cinco.length) return void fallos.push(di`El buscador no ha dado ninguna página.`);
    const sitios = cinco.map((x) => sitioDe(x.url)).join(', '); avisa(cinco.length > 1 ? di`Leo ${cinco.length} páginas: ${sitios}…` : di`Leo una página: ${sitios}…`);
    await Promise.all(cinco.map(async (x) => {
      const sitio = sitioDe(x.url);
      try { const texto = await abre(x.url, LEE, 200000); if (!corta.signal.aborted) leidas.push({ texto, titulo: x.titulo || sitio, url: x.url, sitio }); } catch (e) { if (!corta.signal.aborted) fallos.push(di`No he podido leer ${sitio}: ${motivo(e)}`); }
    }));
  };
  avisa(di`Busco «${que}» en Internet…`);
  let quedan = 2;
  const va = (f, quien) => f().catch((e) => { if (!corta.signal.aborted) fallos.push(di`No he podido buscar en ${quien}: ${e.message.split('\n')[0]}`); }).finally(() => { quedan--; });
  try { await Promise.race([Promise.all([va(deWikipedia, 'Wikipedia'), va(deLaWeb, sitioDe(buscador))]), seAcabo]); }
  finally {
    clearTimeout(reloj); senal?.removeEventListener('abort', para);
    if (quedan && !senal?.aborted) fallos.push(di`Algunas páginas tardaban demasiado, y sigo con lo que tengo.`);
    para(); await Promise.race([Promise.all([nav?.close().catch(() => {}), ad?.cierra()]), new Promise((ok) => { setTimeout(ok, 2000).unref(); })]);
  }
  // Se juntan los trozos y los precios de todas, y se numeran solo las páginas que dicen algo
  const fuentes = [], numeroDe = ({ titulo, url, sitio }) => { let f = fuentes.find((y) => y.url === url); if (!f) fuentes.push((f = { n: fuentes.length + 1, titulo, url, sitio })); return f.n; };
  const citas = leidas.flatMap((p) => trozos(p.texto, que, 2, hoy).map((t) => ({ ...t, puntos: t.puntos + (p.mas ?? 0), p }))).sort((a, b) => b.puntos - a.puntos).slice(0, precio ? 4 : 8).map(({ texto, p }) => ({ n: numeroDe(p), texto, titulo: p.titulo, url: p.url, sitio: p.sitio }));
  const precios = precio ? ordena(leidas.flatMap((p) => preciosDe(p.texto, que).map((x) => ({ ...x, url: p.url, sitio: p.sitio })))).slice(0, 15) : [];
  for (const x of precios) numeroDe(leidas.find((p) => p.url === x.url));
  return { citas, precios, fuentes, fallos, buscar };
}
