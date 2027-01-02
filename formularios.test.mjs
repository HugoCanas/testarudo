// node --test formularios.test.mjs
import assert from 'node:assert/strict';
import { mkdtemp, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { it } from 'node:test';
import { conQue } from './formularios.mjs';
import { sirve } from './manos-web.mjs';
import { cuaderno } from './testarudo.mjs';
import { vistazo } from './vistazo.mjs';

const CAMPOS = '<label>Nombre <input name="nombre" required></label><label>Correo <input type="email" name="correo" required></label><label>Mensaje <textarea name="mensaje" minlength="20" required></textarea></label>', P = "const f=document.forms[0],o=document.getElementById('o');f.onsubmit=";
const F = (mas = '', b = 'Enviar') => `<form ${mas}>${CAMPOS}<button>${b}</button></form>`, pagina = (t, f, js = '') => `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${t}</title><style>label{display:block}</style></head><body><h1>${t}</h1>${f}<p id="o"></p><script>${js}</script></body></html>`;

it('rellena cada campo como lo haría una persona', () => {
  const hoy = new Date(2026, 11, 27), con = (nombre, mas) => conQue({ nombre, ...mas }, hoy);
  assert.deepEqual(['Correo electrónico', 'Teléfono', 'Código postal', 'Tu nombre', 'Apellidos', 'Mensaje', 'Fecha', 'Algo raro'].map((x) => con(x)), ['prueba@example.com', '612345678', '28001', 'Ana', 'Prueba Ejemplo', 'Esto es una prueba.', '03/01/2027', 'Esto es una prueba']);
  assert.deepEqual([con('x', { tipo: 'date' }), con('Fecha de nacimiento', { tipo: 'date' }), con('x', { tipo: 'date', min: '2027-02-01' }), con('x', { tipo: 'datetime-local' }), con('x', { tipo: 'time' })], ['2027-01-03', '1990-05-15', '2027-02-01', '2027-01-03T12:00', '12:00']);
  assert.deepEqual([con('Edad', { tipo: 'number', min: '18' }), con('Edad', { tipo: 'number', min: '40', max: '50' }), con('Personas', { tipo: 'number', min: '1', max: '8' }), con('x', { tipo: 'number', min: '5', paso: '5' }), con('x', { tipo: 'range', min: '0', max: '1', paso: '0.5' })], ['30', '40', '2', '5', '1']);
  assert.deepEqual([con('Matrícula', { patron: '[0-9]{4}[A-Z]{3}' }), con('Teléfono', { patron: '\\+34[0-9]{9}' }), con('x', { patron: 'imposible-\\d{40}' }), con('Alias', { largo: 5 }), con('Clave', { tipo: 'password', corto: 14 }).length], ['1234BCD', '+34612345678', undefined, 'ana_p', 14]);
  assert.deepEqual([con('Acepto la política de privacidad', { tipo: 'checkbox' }), con('Quiero publicidad', { tipo: 'checkbox' }), con('Talla', { tipo: 'select', opciones: ['s', 'm'] })], [true, undefined, 's']);
});

it('rellena los formularios, los envía sin que salga nada y dice cuáles no llegan a ningún sitio', async () => {
  const d = await mkdtemp(join(tmpdir(), 'formularios-')), l = {
    buena: pagina('Escríbenos', F(), `${P}async(e)=>{e.preventDefault();o.textContent='Enviando…';const r=await fetch('/api/contacto',{method:'POST',body:new FormData(f)}).catch(()=>0);o.textContent=r.ok?'Gracias':'No se ha podido enviar'}`), lista: pagina('Tareas', '<form><label>Tarea <input name="t" required></label><button>Añadir</button></form><ul id="l"></ul>', `${P}(e)=>{e.preventDefault();const li=document.createElement('li');li.textContent=f.t.value;l.append(li);f.reset()}`), guarda: pagina('Notas', '<form><label>Nota <textarea required></textarea></label><button>Guardar</button></form>', `${P}(e)=>{e.preventDefault();localStorage.setItem('n',f[0].value);o.textContent='Guardado'}`),
    nada: pagina('Contacto', F(), `${P}(e)=>{e.preventDefault();console.log(Object.fromEntries(new FormData(f)))}`), recarga: pagina('Reservas', F('action="#"', 'Reservar mesa')), mentira: pagina('Presupuesto', F('', 'Pedir presupuesto'), `${P}(e)=>{e.preventDefault();o.textContent='Enviando…';setTimeout(()=>{o.textContent='¡Gracias! Hemos recibido tu mensaje.'},900)}`), error: pagina('Alta', F('', 'Darme de alta'), `${P}(e)=>{e.preventDefault();enviarCorreo(f)}`), suelto: pagina('Boletín', '<div><input type="email" placeholder="Tu correo"><button type="button">Suscribirme</button></div>'),
    busca: pagina('Buscar', '<form action="/r"><input type="search" name="q" aria-label="Buscar"><button>Buscar</button></form>'), persona: pagina('Persona', F('', 'Mandar').replace('<button>', '<div class="g-recaptcha" data-sitekey="x"></div><button>')), pago: pagina('Pago', '<form><label>Tarjeta <input autocomplete="cc-number"></label><button>Enviar pago</button></form>') };
  const mira = async (que) => { const casa = await mkdtemp(join(d, 'web-')); for (const k of que) await writeFile(join(casa, `${k}.html`), l[k]); await writeFile(join(casa, 'index.html'), pagina('Todas', que.map((k) => `<a href="${k}.html">${k}</a>`).join(' '))); const pide = [], s = await sirve(casa); s.on('request', (q) => q.method !== 'GET' && pide.push(q.url)); const destino = join(casa, 'sale'); await vistazo({ donde: `http://127.0.0.1:${s.address().port}/`, destino, varias: true, avisa: () => {} }).finally(() => { s.close(); s.closeAllConnections(); }); return { ...JSON.parse(await readFile(join(destino, 'vistazo.json'), 'utf8')), html: await readFile(join(destino, 'index.html'), 'utf8'), pide }; };
  const [mal, bien] = await Promise.all([mira(['nada', 'recarga', 'mentira', 'error', 'suelto']).catch((e) => e), mira(['buena', 'lista', 'guarda', 'busca', 'persona', 'pago'])]);
  assert.deepEqual([bien.formularios, bien.salen.filter((x) => ['formulario', 'pulsar'].includes(x.tipo)), bien.pide], [3, [], []], 'ni el que va bien, ni una lista, ni unas notas; y al servidor no ha llegado nada');
  const de = (t) => mal.salen.filter((x) => x.tipo === t).map((x) => `${x.quien}: ${x.dice}`).sort();
  assert.deepEqual(de('formulario'), ['el formulario «Boletín»: al pulsar «Suscribirme» no pasa nada: ni cambia la página ni sale ningún dato', 'el formulario «Contacto»: al pulsar «Enviar» no pasa nada: lo escrito sale en la consola del navegador y ahí se queda', 'el formulario «Presupuesto»: dice «¡Gracias! Hemos recibido tu mensaje.», pero no ha salido ningún dato', 'el formulario «Reservas»: al pulsar «Reservar mesa» solo se vuelve a cargar la página y lo escrito se pierde, y se queda a la vista en la dirección']);
  assert.deepEqual(de('pulsar'), ['el formulario «Alta», al enviarlo relleno: enviarCorreo is not defined']); assert.equal(mal.formularios, 5); assert.match(mal.html, /he rellenado 5 formularios/); assert.ok(mal.salen.find((x) => x.tipo === 'formulario').foto, 'con su foto');
});

it('no sospecha de un botón que no hace nada solo porque aún no hay nada que hacer', async () => {
  const d = await mkdtemp(join(tmpdir(), 'formularios-')); await writeFile(join(d, 'index.html'), pagina('La compra', '<form><label>Qué <input required></label><label>Cuántos <input type="number"></label><button>Añadir</button></form><ul id="l"></ul><button id="v">Vaciar la lista</button><button id="r">Roto</button>', `${P}(e)=>{e.preventDefault();const li=document.createElement('li');li.textContent=f[0].value;l.append(li);f.reset()};v.onclick=()=>l.replaceChildren()`));
  const s = await sirve(d), c = cuaderno(`http://127.0.0.1:${s.address().port}/`); try { assert.deepEqual((await c.barre(undefined, { directo: true })).map((x) => x.split(' →')[0]), ['button "Roto"']); } finally { s.close(); s.closeAllConnections(); }
});

it('un formulario que se abre en otra pestaña tampoco se envía de verdad', async () => {
  const d = await mkdtemp(join(tmpdir(), 'formularios-')), llega = [];
  const F2 = (id, mas, js = '') => pagina(id, F(`method="post" action="/recibe?de=${id}" ${mas}`), js);
  const l = { blanco: F2('blanco', 'target="_blank"'), suelta: F2('suelta', 'target="_blank" rel="noopener"'), otra: F2('otra', 'target="otra"'), abre: F2('abre', '', `${P}(e)=>{e.preventDefault();window.open('/recibe?de=abre&c='+f.correo.value)}`) };
  for (const [k, t] of Object.entries(l)) await writeFile(join(d, `${k}.html`), t); await writeFile(join(d, 'index.html'), pagina('Todas', Object.keys(l).map((k) => `<a href="${k}.html">${k}</a>`).join(' ')));
  const s = await sirve(d); s.on('request', (q) => { if (q.url.startsWith('/recibe')) llega.push(`${q.method} ${q.url}`); });
  try { await vistazo({ donde: `http://127.0.0.1:${s.address().port}/`, destino: join(d, 'sale') }); } finally { s.close(); s.closeAllConnections(); }
  assert.deepEqual(llega.filter((x) => x.startsWith('POST') || x.includes('prueba')), []);
});
