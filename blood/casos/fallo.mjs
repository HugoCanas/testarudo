// fallo.mjs contra fallo/: avisos como los que llegan (enteros, comprimidos dentro de un correo, cortados o con cosas
// raras) y lo que puede salir al repetirlos.
import { deflateRawSync } from 'node:zlib';
import { lee, respuesta, veredicto } from '../../fallo.mjs';
import { IDIOMA } from '../../idioma.mjs';
import { TEXTOS } from '../azar.mjs';

const entero = (x) => JSON.parse(JSON.stringify(x, (k, v) => (typeof v === 'string' ? v.toWellFormed() : v === undefined ? { $indefinido: true } : v)));
export const funciones = {
  lee: (idioma, t) => entero(lee(t)),
  veredicto: (idioma, f, v, otra) => veredicto(f, v, otra ?? undefined),
  respuesta: (idioma, f, r, fotos) => {
    const SUYAS = ['GITHUB_SERVER_URL', 'GITHUB_REPOSITORY', 'GITHUB_RUN_ID'], antes = SUYAS.map((k) => process.env[k]); delete process.env.GITHUB_RUN_ID;
    if (fotos) { const [, servidor, repo, run] = /^(.*?)\/([^/]+\/[^/]+)\/actions\/runs\/(.*)$/.exec(fotos); Object.assign(process.env, { GITHUB_SERVER_URL: servidor, GITHUB_REPOSITORY: repo, GITHUB_RUN_ID: run }); }
    try { return respuesta(f, r).toWellFormed(); } finally { SUYAS.forEach((k, i) => { if (antes[i] === undefined) delete process.env[k]; else process.env[k] = antes[i]; }); } // una a una: si se cambia process.env entero, la zona horaria de los demás casos deja de contar
  },
};

const ACCIONES = ['pulsa', 'doble', 'menu', 'escribe', 'elige', 'tecla', 'sube', 'arrastra', 've', 'atras', 'recarga'];
const EMPIEZA = ['https://a.es/', 'http://localhost:5173/x?y=1', 'file:///C:/web/index.html', 'HTTPS://A.es:443/b', 'ftp://a.es/', 'nada', '', 'javascript:1', 'https://ñandú.es/á é', 'https://u:c@a.es:8080'];
const VA = ['https://a.es/otra', '/pedir', 'pedir?x', '//a.es/x', '//otra.es', 'https://otra.es', 'http://a.es/', 'https://a.es:443/', 'https://a.es:444/', 'http:x', 'http:/x', 'http://localhost:5173/', 'https:pedir', 'file:///tmp/x', 'data:text/html,x', 'javascript:alert(1)', 'blob:https://a.es/1', ' https://A.ES/ ', '\\\\otra.es\\x', 'http://[', 'https://', '#a', '', 'mailto:a@b.es', 'about:blank'];
const TEXTO = ['Hola', '', 'Enter', 'a'.repeat(1200), '😀'.repeat(150), '</script>', 'dos\nlíneas', '`', '```', '````x', 'Uncaught TypeError: x is null at 12:3', 'TypeError: x is null at 99:1', '(in promise) Error: falló 5', '/api/x?id=1', '/api/x?id=2', '/favicon.ico', 'https://otra.es/y'];
const DATOS = ['clave', 'correo', 'nombre', 'otro', '', 5, true];
const AGENTES = ['', 'Mozilla/5.0 (Windows) Chrome/140 Safari', 'Mozilla/5.0 (iPhone) Safari/604', 'Firefox/130'];
const CUANDOS = ['2026-12-31T23:59:59.999Z', '2027-01-02T10:00:00+01:00', '2027-01-02', 'ayer', '', null, '2027-13-40T00:00:00Z'];

export function* casos({ elige, entero: n, uno, texto, varias }, cuantos) {
  const raro = () => (uno() < 0.8 ? elige(TEXTO) : texto(10).toWellFormed());
  const algo = () => elige([undefined, null, true, false, 0, 1, 3, -2.5, 1e9, 20.5, '3', 'x', '', [], ['2'], {}, raro()]);
  const quiza = (p, o) => (uno() < p ? o() : algo());
  const paso = () => {
    const p = { accion: uno() < 0.97 ? elige(ACCIONES) : algo(), en: quiza(0.85, () => elige(['button "Guardar"', 'textbox "Correo"', 'x'.repeat(300), 'link "Pagar" #2'])) };
    for (const [k, prob, v] of [['texto', 0.6, raro], ['letrero', 0.15, raro], ['dato', 0.25, () => elige(DATOS)], ['sel', 0.2, raro], ['a', 0.1, raro], ['aSel', 0.1, raro], ['marco', 0.05, raro], ['archivo', 0.1, raro], ['url', 0.1, raro], ['intro', 0.15, () => elige([true, 1, 'si'])], ['hasta', 0.05, () => true], ['envia', 0.15, () => true], ['pestana', 0.1, () => true], ['veces', 0.25, () => algo()], ['sobra', 0.1, raro]]) if (uno() < prob) p[k] = v();
    if (p.accion === 've') p.texto = uno() < 0.04 ? undefined : elige(VA);
    return p;
  };
  const error = () => ({ dice: quiza(0.9, raro), sitio: quiza(0.4, raro), tras: quiza(0.9, () => n(0, 6)) });
  const pide = () => ({ que: quiza(0.8, () => elige(['GET', 'POST', 'OPTIONSOPTIONS'])), donde: quiza(0.9, raro), da: quiza(0.9, () => elige([0, 200, 404, 500])), tras: quiza(0.9, () => n(0, 6)) });
  const aviso = () => {
    const x = { testarudo: uno() < 0.95 ? 1 : algo(), empieza: uno() < 0.9 ? elige(['https://a.es/', 'http://localhost:5173/x']) : uno() < 0.7 ? elige(EMPIEZA) : algo(), pasos: uno() < 0.97 ? varias(uno() < 0.02 ? 85 : n(0, 5), paso) : algo() };
    if (uno() < 0.03 && Array.isArray(x.pasos)) x.pasos.push(elige([null, 4, 'x']));
    for (const [k, v] of [['dice', raro], ['donde', raro], ['pone', () => varias(n(0, 23), raro)], ['errores', () => varias(n(0, 3), error)], ['fallan', () => varias(n(0, 3), pide)], ['cuando', () => elige(CUANDOS)], ['equipo', () => ({ vista: quiza(0.8, () => [quiza(0.8, () => n(0, 5000)), quiza(0.8, () => n(0, 5000) + 0.5)]), dedo: algo(), oscuro: algo(), lengua: elige(['es', 'es-ES', 'zh-Hans-CN', 'x', '', 'es_ES', 7]), agente: quiza(0.7, () => elige(AGENTES)) })]]) if (uno() < 0.6) x[k] = uno() < 0.92 ? v() : algo();
    // De las fechas, las que escriben el botón y la extensión: JavaScript entiende además cosas como «3»
    if (x.cuando !== undefined && !CUANDOS.includes(x.cuando)) x.cuando = '';
    return x;
  };
  const empaqueta = (x) => {
    const j = JSON.stringify(x), letras = deflateRawSync(j).toString('base64url');
    const roto = uno() < 0.15 ? letras.slice(0, n(0, letras.length)) : letras;
    return elige([
      () => j, () => JSON.stringify({ fallo: x, mas: 1 }), () => `<html><script type="application/json" id="testarudo">${j.replaceAll('<', '\\u003c')}</script>`,
      () => `Hola, no me va.\n[testarudo:${roto}]\nGracias`, () => `> [testarudo:${roto.replace(/.{30}/g, '$&=\r\n')}]`, () => `[testarudo:${roto.replace(/.{20}/g, '$&\n  ')}==]`,
    ])();
  };
  for (const t of [...TEXTOS, '[testarudo:aaaaaaaaaaaaaaaaaaaaaaaa]', '[testarudo:corto]', 'null', '5', '[]', '{"fallo":null}', `[testarudo:${deflateRawSync('null').toString('base64url')}                   ]`]) yield ['lee', IDIOMA, t];
  for (let i = 0; i < cuantos; i++) yield ['lee', IDIOMA, empaqueta(aviso())];
  const leido = () => {
    for (;;) { try { return lee(JSON.stringify(aviso())); } catch { /* otro */ } }
  };
  const visto = () => ({ errores: varias(uno() < 0.5 ? 0 : n(1, 3), () => ({ dice: raro(), sitio: uno() < 0.5 ? 'a.js:1:2' : undefined, tras: n(0, 6) })), fallan: varias(uno() < 0.6 ? 0 : n(1, 3), () => ({ que: 'GET', donde: raro(), da: elige([0, 200, 404, 500]), tras: n(0, 6) })), ...(uno() < 0.15 && { mal: { i: n(0, 4), porque: 'x' } }), ...(uno() < 0.15 && { parado: n(0, 4) }), ...(uno() < 0.2 && { nada: true }), ...(uno() < 0.05 && { noAbre: raro() }) });
  for (let i = 0; i < cuantos; i++) {
    const f = leido(), v = visto();
    if (f.pasos.length && v.mal) v.mal.i = n(0, f.pasos.length - 1);
    if (!f.pasos.length) delete v.mal;
    const otra = uno() < 0.4 ? { estado: elige(['pasa', 'arreglado', 'limpio']), ...(uno() < 0.7 && { visto: visto() }) } : null;
    if (v.nada && !f.pasos.length) delete v.nada;
    yield ['veredicto', IDIOMA, f, v, otra];
    yield ['respuesta', IDIOMA, f, { estado: elige(['pasa', 'atascado', 'parado', 'limpio', 'arreglado']), titulo: raro(), visto: v }, uno() < 0.2 ? 'https://github.com/a/b/actions/runs/123' : undefined];
  }
}
