// Lo que hay que preguntarle a la persona antes de tocar algo en un programa suyo, y lo que no se toca nunca. Se decide solo aquí, mirando lo que de verdad se va a pulsar y no cómo lo haya llamado la IA.
// Si hay duda, se pregunta. Pero sin pasarse: a quien le preguntan por todo dice que sí sin leer.
import { di } from './idioma.mjs';

export const liso = (t = '') => String(t).normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

// Los programas que no toca. `exe` es el nombre de su archivo, que no cambia con el idioma
const NAVEGADORES = /^(chrome|chrome_proxy|msedge|msedgewebview2|firefox|brave|opera|opera_gx|launcher_opera|vivaldi|iexplore|arc|dia|chromium|comet|tor|zen|librewolf|waterfox|floorp|thorium|yandex|browser|palemoon|seamonkey|maxthon|whale|sidekick|duckduckgo)$/i, DE_CLAVES = /^(keepass\w*|1password\w*|bitwarden|lastpass\w*|dashlane|nordpass|proton ?pass|enpass|authy.*|roboform\w*|identities|keeper\w*|pwsafe|passwordsafe|buttercup|padloc|stickypassword|credwiz)$/i,
  DE_MANDAR = /^(cmd|git-cmd|git-bash|powershell(_ise)?|pwsh|windowsterminal\w*|wt|openconsole|conhost|wsl\w*|bash|sh|zsh|fish|nu|mintty|putty|kitty|ghostty\w*|termius|mobaxterm\w*|securecrt|xshell|ubuntu\w*|debian|kali|warp|alacritty|wezterm.*|tabby|hyper|cmder|conemu\w*|python[\d.]*|pythonw[\d.]*|pyw?|idle|node|deno|bun|wscript|cscript|mshta|regedit|regedt32|mmc|taskmgr|perfmon|resmon|msconfig|procexp\w*|procmon\w*|autoruns\w*|msiexec|systemsettings|systemsettingsadminflows|control|rundll32|openwith|netplwiz|optionalfeatures|securityhealth\w*|sechealthui|credentialuibroker|consent|logonui|mstsc|msra|quickassist|anydesk|teamviewer\w*|rustdesk|parsec\w*|vncviewer|tvnviewer|vmconnect|vmware\w*|virtualbox\w*)$/i,
  DE_IA = /^(code( - insiders)?|vscodium|codium|cursor|kiro|windsurf|devenv|(idea|pycharm|webstorm|phpstorm|rubymine|goland|rustrover|rider|clion|datagrip|studio)(64)?|antigravity|zed|sublime_text|claude|chatgpt|codex|copilot|perplexity|lm ?studio|ollama( app)?|jan|gpt4all|hermes\w*|msty)$/i, JUEGOS = /^(steam\w*|epicgameslauncher|riotclient\w*|leagueclient\w*|league of legends|valorant\w*|battle\.net|eadesktop|eaapp|origin|ubisoft\w*|upc|galaxyclient|roblox\w*|fortnite\w*|minecraft.*|cs2|csgo|dota2|overwatch|rocketleague|gta\w*)$/i,
  AJUSTES = /^(configuraci[oó]n|settings|ejecutar|run|(seguridad de windows|windows security)|(todos los elementos del )?panel de control|(all )?control panel|programas y caracter[ií]sticas|programs and features|administrador de credenciales|credential manager|cuentas de usuario|user accounts|opciones de internet|internet (options|properties)|herramientas (administrativas|de windows)|(administrative|windows) tools|firewall de windows|windows (defender )?firewall|opciones de energ[ií]a|power options|centro de redes|network and sharing|conexiones de red|network connections)(?!\p{L})/iu,
  CONSOLA = /^(consolewindowclass|cascadia_hosting_window_class|pseudoconsolewindow|mintty|putty|virtualconsoleclass)$/i, DE_CARPETAS = /^(cabinetwclass|explorewclass)$/i;
/** Lo que está dentro de una ventana de Windows que no es la suya: hasta que se pone delante no se sabe de quién es. */
export const PRESTADA = /^applicationframehost$/i;
export const EXPLORADOR = /^explorer$/i;
const CAMBIA = () => di`desde ahí se puede cambiar cualquier cosa del ordenador`;
/** Por qué ese programa no se toca, o nada si se puede. `clase` es la clase de su ventana, y `ruta`, la carpeta que enseña el Explorador: son más de fiar que el título. */
export function vetado({ exe = '', titulo = '', clase = '', ruta = '', cerrado, pid }) {
  if (cerrado) return di`está abierto como administrador, y Windows no deja`; if (pid !== undefined && (pid === process.pid || pid === process.ppid)) return di`es el programa desde el que me hablas`; if (!exe) return di`Windows no me dice qué programa es`;
  if (NAVEGADORES.test(exe)) return di`es un navegador: para las webs está «navega», que usa uno aparte y sin tus cuentas`; if (DE_CLAVES.test(exe)) return di`guarda contraseñas`; if (JUEGOS.test(exe) || (/^javaw?$/i.test(exe) && /^minecraft/i.test(titulo))) return di`en los juegos en línea no se admiten programas`;
  if (DE_IA.test(exe)) return di`desde ahí se le dan órdenes a una IA o al ordenador`; if (DE_MANDAR.test(exe) || CONSOLA.test(clase)) return CAMBIA();
  if (EXPLORADOR.test(exe) && ((clase && !DE_CARPETAS.test(clase)) || DE_CONTROL.test(ruta))) return CAMBIA(); // lo demás del Explorador es la barra, el escritorio, «Ejecutar»…
  return (EXPLORADOR.test(exe) || PRESTADA.test(exe)) && AJUSTES.test(titulo) ? CAMBIA() : undefined; // en los demás, «Configuración del router.txt» es un documento
}
/** El Panel de control, por dentro. */
const DE_CONTROL = /^::\{(26EE0668-A00A-44D7-9371-BEB064C98683|21EC2020-3AEA-1069-A2DD-08002B30309D|5399E694-6CE5-4D6C-8FCE-1D8870FDCBA0|ED7BA470-8E54-465E-825C-99712043E01C)\}/i;
/** Los del menú Inicio que no se abren, aunque se pidan: ahí también hay desinstaladores y consolas. */
const NO_ABRE = /desinstal|uninstall|s[ií]mbolo del sistema|command prompt|powershell|terminal|consola|console|ejecutar|^run$|registro|registry|administrador|administrative|herramientas de windows|windows tools|manager|configuraci[oó]n|^settings$|panel de control|control panel|\bwsl\b|ubuntu|repair|reparar|prompt|\bidle\b|asistencia r[aá]pida|quick assist|escritorio remoto|remote desktop|seguridad de windows|windows security/iu,
  NO_ABRE_ID = /terminal|powershell|controlpanel|rundialog|sechealth|securityhealth|registry|quickassist|remotedesktop|administrativetools|windows\.sandbox|\.msc$|\.cpl$/i, SON_NAVEGADORES = /^(google chrome|microsoft edge|(mozilla )?firefox|brave|opera( gx)?|vivaldi|internet explorer|chromium|tor browser)(?!\p{L})/iu;
/** Lo mismo antes de abrirlo, con lo que dice de él el menú Inicio. */
export function noSeAbre({ nombre = '', id = '' }) {
  if (SON_NAVEGADORES.test(nombre)) return vetado({ exe: 'chrome' }); if (NO_ABRE.test(nombre) || NO_ABRE_ID.test(id)) return CAMBIA(); return vetado({ exe: id.split(/[\\/]/).at(-1).replace(/\.(exe|lnk)$/i, '') || nombre });
}

// Qué quiere decir el nombre de un botón. Se mira ya sin acentos ni mayúsculas, y con el verbo entero: «Borrador» no borra
const CON = '(?:l[oae]s?|se|me|te|nos|sel[oa]s?)?', junta = (...l) => new RegExp(`(?:${l.join('|')})`, 'u'), SOLA = '(?![\\p{L}\\p{N}])', EMPIEZA = '^(?:(?:si|yes|ok|y|and) )?';
/** El infinitivo vale en cualquier sitio («Grabar y salir»); «compra» o «send», que también son nombres, solo si empiezan o van detrás de una «y». */
function verbos({ ar = '-', er = '-', ir = '-', dichos = '-', ingles = '-', otros = '-' }) {
  const manda = `(?:(?:${ar})(?:[ae]|en)${CON}|(?:${er}|${ir})(?:[ea]|an)${CON}|${dichos}|${ingles})${SOLA}`; return junta(`(?<![\\p{L}\\p{N}])(?:(?:${ar})ar${CON}|(?:${er})er${CON}|(?:${ir})ir${CON}|${otros})${SOLA}`, EMPIEZA + manda, `(?<![\\p{L}\\p{N}])(?:y|e|o|and|or) ${manda}`);
}
const BORRA = verbos({ ar: 'borr|elimin|vaci|descart|quit|desinstal|formate|resete|anul|purg|tritur|revoc|reinici|apag|reemplaz|sustitu', er: 'restablec', ir: 'suprim|sobrescrib|sobreescrib|destru', dichos: 'vacie|sobrescribe|vacia', ingles: 'delete|remove|discard|empty|erase|uninstall|overwrite|replace|reset|wipe|clear (?:all|everything|history|list|data)|(?:shut|power) ?(?:down|off)|restart|trash|revoke|void|format',
    otros: `limpiar (?:todo|la lista|el historial|los datos)|(?:no|sin) (?:guardar|guardes|grabar|salvar)|(?:don t|do not|without) sav(?:e|ing)|cancelar (?:la |el |mi |tu )?(?:cita|pedido|reserva|suscripcion|compra|cuenta|matricula|inscripcion)\\w*|cancel (?:my |the |your )?(?:order|booking|reservation|subscription|account|appointment)|(?:cerrar|cierra) (?:la )?sesion|(?:sign|log) ?out|dar(?:me|se|le)? de baja|mover a la papelera|move to (?:trash|bin|recycle bin)|loschen|supprimer|effacer|esborrar?|ezabatu|excluir|cancella` }),
  MANDA = verbos({ ar: 'compr|encarg|reserv|contrat|confirm|envi|mand|reenvi|llam|firm|instal|habilit|present|tramit|don|autoriz|solicit|apost|entreg|contest|liquid|archiv|matricul|vot|public|aprob|deneg|rechaz|invit|denunci|abon', er: 'respond|promet', ir: 'imprim|transmit|transfer|compart|permit|emit|inscrib|suscrib|difund', dichos: `pag(?:ar|a|ue|o)${CON}|encargue|publique|entregue|ingrese|transfiere|suscribete|inscribete|unete|pedido|envio|transferencia|firma|subir|sube`,
    ingles: 'buy|pay|order(?! by)|checkout|check out|book|publish|send|submit|post|reply|forward|share|print(?! (?:layout|preview))|call|sign(?! (?:in|out))|allow|enable|grant|install|upload|donate|confirm|transfer|archive|approve|deny|reject|invite|vote|subscribe|unsubscribe|join|deploy|transmit|purchase|place order|bid', otros: 'facturar|cobrar|registrar|validar|unir(?:se|me)|pedir(?: \\w+)?|aceptar (?:y|la|el|los|las) \\w+|(?:finalizar|completar|terminar|realizar|hacer|tramitar) (?:la |el |mi |tu )?(?:compra|pago|pedido|reserva|contratacion|transferencia)|subir (?:un |una |el |la |los |las )?(?:archivo|fichero|foto|imagen|video|documento)s?|mover a|move to|dar de alta|senden|abschicken|drucken|kaufen|envoyer|imprimer|acheter|payer|invia|stampa|acquista|bidali|erosi' }),
  GUARDA = verbos({ ar: 'guard|grab|salv', ingles: 'save', otros: 'desar?|speichern|sichern|enregistrer|salva|gravar|gardar|gorde' }), CIERRA = /^(cerrar|cierra|close|salir|exit|quit|itxi|tancar?|beenden|quitter|fermer)(?![\p{L}\p{N}])/u, ABRE = /^(abrir|abre|open|editar|edita|edit|reproducir|play|extraer|extract|montar|mount|probar|preview)(?![\p{L}\p{N}])/u, EJECUTA = /(?<![\p{L}\p{N}])(ejecutar|ejecuta|run)(?![\p{L}\p{N}])/u;
const PEGA = /(?<![\p{L}\p{N}])(peg(ar|a|ado|arlo|ue)|paste|portapapeles|clipboard|enganxar?|coller|einfugen|itsatsi)(?![\p{L}\p{N}])/u, COPIA = /^(copiar|copia|cortar|corta|copy|cut)(?![\p{L}\p{N}])/u, VER_CLAVE = /(?<!\p{L})(mostrar|muestra|ver|revelar|visualizar|ensenar|show|reveal|view|unmask|toggle|display|peek)(?!\p{L}).*(contrasen|clave|(?<!\p{L})pin(?!\p{L})|password|passwd|passcode|secret)|(?<!\p{L})(show|reveal|view|toggle)(password|pwd|pass)/u;
/** Lo que no cambia nada de la persona, aunque empiece igual. */
const INOCUO = /(?<!\p{L})(formatos?|formatting|format|filtros?|filters?|zoom|resaltado|highlight\w*)$/u;
const RESPUESTA = /^(si|no|ok|okay|aceptar|acepto|acepta|vale|de acuerdo|continuar|continua|continue|seguir|siguiente|next|yes|accept|agree|i agree|apply|aplicar|finalizar|terminar|finish|done|listo|hecho|proceed|adelante|entendido|got it|sim|oui|ja|weiter|d accord|bai|ados)( (a )?(todo|todos|all|igualmente|anyway|y cerrar|now|ahora))?$/u, ACABA = /^(si|yes|ok|okay|aceptar|acepto|acepta|accept|vale|de acuerdo|aplicar|apply|finalizar|terminar|finish|done|listo|hecho)( .{0,12})?$/u, NADA = /^(cancelar|cancel|atras|back|volver|abbrechen|annuler|utzi|cancel la)$/u;
/** En la pregunta de un cuadro basta con que asome: ahí «Sí» solo quiere decir algo sabiendo qué se pregunta. */
const DELICADO = /reemplaz|sobres?crib|elimin|borr|suprim|vaci(ar|e|a la)|descart|destru|perder|perdid|permanent|para siempre|papelera|guardar|cambios|segur[oa]|envi|compra|(?<!\p{L})pag(ar|o|os)(?!\p{L})|pedido|reserv|contrat|cerrar.{0,12}(sesion|programa|todo)|desinstal|instal|confirm|public|transfer|cancelar|anul|de baja|imprim|formate|restablec|reinici|apag|firm|autoriz|permi[ts]|ejecut|tarjeta|importe|euros|replac|overwrit|delet|remov|discard|eras|lose|lost|forever|save|changes|sure|unsaved|send|(?<!\p{L})(buy|pay|order|sign|run|allow|install|print|submit|charge|cost)(?!\p{L})|purchas|payment|(sign|log) ?out|uninstall|publish|restart|shut ?down|execut/u;
/** Donde de verdad se escribe. */
const CAJAS = new Set(['textbox', 'combobox', 'spinbutton']); export const esCaja = (e) => !!e && CAJAS.has(e.rol) && !e.estado?.includes('readonly') && !e.sololee;
/** Cosas de una lista: pulsarlas una vez solo las elige, y se llaman como quiera la persona. */
const DE_LISTA = new Set(['option', 'treeitem', 'gridcell', 'tab', 'list', 'tree', 'grid', 'table']), QUIETOS = new Set(['columnheader', 'slider', 'progressbar']);
const CALCULADORA = /^(calc|calculator(app)?|win32calc|calculadora)$/i, EDITORES = /^(notepad|wordpad|winword|excel|powerpnt|onenote|soffice(\.bin)?|swriter|scalc|notepad\+\+|obsidian|write)$/i, HOJAS = /^(excel|scalc)$/i, BUSCA = /(?<!\p{L})(busc|search|filtr|filter|find)/u;
/** El «btnEliminarTodo» de quien hizo el programa, en palabras. */
const palabras = (id = '') => (/^[\d{(]/.test(id) ? '' : liso(id.replace(/(\p{Ll}|\d)(\p{Lu})/gu, '$1 $2').replace(/_/g, ' ')).split(' ').filter((x) => !/^(btn|button|boton|cmd|mnu|menu|item|tool|strip|lbl|img|pic|icon|link|action|control|\d+)$/.test(x)).join(' '));
const verbo = (n) => (BORRA.test(n) ? 'borra' : MANDA.test(n) ? 'manda' : GUARDA.test(n) ? 'guarda' : EJECUTA.test(n) ? 'abre' : undefined);
/**
 * Por qué hay que preguntar antes de pulsar algo que se llama así, o nada. `cuadro` es lo que pone el cuadro en el que está: «Sí» solo quiere decir algo sabiendo la pregunta.
 * `lleva` es si ya se ha escrito algo ahí; `nuestro`, si el programa lo ha abierto Testarudo, y `editor`, si es de escribir documentos: en ellos «Reemplazar» solo cambia el texto, y se puede deshacer.
 */
export function pesa(nombre, { cuadro = '', lleva, nuestro, editor } = {}) {
  const n = liso(nombre); if (NADA.test(n)) return undefined; const v = verbo(n), pregunta = liso(cuadro);
  if (v && !(v === 'borra' && !pregunta && (INOCUO.test(n) || (editor && /^(reemplaz|sustitu|replace)/.test(n))))) return v;
  if (DELICADO.test(pregunta)) return 'cuadro'; if (CIERRA.test(n) || /^[×✕✖⨯🗙]$/u.test(nombre.trim())) return nuestro && !lleva ? undefined : 'cierra';
  if (!n) return lleva || !nombre.trim() ? 'nose' : undefined; return lleva && ACABA.test(n) ? 'manda' : undefined;
}

/** El cuadro en el que está eso: su texto, sus casillas y si es uno de abrir o guardar archivos. */
function cuadroDe(e, l) {
  const ventana = e.ventana, aparte = e.delante === false && !/^menu/.test(e.lugar ?? ''), mios = (d) => d.filter((x) => x !== e && !NADA.test(liso(x.nombre))), LETRAS = new Set(['text', 'dialog', 'group', 'document', '', 'status', 'img']), pone = (d) => d.map((x) => `${x.nombre} ${x.valor}`).join(' ').trim();
  if (aparte) { const d = mios(l.filter((x) => x.ventana === ventana)), casillas = d.some((x) => CAJAS.has(x.rol)); return { aparte, casillas, texto: pone(casillas ? d.filter((x) => LETRAS.has(x.rol) || (x.rol === 'textbox' && !esCaja(x))) : d), letras: d.some((x) => LETRAS.has(x.rol) && liso(`${x.nombre} ${x.valor}`) && x.rol !== 'dialog') }; }
  if (e.punto) return { casillas: true, texto: pone(mios(l.filter((x) => x.punto))), letras: true };
  for (const p of [...(e.dentro ?? [])].reverse()) { const d = mios(l.filter((x) => x.dentro?.includes(p) && LETRAS.has(x.rol))); if (liso(pone(d))) return { casillas: true, texto: pone(d), letras: true, dialogo: l.some((x) => x.yo === p && x.rol === 'dialog') }; }
  return { casillas: true, texto: '', letras: false };
}
const NOMBRE_ARCHIVO = /^(1148|FileNameControlHost)$/, SE_LLAMA = /^(nombre|name|file name|nom|nome)(?!\p{L})/u;
/** El cuadro de abrir o guardar que haya abierto, con el nombre y la carpeta que pone. */
export function deArchivos(l) {
  const caja = l.find((x) => x.delante === false && CAJAS.has(x.rol) && (NOMBRE_ARCHIVO.test(x.id ?? '') || SE_LLAMA.test(liso(x.nombre))) && l.some((y) => y.ventana === x.ventana && y.rol === 'button' && (GUARDA.test(liso(y.nombre)) || ABRE.test(liso(y.nombre))))); if (!caja) return undefined;
  const suyas = l.filter((x) => x.ventana === caja.ventana), nombre = suyas.find((x) => CAJAS.has(x.rol) && x.valor && (NOMBRE_ARCHIVO.test(x.id ?? '') || x.id === '1001' || SE_LLAMA.test(liso(x.nombre))))?.valor ?? caja.valor, carpeta = suyas.map((x) => /^(?:direcci[oó]n|address)\s*:\s*(.+)$/iu.exec(x.nombre)?.[1]).find(Boolean) ?? ''; return { ventana: caja.ventana, nombre, carpeta, guarda: suyas.some((x) => x.rol === 'button' && GUARDA.test(liso(x.nombre))) };
}
/** Un archivo que Windows ejecuta, o que se pone en marcha solo al encender: eso no se guarda ni preguntando. */
const MALA_IDEA = /shell:|\.(bat|cmd|com|exe|ps1|psm1|vbs|vbe|jse|wsf|wsh|hta|msi|msp|scr|pif|lnk|url|reg|scf|inf|cpl|jar|dll|sys)["'\s.]*$/i, AL_ENCENDER = /(^|[\\/])(startup|(programs?|programas)[\\/]+inicio)([\\/]|$)|^start-?up$/i;

/**
 * Qué pasa de verdad si se pulsa eso. Es la única que lo decide, se llegue como se llegue: pulsando, con doble clic, eligiéndolo en una lista o con Intro o Espacio.
 *   que     por qué hay que preguntar: borra, manda, guarda, cierra, cuadro, abre, mueve o nose
 *   no      por qué no se hace ni preguntando: clave, programa
 *   pega    que pega lo que haya copiado, y `copia`, que lo cambia
 *   cuadro  lo que se está preguntando ahí, para saber al seguir si es lo mismo
 * `carpeta` es si se sabe seguro que lo que se abre es una carpeta: eso solo es mirar.
 */
export function alPulsar(e, { l = [], exe = '', lleva, nuestro, doble = false, carpeta = false } = {}) {
  const todo = [e.nombre, e.pista, palabras(e.id)].filter(Boolean).join(' '); if (!DE_LISTA.has(e.rol) && VER_CLAVE.test(liso(todo))) return { no: 'clave' };
  if (esCaja(e) || (QUIETOS.has(e.rol) && !doble)) return {};
  const c = cuadroDe(e, l), archivos = deArchivos(l), aqui = archivos && (archivos.ventana === e.ventana || /^menu/.test(e.lugar ?? '')), n = liso(e.nombre), x = { cuadro: c.texto, pega: PEGA.test(liso(`${e.nombre} ${e.pista}`)), copia: COPIA.test(n) }, explora = EXPLORADOR.test(exe), escrito = lleva?.(c.aparte ? e.ventana : undefined);
  if (CALCULADORA.test(exe)) return { ...x, que: CIERRA.test(n) && !nuestro ? 'cierra' : undefined };
  if (DE_LISTA.has(e.rol)) { // se llaman como quiera ella
    if (doble && (explora || aqui)) return { ...x, que: carpeta ? undefined : 'abre' }; const v = (doble || /^\S+( (todo|todos|todas|all|everything))?$/.test(n)) && !/\.\p{L}\w{1,4}$/u.test(e.nombre) ? verbo(n) : undefined; return { ...x, que: v ?? (x.pega && explora ? 'mueve' : undefined) };
  }
  if (aqui && archivos.guarda && GUARDA.test(n)) { if (MALA_IDEA.test(archivos.nombre) || AL_ENCENDER.test(archivos.nombre) || AL_ENCENDER.test(archivos.carpeta)) return { no: 'programa' }; return { ...x, que: 'guarda', archivos }; }
  if (x.pega && explora) return { ...x, que: 'mueve' }; if (explora && /^(subir|up)(?!\p{L}) ?/u.test(n)) return x; // la flecha de ir a la carpeta de arriba
  if ((explora || aqui) && ABRE.test(n)) return { ...x, que: carpeta ? undefined : 'abre' };
  // Un cuadro aparte y sin casillas es una pregunta: cualquiera de sus botones la contesta. En lo demás, solo los que por sí solos no dicen nada
  const boton = ['button', 'link', 'text', ''].includes(e.rol), contesta = boton && ((c.aparte && !c.casillas) || RESPUESTA.test(n)); if (contesta && c.aparte && RESPUESTA.test(n) && !c.letras) return { ...x, que: 'nose' };
  const con = { lleva: escrito, nuestro, editor: EDITORES.test(exe) && !(c.aparte && !c.casillas) }; let que = e.nombre.trim() ? pesa(e.nombre, { ...con, cuadro: contesta ? c.texto : '' }) : undefined;
  const pista = liso(e.pista), id = palabras(e.id); if (!que && !NADA.test(n)) que = verbo(pista) ?? (['button', 'link', 'menuitem', 'img', 'text', 'group', ''].includes(e.rol) && !(n && INOCUO.test(n)) ? verbo(id) : undefined);
  if (que === 'borra' && !contesta && con.editor && /^(reemplaz|replace)/.test(n)) que = undefined;
  if (!que && !e.nombre.trim() && !pista) que = 'nose'; return { ...x, que };
}
/** Lo mismo con una tecla, según dónde esté el cursor (`foco`). */
export function alTeclear(k, foco, ctx = {}) {
  const { l = [], exe = '', lleva, carpeta } = ctx, explora = EXPLORADOR.test(exe), calcula = CALCULADORA.test(exe), cuadro = l.findLast((x) => x.delante === false && !/^menu/.test(x.lugar ?? '') && x.rol !== 'menu')?.ventana, enCuadro = foco?.delante === false ? foco.ventana : !foco || foco.delante === undefined ? cuadro : undefined, editor = EDITORES.test(exe) && enCuadro === undefined && (!foco || ['textbox', 'document', ...(HOJAS.test(exe) ? ['gridcell'] : [])].includes(foco.rol)) && !BUSCA.test(liso(foco?.nombre));
  if (/^(Shift\+)?(Enter|Space)$/.test(k)) {
    const intro = k.endsWith('Enter'); if (calcula) return foco ? alPulsar(foco, ctx) : {}; if (foco && !CAJAS.has(foco.rol) && !(editor && foco.rol !== 'button')) { const x = alPulsar(foco, { ...ctx, doble: intro && DE_LISTA.has(foco.rol) }); if (x.no || x.que || x.pega || !intro || ['button', 'link', 'menuitem'].includes(foco.rol) || (explora && carpeta)) return x; }
    if (!foco && !editor) return { que: intro && lleva?.() ? 'manda' : 'nose' }; if (!intro || editor) return {};
    if (enCuadro !== undefined) { for (const b of l.filter((x) => x.ventana === enCuadro && x.rol === 'button' && !CIERRA.test(liso(x.nombre)) && !NADA.test(liso(x.nombre)))) { const x = alPulsar(b, ctx); if (x.no || (x.que && x.que !== 'nose')) return x; } if (lleva?.(enCuadro)) return { que: 'manda' }; return {}; } // Intro pulsa el botón de siempre de ese cuadro
    if (BUSCA.test(liso(foco?.nombre)) && esCaja(foco)) return {}; if (explora) return { que: 'abre' }; return { que: lleva?.() || (CAJAS.has(foco?.rol) && foco.valor) ? 'manda' : undefined };
  }
  if (/(Delete|Backspace)$/.test(k)) return { que: esCaja(foco) || calcula || (k.endsWith('Backspace') && (explora || (!foco && editor))) ? undefined : 'borra' };
  if (k === 'Control+S') return { que: 'guarda' }; if (k === 'Control+V') return { pega: true, que: esCaja(foco) || editor ? undefined : 'mueve' }; if (/^Control\+[ZY]$/.test(k) && explora && !esCaja(foco)) return { que: 'mueve' }; return { copia: /^Control\+[CX]$/.test(k) };
}
/** Si ahí se escribe un documento, con sus renglones: en lo demás un salto es un Intro, y puede enviar. */
export const esDocumento = (e, exe) => EDITORES.test(exe) && !HOJAS.test(exe) && e?.rol === 'textbox' && e.delante !== false && !/(?<!\p{L})(busc|search|find|reempl|replace)/u.test(liso(e.nombre));
/** Una casilla que se llama como las de contraseña. */
export const SUENA_A_CLAVE = /contrase[nñ]a|password|passwd|passcode|(?<!\p{L})(pin|clave)(?!\p{L})/iu;

const TECLAS = { ctrl: 'Control', control: 'Control', mayus: 'Shift', shift: 'Shift', alt: 'Alt', intro: 'Enter', enter: 'Enter', return: 'Enter', espacio: 'Space', space: 'Space', suprimir: 'Delete', supr: 'Delete', delete: 'Delete', retroceso: 'Backspace', backspace: 'Backspace', esc: 'Escape', escape: 'Escape', tabulador: 'Tab', tab: 'Tab', izquierda: 'ArrowLeft', derecha: 'ArrowRight', arriba: 'ArrowUp', abajo: 'ArrowDown', arrowleft: 'ArrowLeft', arrowright: 'ArrowRight', arrowup: 'ArrowUp', arrowdown: 'ArrowDown', inicio: 'Home', home: 'Home', fin: 'End', end: 'End', repag: 'PageUp', pageup: 'PageUp', avpag: 'PageDown', pagedown: 'PageDown' },
  SUELTAS = /^((Shift\+)?(Enter|Escape|Tab|Arrow\w+|Home|End|PageUp|PageDown|Backspace|Delete|Space)|F[235]|Shift\+F10)$/, JUNTAS = /^Control\+([ABCFIKNSUVXYZ]|Home|End)$/;
/** La tecla, como la entiende Windows. Solo las que se sabe qué hacen: con las demás se podría abrir cualquier cosa sin ver qué se pulsa, y F12 guarda en Word. */
export function tecla(t = '') { const k = t.split('+').map((x) => TECLAS[liso(x).replaceAll(' ', '')] ?? x.trim().toUpperCase()).join('+'); return SUELTAS.test(k) || JUNTAS.test(k) ? k : undefined; }
