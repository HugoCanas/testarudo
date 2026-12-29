// node --test accion.test.mjs
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdir, mkdtemp, readdir, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { it } from 'node:test';
import { fileURLToPath } from 'node:url';
import { accion, avisa, comoAccion } from './accion.mjs';

const CABEZA = '<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Pan</title></head><body>';
/** Un GitHub de mentira, con sus avisos. */
function github() {
  const avisos = [{ number: 1, state: 'open', title: 'De otra persona', body: '<!-- testarudo:web -->', user: { type: 'User' } }], pedido = [];
  return { avisos, pedido, trae: async (u, { method, headers, body }) => {
    const pagina = Number(new URL(u).searchParams.get('page') ?? 1), ruta = new URL(u).pathname.replace('/repos/ana/pan/issues', ''), b = body && JSON.parse(body); pedido.push(`${method} ${ruta || '/'}`); assert.equal(headers.authorization, 'Bearer llave');
    const da = (x) => ({ ok: true, status: 200, json: async () => x });
    if (method === 'GET') return da(avisos.filter((x) => x.state === 'open').reverse().slice((pagina - 1) * 100, pagina * 100)); // como el de verdad: lo nuevo primero, de cien en cien
    if (!ruta) { avisos.push({ number: avisos.length + 1, state: 'open', user: { type: 'Bot' }, dicen: [], ...b }); return da({}); }
    const a = avisos.find((x) => x.number === Number(ruta.split('/')[1])); if (ruta.endsWith('/comments')) a.dicen.push(b.body); else Object.assign(a, b); return da({});
  } };
}

it('en GitHub mira la web, abre un aviso cuando algo se rompe, no lo repite y lo cierra cuando se arregla', async () => {
  const d = await mkdtemp(join(tmpdir(), 'accion-')), web = join(d, 'web'), g = github(), dice = []; await mkdir(web);
  const pasa = async (html) => { await writeFile(join(web, 'index.html'), CABEZA + html); await writeFile(join(d, 'sale.txt'), ''); await writeFile(join(d, 'resumen.md'), ''); const antes = g.pedido.length; await accion({ WEB: web, RUNNER_TEMP: join(d, 'tmp'), GITHUB_OUTPUT: join(d, 'sale.txt'), GITHUB_STEP_SUMMARY: join(d, 'resumen.md'), ISSUE: 'true', GITHUB_REPOSITORY: 'ana/pan', GITHUB_TOKEN: 'llave', GITHUB_SERVER_URL: 'https://github.com', GITHUB_RUN_ID: '7', GITHUB_API_URL: 'https://api.github.com' }, { trae: g.trae, dice: (x) => dice.push(x) }); return { sale: await readFile(join(d, 'sale.txt'), 'utf8'), resumen: await readFile(join(d, 'resumen.md'), 'utf8'), pedido: g.pedido.slice(antes) }; };
  let r = await pasa('<h1>Pan</h1><a href="no.html">Escribe a @ana</a>');
  assert.match(r.sale, /^folder=.*vistazos.*\nbroken=1\nname=[\w.-]+\n$/); assert.match(r.resumen, /Hay 1 cosa rota[^]*Enlaces a páginas que no existen/); assert.ok(!r.resumen.includes('@ana'), 'no avisa a quien se llame así en GitHub'); assert.deepEqual(r.pedido, ['GET /', 'POST /']);
  const suyo = g.avisos[1]; assert.match(suyo.title, /web: Hay 1 cosa rota$/); assert.match(suyo.body, /actions\/runs\/7/);
  const memoria = await readdir(join(d, 'tmp', 'testarudo-antes')); assert.deepEqual(await readdir(join(d, 'tmp', 'testarudo-antes', memoria[0])), ['vistazo.json'], 'de un día para otro solo se guardan los datos');
  r = await pasa('<h1>Pan</h1><a href="no.html">Escribe a @ana</a><p>Precio: undefined €</p>'); assert.deepEqual([r.pedido, suyo.dicen.length], [['GET /', 'PATCH /2', 'POST /2/comments'], 1]); assert.match(suyo.dicen[0], /Se ha roto algo más:\n\n- Se leen cosas que no tendrían que salir/);
  r = await pasa('<h1>Pan</h1>'); assert.match(r.sale, /broken=0/); assert.deepEqual([suyo.state, suyo.dicen.length, g.avisos[0].state], ['closed', 2, 'open']);
  r = await pasa('<h1>Pan</h1>'); assert.deepEqual(r.pedido, ['GET /'], 'si no hay nada roto ni aviso abierto, no hace nada');
});

it('encuentra su aviso aunque haya cien cosas abiertas después', async () => {
  const g = github(), d = (rotas) => ({ rotas, nombre: 'web', titulo: 'Hay 1 cosa rota', avisos: [] }), una = (rotas) => avisa(d(rotas), { clave: 'web', repo: 'ana/pan', llave: 'llave', vez: '', trae: g.trae });
  assert.equal(await una(1), 'abre'); for (let i = 0; i < 230; i++) g.avisos.push({ number: g.avisos.length + 1, state: 'open', title: 'Otra cosa', body: '', user: { type: 'User' } });
  assert.equal(await una(1), 'igual'); assert.equal(await una(0), 'cierra'); assert.equal(g.avisos[1].state, 'closed'); for (let i = 0; i < 68; i++) g.avisos.push({ number: g.avisos.length + 1, state: 'open', user: { type: 'User' } }); assert.equal(await una(0), 'nada', 'con 300 justos, acaba');
});

it('lo que pone la web no puede dar órdenes al registro de GitHub', async () => {
  const d = await mkdtemp(join(tmpdir(), 'accion-')), web = join(d, 'web'), dice = []; await mkdir(web); await writeFile(join(web, 'index.html'), `${CABEZA}<h1>Pan</h1><script>throw new Error('x\\n::stop-commands::fin\\r::add-mask::a ##[add-mask]b')</script>`);
  await accion({ WEB: web, RUNNER_TEMP: join(d, 'tmp') }, { dice: (x) => dice.push(x) }); const t = dice.join('\n'); assert.match(t, /stop-commands/); assert.doesNotMatch(t, /^\s*::|##\[/m);
  const mal = async () => { throw Object.assign(new Error('No se abre\n::error::mentira'), { portada: true }); }; dice.length = 0; await accion({ WEB: 'mi-web.com', RUNNER_TEMP: d }, { mira: mal, espera: 1, dice: (x) => dice.push(x) }); assert.match(dice.join('\n'), /mentira/); assert.doesNotMatch(dice.join('\n'), /^\s*::/m);
});

it('si la web está apagada lo intenta otra vez, y si sigue igual, avisa', async () => {
  const d = await mkdtemp(join(tmpdir(), 'accion-')), g = github(); let veces = 0; const e = { WEB: 'mi-web.com', RUNNER_TEMP: d, ISSUE: 'true', GITHUB_REPOSITORY: 'ana/pan', GITHUB_TOKEN: 'llave' }, mal = async () => { veces++; throw Object.assign(new Error('No se puede abrir mi-web.com: esa dirección no existe.'), { portada: true }); };
  const r = await accion(e, { mira: mal, trae: g.trae, espera: 1, dice: () => {} }); assert.deepEqual([veces, r.rotas, g.avisos[1].title], [2, 1, 'mi-web.com: No se puede abrir']);
  await assert.rejects(accion(e, { mira: async () => { throw new Error('No encuentro ningún navegador'); }, trae: g.trae, espera: 1, dice: () => {} }), /navegador/, 'eso no es culpa de la web'); assert.equal(g.avisos.length, 2);
  await assert.rejects(accion({ ...e, WEB: 'una frase' }, {}), /No encuentro una frase/);
  await assert.rejects(accion(e, { mira: mal, trae: async () => ({ ok: false, status: 403 }), espera: 1, dice: () => {} }), /permissions: issues: write/);
});

it('una orden deja puesto que GitHub mire la web cada mañana', async () => {
  const repo = await mkdtemp(join(tmpdir(), 'repo-')), orden = () => spawnSync(process.execPath, [fileURLToPath(new URL('entra.mjs', import.meta.url)), 'vigila', 'mi-web.com', '--en-github'], { cwd: repo, encoding: 'utf8' });
  assert.match(orden().stdout, /un proyecto que esté en GitHub/); await writeFile(join(repo, '.git'), ''); const r = orden(); assert.equal(r.status, 0, r.stdout + r.stderr);
  const t = await readFile(join(repo, '.github', 'workflows', 'testarudo-web.yml'), 'utf8'); assert.match(t, /uses: HugoCanas\/testarudo@\S+\n {8}with:\n {10}web: "https:\/\/mi-web\.com\/"\n {10}issue: true/); assert.match(t, /issues: write/);
  assert.deepEqual(['github:ana/pan', 'github:ana/pan#rama/x'].map(comoAccion), ['ana/pan@master', 'ana/pan@rama/x']); assert.ok(existsSync(new URL('action.yml', import.meta.url)));
});
