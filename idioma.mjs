// En qué idioma habla Testarudo: el del ordenador, o el que se pida con --idioma=en. El código está escrito en español, y en.mjs tiene cada frase en inglés.
import { EN } from './en.mjs';
import { traductor } from './frases.mjs';

export { traductor };

const pedido = process.argv.find((x) => /^--idioma=/.test(x))?.split('=')[1] ?? process.env.TESTARUDO_IDIOMA ?? (process.env.NODE_TEST_CONTEXT ? 'es' : Intl.DateTimeFormat().resolvedOptions().locale); // las pruebas miran los textos en español
export const IDIOMA = /^(es|ca|gl|eu)\b/i.test(pedido) ? 'es' : 'en';
const en = (idioma) => ({ FRASES: idioma === 'en' ? EN : {}, LENGUA: idioma === 'en' ? 'en-GB' : 'es-ES' }); // la LENGUA es para las fechas y los números
export const { FRASES, LENGUA } = en(IDIOMA), di = traductor(FRASES);
/** Lo mismo, pero en el idioma que se diga: una guía puede ir en otro que el del ordenador. */
export const habla = (idioma = IDIOMA) => ({ IDIOMA: idioma, ...en(idioma), di: traductor(en(idioma).FRASES) });
