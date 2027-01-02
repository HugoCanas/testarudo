// Vistazo entero, el de JavaScript y el de Blood contra las mismas webs de este ordenador: una sana y otra rota.
//   blood build -o salida/testarudo-blood
//   node --test vistazo/prueba.mjs          (como root o en un contenedor, TESTARUDO_SIN_CAJA=1)
// Los botones no se pulsan en ninguno de los dos: el de Blood no sabe, y aquí se compara lo demás.
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { after, before, test } from 'node:test';
import { fileURLToPath } from 'node:url';
process.env.TESTARUDO_IDIOMA = 'es'; // antes de traer el JavaScript, que lo mira al empezar
const { vistazo } = await import('../../vistazo.mjs');

const PROGRAMA = fileURLToPath(new URL(`../salida/testarudo-blood${process.platform === 'win32' ? '.exe' : ''}`, import.meta.url));
const raiz = mkdtempSync(join(tmpdir(), 'vistazo-blood-'));
const h = (titulo, cuerpo, mas = '<meta name="viewport" content="width=device-width, initial-scale=1"><meta name="description" content="Pan de masa madre hecho cada mañana en el horno de la esquina."><link rel="icon" href="data:,">') =>
  `<!doctype html><html lang="es"><head><meta charset="utf-8"><title>${titulo}</title>${mas}</head><body><main>${cuerpo}</main></body></html>`;
const parrafo = '<p>Abrimos todos los días a las siete de la mañana y cerramos cuando se acaba el pan del horno.</p>';

const SANA = {
  '/': h('La panadería de la esquina', `<h1>Pan recién hecho</h1>${parrafo}<a href="/horario">Nuestro horario</a>`),
  '/horario': h('Horario de la panadería', `<h1>Horario</h1>${parrafo}<a href="/">Volver a la portada</a>`),
};
const ROTA = {
  '/': h('La tienda rota', `<h1>Pan recién hecho</h1>${parrafo}
    <a href="/otra">Otra página</a> <a href="/nohay">Enlace roto</a> <a href="#sin-sitio">Ir abajo</a> <a href="/lenta">Página que no acaba</a> <a href="/privado">Lo vetado</a>
    <img src="/no-esta.png" alt="el pan" width="120" height="90"><script src="/tampoco.js"></script><script>setTimeout(() => { noExiste(); }, 10); console.error('se ha roto algo');</script>
    <form onsubmit="event.preventDefault(); document.getElementById('dicho').textContent = '¡Gracias! Hemos recibido tu mensaje.'"><label>Correo <input name="email" type="email" required></label><label>Mensaje <textarea name="mensaje" required></textarea></label><button>Enviar mensaje</button><p id="dicho"></p></form>`),
  '/otra': h('La tienda rota', `<h1>Otra</h1>${parrafo}<a href="/">Volver</a> <a href="/tercera">Tercera</a>
    <form action="/recibe" method="post" target="_blank"><label>Correo <input name="email" type="email" required></label><label>Mensaje <textarea name="mensaje"></textarea></label><button>Apuntarme</button></form>`),
  '/tercera': h('La tienda rota', `<h1>Tercera</h1>${parrafo}<a href="/">Volver</a>`, ''),
  '/privado': h('Privado', parrafo),
};

const pedidas = [];
const sirve = (paginas) => createServer((q, r) => {
  pedidas.push(`${q.method} ${q.url}`);
  const ruta = q.url.split('?')[0];
  if (ruta === '/lenta') { r.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); r.write('<!doctype html><title>Lenta</title><p>Empieza y no acaba'); return; }
  if (ruta === '/robots.txt' && paginas === ROTA) return r.writeHead(200, { 'content-type': 'text/plain' }).end('User-agent: *\nDisallow: /privado\nUser-agent: OAI-SearchBot\nDisallow: /\n');
  if (!paginas[ruta]) return r.writeHead(404, { 'content-type': 'text/html' }).end('No está');
  r.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }).end(paginas[ruta]);
});
const webs = { sana: sirve(SANA), rota: sirve(ROTA) }, base = {}, tiempos = [];
before(async () => {
  assert.ok(existsSync(PROGRAMA), `falta ${PROGRAMA}`);
  for (const [k, w] of Object.entries(webs)) { await new Promise((ok) => { w.listen(0, '127.0.0.1', ok); }); base[k] = `http://127.0.0.1:${w.address().port}/`; }
});
after(() => { for (const w of Object.values(webs)) { w.close(); w.closeAllConnections(); } rmSync(raiz, { recursive: true, force: true }); console.log(tiempos.join('\n')); });

const deBlood = (args, carpeta) => new Promise((ok) => { execFile(PROGRAMA, args, { env: { ...process.env, TESTARUDO_CARPETA: join(raiz, carpeta) }, timeout: 280000 }, (e, sale, mal) => ok({ codigo: e?.code ?? 0, sale, mal })); });
/** Lo encontrado, sin orden y sin las fotos. El orden de las páginas puede cambiar. */
const hallado = (j) => j.salen.map((x) => [x.tipo, x.pagina, x.quien ?? '', x.dice ?? ''].join(' | ')).sort();

async function comparan(cual) {
  pedidas.length = 0;
  let t = Date.now();
  const destino = join(raiz, `js-${cual}`), js = await vistazo({ donde: base[cual], destino, pulsa: false, avisa: () => {} });
  const tJs = Date.now() - t, deJs = JSON.parse(readFileSync(join(destino, 'vistazo.json'), 'utf8')), enviadasJs = pedidas.filter((x) => x.startsWith('POST'));
  pedidas.length = 0;
  t = Date.now();
  const b = await deBlood(['mira', base[cual], '--json', '--idioma=es'], `blood-${cual}`);
  tiempos.push(`${cual}: JavaScript ${(tJs / 1000).toFixed(1)} s, Blood ${((Date.now() - t) / 1000).toFixed(1)} s`);
  assert.equal(b.codigo, 0, b.sale + b.mal);
  const dicho = JSON.parse(b.sale), carpeta = dirname(dicho.pagina), suyo = JSON.parse(readFileSync(join(carpeta, 'vistazo.json'), 'utf8'));
  assert.deepEqual(hallado(suyo), hallado(deJs), b.mal);
  assert.equal(dicho.titulo, js.titulo);
  assert.equal(dicho.rotas, js.rotas);
  assert.deepEqual(suyo.paginas.map((x) => x.pagina).sort(), deJs.paginas.map((x) => x.pagina).sort());
  assert.deepEqual([suyo.enlaces, suyo.formularios, suyo.conAxe], [deJs.enlaces, deJs.formularios, deJs.conAxe]);
  assert.deepEqual(suyo.paraIa.entra, deJs.paraIa.entra);
  assert.ok(existsSync(join(carpeta, 'pc.jpg')) && existsSync(join(carpeta, 'movil.jpg')));
  assert.ok(!pedidas.some((x) => x.startsWith('POST')), `Blood no envía nada: ${pedidas.filter((x) => x.startsWith('POST'))}`);
  return { suyo, deJs, dicho, carpeta, enviadasJs, pedidas: [...pedidas] };
}

test('una web sana: nada roto en ninguno de los dos', { timeout: 300000 }, async () => {
  const { dicho } = await comparan('sana');
  assert.equal(dicho.rotas, 0, JSON.stringify(dicho.avisos));
});

test('una web rota: los dos encuentran lo mismo', { timeout: 300000 }, async () => {
  const { suyo, carpeta, pedidas: vistas, enviadasJs, dicho } = await comparan('rota');
  const tipos = new Set(suyo.salen.map((x) => x.tipo));
  for (const t of ['pagina', 'imagen', 'abrir', 'falta', 'consola', 'formulario', 'ancla', 'cerrada']) assert.ok(tipos.has(t), `falta ${t}: ${[...tipos]}`);
  assert.ok(readFileSync(join(carpeta, 'index.html'), 'utf8').includes('pagina-1.jpg'));
  if (enviadasJs.length) console.log(`OJO: el de JavaScript ha enviado de verdad: ${enviadasJs}`);
  assert.ok(dicho.rotas > 3);
});

test('otra vez la misma: dice qué ha cambiado, y --exige acaba con un 1', { timeout: 300000 }, async () => {
  const b = await deBlood(['mira', base.rota, '--exige', '--idioma=es'], 'blood-rota');
  assert.equal(b.codigo, 1, b.sale + b.mal);
  const carpeta = dirname(b.sale.trim().split('\n').at(-1));
  assert.ok(JSON.parse(readFileSync(join(carpeta, 'vistazo.json'), 'utf8')).antes, b.sale);
});
