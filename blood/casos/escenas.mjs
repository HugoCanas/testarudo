// escenas.mjs contra escenas/. El escenario se prueba con funciones de una sola vez: una lista de cosas que pasan, y cómo queda después de cada una.
import * as e from '../../escenas.mjs';
import { fraseador } from '../../frases.mjs';
import { habla } from '../../idioma.mjs';
import { TEXTOS } from '../azar.mjs';

/** Llama a `f` con los relojes de mentira: `pon` y `quita` sustituyen a setTimeout y clearTimeout. Es todo seguido, así que nadie más los ve. */
function conRelojes(f) {
  const deVerdad = [globalThis.setTimeout, globalThis.clearTimeout], puestos = new Map(); let n = 0;
  globalThis.setTimeout = (hace) => { puestos.set(++n, hace); return n; }; globalThis.clearTimeout = (k) => { puestos.delete(k); };
  try { return f(() => { const l = [...puestos.values()]; puestos.clear(); for (const hace of l) hace(); }); } finally { [globalThis.setTimeout, globalThis.clearTimeout] = deVerdad; }
}
/** Lo que se dice en cada idioma al redactar. */
const dichos = Object.fromEntries(['es', 'en'].map((i) => { const { di } = habla(i); return [i, { di, frasea: (p) => fraseador(di).frasea(p).toWellFormed() }]; }));
const DeVerdad = Date;

export const funciones = {
  escenario: (actos) => conRelojes((venceElReloj) => {
    const obra = e.escenario(), hojas = new Map(), hoja = (k, foto) => { const h = hojas.get(k) ?? hojas.set(k, { antesDe: () => h.foto, ultima: () => h.foto }).get(k); h.foto = foto; return h; }, todas = (foto) => { for (const h of hojas.values()) h.foto = foto; };
    const hace = {
      apunta: (h, x, m, foto) => obra.apunta(hoja(h, foto), x, m), refresca: (h, foto) => obra.refresca(hoja(h, foto)), va: (h, a) => obra.va(hoja(h), a), quita: () => obra.quita(),
      vence: (foto) => { todas(foto); venceElReloj(); }, acaba: (foto) => { todas(foto); hace.final = obra.acaba(); },
      envia: (t) => { const u = obra.deQuien(t); if (!u) return [undefined]; u.envia = true; const i = obra.escenas.findIndex((x) => x.pasos.includes(u)); return [[i, obra.escenas[i].pasos.indexOf(u)]]; }, corrige: (quien, mas) => [obra.corrige(quien, mas)],
    };
    return actos.map(([que, ...a]) => { const r = hace[que](...a); return Array.isArray(r) ? r[0] : structuredClone(obra.escenas.map(({ h, reloj, ...x }) => ({ ...x, sinFoto: !x.foto }))); });
  }),
  suenaA: e.suenaA, pesan: e.pesan, dondePara: e.dondePara, conCambios: e.conCambios,
  redacta: (idioma, escenas, final, de, ahora) => {
    globalThis.Date = class extends DeVerdad { constructor() { super(ahora); } };
    try { return e.redacta({ escenas, final }, de, dichos[idioma]); } finally { globalThis.Date = DeVerdad; }
  },
};


const BOTONES = ['button "Comprar ya"', 'button "Pagar"', 'button "Enviar"', 'button "ENVÍAR"', 'button "Envía"', 'button "envíalo"', 'button "Guardar"', 'button "Sign up"', 'button "signup"', 'button "SIGN-UP"', 'button "Sign  up"', 'button "Sign\nup"', 'button "sign😀up"', 'button "signñup"', 'button "sign"', 'button "signsignup"', 'button "sign up', 'button "Regístrate"', 'button "REGÍSTRATE"', 'button "Registro"', 'button "Entrar"', 'button "Buscar"', 'button "Búsqueda"', 'button "Find"', 'button "Más"', '"Más"', 'textbox "Nombre"', 'searchbox "Libro"', 'button "Borrar"', 'button "Remove"', 'button "ﬁltrar"', 'button "booK"', 'button "ſend"', 'button "Aceptar"', '', 'link "Pedidos"', 'button "Devuélvelo"', 'button "DEVUÉLVEME"', 'button "Devuelve"', 'button "Refund"', 'button "Merge"', 'button "Merged"', 'button "Emerge"', 'button "Importar"', 'button "IMPORT"', 'button "Importa"', 'button "Importe"', 'link "Important"', 'button "Importando"', 'button "Go live"', 'button "En directo"', 'button "Fusionar"', 'button "_import"', 'button "ñimport"', 'button "importñ"'];
const PALABRAS = ['sign', 'up', 'Sign', 'UP', ' ', '-', '\n', '\u2028', '\r', '😀', 'ñ', 'env', 'i', 'í', 'Í', 'I', '\u0301', 'a', 'reg', 'str', 'comp', 'ra', 'pay', 'ſ', 'İ', 'ı', '\u212a', 'boo', 'k', 'K', 'merge', 'Import', 'importa', 'ar', 'ing', '_', 'devu', 'é', 'É', 'e', 'lv', 'go', 'live'];
const SITIOS = ['https://hola.es/', 'https://hola.es/otra', undefined, ''];

export function* casos(a, cuantos) {
  const { elige, entero, texto, varias, uno } = a, aveces = (n, o) => (uno() < n ? o() : {});
  for (const s of [...TEXTOS, ...BOTONES]) yield ['suenaA', s];
  for (let i = 0; i < cuantos; i++) yield ['suenaA', texto(6, PALABRAS)];

  const caja = () => varias(4, () => entero(0, 1000) / 10), foto = () => (uno() < 0.2 ? undefined : { data: `foto${entero(1, 99)}`, mide: [entero(1, 1280), 800] });
  let ahora = 0;
  const quien = () => elige(['1:a', '1:a', '1:b', '1:c', 7]);
  /** Un acto cualquiera. El tiempo solo va hacia delante, a saltos. */
  const acto = () => {
    ahora += elige([10, 200, 900, 3000]);
    const h = elige([1, 1, 1, 2]), que = elige(['apunta', 'apunta', 'apunta', 'apunta', 'apunta', 'apunta', 'apunta', 'vence', 'refresca', 'va', 'envia', 'corrige', 'quita', 'acaba']);
    if (que === 'apunta') {
      const accion = elige(['pulsa', 'pulsa', 'tecla', 'tecla', 'escribe', 'escribe', 'escribe', 'elige', 'sube', 'menu']);
      const x = { accion, en: elige(BOTONES), quien: quien(), sel: '#x', ...aveces(0.2, () => ({ letrero: elige(['Hola', '']) })), ...aveces(0.7, () => ({ texto: elige(['Enter', 'Enter', 'a', '', null]) })), ...aveces(0.2, () => ({ dato: elige(['clave', 'correo', '']) })), ...aveces(0.1, () => ({ a: '"Otro"', ...aveces(0.7, () => ({ aSel: '#o' })) })), ...aveces(0.1, () => ({ archivo: 'a.txt', hasta: true, marco: 'https://f.es/', mudo: true })), ...aveces(0.1, () => ({ entre: [1, 2], raro: 1 })), ...aveces(0.4, () => ({ otra: uno() < 0.7 })) };
      return [que, h, x, { url: elige(SITIOS), titulo: 'Hola', tapa: uno() < 0.8 ? varias(entero(0, 2), caja) : undefined, cajas: Object.fromEntries(['1:a', '1:b', '1:c', '7', 'undefined'].flatMap((k) => (uno() < 0.8 ? [[k, uno() < 0.95 ? caja() : null]] : []))), caja: uno() < 0.9 ? caja() : null, t: ahora, ...aveces(0.2, () => ({ punto: [entero(0, 100), 0.5] })) }, foto()];
    }
    if (que === 'refresca') return [que, h, foto()];
    if (que === 'va') return [que, h, { url: elige(SITIOS), titulo: elige(['Hola', undefined]), ...aveces(0.4, () => ({ vuelta: uno() < 0.8 })) }];
    if (que === 'envia') return [que, ahora + elige([0, 0, 100, 2999, 3000, -500])];
    if (que === 'corrige') return [que, quien(), elige([{ accion: 'doble' }, { accion: 'arrastra', a: '"Allí"', aSel: '#a' }, { accion: 'selecciona', texto: undefined }, { veces: 3 }])];
    return que === 'quita' ? [que] : [que, foto()];
  };
  for (let i = 0; i < cuantos; i++) { ahora = 0; yield ['escenario', varias(entero(1, 14), acto)]; }

  const paso = () => ({ accion: elige(['pulsa', 'pulsa', 'pulsa', 'doble', 'escribe', 'tecla', 've']), ...aveces(0.95, () => ({ en: elige(BOTONES) })), ...aveces(0.4, () => ({ texto: texto(8) })), ...aveces(0.25, () => ({ dato: elige(['clave', 'clave', 'correo', 'codigo']) })), ...aveces(0.1, () => ({ intro: true })) });
  const grabado = () => ({ quien: 1, paso: paso(), caja: uno() < 0.9 ? caja() : null, t: 5, ...aveces(0.5, () => ({ envia: uno() < 0.9 })) }), escena = () => ({ url: elige(SITIOS), titulo: texto(4), pasos: varias(entero(1, 4), grabado), tapa: varias(entero(0, 2), () => [...caja(), 'correo']), ...aveces(0.8, () => ({ foto: 'f1', mide: [1280, 800] })), sinFoto: false, ...aveces(0.1, () => ({ raro: 1 })) });
  for (let i = 0; i < cuantos; i++) {
    const escenas = varias(entero(0, 4), escena), final = { url: 'https://hola.es/fin', titulo: 'Fin', tapa: [], ...aveces(0.8, () => ({ titulares: varias(entero(0, 2), () => texto(6)) })), ...aveces(0.1, () => ({ dicho: 'antes' })) }, de = { titulo: texto(5), ...aveces(0.8, () => ({ donde: elige(SITIOS) })), otro: 1 };
    yield ['pesan', escenas.flatMap((x) => x.pasos)]; yield ['dondePara', escenas];
    yield ['redacta', elige(['es', 'en']), escenas, final, de, entero(0, 4e9) * 1000 + entero(0, 999)];
    // Lo que cambia quien la retoca: dice de qué escena y de qué paso es cada cosa
    const g = { titulo: 'Era', donde: 'https://hola.es', escenas, final, ...aveces(0.3, () => ({ que: 'Antes' })), ...aveces(0.3, () => ({ fallo: { pasa: 'a', equipo: 'b' } })) }, cambio = (p, i) => ({ i, dicho: texto(5), ...aveces(0.7, () => ({ para: uno() < 0.5 })) });
    yield ['conCambios', g, { titulo: texto(4), ...aveces(0.7, () => ({ que: texto(4) })), ...aveces(0.3, () => ({ fallo: { pasa: texto(3), espera: 'c' } })), escenas: escenas.map((x, i) => ({ i, tapa: uno() < 0.8 ? [caja()] : undefined, pasos: x.pasos.map(cambio).filter(() => uno() < 0.7) })), final: { dicho: texto(4), ...aveces(0.8, () => ({ tapa: [] })) } }];
  }
}
