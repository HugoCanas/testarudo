// node --test otras.test.mjs
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { mkdir, mkdtemp, readFile, symlink, unlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { it } from 'node:test';
import { AJUSTES } from './ajustes.mjs';
import { arregla } from './arregla.mjs';
import { abre, web } from './manos-web.mjs';
import { cuaderno, web as manos } from './testarudo.mjs';

const P = (en) => ({ accion: 'pulsa', en });

it('el Arreglador dice qué más cambia en las demás pantallas, y no da por bueno lo que las estropea', async () => {
  const d = await mkdtemp(join(tmpdir(), 'testarudo-')), proyecto = join(d, 'proyecto'), modulos = join(proyecto, 'node_modules'), pon = async (r, t) => { await mkdir(join(proyecto, r, '..'), { recursive: true }); await writeFile(join(proyecto, r), t); };
  await pon('package.json', '{"type":"module"}');
  await pon('index.html', '<!doctype html><title>x</title><link rel="stylesheet" href="/src/estilo.css"><nav><button>Catálogo</button> <button>Carrito</button> <button>Azar</button></nav><main></main><script type="module" src="/src/main.js"></script>');
  await pon('src/estilo.css', '.fila{display:flex;gap:20px}\n.total{font-size:20px}\n');
  await pon('src/main.js', `const m = document.querySelector('main'), van = () => {
  const v = { Catálogo: '<h2>Catálogo</h2><p class="fila"><span>Zelda</span><b>19,99 €</b></p>', Carrito: '<h2>Carrito</h2><p class="total">Total: 0 €</p>', Azar: '<h2>Hoy toca</h2><p>' + Math.random().toString(36).slice(2) + '</p>' }[decodeURI(location.hash.slice(2))];
  m.innerHTML = v ?? '<h2>Inicio</h2>';
};
addEventListener('hashchange', van); van();
for (const b of document.querySelectorAll('nav button')) b.onclick = () => { location.hash = '/' + b.textContent; };
`);
  await symlink(AJUSTES.modulos, modulos, 'junction');
  try {
    // Lo que sabe Testarudo de una sesión: por dónde se llega a cada pantalla, por el camino más corto
    await web(proyecto, join(d, 'una')); const casa = await abre(join(d, 'una')), c = cuaderno(casa.donde);
    try { await c.usar({ pasos: [P('Carrito'), P('Catálogo'), P('Azar')] }); await c.usar({ pasos: [P('Catálogo')] }); await c.usar({ pasos: [P('Azar')] }); } finally { casa.cierra(); }
    const zonas = [...c.zonas].map(([z, { pasos }]) => ({ z: decodeURI(z), pasos }));
    assert.deepEqual(zonas, [{ z: '/', pasos: [] }, { z: '/#/Carrito', pasos: [P('Carrito')] }, { z: '/#/Catálogo', pasos: [P('Catálogo')] }, { z: '/#/Azar', pasos: [P('Azar')] }]);

    // Dos Hermes de mentira: el primero arregla el total y de paso pega el nombre al precio en otra pantalla; el segundo solo cambia su tamaño
    const cambia = (b, viejo, nuevo, archivo = 'src/main.js') => b.cambia({ archivo, viejo, nuevo }), dichos = [], avisos = [];
    const hermes = [async (b) => { await cambia(b, 'Total: 0 €', 'Total: 19,99 €'); await cambia(b, '.fila{display:flex;gap:20px}\n', '', 'src/estilo.css'); }, async (b) => { await cambia(b, 'Total: 0 €', 'Total: 19,99 €'); await cambia(b, 'gap:20px', 'gap:60px', 'src/estilo.css'); }];
    const { arreglos: [a] } = await arregla({ carpeta: proyecto, destino: join(d, 'sale'), zonas: [...c.zonas].map(([z, { pasos }]) => ({ z, pasos })), avisa: (t) => avisos.push(t),
      fallos: [{ numero: 2, titulo: 'El total no suma', esperado: 'El total es 19,99 €', obtenido: '0 €', pasos: [P('Carrito')] }],
      juez: async () => ({ veredicto: 'arreglado', porque: 'Ahora suma' }), encarga: async (b, _d, _n, texto) => { dichos.push(texto); await hermes.shift()(b); return { dice: 'Ya', corte: '' }; } });
    assert.match(avisos.join('\n'), /en otras pantallas: cambia 1 de 2, y salen pegados «Zelda19,99 €»\n {3}intento 1: rompe pruebas/, 'la que sale distinta cada vez no cuenta');
    assert.match(dichos[1], /en otra pantalla \(Pulsa «Catálogo»\) dejaba pegados textos que estaban separados: Zelda19,99 €/);
    assert.deepEqual([a.estado, a.intento, a.otras.miradas, a.otras.cambian.map(({ pasos, pega, fotos }) => [pasos, pega, fotos])], ['arreglado', 2, 2, [[['Pulsa «Catálogo»'], [], true]]]);
    const html = await readFile(join(d, 'sale', 'index.html'), 'utf8');
    assert.match(html, /También cambia algo en otra pantalla<\/h4>[^]*<h5>Pulsa «Catálogo»<\/h5>[^]*src="otra-2-1-antes\.png"[^]*src="otra-2-1-ahora\.png"/); assert.ok(existsSync(join(d, 'sale', 'otra-2-1-ahora.png')));
    assert.ok(manos.COSA.anima, 'en las webs se mira; en el móvil, no');
  } finally { await unlink(modulos); }
});
