// node --test taller.test.mjs
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { mkdir, mkdtemp, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { it } from 'node:test';
import { taller } from './taller.mjs';

const espera = async (que) => { for (let i = 0; i < 200; i++) { const x = await que(); if (x) return x; await new Promise((ok) => setTimeout(ok, 50)); } assert.fail(`no llega: ${que}`); };

it('junta lo que se sabe de cada programa, hace los trabajos de uno en uno y lo para todo', async () => {
  const d = await mkdtemp(join(tmpdir(), 'testarudo-')), casa = join(d, 'webs'), aqui = join(d, 'aqui'), pon = async (r, t) => { await mkdir(join(r, '..'), { recursive: true }); await writeFile(r, typeof t === 'string' ? t : JSON.stringify(t)); };
  for (const n of ['una', 'dos']) { await pon(join(casa, n, 'package.json'), {}); await pon(join(casa, n, 'index.html'), ''); }
  await pon(join(casa, 'no-es-una-web', 'notas.txt'), '');
  await pon(join(d, 'lejos', 'app', 'src', 'main', 'AndroidManifest.xml'), '');
  const s = join(aqui, 'sesiones', 'una-2026-12-20-10-00');
  await pon(join(s, 'sesion.json'), { nombre: 'Una', carpeta: join(casa, 'una'), acaba: '2026-12-20T10:00:00Z', fallos: [{ archivo: 'fallo-1', ahora: { estado: 'ya no' } }, { archivo: 'fallo-2', arreglo: { estado: 'arreglado', pagina: 'arreglos/index.html' } }, { archivo: 'fallo-3', descartado: 'no lo es' }] });
  await pon(join(s, 'fallo-1.png'), 'PNG'); await pon(join(s, 'index.html'), '<p>');
  for (const [cual, cumplen] of [['2026-12-20-09-00', 0], ['2026-12-21-09-00', 1]]) { const x = join(aqui, 'examinados', `una-${cual}`); await pon(join(x, 'index.html'), ''); await pon(join(x, 'examen.json'), { puntos: ['cumple', 'falta'].map((r, i) => ({ resultado: i < cumplen ? r : 'falta' })) }); }
  const simu = join(aqui, 'simulacros', 'una-2026-12-22-09-00'); for (const f of ['index.html', 'examen.md', 'examen.json']) await pon(join(simu, f), { minutos: 90 }); for (const x of ['10', '11']) await pon(join(simu, `solucion-2026-12-22-${x}-00`, 'index.html'), ''); await pon(join(simu, 'solucion-2026-12-22-12-00', 'taller', 'a'), ''); // la última se cortó
  const suyo = join(aqui, 'examinados', 'una-2026-12-23-09-00'); await pon(join(suyo, 'index.html'), ''); await pon(join(suyo, 'examen.json'), { hoja: join(simu, 'examen.md'), puntos: [{ resultado: 'cumple', vale: 6 }, { resultado: 'a medias', vale: 3 }, { resultado: 'falta', vale: 1 }] });
  await pon(join(aqui, 'manuales', 'una-2026-12-20-09-00', 'manual.json'), {}); // se cortó: no tiene página
  const memo = join(aqui, 'memorias', 'una-2026-12-20-09-00', 'index.html'); await pon(memo, '');
  await pon(join(aqui, 'tribunales', 'una.json'), [{ intentos: [{ nota: 2 }, { nota: 8 }] }, { intentos: [{ nota: 5 }] }, {}]);
  await pon(join(aqui, 'dobles', 'una', 'doble.json'), { grupos: [{ llamadas: [1, 2] }, { llamadas: [3] }], choques: [{}], dudas: [] }); await pon(join(aqui, 'dobles', 'una', 'index.html'), '');
  const media = join(aqui, 'sesiones', 'dos-2026-12-24-10-00'); await pon(join(media, 'cuaderno.bin'), ''); await pon(join(media, 'a-medias.json'), { carpeta: join(casa, 'dos'), vueltas: 5, hechas: 2, fallos: 1, minutos: 40, cuando: '2026-12-24T11:00:00Z' });
  await pon(join(d, 'abre.mjs'), 'console.log("Preparo la app"); setTimeout(() => console.log("http://127.0.0.1:5350"), 50); setInterval(() => {}, 1000);');
  await pon(join(d, 'tarda.mjs'), 'console.log("empiezo"); setInterval(() => {}, 1000);'); await pon(join(d, 'rapido.mjs'), 'console.log("hecho", process.argv[2]);'); await pon(join(d, 'mal.mjs'), 'throw new Error("no se puede");');
  let apagada = 0, encendida = false; const vistas = [];
  const t = await taller({ puerto: 0, aqui, casas: [casa], ensena: (f) => vistas.push(f), qwen: { despierto: async () => encendida, apaga: () => { apagada++; encendida = false; } }, ordenes: { usa: () => [join(d, 'abre.mjs')], prueba: () => [join(d, 'tarda.mjs')], sigue: () => [join(d, 'rapido.mjs')], manual: (p) => [join(d, 'rapido.mjs'), p.carpeta], vistazo: (p) => [join(d, 'rapido.mjs'), p.carpeta], examina: () => [join(d, 'mal.mjs')], corrige: () => [join(d, 'mal.mjs')], resuelve: () => [join(d, 'mal.mjs')] } });
  const ve = async (ruta) => (await fetch(t.url + ruta)).json(), manda = async (ruta, x, cabeceras) => { const r = await fetch(t.url + ruta, { method: 'POST', headers: cabeceras, body: typeof x === 'string' ? x : JSON.stringify(x) }); return [r.status, await r.json().catch(() => ({}))]; };
  try {
    const [una, dos, ...mas] = await ve('programas');
    assert.equal(mas.length, 0);
    assert.deepEqual([una.nombre, una.foto, una.prueba.fallos, una.prueba.quedan, una.arregla.hechos, una.examina.cumple, una.manual, una.memoria.pagina, una.tribunal], ['Una', true, 2, 1, 1, 1, undefined, memo, { media: 6.5, preguntas: 2 }]);
    assert.deepEqual(una.simulacro, { pagina: join(simu, 'index.html'), hoja: join(simu, 'examen.md'), minutos: 90, correccion: join(suyo, 'index.html'), nota: 7.5, solucion: join(simu, 'solucion-2026-12-22-11-00', 'index.html') }, 'su corrección no se mezcla con la del enunciado de verdad');
    assert.deepEqual([dos.nombre, dos.prueba, dos.enunciado, dos.simulacro], ['dos', undefined, undefined, undefined]);
    assert.deepEqual([una.doble, dos.doble], [{ pagina: join(aqui, 'dobles', 'una', 'index.html'), peticiones: 3, choques: 1 }, undefined], 'dos no tiene servidor ni doble');
    assert.deepEqual([una.medias, dos.medias], [undefined, { hechas: 2, vueltas: 5, fallos: 1, cuando: '2026-12-24T11:00:00Z' }]);
    assert.match((await manda('manda', { que: 'sigue', carpeta: una.carpeta }))[1].fallo, /ninguna prueba a medias/);
    assert.equal(await (await fetch(`${t.url}foto?de=${encodeURIComponent(una.carpeta)}`)).text(), 'PNG');
    // Abrir la app con su doble no espera a la cola, y al abrir otra se cierra
    assert.equal((await manda('manda', { que: 'usa', carpeta: una.carpeta }))[0], 200); const primera = t.abierta();
    assert.equal((await manda('manda', { que: 'usa', carpeta: una.carpeta }))[0], 200); await espera(() => primera.signalCode ?? primera.exitCode !== null); assert.notEqual(t.abierta().pid, primera.pid);
    assert.match((await manda('manda', { que: 'usa', carpeta: una.carpeta }))[1].dice, /^Preparo la app\s+http:\/\/127\.0\.0\.1:5350$/, 'con las de Android hay que decir cómo se abre');
    assert.match((await manda('manda', { que: 'usa', carpeta: dos.carpeta }))[1].fallo, /no tiene doble/); assert.equal((await ve('estado')).cola.length, 0); t.cierra();
    // De uno en uno, y sin repetir el mismo
    for (const x of [[una, 'prueba'], [una, 'prueba'], [dos, 'manual'], [una, 'manual']]) assert.equal((await manda('manda', { que: x[1], carpeta: x[0].carpeta }))[0], 200);
    await espera(async () => (await ve('estado')).cola[0].dice === 'empiezo');
    let e = await ve('estado');
    assert.deepEqual(e.cola.map((x) => [x.nombre, x.que, !!x.desde]), [['Una', 'prueba', true], ['dos', 'manual', false], ['Una', 'manual', false]]);
    await manda('quita', { n: e.cola[1].n }); // el que espera se quita; el que está en marcha se para y entra el siguiente
    await manda('quita', { n: e.cola[0].n });
    await espera(async () => (e = await ve('estado')).hechos.length === 2);
    assert.deepEqual(e.hechos.map((x) => [x.que, x.bien, x.dice]), [['manual', true, `hecho ${una.carpeta}`], ['prueba', false, 'empiezo']]);
    await espera(() => apagada === 1); // Qwen4 estaba apagado al empezar: al acabar, también
    // El enunciado
    assert.match((await manda('manda', { que: 'examina', carpeta: dos.carpeta }))[1].fallo, /Falta el enunciado/);
    for (const que of ['corrige', 'resuelve']) assert.match((await manda('manda', { que, carpeta: dos.carpeta }))[1].fallo, /no tiene ningún simulacro/);
    assert.equal((await manda(`enunciado?${new URLSearchParams({ de: dos.carpeta, nombre: 'hoja.exe' })}`, 'x'))[0], 400);
    assert.equal((await manda(`enunciado?${new URLSearchParams({ de: dos.carpeta, nombre: 'Práctica 1.TXT' })}`, 'Tiene que sumar'))[0], 200);
    assert.equal(await readFile(join(aqui, 'enunciados', 'dos.txt'), 'utf8'), 'Tiene que sumar');
    await manda('manda', { que: 'examina', carpeta: dos.carpeta });
    await espera(async () => (e = await ve('estado')).hechos.length === 3);
    assert.equal(e.hechos[0].bien, false); assert.match(e.hechos[0].dice, /no se puede/);
    assert.equal((await ve('programas')).find((x) => x.nombre === 'dos').enunciado, 'dos.txt');
    // Parar todo
    await espera(async () => apagada === 2); // la gráfica se deja libre un momento después de acabar
    encendida = true;
    for (const x of [una, dos]) await manda('manda', { que: 'prueba', carpeta: x.carpeta });
    await espera(async () => (await ve('estado')).cola[0].dice === 'empiezo');
    await manda('para', {});
    await espera(async () => !(e = await ve('estado')).cola.length);
    assert.equal(e.hechos.length, 4, 'el segundo no llega a empezar'); assert.equal(apagada, 3);
    // Otra carpeta, y solo las que son un programa
    assert.equal((await manda('trae', { ruta: join(casa, 'no-es-una-web') }))[0], 400);
    assert.equal((await manda('trae', { ruta: `"${join(d, 'lejos')}"` }))[0], 200);
    assert.deepEqual((await ve('programas')).filter((x) => x.app).map((x) => x.nombre), ['lejos']);
    for (const f of ['ionic/package.json', 'ionic/angular.json', 'ionic/src/index.html', 'android/app/src/main/AndroidManifest.xml', 'backend/composer.json']) await pon(join(d, 'grupo', f), {});
    assert.equal((await manda('trae', { ruta: join(d, 'grupo') }))[0], 200); // la carpeta de un trabajo en grupo: valen las partes que se pueden abrir
    assert.deepEqual((await ve('programas')).filter((x) => /grupo/.test(x.carpeta)).map((x) => [x.nombre, x.app, x.doble]).sort(), [['grupo-android', true, {}], ['grupo-ionic', false, {}]], 'tienen al lado su servidor: se les puede hacer un doble');
    // Una web de la que solo se sabe la dirección: solo se le puede echar un vistazo
    const visto = join(aqui, 'vistazos', 'mi-web.com-tienda-2026-12-26-10-00'); await pon(join(visto, 'index.html'), ''); await pon(join(visto, 'pc.jpg'), 'FOTO'); await pon(join(visto, 'vistazo.json'), { titulo: 'Hay 2 cosas rotas', rotas: 2, acaba: '2026-12-26T10:00:00Z' });
    assert.equal((await manda('trae', { ruta: 'www.mi-web.com/tienda' }))[1].carpeta, 'https://www.mi-web.com/tienda'); const web = (await ve('programas')).find((x) => x.web);
    assert.deepEqual([web.nombre, web.foto, web.vistazo.titulo, web.vistazo.pagina], ['mi-web.com-tienda', true, 'Hay 2 cosas rotas', join(visto, 'index.html')]);
    assert.match((await manda('manda', { que: 'prueba', carpeta: web.carpeta }))[1].fallo, /hace falta la carpeta/); await manda('manda', { que: 'vistazo', carpeta: web.carpeta }); await espera(async () => (e = await ve('estado')).hechos[0].que === 'vistazo'); assert.equal(e.hechos[0].dice, `hecho ${web.carpeta}`);
    // Ni programas de fuera de la lista, ni páginas de otro sitio, ni otras webs
    assert.equal((await manda('manda', { que: 'prueba', carpeta: d }))[0], 400);
    assert.equal((await manda('manda', { que: 'toString', carpeta: una.carpeta }))[0], 400);
    assert.equal((await manda('abre', { pagina: join(aqui, '..', 'webs', 'una', 'index.html') }))[0], 400);
    assert.equal((await manda('abre', { pagina: una.prueba.pagina }))[0], 200);
    assert.deepEqual(vistas, [una.prueba.pagina]);
    assert.equal((await manda('para', {}, { origin: 'https://otra.example' }))[0], 403);
    assert.ok(existsSync(join(aqui, 'taller.json')));
  } finally { t.para(); t.s.close(); t.s.closeAllConnections(); }
});

it('apaga el PC cuando acaba todo, si se lo has pedido y no te has echado atrás', async () => {
  const d = await mkdtemp(join(tmpdir(), 'testarudo-')), casa = join(d, 'webs'), pon = async (r, t) => { await mkdir(join(r, '..'), { recursive: true }); await writeFile(r, t); }; let apagado = 0;
  for (const n of ['una', 'dos']) { await pon(join(casa, n, 'package.json'), '{}'); await pon(join(casa, n, 'index.html'), ''); }
  await pon(join(d, 'rapido.mjs'), 'setTimeout(() => {}, 150);'); await pon(join(d, 'tarda.mjs'), 'setInterval(() => {}, 1000);');
  const t = await taller({ puerto: 0, aqui: join(d, 'aqui'), casas: [casa], ensena: () => {}, margen: 700, apagaPC: () => apagado++, qwen: { despierto: async () => true, apaga: () => {} }, ordenes: { manual: () => [join(d, 'rapido.mjs')], prueba: () => [join(d, 'tarda.mjs')] } });
  const pide = async (ruta, x) => (await fetch(t.url + ruta, x && { method: 'POST', body: JSON.stringify(x) })).json(), manda = (que, n) => pide('manda', { que, carpeta: join(casa, n) }), acaba = () => espera(async () => { const e = await pide('estado'); return !e.cola.length && e; }), pausa = () => new Promise((ok) => setTimeout(ok, 1000));
  try {
    assert.match((await pide('apaga', { si: true })).fallo, /nada en marcha/);
    await manda('manual', 'una'); await acaba(); await pausa(); assert.equal(apagado, 0, 'si no se pide, no');
    // Mientras cuenta se puede echar atrás, o mandarle otra cosa: entonces espera también a esa
    await manda('manual', 'una'); await manda('manual', 'dos'); assert.equal((await pide('apaga', { si: true })).luego, true);
    const { seApaga: cuenta } = await acaba(); await pide('para', {}); assert.equal(cuenta, 1); await pausa(); assert.equal(apagado, 0);
    await manda('manual', 'una'); await pide('apaga', { si: true }); await acaba(); assert.equal((await manda('manual', 'dos')).luego, true); await acaba(); assert.equal(apagado, 0); await pausa(); assert.equal(apagado, 1);
    // Si paras tú el último trabajo es que estás delante
    const { cola: [x] } = await manda('prueba', 'una'); await pide('apaga', { si: true }); await pide('quita', { n: x.n }); await acaba(); const { luego, seApaga } = await pide('estado'); assert.deepEqual([luego, seApaga], [false, undefined]); await pausa(); assert.equal(apagado, 1);
  } finally { t.para(); t.s.close(); t.s.closeAllConnections(); }
});
