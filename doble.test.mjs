// node --test doble.test.mjs
import assert from 'node:assert/strict';
import { mkdir, mkdtemp, readFile, symlink, unlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { it } from 'node:test';
import { codigo } from './codigo.mjs';
import { comprobador, hazDoble } from './doble.mjs';
import { pasada, prepara, sirve } from './manos-web.mjs';
import { motor } from './motor.mjs';

const DOBLE = {
  bases: ['https://tienda.example/api', 'http://192.168.1.5:8000/api'], usuarios: 'clientes', entra: { usuario: 'ana@x.es', clave: '1234' },
  datos: `{ clientes: [{ id: 1, nombre: 'Ana', email: 'ana@x.es', clave: '1234' }], productos: [{ id: 1, nombre: 'Mando', foto: 'https://tienda.example/fotos/mando.png', stock: 2 }, { id: 2, nombre: 'Consola «Año 5»', foto: null, stock: 0 }, { id: 3, nombre: 'Volante', foto: 'https://tienda.example/fotos/3.png' }, { id: 4, nombre: 'Consola «Año 5»', foto: 'https://otra.example/4.png' }], pedidos: [] }`,
  grupos: [
    { nombre: 'productos', codigo: `({ datos }) => ({ 'GET /productos': ({ query }) => datos.productos.filter((p) => p.nombre.toLowerCase().includes((query.q ?? '').toLowerCase())), 'GET /productos/{id}': ({ params }) => datos.productos.find((p) => p.id === Number(params.id)) ?? { responde: 404, json: { mensaje: 'No existe' } }, 'GET /productos/nuevos': () => ['nuevo'] })` },
    { nombre: 'clientes', codigo: `({ datos, token, responde, id }) => ({ 'POST /login': ({ body }) => { const u = datos.clientes.find((c) => c.email === body.email && c.clave === body.clave); return u ? { token: token(u) } : responde(401, { mensaje: 'Mal' }); }, 'GET /yo': ({ yo }) => yo ?? responde(401, {}), 'POST /pedidos': ({ yo, body }) => { const p = { id: id(datos.pedidos), de: yo.id, ...body }; datos.pedidos.push(p); return responde(201, p); }, 'GET /pedidos': () => datos.pedidos, 'DELETE /pedidos/{id}': ({ params }) => { datos.pedidos = datos.pedidos.filter((p) => p.id !== Number(params.id)); }, 'POST /yo/foto': ({ body }) => ({ foto: body.imagen.url }), 'GET /rompe': () => null.nada })` },
  ],
};

it('contesta como el servidor de la app, con datos propios para cada navegador, y la app compilada le llama a él', async () => {
  const d = await mkdtemp(join(tmpdir(), 'testarudo-')); await mkdir(join(d, 'web', 'assets'), { recursive: true }); await mkdir(join(d, 'publico', 'fotos'), { recursive: true });
  await writeFile(join(d, 'web', 'index.html'), '<script src="/app.js"></script>'); await writeFile(join(d, 'web', 'app.js'), 'const API = "https://tienda.example/api", LAN = "http://192.168.1.5:8000/api";'); await writeFile(join(d, 'web', 'assets', 'logo.png'), 'LOGO');
  await writeFile(join(d, 'publico', 'fotos', 'mando.png'), 'MANDO'); await writeFile(join(d, 'secreto.png'), 'SECRETO'); await mkdir(join(d, 'fixtures', 'imagenes'), { recursive: true }); await writeFile(join(d, 'fixtures', 'imagenes', 'ConsolaAño5.jpg'), 'CONSOLA'); await writeFile(join(d, 'fixtures', 'imagenes', 'VOLANTE.png'), 'VOLANTE');
  const s = await sirve(join(d, 'web'), { doble: { ...DOBLE, publico: join(d, 'publico') } }), aqui = `http://127.0.0.1:${s.address().port}`;
  const pide = async (metodo, ruta, cuerpo, cabeceras = {}) => { const r = await fetch(`${aqui}/api${ruta}`, { method: metodo, headers: { ...(cuerpo && { 'content-type': 'application/json' }), ...cabeceras }, body: cuerpo && JSON.stringify(cuerpo) }), t = await r.text(); return [r.status, t && JSON.parse(t)]; };
  const texto = async (ruta) => (await fetch(aqui + ruta)).text();
  try {
    // La app
    assert.equal(await texto('/app.js'), `const API = "${aqui}/api", LAN = "${aqui}/api";`);
    assert.match(await texto('/pedidos/3'), /app\.js/); assert.equal(await texto('/assets/logo.png'), 'LOGO');
    // Lo que contesta
    assert.deepEqual(await pide('GET', '/productos?q=MAN'), [200, [{ id: 1, nombre: 'Mando', foto: `${aqui}/fotos/mando.png`, stock: 2 }]]);
    assert.deepEqual(await pide('GET', '/productos/nuevos'), [200, ['nuevo']], 'la ruta fija gana a la que lleva un número');
    assert.deepEqual(await pide('GET', '/productos/9'), [404, { mensaje: 'No existe' }]);
    assert.equal((await pide('GET', '/nada'))[0], 404); assert.equal((await pide('PUT', '/pedidos'))[0], 405); assert.equal((await pide('GET', '/rompe'))[0], 500);
    // La sesión
    assert.equal((await pide('POST', '/login', { email: 'ana@x.es', clave: 'otra' }))[0], 401); assert.equal((await pide('GET', '/yo'))[0], 401);
    const { token } = (await pide('POST', '/login', { email: 'ana@x.es', clave: '1234' }))[1], conSesion = { authorization: `Bearer ${token}` };
    assert.equal((await pide('GET', '/yo', undefined, conSesion))[1].nombre, 'Ana');
    // Se acuerda de lo que se hace, y cada navegador de Testarudo empieza de cero
    assert.deepEqual(await pide('POST', '/pedidos', { producto: 2 }, { ...conSesion, 'x-pasada': 'una' }), [201, { id: 1, de: 1, producto: 2 }]);
    assert.equal((await pide('GET', '/pedidos', undefined, { 'x-pasada': 'una' }))[1].length, 1); assert.equal((await pide('GET', '/pedidos', undefined, { 'x-pasada': 'otra' }))[1].length, 0);
    assert.deepEqual(await pide('DELETE', '/pedidos/1', undefined, { 'x-pasada': 'una' }), [204, '']); assert.equal((await pide('GET', '/pedidos', undefined, { 'x-pasada': 'una' }))[1].length, 0);
    // Las fotos: la que se sube, la del servidor si está en este PC, y si no un dibujo
    const f = new FormData(); f.append('imagen', new Blob(['FOTO'], { type: 'image/png' }), 'yo.png');
    const { foto } = await (await fetch(`${aqui}/api/yo/foto`, { method: 'POST', body: f, headers: conSesion })).json();
    assert.equal(await (await fetch(foto)).text(), 'FOTO');
    assert.equal(await texto('/fotos/mando.png'), 'MANDO'); assert.match(await texto('/fotos/no-esta.jpg'), /<svg.*no esta/); assert.doesNotMatch(await texto('/..%2fsecreto.png'), /SECRETO/);
    // Si el servidor no la tiene y en su proyecto hay una que se llama como el producto, esa
    const suya = async (id) => (await pide('GET', `/productos/${id}`))[1].foto;
    assert.deepEqual([await suya(2), await suya(3), await suya(4)], [`${aqui}/_fotos/consolaano5.jpg`, `${aqui}/_fotos/volante.png`, 'https://otra.example/4.png']);
    assert.equal(await texto('/_fotos/consolaano5.jpg'), 'CONSOLA'); assert.equal((await pide('GET', '/productos?q=consola'))[1].length, 2);
    // Con «ionic serve» la app está en otro puerto
    const pre = await fetch(`${aqui}/api/yo`, { method: 'OPTIONS', headers: { origin: 'http://localhost:8100', 'access-control-request-headers': 'authorization,x-lat' } });
    assert.deepEqual([pre.status, pre.headers.get('access-control-allow-origin'), pre.headers.get('access-control-allow-headers')], [204, 'http://localhost:8100', 'authorization,x-lat']);
    assert.equal((await fetch(`${aqui}/api/productos`, { headers: { origin: 'https://otra.example' } })).headers.get('access-control-allow-origin'), null);
  } finally { s.close(); s.closeAllConnections(); }
});

it('admite el código como lo escriba la IA, y solo guarda los datos de los últimos navegadores', () => {
  const m = motor({ bases: ['https://x.example'], datos: '{ cosas: [{ id: 1, dia: hace(1) }] } // fin', grupos: [{ codigo: "({ datos, hace }) => ({ 'GET /cosas': () => datos.cosas, 'POST /cosas': () => { datos.cosas.push({ id: 2, dia: hace(0) }); } }) // ya está" }] });
  const pide = (quien, metodo) => m.contesta(quien, metodo, new URL('https://x.example/cosas'), {}, {});
  pide('uno', 'POST'); assert.equal(pide('uno', 'GET').json.length, 2);
  for (let i = 0; i < 20; i++) pide(`otro${i}`, 'GET');
  assert.equal(pide('uno', 'GET').json.length, 1, 'el más viejo se olvida: Testarudo abre cientos');
  assert.match(motor({ bases: ['https://x.example'], datos: '{ cosas: [] }', grupos: [{ codigo: "({ datos }) => {\n  const una = () => datos.cosas[0].id;\n  return { 'GET /cosas': () => una() };\n}" }] }).contesta('', 'GET', new URL('https://x.example/cosas'), {}, {}).error, /reading 'id'\), en «const una = \(\) => datos\.cosas\[0\]\.id;»/, 'dice la línea que se ha roto, para poder corregirla');
  const { json } = motor({ bases: ['https://x.example'], datos: '{ cosas: [{ id: 7 }] }', grupos: [{ codigo: "({ datos, id }) => ({ 'GET /ids': () => [id(datos.cosas), id('cosas'), id('lineas'), id('lineas')] })" }] }).contesta('', 'GET', new URL('https://x.example/ids'), {}, {});
  assert.deepEqual([json[0], json[1]], [8, 8]); assert.equal(new Set(json).size, 3, 'de algo que no tiene lista propia, cada vez uno nuevo');
});

it('si se adelanta el reloj también pasa el tiempo para el servidor, y lo que había guardado sigue siendo del día que era', () => {
  const m = motor({ bases: ['https://x.example'], datos: '{ alquileres: [{ id: 1, hasta: hace(-2) }] }', grupos: [{ codigo: "({ datos, ahora }) => ({ 'GET /quedan': () => [Math.round((new Date(datos.alquileres[0].hasta) - new Date()) / 864e5), Math.round((Date.now() - Date.parse(ahora())) / 1000), new Date(0).getFullYear(), new Date() instanceof Date] })" }] });
  const quedan = (cabeceras = {}) => [...m.contesta('', 'GET', new URL('https://x.example/quedan'), cabeceras, {}).json];
  assert.deepEqual(quedan({ 'x-adelanto': `${3 * 864e5}` }), [-1, 0, 1970, true], 'también si se adelanta antes de pedirle nada');
  assert.deepEqual(quedan(), [2, 0, 1970, true]);
  m.adelanta(864e5); assert.deepEqual(quedan(), [1, 0, 1970, true], 'en el móvil lo dicen las manos');
});

it('si no hay página que devolver, lo que no es suyo no existe, y sigue contestando', async () => {
  const s = await sirve(await mkdtemp(join(tmpdir(), 'testarudo-')), { doble: DOBLE }), aqui = `http://127.0.0.1:${s.address().port}`;
  try { assert.equal((await fetch(`${aqui}/otra/cosa`)).status, 404); assert.equal((await fetch(`${aqui}/api/productos`)).status, 200); } finally { s.close(); s.closeAllConnections(); }
});

it('cuando algo no va bien tiene que dar un error de verdad: lo que no existe, y lo de alguien sin haber entrado', async () => {
  const d = await mkdtemp(join(tmpdir(), 'testarudo-')); await mkdir(join(d, 'app', 'src'), { recursive: true });
  await writeFile(join(d, 'app', 'src', 'api.ts'), "const API = 'https://tienda.example/api';\nexport const pedidos = () => fetch(`${API}/pedidos`), pedido = (id: number) => fetch(`${API}/pedidos/${id}`);\n");
  const con = (error) => `({ datos, responde }) => ({ 'GET /pedidos': ({ yo }) => yo ? datos.pedidos.filter((p) => p.usuario_id === yo.id) : ${error(401)}, 'GET /pedidos/{id}': ({ params, yo }) => datos.pedidos.find((p) => p.id === Number(params.id) && p.usuario_id === yo?.id) ?? ${error(404)} })`, dichas = [];
  const respuestas = [
    { bases: ['https://tienda.example/api'], llamadas: ['/pedidos', '/pedidos/{id}'].map((ruta) => ({ metodo: 'GET', ruta, manda: '', tipo: 'unknown', archivo: 'src/api.ts', grupo: 'pedidos' })) },
    "({ usuarios: [{ id: 5, nombre: 'Ana', clave: '1' }], pedidos: [{ id: 1, total: 9 }] })", { usuarios: 'usuarios', usuario: 'Ana', clave: '1', ve: { usuarios: 'solo su dueño', pedidos: 'solo su dueño' } },
    con((n) => `({ _codigo: ${n}, _datos: { mensaje: 'No' } })`), { ejemplos: [{ llamada: 'GET /pedidos', ruta: '/pedidos', cuerpo: '' }, { llamada: 'GET /pedidos/{id}', ruta: '/pedidos/1', cuerpo: '' }] },
    con((n) => `responde(${n}, 'No')`), con((n) => `responde(${n}, { mensaje: 'No' })`),
  ];
  const doble = await hazDoble({ carpeta: join(d, 'app'), destino: join(d, 'sale'), avisa: () => {}, pide: async (texto) => { dichas.push(texto); return respuestas.shift(); } });
  assert.equal(respuestas.length, 0); assert.deepEqual(doble.dudas, []);
  assert.match(dichas[5], /GET \/pedidos sin haber entrado contesta 200 \{"_codigo":401/); assert.match(dichas[5], /GET \/pedidos\/\{id\} con un número que no existe contesta 200 \{"_codigo":404/); assert.match(dichas[6], /GET \/pedidos\/\{id\} con un número que no existe contesta 404 "No"/);
});

it('lee lo que comparten los controladores aunque la IA no lo elija, y comprueba que cada usuario ve solo lo suyo', async () => {
  const d = await mkdtemp(join(tmpdir(), 'testarudo-')), pon = async (r, t) => { await mkdir(join(d, r, '..'), { recursive: true }); await writeFile(join(d, r), t); };
  await pon('app/src/api.ts', "const API = 'https://tienda.example/api';\nexport const pedidos = () => fetch(`${API}/pedidos`), productos = () => fetch(`${API}/productos`);\n");
  for (const c of ['Pedido', 'Producto']) await pon(`servidor/src/Controller/${c}Controller.php`, `<?php use App\\Service\\RespuestaApi; use App\\Entity\\${c}; class ${c}Controller {}`);
  await pon('servidor/src/Service/RespuestaApi.php', "<?php class RespuestaApi { /* ['error' => true, 'codigo' => $codigo] */ }"); await pon('servidor/src/Service/Correo.php', '<?php class Correo { /* no lo usa nadie */ }'); await pon('servidor/src/Entity/Pedido.php', '<?php class Pedido {}');
  const dichas = [], todos = "({ datos, responde }) => ({ 'GET /pedidos': ({ yo }) => yo ? datos.pedidos : responde(401, {}) })", ejemplo = (r) => ({ ejemplos: [{ llamada: `GET /${r}`, ruta: `/${r}`, cuerpo: '' }] });
  const respuestas = [
    { bases: ['https://tienda.example/api'], llamadas: ['pedidos', 'productos'].map((r) => ({ metodo: 'GET', ruta: `/${r}`, manda: '', tipo: 'unknown', archivo: 'src/api.ts', grupo: r })) },
    { ejemplos: [], tablas: ['src/Entity/Pedido.php'], comunes: [], grupos: { pedidos: ['src/Controller/PedidoController.php'], productos: ['src/Controller/ProductoController.php'] } },
    "({ usuarios: [{ id: 5, nombre: 'Ana', clave: '1' }], pedidos: [{ id: 1, total: 9 }], productos: [{ id: 1, nombre: 'Mando' }] })",
    { usuarios: 'usuarios', usuario: 'Ana', clave: '1', ve: { usuarios: 'solo su dueño', pedidos: 'solo su dueño', productos: 'cualquiera' } },
    todos, ejemplo('pedidos'), todos.replace('datos.pedidos', 'datos.pedidos.filter((p) => p.usuario_id === yo.id)'),
    "({ datos }) => ({ 'GET /productos': () => datos.productos })", ejemplo('productos'),
  ];
  const doble = await hazDoble({ carpeta: join(d, 'app'), servidor: join(d, 'servidor'), destino: join(d, 'sale'), avisa: () => {}, pide: async (texto) => { dichas.push(texto); return respuestas.shift(); } });
  assert.equal(respuestas.length, 0); assert.deepEqual(doble.dudas, []);
  assert.match(dichas[4], /class RespuestaApi/); assert.doesNotMatch(dichas[4], /class Correo/); assert.match(dichas[4], /"usuario_id": ?5/, 'los datos de prueba son del primer usuario');
  assert.match(dichas[6], /GET \/pedidos: a otro usuario le enseña lo mismo/); assert.equal(dichas.length, 9, 'los productos son de todos');
});

it('lo hace leyendo el código, y si lo que contesta no encaja con los tipos de la app se corrige', async () => {
  const d = await mkdtemp(join(tmpdir(), 'testarudo-')), app = join(d, 'tienda'), modulos = join(app, 'node_modules'), pon = async (r, t) => { await mkdir(join(app, r, '..'), { recursive: true }); await writeFile(join(app, r), t); };
  await pon('src/models/producto.ts', 'export type Tipo = "juego" | "consola";\nexport interface Producto { readonly id: number; tipo: Tipo; precio: number; foto?: string | null }\nexport interface Pagina<T> { datos: T[]; total: number }\n');
  await pon('src/services/api.ts', "import type { Pagina, Producto } from '../models/producto';\nconst API = 'https://tienda.example/api';\nexport const lista = (): Promise<Pagina<Producto>> => fetch(`${API}/productos`).then((r) => r.json());\nexport const crea = (p: Producto): Promise<Producto> => fetch(`${API}/productos`, { method: 'POST', body: JSON.stringify(p) }).then((r) => r.json());\n");
  await symlink('D:\\IA\\tareas\\reparto\\node_modules', modulos, 'junction');
  const dichas = [], lee = "'GET /productos': () => ({ datos: datos.productos, total: datos.productos.length })", crea = "'POST /productos': ({ body }) => { const p = { id: id(datos.productos), ...body }; datos.productos.push(p); return responde(201, p); }";
  const respuestas = [
    { bases: ['https://tienda.example/api', 'https://inventada.example/api'], llamadas: [{ metodo: 'GET', ruta: 'https://tienda.example/api/productos?q=x', manda: '', tipo: 'Pagina<Producto>', archivo: 'src/services/api.ts', grupo: 'Productos' }, { metodo: 'POST', ruta: '/productos', manda: 'tipo, precio', tipo: 'Producto', archivo: 'src/services/api.ts', grupo: 'productos' }] },
    'Aquí va:\n```js\n({ usuarios: [{ id: 1, nombre: "Ana", clave: "1234" }], productos: [{ id: 1, tipo: "juego", precio: 20, creado: hace(3) }] })\n```',
    { usuarios: 'usuarios', usuario: 'Ana', clave: '1234', ve: { usuarios: 'cualquiera', productos: 'cualquiera' } },
    `({ datos, id, responde }) => ({ ${lee.replace('datos.productos,', "datos.productos.map((p) => ({ ...p, precio: String(p.precio) })),")} })`, // el precio sale en texto y falta una petición
    { ejemplos: [{ llamada: 'GET /productos', ruta: '/api/productos', cuerpo: '' }, { llamada: 'POST /productos', ruta: 'https://tienda.example/api/productos', cuerpo: '{"tipo":"consola","precio":300}' }] },
    `({ datos, id, responde }) => ({ ${lee.replace('datos.productos,', "datos.productos.map((p) => ({ ...p, precio: String(p.precio) })),")}, ${crea} })`,
    `export default ({ datos, id, responde }) => ({ ${lee}, ${crea} });`,
  ];
  const pide = async (texto, _fotos, forma) => { dichas.push(texto); const r = respuestas.shift(); assert.equal(typeof r === 'string', !forma, texto.slice(0, 80)); return r; };
  try {
    const doble = await hazDoble({ carpeta: app, destino: join(d, 'sale'), avisa: () => {}, pide });
    assert.equal(respuestas.length, 0); assert.deepEqual(doble.dudas, []);
    assert.deepEqual(doble.bases, ['https://tienda.example/api'], 'solo vale la dirección que está escrita en el código');
    assert.match(dichas[5], /falta POST \/productos/); assert.match(dichas[6], /GET \/productos: lo que contesta no es Pagina<Producto>.*'string' is not assignable to type 'number'/s);
    const guardado = JSON.parse(await readFile(join(d, 'sale', 'doble.json'), 'utf8')), m = motor(guardado), pide2 = (metodo, body) => m.contesta('', metodo, new URL('https://tienda.example/api/productos'), {}, body);
    assert.equal(pide2('POST', { tipo: 'consola', precio: 5 }).json.id, 2); assert.equal(pide2('GET').json.total, 2); assert.deepEqual(guardado.entra, { usuario: 'Ana', clave: '1234' });
  } finally { await unlink(modulos); }
});

it('también lee las apps de Android: la interfaz de Retrofit, quien la usa, los modelos y la dirección que hay en Gradle', async () => {
  const d = await mkdtemp(join(tmpdir(), 'testarudo-')), app = join(d, 'grupo', 'android'), JAVA = 'app/src/main/java/com/x', pon = async (r, t) => { await mkdir(join(app, r, '..'), { recursive: true }); await writeFile(join(app, r), t); };
  await pon('app/build.gradle.kts', 'android { buildTypes { debug { buildConfigField("String", "API_URL", "\\"http://10.0.2.2:8000/api/\\"") } } }\n');
  await pon(`${JAVA}/datos/TiendaApi.java`, 'import retrofit2.http.*;\npublic interface TiendaApi { @GET("productos/{id}") Call<String> producto(@Path("id") int id); @POST("pedidos") Call<String> crea(@Body String cuerpo); }\n');
  await pon(`${JAVA}/datos/Repositorio.java`, 'class Repositorio { TiendaApi api; void crea(int id) { api.crea("{\\"producto_id\\":" + id + "}"); } }\n');
  await pon(`${JAVA}/modelos/Producto.java`, 'class Producto { Producto(JSONObject json) { nombre = json.optString("nombre"); } }\n'); await pon(`${JAVA}/Pantalla.java`, 'class Pantalla { /* no llama a nadie */ }\n');
  const dichas = [], respuestas = [{ bases: ['http://10.0.2.2:8000/api/'], llamadas: [{ metodo: 'GET', ruta: 'productos/{id}', manda: '', tipo: 'Producto', archivo: `${JAVA}/datos/TiendaApi.java`, grupo: 'tienda' }, { metodo: 'POST', ruta: 'pedidos', manda: 'producto_id', tipo: 'unknown', archivo: `${JAVA}/datos/TiendaApi.java`, grupo: 'tienda' }] },
    '({ usuarios: [{ id: 1, nombre: "Ana" }], productos: [{ id: 1, nombre: "Mando" }], pedidos: [] })', { usuarios: 'usuarios', usuario: 'Ana', clave: '1234', ve: { usuarios: 'cualquiera', productos: 'cualquiera', pedidos: 'cualquiera' } },
    "({ datos, responde }) => ({ 'GET /productos/{id}': ({ params }) => datos.productos.find((p) => p.id === Number(params.id)) ?? responde(404, {}), 'POST /pedidos': ({ body }) => { datos.pedidos.push(body); return body; } })",
    { ejemplos: [{ llamada: 'GET /productos/{id}', ruta: '/productos/1', cuerpo: '' }, { llamada: 'POST /pedidos', ruta: '/pedidos', cuerpo: '{"producto_id":1}' }] }];
  const doble = await hazDoble({ carpeta: app, destino: join(d, 'sale'), avisa: () => {}, pide: async (texto) => { dichas.push(texto); return respuestas.shift(); } });
  assert.deepEqual([doble.nombre, doble.bases, doble.dudas, doble.grupos[0].llamadas.map((l) => l.clave)], ['grupo-android', ['http://10.0.2.2:8000/api'], [], ['GET /productos/{id}', 'POST /pedidos']]);
  assert.match(dichas[0], /API_URL[^]*interface TiendaApi[^]*class Repositorio/); assert.doesNotMatch(dichas[0], /class Pantalla/);
  assert.match(dichas[1], /optString\("nombre"\)/, 'los campos que lee la app están en sus modelos'); assert.match(dichas[3], /interface TiendaApi[^]*producto_id/, 'lo que se manda lo arma quien usa la interfaz');
});

it('si contesta vacío lo dice una vez, sin quejarse de cómo está escrita la comprobación', async () => {
  const d = await mkdtemp(join(tmpdir(), 'testarudo-')); await mkdir(join(d, 'src')); await writeFile(join(d, 'src', 'pedido.ts'), 'export interface Pedido { id: number }\n'); await symlink('D:\\IA\\tareas\\reparto\\node_modules', join(d, 'node_modules'), 'junction');
  try { assert.deepEqual(await comprobador(codigo(d))([[{ clave: 'POST /pedidos', tipo: 'Pedido' }, null]]), ["POST /pedidos: lo que contesta no es Pedido. Type 'null' is not assignable to type 'Pedido'."]); } finally { await unlink(join(d, 'node_modules')); }
});

it('si falla dos veces por lo mismo, puede que lo mal escrito sea el ejemplo: lo rehace', async () => {
  const d = await mkdtemp(join(tmpdir(), 'testarudo-')); await mkdir(join(d, 'app')); await writeFile(join(d, 'app', 'api.js'), "const API = 'https://fotos.example/api'; export const sube = (f) => { const d = new FormData(); d.append('imagen', f); return fetch(`${API}/foto`, { method: 'POST', body: d }); };\n");
  const dichas = [], codigo = "({ responde }) => ({ 'POST /foto': ({ body }) => body.imagen ? { foto: body.imagen.url } : responde(422, { mensaje: 'No se ha enviado ninguna imagen' }) })", ejemplo = (cuerpo) => ({ ejemplos: [{ llamada: 'POST /foto', ruta: '/foto', cuerpo }] });
  const respuestas = [{ bases: ['https://fotos.example/api'], llamadas: [{ metodo: 'POST', ruta: '/foto', manda: 'imagen', tipo: 'unknown', archivo: 'api.js', grupo: 'fotos' }] }, '({ usuarios: [{ id: 1 }] })', { usuarios: 'usuarios', usuario: 'a', clave: 'b', ve: { usuarios: 'cualquiera' } },
    codigo, ejemplo('{"url":"https://x/1.jpg"}'), codigo, ejemplo('{"imagen":{"url":"https://x/1.jpg"}}'), codigo];
  const doble = await hazDoble({ carpeta: join(d, 'app'), destino: join(d, 'sale'), avisa: () => {}, pide: async (texto) => { dichas.push(texto); return respuestas.shift(); } });
  assert.deepEqual(doble.dudas, []); assert.match(dichas[6], /No valían[^]*POST \/foto con \{"url"[^]*No se ha enviado ninguna imagen/); assert.equal(dichas.length, 7, 'con el ejemplo bueno el código ya estaba bien');
});

it('si el servidor de verdad contesta algo que la app no espera, no lo corrige: lo respeta y lo apunta', async () => {
  const d = await mkdtemp(join(tmpdir(), 'testarudo-')), modulos = join(d, 'app', 'node_modules'), pon = async (r, t) => { await mkdir(join(d, r, '..'), { recursive: true }); await writeFile(join(d, r), t); };
  await pon('app/package.json', '{"name":"avisos-de-prueba"}');
  await pon('app/src/models/aviso.ts', 'export interface Aviso { id: number; paso: number }\n');
  await pon('app/src/api.ts', "import type { Aviso } from './models/aviso';\nconst API = 'https://taller.example/api';\nexport const avisos = (): Promise<Aviso[]> => fetch(`${API}/avisos`).then((r) => r.json());\n");
  await pon('servidor/src/AvisoController.php', "<?php\nclass AvisoController {\n  // …\n    'paso' => $cancelado ? null : $n, // null si está cancelado\n}\n");
  await symlink('D:\\IA\\tareas\\reparto\\node_modules', modulos, 'junction');
  const dichas = [], codigo = "({ datos }) => ({ 'GET /avisos': () => datos.avisos })", que = 'La app espera un número en «paso», pero el servidor manda null si está cancelado', linea = "'paso' => $cancelado ? null : $n,", choca = (linea, entonces = 'falla igual') => ({ quejas: [{ numero: 1, linea, manda: 'null', entonces, que }] });
  const respuestas = [
    { bases: ['https://taller.example/api'], llamadas: [{ metodo: 'GET', ruta: '/avisos', manda: '', tipo: 'Aviso[]', archivo: 'src/api.ts', grupo: 'avisos' }] },
    { ejemplos: [], tablas: [], comunes: [], grupos: { avisos: ['src/AvisoController.php'] } },
    '({ usuarios: [{ id: 1 }], avisos: [{ id: 1, paso: null }] })', { usuarios: 'usuarios', usuario: 'a', clave: 'b', ve: { usuarios: 'cualquiera', avisos: 'cualquiera' } },
    codigo, { ejemplos: [{ llamada: 'GET /avisos', ruta: '/avisos', cuerpo: '' }] }, choca(linea, 'a la app le vale'),
    codigo, choca("return ['paso' => null]; // inventada"),
    codigo, choca(linea),
  ];
  try {
    const doble = await hazDoble({ carpeta: join(d, 'app'), servidor: join(d, 'servidor'), destino: join(d, 'sale'), avisa: () => {}, pide: async (texto) => { dichas.push(texto); return respuestas.shift(); } });
    const hoja = await readFile(join(d, 'sale', 'index.html'), 'utf8'), api = JSON.parse(await readFile(join(d, 'sale', 'openapi.json'), 'utf8'));
    assert.deepEqual([api.info.title, Object.keys(api.paths), Object.keys(api.paths['/avisos'].get.responses)], ['avisos-de-prueba', ['/avisos'], ['200']]); assert.equal(api.paths['/avisos'].get.responses['200'].content['application/json'].example[0].paso, null);
    assert.match(hoja, /1 petición, sacada del código[^]*Donde la app y el servidor no se entienden[^]*pero el servidor manda null[^]*AvisoController\.php:4[^]*<span>GET<\/span>\/avisos[^]*Aviso\[\][^]*&#34;paso&#34;: null/); assert.doesNotMatch(hoja, /taller\.example/, 'la dirección del servidor no sale');
    assert.equal(respuestas.length, 0); assert.deepEqual(doble.dudas, []);
    assert.match(dichas[6], /1\. GET \/avisos: lo que contesta no es Aviso\[\].*'null' is not assignable to type 'number'/s); assert.match(dichas[7], /Lo he probado y falla/, 'si el de verdad contesta bien, el que está mal es el doble'); assert.match(dichas[9], /Lo he probado y falla/, 'una línea que no está en el servidor no vale de prueba');
    assert.deepEqual(doble.choques.map(({ que, donde }) => [que, donde]), [[que, 'src/AvisoController.php:4']]);
  } finally { await unlink(modulos); }
});

it('Testarudo usa el doble de la app, si lo tiene, y cada pasada empieza con los datos del principio', async () => {
  const d = await mkdtemp(join(tmpdir(), 'testarudo-')), app = join(d, 'tienda'), dobles = join(d, 'dobles'); await mkdir(app); await mkdir(join(dobles, 'tienda'), { recursive: true });
  await writeFile(join(app, 'index.html'), `<meta charset="utf-8"><title>Tienda</title><h1>Pedidos</h1><button>Pedir</button><p id="n"></p><script>const API = 'https://tienda.example/api', ve = async () => { n.textContent = 'Hay ' + (await (await fetch(API + '/pedidos')).json()).length + ' pedidos'; }; document.querySelector('button').onclick = async () => { await fetch(API + '/pedidos', { method: 'POST', body: '{}' }); ve(); }; ve();</script>`);
  await writeFile(join(dobles, 'tienda', 'doble.json'), JSON.stringify({ ...DOBLE, grupos: [{ nombre: 'pedidos', codigo: `({ datos, id, responde }) => ({ 'GET /pedidos': () => datos.pedidos, 'POST /pedidos': () => { datos.pedidos.push({ id: id(datos.pedidos) }); return responde(201, {}); } })` }] }));
  const { donde, nota, cierra } = await prepara(app, join(d, 'copia'), dobles), pulsa = { accion: 'pulsa', en: 'Pedir' };
  try {
    assert.match(nota, /ana@x\.es.*1234/);
    for (let vez = 0; vez < 2; vez++) assert.match(JSON.stringify((await pasada(donde, [pulsa, pulsa])).hechos.at(-1).cambios), /Hay 2 pedidos/);
    assert.match(JSON.stringify((await pasada(donde, [pulsa, { accion: 'recarga' }])).texto), /Hay 1 pedidos/, 'recargar no lo borra: lo guarda el servidor');
  } finally { cierra(); }
  assert.equal((await prepara(app, join(d, 'otra'), join(d, 'no-hay')).then((x) => { x.cierra(); return x; })).nota, undefined);
});
