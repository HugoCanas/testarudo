import assert from 'node:assert/strict';
import { mkdir, mkdtemp, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { enteroDe } from './doble.mjs';
import { inventadas, memoria, pantallasDe } from './memoria.mjs';

/** Contesta a cualquier pregunta con la forma que pide. */
const rellena = (f) => (f.type === 'object' ? Object.fromEntries(Object.entries(f.properties).map(([k, v]) => [k, rellena(v)])) : f.type === 'array' ? Array.from({ length: f.minItems ?? 1 }, () => rellena(f.items)) : f.enum?.[0] ?? 'Texto de prueba');

test('escribe la memoria de un trabajo en grupo con lo que hay en su código, y no enseña direcciones ni claves', async () => {
  const d = await mkdtemp(join(tmpdir(), 'memoria-')), raiz = join(d, 'grupo'), pon = async (f, x) => { await mkdir(dirname(join(raiz, f)), { recursive: true }); await writeFile(join(raiz, f), typeof x === 'string' ? x : JSON.stringify(x)); };
  const T = (n, ...a) => pon(`backend/src/Entity/${n}.php`, `<?php\n#[ORM\\Entity]\nclass ${n}\n{\n    #[ORM\\Id] #[ORM\\Column] private int $id;\n${a.map((x) => `    #[ORM\\ManyToOne] private ?${x} $${x.toLowerCase()};\n`).join('')}}\n`);
  await pon('README.md', '# El grupo\nUna tienda.'); await pon('docs/arquitectura.png', 'x'); await pon('docs/arquitectura-dark.png', 'x');
  await pon('web/package.json', { name: 'web', scripts: { dev: 'vite', build: 'vite build', test: 'vitest run' }, dependencies: { react: '19.1.0' } });
  await pon('web/index.html', '<!DOCTYPE html>'); await pon('web/src/api.ts', "export const API = 'https://secreto.example.com/api', CLAVE = 'AIzaSyA1234567890123456789012345678901';\n".repeat(6)); await pon('web/src/suma.test.ts', "it('suma', () => {});\n".repeat(9));
  await pon('backend/composer.json', { require: { php: '>=8.2', 'symfony/framework-bundle': '7.4.*' } });
  await T('Cliente'); await T('Pedido', 'Cliente'); await T('Linea', 'Pedido', 'Producto'); await T('Producto', 'Marca'); await T('Marca'); await T('Foto', 'Producto'); await T('Aviso', 'Cliente');
  await pon('backend/src/Controller/PedidoController.php', "<?php\n#[Route('/api/pedidos')]\nclass PedidoController\n{\n    #[Route('/{id}', methods: ['GET'])]\n    public function ver(int $id) { }\n}\n");
  assert.deepEqual([enteroDe(join(raiz, 'web')), enteroDe(raiz)], [raiz, raiz], 'con la app sola se encuentra el trabajo entero');
  await pon('backend/config/routes.yaml', 'api_login:\n    path: /api/login\n    methods: [POST]\n'); await pon('backend/config/packages/security.yaml', 'security:\n    firewalls:\n        login:\n            json_login: { check_path: /api/login, username_path: email }\n');
  const preguntas = [], pide = async (texto, fotos, forma) => { preguntas.push(texto); const r = rellena(forma); for (const x of Object.values(r.peticiones ?? {})) x.recibe = 'Ninguno.'; return r; };
  const { html, pdf, md } = await memoria({ carpeta: raiz, destino: join(d, 'sale'), pide, avisa() {} }), p = await readFile(html, 'utf8'), t = await readFile(md, 'utf8');
  for (const x of ['Servidor con Symfony', 'Web con React', '7.4', '19.1.0', 'composer install', 'npm run dev', 'cliente_id', '/api/pedidos/{id}', '<code>api.ts</code>', 'arquitectura.png']) assert.ok(p.includes(x), `falta «${x}» en la página`);
  assert.doesNotMatch(p, /arquitectura-dark|undefined|NaN|\[object/);
  // Cada tabla sale una vez explicada
  for (const x of ['cliente', 'pedido', 'linea', 'producto', 'marca', 'foto', 'aviso']) assert.equal(p.split(`<h4><code>${x}</code></h4>`).length, 2, x);
  assert.ok(p.match(/<svg/g).length >= 1, 'el dibujo');
  assert.equal((await readFile(pdf)).subarray(0, 5).toString(), '%PDF-');
  assert.match(t, /^# /m); assert.match(t, /\| `cliente_id` \|/); assert.match(t, /!\[[^\]]*\]\(base-de-datos-\d\.png\)/); assert.doesNotMatch(t, /<\w|undefined/);
  assert.doesNotMatch(preguntas.join('\n') + p + t, /secreto\.example|AIzaSy/);
  // Sabe en qué está escrito cada parte, y las rutas que atiende la seguridad de Symfony las explica con su configuración delante
  assert.ok(preguntas.some((x) => x.includes('Web con React, escrito en TypeScript')));
  assert.ok(preguntas.some((x) => x.includes('/api/login') && x.includes('json_login')) && p.includes('/api/login'));
  assert.doesNotMatch(t, /\| Ninguno/, 'si no recibe nada, el hueco se queda vacío');
  // Al pedirla otra vez solo pregunta por lo que ha cambiado, y por el resumen
  const otra = async () => { preguntas.length = 0; await memoria({ carpeta: raiz, destino: join(d, 'sale'), recuerda: join(d, 'sabe.jsonl'), pide, avisa() {} }); return preguntas.length; };
  const primera = await otra(); assert.ok(primera > 5); assert.equal(await otra(), 0);
  await pon('backend/src/Controller/PedidoController.php', "<?php\n#[Route('/api/compras')]\nclass PedidoController\n{\n    #[Route('/{id}', methods: ['GET'])]\n    public function ver(int $id) { }\n}\n");
  const cambian = await otra(); assert.ok(cambian > 0 && cambian < 4, `ha hecho ${cambian} preguntas de ${primera}`);
});

test('se da cuenta de los nombres que la IA se inventa', () => {
  assert.deepEqual(inventadas('Usa `PedidoPresenter` y guarda en localStorage lo de cestaService, con id_pedido y nada_raro.', 'class PedidoPresenter { cestaService; } id_pedido'), ['localStorage', 'nada_raro']);
  assert.deepEqual(inventadas('Pide a la API los pedidos del cliente (JSON) y dice OK.', ''), []);
});

test('las fotos de las pantallas salen de lo último que ha usado el programa, y de lo de antes solo lo que falte', async () => {
  const d = await mkdtemp(join(tmpdir(), 'memoria-')), pon = async (f, x) => { await mkdir(dirname(join(d, f)), { recursive: true }); await writeFile(join(d, f), JSON.stringify(x)); };
  assert.deepEqual(await pantallasDe('C:\\app', d), []);
  await pon('sesiones/app-2026-12-24-04-38/sesion.json', { carpeta: 'C:\\app', acaba: '2026-12-24', fallos: [], zonas: [{ z: '/tienda | form Buscar' }, { z: '/tienda' }, { z: '/producto/4' }, { z: '/mapa' }] });
  await pon('manuales/app-2026-12-24-10-20/manual.json', { carpeta: 'C:\\app', apartados: [{ ruta: '/producto/9', foto: '1-final.jpg', escenas: [{ ruta: '/tienda', foto: '1-1.jpg' }] }, { ruta: '/producto/3', foto: '2-final.jpg', escenas: [] }] });
  await pon('manuales/otra-2026-12-24-11-20/manual.json', { carpeta: 'C:\\otra', apartados: [{ ruta: '/x', foto: '1-final.jpg', escenas: [] }] }); await pon('manuales/app-2026-12-24-11-30/a-medias.json', {});
  const mira = async () => (await pantallasDe('C:\\app', d)).map(({ ruta, de }) => `${ruta} ${de.slice(d.length + 1).replaceAll('\\', '/')}`), M = 'manuales/app-2026-12-24-10-20';
  assert.deepEqual(await mira(), [`/tienda ${M}/1-1.jpg`, `/producto/{id} ${M}/1-final.jpg`, '/mapa sesiones/app-2026-12-24-04-38/zona-4.jpg']);
  await pon('sesiones/app-2026-12-24-12-00/sesion.json', { carpeta: 'C:\\app', acaba: '2026-12-25', fallos: [], zonas: [{ z: '/tienda' }] });
  assert.deepEqual(await mira(), ['/tienda sesiones/app-2026-12-24-12-00/zona-1.jpg', `/producto/{id} ${M}/1-final.jpg`]);
});
