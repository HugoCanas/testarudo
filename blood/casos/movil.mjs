// movil.mjs contra movil/. De este ordenador no sale nada: lo que se mandaría se recoge aquí mismo, en el sitio de `fetch`.
import { mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { MIO } from '../../ajustes.mjs';
import * as m from '../../movil.mjs';
import { TEXTOS } from '../azar.mjs';
import { siendo } from './rutinas.mjs';

const ARCHIVO = join(MIO, 'movil.json'), PRUEBA = 'PRUEBA';
/** Lo que haga `f` con ese `fetch` en el sitio del de verdad. */
const conRed = async (red, f) => { const suya = globalThis.fetch; globalThis.fetch = red; try { return await f(); } finally { globalThis.fetch = suya; } };
/** Los canales salen al azar: si tienen la forma que toca, se cambian por los de la prueba. */
const sinAzar = () => { let t; try { t = readFileSync(ARCHIVO, 'utf8'); } catch { return; } writeFileSync(ARCHIVO, t.replace(/"testarudo(-[a-hjkmnp-z2-9]{4}){4}"/, `"${PRUEBA}"`).replace(/"testarudo-r-[a-hjkmnp-z2-9]{24}"/, `"${PRUEBA}"`)); };
const HACE = {
  elMovil: () => m.elMovil(), ponVisto: () => m.ponVisto(), apaga: () => m.apaga(),
  enciende: async (ahora, p) => { await siendo(ahora, () => m.enciende(p)); sinAzar(); return m.elMovil(); },
  encargosDeAntes: (t) => conRed(async () => ({ text: async () => t }), () => m.encargosDeAntes().catch((e) => { throw e instanceof SyntaxError ? new Error('no es JSON') : e; })),
};
export const funciones = {
  enlaces: (x) => { try { return m.enlaces(x); } catch (e) { return ['fallo', e.message]; } },
  mensaje: async (x, a, mas) => { let va; await conRed(async (_, { body }) => { va = body; return { ok: true, json: async () => ({}) }; }, () => m.alMovil({ ...a, ...mas }, x)); return va; },
  async vida(antes, pasos) {
    mkdirSync(MIO, { recursive: true }); rmSync(ARCHIVO, { force: true }); if (typeof antes === 'string') writeFileSync(ARCHIVO, antes, { mode: 0o600 }); const salen = [];
    for (const [que, ...a] of pasos) salen.push(await Promise.resolve().then(() => HACE[que](...a)).catch((e) => ['fallo', e.message]));
    let queda; try { queda = readFileSync(ARCHIVO, 'utf8'); } catch { /* apagado */ } salen.push(queda); if (queda !== undefined) salen.push(statSync(ARCHIVO).mode & 0o777); rmSync(ARCHIVO, { force: true }); return salen;
  },
};

export const conocidas = [
  { porque: 'un archivo que solo dice «null» o «false»: en Blood es como si no hubiera', es: (f, a) => f === 'vida' && (a[0] === 'null' || a[0] === 'false') },
  { porque: 'un sitio con letras hebreas o árabes mezcladas con latinas: JavaScript no lo da por bueno, y std.url de Blood sí', es: (f, a) => f === 'vida' && a[1].some((p) => /[\p{Script=Hebrew}\p{Script=Arabic}]/u.test(p[2]?.servidor ?? '')) },
];

const SERVIDORES = ['https://ntfy.sh', 'http://127.0.0.1:8080', 'https://avisos.uno.es/', 'avisos.uno.es', ' https://uno.es// ', 'http://uno.es:80', 'https://UNO.es:443/ruta', 'http://uno.es:0', 'https://ñu.es', 'http://', 'http://a b', 'ftp://uno.es', '', '/', 'http://[::1]:90', 'https://uno.es:99999', 'HTTPS://uno.es', 'http://user:clave@uno.es', 'http://1.2', 'uno.es:8080'];
const TEXTO = ['**Ha bajado** a 45 €', '# Título\n## Otro\ntexto', '**a** y **b** y ** c', '****', '**dos\nlíneas**', '#sin espacio', '\n# x\r\n# y', '- uno\n- dos', '😀 **ñandú**'];
const SITIOS = [undefined, 'https://uno.es/a?b=1', 'http://127.0.0.1:5330/#x', 'http://localhost/', 'https://localhost.uno.es', 'http://127.uno.es', 'http://192.168.1.2', 'ftp://uno.es', '/carpeta', 'https:', ''];
export function* casos({ elige, entero, uno, texto, varias }, cuantos) {
  const limpio = (t) => t.toWellFormed(), servidor = () => (uno() < 0.8 ? elige(SERVIDORES) : limpio(texto(8)));
  const puesto = () => ({ servidor: elige(['https://ntfy.sh', 'http://127.0.0.1:8080', 'https://uno.es/ntfy']), canal: 'testarudo-abcd', vuelta: 'testarudo-r-abcd', detalle: uno() < 0.7, pide: uno() < 0.5, desde: elige([1700000000, 'aBc']), ...(uno() < 0.3 && { visto: true }), ...(uno() < 0.2 && { pausa: 5 }) });
  const linea = () => elige([() => JSON.stringify({ id: `m${entero(0, 99)}`, event: 'message', message: elige(['mira uno.es', '  hola  ', '', ' ', '😀', limpio(texto(6))]), ...(uno() < 0.4 && { tags: elige([['ram'], ['otra'], [], ['otra', 'ram']]) }) }), () => JSON.stringify({ id: 'x', event: elige(['open', 'keepalive']) }), () => '', () => '  ', () => JSON.stringify({ id: 'sin', event: 'message' }), () => (uno() < 0.1 ? '{' : '')])();
  for (const s of SERVIDORES) { yield ['enlaces', { servidor: s, canal: 'c' }]; yield ['vida', undefined, [['enciende', 1800000000123, { servidor: s }], ['elMovil']]]; }
  for (const t of TEXTOS) { yield ['mensaje', { canal: 'c', detalle: true }, { titulo: limpio(t), texto: limpio(t) }, {}]; }
  for (const t of ['', '{', 'null', 'false', '{}']) yield ['vida', t, [['elMovil'], ['ponVisto'], ['apaga'], ['apaga']]];
  for (let i = 0; i < cuantos; i++) {
    yield ['mensaje', puesto(), { titulo: elige(['Ya está', 'x'.repeat(200), 'y'.repeat(201), '', `${'😀 '.repeat(101)}`, limpio(texto(9))]), ...(uno() < 0.9 && { texto: elige([elige(TEXTO), `${elige(TEXTO)}\n${elige(TEXTO)}`, `${'palabra '.repeat(entero(180, 190))}fin`, limpio(texto(30))]) }), donde: elige(SITIOS) }, elige([{}, { priority: 4 }, { actions: [{ action: 'http', label: 'Sí', clear: true }], priority: 2 }, { title: 'otro', sequence_id: 'z' }])];
    if (i % 5 === 0) yield ['vida', elige([undefined, JSON.stringify(puesto()), JSON.stringify(puesto())]), varias(entero(1, 5), () => elige([() => ['elMovil'], () => ['ponVisto'], () => ['apaga'], () => ['enciende', 1800000000000 + entero(0, 1e9), { ...(uno() < 0.4 && { servidor: servidor() }), ...(uno() < 0.4 && { detalle: uno() < 0.5 }), ...(uno() < 0.4 && { pide: uno() < 0.6 }) }], () => ['encargosDeAntes', varias(entero(0, 6), linea).join('\n')]])())];
  }
}
