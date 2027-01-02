// «Avísame cuando» mirando de verdad, el de JavaScript y el de Blood contra las mismas páginas de este ordenador.
//   blood build -o salida/testarudo-blood
//   node --test avisame/prueba.mjs          (como root o en un contenedor, TESTARUDO_SIN_CAJA=1)
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { delimiter, join } from 'node:path';
import { after, before, test } from 'node:test';
import { fileURLToPath } from 'node:url';

const PROGRAMA = fileURLToPath(new URL(`../salida/testarudo-blood${process.platform === 'win32' ? '.exe' : ''}`, import.meta.url)), JS = fileURLToPath(new URL('../../avisame.mjs', import.meta.url));
const raiz = mkdtempSync(join(tmpdir(), 'avisa-blood-')), AVISOS = join(raiz, 'avisos.txt');
let precio = '80', plazas = 'Judo: completo', base;
const web = createServer((q, r) => {
  r.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }).end(q.url === '/judo' ? `<title>Polideportivo</title><h1>Cursos</h1><ul><li>${plazas}</li><li>Natación: 3 plazas</li></ul>`
    : `<title>Zapatillas</title><h1>Zapatillas Pico</h1><p>Muy cómodas</p><p style="font-size:30px">${precio},00 €</p>`);
});
// Un `notify-send` de mentira, para ver qué se habría puesto en la pantalla
before(async () => {
  assert.ok(existsSync(PROGRAMA), `falta ${PROGRAMA}`);
  writeFileSync(join(raiz, 'notify-send'), `#!/bin/sh\necho "$@" >> '${AVISOS}'\n`); chmodSync(join(raiz, 'notify-send'), 0o755);
  await new Promise((ok) => { web.listen(0, '127.0.0.1', ok); }); base = `http://127.0.0.1:${web.address().port}`;
});
after(() => { web.close(); web.closeAllConnections(); rmSync(raiz, { recursive: true, force: true }); });

const corre = (que, args, carpeta, mas = {}) => new Promise((ok) => { execFile(que, args, { env: { ...process.env, TESTARUDO_CARPETA: join(raiz, carpeta), TESTARUDO_MIO: '', DISPLAY: ':0', PATH: `${raiz}${delimiter}${process.env.PATH}`, ...mas }, timeout: 150000 }, (e, sale, mal) => ok({ codigo: e?.code ?? 0, sale, mal })); });
const js = (...a) => corre(process.execPath, [JS, ...a, '--idioma=es'], 'js'), blood = (...a) => corre(PROGRAMA, ['avisa', ...a, '--idioma=es'], 'blood');
const ultima = (x) => x.sale.trim().split('\n').at(-1);
const apuntados = (carpeta) => { const d = join(raiz, carpeta, 'mio', 'pendientes'); return existsSync(d) ? readdirSync(d).map((id) => ({ ...JSON.parse(readFileSync(join(d, id, 'aviso.json'), 'utf8')), foto: statSync(join(d, id, 'foto.jpg')).size })) : []; };

test('un precio: se apunta, se mira, y cuando baja avisa en la pantalla', { skip: process.platform !== 'linux', timeout: 200000 }, async () => {
  const frase = `cuando las zapatillas de ${base}/zapas bajen de 50 €`, [a, b] = await Promise.all([js(frase), blood(frase)]);
  assert.match(b.sale, /Ahora cuesta 80,00 €\. Lo miro cada hora y te aviso cuando baje de 50 €\./, b.sale + b.mal);
  assert.ok(a.sale.includes(ultima(b)), a.sale + b.sale);
  const [[x], [y]] = [apuntados('js'), apuntados('blood')];
  for (const k of ['cuando', 'donde', 'cada', 'regla', 'titulo', 'vio', 'activa', 'fallos']) assert.deepEqual(y[k], x[k], k);
  assert.ok(y.foto > 3000);
  assert.equal((await blood('--mira=1')).sale.trim(), (await js('--mira=1')).sale.trim().split('\n').find((l) => l.startsWith('·')));
  precio = '45'; rmSync(AVISOS, { force: true });
  assert.match((await blood('--mira=1')).sale, /✔ Zapatillas Pico: 45,00 €/);
  assert.match(readFileSync(AVISOS, 'utf8'), /-a Testarudo Ya está: Zapatillas Pico 45,00 €/);
  assert.equal(apuntados('blood')[0].activa, false);
  assert.match((await blood()).sale, /Ya te avisé: 45,00 €/);
  assert.match((await blood('--quita=1')).sale, /Ya no lo miro: Zapatillas Pico/);
  assert.equal(apuntados('blood').length, 0);
});

test('un aviso que apuntó el de siempre lo mira el de Blood', { timeout: 200000 }, async () => {
  mkdirSync(join(raiz, 'mezcla'), { recursive: true });
  const enJs = await corre(process.execPath, [JS, `cuando queden plazas de judo en ${base}/judo`, '--idioma=es'], 'mezcla');
  const antes = apuntados('mezcla')[0];
  assert.ok(antes, enJs.sale + enJs.mal);
  plazas = 'Judo: 4 plazas';
  const b = await corre(PROGRAMA, ['avisa', '--mira=1', '--idioma=es'], 'mezcla');
  assert.match(b.sale, /✔ /, b.sale + b.mal);
  assert.equal(apuntados('mezcla')[0].id, antes.id);
});

test('si ya pasa, o no se puede mirar, lo dice y no apunta nada', { timeout: 200000 }, async () => {
  precio = '20';
  const b = await corre(PROGRAMA, ['avisa', `cuando ${base}/zapas baje de 50 €`, '--idioma=es'], 'nada');
  assert.match(b.sale, /Eso ya pasa ahora mismo: 20,00 €/, b.sale + b.mal);
  const c = await corre(PROGRAMA, ['avisa', 'cuando http://127.0.0.1:1/x cambie', '--idioma=es'], 'nada');
  assert.match(c.mal, /Ahí no puedo mirar: no se puede abrir/, c.sale + c.mal);
  assert.equal(c.codigo, 1);
  assert.equal(apuntados('nada').length, 0);
});

test('lo de fuera: ni lo que veta robots.txt ni lo que lleva a casa', { timeout: 200000 }, async () => {
  const alRouter = [], router = createServer((q, r) => { alRouter.push(q.url); r.end('<h1>Router</h1>'); });
  await new Promise((ok) => { router.listen(0, '127.0.0.1', ok); });
  const paso = createServer((q, r) => {
    if (!q.url.startsWith('http://tienda-rara.top/')) return r.writeHead(404).end('no');
    if (q.url.endsWith('/robots.txt')) return r.writeHead(200, { 'content-type': 'text/plain' }).end('User-agent: *\nDisallow: /privado');
    if (q.url.endsWith('/va')) return r.writeHead(302, { location: `http://127.0.0.1:${router.address().port}/reinicia` }).end();
    r.writeHead(200, { 'content-type': 'text/html; charset=utf-8', connection: 'close' }).end('<h1>Privado</h1>');
  }).on('connect', (q, c) => c.end('HTTP/1.1 502 Bad Gateway\r\n\r\n'));
  await new Promise((ok) => { paso.listen(0, '127.0.0.1', ok); });
  const donde = `http://127.0.0.1:${paso.address().port}`, mas = { HTTPS_PROXY: donde, https_proxy: donde };
  try {
    const vetada = await corre(PROGRAMA, ['avisa', 'cuando http://tienda-rara.top/privado cambie', '--idioma=es'], 'fuera', mas);
    assert.match(vetada.mal, /pide que no entren programas/, vetada.sale + vetada.mal);
    const aCasa = await corre(PROGRAMA, ['avisa', 'cuando http://tienda-rara.top/va cambie', '--idioma=es'], 'fuera', mas);
    assert.match(aCasa.mal, /Ahí no puedo mirar/, aCasa.sale + aCasa.mal);
    assert.deepEqual(alRouter, []);
  } finally { paso.close(); paso.closeAllConnections(); router.close(); router.closeAllConnections(); }
});
