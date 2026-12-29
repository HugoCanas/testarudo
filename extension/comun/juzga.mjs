// De lo que se ve en una página, qué está mal y con qué palabras se cuenta. Sin pedir nada de fuera, porque lo usan Vistazo y la extensión del navegador.

import { traductor } from './frases.mjs';

const TAL_CUAL = traductor({});
/** Lo que puede salir en un vistazo, en el orden en que se enseña: si está roto, cómo se llama, por qué importa y cómo se arregla. */
export const VE = {
  clave: [true, 'Hay una clave secreta a la vista', 'Cualquiera que abra la web puede copiarla y usarla. Si es de pago, la pagas tú.', 'Anúlala en la página donde la creaste y haz otra. La nueva va en tu servidor, nunca en el código que recibe el navegador.'],
  vacia: [true, 'Se abre en blanco', 'Quien entra no ve nada.', 'Ábrela, pulsa F12 y mira en Consola qué error sale.'],
  pagina: [true, 'Enlaces a páginas que no existen', 'Quien pulsa se encuentra un error y se va.', 'Corrige la dirección o quita el enlace. Si la página sale al pulsar pero no al recargarla, el problema es el alojamiento: hay que decirle que todas las direcciones abran index.html.'],
  abrir: [true, 'Sale un error al abrir', 'Cuando salta un error, lo que venía detrás no se hace: puede faltar algo en la página, o que un botón no funcione.', 'Ve a la línea que pone y mira qué se usa ahí antes de que exista.'],
  pulsar: [true, 'Sale un error al pulsar', 'Quien pulsa espera que pase algo, y se queda a medias.', 'Púlsalo con la consola abierta (F12) y mira en qué línea salta.'],
  formulario: [true, 'Un formulario que no llega a ningún sitio', 'Quien lo rellena cree que te ha escrito, y tú no te enteras.', 'Haz que envíe lo escrito a tu servidor. Si tu web no tiene servidor, hay servicios que te lo mandan al correo, como Formspree o Web3Forms: te dan una dirección y va en el action del formulario.'],
  local: [true, 'Busca cosas en tu propio ordenador', 'Pide algo a localhost, que es el ordenador de quien la abre. En el tuyo funciona y en los demás no.', 'Pon la dirección pública de tu servidor en la configuración de la web y vuelve a publicarla.'],
  servidor: [true, 'El servidor falla', 'La página pide algo a tu servidor y él no contesta bien, así que lo que venía de ahí no sale.', 'Mira si está en marcha y qué error apuntó a esa hora.'],
  falta: [true, 'Pide un archivo que no está', 'Se queda sin su aspecto, su letra o parte de lo que hace.', 'Comprueba el nombre, con sus mayúsculas, y que el archivo se haya subido.'],
  imagen: [true, 'Fotos que no se ven', 'Sale un hueco o el dibujo de foto rota.', 'Comprueba el nombre, con sus mayúsculas, y que la foto se haya subido.'],
  fondo: [true, 'Fotos de fondo que no están', 'Donde tendría que estar la foto sale un hueco o un color liso.', 'Comprueba el nombre, con sus mayúsculas, y que la foto se haya subido.'],
  relleno: [true, 'Se leen cosas que no tendrían que salir', 'Son restos de programación o textos de relleno. Dan la impresión de que la web no funciona.', 'Mira qué dato falta en ese sitio y pon algo para cuando no lo haya.'],
  ancho: [true, 'No cabe en un móvil', 'Hay que mover la página de lado para leerla.', 'Quita el ancho fijo a lo que se sale (width en píxeles) y pon max-width: 100%. Si es una tabla, métela en una caja con overflow-x: auto.'],
  movil: [true, 'No está preparada para móviles', 'En un móvil sale todo diminuto.', 'Pon esto en la cabecera (head): <meta name="viewport" content="width=device-width, initial-scale=1">'],
  ancla: [true, 'Enlaces que no hacen nada', 'Se pulsan y no pasa nada.', 'Ponles la dirección buena. Si llevan a un sitio de la misma página, comprueba que haya algo con ese id.'],
  insegura: [true, 'La dirección no es segura', 'El navegador avisa a quien entra de que no se fíe, y lo que escriba se puede leer por el camino.', 'Activa HTTPS en tu alojamiento. Casi todos lo dan gratis.'],
  tapado: [false, 'Algo tapa un botón', 'No se puede pulsar.', 'Mira qué tiene encima: suele ser una capa invisible o algo con z-index.'],
  nada: [false, 'Al pulsarlo no se nota nada', 'Puede ser a propósito, por ejemplo si todavía no hay nada que guardar. Si no, falta avisar de lo que ha pasado.', 'Pruébalo tú y decide.'],
  salta: [false, 'Las cosas se mueven mientras carga', 'Vas a pulsar algo, cambia de sitio y pulsas otra cosa.', 'Ponles su tamaño desde el principio: width y height en las fotos, y un hueco del alto que toque para lo que llega después.'],
  lenta: [false, 'Tarda en salir', 'Mucha gente se va antes de verla.', 'Aligera lo primero que se ve: fotos más pequeñas, menos letras distintas y lo que no haga falta al principio, para después.'],
  kilos: [false, 'Pesa demasiado para abrirla con datos', 'En un móvil con poca cobertura tarda muchísimo, y gasta los datos de quien entra.', 'Haz más pequeño lo que más pesa, y carga el resto solo cuando se llega a ello: loading="lazy".'],
  consola: [false, 'Se queja la consola del navegador', 'No se ve, pero suele avisar de algo que acaba fallando.', 'Pulsa F12 y mira en Consola.'],
  fuera: [false, 'Enlaces a otras webs que ya no existen', 'Quien pulsa se encuentra un error.', 'Cámbialos o quítalos.'],
  contraste: [false, 'Textos que cuesta leer', 'El color de la letra se parece demasiado al del fondo. Al sol, o con la vista cansada, no se lee.', 'Oscurece la letra o aclara el fondo hasta llegar al contraste que pone.'],
  oscuro: [false, 'En modo oscuro hay cosas que no se leen', 'Mucha gente tiene el ordenador o el móvil en oscuro, y ve la web así.', 'Revisa esos colores dentro de @media (prefers-color-scheme: dark): suele quedar una letra oscura sobre un fondo que se ha vuelto oscuro.'],
  foco: [false, 'Con el teclado no se sabe dónde estás', 'Quien no puede usar el ratón va con el tabulador, y aquí no se ve qué tiene elegido.', 'Quita outline: none de los estilos, o pon otro aviso: :focus-visible { outline: 3px solid }.'],
  dedo: [false, 'Botones que cuesta acertar con el dedo', 'Son tan pequeños y están tan juntos que se pulsa el de al lado.', 'Dales por lo menos 24x24 píxeles, o sepáralos.'],
  faltas: [false, 'Faltas de ortografía', 'Dan la impresión de que la web está hecha con prisa.', 'Corrígelas. Si es un nombre propio, no hagas caso.'],
  nombre: [false, 'Botones, enlaces o casillas sin nombre', 'Quien no ve usa un lector que lee en alto, y aquí no puede decir para qué sirve.', 'Si es un icono, ponle aria-label. Si es una casilla, ponle su label.'],
  alt: [false, 'Fotos sin descripción', 'Quien no ve no sabe qué hay, y Google tampoco.', 'Escribe en alt lo que se ve. Si es de adorno, déjalo vacío: alt="".'],
  zoom: [false, 'No deja ampliar con los dedos', 'Quien ve poco necesita acercarse.', 'Quita user-scalable=no y maximum-scale de la etiqueta viewport.'],
  accesible: [false, 'Otras cosas que estorban a quien no ve o no usa ratón', 'Los lectores de pantalla y el teclado se lían aquí.', 'Cada una dice lo que le falta.'],
  lengua: [false, 'No dice en qué idioma está', 'Los lectores la leen con otro acento y el navegador ofrece traducirla.', 'Ponlo al principio: <html lang="es">.'],
  idioma: [false, 'Dice que está en otro idioma', 'Los lectores la leen con otro acento y el navegador ofrece traducirla.', 'Cambia lang al principio del todo, en la etiqueta html.'],
  titulo: [false, 'La pestaña no dice qué página es', 'Es lo que se ve en la pestaña, en los favoritos y en Google.', 'Ponle a cada página un title que diga qué hay en ella.'],
  descripcion: [false, 'No se describe a sí misma', 'Google pone un trozo cualquiera debajo del nombre.', 'Resúmela en una frase, en la cabecera: <meta name="description" content="…">'],
  compartir: [false, 'Al mandar el enlace sale sin foto', 'En WhatsApp, Discord o LinkedIn se ve solo la dirección.', 'Pon en la cabecera una foto de 1200x630: <meta property="og:image" content="https://…">'],
  icono: [false, 'No tiene icono propio', 'En la pestaña y en los favoritos no se distingue de otras.', 'Pon el tuyo en la cabecera: <link rel="icon" href="…">'],
  pesada: [false, 'Fotos mucho más grandes de lo que se ven', 'Tardan en salir y gastan datos en el móvil.', 'Guárdalas con el ancho al que se ven, o el doble como mucho, y en formato WebP.'],
  sinjs: [false, 'Las IA la ven casi vacía', 'ChatGPT, Claude o Perplexity leen lo que manda el servidor y no encienden los programas de la página. Aquí lo escrito lo pone después un programa, así que cuando alguien les pregunta por esta web no saben qué decir. Si es una app en la que hay que entrar con tu cuenta, da igual.', 'Haz que la página llegue ya escrita. Next.js, Nuxt y Astro lo hacen solos; en Angular es ng add @angular/ssr, y en React o Vue con Vite se llama prerender.'],
  cerrada: [false, 'Hay IA que no pueden leerla', 'Quien les pregunte por esta web no la encontrará ahí. Si lo has decidido tú, está bien; muchas veces lo pone el alojamiento sin avisar.', 'Lo dice el archivo robots.txt. Abajo tienes uno para salir en las respuestas sin que aprendan de tu web.'],
  falso: [false, 'Botones que solo funcionan con el ratón', 'Son cajas normales que hacen de botón. Con el teclado no se llega a ellas, un lector de pantalla no las nombra y una IA que use la web no sabe que se pueden pulsar.', 'Cambia la caja (div o span) por <button type="button">. Si no puedes, ponle role="button" y tabindex="0", y que haga lo mismo con Intro.'],
  rastrea: [false, 'Avisa a otras empresas de que has entrado', 'Lo hace nada más abrir, sin preguntar. En Europa hay que pedir permiso antes, y rechazar tiene que ser igual de fácil que aceptar.', 'No cargues esos programas hasta que la persona diga que sí. Si no los usas, quítalos: la web irá más rápida.'],
  viejo: [false, 'El año del pie se ha quedado viejo', 'Parece que nadie la cuida desde entonces.', 'Haz que se ponga solo: new Date().getFullYear().'],
  noindex: [false, 'Le pide a Google que no la enseñe', 'Si es a propósito, está bien. Si no, nadie la va a encontrar buscando.', 'Quita noindex de la etiqueta robots.'],
  doctype: [false, 'Le falta la primera línea', 'Sin ella el navegador la pinta como en los años 90, y algunas medidas salen mal.', 'Escribe <!DOCTYPE html> al principio del todo.'],
};

const DE_AXE = { 'color-contrast': 'contraste', 'image-alt': 'alt', 'role-img-alt': 'alt', 'svg-img-alt': 'alt', 'input-image-alt': 'alt', 'button-name': 'nombre', 'link-name': 'nombre', label: 'nombre', 'select-name': 'nombre', 'input-button-name': 'nombre', 'aria-input-field-name': 'nombre', 'aria-command-name': 'nombre', 'aria-toggle-field-name': 'nombre', 'aria-progressbar-name': 'nombre', 'aria-meter-name': 'nombre', 'aria-dialog-name': 'nombre', 'frame-title': 'nombre', 'html-has-lang': 'lengua', 'html-lang-valid': 'lengua', 'document-title': '', 'meta-viewport': 'zoom' }; // lo del título lo miramos aquí
/** De lo que dice axe-core, lo que de verdad se nota: [qué es, sus datos], o nada. `e` es cómo se llama y cómo está escrito, visto en la página. */
export function deAxe(regla, n, [quien, html] = [], di = TAL_CUAL) {
  const tipo = DE_AXE[regla.id] ?? 'accesible', d = regla.id === 'color-contrast' && n.any[0]?.data, sel = n.target.flat().at(-1);
  if (tipo === '' || !['critical', 'serious'].includes(regla.impact) || (d && !(d.contrastRatio < Number.parseFloat(d.expectedContrastRatio) * 0.9))) return undefined; // si casi llega, no se nota
  return [tipo, { quien: /^html/.test(sel) ? undefined : quien || undefined, dice: d ? di`se lee a ${String(d.contrastRatio).replace('.', di`,`)} y hace falta ${String(d.expectedContrastRatio).replace(':1', '').replace('.', di`,`)}` : tipo === 'accesible' ? regla.help : undefined, regla: tipo === 'accesible' ? regla.id : undefined, html, sel }];
}
/** Lo que se lee en ella y no tendría que estar, sus faltas y sus fotos. `corto` dice una dirección en pocas letras, y `pesa` lo que ocupa cada una. */
export const deLoLeido = ({ sueltos, faltas, imagenes }, { corto, pesa, di = TAL_CUAL }) => [
  ...sueltos.map((x) => ['relleno', { quien: `«${x.texto}»`, sel: x.sel }]), ...faltas.map((x) => ['faltas', { quien: `«${x.mal}»`, dice: di`se escribe «${x.bien}»`, sel: x.sel }]),
  ...imagenes.filter((x) => x.rota).map((x) => ['imagen', { dice: /^(data|blob):/.test(x.src) ? di`Una foto incrustada en la página` : corto(x.src), sel: x.sel, src: x.src }]),
  ...imagenes.filter((x) => pesa(x.src) > 4e5 && x.seVe > 0 && x.mide > x.seVe * 2.4).map((x) => ['pesada', { dice: corto(x.src), pesa: pesa(x.src), mide: x.mide, seVe: x.seVe, sel: x.sel }])];
/** Si el nombre de la pestaña no dice nada: vacío, o el que trae la herramienta con la que se hizo. */
export const sinTitulo = (t) => !t || /^(vite( ?\+ ?\w+)*|react app|document|documento|untitled.*|sin t[ií]tulo|index|webpack app|ionic app|create next app|new project|my app)$/i.test(t);
/** Lo que una página dice de sí misma: su nombre, cómo sale al compartirla, en qué idioma está. `casera` es que está en este ordenador, y `portada`, que es la primera que se abre. */
export function deSiMisma(x, { casera, portada, hoy = new Date(), di = TAL_CUAL }) {
  const l = [], sale = (tipo, y = {}) => l.push([tipo, y]), { es, en } = x, hay = es > en * 4 && es > 25 ? 'es' : en > es * 4 && en > 25 ? 'en' : '', dice = x.lengua.slice(0, 2).toLowerCase(), viejo = x.anio && x.anio < hoy.getFullYear() - (hoy.getMonth() < 2 ? 1 : 0);
  if (sinTitulo(x.titulo)) sale('titulo', { dice: x.titulo ? di`Se llama «${x.titulo}»` : di`No tiene nombre` });
  if (!x.movil) sale('movil');
  if (x.raro) sale('doctype');
  if (x.noindex && !casera) sale('noindex');
  if (hay && ['es', 'en'].includes(dice) && dice !== hay) sale('idioma', { dice: di`Pone lang="${x.lengua}" y está en ${hay === 'es' ? di`español` : di`inglés`}` });
  if (portada && viejo) sale('viejo', { dice: di`Pone ${x.anio}` });
  if (portada && !x.descripcion) sale('descripcion');
  if (portada && !x.foto) sale('compartir');
  if (portada && /\/vite\.svg$/.test(x.icono)) sale('icono', { dice: di`Es el que trae Vite` });
  return l;
}

const SECRETAS = [['de una IA', /\bsk-[\w-]{20,}/g, (t) => /\d/.test(t) && /[A-Z]/.test(t) && /[a-z]/.test(t.slice(3))], ['de GitHub', /\b(?:ghp|gho|github_pat)_\w{20,}/g], ['de Amazon', /\bAKIA[0-9A-Z]{16}\b/g], ['de Stripe', /\b[sr]k_live_\w{20,}/g], ['privada', /-----BEGIN [A-Z ]*PRIVATE KEY-----/g], ['de administrador de Supabase', /\beyJ[\w-]+\.eyJ[\w-]+\.[\w-]{10,}/g, (t) => { try { return JSON.parse(Buffer.from(t.split('.')[1], 'base64url')).role === 'service_role'; } catch { return false; } }]];
/** Las claves que hay en ese texto y no tendría que ver nadie: de qué son y dónde empiezan. Una clase de CSS que se llama sk-algo no cuenta. */
export const secretos = (t) => SECRETAS.flatMap(([de, r, si = () => true]) => [...t.matchAll(r)].filter((m) => si(m[0])).map((m) => ({ de, clave: m[0], sitio: m.index })));

/** Cómo se llama una cosa de la página, que desde dentro viene dicho en español (`llama`, en dentro.mjs), en el idioma de ese `di`. */
const NOMBRES = ['el enlace', 'el botón', 'la tabla', 'el código', 'el formulario', 'el menú', 'la foto', 'la casilla', 'la pestaña', 'el interruptor'], SIN_NOMBRE = ['un enlace sin texto', 'un botón sin texto', 'una tabla', 'un trozo de código', 'un formulario', 'un menú', 'algo incrustado de otra web', 'un vídeo', 'un dibujo', 'una foto incrustada en la página', 'una casilla', 'una pestaña sin texto', 'un interruptor sin nombre', 'una casilla sin nombre', 'algo sin nombre'];
export const nombra = (t, di = TAL_CUAL) => {
  if (!t || SIN_NOMBRE.includes(t)) return t && di(t); const [, que, dice] = /^(\p{L}+ \p{L}+) «([^]*)»$/u.exec(t) ?? [], [, solo] = /^«([^]*)»$/.exec(t) ?? [], [, caja] = /^una caja (<[^]*>)$/.exec(t) ?? [];
  return NOMBRES.includes(que) ? di(`${que} «{0}»`, dice) : solo !== undefined ? di`«${solo}»` : caja ? di`una caja ${caja}` : t;
};
/** Las frases que se buscan sin estar escritas en un di`…`: la prueba de en.mjs mira que estén todas. */
export const SUELTAS = [...Object.values(VE).flatMap(([, ...l]) => l), ...SECRETAS.map(([de]) => de), ...NOMBRES.map((x) => `${x} «{0}»`), ...SIN_NOMBRE];

/** Si esa dirección es de este mismo ordenador. Vale con cualquier nombre que acabe en localhost, y con un punto detrás: el navegador los lleva todos aquí. 0.0.0.0 es lo que ponen muchos programas al arrancar. */
export const deCasa = (u) => /^((.+\.)?localhost\.?|0\.0\.0\.0|127(\.\d+){3}|\[(::1?|::ffff:(0:0|7f[\da-f]{2}:[\da-f]{1,4}))\])$/.test(new URL(u).hostname);
/** Direcciones que ni se abren ni se pulsan, por si hacen algo. */
export const NO_TOCAR = /log.?out|sign.?out|salir|cerrar.?sesi|delete|remove|borrar|eliminar|unsubscribe|de.baja/i;
/** Lo que pide robots.txt que no abran los programas, o el que se llame como `quien`: si le nombra, vale solo lo que dice de él. Gana la regla más larga. */
export function vetos(texto, quien = '*') {
  const grupos = []; let van, seguida = false;
  for (const x of texto.split('\n')) {
    const [, k, v = ''] = /^\s*([\w-]+)\s*:\s*([^#\r]*)/.exec(x) ?? [];
    if (!k) continue;
    if (/^user-agent$/i.test(k)) { if (!seguida) grupos.push(van = { de: [], reglas: [] }); van.de.push(v.trim().toLowerCase()); seguida = true; continue; }
    seguida = false;
    if (van && /^(dis)?allow$/i.test(k) && v.trim()) van.reglas.push([/^dis/i.test(k), v.trim().length, new RegExp(`^${v.trim().replace(/[.+?^{}()|[\]\\]|\$(?!$)/g, '\\$&').replaceAll('*', '.*')}`)]);
  }
  const de = (q) => grupos.filter((g) => g.de.includes(q)), suyos = de(quien.toLowerCase()), reglas = (suyos.length ? suyos : de('*')).flatMap((g) => g.reglas);
  return (ruta) => reglas.filter(([, , r]) => r.test(ruta)).sort((a, b) => b[1] - a[1] || a[0] - b[0])[0]?.[0] ?? false;
}
