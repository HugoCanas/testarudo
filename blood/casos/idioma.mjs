// idioma.mjs y `traductor` contra idioma/. Se comparan todas las frases de en.mjs: si alguna cambia y no se vuelve a hacer idioma/ingles.blood, sale aquí.
import { execFileSync } from 'node:child_process';
import { EN } from '../../en.mjs';
import { habla } from '../../idioma.mjs';
import { TEXTOS } from '../azar.mjs';

const SUYO = new URL('../../idioma.mjs', import.meta.url).href;
export const funciones = {
  di: (idioma, frase, huecos) => habla(idioma).di(frase, ...huecos),
  habla: (idioma) => { const h = habla(idioma); return [h.IDIOMA, h.LENGUA]; },
  ingles: (frase) => (Object.hasOwn(EN, frase) ? EN[frase] : undefined),
  cuantas: () => Object.keys(EN).length,
  // El idioma se elige al arrancar: hay que abrir un Node entero con esas variables
  suIdioma: (args, env) => execFileSync(process.execPath, ['--input-type=module', '-e', `import { SU_IDIOMA } from ${JSON.stringify(SUYO)}; process.stdout.write(SU_IDIOMA)`, '--', ...args], { env, encoding: 'utf8' }),
};

const DE_PERSONAS = [
  [[], {}], [['--idioma=en'], { LANG: 'es_ES.UTF-8' }], [['--idioma=es'], {}], [['--language=ca-ES'], {}], [['--lang=gl'], {}], [['--idioma='], { LANG: 'es' }], [['x', '--idioma=EU=en'], {}], [['--idiomas=es'], {}], [['--lang=en', '--idioma=es'], {}],
  [[], { TESTARUDO_IDIOMA: 'es' }], [[], { TESTARUDO_IDIOMA: '', LANG: 'es' }], [[], { TESTARUDO_IDIOMA: 'español' }], [[], { TESTARUDO_IDIOMA: 'es_ES' }], [[], { TESTARUDO_IDIOMA: 'esñ' }], [[], { TESTARUDO_IDIOMA: 'eſ' }], [[], { TESTARUDO_IDIOMA: 'e' }],
  [[], { LANG: 'es_ES.UTF-8' }], [[], { LANG: 'C', LC_MESSAGES: 'eu_ES' }], [[], { LC_ALL: 'pt_BR', LANG: 'es' }], [[], { LC_ALL: '', LANG: 'es' }], [[], { LANG: 'C' }], [[], { LANG: 'est_EE' }], [[], { LANG: 'cat' }],
];

export const conocidas = [{ porque: 'un ordenador con el idioma puesto con tres letras (cat en vez de ca): Node lo acorta y Blood no', es: (f, [, env]) => f === 'suIdioma' && env.LANG === 'cat' }];

export function* casos({ elige, entero, texto, varias }, cuantos) {
  yield ['cuantas'];
  for (const f of Object.keys(EN)) yield ['ingles', f];
  for (const s of [...TEXTOS, 'Hola ', 'constructor']) yield ['ingles', s];
  for (const i of ['es', 'en', 'EN', 'fr', '', 'en-GB']) yield ['habla', i];
  for (const [args, env] of DE_PERSONAS) yield ['suIdioma', args, env];
  const frases = Object.keys(EN), CON_LLAVES = ['{0}', '{1}', '{9}', '{10}', '{', '}', '{{0}}', '{a}', '{ 0}', 'ñ', '😀', ' de '];
  for (const f of frases) yield ['di', elige(['en', 'en', 'es']), f, ['uno', '{0}', '$&']];
  for (let i = 0; i < cuantos; i++) yield ['di', elige(['en', 'es']), i % 2 ? elige(frases) : texto(8, CON_LLAVES), varias(entero(0, 4), () => texto(6))];
}
