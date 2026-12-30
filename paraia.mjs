// Cómo ve una web una IA: quién la puede leer, qué lee de verdad y qué puede hacer en ella. Y el código que la deja lista. No pide nada de fuera.
import { vetos } from './juzga.mjs';
import { di } from './idioma.mjs';

/** Las que más se usan y con qué nombre entran, según dice cada una. Son dos cosas distintas: leer la web para contestar a quien pregunta, o quedársela para aprender. Gemini usa el mismo permiso para las dos. */
export const IAS = [
  { ia: 'ChatGPT', contesta: ['OAI-SearchBot'], aprende: 'GPTBot' }, { ia: 'Claude', contesta: ['Claude-SearchBot', 'Claude-User'], aprende: 'ClaudeBot' }, { ia: 'Gemini', contesta: ['Google-Extended'], aprende: 'Google-Extended' },
  { ia: 'Copilot', contesta: ['bingbot'] }, { ia: 'Perplexity', contesta: ['PerplexityBot'] },
];
/** Según su robots.txt, cuáles pueden leerla para contestar y cuáles para aprender. También vale lo que se dice con Content-Signal. */
export function quienEntra(robots) {
  const no = (k) => [...robots.matchAll(/^\s*content-signal\s*:\s*([^#\r\n]+)/gim)].flatMap((m) => m[1].split(',')).map((x) => x.replace(/\s/g, '').toLowerCase()).findLast((x) => x.startsWith(`${k}=`)) === `${k}=no`, veto = (q) => vetos(robots, q)('/');
  return IAS.map(({ ia, contesta, aprende }) => ({ ia, contesta: !no('ai-input') && !contesta.every(veto), ...(aprende && { aprende: !no('ai-train') && !veto(aprende) }) }));
}
/** El robots.txt de quien quiere salir en las respuestas sin que aprendan de su web. */
export const ROBOTS = `# ${di`Que la puedan leer para contestar a quien pregunta`}
${IAS.filter((x) => x.ia !== 'Gemini').flatMap((x) => x.contesta).map((x) => `User-agent: ${x}`).join('\n')}
Allow: /

# ${di`Que no se la queden para aprender. Si te da igual, quita este trozo`}
${[...new Set(IAS.map((x) => x.aprende).filter(Boolean)), 'CCBot'].map((x) => `User-agent: ${x}`).join('\n')}
Disallow: /
`;

const RAROS = { __proto__: null, nbsp: ' ', amp: '&', quot: '"', lt: '<', gt: '>', euro: '€' }, palabras = (t) => new Set(t.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().match(/[\p{L}\d]{4,}/gu) ?? []);
const llano = (html) => html.replace(/\\u([\da-f]{4})/gi, (_, n) => String.fromCharCode(parseInt(n, 16))).replace(/&(?:#x([\da-f]+)|#(\d+)|([a-z])(?:acute|grave|uml|tilde|circ|cedil)|(\w+));/gi, (x, h, d, l, n) => (h || d ? String.fromCodePoint(Math.min(0x10ffff, h ? parseInt(h, 16) : Number(d))) : l ?? RAROS[n] ?? x));
/**
 * Lo que se ve en la página y no venía escrito en ella: lo pinta después un programa, y casi ninguna IA los enciende. `html` es lo que contesta el servidor y `texto` lo que acaba viéndose.
 * Se busca en todo lo que manda, también en sus programas: así no se dice que falta algo que sí ha llegado.
 */
export function noLee(html, texto) {
  const tiene = palabras(llano(html)), ve = [...palabras(texto)], lee = ve.filter((x) => tiene.has(x)).length, faltan = texto.split('\n').map((x) => x.replace(/\s+/g, ' ').trim()).filter((x) => { const l = [...palabras(x)]; return l.length > 1 && l.filter((y) => !tiene.has(y)).length > l.length * 0.6; });
  return { de: ve.length, lee, casiNada: ve.length >= 25 && lee < ve.length / 2, faltan: [...new Set(faltan)].sort((a, b) => Math.abs(a.length - 45) - Math.abs(b.length - 45)).slice(0, 3).map((x) => (x.length > 90 ? `${x.slice(0, 88).trimEnd()}…` : x)) };
}

/** Va dentro de la página antes que sus programas: apunta lo que la web ofrece hacer a las IA del navegador (WebMCP, de 2026). Si este navegador todavía no lo entiende, hace como que sí, para que la web lo diga. */
export function ofrecidas() {
  if (window.testarudoOfrece) return; const hay = new Map(); Object.defineProperty(window, 'testarudoOfrece', { value: hay });
  const apunta = (t, { signal } = {}) => { const d = t?.naturalLanguageProperties ?? t; if (typeof t?.name !== 'string' || typeof t.execute !== 'function') throw new TypeError('registerTool: name, execute'); hay.set(t.name, { nombre: t.name, titulo: d.title ?? '', que: d.description ?? '', forma: d.inputSchema, notas: { ...t.annotations, ...d.annotations }, hace: t.execute.bind(t) }); signal?.addEventListener('abort', () => hay.delete(t.name)); };
  for (const [de, k] of [[document, 'modelContext'], [window, 'toolManager'], [navigator, 'modelContext']]) { // dónde se dice: el borrador de ahora, el de antes y el primero de todos
    const suyo = de[k]; if (suyo?.registerTool) { const era = suyo.registerTool.bind(suyo); suyo.registerTool = (t, o) => { apunta(t, o); return era(t, o); }; continue; }
    if (de === navigator && !suyo) continue; // ese ya no lo mira nadie: ofrecerlo confundiría a la web
    const nuevo = Object.assign(new EventTarget(), { registerTool: async (t, o) => apunta(t, o), unregisterTool: (n) => { hay.delete(n?.name ?? n); }, provideContext: ({ tools = [] } = {}) => { hay.clear(); for (const t of tools) apunta(t); }, clearContext: () => hay.clear(), getTools: async () => [...hay.values()].map((x) => ({ name: x.nombre, description: x.que, inputSchema: x.forma })), waitForToolsUntil: () => {} });
    try { Object.defineProperty(de, k, { value: nuevo, configurable: true }); } catch { /* la web ya ha puesto el suyo */ }
  }
}
/** Va dentro de la página: lo que ofrece ahora mismo, tanto lo que registra un programa como lo que dicen sus formularios. */
export const queOfrece = () => [...(window.testarudoOfrece?.values() ?? [])].map(({ hace, ...x }) => JSON.parse(JSON.stringify(x))).concat([...document.querySelectorAll('form[toolname]')].map((f) => ({ nombre: f.getAttribute('toolname'), que: f.getAttribute('tooldescription') ?? '', formulario: true })));

const apodo = (t) => t.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^a-z\d]+/g, '-').replace(/^-|-$/g, '').split('-').filter((x, i, l) => l.length < 4 || !/^(de|la|el|los|las|un|una|tu|tus|the|a|your)$/.test(x)).slice(0, 5).join('-'), entre = (t) => t.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
/** Los formularios que tiene sentido que rellene una IA: ni los de contraseñas o tarjetas, ni los que comprueban que eres una persona. */
export const paraOfrecer = (l) => l.filter((f) => f.boton && f.va !== undefined && !f.captcha && f.campos.length < 25 && !f.campos.some((c) => c.tipo === 'password' || /^cc-|card.?num|tarjeta|\bcv[cv]\b/i.test(`${c.auto} ${c.nombre}`)));
/** Lo que hay que añadir a un formulario para que la IA del navegador lo sepa rellenar. No lo envía: eso lo pulsa la persona. */
export function conHerramienta(f) {
  const que = (f.busca ? f.boton.dice || f.titulo : f.titulo || f.boton.dice).trim(), campos = f.campos.filter((c, i, l) => c.grupo === undefined || l.findIndex((x) => x.grupo === c.grupo) === i), pide = campos.map((c) => c.nombre.replace(/\s*[*:]+$/, '')).filter(Boolean);
  return { sel: f.sel, que, codigo: `<form toolname="${apodo(que) || 'formulario'}" tooldescription="${entre(`${que}${pide.length ? ` (${pide.join(', ')})` : ''}`)}">`, faltan: campos.filter((c) => !c.llave).map((c) => ({ sel: c.sel, codigo: `name="${apodo(c.nombre) || 'dato'}"`, nombre: c.nombre })) }; // sin name, la IA no puede rellenar esa casilla
}
