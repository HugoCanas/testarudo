// Los programas de Windows, usados poco a poco por una IA para la persona: el Bloc de notas, Word, el Explorador o el programa de la empresa. Las mismas reglas que en una web (viva.mjs), y alguna más, porque aquí todo es de ella.
// Antes de mirar un programa que ella no ha nombrado, pregunta. Antes de guardar, enviar, borrar o cerrar, también. Hay programas que no toca nunca: la terminal, los ajustes, los de contraseñas, los navegadores y los juegos en línea.
import { spawn } from 'node:child_process';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { basename, join } from 'node:path';
import { aparte, guardaEn, hoy, tira } from './ajustes.mjs';
import { misDatos } from './cuentas.mjs';
import { TUYO } from './ensena.mjs';
import { apodo, DE_ELLA, tapador } from './haz.mjs';
import { di, LENGUA } from './idioma.mjs';
import { dicho } from './manos-web.mjs';
import { cambios, corta, firma, llamado, localiza, resumen } from './pantalla.mjs';
import { deAlguien, instalados, lee, ventanas } from './ventanas.mjs';

export const PUEDE_AQUI = ['pulsa', 'doble', 'escribe', 'elige', 'tecla', 'rueda', 'espera'];
const pausa = (ms) => new Promise((ok) => { setTimeout(ok, ms); }), liso = (t = '') => t.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const datoDe = (texto) => { const [, pedido] = /^\s*\[(.+)\]\s*$/.exec(texto ?? '') ?? []; return pedido && Object.keys(TUYO).find((k) => TUYO[k].toLowerCase() === pedido.toLowerCase() || k === pedido.toLowerCase()); };

// Lo que no toca nunca. `exe` es el nombre de su archivo, que no cambia con el idioma
const NAVEGADORES = /^(chrome|msedge|msedgewebview2|firefox|brave|opera|opera_gx|vivaldi|iexplore|arc|chromium|comet|tor|zen|librewolf|waterfox|duckduckgo)$/i, DE_CLAVES = /^(keepass\w*|1password\w*|bitwarden|lastpass\w*|dashlane|nordpass|proton ?pass|enpass|authy.*)$/i,
  DE_MANDAR = /^(cmd|powershell(_ise)?|pwsh|windowsterminal|wt|openconsole|conhost|wsl\w*|bash|sh|mintty|putty|ubuntu\w*|debian|kali|warp|alacritty|wezterm.*|tabby|hyper|cmder|conemu\w*|regedit|mmc|taskmgr|perfmon|msconfig|procexp\w*|procmon\w*|msiexec|systemsettings|systemsettingsadminflows|control|rundll32|securityhealth\w*|sechealthui|credentialuibroker|consent|logonui|mstsc|anydesk|teamviewer\w*|rustdesk|vmconnect|vmware\w*|virtualbox\w*)$/i,
  DE_IA = /^(code( - insiders)?|cursor|windsurf|devenv|idea64|pycharm64|webstorm64|studio64|antigravity|zed|claude|chatgpt|codex|copilot|lm studio|ollama( app)?|jan|hermes\w*|msty)$/i, JUEGOS = /^(steam\w*|epicgameslauncher|riotclient\w*|leagueclient\w*|valorant\w*|battle\.net|eadesktop|eaapp|origin|ubisoft\w*|upc|galaxyclient|robloxplayer\w*|fortnite\w*)$/i, AJUSTES = /^(configuraci[oó]n|settings|(seguridad de windows|windows security)|(todos los elementos del )?panel de control|(all )?control panel)(?!\p{L})/iu;
/** Por qué ese programa no se toca, o nada si se puede. */
export function vetado({ exe = '', titulo = '', cerrado, pid }) {
  if (cerrado) return di`está abierto como administrador, y Windows no deja`; if (pid === process.pid || pid === process.ppid) return di`es el programa desde el que me hablas`; if (!exe) return di`Windows no me dice qué programa es`;
  if (NAVEGADORES.test(exe)) return di`es un navegador: para las webs está «navega», que usa uno aparte y sin tus cuentas`; if (DE_CLAVES.test(exe)) return di`guarda contraseñas`;
  if (DE_MANDAR.test(exe) || AJUSTES.test(titulo)) return di`desde ahí se puede cambiar cualquier cosa del ordenador`; if (DE_IA.test(exe)) return di`desde ahí se le dan órdenes a una IA o al ordenador`; if (JUEGOS.test(exe)) return di`en los juegos en línea no se admiten programas`; return undefined;
}
/** Los del menú Inicio que no se abren, aunque se pidan: ahí también hay desinstaladores y consolas. */
const NO_ABRE = /desinstal|uninstall|s[ií]mbolo del sistema|command prompt|powershell|terminal|consola|console|ejecutar|^run$|registro|registry|administrador|administrative|manager|configuraci[oó]n|^settings$|panel de control|control panel|\bwsl\b|ubuntu|repair|reparar|prompt/iu;

// Lo que pesa: qué hay que preguntar antes
const P = String.raw`(?<!\p{L})`, F = String.raw`(?!\p{L})`, BORRA = new RegExp(`${P}(borr|elimin|suprim|vaci|descart|quitar|desinstal|formatear|restablec|sobres?crib|reemplaz|delete|remove|discard|empty|erase|uninstall|overwrite|replace|reset|wipe|(don['’]?t|no) (save|guard)|cancelar (la |el |mi )?(cita|pedido|reserva|suscrip)|(cerrar|sign|log) ?(sesi[oó]n|out))`, 'iu'),
  MANDA = new RegExp(`${P}(compra|pag(a|ar|o)${F}|pedid|encarg|reserv|contrat|public|confirm|env[ií]|mandar${F}|respond|reenv|compart|imprim|llamar${F}|firmar${F}|transfer|instal|permit|habilit|buy|pay${F}|order${F}|checkout|book${F}|publish|send|submit|post${F}|reply|forward|share|print|call${F}|sign${F}|allow|enable|grant)`, 'iu'), GUARDA = new RegExp(`${P}(guard|save${F})`, 'iu'), PEGA = new RegExp(`${P}(pegar|paste)`, 'iu'), CIERRA = /^(cerrar|close|salir|exit|quit)(?!\p{L})/iu,
  DELICADO = /reemplaz|sobres?crib|elimin|borr|perder|permanent|guardar|cambios|seguro|replace|overwrit|delet|lose|lost|permanent|save|changes|are you sure|unsaved/iu, NADA = /^(cancelar|cancel|atr[aá]s|back|volver)$/iu, EDITORES = /^(notepad|wordpad|winword|excel|powerpnt|onenote|soffice(\.bin)?|swriter|scalc|notepad\+\+|obsidian|write)$/i;
/**
 * Por qué hay que preguntar antes de pulsar eso, o nada. `cuadro` es lo que pone el cuadro en el que está, si está en uno: «Sí» solo quiere decir algo sabiendo la pregunta.
 * `lleva` es si ya se ha escrito algo; `guardado`, si la persona ya ha dicho que sí a guardar en esta ventana, y `nuestro`, si el programa lo ha abierto Testarudo.
 */
export function pesa(nombre, { cuadro = '', lleva, guardado, nuestro } = {}) {
  const n = nombre.trim(); if (cuadro && NADA.test(n)) return undefined; if (BORRA.test(n)) return 'borra'; if (MANDA.test(n)) return 'manda';
  if (cuadro && DELICADO.test(cuadro) && !(guardado && GUARDA.test(n))) return 'cuadro'; if (GUARDA.test(n)) return guardado ? undefined : 'guarda'; if (CIERRA.test(n)) return nuestro && !lleva ? undefined : 'cierra'; return !/[\p{L}\p{N}]/u.test(n) && lleva ? 'nose' : undefined;
}
/** Pulsar en ellos solo los elige o pone el cursor. */
const SIN_PESO = new Set(['textbox', 'combobox', 'spinbutton', 'treeitem', 'gridcell', 'columnheader', 'slider']);
const TECLAS = { ctrl: 'Control', control: 'Control', mayus: 'Shift', shift: 'Shift', alt: 'Alt', intro: 'Enter', enter: 'Enter', return: 'Enter', espacio: 'Space', space: 'Space', suprimir: 'Delete', supr: 'Delete', delete: 'Delete', retroceso: 'Backspace', backspace: 'Backspace', esc: 'Escape', escape: 'Escape', tabulador: 'Tab', tab: 'Tab', izquierda: 'ArrowLeft', derecha: 'ArrowRight', arriba: 'ArrowUp', abajo: 'ArrowDown', arrowleft: 'ArrowLeft', arrowright: 'ArrowRight', arrowup: 'ArrowUp', arrowdown: 'ArrowDown', inicio: 'Home', home: 'Home', fin: 'End', end: 'End', repag: 'PageUp', pageup: 'PageUp', avpag: 'PageDown', pagedown: 'PageDown' },
  SUELTAS = /^(Shift\+)?(Enter|Escape|Tab|Arrow\w+|Home|End|PageUp|PageDown|Backspace|Delete|Space|F[1-9]|F1[0-2])$/, JUNTAS = /^Control\+([ABCFIKNSUVXYZ]|Home|End)$/;
/** La tecla, como la entiende Windows. Solo las que se sabe qué hacen: con las demás se podría abrir cualquier cosa sin ver qué se pulsa. */
export function tecla(t = '') { const k = t.split('+').map((x) => TECLAS[liso(x).replaceAll(' ', '')] ?? x.trim().toUpperCase()).join('+'); return SUELTAS.test(k) || JUNTAS.test(k) ? k : undefined; }

/** Lo que hay en la ventana, como una pantalla de pantalla.mjs. Los cuadros y menús que se le han abierto encima van detrás, cada uno en su sitio. Lo que está fuera de la vista no se cuenta. */
export function deArbol(sueltos, principal) {
  // Windows los da por orden de cuál está más arriba: la principal tiene que ir primero, o un «¿Eliminar?» pasaría por la ventana de siempre
  const l = [], suya = sueltos.findIndex((x) => x.ventana === principal), trozos = suya < 0 ? sueltos : [sueltos[suya], ...sueltos.toSpliced(suya, 1)], titulos = trozos.map((x) => x.titulo); let fuera = 0;
  for (const [i, { ventana, titulo = '', nodos }] of trozos.entries()) {
    const k = principal === undefined ? i : ventana !== principal; let salta = Infinity; // un cuadro sale también dentro de la ventana de la que cuelga: con una vez basta
    const menu = !titulo, lugar = k ? (menu ? 'menu' : `dialog "${corta(titulo, 60)}"`) : ''; if (k) l.push({ nivel: 0, rol: menu ? 'menu' : 'dialog', nombre: titulo, estado: [], valor: '', lugar: '', pista: '', ventana });
    for (const n of nodos) {
      if (n.nivel > salta) continue; salta = Infinity; if (n.nivel && n.rol === 'dialog' && n.nombre && titulos.some((t, j) => j !== i && t === n.nombre)) { salta = n.nivel; continue; }
      if (!n.nivel) continue; const es = n.es ?? [], rol = n.rol || (n.nombre && !n.nombre.endsWith(titulo || '\0') && 'group'); if (!rol) continue; if (es.includes('fuera') && !es.includes('focused')) { fuera++; continue; }
      l.push({ nivel: n.nivel - (k ? 0 : 1), rol, nombre: n.nombre ?? '', estado: es.filter((x) => !['fuera', 'clave'].includes(x)), valor: n.valor && n.valor !== n.nombre ? n.valor : '', lugar, pista: n.pista && n.pista !== n.nombre ? n.pista : '', id: n.id, i: n.i, caja: n.caja, ventana, clave: es.includes('clave'), delante: !k });
    }
  }
  return Object.assign(l, { fuera });
}
/** Los letreros que se leen en la foto, para los programas que no dicen lo que tienen. Palabras muy separadas son cosas distintas. */
export function deLetras(renglones, [x0, y0], ventana) {
  const l = []; for (const r of renglones) { let u; for (const { t, c: [x, y, w, h] } of r) { if (u && x - u.x2 < h * 0.9) { u.nombre += ` ${t}`; u.x2 = x + w; } else l.push(u = { nivel: 0, rol: 'text', nombre: t, estado: [], valor: '', lugar: '', pista: '', ventana, x, y, h, x2: x + w }); } }
  return l.map(({ x, y, h, x2, ...e }) => ({ ...e, punto: [Math.round(x0 + (x + x2) / 2), Math.round(y0 + y + h / 2)], caja: [x0 + x, y0 + y, x0 + x2, y0 + y + h] }));
}
/** De una lista, las que mejor responden a ese nombre. */
export function seLlaman(l, pedido, nombres) {
  const todo = liso(pedido), q = todo.replace(/^((el|la|los|las|un|una|mi|the|my|a|programa|program|app|aplicacion|ventana|window|de|del) )+/, ''); if (!q) return []; const nota = (t) => { const x = liso(t); return !x ? 0 : x === q || x === todo ? 3 : ` ${x} `.includes(` ${q} `) ? 2 : 0; }, con = l.map((x) => [x, Math.max(...nombres(x).map(nota))]), mejor = Math.max(1, ...con.map(([, n]) => n)); return con.filter(([, n]) => n === mejor).map(([x]) => x);
}
const abreInstalado = ({ id }) => new Promise((ok, no) => { const p = spawn(join(process.env.SystemRoot ?? 'C:\\Windows', 'explorer.exe'), [`shell:AppsFolder\\${id}`], { detached: true, stdio: 'ignore' }); p.on('error', no).on('spawn', () => { p.unref(); ok(); }); });

/**
 * El programa que se está usando. `abre(nombre)` se pone con uno que ya está abierto, o lo abre si está instalado, y `da(pasos)` hace cosas en él. Devuelven lo mismo que viva():
 *   va        `texto` es lo que ha pasado y lo que se ve ahora, para la IA
 *   pregunta  hay que preguntarle a la persona antes de seguir: `sigue()` lo hace y `deja()` no
 *   falta     se ha pedido un dato suyo que no está guardado
 * El ratón y el teclado son los de verdad: si la persona mueve el ratón a medias, para.
 */
export function programas({ conQue = ventanas, leeFotos = lee, hay = instalados, lanza = abreInstalado, veta = vetado, avisa = () => {}, cabe = 6000, destinos = guardaEn('encargos'), quieto = 600000, tope = 20000, calma = 250 } = {}) {
  let m, w, reloj, dados = [], puestos = new Map(), mios = {}, nuestro = false, guardado = false, ultimo, copiado, tmp;
  const dejados = new Set(), permitidos = new Set(), tiene = () => ({ ...misDatos(), ...mios }), tapa = (t) => tapador([...puestos].map(([k, v]) => [v, k]))(t);
  const cierra = async () => { clearTimeout(reloj); const x = m, d = tmp; m = w = tmp = undefined; dejados.clear(); permitidos.clear(); x?.cierra(); if (d) await tira(d); }, descansa = () => { clearTimeout(reloj); reloj = setTimeout(cierra, quieto); reloj.unref?.(); };
  const manos = async () => { m ??= await conQue(); descansa(); return m; }, nombra = (x) => x.programa || x.titulo, lista = async () => (await (await manos()).pide('ventanas', { guardadas: true })).filter((x) => x.titulo && x.de === x.ventana), buenas = async () => (await lista()).filter((x) => !veta(x));
  const SIN_ABRIR = () => di`Primero hay que decir qué programa, en «programa».`;

  /** Lo que se ve ahora, cuando deja de cambiar. Si el programa ha abierto otra ventana suya y se ha puesto en ella, sigue ahí. */
  async function mira() {
    const todas = await lista(), ahora = todas.find((x) => x.delante); if (ahora && ahora.ventana !== w.ventana && ahora.pid === w.pid && ahora.exe === w.exe) { w = ahora; guardado = false; } const yo = todas.find((x) => x.ventana === w.ventana); if (!yo) return undefined; w = yo;
    const no = veta(w); if (no) { const n = nombra(w); w = undefined; throw new Error(di`«${n}» no lo toco: ${no}.`); }
    let antes, l = []; for (const t = Date.now(); Date.now() - t < 6000; await pausa(calma)) { l = deArbol(await m.pide('arbol', { ventana: w.ventana }), w.ventana); const f = firma(l); if (f === antes && l.length) break; antes = f; }
    if (l.filter((e) => e.nombre && !/^(minimi[sz]ar|maximi[sz]ar|cerrar|minimi[sz]e|maximi[sz]e|close|restore|restaurar|sistema|system)$/i.test(e.nombre)).length < 4) { const a = join(await sitio(), 'letras.png'), c = await m.pide('foto', { ventana: w.ventana, a }), [r = []] = await leeFotos([a]); l.push(...deLetras(r, c, w.ventana)); }
    return l;
  }
  const sitio = async () => { tmp ??= aparte('programa'); await mkdir(tmp, { recursive: true }); return tmp; };
  /** Dos fotos: `foto`, para la persona, con un recuadro en `aqui`; y `fotoSin`, para una IA, sin sus datos. Si no se ha podido leer lo que pone, la IA se queda sin foto. */
  async function retrata(aqui, l = []) {
    try {
      const d = await sitio(), ventana = aqui?.ventana ?? l.findLast((e) => e.rol === 'dialog' && e.lugar === '' && e.ventana !== w.ventana && e.i === undefined)?.ventana ?? w.ventana, a = join(d, 'todo.png'), [x, y, x2, y2] = await m.pide('foto', { ventana, a }), k = aqui?.caja;
      await m.pide('pinta', { de: a, a: join(d, 'foto.jpg'), marca: k ? [[k[0] - x, k[1] - y, k[2] - k[0], k[3] - k[1]]] : [] }); const foto = await readFile(join(d, 'foto.jpg')), [r = []] = await leeFotos([a]); if (!r.length) return { foto };
      const an = x2 - x, al = y2 - y, tapas = deAlguien(r, [an, al], Object.entries(tiene()).map(([c, v]) => [String(v), c])).map(([p, q, b, h]) => [(p * an) / 100, (q * al) / 100, (b * an) / 100, (h * al) / 100].map(Math.round)); await m.pide('pinta', { de: a, a: join(d, 'sin.jpg'), tapa: tapas }); return { foto, fotoSin: await readFile(join(d, 'sin.jpg')) };
    } catch { return {}; } finally { if (tmp) await tira(tmp); tmp = undefined; }
  }
  const pantalla = (l) => `${di`Ahora estás en el programa`}: ${nombra(w)} (${di`«${corta(tapa(w.titulo), 90)}»`})\n${tapa(corta(resumen(l), cabe))}${l.fuera ? `\n(${di`Hay más cosas que ahora no se ven: con «rueda» se baja`})` : ''}`;
  const lleva = () => { const x = new Map(); for (const { paso, dato, ventana } of dados) if (['escribe', 'elige'].includes(paso.accion) && ventana === w?.ventana) x.set(paso.en, { nombre: llamado(paso.en, di).replace(/^[«“]|[»”]$/g, ''), valor: dato ? tiene()[dato] : paso.texto, ...(dato && { tapado: TUYO[dato] }) }); return [...x.values()]; };
  const base = () => ({ tapa, titulo: w ? nombra(w) : '', sitio: w ? nombra(w) : '', avisos: [], archivos: [], pide: w ? lleva() : [], cierra }), dejado = async () => ({ estado: 'dejado', titulo: base().titulo, dice: di`No lo he hecho` });
  const va = async (l, contado, conFoto, entera) => ({ ...base(), estado: 'va', pasos: contado.map((t) => tapa(t.split('\n')[0].replace(/:$/, ''))), texto: tapa([contado.join('\n'), entera ? pantalla(l) : ''].filter(Boolean).join('\n\n')), ...(conFoto && (await retrata(undefined, l))) });
  async function apunta(x) { if (!x.foto) return x; const d = join(destinos, `${apodo(x.titulo || 'programa', 30).replaceAll('_', '-')}-${hoy()}-${String(Date.now() % 60000).padStart(5, '0')}`); await mkdir(d, { recursive: true }); x.destino = d; x.ruta = join(d, 'foto.jpg'); await writeFile(x.ruta, x.foto); await writeFile(join(d, 'encargo.json'), JSON.stringify({ titulo: x.titulo, estado: 'hecho', seguro: x.seguro, dice: tapa(x.dice), cuando: new Date().toISOString(), valores: Object.fromEntries(x.pide.filter((q) => !q.tapado).map((q) => [q.nombre, q.valor])), archivos: [], foto: basename(x.ruta) }, null, 1)); return x; }

  /** Se pone con esa ventana, y cuenta lo que hay. */
  async function entra(x, { conFoto, mio = false }) { w = x; nuestro = mio; guardado = false; dados = []; puestos = new Map(); copiado = ultimo = undefined; await m.pide('delante', { ventana: w.ventana }); const l = await mira(); if (!l) throw new Error(di`Esa ventana se ha cerrado.`); return va(l, [], conFoto, true); }
  const yo = {
    get abierta() { return !!w; }, get programa() { return w && nombra(w); }, get dados() { return dados.map(({ paso, dato }) => ({ paso, dato })); }, cierra,
    /** `suyo` es que lo ha nombrado la persona: entonces no hace falta preguntarle si se puede mirar. */
    async abre(pedido, { conFoto, suyo = false } = {}) {
      const todas = await lista(), nombres = (x) => [x.programa, x.titulo, x.exe], l = seLlaman(todas, pedido, nombres), bien = l.filter((x) => !veta(x));
      if (bien.length) {
        const cuales = bien.length > 1 ? (bien.find((x) => liso(x.titulo) === liso(pedido)) ? bien.filter((x) => liso(x.titulo) === liso(pedido)) : bien) : bien, otras = new Set(cuales.map((x) => x.titulo)), [x] = cuales; if (otras.size > 1 && !suyo && !dejados.has(x.exe)) return pregunta(x, () => yo.abre(pedido, { conFoto, suyo }));
        if (otras.size > 1) throw new Error(`${di`Hay varias ventanas así. Di cuál, con su título entero`}:\n${[...otras].slice(0, 15).map((t) => `- ${t}`).join('\n')}`);
        return suyo || dejados.has(x.exe) ? (dejados.add(x.exe), entra(x, { conFoto })) : pregunta(x, () => entra(x, { conFoto }));
      }
      if (l.length) throw new Error(di`«${nombra(l[0])}» no lo toco: ${veta(l[0])}.`);
      const apps = seLlaman(await hay(), pedido, (x) => [x.nombre]), [a] = apps; if (!a) { const abiertos = [...new Set((await buenas()).map(nombra))]; throw new Error(`${di`No veo ningún programa que se llame «${pedido}», ni abierto ni instalado.`}${abiertos.length ? ` ${di`Abiertos hay`}: ${abiertos.join(', ')}` : ''}`); }
      if (apps.length > 1) throw new Error(`${di`Hay varios programas así. Di cuál`}:\n${apps.slice(0, 15).map((x) => `- ${x.nombre}`).join('\n')}`); if (NO_ABRE.test(a.nombre)) throw new Error(di`«${a.nombre}» no lo abro: ${di`desde ahí se puede cambiar cualquier cosa del ordenador`}.`);
      const arranca = async () => {
        avisa(di`Abro ${a.nombre}`); const antes = new Set((await lista()).map((x) => x.ventana)); await lanza(a);
        for (const t = Date.now(); Date.now() - t < tope; await pausa(300)) { const nuevas = (await lista()).filter((x) => !antes.has(x.ventana)), x = seLlaman(nuevas, a.nombre, nombres)[0] ?? (Date.now() - t > tope / 4 ? nuevas.find((y) => y.delante) : undefined); if (!x) continue; const no = veta(x); if (no) throw new Error(di`«${nombra(x)}» no lo toco: ${no}.`); dejados.add(x.exe); await pausa(calma); return entra(x, { conFoto, mio: true }); }
        throw new Error(di`He abierto «${a.nombre}», pero no veo su ventana. Puede que esté tardando, o que ya estuviera abierto.`);
      };
      return suyo ? arranca() : { ...base(), estado: 'pregunta', titulo: a.nombre, sitio: a.nombre, pide: [], texto: '', dice: di`Me he parado antes de abrir «${a.nombre}» para usarlo`, sigue: arranca, deja: dejado };
    },
    /** Hace esos pasos, uno detrás de otro. Si uno no se puede dar, para ahí y dice por qué. */
    async da(pasos, { desde = 0, vale = false, contado = [], conFoto } = {}) {
      if (!w) throw new Error(SIN_ABRIR()); await manos(); let l = await mira(), cerrada = !l; ultimo = undefined; if (cerrada) { w = undefined; throw new Error(di`Esa ventana se ha cerrado.`); } const titulo0 = w.titulo, ventana0 = w.ventana;
      for (const [i, crudo] of pasos.entries()) {
        if (i < desde) continue; const paso = { ...crudo }, seguro = vale && i === desde; if (!PUEDE_AQUI.includes(paso.accion)) throw new Error(di`No sé hacer «${paso.accion}». Lo que sé: ${PUEDE_AQUI.join(', ')}`);
        const dato = datoDe(paso.texto), digo = () => dicho({ ...paso, ...(dato && { texto: `[${TUYO[dato]}]` }) }, di), sigue = async (x = {}) => { Object.assign(mios, x.datos); return yo.da(pasos, { desde: i, vale: !x.datos, contado, conFoto }); };
        const para = async (dice, e) => ({ ...base(), estado: 'pregunta', dice, texto: tapa(contado.join('\n')), sigue, deja: dejado, ...(await retrata(e, l)) }); if (dato && DE_ELLA.has(dato)) throw new Error(di`Eso solo lo puede escribir la persona.`);
        if (dato && !tiene()[dato]) return { ...base(), estado: 'falta', falta: [{ clave: dato, nombre: TUYO[dato], dato }], dice: di`Falta ${new Intl.ListFormat(LENGUA).format([TUYO[dato]])}`, sigue, deja: dejado, ...(await retrata(undefined, l)) };
        if (dato && !permitidos.has(dato)) { if (!seguro) return para(di`Me he parado antes de escribir ${TUYO[dato]} en «${nombra(w)}»`); permitidos.add(dato); }
        let falla; const antes = l, v = { ventana: w.ventana };
        try {
          let e; if (paso.accion !== 'espera' && paso.accion !== 'tecla' && (paso.en || paso.accion !== 'rueda')) {
            if (!paso.en && paso.accion === 'escribe') { const cajas = l.filter((x) => x.rol === 'textbox' && !x.clave), sola = cajas.length === 1 ? cajas[0] : cajas.find((x) => x.estado.includes('focused')); if (sola?.nombre) paso.en = `textbox "${sola.nombre}"`; } // donde está el cursor, o la única que hay
            if (!paso.en) throw new Error(di`falta decir dónde, en «en»`); for (let k = 0; !e; k++) { const r = localiza(paso.en, l, paso.accion === 'doble' ? 'pulsa' : paso.accion); e = r.e ?? l.filter((x) => x.nombre && liso(x.nombre) === liso(r.nombre ?? ''))[(r.n ?? 1) - 1]; if (!e && k > 3) throw r.nada; if (!e) { await pausa(300); l = (await mira()) ?? []; } }
            if (e.estado.includes('disabled')) throw new Error(di`no se puede: está desactivado`); if (!e.caja && !e.punto) throw new Error(di`no se puede: no se ve en la pantalla`); if (e.nombre) paso.en = `${e.rol} "${e.nombre}"${/#\d+\s*$/.exec(paso.en)?.[0] ?? ''}`;
          }
          if (paso.accion === 'elige' && !paso.texto?.trim() && ['menuitem', 'option', 'tab', 'radio', 'button', 'treeitem', 'checkbox'].includes(e.rol)) paso.accion = 'pulsa'; // «elige Guardar como», en un menú, es pulsarlo
          const cuadroDe = (x) => { const suyas = x && x.ventana !== w.ventana ? l.filter((y) => y.ventana === x.ventana) : []; return suyas.some((y) => ['textbox', 'combobox'].includes(y.rol)) ? '' : suyas.map((y) => `${y.nombre} ${y.valor}`).join(' '); }, /* el de «Guardar como» no pregunta nada: tiene casillas */ alGuardar = guardado && l.some((x) => x.ventana !== w.ventana && x.rol === 'button' && GUARDA.test(x.nombre)), hayCuadro = l.findLast((x) => x.rol === 'dialog' && x.ventana !== w.ventana), enFoco = l.findLast((x) => x.estado.includes('focused')), editor = EDITORES.test(w.exe) && (e ?? enFoco)?.delante !== false, con = { lleva: dados.some((x) => x.paso.accion === 'escribe'), guardado, nuestro };
          const quien = e && llamado(paso.en), PORQUE = { nose: di`no sé qué hace, porque no tiene nombre` }; let que, k;
          if (['pulsa', 'doble'].includes(paso.accion)) { que = SIN_PESO.has(e.rol) ? undefined : pesa(e.nombre, { ...con, cuadro: cuadroDe(e) }); if (paso.accion === 'doble' && /^explorer$/i.test(w.exe)) que ??= 'abre'; if (PEGA.test(e.nombre) && copiado === undefined) throw new Error(di`lo que hay copiado es de la persona, y no lo pego: escríbelo`); }
          if (paso.accion === 'elige') que = pesa(paso.texto ?? '', { ...con, lleva: false });
          if (paso.accion === 'tecla') {
            if (!paso.texto?.trim()) throw new Error(di`falta decir qué tecla, en «texto»`); k = tecla(paso.texto); if (!k) throw new Error(di`esa tecla no la pulso. Busca el botón o el menú que hace lo mismo`); const enBoton = enFoco && !['textbox', 'combobox', 'spinbutton'].includes(enFoco.rol) ? enFoco : undefined;
            if (k === 'Control+V' && (copiado === undefined || (await m.pide('puntero')).portapapeles !== copiado)) throw new Error(di`lo que hay copiado es de la persona, y no lo pego: escríbelo`);
            if (/Enter$|Space$/.test(k)) que = (enBoton && pesa(enBoton.nombre, { ...con, cuadro: cuadroDe(enBoton) })) || (/Enter$/.test(k) && ((hayCuadro && DELICADO.test(cuadroDe(hayCuadro)) && 'cuadro') || (con.lleva && !editor && !alGuardar && !/busc|search|filtr/i.test(enFoco?.nombre ?? '') && 'manda') || (/^explorer$/i.test(w.exe) && 'abre'))) || undefined;
            else if (/^(Shift\+)?Delete$/.test(k)) que = enFoco && enFoco.rol === 'textbox' ? undefined : 'borra'; else if (k === 'Control+S') que = guardado ? undefined : 'guarda';
          }
          if (que && !seguro) return await para(paso.accion === 'tecla' ? di`Me he parado antes de pulsar la tecla ${k}${que === 'manda' ? di`, que puede enviar lo escrito` : ''}` : `${paso.accion === 'elige' ? di`Me he parado antes de elegir «${paso.texto}»` : di`Me he parado antes de pulsar ${quien}`}${PORQUE[que] ? `: ${PORQUE[que]}` : ''}`, e ?? enFoco); if (que === 'guarda') guardado = true;
          if (paso.accion === 'escribe') { if (paso.texto === undefined) throw new Error(di`falta decir qué se escribe, en «texto»`); if (e.clave) throw new Error(di`las contraseñas las escribe la persona`); if (!['textbox', 'combobox', 'spinbutton', 'text', 'gridcell'].includes(e.rol)) throw new Error(di`ahí no se escribe`); }
          const largo = paso.accion === 'escribe' && ((editor && !/^excel$|^scalc$/i.test(w.exe)) || /[\r\n]/.test(e.valor) || e.valor.length > 200); if (paso.accion === 'escribe' && !dato && /[\n\t]/.test(paso.texto) && !largo) throw new Error(di`ahí solo cabe un renglón: sin saltos ni tabuladores`);
          if (largo && !dato && paso.texto.trim().length > 3 && e.valor.replace(/\s+/g, ' ').trim().endsWith(paso.texto.replace(/\s+/g, ' ').trim())) throw new Error(di`eso ya está escrito ahí`); // una IA pequeña lo repite si se le atasca lo siguiente
          avisa(tapa(digo())); await m.pide('delante', v);
          if (ultimo) { const { punto: [x, y] } = await m.pide('puntero'); if (Math.hypot(x - ultimo[0], y - ultimo[1]) > 40) throw new Error(di`la persona ha movido el ratón, así que he parado. Pregúntale si sigues`); }
          const clic = async (x, veces = 1) => { ultimo = await m.pide('clic', { ...v, ...(x.punto ? { punto: x.punto } : { i: x.i }), veces }); await pausa(calma); };
          if (paso.accion === 'pulsa') await clic(e); else if (paso.accion === 'doble') await clic(e, 2); else if (paso.accion === 'espera') await pausa(Math.min(20, Number.parseFloat(paso.texto) || 1) * 1000);
          else if (paso.accion === 'rueda') ultimo = await m.pide('rueda', { ...v, ...(e?.punto ? { punto: e.punto } : e ? { i: e.i } : { punto: [Math.round((w.caja[0] + w.caja[2]) / 2), Math.round((w.caja[1] + w.caja[3]) / 2)] }), cuanto: /arriba|up/i.test(paso.texto ?? '') ? 5 : -5 });
          else if (paso.accion === 'tecla') { const p0 = /^Control\+[CX]$/.test(k) && (await m.pide('puntero')).portapapeles; await m.pide('teclas', { ...v, texto: k }); if (p0 !== false) { await pausa(calma); const p1 = (await m.pide('puntero')).portapapeles; copiado = p1 === p0 ? undefined : p1; } }
          else if (paso.accion === 'elige') { if (paso.texto === undefined) throw new Error(di`falta decir qué se elige, en «texto»`); await clic(e); let o; for (let n = 0; !o && n < 8; n++) { l = (await mira()) ?? []; o = l.find((x) => ['option', 'menuitem', 'radio', 'text'].includes(x.rol) && liso(x.nombre) === liso(paso.texto)); } if (!o) { await m.pide('teclas', { ...v, texto: 'Escape' }).catch(() => {}); throw new Error(di`no veo esa opción`); } await clic(o); }
          else { const suyo = dato && tiene()[dato]; await clic(e); await m.pide('teclas', { ...v, texto: largo ? 'Control+End' : 'Control+A' }); const t = suyo || paso.texto; if (suyo) puestos.set(dato, suyo); if (t) await m.pide('letras', { ...v, texto: `${largo && e.valor && !/\n$/.test(e.valor) ? '\n' : ''}${t}`, cada: 5 }); else if (!largo) await m.pide('teclas', { ...v, texto: 'Delete' }); }
          await pausa(calma);
        } catch (x) { falla = LO_QUE_DICE(x.message); }
        const w0 = w; l = await mira(); if (!l) { cerrada = true; contado.push(`${falla ? '✘' : '✔'} ${digo()}: ${falla ?? di`la ventana se ha cerrado`}`); w = w0; break; } if (falla) { contado.push(`✘ ${digo()}: ${falla}`); break; }
        dados.push({ paso, dato, ventana: v.ventana }); const otra = w.ventana !== v.ventana, c0 = otra ? [] : cambios(antes, l), apagado = c0.filter((x) => /\[disabled\]/.test(x)), c = apagado.length > 5 ? c0.filter((x) => !apagado.includes(x)) : c0; /* con un cuadro delante se apaga todo lo de detrás: no es noticia */ contado.push(`✔ ${digo()}${otra ? `: ${di`se abre otra ventana`}` : c.length ? `:\n${c.slice(0, 25).map((x) => `   ${x.replace(/(?<=: )vacío(?= → )|(?<= → )vacío$/, () => di`vacío`)}`).join('\n')}` : `: ${di`no cambia nada`}`}`);
        const fuera = (await lista()).find((x) => x.delante && x.ventana !== w.ventana); if (fuera) { contado.push(di`Ahora tiene delante otro programa. Si hay que seguir en él, dilo en «programa».`); break; }
      }
      const mal = contado.at(-1)?.startsWith('✘'), x = { ...(await va(l ?? [], contado, false, !cerrada && (w.ventana !== ventana0 || w.titulo !== titulo0 || mal || !contado.at(-1)?.includes('\n')))) };
      if (vale) { const r = await apunta({ ...x, estado: 'hecho', seguro: !mal, dice: mal ? tapa(contado.at(-1)).slice(2) : di`Hecho`, ...(!cerrada && (await retrata(undefined, l))) }); if (cerrada) w = undefined; return r; }
      if (cerrada) { w = undefined; return x; } return conFoto ? { ...x, ...(await retrata(undefined, l)) } : x;
    },
    async pantalla(conFoto) { if (!w) { const l = [...new Set((await buenas()).map(nombra))]; throw new Error(`${SIN_ABRIR()} ${l.length ? `${di`Abiertos hay`}: ${l.join(', ')}. ` : ''}${di`También puedo abrir los que están instalados.`}`); } await manos(); const l = await mira(); if (!l) { w = undefined; throw new Error(di`Esa ventana se ha cerrado.`); } return va(l, [], conFoto, true); },
  };
  /** La primera vez que se va a mirar un programa que ella no ha nombrado. La IA todavía no ve nada de él, ni la foto. */
  const pregunta = (x, sigue) => ({ ...base(), titulo: nombra(x), sitio: nombra(x), pide: [], texto: '', estado: 'pregunta', dice: di`Me he parado antes de mirar y usar «${nombra(x)}»`, sigue: async () => { dejados.add(x.exe); return sigue(); }, deja: dejado });
  return yo;
}
/** Lo que se queja windows/ventanas.cs, en el idioma de la persona. */
const LO_QUE_DICE = (t) => ({ 'se ha puesto otra ventana delante': di`se ha puesto otra ventana delante, así que he parado`, 'ahí va una contraseña': di`las contraseñas las escribe la persona`, 'esa ventana ya no está': di`la ventana se ha cerrado`, 'no está a la vista': di`no se puede: no se ve en la pantalla` })[t] ?? t;
