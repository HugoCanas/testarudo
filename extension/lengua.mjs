// En español si el navegador está en español, y si no, en inglés.
import { EN } from './comun/en.mjs';
import { traductor } from './comun/frases.mjs';

export const IDIOMA = /^(es|ca|gl|eu)\b/i.test(chrome.i18n.getUILanguage()) ? 'es' : 'en', LENGUA = IDIOMA === 'es' ? 'es-ES' : 'en-GB', di = traductor(IDIOMA === 'en' ? EN : {});
/** Pone en su idioma lo que ya viene escrito en la página. */
export const traduce = () => { document.documentElement.lang = IDIOMA; for (const e of document.querySelectorAll('[data-di]')) e.textContent = di(e.textContent.trim()); };
