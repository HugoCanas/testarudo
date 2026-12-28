// La IA que ya trae el navegador: Gemini Nano en Chrome, Phi en Edge. Está dentro del ordenador, así que lo que se le da no sale de él, y no hay que instalar ni pagar nada.
import { IDIOMA } from './lengua.mjs';

const PARA = (foto) => ({ expectedInputs: [{ type: 'text', languages: ['es', 'en'] }, ...(foto ? [{ type: 'image' }] : [])], expectedOutputs: [{ type: 'text', languages: [IDIOMA] }] });
/** 'lista', 'descarga' si antes hay que bajarla, o '' si este navegador no tiene o el ordenador no puede con ella. Con `foto`, si además ve. */
export async function hayIa(foto) {
  if (!('LanguageModel' in self)) return ''; const e = await LanguageModel.availability(PARA(foto)).catch(() => 'unavailable'); return e === 'available' ? 'lista' : e === 'unavailable' ? '' : 'descarga';
}
/** La baja, una sola vez. Tiene que ser al pulsar algo: el navegador no deja que empiece sola. */
export async function bajala(avisa = () => {}, foto) { (await LanguageModel.create({ ...PARA(foto), monitor: (m) => m.addEventListener('downloadprogress', (e) => avisa(Math.round(e.loaded * 100))) })).destroy(); }
/** Le pregunta y devuelve lo que contesta. `forma` es el JSON que tiene que salir; `foto`, un archivo de imagen. */
export async function pregunta(mensajes, { forma, foto, senal } = {}) {
  const s = await LanguageModel.create({ ...PARA(foto), initialPrompts: mensajes.slice(0, -1), signal: senal }), u = mensajes.at(-1).content;
  try { return await s.prompt(foto ? [{ role: 'user', content: [{ type: 'text', value: u }, { type: 'image', value: foto }] }] : u, { signal: senal, ...(forma && { responseConstraint: forma, omitResponseConstraintInput: true }) }); } finally { s.destroy(); }
}
