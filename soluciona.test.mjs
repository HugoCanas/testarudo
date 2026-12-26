// node --test soluciona.test.mjs
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { mkdir, mkdtemp, readFile, symlink, unlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { it } from 'node:test';
import { AJUSTES } from './ajustes.mjs';
import { soluciona, trozos } from './soluciona.mjs';

it('parte el parche en trozos y sabe de qué archivo es cada uno', () => {
  const p = 'diff --git a/src/a.js b/src/a.js\nindex 1..2 100644\n--- a/src/a.js\n+++ b/src/a.js\n@@ -1,2 +1,2 @@ function x\n uno\n-dos\n+tres\n@@ -9 +9,2 @@\n nueve\n+diez\ndiff --git a/n.js b/n.js\nnew file mode 100644\n--- /dev/null\n+++ b/n.js\n@@ -0,0 +1 @@\n+hola\n';
  assert.deepEqual(trozos(p), [{ archivo: 'src/a.js', nuevo: false, texto: ' uno\n-dos\n+tres' }, { archivo: 'src/a.js', nuevo: false, texto: ' nueve\n+diez' }, { archivo: 'n.js', nuevo: true, texto: '+hola' }]);
  assert.deepEqual(trozos(''), []);
});

it('hace el ejercicio en una copia, no se fía de lo que se rompe después de comprobarlo y explica cada cambio', async () => {
  const d = await mkdtemp(join(tmpdir(), 'testarudo-')), proyecto = join(d, 'proyecto'), modulos = join(proyecto, 'node_modules'), pon = (r, t) => writeFile(join(proyecto, r), t), destino = join(d, 'sale');
  await mkdir(join(proyecto, 'src'), { recursive: true });
  await symlink(AJUSTES.modulos, modulos, 'junction');
  await pon('package.json', '{"type":"module"}'); await pon('index.html', '<ul id="l"></ul><button id="m">Añadir</button>\n<script type="module" src="/src/main.js"></script>\n');
  await pon('src/main.js', "const l = document.getElementById('l');\ndocument.getElementById('m').onclick = () => { l.append(Object.assign(document.createElement('li'), { textContent: 'Uno' })); };\n");
  const examen = { nombre: 'proyecto', carpeta: proyecto, minutos: 20, ejercicios: [
    { titulo: 'Otro', enunciado: 'No toca', minutos: 5, puntos: 1, criterios: [{ que: 'Nada', puntos: 1 }] },
    { titulo: 'Vaciar la lista', enunciado: 'Añade un botón <Vaciar> que quite todos. Entonces sale «Lista vacía».', minutos: 15, puntos: 2, pista: 'Mira cómo se añaden', criterios: [{ que: 'Al pulsar Vaciar se van todos', puntos: 1.5 }, { que: 'Al abrir no sale «Lista vacía»', puntos: 0.5 }] },
    { titulo: 'Imposible', enunciado: 'No le sale', minutos: 5, puntos: 1, criterios: [{ que: 'Algo', puntos: 1 }] }] };
  const pulsa = (en) => ({ accion: 'pulsa', en }), MAIN = 'src/main.js', dichos = [];
  const rondas = [
    async (b, texto) => {
      dichos.push(texto);
      const dice = async (que, a) => (await b[que](a)).texto;
      assert.deepEqual(b.herramientas.map((h) => h.name), ['usar', 'busca', 'lee', 'cambia', 'deshaz', 'cumple']);
      await b.cambia({ archivo: 'index.html', viejo: '<script', nuevo: '<button id="v">Vaciar</button><p id="p"></p>\n<script' });
      await b.cambia({ archivo: MAIN, viejo: '', nuevo: '' }).catch(() => {});
      await b.cambia({ archivo: MAIN, viejo: "const l = document.getElementById('l');", nuevo: "const l = document.getElementById('l'), p = document.getElementById('p');\ndocument.getElementById('v').onclick = () => { l.replaceChildren(; p.textContent = 'Lista vacía'; };" });
      assert.match(await dice('usar', { pasos: [] }), /^NO SE CONSTRUYE LA WEB/);
      assert.match(await dice('cumple', { punto: 1, porque: 'Lo hace', pasada: 1 }), /^NO SE CONSTRUYE LA WEB/, 'no vale dar por hecho lo que no compila');
      await b.cambia({ archivo: MAIN, viejo: "document.getElementById('v').onclick = () => { l.replaceChildren(; p.textContent = 'Lista vacía'; };", nuevo: "document.getElementById('v').onclick = () => { l.replaceChildren(); p.textContent = 'Lista vacía'; };" });
      const usado = await dice('usar', { pasos: [pulsa('Añadir'), pulsa('Vaciar')] });
      assert.match(usado, /^Compila\.[^]*2\. Pulsa «Vaciar» → [^]*Lista vacía/); assert.doesNotMatch(usado, /Sin tocar/);
      assert.match(await dice('cumple', { punto: 1, porque: 'Se van', pasada: 1, paso: 1 }), /No sale el texto[^]*Te quedan: 1, 2/, 'si la prueba se queda corta lo sabe en el momento, no al acabar la ronda');
      assert.match(await dice('cumple', { punto: 1, porque: 'Se van', pasada: 1, paso: 2 }), /Te quedan: 2/);
      await dice('usar', { pasos: [] });
      assert.match(await dice('cumple', { punto: 2, porque: 'No sale', pasada: 2 }), /responde FIN/);
      await b.cambia({ archivo: MAIN, viejo: "p.textContent = 'Lista vacía'; };", nuevo: "p.textContent = 'Vacía'; };" }); // y lo estropea después de comprobarlo
      return { dice: 'FIN', medias: '', corte: '' };
    },
    async (b, texto) => {
      dichos.push(texto);
      await b.cambia({ archivo: MAIN, viejo: "p.textContent = 'Vacía'; };", nuevo: "p.textContent = 'Lista vacía'; };" });
      await b.usar({ pasos: [pulsa('Añadir'), pulsa('Vaciar')] });
      await b.cumple({ punto: 1, porque: 'Se van', pasada: 3, paso: 2 });
      return { dice: 'FIN', medias: '', corte: '' };
    }];
  let explicado = 0;
  const llena = (f, i = '') => (f.enum ? f.enum[0] : f.type === 'object' ? Object.fromEntries(Object.entries(f.properties).map(([k, v]) => [k, llena(v, i)])) : f.type === 'array' ? Array.from({ length: f.minItems ?? 1 }, () => llena(f.items, i)) : `Texto <de> la IA${i}`);
  const pide = async (t, fotos, forma) => {
    if (forma.properties.veredicto) { const prueba = t.split('Su prueba:')[1]; assert.equal(fotos.length, 1); return /dice que lo cumple: No sale/.test(t) || /Lista vacía/.test(prueba) ? { porque: 'Se ve', veredicto: 'demostrado' } : { porque: 'No sale el texto', veredicto: 'incompleto' }; }
    return llena(forma, explicado++ ? '' : ' con quitaTodoDeGolpe');
  };
  try {
    const nada = () => { assert.match(readFileSync(join(destino, 'index.html'), 'utf8'), /Resuelto: Vaciar la lista/, 'si se corta aquí, lo que ya estaba hecho se puede ver'); return { dice: '', medias: '', corte: '' }; };
    const { ejercicios: [e, otro], pagina } = await soluciona({ examen, numeros: [2, 3], destino, avisa: () => {}, trabaja: (_, __, texto, b) => (rondas.shift() ?? nada)(b, texto), pide });
    assert.equal(otro.estado, 'sin resolver');
    assert.match(dichos[0], /<Vaciar>[^]*Mira cómo se añaden[^]*1\. Al pulsar Vaciar se van todos[^]*src\/main\.js \(\d+\)/); assert.doesNotMatch(dichos[0], /No toca/);
    assert.match(dichos[1], /\+.*'Vacía'[^]*1\. .*No sale el texto/, 'a la segunda sabe lo que ya está hecho y lo que falta');
    assert.equal(rondas.length, 0); assert.equal(e.estado, 'resuelto'); assert.equal(e.numero, 2);
    assert.deepEqual(e.criterios.map((c) => [c.que, c.bien]), [['Al pulsar Vaciar se van todos', true], ['Al abrir no sale «Lista vacía»', true]]);
    assert.equal(explicado, 2, 'si nombra algo que no está en el código, se le vuelve a pedir');
    assert.match(await readFile(join(proyecto, MAIN), 'utf8'), /^const l = [^,]*;\n/, 'el proyecto sigue igual');
    execFileSync('git', ['apply', join(destino, 'ejercicio-2.patch')], { cwd: proyecto });
    assert.equal((await readFile(join(proyecto, MAIN), 'utf8')).replaceAll('\r\n', '\n'), await readFile(join(destino, 'taller', MAIN), 'utf8'), 'y el parche lo deja como la copia'); // git puede poner los saltos de línea de Windows
    const h = await readFile(pagina, 'utf8');
    assert.match(h, /&#60;Vaciar&#62;/); assert.match(h, /Texto &#60;de&#62; la IA/); assert.match(h, /<ins>[^]*replaceChildren/); assert.match(h, /src\/main\.js/); assert.doesNotMatch(h, /<Vaciar>|undefined|\[object/);
    for (const [, f] of h.matchAll(/(?:src|poster)="([^"]+)"/g)) assert.ok(existsSync(join(destino, f)), f);
  } finally { await unlink(modulos); }
});
