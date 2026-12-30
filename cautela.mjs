// Lo que hay que preguntarle a la persona antes de tocar algo en un programa suyo, y lo que no se toca nunca. Se decide solo aquí, mirando lo que de verdad se va a pulsar y no cómo lo haya llamado la IA.
// Si hay duda, se pregunta. Pero sin pasarse: a quien le preguntan por todo dice que sí sin leer.
import { di } from './idioma.mjs';

export const liso = (t = '') => String(t).normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

// Los programas que no toca. `exe` es el nombre de su archivo, que no cambia con el idioma
const NAVEGADORES = /^(chrome|chrome_proxy|msedge|msedgewebview2|firefox|brave|opera|opera_gx|launcher_opera|vivaldi|iexplore|arc|dia|chromium|comet|tor|zen|librewolf|waterfox|floorp|thorium|yandex|\w*browser|helium|palemoon|seamonkey|maxthon|whale|sidekick|duckduckgo)$/i, DE_CLAVES = /^(keepass\w*|1password\w*|bitwarden|lastpass\w*|dashlane|nordpass|proton ?pass|enpass|authy.*|roboform\w*|identities|keeper\w*|pwsafe|passwordsafe|buttercup|padloc|stickypassword|credwiz|keeweb|passky|safeincloud|\w*[ -]?authenticator|\w*password ?manager)$/i,
  DE_MANDAR = /^(cmd|git-cmd|git-bash|powershell(_ise)?|pwsh|windowsterminal\w*|wt|openconsole|conhost|wsl\w*|bash|sh|zsh|fish|nu|mintty|putty|kitty|ghostty\w*|termius|mobaxterm\w*|securecrt|xshell|ubuntu\w*|debian|kali|warp|alacritty|wezterm.*|tabby|hyper|fluentterminal|ttermpro|teraterm|mremoteng|royalts|cmder|conemu\w*|python[\d.]*|pythonw[\d.]*|pyw?|idle|node|deno|bun|wscript|cscript|mshta|regedit|regedt32|mmc|taskmgr|perfmon|resmon|msconfig|procexp\w*|procmon\w*|autoruns\w*|msiexec|systemsettings|systemsettingsadminflows|control|rundll32|openwith|netplwiz|optionalfeatures|securityhealth\w*|sechealthui|credentialuibroker|consent|logonui|mstsc|msrdcw?|msra|quickassist|anydesk|teamviewer\w*|rustdesk|parsec\w*|vncviewer|tvnviewer|vmconnect|vmware.*|vmplayer|virtualbox\w*|windowssandbox\w*|systemproperties\w*|useraccountcontrolsettings|processhacker|systeminformer)$/i,
  DE_IA = /^(code( - insiders)?|visual studio.*|eclipse|netbeans\w*|rstudio|trae|opencode|mscopilot|m365copilot|anythingllm|cherry ?studio|vscodium|codium|cursor|kiro|windsurf|devenv|(idea|pycharm|webstorm|phpstorm|rubymine|goland|rustrover|rider|clion|datagrip|studio)(64)?|antigravity|zed|sublime_text|claude|chatgpt|codex|copilot|perplexity|lm ?studio|ollama( app)?|jan|gpt4all|hermes\w*|msty)$/i, JUEGOS = /^(steam\w*|epicgameslauncher|riotclient\w*|leagueclient\w*|league of legends|valorant\w*|battle\.net|eadesktop|eaapp|origin|ubisoft\w*|upc|galaxyclient|roblox.*|fortnite\w*|minecraft.*|cs2|csgo|dota2|overwatch|rocketleague|gta\w*|r5apex\w*|tslgame|genshinimpact|wow\w*|bf\d+|destiny2|warframe.*|fivem\w*)$/i,
  AJUSTES = /^(configuraci[oó]n|settings|ejecutar|run|(seguridad de windows|windows security)|(todos los elementos del )?panel de control|(all )?control panel|programas y caracter[ií]sticas|programs and features|administrador de credenciales|credential manager|cuentas de usuario|user accounts|opciones de internet|internet (options|properties)|herramientas (administrativas|de windows)|(administrative|windows) tools|firewall de windows|windows (defender )?firewall|opciones de energ[ií]a|power options|centro de redes|network and sharing|conexiones de red|network connections)(?!\p{L})/iu,
  CONSOLA = /^(consolewindowclass|cascadia_hosting_window_class|pseudoconsolewindow|mintty|putty|virtualconsoleclass)$/i, DE_CARPETAS = /^(cabinetwclass|explorewclass)$/i;
/** Lo que está dentro de una ventana de Windows que no es la suya: hasta que se pone delante no se sabe de quién es. */
export const PRESTADA = /^applicationframehost$/i;
export const EXPLORADOR = /^explorer$/i;
const CAMBIA = () => di`desde ahí se puede cambiar cualquier cosa del ordenador`;
/** «VALORANT-Win64-Shipping», «MobaXterm_Personal_24.2» y «putty-64bit» son los mismos programas con apellido. */
const APELLIDO = /([-_. ]?(win(64|32|gdk)|shipping|x?(64|86|32)([-_ ]?bits?)?|portable|personal|preview|beta|dev|nightly|canary|launcher|desktop|app|v?\d+([._]\d+)+))+$/i;
/** Por qué ese programa no se toca, o nada si se puede. `clase` es la clase de su ventana, y `ruta`, la carpeta que enseña el Explorador: son más de fiar que el título. */
export function vetado({ exe = '', titulo = '', clase = '', ruta = '', cerrado, pid }) {
  const es = (r) => r.test(exe) || r.test(exe.replace(APELLIDO, ''));
  if (cerrado) return di`está abierto como administrador, y Windows no deja`; if (pid !== undefined && (pid === process.pid || pid === process.ppid)) return di`es el programa desde el que me hablas`; if (!exe) return di`Windows no me dice qué programa es`;
  if (es(NAVEGADORES)) return di`es un navegador: para las webs está «navega», que usa uno aparte y sin tus cuentas`; if (es(DE_CLAVES)) return di`guarda contraseñas`; if (es(JUEGOS) || (/^javaw?$/i.test(exe) && /^(minecraft|lunar client|badlion)/i.test(titulo))) return di`en los juegos en línea no se admiten programas`;
  if (es(DE_IA)) return di`desde ahí se le dan órdenes a una IA o al ordenador`; if (es(DE_MANDAR) || CONSOLA.test(clase)) return CAMBIA();
  if (EXPLORADOR.test(exe) && ((clase && !DE_CARPETAS.test(clase)) || DE_CONTROL.test(ruta))) return CAMBIA(); // lo demás del Explorador es la barra, el escritorio, «Ejecutar»…
  return (EXPLORADOR.test(exe) || PRESTADA.test(exe)) && AJUSTES.test(titulo) ? CAMBIA() : undefined; // en los demás, «Configuración del router.txt» es un documento
}
/** El Panel de control, por dentro. */
const DE_CONTROL = /^::\{(26EE0668-A00A-44D7-9371-BEB064C98683|21EC2020-3AEA-1069-A2DD-08002B30309D|5399E694-6CE5-4D6C-8FCE-1D8870FDCBA0|ED7BA470-8E54-465E-825C-99712043E01C|7007ACC7-3202-11D1-AAD2-00805FC1270E|D20EA4E1-3957-11D2-A40B-0C5020524153|2227A280-3AEA-1069-A2DE-08002B30309D)\}/i;
/** Los del menú Inicio que no se abren, aunque se pidan: ahí también hay desinstaladores y consolas. */
const NO_ABRE = /desinstal|uninstall|s[ií]mbolo del sistema|command prompt|powershell|terminal|consola|console|ejecutar|^run$|editor del registro|registry|administrador|administrative|herramientas de windows|windows tools|manager|configuraci[oó]n|^settings$|panel de control|control panel|\bwsl\b|ubuntu|repair|reparar|prompt|\bidle\b|asistencia r[aá]pida|quick assist|escritorio remoto|remote desktop|seguridad de windows|windows security/iu,
  NO_ABRE_ID = /terminal|powershell|controlpanel|rundialog|sechealth|securityhealth|registry|quickassist|remotedesktop|administrativetools|windows\.sandbox|\.msc$|\.cpl$/i, SON_NAVEGADORES = /^(google chrome|microsoft edge|(mozilla )?firefox|brave|opera( gx)?|vivaldi|internet explorer|chromium|tor browser)(?!\p{L})/iu;
/** Lo mismo antes de abrirlo, con lo que dice de él el menú Inicio. */
export function noSeAbre({ nombre = '', id = '' }) {
  if (SON_NAVEGADORES.test(nombre)) return vetado({ exe: 'chrome' }); if (NO_ABRE.test(nombre) || NO_ABRE_ID.test(id)) return CAMBIA(); return vetado({ exe: id.split(/[\\/]/).at(-1).replace(/\.(exe|lnk)$/i, '') || nombre }) ?? (nombre ? vetado({ exe: nombre }) : undefined); // el id de uno de la Tienda no dice su nombre de archivo
}

// Qué quiere decir el nombre de un botón. Se mira ya sin acentos ni mayúsculas, y con el verbo entero: «Borrador» no borra
const CON = '(?:l[oae]s?|se|me|te|nos|sel[oa]s?)?', junta = (...l) => new RegExp(`(?:${l.join('|')})`, 'u'), SOLA = '(?![\\p{L}\\p{N}])', EMPIEZA = '^(?:(?:si|yes|ok|y|and) )?';
/** El infinitivo vale en cualquier sitio («Grabar y salir»); «compra» o «send», que también son nombres, solo si empiezan o van detrás de una «y». */
function verbos({ ar = '-', er = '-', ir = '-', dichos = '-', ingles = '-', otros = '-' }) {
  const manda = `(?:(?:${ar})(?:[ae]|en)${CON}|(?:${er}|${ir})(?:[ea]|an)${CON}|${dichos}|${ingles})${SOLA}`; return junta(`(?<![\\p{L}\\p{N}])(?:(?:${ar})ar${CON}|(?:${er})er${CON}|(?:${ir})ir${CON}|${otros})${SOLA}`, EMPIEZA + manda, `(?<![\\p{L}\\p{N}])(?:y|e|o|and|or) ${manda}`);
}
const BORRA = verbos({ ar: 'borr|elimin|abandon|vaci|descart|quit|desinstal|formate|resete|anul|purg|tritur|revoc|reinici|apag|reemplaz|sustitu', er: 'restablec', ir: 'suprim|sobrescrib|sobreescrib|destru', dichos: 'vacie|sobrescribe|vacia', ingles: 'delete|remove|discard|empty|erase|uninstall|overwrite|replace|reset|wipe|clear (?:all|everything|history|list|data)|(?:shut|power) ?(?:down|off)|restart|trash|revoke|void|format|drop (?:table|database|column)|end (?:task|process)|leave (?:the )?(?:group|meeting|call|chat|team|server)',
    otros: `limpiar (?:todo|la lista|el historial|los datos)|(?:no|sin) (?:guardar|guardes|grabar|salvar)|(?:don t|do not|without) sav(?:e|ing)|cancelar (?:la |el |mi |tu )?(?:cita|pedido|reserva|suscripcion|compra|cuenta|matricula|inscripcion)\\w*|cancel (?:my |the |your )?(?:order|booking|reservation|subscription|account|appointment)|(?:cerrar|cierra) (?:la )?sesion|(?:sign|log) ?out|dar(?:me|se|le)? de baja|finalizar (?:la )?(?:tarea|proceso)|restaurar (?:la |una |el )?(?:copia|version)(?: \\w+)*|mover a la papelera|move to (?:trash|bin|recycle bin)|loschen|supprimer|effacer|esborrar?|ezabatu|excluir|cancella` }),
  MANDA = verbos({ ar: 'compr|encarg|reserv|contrat|confirm|envi|mand|reenvi|llam|firm|instal|habilit|present|tramit|don|autoriz|solicit|apost|entreg|contest|liquid|archiv|matricul|vot|public|aprob|deneg|rechaz|invit|denunci|abon|contabiliz|traspas|proces|sincroniz', er: 'respond|promet', ir: 'imprim|transmit|transfer|compart|permit|emit|inscrib|suscrib|difund', dichos: `pag(?:ar|a|ue|o)${CON}|encargue|publique|entregue|ingrese|transfiere|suscribete|inscribete|unete|pedido|envio|transferencia|firma|subir|sube|videollamada|llamada(?: de (?:voz|video|audio))?|(?:continuar|proceder|ir|pasar) (?:con |al? )(?:el |la )?(?:pagar|pago|compra|cobro)|generar (?:la )?(?:factura|remesa|recibo)s?`,
    ingles: 'buy|pay|order(?! by)|checkout|check out|book|publish|send|submit|post|reply|forward|share|print(?! (?:layout|preview))|call|sign(?! (?:in|out))|allow|enable|grant|install|upload|donate|confirm|transfer|archive|approve|deny|reject|invite|vote|subscribe|unsubscribe|join|deploy|transmit|purchase|place (?:my |your |the )?order|(?:complete|finish|finali[sz]e) (?:my |your |the )?(?:purchase|order|payment|booking|checkout)|proceed to (?:checkout|payment|pay)|(?:start )?(?:video|voice|audio) call|start call|bid|(?:get|obtener)$', otros: 'facturar|cobrar|registrar(?:se|me)?|validar|aceptar (?:solicitud|invitacion|oferta|pago|llamada)|unir(?:se|me)|pedir(?: \\w+)?|aceptar (?:y|la|el|los|las) \\w+|(?:finalizar|completar|terminar|realizar|hacer|tramitar) (?:la |el |mi |tu )?(?:compra|pago|pedido|reserva|contratacion|transferencia)|subir (?:un |una |el |la |los |las )?(?:archivo|fichero|foto|imagen|video|documento)s?|mover a|move to|dar de alta|senden|abschicken|drucken|kaufen|envoyer|imprimer|acheter|payer|invia|stampa|acquista|bidali|erosi' }),
  GUARDA = verbos({ ar: 'guard|grab|salv|descarg|export', ingles: 'save|download|export', otros: 'desar?|speichern|sichern|enregistrer|salva|gravar|gardar|gorde' }), CIERRA = /^(cerrar|cierra|close|salir|exit|quit|itxi|tancar?|beenden|quitter|fermer)(?![\p{L}\p{N}])/u, ABRE = /^(abrir|abre|open|editar|edita|edit|reproducir|play|extraer|extract|montar|mount|probar|preview)(?![\p{L}\p{N}])/u, EJECUTA = /(?<![\p{L}\p{N}])(ejecutar|ejecuta|run)(?![\p{L}\p{N}])/u;
const PEGA = /(?<![\p{L}\p{N}])(peg(ar|a|ado|arlo|ue)|paste|portapapeles|clipboard|enganxar?|coller|einfugen|itsatsi|insertar celdas copiadas|insert copied cells|(?:mantener|conservar|combinar) (?:el )?(?:formato|solo)(?: \w+)*|keep (?:source|text)(?: \w+)*|merge formatting)(?![\p{L}\p{N}])/u, COPIA = /^(copiar|copia|cortar|corta|copy|cut)(?![\p{L}\p{N}])/u, CLAVES = 'contrasen|clave|(?<!\\p{L})pin(?!\\p{L})|password|passwd|passcode|pwd|secret', VER = 'mostrar|muestra|ver|revelar|visualizar|ensenar|copiar|copia|show|reveal|view|unmask|toggle|display|peek|copy', VER_CLAVE = new RegExp(`(?<!\\p{L})(?:${VER})(?!\\p{L}).*(?:${CLAVES})|(?:contrasen|password).*(?<!\\p{L})(?:${VER})(?!\\p{L})|(?<!\\p{L})(?:show|reveal|view|toggle|copy)(?:password|pwd|pass)|^(?:mostrar|show|ver|view) (?:los )?(?:caracteres|characters)`, 'u'), OJO = /^(mostrar|revelar|show|reveal|unmask)$/u;
/** Lo que no cambia nada de la persona, aunque empiece igual. */
const INOCUO = /(?<!\p{L})(formatos?|formatting|format|filtros?|filters?|zoom|resaltado|highlight\w*)$/u;
/** «Pedido nuevo», «Envío a domicilio» u «Order details» son nombres de cosas; «Compra ahora» y «Reserva tu cita», no. */
const COSA = /^(?:(?:compra|reserva|pago|envio|pedido|transferencia|encargo) (?!(?:el|la|los|las|lo|tu|su|mi|este|esta|un|una|ahora|ya|aqui|y|con|en|online|rapid\p{L}*|urgente|express|inmediat\p{L}*|direct\p{L}*|segur\p{L}*|\d+)(?![\p{L}\p{N}]))|(?:order (?:details?|numbers?|dates?|list|history|status|form|id|type|code|name|total|reference)|post (?:code|office|date)|book (?:list|title|value|name|number|code)|call (?:log|history|type|date|duration)|share (?:price|name|capital|value))$|format (?!(?:disk|drive|usb|volume|\p{L})(?!\p{L})))/u, ELECCION = /^(?:compra|reserva|pago|envio|pedido|transferencia|encargo|firma)(?!\p{L})/u;
/** Un cuadro que solo cuenta que ya está hecho. */
const YA_ESTA = /correctamente|con exito|satisfactoriamente|successfully|completad[oa]s?(?!\p{L})|(?:has|have) been/u, HARA = /(?<!\p{L})(?:se \p{L}+ran?|will|seguro|sure)(?!\p{L})/u;
const RESPUESTA = /^(si|no|ok|okay|aceptar|acepto|acepta|vale|de acuerdo|continuar|continua|continue|seguir|siguiente|next|yes|accept|agree|i agree|apply|aplicar|finalizar|terminar|finish|done|listo|hecho|proceed|adelante|entendido|got it|sim|oui|ja|weiter|d accord|bai|ados)( (a )?(todo|todos|all|igualmente|anyway|y cerrar|now|ahora|estoy segur[oa]|i m sure))?$/u, ACABA = /^(si|yes|ok|okay|aceptar|acepto|acepta|accept|vale|de acuerdo|aplicar|apply|finalizar|terminar|finish|done|listo|hecho)( .{0,12})?$/u, NADA = /^(cancelar|cancel|atras|back|volver|abbrechen|annuler|utzi|cancel la)$/u;
/** En la pregunta de un cuadro basta con que asome: ahí «Sí» solo quiere decir algo sabiendo qué se pregunta. */
const DELICADO = /reemplaz|sobres?crib|elimin|borr|suprim|vaci(ar|e|a la)|descart|destru|perder|perdid|permanent|para siempre|papelera|guardar|cambios|segur[oa]|envi|compra|(?<!\p{L})pag(ar|o|os)(?!\p{L})|pedido|reserv|contrat|cerrar.{0,12}(sesion|programa|todo)|desinstal|instal|confirm|public|transfer|cancelar|anul|de baja|imprim|formate|restablec|reinici|apag|firm|autoriz|permi[ts]|ejecut|tarjeta|importe|euros|deshacer|undo|irreversible|procesar|registrar|contabiliz|facturar|cobrar|tramitar|presentar|archivar|sincronizar|de alta|(?:desea|quiere|want to|would you like|wish to).{0,30}(?:continu|proceed|seguir|proceder)|(?<!\p{L})cancel(?!\p{L})|replac|overwrit|delet|remov|discard|eras|lose|lost|forever|save|changes|sure|unsaved|send|(?<!\p{L})(buy|pay|order|sign|run|allow|install|print|submit|charge|cost)(?!\p{L})|purchas|payment|(sign|log) ?out|uninstall|publish|restart|shut ?down|execut/u;
/** Donde de verdad se escribe. */
const CAJAS = new Set(['textbox', 'combobox', 'spinbutton']); export const esCaja = (e) => !!e && CAJAS.has(e.rol) && !e.estado?.includes('readonly') && !e.sololee;
/** Cosas de una lista: pulsarlas una vez solo las elige, y se llaman como quiera la persona. */
const DE_LISTA = new Set(['option', 'treeitem', 'gridcell', 'tab', 'list', 'tree', 'grid', 'table']), QUIETOS = new Set(['columnheader', 'slider', 'progressbar']);
const CALCULADORA = /^(calc|calculator(app)?|win32calc|calculadora)$/i, EDITORES = /^(notepad|wordpad|winword|excel|powerpnt|onenote|soffice(\.bin)?|swriter|scalc|notepad\+\+|obsidian|write)$/i, HOJAS = /^(excel|scalc)$/i, BUSCA = /^(?!.*(?:escrib|type|write|enter|envi|send).*(?:mensaje|message))(?!.*(?:comando|command)).*(?<!\p{L})(bus[cq]|search|filtr|filter|find)/u;
/** El «btnEliminarTodo» de quien hizo el programa, en palabras. */
const palabras = (id = '') => (/^[\d{(]/.test(id) ? '' : liso(id.replace(/(\p{Ll}|\d)(\p{Lu})/gu, '$1 $2').replace(/_/g, ' ')).split(' ').filter((x) => !/^(btn|button|boton|cmd|mnu|menu|item|tool|strip|lbl|img|pic|icon|link|action|control|\d+)$/.test(x)).map((x) => x.replace(/^(?:btn|cmd|mnu|tsb|tsmi)(?=\p{L}{3})/u, '')).join(' '));
/** Signos que no hacen nada serio. De los demás, un cubo de basura o un avión de papel, no se sabe: hay que preguntar. */
const SIGNOS = /^[\s\p{Pd}+*/=<>«»‹›()[\].,;:%√±÷×^·…¿?¡!#&@$€|~'"“”▲▼◀▶◄►▴▾▸◂←→↑↓⋮⋯≡☰⚙🔍🔎ℹ️\uFE0F]*$/u;
const verbo = (n) => (COSA.test(n) ? undefined : BORRA.test(n) ? 'borra' : MANDA.test(n) ? 'manda' : GUARDA.test(n) ? 'guarda' : EJECUTA.test(n) ? 'abre' : undefined);
/**
 * Por qué hay que preguntar antes de pulsar algo que se llama así, o nada. `cuadro` es lo que pone el cuadro en el que está: «Sí» solo quiere decir algo sabiendo la pregunta.
 * `lleva` es si ya se ha escrito algo ahí; `lleno`, si hay casillas con algo, lo haya puesto quien lo haya puesto; `nuestro`, si el programa lo ha abierto Testarudo, y `editor`, si es de escribir documentos: en ellos «Reemplazar» solo cambia el texto, y se puede deshacer.
 */
export function pesa(nombre, { cuadro = '', lleva, lleno, nuestro, editor } = {}) {
  const n = liso(nombre), pregunta = liso(cuadro); if (NADA.test(n) && !(/^cancel/.test(n) && /(?<!\p{L})(cancel|anul)/u.test(pregunta))) return undefined; const v = verbo(n); // «¿Cancelar la suscripción?»: ahí «Cancelar» es que sí
  if (v && !(v === 'borra' && !pregunta && (INOCUO.test(n) || (editor && /^(reemplaz|sustitu|replace)/.test(n))))) return v;
  if (DELICADO.test(pregunta)) return 'cuadro'; if (CIERRA.test(n) || /^[×✕✖⨯🗙]$/u.test(nombre.trim())) return nuestro && !lleva && (!n || /^\S+( (la |el |this )?(ventana|window|pestana|tab|programa|program))?$/.test(n)) ? undefined : 'cierra'; // «Cerrar caja» no es cerrar la ventana
  if (!n) return lleva || !nombre.trim() || !SIGNOS.test(nombre) ? 'nose' : undefined; return (lleva || lleno) && ACABA.test(n) ? 'manda' : undefined;
}

/** El cuadro en el que está eso: su texto, sus casillas y si es uno de abrir o guardar archivos. */
function cuadroDe(e, l) {
  const ventana = e.ventana, aparte = e.delante === false && !/^menu/.test(e.lugar ?? ''), mios = (d) => d.filter((x) => x !== e && !NADA.test(liso(x.nombre))), LETRAS = new Set(['text', 'dialog', 'group', 'document', '', 'status', 'img']), pone = (d) => d.map((x) => `${x.nombre} ${x.valor}`).join(' ').trim();
  if (aparte) { const d = mios(l.filter((x) => x.ventana === ventana)), casillas = d.some((x) => CAJAS.has(x.rol)); return { aparte, casillas, texto: pone(casillas ? d.filter((x) => LETRAS.has(x.rol) || (x.rol === 'textbox' && !esCaja(x))) : d), letras: d.some((x) => LETRAS.has(x.rol) && liso(`${x.nombre} ${x.valor}`) && x.rol !== 'dialog') }; }
  if (e.punto) return { casillas: true, texto: pone(mios(l.filter((x) => x.punto))), letras: true };
  // Dibujado dentro de la ventana: lo que pone el «dialog» en el que está o, si no lo hay, lo de alrededor. Las letras de los otros botones no son la pregunta
  const botones = new Set(l.filter((x) => ['button', 'link', 'checkbox', 'radio', 'menuitem', 'option'].includes(x.rol)).map((x) => x.yo)), de = (p) => pone(mios(l.filter((x) => (x.yo === p || x.dentro?.includes(p)) && LETRAS.has(x.rol) && !x.dentro?.some((y) => botones.has(y))))), sube = [...(e.dentro ?? [])].reverse(), dialogo = sube.find((p) => l.some((x) => x.yo === p && x.rol === 'dialog')); if (dialogo && liso(de(dialogo))) return { casillas: true, texto: de(dialogo), letras: true };
  const con = sube.map(de).filter((x) => liso(x)); if (con.length) return { casillas: true, texto: con.find((x) => x.length > con[0].length && x.length < 400) ?? con[0], letras: true };
  return { casillas: true, texto: '', letras: false };
}
const DE_NOMBRE = /(?<!\p{L})(nombre|name)(?!\p{L}).*(archivo|fichero|file)|(archivo|fichero|file) ?name|^(nombre|name)$/u, NOMBRE_ARCHIVO = /^(1148|FileNameControlHost)$/, SE_LLAMA = /^(nombre|name|file name|nom|nome)(?!\p{L})/u;
/** El cuadro de abrir o guardar que haya abierto, con el nombre y la carpeta que pone. */
export function deArchivos(l) {
  const caja = l.find((x) => x.delante === false && CAJAS.has(x.rol) && (NOMBRE_ARCHIVO.test(x.id ?? '') || SE_LLAMA.test(liso(x.nombre))) && l.some((y) => y.ventana === x.ventana && y.rol === 'button' && (GUARDA.test(liso(y.nombre)) || ABRE.test(liso(y.nombre))))); if (!caja) return undefined;
  const suyas = l.filter((x) => x.ventana === caja.ventana), nombre = suyas.find((x) => CAJAS.has(x.rol) && x.valor && (NOMBRE_ARCHIVO.test(x.id ?? '') || x.id === '1001' || SE_LLAMA.test(liso(x.nombre))))?.valor ?? caja.valor, carpeta = suyas.map((x) => /^(?:direcci[oó]n|address)\s*:\s*(.+)$/iu.exec(x.nombre)?.[1]).find(Boolean) ?? ''; return { ventana: caja.ventana, nombre, carpeta, tipo: suyas.find((x) => x !== caja && CAJAS.has(x.rol) && /^(tipo|type|guardar como tipo|save as type)(?!\p{L})/u.test(liso(x.nombre)))?.valor ?? '', guarda: suyas.some((x) => x.rol === 'button' && GUARDA.test(liso(x.nombre))) };
}
/** Uno que se pone en marcha al abrirlo, sea en el programa que sea: un adjunto de un chat, lo de dentro de un ZIP… */
const SE_EJECUTA = /\.(exe|msi|msix|appx|bat|cmd|scr|pif|ps1|vbs|jse|wsf|hta|lnk|jar|reg|cpl)(?![\p{L}\d])/iu;
/** Un archivo que Windows ejecuta, o que se pone en marcha solo al encender: eso no se guarda ni preguntando. */
const MALA_IDEA = /shell:|\.(bat|cmd|com|exe|ps1|psm1|vbs|vbe|jse|wsf|wsh|hta|msi|msp|scr|pif|lnk|url|reg|scf|inf|cpl|jar|dll|sys|msc|ws|wsc|sct|ahk|application|appref-ms|settingcontent-ms|library-ms)["'\s.]*(::\$data)?["'\s.]*$/i, AL_ENCENDER = /(^|[\\/])(startup|(programs?|programas)[\\/]+inicio)([\\/]|$)|^start-?up$/i;

/**
 * Qué pasa de verdad si se pulsa eso. Es la única que lo decide, se llegue como se llegue: pulsando, con doble clic, eligiéndolo en una lista o con Intro o Espacio.
 *   que     por qué hay que preguntar: borra, manda, guarda, cierra, cuadro, abre, mueve o nose
 *   no      por qué no se hace ni preguntando: clave, programa
 *   pega    que pega lo que haya copiado, y `copia`, que lo cambia
 *   cuadro  lo que se está preguntando ahí, para saber al seguir si es lo mismo
 * `carpeta` es si se sabe seguro que lo que se abre es una carpeta: eso solo es mirar.
 */
export function alPulsar(e, { l = [], exe = '', lleva, nuestro, doble = false, carpeta = false } = {}) {
  const todo = [e.nombre, e.pista, palabras(e.id)].filter(Boolean).join(' '); if (!DE_LISTA.has(e.rol) && !esCaja(e) && (VER_CLAVE.test(liso(todo)) || (e.rol !== 'menuitem' && l.some((y) => y.clave) && (OJO.test(liso(e.nombre)) || /👁/u.test(e.nombre) || (e.rol === 'checkbox' && /^(ver|view)$/.test(liso(e.nombre))))))) return { no: 'clave' };
  if (esCaja(e) || (QUIETOS.has(e.rol) && !doble)) return {};
  const c = cuadroDe(e, l), archivos = deArchivos(l), aqui = archivos && (archivos.ventana === e.ventana || /^menu/.test(e.lugar ?? '')), n = liso(e.nombre), x = { cuadro: c.texto, pega: PEGA.test(liso(`${e.nombre} ${e.pista}`)), copia: COPIA.test(n) }, explora = EXPLORADOR.test(exe), escrito = lleva?.(c.aparte ? e.ventana : undefined);
  if (e.rol === 'menuitem' && e.abre) return { ...x, pega: false }; // tiene más dentro: solo se despliega
  if (CALCULADORA.test(exe)) return { ...x, que: CIERRA.test(n) && !nuestro ? 'cierra' : undefined };
  if (doble && (explora || (aqui && archivos.ventana === e.ventana)) && !['button', 'menuitem', 'link'].includes(e.rol)) return { ...x, que: carpeta ? undefined : 'abre' }; // da igual en qué trozo del archivo: su nombre, su dibujo o la celda de al lado
  if (SE_EJECUTA.test(`${e.nombre} ${doble ? e.valor : ''}`) && (doble || (!explora && ['button', 'link', 'text', 'img', 'group', ''].includes(e.rol)))) return { ...x, que: 'abre' };
  if (DE_LISTA.has(e.rol)) { // se llaman como quiera ella
    const v = (doble || /^\S+( (todo|todos|todas|all|everything|como|as|(la )?sesion|(la |mi )?cuenta|(el )?chat|conversacion|(la )?papelera|(el )?historial|out|account|conversation|trash|history))?$/.test(n)) && !/\.\p{L}\w{1,4}$/u.test(e.nombre) ? verbo(n) : undefined; return { ...x, que: v ?? (x.pega && explora ? 'mueve' : undefined) };
  }
  if (aqui && archivos.guarda && GUARDA.test(n)) { if (MALA_IDEA.test(archivos.nombre) || MALA_IDEA.test(/\*(\.\w+)/.exec(archivos.tipo)?.[1] ?? '') || AL_ENCENDER.test(archivos.nombre) || AL_ENCENDER.test(archivos.carpeta)) return { no: 'programa' }; return { ...x, que: 'guarda', archivos }; }
  if (explora && ((e.rol === 'button' && /^(ir a|go to) |^(ir|go)$/.test(n)))) return { ...x, que: 'abre' }; if (explora && /^(cambiar (el )?nombre|rename)|^(restaurar|restore) \S/.test(n)) return { ...x, que: 'mueve' };
  if (x.pega && explora) return { ...x, que: 'mueve' }; if (explora && /^(subir|up|adelante|forward)(?!\p{L}) ?/u.test(n)) return x; // las flechas de ir de una carpeta a otra
  if ((explora || aqui) && ABRE.test(n)) return { ...x, que: carpeta ? undefined : 'abre' };
  // Un cuadro aparte y sin casillas es una pregunta: cualquiera de sus botones la contesta. En lo demás, solo los que por sí solos no dicen nada
  const boton = ['button', 'link', 'text', ''].includes(e.rol), contesta = boton && ((c.aparte && !c.casillas) || RESPUESTA.test(n) || (/^cancel/.test(n) && NADA.test(n))); if (c.aparte && RESPUESTA.test(n) && YA_ESTA.test(liso(c.texto)) && !/\?/.test(c.texto) && !HARA.test(liso(c.texto)) && l.filter((y) => y.ventana === e.ventana && y.rol === 'button' && !CIERRA.test(liso(y.nombre))).length === 1) return x; // «Factura enviada correctamente»: ya está hecho
  if (contesta && c.aparte && RESPUESTA.test(n) && !c.letras) return { ...x, que: 'nose' };
  const con = { lleva: escrito, lleno: !EDITORES.test(exe) && l.some((y) => y.ventana === e.ventana && y.rol === 'textbox' && esCaja(y) && (y.valor || y.oculta) && !BUSCA.test(liso(y.nombre))), nuestro, editor: EDITORES.test(exe) && !(c.aparte && !c.casillas) }; let que = e.nombre.trim() ? pesa(e.nombre, { ...con, cuadro: contesta ? c.texto : '' }) : undefined;
  const pista = liso(e.pista), id = palabras(e.id); if (!que && !NADA.test(n)) que = verbo(pista) ?? (['button', 'link', 'menuitem', 'img', 'text', 'group', ''].includes(e.rol) && !(n && INOCUO.test(n)) ? verbo(id) : undefined);
  if (que === 'nose' && e.nombre.trim() && !con.lleva && (pista || id)) que = verbo(pista) ?? verbo(id); // un dibujo, pero dice qué es
  if (que === 'manda' && ['radio', 'checkbox', 'menuitem'].includes(e.rol) && ELECCION.test(n) && !/ (ahora|now)$/.test(n) && n !== 'firma') que = undefined; // «Pago con tarjeta», de una lista de maneras de pagar
  if (que === 'manda' && ['radio', 'checkbox'].includes(e.rol) && l.some((y) => y.rol === 'button' && y.ventana === e.ventana && (GUARDA.test(liso(y.nombre)) || ACABA.test(liso(y.nombre))))) que = undefined; // «Enviar la factura por correo», en un formulario: hasta que no se acepte es solo una marca
  if (que === 'guarda' && EDITORES.test(exe) && e.rol === 'menuitem' && /^(guardar como|save as)$/.test(n)) que = undefined; // abre el cuadro, y allí se pregunta ya con el nombre y la carpeta
  if (que === 'borra' && !contesta && con.editor && /^(reemplaz|replace)/.test(n)) que = undefined;
  if (!que && !e.nombre.trim() && !pista) que = 'nose'; return { ...x, que };
}
/** Lo mismo con una tecla, según dónde esté el cursor (`foco`). */
export function alTeclear(k, foco, ctx = {}) {
  const { l = [], exe = '', lleva, carpeta, todo } = ctx, explora = EXPLORADOR.test(exe), calcula = CALCULADORA.test(exe), cuadro = l.findLast((x) => x.delante === false && !/^menu/.test(x.lugar ?? '') && x.rol !== 'menu')?.ventana, enCuadro = foco?.delante === false ? foco.ventana : !foco || foco.delante === undefined ? cuadro : undefined, editor = EDITORES.test(exe) && enCuadro === undefined && (!foco || ['textbox', 'document', ...(HOJAS.test(exe) ? ['gridcell'] : [])].includes(foco.rol)) && !BUSCA.test(liso(foco?.nombre)) && !DE_NOMBRE.test(liso(foco?.nombre));
  if (todo && esDocumento(foco, exe) && foco.valor && /(Delete|Backspace|Space|Enter|Control\+[XV])$/.test(k)) return { que: 'borra', pega: k === 'Control+V', copia: k === 'Control+X' }; // con todo elegido, se va el documento entero, y hay programas que guardan solos
  if (/^(Shift\+)?(Enter|Space)$/.test(k)) {
    const intro = k.endsWith('Enter'); if (foco?.rol !== 'menuitem' && l.some((x) => x.rol === 'menuitem' && /^menu/.test(x.lugar ?? ''))) return { que: 'nose' }; // hay un menú abierto, y Windows no dice en qué renglón está
    if (calcula) return foco ? alPulsar(foco, ctx) : {}; if (foco && !CAJAS.has(foco.rol) && !(editor && foco.rol !== 'button')) { const x = alPulsar(foco, { ...ctx, doble: intro && DE_LISTA.has(foco.rol) }); if (x.no || x.que || x.pega || !intro || ['button', 'link', 'menuitem'].includes(foco.rol) || (explora && carpeta)) return x; }
    if (!foco && !editor) return { que: intro && lleva?.() ? 'manda' : 'nose' }; if (!intro || editor) return {};
    if (enCuadro !== undefined) { for (const b of l.filter((x) => x.ventana === enCuadro && x.rol === 'button' && !CIERRA.test(liso(x.nombre)) && !NADA.test(liso(x.nombre)))) { const x = alPulsar(b, ctx); if (x.no || (x.que && x.que !== 'nose')) return { ...x, boton: b.nombre }; } if (lleva?.(enCuadro)) return { que: 'manda' }; return {}; } // Intro pulsa el botón de siempre de ese cuadro
    if (BUSCA.test(liso(foco?.nombre)) && esCaja(foco)) return { que: /^\s*[/>]/.test(foco.valor ?? '') ? 'manda' : EDITORES.test(exe) && !/document/.test(liso(foco.nombre)) ? verbo(liso(foco.valor)) : undefined }; // en Word, buscar «Guardar» y dar a Intro es guardar
    if (explora) return { que: 'abre' }; if (EDITORES.test(exe) && DE_NOMBRE.test(liso(foco?.nombre))) return { que: 'guarda' };
    return { que: lleva?.() || (CAJAS.has(foco?.rol) && foco.valor) || (!DE_LISTA.has(foco?.rol) && l.some((x) => x.rol === 'textbox' && esCaja(x) && x.valor && !BUSCA.test(liso(x.nombre)))) ? 'manda' : undefined }; // con el cursor en una vacía, Intro envía igual las demás
  }
  if (/(Delete|Backspace)$/.test(k)) return { que: esCaja(foco) || calcula || (k.endsWith('Backspace') && (explora || (!foco && editor))) ? undefined : 'borra' };
  if (k === 'F2' && explora) return { que: 'mueve' }; if (k === 'Control+S') return { que: 'guarda' }; if (k === 'Control+V') return { pega: true, que: esCaja(foco) || editor ? undefined : 'mueve' }; if (/^Control\+[ZY]$/.test(k) && explora && !esCaja(foco)) return { que: 'mueve' }; return { copia: /^Control\+[CX]$/.test(k) };
}
/** Si ahí se escribe un documento, con sus renglones: en lo demás un salto es un Intro, y puede enviar. */
export const esDocumento = (e, exe) => EDITORES.test(exe) && !HOJAS.test(exe) && e?.rol === 'textbox' && e.delante !== false && !/(?<!\p{L})(bus[cq]|search|find|reempl|replace)/u.test(liso(e.nombre)) && !DE_NOMBRE.test(liso(e.nombre));
/** Lo que se manda fuera desde una hoja de cálculo con solo escribirlo. */
const FORMULA = /^\s*[=+@-].*(webservice|importdata|importxml|importhtml|hyperlink|image|rtd|dde|call|register)\s*\(|^\s*[=+@-].*\|.*!/iu;
/** Por qué hay que preguntar antes de escribir eso ahí, si hay por qué. */
export function alEscribir(e, texto, { exe = '' } = {}) {
  if (EXPLORADOR.test(exe) && esCaja(e) && !BUSCA.test(liso(e.nombre)) && !/direccion|address/.test(liso(e.nombre))) return { que: 'mueve' }; // en una carpeta, la otra casilla que hay es la de cambiar el nombre
  return { que: HOJAS.test(exe) && FORMULA.test(texto) ? 'manda' : undefined };
}
/** Si una casilla se llama como las de contraseña, o como las de los números que abren la cartera. */
export const suenaAClave = (nombre = '') => /contrasen|password|passwd|passcode|passphrase|(?<!\p{L})(pin|clave|cvv2?|cvc2?|codigo de seguridad|security code|frase de recuperacion|recovery phrase|seed phrase)(?!\p{L})/u.test(liso(nombre));

const TECLAS = { ctrl: 'Control', control: 'Control', mayus: 'Shift', shift: 'Shift', alt: 'Alt', intro: 'Enter', enter: 'Enter', return: 'Enter', espacio: 'Space', space: 'Space', suprimir: 'Delete', supr: 'Delete', delete: 'Delete', retroceso: 'Backspace', backspace: 'Backspace', esc: 'Escape', escape: 'Escape', tabulador: 'Tab', tab: 'Tab', izquierda: 'ArrowLeft', derecha: 'ArrowRight', arriba: 'ArrowUp', abajo: 'ArrowDown', arrowleft: 'ArrowLeft', arrowright: 'ArrowRight', arrowup: 'ArrowUp', arrowdown: 'ArrowDown', inicio: 'Home', home: 'Home', fin: 'End', end: 'End', repag: 'PageUp', pageup: 'PageUp', avpag: 'PageDown', pagedown: 'PageDown' },
  SUELTAS = /^((Shift\+)?(Enter|Escape|Tab|Arrow\w+|Home|End|PageUp|PageDown|Backspace|Delete|Space)|F[235]|Shift\+F10)$/, JUNTAS = /^Control\+([ABCFIKNSUVXYZ]|Home|End)$/;
/** La tecla, como la entiende Windows. Solo las que se sabe qué hacen: con las demás se podría abrir cualquier cosa sin ver qué se pulsa, y F12 guarda en Word. */
export function tecla(t = '') { const k = t.split('+').map((x) => TECLAS[liso(x).replaceAll(' ', '')] ?? x.trim().toUpperCase()).join('+'); return SUELTAS.test(k) || JUNTAS.test(k) ? k : undefined; }
