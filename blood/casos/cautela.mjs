// cautela.mjs contra cautela/. Las ventanas son inventadas: nombres de botones de verdad, cuadros, listas y casillas.
import * as c from '../../cautela.mjs';
import { di, IDIOMA } from '../../idioma.mjs';
import { TEXTOS } from '../azar.mjs';

const lleva = (escritos) => (v) => escritos.includes(v ?? null);
const cosa = (e, l) => (typeof e === 'number' ? l[e] : e);
const ctx = (w = {}) => ({ ...w, l: w.l ?? [], lleva: w.escritos && lleva(w.escritos) });
export const funciones = {
  liso: c.liso,
  vetado: (idioma, p) => c.vetado(p),
  noSeAbre: (idioma, p) => c.noSeAbre(p),
  pesa: c.pesa, suenaAClave: c.suenaAClave, tecla: c.tecla,
  alPulsar: (e, w) => { const x = ctx(w); return c.alPulsar(cosa(e, x.l), x); },
  alTeclear: (k, f, w) => { const x = ctx(w); return c.alTeclear(k, cosa(f, x.l), x); },
  alEscribir: c.alEscribir, deArchivos: c.deArchivos,
  renglon: (e, l) => { const x = cosa(e, l), r = c.renglon(x, l); return r === undefined ? undefined : l.includes(r) ? l.indexOf(r) : l.length; },
  esDocumento: (e, exe) => c.esDocumento(e, exe), esCaja: c.esCaja,
};

const EXES = ['', 'notepad', 'winword', 'excel', 'EXCEL', 'scalc', 'explorer', 'Explorer', 'calc', 'CalculatorApp', 'whatsapp', 'chrome', 'msedge', 'firefox', 'keepass2', 'KeePassXC', '1Password', 'powershell', 'cmd', 'WindowsTerminal', 'code', 'Code - Insiders', 'idea64', 'steam', 'VALORANT-Win64-Shipping', 'javaw', 'putty-64bit', 'MobaXterm_Personal_24.2', 'applicationframehost', 'regedit', 'claude', 'Cursor', 'mi programa', 'outlook', 'obsidian', 'brave', 'x-browser', 'mybrowser'];
const TITULOS = ['', 'Configuración', 'configuracion', 'Settings', 'Ejecutar', 'Run', 'Panel de control', 'All Control Panel', 'Configuración del router.txt', 'Minecraft 1.20', 'Lunar Client', '¿Eliminar?', 'Documentos', 'Windows Security', 'Seguridad de Windows', 'runner', 'Opciones de energía'];
const CLASES = ['', 'CabinetWClass', 'ExploreWClass', 'ConsoleWindowClass', 'Progman', 'Shell_TrayWnd', '#32770', 'mintty'];
const RUTAS = ['', 'C:\\Users\\ana', '::{26EE0668-A00A-44D7-9371-BEB064C98683}\\0', '::{20D04FE0-3AEA-1069-A2D8-08002B30309D}', '::{21ec2020-3aea-1069-a2dd-08002b30309d}'];
const VERBOS = ['Borrar', 'Eliminar todo', 'Borrador', 'Vaciar la papelera', 'Suprimir', 'Reemplazar', 'Reemplazar todo', 'Quitar formato', 'Borrar formato', 'Clear all', 'Delete', 'Remove', 'Shut down', 'Restart', 'Empty trash', 'End task', 'Leave group', 'No guardar', 'Don\'t save', 'Cancelar la suscripción', 'Cancel order', 'Cerrar sesión', 'Log out', 'Enviar', 'Send', 'Mandar', 'Envíalo', 'Comprar', 'Compra', 'Compra ahora', 'Reserva tu cita', 'Pedido nuevo', 'Envío a domicilio', 'Order details', 'Order by', 'Print preview', 'Print layout', 'Merge cells', 'Merge', 'Pagar', 'Pago con tarjeta', 'Publicar', 'Publish', 'Reply', 'Responder', 'Instalar', 'Install', 'Aceptar todas', 'Finalizar compra', 'Guardar', 'Save', 'Guardar como', 'Save as', 'Descargar', 'Exportar', 'Auto guardado', 'Speichern', 'Enregistrer', 'Cerrar', 'Close', 'Salir', 'Cerrar caja', 'Cerrar ventana', 'Cerrar la pestaña', '×', '✕', 'Abrir', 'Open', 'Editar', 'Extraer', 'Ejecutar', 'Run', 'Pegar', 'Paste', 'Mantener el formato', 'Copiar', 'Cortar', 'Cut', 'Sí', 'No', 'OK', 'Aceptar', 'Continuar', 'Siguiente', 'Finalizar', 'Yes', 'Apply', 'Aceptar y cerrar', 'Cancelar', 'Cancel', 'Atrás', 'Volver', 'Mostrar contraseña', 'Show password', 'Ver', 'Mostrar', 'Ver clave', 'showPassword', 'Mostrar caracteres', '👁', 'Negrita', 'Bold', 'Zoom', 'Color de fuente', 'Nuevo', 'Buscar', 'Search', 'Buscar contacto', 'Escribe un mensaje', 'Escribe un mensaje o busca un GIF', 'Type a command', 'Ir', 'Go to Documents', 'Cambiar nombre', 'Rename', 'Restaurar', 'Restaurar a.txt', 'Subir', 'Up one level', 'Adelante', 'Firma', 'Enviar la factura por correo', 'Yes & continue', 'Guardar & cerrar', 'Back & forth', 'Factura', 'Borrar historial', 'Eliminar cuenta', 'Abandonar', 'Unsubscribe', 'Videollamada', 'Llamar', 'Colgar', 'Subir archivo', 'Mover a la papelera', 'Dar de alta', 'Formatear', 'Nombre', 'Nombre:', 'File name:', 'Tipo:', 'Guardar como tipo:', 'Dirección', 'Barra de direcciones', 'factura.exe', 'informe.pdf', 'script.js', 'foto.PNG', 'instalar.msi ', 'www.ejemplo.es', 'https://x.es/a', 'ana.es/hola', 'https://', 'a.txt', '', ' ', '+', '=', '←', '🗑', '✈', '⚙', 'ℹ️', '...', '%', '(', '[x]', 'ﬁn', 'ELIMINAR', 'İnstall', 'Pagar ahora', 'Reservar', 'Transferencia', 'Confirmar'];
const CUADROS = ['', '¿Eliminar el archivo?', '¿Quieres guardar los cambios?', '¿Cancelar la suscripción?', '¿Desea continuar?', 'Factura enviada correctamente', 'No se ha podido guardar', 'El archivo ya existe. ¿Reemplazarlo?', 'Hecho', 'Se borrará para siempre', 'Enviado con éxito. No se puede deshacer', 'Elige un color', 'Are you sure?', 'Do you want to save?', 'Completado', 'Total: 25 euros', 'Bienvenido'];
const IDS = ['', 'btnEliminarTodo', 'btnGuardar', 'cmdSend', 'tsbDelete', 'button1', '1001', '1148', 'FileNameControlHost', '{ABC}', 'mnuCerrar', 'saveAsButton', 'x_borrar_ya', 'iconTrash', 'lblNombre', 'btnñandú', '(x)', 'BtnPay2Now', 'toolStripButton3'];
const ROLES = ['button', 'button', 'button', 'link', 'text', 'textbox', 'textbox', 'combobox', 'spinbutton', 'checkbox', 'radio', 'menuitem', 'menu', 'option', 'treeitem', 'gridcell', 'tab', 'list', 'dialog', 'group', 'document', 'status', 'img', 'columnheader', 'slider', 'progressbar', ''];
const VALORES = ['', '', '', 'hola', 'a.txt', 'factura.exe', 'virus.bat', 'Guardar', '/llama Ana', '=HYPERLINK("x")', 'Documentos (*.txt)', 'Programa (*.bat)', 'C:\\Users\\ana\\Startup\\x.txt', 'C:\\x\\Programas\\Inicio', 'uno\ndos', 'a'.repeat(201), 'Leche', 'www.x.es'];
const ESTADOS = [[], [], [], [], ['readonly'], ['disabled'], ['focused'], ['checked', 'readonly']];
const TECLAS = ['Enter', 'Enter', 'Enter', 'Space', 'Shift+Enter', 'Shift+Space', 'Delete', 'Backspace', 'Shift+Delete', 'F2', 'F5', 'Control+S', 'Control+V', 'Control+X', 'Control+C', 'Control+Z', 'Control+Y', 'Control+A', 'Tab', 'Escape', 'ArrowDown', 'Control+Enter'];
const DICHAS = ['ctrl+s', 'Ctrl+V', 'intro', 'Enter', 'supr', 'Supr.', 'mayús+intro', 'Mayus + Tab', 'f2', 'F12', 'f5', 'alt+f4', 'Alt+Tab', 'control+alt+supr', 'flecha abajo', 'abajo', 'Av Pág', 'repag', 'shift+f10', 'control+home', 'Control+Fin', 'control+q', 'win+r', 'esc', 'espacio', '', '+', 'a', 'ß', 'ﬁn'];
const FORMULAS = ['=A1+1', '=WEBSERVICE("x")', ' =hyperlink ("a")', '+cmd|calc!A0', '@importdata(x)', '=1|2!', 'hola', '=callto', '-2', '=register.id()'];

export function* casos({ elige, entero, uno, texto }, cuantos) {
  const pid = [process.pid, process.ppid];
  for (const t of TEXTOS) { yield ['liso', t]; yield ['suenaAClave', t]; yield ['tecla', t]; yield ['pesa', t, {}]; }
  for (const exe of EXES) {
    yield ['vetado', IDIOMA, { exe }, pid]; yield ['vetado', IDIOMA, { exe: exe.toUpperCase() }, pid];
    for (const titulo of TITULOS) yield ['vetado', IDIOMA, { exe, titulo }, pid];
    yield ['noSeAbre', IDIOMA, { nombre: exe }]; yield ['noSeAbre', IDIOMA, { id: `C:\\Program Files\\x\\${exe}.exe` }]; yield ['noSeAbre', IDIOMA, { nombre: `${exe} 2024`, id: exe }];
  }
  for (const clase of CLASES) for (const ruta of RUTAS) yield ['vetado', IDIOMA, { exe: 'explorer', clase, ruta }, pid];
  yield ['vetado', IDIOMA, { exe: 'x', cerrado: true }, pid]; for (const p of pid) yield ['vetado', IDIOMA, { exe: 'x', pid: p }, pid]; yield ['vetado', IDIOMA, { pid: 4 }, pid];
  for (const nombre of [...TITULOS, ...EXES, 'Google Chrome', 'Mozilla Firefox', 'Opera GX', 'Desinstalar Foo', 'Símbolo del sistema', 'Git Bash', 'Task Manager', 'Escritorio remoto', 'Bloc de notas', 'WSL', 'Idle', 'Microsoft Store', 'Firefoxy', 'Visual Studio Code', 'Lm Studio']) for (const id of ['', 'Microsoft.Windows.ControlPanel', 'x.msc', 'C:/a/b.lnk', 'Microsoft.WindowsCalculator_8wekyb3d8bbwe!App']) yield ['noSeAbre', IDIOMA, { nombre, id }];
  for (const n of VERBOS) { yield ['liso', n]; yield ['suenaAClave', n]; for (const cuadro of CUADROS) yield ['pesa', n, { cuadro }]; for (const k of ['lleva', 'lleno', 'nuestro', 'editor']) yield ['pesa', n, { [k]: true }]; }
  for (const t of DICHAS) yield ['tecla', t];

  const nombre = () => (uno() < 0.9 ? elige(VERBOS) : uno() < 0.5 ? texto(5) : `${elige(VERBOS)} ${elige(VERBOS)}`);
  const una = (ventana, delante) => ({
    rol: elige(ROLES), nombre: nombre(), valor: elige(VALORES), pista: uno() < 0.8 ? '' : uno() < 0.5 ? nombre() : 'Pulsa aquí para guardar todos los cambios del documento actual', id: uno() < 0.7 ? '' : elige(IDS), estado: elige(ESTADOS), lugar: delante ? '' : elige(['dialog "x"', 'dialog "x"', 'menu']), ventana, delante,
    ...(uno() < 0.05 && { clave: true }), ...(uno() < 0.05 && { abre: true }), ...(uno() < 0.03 && { sololee: true }),
  });
  /** Una ventana, a veces con un cuadro encima, con casillas, con letreros de una foto o con cosas unas dentro de otras. */
  const ventana = () => {
    const l = [], cuadro = uno() < 0.4, arbol = uno() < 0.35, foto = uno() < 0.08;
    for (let i = entero(0, 7); i > 0; i--) l.push(una(1, true));
    if (cuadro) { for (let i = entero(1, 6); i > 0; i--) l.push(una(7, false)); if (uno() < 0.5) l.push({ ...una(7, false), rol: 'text', nombre: elige(CUADROS) }); }
    if (uno() < 0.3) l.push({ ...una(1, true), rol: elige(['text', 'group', '']), nombre: elige(CUADROS) });
    if (cuadro && uno() < 0.2) l.push({ ...una(7, false), rol: 'textbox', nombre: elige(['Nombre:', 'File name:']), id: elige(['1001', '1148', '']), valor: elige(VALORES), estado: [] }, { ...una(7, false), rol: 'button', nombre: elige(['Guardar', 'Abrir', 'Save']) }, { ...una(7, false), rol: 'toolbar', nombre: elige(['Dirección: C:\\x', 'Address: C:\\Startup', 'address:  D:\\']) }, { ...una(7, false), rol: 'combobox', nombre: 'Tipo:', valor: elige(VALORES) });
    if (arbol) l.forEach((x, i) => { x.yo = `0:${i}`; const p = []; for (let j = i - 1; j >= 0 && p.length < 3; j--) if (uno() < 0.4) p.unshift(`0:${j}`); x.dentro = p; if (uno() < 0.15) x.rol = elige(['dialog', 'option', 'group', 'button']); });
    if (foto) for (const x of l) if (uno() < 0.7) x.punto = [1, 2];
    const w = { l, exe: uno() < 0.4 ? elige(['notepad', 'winword', 'excel', 'explorer', 'calc']) : elige(EXES) };
    if (uno() < 0.4) w.titulo = elige([...TITULOS, ...CUADROS]);
    if (uno() < 0.3) w.escritos = elige([[null], [7], [1], [null, 7], []]);
    for (const [k, p] of [['nuestro', 0.3], ['carpeta', 0.1], ['todo', 0.1]]) if (uno() < p) w[k] = true;
    return w;
  };
  const deLista = (l) => (l.length && uno() < 0.9 ? entero(0, l.length - 1) : una(1, elige([true, false])));
  for (let i = 0; i < cuantos; i++) {
    const w = ventana(), e = deLista(w.l), suelta = una(elige([1, 7]), elige([true, false]));
    yield ['alPulsar', e, uno() < 0.25 ? { ...w, doble: true } : w];
    const f = uno() < 0.15 ? undefined : uno() < 0.1 ? { rol: elige(ROLES), nombre: nombre() } : deLista(w.l);
    yield ['alTeclear', elige(TECLAS), f, w];
    if (i % 4 === 0) { yield ['deArchivos', w.l]; yield ['renglon', e, w.l]; yield ['esDocumento', suelta, w.exe]; yield ['esCaja', suelta]; yield ['alEscribir', suelta, uno() < 0.7 ? elige(FORMULAS) : texto(6), { exe: elige(['explorer', 'excel', 'scalc', 'notepad', '']) }]; }
  }
}
