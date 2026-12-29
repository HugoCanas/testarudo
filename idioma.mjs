// En qué idioma habla Testarudo: el del ordenador, o el que se pida con --idioma=en. El código está escrito en español, y en.mjs tiene cada frase en inglés.
import { EN } from './en.mjs';
import { traductor } from './frases.mjs';

export { traductor };

const pedido = process.argv.find((x) => /^--(idioma|language|lang)=/.test(x))?.split('=')[1] ?? process.env.TESTARUDO_IDIOMA ?? (process.env.NODE_TEST_CONTEXT ? 'es' : Intl.DateTimeFormat().resolvedOptions().locale); // las pruebas miran los textos en español
/** El idioma de la persona: en ese se le abren las webs. */
export const SU_IDIOMA = /^(es|ca|gl|eu)\b/i.test(pedido) ? 'es' : 'en';
/** El de los textos y las fechas. Mientras en.mjs no tenga frases es siempre el español: decir que está en inglés lo que sale en español hace que un lector de pantalla lo lea mal. */
export const IDIOMA = Object.keys(EN).length ? SU_IDIOMA : 'es';
const en = (idioma) => ({ FRASES: idioma === 'en' ? EN : {}, LENGUA: idioma === 'en' ? 'en-GB' : 'es-ES' }); // la LENGUA es para las fechas y los números
export const { FRASES, LENGUA } = en(IDIOMA), LENGUA_WEB = en(SU_IDIOMA).LENGUA, di = traductor(FRASES);
/** Lo mismo, pero en el idioma que se diga: una guía puede ir en otro que el del ordenador. */
export const habla = (idioma = IDIOMA) => ({ IDIOMA: idioma, ...en(idioma), di: traductor(en(idioma).FRASES) });
