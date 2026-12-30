// node --test haz.test.mjs
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdir, mkdtemp, readdir, readFile, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { basename, join } from 'node:path';
import { after, before, it } from 'node:test';
import { fileURLToPath } from 'node:url';

process.env.TESTARUDO_CARPETA = await mkdtemp(join(tmpdir(), 'haz-suyo-')); // lo que se guarde aquí no se mezcla con lo de verdad
const [{ aFecha, conTexto, cual, habilidad, haz: deVerdad, herramientaDe, laQueSeLlama, parametros, pasosDe, sabe }, { ensena }, { guardaDatos, misDatos, olvida, recordadas, recuerda }, { pide }] = await Promise.all([import('./haz.mjs'), import('./ensena.mjs'), import('./cuentas.mjs'), import('./ajustes.mjs')]);
const { jpegjs } = pide('playwright-core/lib/utilsBundle');

/** Un club de verdad, en pequeño: aviso de cookies, hay que entrar con la cuenta, el buscador de pueblos propone, pregunta «¿Seguro?» y al final se descarga un justificante. */
const CABEZA = '<!DOCTYPE html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>El club</title><style>body{font:18px/1.6 sans-serif;margin:30px;max-width:800px}label{display:block;margin:12px 0}input{font:inherit;display:block}ul{padding:0}li{list-style:none;padding:6px;cursor:pointer;width:260px;border-bottom:1px solid #ccc}[aria-pressed=true]{background:#1f4fd1;color:#fff}#galletas{position:fixed;inset:auto 0 0 0;background:#222;color:#fff;padding:16px}</style>';
const GALLETAS = '<div id="galletas" hidden>Usamos cookies <button id="no">Rechazar todas</button></div><script>if (!localStorage.galletas) galletas.hidden = false; document.querySelector("#no").onclick = () => { localStorage.galletas = 1; galletas.hidden = true; };</script>';
const pueblos = { bil: ['Bilbao, Bizkaia', 'Bilbo, otra vez', 'Bilbilis, Zaragoza'], sev: ['Sevilla, Sevilla', 'Sevilla la Nueva, Madrid', 'Sevilleja, Toledo'] };
const web = { boton: 'Reservar pista', hechas: [], entradas: 0 };
const PAGINAS = {
  '/': () => `${CABEZA}<h1>El club</h1><p>Pádel, tenis y piscina.</p><a href="/entrar">Entrar</a>${GALLETAS}`,
  '/entrar': () => `${CABEZA}<h1>Entra</h1><form method="post"><label>Usuario<input name="usuario" autocomplete="username"></label><label>Contraseña<input type="password" name="clave"></label><button>Entrar</button></form>${GALLETAS}`,
  '/pistas': () => `${CABEZA}<h1>Reserva tu pista</h1><form id="f" onsubmit="return false"><label>Pueblo<input id="pueblo" autocomplete="off"></label><ul id="salen"></ul><h2>Día</h2><div id="dias">${['Lunes 4', 'Martes 5', 'Jueves 7'].map((d) => `<button type="button" aria-pressed="false">${d}</button> `).join('')}</div>
<label>Correo<input type="email" name="correo"></label><label>Nota<input name="nota"></label><button id="va">${web.boton}</button></form>${GALLETAS}<script>
const PUEBLOS = ${JSON.stringify(pueblos)}; let pueblo = '', dia = '';
document.querySelector('#pueblo').oninput = (e) => setTimeout(() => { salen.innerHTML = (PUEBLOS[e.target.value.toLowerCase().slice(0, 3)] ?? []).map((x) => '<li>' + x + '</li>').join(''); for (const li of salen.children) li.onclick = () => { pueblo = li.textContent; e.target.value = pueblo; salen.innerHTML = ''; }; }, 200);
for (const b of dias.children) b.onclick = () => { for (const o of dias.children) o.ariaPressed = 'false'; b.ariaPressed = 'true'; dia = b.textContent; };
va.onclick = async () => { if (!confirm('¿Seguro que quieres reservar?')) return; const r = await fetch('/reserva', { method: 'POST', body: JSON.stringify({ pueblo, dia, correo: f.correo.value, nota: f.nota.value }) }); f.outerHTML = '<h2 role="status">Pista reservada para el ' + dia + ' en ' + pueblo + '</h2><p>Te escribimos a ' + f.correo.value + '.</p><a href="/justificante" download>Descargar el justificante</a>'; };</script>`,
};
let s, url, carpeta;
const paso = (r) => [r.estado, r.dice], espia = [], abiertos = [], haz = async (d, v, mas) => { const r = await deVerdad(d, v, { sinVentana: true, tope: 4000, ...mas }); abiertos.push(r); return r; };
before(async () => {
  s = createServer(async (q, r) => {
    const { pathname } = new URL(q.url, 'http://x'), dentro = /sesion=si/.test(q.headers.cookie ?? ''); let cuerpo = ''; for await (const x of q) cuerpo += x;
    if (q.method === 'POST' && pathname === '/entrar') { web.entradas++; return new URLSearchParams(cuerpo).get('clave') === 'abretesesamo' ? r.writeHead(303, { location: '/pistas', 'set-cookie': 'sesion=si; Path=/; HttpOnly; Max-Age=9999' }).end() : r.writeHead(303, { location: '/entrar' }).end(); }
    if (pathname === '/reserva') { web.hechas.push(JSON.parse(cuerpo)); return r.end('{}'); }
    if (pathname === '/justificante') return r.writeHead(200, { 'content-type': 'application/pdf', 'content-disposition': 'attachment; filename="justificante.pdf"' }).end('%PDF-1.4 hola');
    if (pathname === '/pistas' && !dentro) return r.writeHead(303, { location: '/entrar' }).end();
    if (pathname === '/entrar' && dentro) return r.writeHead(303, { location: '/pistas' }).end();
    return PAGINAS[pathname] ? r.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }).end(PAGINAS[pathname]()) : r.writeHead(404).end();
  });
  await new Promise((ok) => s.listen(0, '127.0.0.1', ok)); url = `http://127.0.0.1:${s.address().port}/`;
  const r = await ensena({ donde: url, titulo: 'Reservar una pista', sinVentana: true, avisa: (x) => espia.push(x),
    async alGrabar(p, ctx, hace) {
      const clic = async (l) => { await l.click({ delay: 30 }); await p.waitForTimeout(180); }, escribe = async (n, t) => { await clic(p.getByLabel(n)); await p.keyboard.type(t, { delay: 6 }); await p.waitForTimeout(350); };
      p.on('dialog', (d) => d.accept()); await p.waitForTimeout(250);
      await clic(p.getByRole('button', { name: 'Rechazar todas' })); await clic(p.getByRole('link', { name: 'Entrar' })); await p.waitForURL(/entrar/); await p.waitForTimeout(200);
      await escribe('Usuario', 'ana99'); await escribe('Contraseña', 'abretesesamo'); await clic(p.getByRole('button', { name: 'Entrar' })); await p.waitForURL(/pistas/); await p.waitForTimeout(250);
      await escribe('Pueblo', 'bilbao'); await clic(p.getByText('Bilbao, Bizkaia')); await clic(p.getByRole('button', { name: 'Martes 5' })); await escribe('Correo', 'ana@correo.example'); await escribe('Nota', 'Con luz');
      await clic(p.getByRole('button', { name: 'Reservar pista' })); await p.getByRole('status').waitFor(); await p.waitForTimeout(200); await clic(p.getByRole('link', { name: 'Descargar el justificante' })); await p.waitForTimeout(300); await hace.acaba();
    }, async alEditar(m, hace) { hace.cierra(); } });
  carpeta = r.destino; web.hechas.length = web.entradas = 0;
});
after(async () => { for (const x of abiertos) await x.cierra?.(); s.close(); s.closeAllConnections(); }); // si una falla a medias, que no se quede el navegador abierto

it('de lo que enseñó sale qué se puede cambiar cada vez, y la contraseña no está entre ello', async () => {
  const g = JSON.parse(await readFile(join(carpeta, 'guia.json'), 'utf8')), ps = parametros(g), { l, paran, entrar } = pasosDe(g), de = (c) => ps.find((x) => x.clave === c);
  assert.deepEqual(ps.filter((x) => !x.entra).map((x) => [x.clave, x.vale, x.dato]), [['pueblo', 'bilbao', undefined], ['dia', 'Martes 5', undefined], ['correo', undefined, 'correo'], ['nota', 'Con luz', undefined]]);
  assert.deepEqual(de('dia').opciones, ['Lunes 4', 'Martes 5', 'Jueves 7']); assert.equal(de('pueblo').elige.length, 1, 'lo que se elige de lo que propone el buscador es el mismo dato'); assert.equal(de('usuario').entra, true);
  assert.deepEqual([...paran].map((i) => l[i].dicho), ['Pulsa «Reservar pista»']); assert.deepEqual([entrar.desde, entrar.hasta].map((i) => l[i].dicho), ['En «Usuario» escribe tu usuario', 'Pulsa «Entrar»']); assert.doesNotMatch(JSON.stringify([g, ps]), /abretesesamo|ana99|ana@correo/);
});

it('la primera vez entra la persona en una ventana; se para antes de reservar, y al decirle que sí acaba y trae el justificante', async () => {
  const dichos = [], falta = await haz(carpeta, {}); assert.deepEqual(paso(falta), ['falta', 'Falta tu correo']); await assert.rejects(haz(carpeta, { fecha: 'x' }), /«fecha» no es un dato de esta guía. Los que hay: pueblo, dia, correo, nota/);
  await assert.rejects(haz(carpeta, { correo: 'ana@correo.example' }, { tope: 3000 }), /algo que tienes que escribir tú/);
  const persona = async (p) => { await p.locator('testarudo-mio').getByText('Entra tú con tu cuenta').waitFor(); await p.getByLabel('Usuario').fill('ana99'); await p.getByLabel('Contraseña').fill('mal'); await p.keyboard.press('Enter'); await p.waitForTimeout(500); await p.getByLabel('Contraseña').fill('abretesesamo'); await p.keyboard.press('Enter'); };
  const r = await haz(carpeta, { correo: 'ana@correo.example', dia: 'jueves', pueblo: 'Sevilla' }, { persona, avisa: (x) => dichos.push(x) });
  assert.deepEqual(paso(r), ['pregunta', 'Me he parado antes de pulsar «Reservar pista»']); assert.equal(web.hechas.length, 0); assert.match(dichos.join('\n'), /Abro una ventana[^]*Te toca a ti[^]*En «Pueblo» escribe «Sevilla»\nPulsa «Sevilla, Sevilla»\nPulsa «Jueves 7»\nEn «Correo» escribe tu correo/); assert.deepEqual(recordadas(), [new URL(url).host]);
  assert.deepEqual(r.pide.map((x) => [x.nombre, x.valor]), [['Pueblo', 'Sevilla, Sevilla'], ['Día', 'Jueves 7'], ['Correo', 'ana@correo.example'], ['Nota', 'Con luz']]);
  const fin = await r.sigue(); assert.deepEqual(paso(fin), ['hecho', 'Hecho. Al final pone «Pista reservada para el Jueves 7 en Sevilla, Sevilla»']); assert.equal(fin.seguro, true);
  assert.deepEqual(web.hechas, [{ pueblo: 'Sevilla, Sevilla', dia: 'Jueves 7', correo: 'ana@correo.example', nota: 'Con luz' }]); assert.equal(await readFile(fin.archivos[0], 'utf8'), '%PDF-1.4 hola'); assert.ok(existsSync(join(fin.destino, 'foto.jpg'))); await assert.rejects(fin.sigue?.() ?? r.sigue(), /Hay que empezar otra vez/);
});

it('la segunda vez ya no hay que entrar, y con tus datos guardados la IA que lo pide no los ve', async () => {
  guardaDatos({ correo: 'ana@correo.example', clave: 'no se guarda', nombre: '' }); assert.deepEqual(misDatos(), { correo: 'ana@correo.example' });
  web.hechas.length = 0; const antes = web.entradas, r = await haz(carpeta, { dia: 'Lunes 4' }); assert.deepEqual(paso(r), ['pregunta', 'Me he parado antes de pulsar «Reservar pista»']); assert.equal(web.entradas, antes, 'no ha vuelto a entrar'); assert.ok(r.saltados.includes('Pulsa «Rechazar todas»') && r.saltados.includes('En «Contraseña» escribe tu contraseña'), r.saltados.join());
  // En la foto de la IA su correo va tapado; en la de la persona, no
  const [suya, deLaIA] = [r.foto, r.fotoSin].map((f) => jpegjs.decode(f)), grises = ({ data }) => { let n = 0; for (let i = 0; i < data.length; i += 4) if (Math.abs(data[i] - 186) < 6 && Math.abs(data[i + 1] - 191) < 6 && Math.abs(data[i + 2] - 204) < 6) n++; return n; }; assert.ok(grises(deLaIA) > 2000 && grises(suya) < 300, `${grises(deLaIA)} ${grises(suya)}`);
  assert.deepEqual((await r.deja()).estado, 'dejado'); assert.equal(web.hechas.length, 0);
  const otra = await (await haz(carpeta, {})).sigue(); assert.match(otra.texto, /ana@correo\.example/); assert.doesNotMatch(otra.tapa(otra.texto), /ana@correo/); assert.match(otra.tapa(otra.texto), /Te escribimos a \[tu correo\]/); assert.doesNotMatch(await readFile(join(otra.destino, 'encargo.json'), 'utf8'), /ana@correo/);
});

it('si lo que pides ya no está, dice qué hay; y si un botón ha cambiado, se le dice cuál es y la guía se queda arreglada', async () => {
  guardaDatos({ correo: 'ana@correo.example' });
  const r = await haz(carpeta, { dia: 'viernes' }, { tope: 2500 }); assert.deepEqual([r.estado, r.hay, r.dato?.clave], ['elige', ['Lunes 4', 'Martes 5', 'Jueves 7'], 'dia'], r.dice); const ya = await r.sigue({ valor: 'la primera' }); assert.equal(ya.estado, 'pregunta'); await ya.deja();
  web.boton = 'Confirmar'; PAGINAS['/pistas'] = ((f) => () => f().replace('<button id="va">', '<span></span><button id="va2">').replace('va.onclick', 'va2.onclick'))(PAGINAS['/pistas']);
  const mal = await haz(carpeta, {}, { tope: 2500 }); assert.equal(mal.estado, 'mal'); assert.match(mal.dice, /Me quedo en el paso 11, «Pulsa «Reservar pista»»/); web.hechas.length = 0;
  const bien = await mal.sigue({ ahora: 'button "Confirmar"' }); assert.equal(bien.estado, 'pregunta', bien.dice); const fin = await bien.sigue(); assert.equal(fin.estado, 'hecho', fin.dice); assert.equal(web.hechas.length, 1);
  const g = JSON.parse(await readFile(join(carpeta, 'guia.json'), 'utf8')); assert.ok(g.escenas.flatMap((e) => e.pasos).some((x) => x.dicho === 'Pulsa «Confirmar»' && x.para)); assert.match(await readFile(join(carpeta, 'index.html'), 'utf8'), /Pulsa «Confirmar»/);
  assert.equal((await haz(carpeta, {}, { tope: 2500 }).then(async (x) => { await x.deja(); return x; })).estado, 'pregunta'); assert.equal(olvida(url), true); assert.deepEqual(recordadas(), []);
});

it('si la web pregunta algo que no se esperaba, no dice que sí por su cuenta', async () => {
  PAGINAS['/lista'] = () => `${CABEZA}<h1>Tu lista</h1><p id="n">Pan, leche y huevos</p><button id="q">Vaciar</button> <button id="o">Ordenar</button><script>q.onclick = () => { if (confirm('¿La vacío entera?')) n.textContent = 'Nada'; }; o.onclick = () => alert('Ordenada');</script>`;
  const d = await mkdtemp(join(tmpdir(), 'lista-')), pulsa = (t) => ({ dicho: `Pulsa «${t}»`, paso: { accion: 'pulsa', en: `button "${t}"`, sel: '' }, caja: null }); await writeFile(join(d, 'guia.json'), JSON.stringify({ titulo: 'Vaciar la lista', donde: `${url}lista`, escenas: [{ url, pasos: [pulsa('Ordenar'), pulsa('Vaciar'), pulsa('Ordenar')] }], final: { titulares: [] } }));
  const r = await haz(d, {}); assert.deepEqual([r.estado, r.dice, r.avisos], ['pregunta', 'Al pulsar «Vaciar», la web pregunta: «¿La vacío entera?». Todavía no he dicho que sí', ['Ordenada']]); assert.match(r.texto, /Pan, leche/); const fin = await r.sigue(); assert.equal(fin.estado, 'hecho'); assert.match(fin.texto, /Nada/);
});

it('se le pide con su nombre desde la terminal, y se lleva a otra IA como habilidad', async () => {
  const orden = (...a) => new Promise((ok) => { execFile(process.execPath, [fileURLToPath(new URL('haz.mjs', import.meta.url)), ...a], { encoding: 'utf8', env: { ...process.env, TESTARUDO_IDIOMA: 'es' } }, (e, stdout) => ok({ codigo: e?.code ?? 0, dice: stdout })); });
  assert.deepEqual(sabe().map((x) => x.g.titulo), ['Reservar una pista']); assert.equal(laQueSeLlama('reservar pista').carpeta, carpeta); assert.throws(() => laQueSeLlama('comprar pan'), /No sé hacer «comprar pan»\. Lo que sé: Reservar una pista/);
  const suya = herramientaDe(sabe()[0].g); assert.equal(suya.name, 'haz_reservar_una_pista'); assert.deepEqual(Object.keys(suya.inputSchema.properties), ['pueblo', 'dia', 'correo', 'nota', 'confirma', 'ahora', 'ventana']); assert.match(suya.description, /la contraseña la escribe ella: no se la pidas/);
  guardaDatos({ correo: 'ana@correo.example' }); recuerda(url, { cookies: [{ name: 'sesion', value: 'si', domain: '127.0.0.1', path: '/', expires: -1, httpOnly: true, secure: false, sameSite: 'Lax' }], origins: [] }); const antes = web.hechas.length, [lista, sola, raro] = await Promise.all([orden(), orden('reservar', 'una', 'pista', '--dia=lunes'), orden('reservar pista', '--hora=5')]);
  assert.match(lista.dice, /testarudo haz "Reservar una pista" --pueblo="bilbao" --dia="Martes 5"/); assert.equal(raro.codigo, 1); assert.match(raro.dice, /«hora» no es un dato de esta guía\. Los que hay: pueblo, dia, correo, nota/);
  // Quien lo lee sin nadie delante es otra IA: se para, no lo hace y no enseña el correo
  assert.equal(sola.codigo, 2, sola.dice); assert.match(sola.dice, /Día: Lunes 4\n   Correo: \[tu correo\][^]*repite lo mismo con --si/); assert.doesNotMatch(sola.dice, /ana@correo/); assert.equal(web.hechas.length, antes);
  const con = await orden('reservar pista', '--dia=lunes', '--si', '--json'), r = JSON.parse(con.dice); assert.equal(con.codigo, 0); assert.equal(r.estado, 'hecho'); assert.match(r.texto, /Te escribimos a \[tu correo\]/); assert.equal(web.hechas.at(-1).correo, 'ana@correo.example');
  const d = await habilidad(carpeta, await mkdtemp(join(tmpdir(), 'habil-'))), md = await readFile(join(d, 'SKILL.md'), 'utf8'); assert.equal(basename(d), 'reservar-una-pista'); assert.match(md, /^---\nname: reservar-una-pista\ndescription: "Hace «Reservar una pista»[^\n]*"\n---\n[^]*haz \. --pueblo="bilbao" --dia="Martes 5" --nota="Con luz"[^]*Se para antes de pulsar «(?:Reservar pista|Confirmar)»[^]*\| `--dia` \|[^\n]*Lunes 4 · Martes 5 · Jueves 7/); assert.equal(laQueSeLlama(d).g.titulo, 'Reservar una pista'); assert.deepEqual((await readdir(d)).sort(), ['SKILL.md', 'guia.json']);
});

it('saca de un correo los datos de una guía, y si el día ha cambiado de número lo busca por su nombre', async () => {
  const paso = (accion, en, mas) => ({ dicho: '', paso: { accion, en, ...mas } }), g = { titulo: 'Pedir cita', donde: 'https://salud.example', escenas: [{ url: 'https://salud.example/', pasos: [paso('elige', 'combobox "Con quién"', { texto: 'Medicina de familia', entre: { es: 'Medicina de familia', nombres: ['Medicina de familia', 'Enfermería'] } }), paso('elige', 'combobox "Cuándo"', { texto: 'Martes 12, 12:40', entre: { es: 'Martes 12, 12:40', nombres: ['Lunes 11, 9:20', 'Martes 12, 12:40', 'Jueves 14, 17:00'] } }), paso('escribe', 'textbox "Teléfono"', { dato: 'telefono' }), paso('escribe', 'textbox "Qué te pasa"', { texto: 'Me duele la espalda' })] }], final: { titulares: [] } };
  const texto = 'Hola, soy Ana García. Quiero cita con la enfermera el jueves. Mi teléfono es 612 34 56 78. Es para una vacuna.', d = new Date(2026, 11, 28); assert.deepEqual(await conTexto(g, texto, undefined, d), { con_quien: { vale: 'Enfermería', mira: true }, cuando: { vale: 'Jueves 14, 17:00', mira: true }, telefono: { vale: '612 34 56 78' } });
  let visto; const r = await conTexto(g, texto, async (m, forma) => { visto = [m, forma]; return '{"c1":"una vacuna"}'; }, d); assert.deepEqual(r.que_te_pasa, { vale: 'una vacuna' }); assert.match(visto[0][1].content, /c1\. Qué te pasa/); assert.deepEqual(Object.keys(visto[1].properties), ['c1']); assert.equal((await conTexto(g, texto, async () => { throw new Error('no está'); }, d)).que_te_pasa, undefined, 'si la IA falla, lo demás se queda');
});

it('entiende las fechas y las opciones como las diría cualquiera', () => {
  const d = new Date(2026, 11, 31); assert.deepEqual(['15/3/2027', 'mañana', 'hoy', 'hoy+7', '2027-01-02', 'pronto', 'el 15 de marzo', 'el lunes', 'avísame mañana'].map((t) => aFecha(t, d)), ['2027-03-15', '2027-01-01', '2026-12-31', '2027-01-07', '2027-01-02', 'pronto', '2027-03-15', '2027-01-04', 'avísame mañana']);
  const l = ['Lunes 11, 9:20', 'Martes 12, 12:40', 'Martes 19, 9:20']; assert.deepEqual(['martes 12 12:40', 'martes', 'martes 19', 'LUNES', 'la primera', 'viernes', ''].map((t) => cual(l, t)), [1, -1, 2, 0, 0, -1, -1]); assert.equal(cual(l, 'martes', true), 1); assert.equal(cual(['', 'Jueves 14'], 'la primera'), 1, 'la primera que se pueda');
});

it('si nadie contesta y caduca, no se queda en el disco la foto con sus datos', async () => {
  PAGINAS['/dni'] = () => `${CABEZA}<h1>Reserva</h1><label>DNI<input></label><button>Reservar</button>`; const d = await mkdtemp(join(tmpdir(), 'caduca-'));
  await writeFile(join(d, 'guia.json'), JSON.stringify({ titulo: 'Reservar', donde: `${url}dni`, escenas: [{ url, pasos: [{ dicho: 'En «DNI» escribe tu DNI', paso: { accion: 'escribe', en: 'textbox "DNI"', dato: 'dni', sel: 'input' } }, { dicho: 'Pulsa «Reservar»', paso: { accion: 'pulsa', en: 'button "Reservar"', sel: 'button' } }] }], final: { titulares: [] } }));
  const r = await haz(d, { dni: '12345678Z' }, { espera: 800 }); assert.equal(r.estado, 'pregunta', r.dice); assert.ok(existsSync(r.ruta)); for (let i = 0; i < 40 && existsSync(r.destino); i++) await new Promise((ok) => { setTimeout(ok, 200); });
  assert.equal(existsSync(r.destino), false); await assert.rejects(r.sigue(), /demasiado tiempo/);
});

it('si se para después de decir que sí, tampoco se queda en el disco la foto con sus datos', async () => {
  const lenta = createServer((q, r) => { const da = () => r.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }).end(`${CABEZA}${q.url === '/dos' ? '<h1>Dos</h1><a href="/fin">Seguir</a>' : '<h1>Uno</h1><form method="post" action="/dos"><label>DNI<input name="d"></label><button>Reservar</button></form>'}`); if (q.url === '/dos') setTimeout(da, 3000); else da(); }); await new Promise((ok) => { lenta.listen(0, '127.0.0.1', ok); });
  const donde = `http://127.0.0.1:${lenta.address().port}/`, d = await mkdtemp(join(tmpdir(), 'para-')), senal = new AbortController(), paso = (accion, en, mas) => ({ dicho: `${accion} ${en}`, paso: { accion, en, sel: '', ...mas } });
  await writeFile(join(d, 'guia.json'), JSON.stringify({ titulo: 'Reservar', donde, escenas: [{ url: donde, pasos: [paso('escribe', 'textbox "DNI"', { dato: 'dni' }), { ...paso('pulsa', 'button "Reservar"'), envia: true, para: true }] }, { url: `${donde}dos`, pasos: [paso('pulsa', 'link "Seguir"')] }], final: { titulares: [] } }));
  try { const r = await haz(d, { dni: '12345678Z' }, { senal: senal.signal }); assert.equal(r.estado, 'pregunta', r.dice); assert.ok(existsSync(r.ruta)); const sigue = r.sigue(); setTimeout(() => senal.abort(), 1000); await assert.rejects(sigue); assert.equal(existsSync(r.destino), false); } finally { lenta.close(); lenta.closeAllConnections(); }
});

/** Lo que dice este código en otro Testarudo, que está en un ordenador en inglés. */
const enIngles = (codigo) => new Promise((ok, mal) => { execFile(process.execPath, ['--input-type=module', '-e', `const [haz, repite, viva, ensena, fallo, vistazo] = await Promise.all(['haz', 'repite', 'viva', 'ensena', 'fallo', 'vistazo'].map((x) => import(${JSON.stringify(new URL('.', import.meta.url).href)} + x + '.mjs'))); ${codigo}; process.exit();`], { encoding: 'utf8', env: { ...process.env, TESTARUDO_IDIOMA: 'en' } }, (e, sale) => (e ? mal(e) : ok(JSON.parse(sale.trim().split('\n').at(-1))))); });

it('en un ordenador en inglés entiende las fechas como allí, y todas las webs se abren en inglés', async () => {
  const lenguas = {}, eco = createServer((q, r) => { const [, quien] = q.url.split('/'); if (quien && q.headers['sec-fetch-mode'] === 'navigate') (lenguas[quien] ??= new Set()).add(q.headers['accept-language']); r.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }).end(`${CABEZA}<h1>Hola</h1><button>Uno</button>`); }); await new Promise((ok) => { eco.listen(0, '127.0.0.1', ok); });
  const a = `http://127.0.0.1:${eco.address().port}/`, D = await mkdtemp(join(tmpdir(), 'ingles-')), guia = async (n) => { const d = join(D, n); await mkdir(d); await writeFile(join(d, 'guia.json'), JSON.stringify({ titulo: n, donde: `${a}${n}`, escenas: [{ url: a, pasos: [{ dicho: 'x', paso: { accion: 'pulsa', en: 'button "Uno"', sel: '' } }] }], final: { titulares: [] } })); return JSON.stringify(d); };
  try {
    const sale = await enIngles(`const nada = () => {}; await haz.haz(${await guia('haz')}, {}, { sinVentana: true }); await repite.repite(${await guia('repite')}); const v = viva.viva({ sinVentana: true }); await v.abre('${a}viva'); await v.cierra();
      await ensena.ensena({ donde: '${a}ensena', titulo: 'x', carpetas: ${JSON.stringify(join(D, 'g'))}, sinVentana: true, avisa: nada, async alGrabar(p, c, h) { h.cierra(); } });
      await fallo.repiteFallo({ fallo: fallo.lee(JSON.stringify({ testarudo: 1, empieza: '${a}fallo', pasos: [{ accion: 'pulsa', en: 'button "Uno"' }] })) }, { donde: '${a}', carpetas: ${JSON.stringify(join(D, 'f'))} });
      await vistazo.vistazo({ donde: '${a}vistazo', destino: ${JSON.stringify(join(D, 'v'))}, avisa: nada }); const texto = 'el 3/4/2027', g = { titulo: 'x', escenas: [{ pasos: [{ paso: { accion: 'escribe', en: 'textbox "Día"', texto: '2026-01-01' } }] }] };
      console.log(JSON.stringify([haz.aFecha('3/4/2027'), (await haz.conTexto(g, texto)).dia?.vale]))`);
    assert.deepEqual(sale, ['2027-03-04', '2027-03-04']); assert.deepEqual(Object.fromEntries(Object.entries(lenguas).map(([k, v]) => [k, [...v].every((x) => /^en-GB/.test(x))])), { haz: true, repite: true, viva: true, ensena: true, fallo: true, vistazo: true }, JSON.stringify(Object.entries(lenguas).map(([k, v]) => [k, ...v])));
  } finally { eco.close(); eco.closeAllConnections(); }
});

it('una web de fuera se abre con la caja de seguridad del navegador, y siguen yendo la sesión guardada, la descarga y las fotos', async () => {
  const { chromium } = pide('playwright'), lanzaba = chromium.launch, cajas = []; chromium.launch = (o) => { cajas.push(!!o.chromiumSandbox); return lanzaba.call(chromium, { ...o, proxy: undefined, args: [...(o.args ?? []), '--no-proxy-server', `--host-resolver-rules=MAP * 127.0.0.1:${s.address().port}`] }); };
  const fuera = 'http://club.example/', d = await mkdtemp(join(tmpdir(), 'fuera-')), g = JSON.parse(await readFile(join(carpeta, 'guia.json'), 'utf8')); await writeFile(join(d, 'guia.json'), JSON.stringify({ ...g, donde: fuera }).replaceAll(url, fuera)); for (const [x, domain] of [[fuera, 'club.example'], [url, '127.0.0.1']]) recuerda(x, { cookies: [{ name: 'sesion', value: 'si', domain, path: '/', expires: -1, httpOnly: true, secure: false, sameSite: 'Lax' }], origins: [] });
  try {
    const antes = web.entradas, r = await haz(d, { correo: 'ana@correo.example', dia: 'lunes' }); assert.equal(r.estado, 'pregunta', r.dice); assert.equal(cajas[0], true); assert.ok(r.foto.length > 3000); const fin = await r.sigue(); assert.equal(fin.estado, 'hecho', fin.dice); assert.equal(await readFile(fin.archivos[0], 'utf8'), '%PDF-1.4 hola'); assert.ok(existsSync(join(fin.destino, 'foto.jpg'))); assert.equal(web.entradas, antes, 'no ha vuelto a entrar'); assert.ok(recordadas().includes('club.example'));
    cajas.length = 0; await (await haz(carpeta, { correo: 'ana@correo.example' }, { tope: 2500, sinVentana: true })).cierra?.(); assert.ok(cajas.length && cajas.every((x) => !x), 'lo de este ordenador, como siempre');
  } finally { chromium.launch = lanzaba; olvida(fuera); olvida(url); }
});

it('un dato de la persona que esta versión no conoce se pide por el nombre de su casilla, y la guía sigue valiendo', async () => {
  const d = join(process.env.TESTARUDO_CARPETA, 'guias', 'talla'), g = { titulo: 'Pedir la camiseta', donde: url, escenas: [{ url, pasos: [{ dicho: 'En «Talla» escribe tu talla', paso: { accion: 'escribe', en: 'textbox "Talla"', dato: 'talla' } }] }], final: {} }; await mkdir(d, { recursive: true }); await writeFile(join(d, 'guia.json'), JSON.stringify(g));
  assert.deepEqual(parametros(g).map((x) => [x.clave, x.dice, x.vale, x.dato]), [['talla', 'Lo que se escribe en «Talla»', undefined, undefined]]); assert.doesNotMatch(JSON.stringify(herramientaDe(g)), /undefined/); assert.ok(sabe([d]).length);
  for (const v of [{}, { talla: ' ' }]) { const r = await deVerdad(d, v); assert.deepEqual(paso(r), ['falta', 'Falta «Talla»']); }
});
it('una guía de un programa, o una que no se ha podido leer en ese momento, no se da por estropeada', async () => {
  const { estropeada } = await import('./haz.mjs'), d = await mkdtemp(join(tmpdir(), 'haz-sana-')), pon = async (n, g) => { await mkdir(join(d, n), { recursive: true }); await writeFile(join(d, n, 'guia.json'), typeof g === 'string' ? g : JSON.stringify(g)); return join(d, n); };
  assert.equal(estropeada(await pon('notas', { titulo: 'Apuntar la compra', programas: ['Bloc de notas'], escenas: [{ programa: 'Bloc de notas', pasos: [{ dicho: 'Escribe «pan»', paso: { accion: 'escribe', en: 'document "Editor de texto"', texto: 'pan' } }] }], final: { dicho: 'Ya está.' } })), undefined);
  assert.equal(estropeada(await pon('rota', '{"titulo":')), 'rota'); await mkdir(join(d, 'cogida', 'guia.json'), { recursive: true }); assert.equal(estropeada(join(d, 'cogida')), undefined, 'leerla da error, como cuando la tiene cogida el antivirus');
});
