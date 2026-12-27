// node --test
import assert from 'node:assert/strict';
import { execFile, execFileSync } from 'node:child_process';
import { cp, mkdir, mkdtemp, readdir, readFile, rm, stat, symlink, unlink, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join, parse } from 'node:path';
import { after, before, describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { AJUSTES } from './ajustes.mjs';
import { graba } from './graba-web.mjs';
import { informe, orden, pinta, portada } from './informe.mjs';
import { cierre, dicho, entradas } from './manos-android.mjs';
import { abre, pasada, prepara, sirve, web } from './manos-web.mjs';
import { localiza, resumen } from './pantalla.mjs';
import { repasa } from './repaso.mjs';
import { acaba, aMedias, anota, cronometro, cuaderno, cuenta, encargo, enQue, ofrece, enClaro, olvida, pregunta, sesion } from './testarudo.mjs';

const P = (en) => ({ accion: 'pulsa', en });
let casa, url;
before(async () => { casa = await sirve(fileURLToPath(new URL('prueba', import.meta.url))); url = `http://127.0.0.1:${casa.address().port}/`; });
after(() => { casa.close(); casa.closeAllConnections(); });

describe('Testarudo', { concurrency: 8 }, () => {
  it('cuenta justo lo que cambia, sin el reloj que cambia solo', async () => {
    const { texto } = await cuaderno(url).usar({ pasos: [P('sumar uno'), P('No hace nada'), P('Suma tarde'), { accion: 'escribe', en: 'Nombre', texto: 'Ana' }] });
    assert.match(texto, /1\. Pulsa «sumar uno» →[^2]*Llevas 0 → Llevas 1/);
    assert.match(texto, /2\. Pulsa «No hace nada» → NO CAMBIA NADA/);
    assert.match(texto, /3\. Pulsa «Suma tarde» →[^4]*Llevas 1 → Llevas 2/);
    assert.match(texto, /4\. En «Nombre» escribe «Ana» →[^5]*vacío → Ana/);
    assert.doesNotMatch(texto, /Quedan/);
  });

  it('bajar hasta un botón que no se ve no cuenta como que el botón hace algo', async () => {
    const { texto } = await cuaderno(url).usar({ pasos: [{ accion: 'ventana', texto: '1000x500' }, P('Quitar #2')] });
    assert.match(texto, /2\. Pulsa [^\n]* → NO CAMBIA NADA/);
  });

  it('dice si un ajuste solo se cambia a sí mismo, que es que no está conectado a nada', async () => {
    const { texto } = await cuaderno(url).usar({ pasos: [{ accion: 'elige', en: 'Color', texto: 'Azul' }, { accion: 'escribe', en: 'Grosor', texto: '5' }, { accion: 'escribe', en: 'Zoom', texto: '3' }] }), [, color, grosor, zoom] = texto.split(/\n(?=\d\. )/);
    assert.match(color, /Azul/); assert.doesNotMatch(color, /Fuera de ese control/);
    assert.match(grosor, /1 → 5[^]*Fuera de ese control no cambia nada: ni el texto ni la imagen/);
    assert.match(zoom, /1 → 3[^]*Fuera de ese control no cambia nada/, 'que el de antes deje de tener el foco no cuenta');
  });

  it('espera a lo que se va con una animación, y entiende la ruta entera de un control', async () => {
    const { texto } = await cuaderno(url).usar({ pasos: [P('region "Bandeja" › button "Archivar"'), P('Sumar uno')] });
    assert.match(texto, /1\. Pulsa[^2]*Archivadas: 0 → Archivadas: 1[^2]*− article "Nota vieja"/);
  });

  it('hace los gestos del ratón y dice cuánto se mueve lo que arrastra', async () => {
    const F = (accion, mas) => ({ accion, en: 'Ficha', ...mas });
    const { texto } = await cuaderno(url).usar({ pasos: [F('pasa'), F('menu'), F('pulsa', { texto: 'Mayús' }), F('rueda', { texto: 'arriba' }), F('arrastra', { a: '+120,-30' }), { accion: 'teclea', texto: 'ArrowRight' }, F('arrastra')] });
    for (const t of [/Mesa quieta → Encima/, /Encima → Menú abierto/, /Menú abierto → Con Mayús/, /Con Mayús → Rueda arriba/]) assert.match(texto, t);
    assert.match(texto, /5\. Arrastra «Ficha» 120 px a la derecha y 30 px hacia arriba →[^6]*Lo arrastrado queda 120 px a la derecha y 30 px hacia arriba/);
    assert.match(texto, /6\. Pulsa la tecla ArrowRight → Lo que tiene el foco se mueve 10 px a la derecha/);
    assert.match(texto, /7\.[^]*falta decir hasta dónde/);
  });

  it('encuentra el texto que está pero no se ve, y lo dice una vez', async () => {
    const c = cuaderno(url), { texto } = await c.usar({ pasos: [] });
    assert.match(texto, /NO SE VE, .+: «Blanco sobre blanco»$/m);
    assert.doesNotMatch((await c.usar({ pasos: [P('Sumar uno')] })).texto, /NO SE VE/);
  });

  it('dice qué textos salen pegados, y no los confunde con los que van así a propósito', async () => {
    const d = await mkdtemp(join(tmpdir(), 'testarudo-'));
    await writeFile(join(d, 'index.html'), `<!doctype html><title>x</title><body style="font:16px sans-serif"><div><strong>Forza Horizon 5</strong><span>39,99 €</span></div><div><strong>Elden Ring</strong> <span>49,99 €</span></div>
<div style="display:flex;gap:8px"><b>Envío</b><span>5 €</span></div><nav><a href="#a">Inicio</a><a href="#b">Tienda</a></nav><h1><span>Jueg</span><span>Almi</span></h1><p>49<small>,99 €</small></p><p><b>H</b>ola a todos</p><p>10<small>km</small></p>
<p><span>12</span>h<span>30</span>m</p><pre><i>const</i><b>X1</b></pre><p>Nota<sup>1</sup></p><p>Hecho<br>Otra línea</p><p hidden><b>Nunca</b><i>Visto</i></p><button>Guardar</button>`);
    const s = await sirve(d), c = cuaderno(`http://127.0.0.1:${s.address().port}/`);
    try {
      assert.match((await c.usar({ pasos: [] })).texto, /^SALEN PEGADOS, .+: «Forza Horizon 539,99 €», «InicioTienda»$/m);
      assert.doesNotMatch((await c.usar({ pasos: [P('Guardar')] })).texto, /PEGADOS/, 'cada uno se cuenta una vez');
    } finally { s.close(); s.closeAllConnections(); }
  });

  it('cuenta lo que dice el navegador cuando no deja enviar un formulario, que no sale en la página ni en las fotos', async () => {
    const d = await mkdtemp(join(tmpdir(), 'testarudo-')); await writeFile(join(d, 'index.html'), '<!doctype html><meta charset="utf-8"><h1>Alta</h1><form onsubmit="event.preventDefault(); o.textContent = \'Enviado\'"><label>Nombre <input required></label><label>Correo <input type="email"></label><label>Edad <input type="number" min="18"></label><button>Enviar</button></form><output id="o"></output>');
    const s = await sirve(d); try {
      const { texto } = await cuaderno(`http://127.0.0.1:${s.address().port}/`).usar({ pasos: [P('Enviar'), { accion: 'escribe', en: 'Nombre', texto: 'Ana' }, { accion: 'escribe', en: 'Correo', texto: 'ana' }, P('Enviar'), { accion: 'escribe', en: 'Correo', texto: 'ana@example.com' }, { accion: 'escribe', en: 'Edad', texto: '7' }, P('Enviar'), { accion: 'escribe', en: 'Edad', texto: '18' }, P('Enviar')] });
      assert.match(texto, /1\. [^\n]*El navegador no deja enviarlo[^\n]*«Nombre» está sin rellenar[^]*4\. [^\n]*«Correo» no es un correo[^]*7\. [^\n]*«Edad» es menos de 18[^]*9\. [^]*Enviado/); assert.doesNotMatch(texto, /NO CAMBIA NADA/);
    } finally { s.close(); s.closeAllConnections(); }
  });

  it('dice cuándo un campo queda marcado como no válido, que en la pantalla no sale', async () => {
    const edad = (texto) => ({ accion: 'escribe', en: 'Edad', texto }), { texto } = await cuaderno(url).usar({ pasos: [edad('2,5'), { accion: 'lee', en: 'Edad' }, edad('25')] });
    assert.match(texto, /1\. [^]*«Edad» queda marcado como no válido[^]*2\. [^]*\[marcado como no válido\][^]*3\. [^]*«Edad» ya no está marcado como no válido/);
  });

  it('explica que una fecha tiene varias partes, para que no parezca que el tabulador se atasca', async () => {
    const tab = { accion: 'tecla', texto: 'Tab' }, { texto } = await cuaderno(url).usar({ pasos: [{ accion: 'escribe', en: 'Día', texto: '2027-03-15' }, tab, tab, tab, tab, tab] });
    assert.match(texto, /2\. Pulsa la tecla Tab[^3]*varias partes/);
    assert.doesNotMatch(texto.split('6. ')[1], /varias partes/);
  });

  it('desliza de lado como con el dedo, mide de verdad y nota si un enlace lleva a algo que ya se ve', async () => {
    const { texto } = await cuaderno(url).usar({ pasos: [{ accion: 'ventana', texto: '390x800' }, { accion: 'rueda', en: 'Uno', texto: 'derecha' }, P('Dos'), { accion: 'lee', en: 'Dos' }] }), t = texto.split(/\n(?=\d\. )/);
    assert.match(t[1], /Se desliza de lado, como con el dedo: «Uno ?Dos»/);
    assert.match(t[2], /^2\. Desliza de lado «Uno» para ver lo de la derecha → [^]*Se mueve 300 px a la izquierda: «Uno», «Dos»/);
    assert.match(t[3], /La dirección pasa a ser \/#dos, y a lo que lleva ya estaba a la vista/);
    assert.match(t[4], /\[mide 250x\d+ px\]/);
  });

  it('avisa cuando la página no cabe de ancho', async () => {
    const V = (texto) => ({ accion: 'ventana', texto }), { texto } = await cuaderno(url).usar({ pasos: [V('390x800'), P('Sumar uno'), V('1000x800'), V('400x800')] });
    assert.doesNotMatch(texto, /Al abrir la web/);
    assert.match(texto, /1\. Pon la ventana[^2]*no cabe de ancho: hay que moverla de lado para verla entera \(sobran 2\d\d px\)/);
    assert.equal(texto.match(/no cabe de ancho/g).length, 2, 'se dice al empezar a no caber, no en cada paso');
    assert.match(texto, /3\. Pon la ventana[^4]*La página cabe entera de ancho/, 'si no se dice que cabe, el juez no sabe que está arreglado');
    // Lo ha medido el programa: se apunta a la primera, sin discutir qué promete la frase
    const c = cuaderno(url, undefined, '- Interfaz: un lienzo de 400×400 con los puntos, que se redibuja mientras entrena; y tres botones.');
    await c.usar({ pasos: [V('390x800')] });
    assert.match((await c.apuntar({ titulo: 'x', promesa: 'un lienzo de 400×400 con los puntos', pasada: 1, paso: 1, esperado: 'a', obtenido: 'b' })).texto, /Se repite siempre/);
  });

  it('no deja que la web mande nada fuera de este PC', async () => {
    const { texto } = await cuaderno(url).usar({ pasos: [P('Escribir'), P('Enviar')] }), otra = await cuaderno(url).usar({ pasos: [P('Salir')] });
    assert.match(texto, /Abriría otro programa: mailto:a@example\.com/);
    assert.match(texto, /BLOQUEADO por Testarudo: la página quería enviar datos a https:\/\/example\.com/);
    assert.match(otra.texto, /BLOQUEADO/);
  });

  it('enseña lo que se descarga', async () => {
    assert.match((await cuaderno(url).usar({ pasos: [{ accion: 'escribe', en: 'Nombre', texto: 'Ana' }, P('Bajar')] })).texto, /DESCARGA «datos\.csv» con: "nombre;Ana"/);
  });

  it('antes de empezar toca cada cosa una vez y dice cuáles no responden', async () => {
    const c = cuaderno(url), raros = await c.barre(), t = raros.join('\n');
    assert.match(t, /button "No hace nada" → (NO CAMBIA NADA|el texto no cambia)/);
    assert.match(t, /link "A ninguna parte" → [^\n]*#no-esta[^\n]*no lleva a ningún sitio/);
    assert.doesNotMatch(t, /Sumar uno|Suma tarde|A la mesa|Cerrado|Archivar|Bajar|Escribir|Salir/);
    assert.match(encargo(c, 'x', '', '', '', raros), /Estos no responden[^]*- button "No hace nada"/);
    assert.equal(c.pasadas.length, 0); // no gasta los usos de Hermes ni sale en el mapa
    await c.usar({});
    assert.match((await c.usar({})).texto, /^Pasada 2, desde cero, sin nada de lo que hicieras en otras\./);
    assert.match((await c.usar({ desde: 1 })).texto, /^Pasada 3, desde cero \(primero repite/);
  });

  it('lo que queda sin tocar lo dice con su nombre, aunque lleve números', async () => {
    const c = cuaderno(url);
    c.vistos.set('link "Llamar al # #"', { rol: 'link', nombre: 'Llamar al 944 63' });
    assert.deepEqual(c.sinTocar(), ['link "Llamar al 944 63"']);
  });

  it('explica por qué no puede: repetidos, desactivados y nombres que no están', async () => {
    const c = cuaderno(url), dice = async (en) => (await c.usar({ pasos: [P(en)] })).texto;
    assert.match(await dice('Quitar'), /Hay 2 «Quitar»: #1 button en region "Izquierda"; #2 button en region "Derecha"/);
    assert.match(await dice('Quitar #1'), /− button "Quitar"/);
    assert.match(await dice('Cerrado'), /está desactivado/);
    assert.match(await dice('Sumar dos'), /No está «Sumar dos» en la pantalla\. Parecidos: button "Sumar uno"/);
  });

  it('pide que lo piense dos veces si nadie ha prometido eso', async () => {
    const c = cuaderno(url, undefined, 'Si el campo no es un número, **se muestra un error** junto a él'), apunta = async (promesa) => (await c.apuntar({ titulo: 'x', pasada: c.pasadas.length, paso: 1, promesa, esperado: 'a', obtenido: 'b' })).texto;
    await c.usar({ pasos: [P('No hace nada')] });
    assert.match(await apunta('Las flechas suben el número'), /Todavía no lo apunto[^]*no está ni en el encargo ni en la pantalla/);
    assert.match(await apunta('Las flechas suben el número'), /Se repite siempre/);
    assert.equal(c.fallos[0].promesa, '');
    await c.usar({ pasos: [P('Sumar uno')] });
    assert.match(await apunta('si el campo no es un numero… se muestra un error junto a el'), /Se repite siempre[^]*Van 2/);
    assert.equal(c.fallos[1].promesa, 'Si el campo no es un número, **se muestra un error** junto a él');
  });

  it('solo apunta lo que se repite, y corta en el paso donde se ve', async () => {
    const c = cuaderno(url), apunta = async (mas) => (await c.apuntar({ titulo: 'x', promesa: 'Página de prueba', esperado: 'a', obtenido: 'b', ...mas })).texto;
    await c.usar({ pasos: [P('Crear')] });
    await c.usar({ pasos: [P('Al azar')] });
    await c.usar({ desde: 1, pasos: [P('No hace nada'), P('Sumar uno')] });
    assert.match(await apunta({ pasada: 1, paso: 1 }), /Se repite siempre/, 'un código inventado distinto cada vez no es otro resultado');
    assert.match(await apunta({ pasada: 2, paso: 1 }), /NO SE REPITE/);
    assert.match(await apunta({ pasada: 3, paso: 1, titulo: 'El botón no hace nada' }), /Van 2/);
    assert.deepEqual(c.fallos[1].hechos.map((h) => h.paso.en), ['Crear', 'No hace nada']);
    assert.match(await apunta({ pasada: 3, paso: 1, titulo: 'Mejor explicado', sustituye: 2 }), /en lugar del 2\. Van 2/);
    assert.equal(c.fallos[1].titulo, 'Mejor explicado');
    assert.match(await apunta({ pasada: 3, paso: 3 }), /van del 1 al 2/);
    assert.match(await apunta({ pasada: 9, paso: 1 }), /no existe/);
  });

  it('apunta lo que se repite aunque haya un contador en marcha y cada vez dé otro número', async () => {
    const c = cuaderno(url), a = { titulo: 'Parar no para', promesa: 'Página de prueba', pasada: 1, esperado: 'a', obtenido: 'b' };
    await c.usar({ pasos: [P('Empezar'), { accion: 'espera', texto: '0.5' }, P('Parar'), { accion: 'espera', texto: '0.5' }] });
    assert.match((await c.apuntar({ ...a, paso: 3 })).texto, /Se repite siempre/);
    assert.match((await c.apuntar({ ...a, paso: 4 })).texto, /Van 2/);
  });

  it('si cita media promesa, se la enseña entera antes de apuntar', async () => {
    const c = cuaderno(url, undefined, '- Ajusta los nodos. Mantén Mayús y arrastra el fondo, o activa el modo de selección, para elegir varios nodos.\n- Otra cosa.'), a = { titulo: 'x', promesa: '«Manten mayus y arrastra el fondo»', pasada: 1, paso: 1, esperado: 'a', obtenido: 'b' };
    await c.usar({ pasos: [P('No hace nada')] });
    assert.match((await c.apuntar(a)).texto, /Todavía no lo apunto\. La frase entera es: «Mantén Mayús y arrastra el fondo, o activa el modo de selección, para elegir varios nodos\.»/);
    assert.match((await c.apuntar(a)).texto, /Se repite siempre/);
    assert.match(c.fallos[0].promesa, /^Mantén.*varios nodos\.$/);
    // De un párrafo larguísimo, en el informe queda el trozo que citó, aunque al insistir lo copie entero
    const largo = `- Interfaz: ${'botones con su nombre; '.repeat(9)}Enter baja a la fila de abajo; y todo se guarda solo.`, d = cuaderno(url, undefined, largo);
    await d.usar({ pasos: [P('No hace nada')] });
    await d.apuntar({ ...a, promesa: '«Enter baja a la fila de abajo»' });
    await d.apuntar({ ...a, promesa: largo });
    assert.equal(d.fallos[0].promesa, 'Enter baja a la fila de abajo');
    // Si cita el punto entero desde el principio, sale sin el guion de la lista
    const e = cuaderno(url, undefined, largo);
    await e.usar({ pasos: [P('No hace nada')] });
    await e.apuntar({ ...a, promesa: largo });
    assert.match(e.fallos[0].promesa, /^Interfaz: /);
  });

  it('pide otra pasada si son demasiados pasos, y cede si insiste', async () => {
    const c = cuaderno(url), a = { titulo: 'x', promesa: 'Sumar uno', pasada: 1, paso: 26, esperado: 'a', obtenido: 'b' };
    await c.usar({ pasos: Array.from({ length: 26 }, () => P('Sumar uno')) });
    assert.match((await c.apuntar(a)).texto, /Todavía no lo apunto/);
    assert.match((await c.apuntar(a)).texto, /Se repite siempre/);
  });

  it('le explica a Qwen4 qué va en cada campo, que con el esquema solo no le llega', () => {
    const forma = { type: 'object', required: ['que', 'lista'], properties: { que: { type: 'string', enum: ['cumple', 'falta'] }, lista: { type: 'array', description: 'De dos a cuatro', items: { type: 'object', properties: { donde: { type: 'string', enum: Array.from({ length: 40 }, (_, i) => `archivo-${i}.ts`) }, vale: { type: ['number', 'null'], description: 'Los puntos, si lo dice' }, n: { type: 'integer' } } } } } };
    assert.equal(enClaro(forma), '{"que": "cumple" o "falta", "lista": [{"donde": ‹uno de los que ya has visto, tal cual: "archivo-0.ts"…›, "vale": ‹Los puntos, si lo dice›, "n": ‹integer›}, …] (De dos a cuatro)}');
  });

  it('atiende a Hermes y no a una página web', async (t) => {
    const c = cuaderno(url), mcp = await ofrece(c, undefined, 0);
    t.after(() => { mcp.close(); mcp.closeAllConnections(); });
    const pide = (headers) => fetch(`http://127.0.0.1:${mcp.address().port}/mcp`, { method: 'POST', headers, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/list' }) });
    assert.deepEqual((await (await pide()).json()).result.tools.map((t) => t.name), ['usar', 'apuntar']);
    assert.equal((await pide({ origin: 'https://malo.example' })).status, 405);
    c.quedan = 4;
    const llama = async () => (await (await fetch(`http://127.0.0.1:${mcp.address().port}/mcp`, { method: 'POST', body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: 'apuntar', arguments: { pasada: 7 } } }) })).json()).result.content[0].text;
    for (const r of [...await Promise.all([llama(), llama()]), await llama()]) assert.match(r, /La pasada 7 no existe[^]*Te quedan 3 turnos/, 'lo que pide a la vez es un solo turno');
    await new Promise((ok) => setTimeout(ok, 400)); assert.match(await llama(), /Te quedan 2 turnos/);
    const sinTurnos = '{"type":"text","text":"hola"}\nesto no es JSON\n{"type":"result","exit_code":1,"text":"Falta apuntar lo de las flechas"}\nsession_id: 1';
    assert.match(encargo(c, 'x', '', '', acaba(sinTurnos).medias), /se quedó sin turnos[^]*las flechas/);
    assert.deepEqual(acaba(sinTurnos.replace('"exit_code":1', '"exit_code":0')), { dice: 'Falta apuntar lo de las flechas', medias: '', corte: '' });
    assert.deepEqual(acaba(sinTurnos.replace('"exit_code":1', '"exit_code":1,"error":"RAM low (1849 MiB free)"')), { dice: 'Falta apuntar lo de las flechas', medias: '', corte: 'al PC le quedaban menos de 2 GB de memoria libre' });
    assert.equal(acaba('').corte, 'Hermes no llegó a terminar');
  });

  it('si se para a medias, otro día sigue por donde iba, con la misma copia y los fallos que llevaba', async () => {
    const raiz = await mkdtemp(join(tmpdir(), 'testarudo-')), carpeta = join(raiz, 'mi web'), sesiones = join(raiz, 'sesiones'), puerto = 5391, vistos = [];
    await cp(fileURLToPath(new URL('prueba', import.meta.url)), carpeta, { recursive: true });
    const pide = async (name, a) => (await (await fetch(`http://127.0.0.1:${puerto}/mcp`, { method: 'POST', body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name, arguments: a } }) })).json()).result.content[0].text;
    const usa = (...pasos) => pide('usar', { pasos }), apunta = (titulo, pasada) => pide('apuntar', { titulo, pasada, paso: 1, promesa: 'Página de prueba', esperado: 'a', obtenido: 'b' });
    /** Un Hermes de mentira: en cada vuelta hace lo que se le diga y deja su registro. */
    const prueba = (mas, ...vueltas) => sesion(carpeta, 3, () => {}, { sesiones, puerto, espera: 0, ...mas, encarga: async (destino, nombre, texto) => { vistos.push([nombre, texto]); await writeFile(join(destino, `hermes-${nombre}.jsonl`), ''); return { corte: '', medias: '', dice: 'FIN', salida: 0, ...(await vueltas.shift()()) }; } });
    assert.equal(await aMedias(carpeta, sesiones), undefined);
    await assert.rejects(prueba({}, async () => { await usa(P('No hace nada')); assert.match(await apunta('Un botón no hace nada', 1), /Van 1/); }, async () => { await usa(P('Sumar uno')); throw new Error('se fue la luz'); }), /se fue la luz/);
    const { destino, hechas, vueltas, fallos } = await aMedias(carpeta, sesiones);
    assert.deepEqual([hechas, vueltas, fallos], [1, 3, 1]);

    await writeFile(join(carpeta, 'index.html'), '<h1>Otra cosa</h1>'); // mientras tanto has seguido programando: se sigue con la copia de entonces
    const s = await prueba({ sigue: true }, async () => { assert.match(await usa(P('Sumar uno')), /^Pasada 3, desde cero[^]*Llevas 0 → Llevas 1/); assert.match(await pide('usar', { desde: 2, pasos: [P('Crear')] }), /primero repite los 1 pasos de la 2/); assert.match(await apunta('El azar', 4), /Van 2/); }, async () => ({ corte: 'la conversación se hizo larga' }), async () => ({ corte: 'la conversación se hizo larga' }));
    s.cierra();
    assert.equal(s.destino, destino); assert.deepEqual(vistos.map(([n]) => n), ['1', '2', '2b', '3', '3b'], 'no se pisan los registros, y la primera vuelta no se repite');
    assert.match(vistos[2][1], /Ya apuntados, no los repitas:\n1\. Un botón no hace nada/); assert.doesNotMatch(vistos[2][1], /Sin tocar todavía: [^\n]*"No hace nada"/);
    assert.deepEqual([s.hechas, s.vueltas, s.corte, s.c.fallos.length], [2, 3, 'la conversación se hizo larga', 2]);
    assert.ok(Buffer.isBuffer(s.c.fallos[0].foto) && s.c.fallos[0].hechos.length === 1, 'del fallo del primer día se puede hacer el vídeo');

    // La vuelta que se cortó dos veces es la única que falta
    const fin = await prueba({ sigue: true }, async () => { await usa(P('Bajar')); }); fin.cierra();
    assert.equal(vistos.at(-1)[0], '3bb'); assert.deepEqual([fin.hechas, fin.corte, fin.c.pasadas.length], [3, '', 5]);
    await olvida(destino); assert.equal(await aMedias(carpeta, sesiones), undefined);
  });

  it('si una sesión falla, el programa acaba, que si no la cola del Taller se quedaría esperando', async () => {
    const sesiones = await mkdtemp(join(tmpdir(), 'testarudo-')), carpeta = fileURLToPath(new URL('prueba', import.meta.url));
    const programa = `import { sesion } from ${JSON.stringify(new URL('testarudo.mjs', import.meta.url).href)};
await sesion(${JSON.stringify(carpeta)}, 1, () => {}, { sesiones: ${JSON.stringify(sesiones)}, puerto: 5392, espera: 0, encarga: async () => ({ corte: 'Hermes no llegó a terminar', medias: '' }) }).catch((e) => console.log(e.message));`;
    assert.match((await promisify(execFile)(process.execPath, ['--input-type=module', '-e', programa], { timeout: 170000 })).stdout, /^Hermes no llegó a terminar\. Mira/);
  });

  it('el cronómetro separa lo que se va en usar el programa de lo que se va en pensar', async () => {
    let vez = 0; // las cuentas de Basalt, con dos modelos, antes y después
    const motor = createServer((q, r) => {
      if (q.url === '/props') return r.end(JSON.stringify({ model_path: 'D:\\IA\\basalt\\modelos\\Qwen4.basalt', basalt: { version: '0.7.3' } }));
      const [leido, recordado, escrito, leyendo, escribiendo] = vez++ ? [90000, 60000, 5000, 20, 45.5] : [1000, 0, 200, 1, 2];
      r.end(`# HELP basalt_prompt_tokens_total Number\n${Object.entries({ prompt_tokens: leido, prefix_cache_hit_tokens: recordado, generation_tokens: escrito, prompt_seconds: leyendo, decode_seconds: escribiendo }).map(([k, v]) => `basalt_${k}_total{model_name="qwen4"} ${v}\nbasalt_${k}_total{model_name="otro {raro}"} 7`).join('\n')}\n`);
    });
    await new Promise((ok) => motor.listen(0, '127.0.0.1', ok));
    const url = `http://127.0.0.1:${motor.address().port}`, para = await cronometro(url), sinCuentas = await cronometro('http://127.0.0.1:9');
    const lenta = { herramientas: [{ name: 'usar' }], quedan: 9, usar: async () => { await new Promise((ok) => setTimeout(ok, 300)); return { texto: 'ya' }; } }, s = await ofrece(lenta, () => {}, 5393);
    for (let i = 0; i < 2; i++) { await fetch('http://127.0.0.1:5393/mcp', { method: 'POST', body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: 'usar', arguments: {} } }) }); await new Promise((ok) => setTimeout(ok, 200)); }
    s.close(); s.closeAllConnections();
    const t = await para(), solo = await sinCuentas(); motor.close(); motor.closeAllConnections();
    assert.ok(t.usando >= 590 && t.usando < 1000, `${t.usando}`); assert.ok(t.total >= t.usando + 390, `${t.total}`);
    assert.deepEqual({ ...t, total: 0, usando: 0 }, { total: 0, usando: 0, leyendo: 19000, escribiendo: 43500, leido: 89000, recordado: 60000, escrito: 4800, modelo: 'Qwen4.basalt', basalt: '0.7.3' });
    assert.deepEqual(Object.keys(solo).filter((k) => solo[k] !== undefined), ['total', 'usando'], 'si Basalt no contesta, no se inventa nada');
    assert.equal(enQue({ ...t, total: 120000, usando: 30000 }), '2 min: 0,5 usando el programa, 0,3 leyendo, 0,7 escribiendo (110 tokens por segundo) y 0,5 en lo demás');
    assert.equal(enQue({ total: 120000, usando: 30000 }), '2 min: 0,5 usando el programa, 1,5 pensando');

    const tabla = join(await mkdtemp(join(tmpdir(), 'testarudo-')), 'tiempos.csv');
    await anota('sesiones/celdas 1', { ...t, total: 120000, usando: 30000 }, tabla); await anota('sesiones/celdas 2', { total: 60000, usando: 6000 }, tabla);
    const [cabeza, una, dos, fin] = (await readFile(tabla, 'utf8')).split('\r\n');
    assert.match(cabeza, /^\ufeffcuándo;trabajo;minutos;/); assert.match(una, /;sesiones\/celdas 1;2;0,5;0,32;0,73;29000;4800;1526;110;Qwen4\.basalt;0\.7\.3$/); assert.match(dos, /;sesiones\/celdas 2;1;0,1;;;;;;;;$/); assert.equal(fin, '');
    assert.equal(new Set([cabeza, una, dos].map((l) => l.split(';').length)).size, 1);
  });

  it('hace el informe con un vídeo por fallo y sin colar código de los títulos, y la lista de webs', async () => {
    const c = cuaderno(url), sesiones = await mkdtemp(join(tmpdir(), 'testarudo-')), destino = join(sesiones, 'prueba-1');
    await c.usar({ pasos: [P('Sumar uno'), P('No hace nada')] });
    await c.apuntar({ titulo: '<img src=x onerror=alert(1)>', pasada: 1, paso: 2, promesa: 'Sumar uno', esperado: 'a', obtenido: 'b' });
    const [f] = await informe({ c, destino, nombre: 'Prueba', carpeta: 'C:\\webs\\prueba', donde: url, minutos: 1, vueltas: 5, hechas: 2, corte: 'se fue la luz' }), lee = () => readFile(join(destino, 'index.html'), 'utf8'), html = await lee();
    assert.ok(f.igual, 'el vídeo acaba igual que la pasada');
    assert.equal(f.tiempos.length, 3);
    assert.ok((await stat(join(destino, 'fallo-1.webm'))).size > 20000);
    assert.match(html, /Ha encontrado 1 fallo[^]*solo acabó 2 de las 5 vueltas, porque se fue la luz[^]*Lo que promete<\/b>«Sumar uno»/);

    const datos = JSON.parse(await readFile(join(destino, 'sesion.json'), 'utf8')), lista = async () => readFile(await portada(sesiones), 'utf8');
    await mkdir(join(sesiones, 'otra')); await writeFile(join(sesiones, 'otra', 'sesion.json'), JSON.stringify({ ...datos, nombre: 'Copia rota', carpeta: 'D:\\t\\examen\\rotas\\prueba' }));
    const con = await lista();
    assert.match(con, /1 fallo en 1 web<[^]*· incompleto<[^]*prueba-1\/index\.html#fallo-1/);
    assert.doesNotMatch(con, /Copia rota/);
    datos.fallos[0].descartado = 'Es a propósito.';
    await writeFile(join(destino, 'sesion.json'), JSON.stringify(datos)); await pinta(destino);
    const sin = await lista(), revisado = await lee();
    assert.match(revisado, /No ha encontrado nada que falle[^]*Descartado al revisarlo[^]*Es a propósito\./);
    assert.match(sin, /Nada que falle[^]*Sin fallos/);
    for (const pagina of [html, con, sin, revisado]) assert.doesNotMatch(pagina, /<img src=x|undefined|NaN/);
  });

  it('repite los fallos de una web que está en marcha, sin copia de la de entonces', async () => {
    const raiz = await mkdtemp(join(tmpdir(), 'testarudo-')), web = join(raiz, 'web'), sesiones = join(raiz, 'sesiones'), pon = (a, b) => writeFile(join(web, 'index.html'), `<!doctype html><meta charset="utf-8"><title>x</title><h1>Notas</h1><button onclick="${a}">Guardar</button><button onclick="${b}">Sumar</button><p id="p"></p>`), SUMA = "p.textContent = 'Van 3'"; await mkdir(web); await pon('', SUMA);
    const s = await sirve(web), donde = `http://localhost:${s.address().port}/`, destino = join(sesiones, 'localhost-1'); try {
      const c = cuaderno(donde); for (const [i, x] of ['Guardar', 'Sumar'].entries()) { await c.usar({ pasos: [P(x)] }); for (let v = 0; v < 2 && c.fallos.length === i; v++) await c.apuntar({ titulo: `${x} mal`, pasada: i + 1, paso: 1, promesa: x, esperado: 'Otra cosa', obtenido: 'Esto' }); } assert.equal(c.fallos.length, 2);
      await informe({ c, destino, nombre: 'localhost', carpeta: donde, donde, minutos: 1, vueltas: 1, hechas: 1 }); await pon("p.textContent = 'Guardado'", SUMA);
      await repasa(sesiones, [donde.slice(7)], () => {}, async () => null); assert.deepEqual(JSON.parse(await readFile(join(destino, 'sesion.json'), 'utf8')).fallos.map((f) => f.ahora?.estado), ['ya no', 'sigue']); assert.match(await readFile(join(sesiones, 'repaso.html'), 'utf8'), /ya no sale/i);
    } finally { s.close(); s.closeAllConnections(); }
  });

  it('repite un fallo ya apuntado en la versión de entonces y en la de ahora, y dice si sigue saliendo', async () => {
    const raiz = await mkdtemp(join(tmpdir(), 'testarudo-')), web = async (carpeta, boton = '', resto = '') => { await mkdir(carpeta, { recursive: true }); await writeFile(join(carpeta, 'index.html'), `<!doctype html><title>x</title><h1>Notas</h1><button onclick="${boton}">Guardar</button><p id="p"></p>${resto}`); };
    const vieja = join(raiz, 'vieja'), sesion = join(raiz, 'sesion');
    await web(vieja);
    const { donde, cierra } = await prepara(vieja, join(sesion, 'copia')), c = cuaderno(donde);
    await c.usar({ pasos: [P('Guardar')] });
    await c.apuntar({ titulo: 'Guardar no hace nada', pasada: 1, paso: 1, promesa: 'Guardar', esperado: 'Dice que se ha guardado', obtenido: 'Nada' });
    await informe({ c, destino: sesion, nombre: 'mi web', carpeta: vieja, donde, minutos: 1, vueltas: 1, hechas: 1 });
    cierra();

    const caso = async (nombre, cambio = [], pasos, juez = async () => null) => {
      const sesiones = join(raiz, nombre), destino = join(sesiones, 'mi web-1'), carpeta = join(raiz, `${nombre} web`), lee = (...r) => readFile(join(...r), 'utf8');
      await cp(sesion, destino, { recursive: true });
      const s = { ...JSON.parse(await lee(sesion, 'sesion.json')), carpeta };
      if (pasos) s.fallos[0].pasos = pasos;
      await writeFile(join(destino, 'sesion.json'), JSON.stringify(s));
      await web(carpeta, ...cambio);
      const pagina = await readFile(await repasa(sesiones, [carpeta], () => {}, juez), 'utf8');
      assert.doesNotMatch(pagina, /undefined|NaN/);
      return { pagina, destino, lista: await lee(sesiones, 'index.html'), informe: await lee(destino, 'index.html'), ...JSON.parse(await lee(destino, 'sesion.json')).fallos[0].ahora };
    };
    const dice = (veredicto) => async () => ({ veredicto, porque: `Es ${veredicto}` }), OTRA = ['', '<p>Hoy hace sol</p>'];
    const [igual, otra, bien, anima, corta, vieja2, ...conJuez] = await Promise.all([
      caso('igual', [], undefined, () => assert.fail('si sale igual no hay nada que preguntar')), caso('otra', OTRA),
      caso('bien', ["p.textContent='Guardado'", '<footer><button>Guardar</button></footer>']), // aunque ahora haya otro botón que se llame igual
      caso('anima', ['', '<script>if (matchMedia("(prefers-reduced-motion: no-preference)").matches) document.querySelector("button").addEventListener("click", () => setTimeout(() => { p.textContent = "Se mueve"; }, 300))</script>']), // solo se nota con las animaciones puestas
      caso('corta', ['', '<script>document.querySelector("button").textContent = "Salvar"</script>']),
      caso('vieja2', [], [P('No existe'), P('Guardar')]), // ni la versión de entonces hace ya esos pasos: que salga igual no quiere decir que siga
      ...['arreglado', 'sigue', 'dudoso'].map((v) => caso(`juez ${v}`, OTRA, undefined, dice(v))), caso('contrario', ["p.textContent='Guardado'"], undefined, dice('sigue'))]);
    assert.deepEqual([igual, otra, bien, anima, corta, vieja2].map((x) => x.estado), ['sigue', 'mira', 'ya no', 'ya no', 'corta', 'corta']);
    assert.deepEqual(conJuez.map((x) => x.estado), ['ya no', 'mira', 'mira', 'mira']); // si el juez no lo ve arreglado, que lo mire una persona
    assert.match(conJuez[0].pagina, /<dt>Ahora<\/dt><dd>Es arreglado/);
    assert.match(igual.pagina, /De 1 fallo, 1 sigue saliendo[^]*Guardar no hace nada/);
    assert.match(bien.cambian.at(-1).ahora, /Guardado/);
    assert.ok((await stat(join(bien.destino, 'ahora-1.webm'))).size > 20000);
    assert.match(bien.pagina, /class="bien"[^]*El fallo ya no sale[^]*Antes: NO CAMBIA NADA[^]*Ahora:[^]*Guardado/);
    assert.match(bien.lista, /class="bien"[^]*1 ya no sale/);
    assert.match(bien.informe, /repaso\.html#mi%20web-1-fallo-1">Ya no sale/);
  });

  // Lo demás de Android se prueba con el emulador: node --test android/prueba.mjs
  it('señala lo que no tiene nombre sin confundirlo con otra cosa', () => {
    const l = ['Abrir', '', 'Cerrar'].map((nombre) => ({ rol: 'button', nombre, estado: [], valor: '', lugar: '' }));
    assert.equal(localiza('button ""', l).e, l[1]);
    assert.equal(localiza('button #3', l).e, l[2]);
    assert.match(localiza('button ""', [l[0]]).nada.message, /No está/);
    assert.match(localiza('Leche', [{ rol: 'textbox', nombre: 'Qué' }, { rol: 'button', nombre: 'Añadir' }], 'escribe').nada.message, /Donde se puede escribir: textbox "Qué"\. En «en» va el nombre de la caja .*\{"accion":"escribe","en":"Qué","texto":"Leche"\}/, 'hay IA pequeñas que ponen en «en» lo que quieren escribir');
    const dos = [{ rol: 'searchbox', nombre: 'Buscar', lugar: '' }, { rol: 'button', nombre: 'Buscar', lugar: '' }]; assert.equal(localiza('Buscar', dos, 'escribe').e, dos[0], 'para escribir solo vale la caja'); assert.throws(() => localiza('Buscar', dos, 'pulsa'), /Hay 2/);
    assert.equal(dicho({ accion: 'pulsa', en: 'button "" #2' }), 'Toca uno que no tiene nombre (#2)');
    assert.equal(dicho({ accion: 'pulsa', en: 'list "Cosas" › option "Cosa 1"' }), 'Toca «Cosa 1»');
  });

  it('la orden para quedarse un cambio vale tal como se copia, también si el proyecto es una carpeta de un repositorio más grande', async () => {
    const d = await mkdtemp(join(tmpdir(), 'testarudo-')), parche = join(d, 'uno.patch');
    await writeFile(parche, 'diff --git a/src/a.txt b/src/a.txt\n--- a/src/a.txt\n+++ b/src/a.txt\n@@ -1,2 +1,2 @@\n uno\n-dos\n+DOS\n');
    for (const [raiz, dentro] of [['sin git', ''], ['suyo', ''], ['grupo', 'la app\\ionic']]) {
      const carpeta = join(d, raiz, dentro); await mkdir(join(carpeta, 'src'), { recursive: true }); await writeFile(join(carpeta, 'src', 'a.txt'), 'uno\ndos\n');
      if (raiz !== 'sin git') execFileSync('git', ['init', '-q', join(d, raiz)]);
      const copiada = /<code>(.*?)<\/code>/s.exec(orden(carpeta, parche))[1].replace(/&#(\d+);/g, (_, n) => String.fromCharCode(n));
      execFileSync(...(process.platform === 'win32' ? ['powershell.exe', ['-NoProfile', '-Command', copiada]] : ['sh', ['-c', copiada]]), { stdio: 'pipe' });
      assert.match(await readFile(join(carpeta, 'src', 'a.txt'), 'utf8'), /^uno\s+DOS\s+$/, `${raiz}: ${copiada}`);
    }
  });

  it('dice con palabras una pantalla de Android y por qué se cierra la app', () => {
    const n = (nivel, clase, mas) => ({ nivel, clase: `android.widget.${clase}`, id: '', caja: [0, 0, 9, 9], es: [], texto: '', pista: '', dice: '', error: '', tipo: 0, rango: '', ...mas }), toca = ['pulsable'];
    assert.equal(resumen(entradas([{ tipo: 1, paquete: 'com.x', titulo: '', caja: [0, 0, 9, 9], nodos: [
      n(0, 'FrameLayout'), n(1, 'EditText', { id: 'etNombre', es: ['editable'], pista: 'Nombre', error: 'Falta' }), n(1, 'EditText', { id: 'etDni', es: ['editable'], letrero: 'DNI', pista: '12345678Z' }), n(1, 'Spinner', { id: 'tipo', es: toca }), n(2, 'TextView', { texto: 'Fuego' }),
      n(1, 'ListView', { id: 'lista', es: ['sigue'] }), n(2, 'LinearLayout', { es: toca }), n(3, 'TextView', { texto: 'Pikachu' }), n(3, 'TextView', { texto: 'Eléctrico' }), n(3, 'ImageButton', { id: 'borrar', es: toca })] },
    { tipo: 3, paquete: 'com.android.systemui', titulo: 'Barra', caja: [0, 0, 9, 9], nodos: [n(0, 'TextView', { texto: '10:20' })] }], 'com.x', 81)), `textbox "Nombre"
alert "Falta"
textbox "DNI" (pista: 12345678Z)
combobox "tipo": Fuego
list "lista": [hay más: desliza abajo]
  option "Pikachu · Eléctrico"
    button "borrar": [sin texto: es un dibujo]`);
    assert.equal(resumen(entradas([{ tipo: 1, paquete: 'com.x', titulo: '', caja: [0, 0, 9, 9], nodos: [n(0, 'LinearLayout', { es: ['elegido'], dice: 'Comprar' }), n(1, 'TextView', { es: ['elegido'], texto: 'Comprar' })] }], 'com.x', 81)), 'text: [selected] Comprar', 'la pestaña elegida y su letrero son lo mismo');
    const entera = [n(0, 'LinearLayout', { es: toca }), n(1, 'TextView', { texto: 'Total: 3' }), ...['A', 'B', 'C', 'D'].map((texto) => n(1, 'Button', { es: toca, texto }))];
    assert.equal(resumen(entradas([{ tipo: 1, paquete: 'com.x', titulo: '', caja: [0, 0, 9, 9], nodos: entera }], 'com.x', 81)), 'text: Total: 3\nbutton "A"\nbutton "B"\nbutton "C"\nbutton "D"');
    assert.equal(resumen(entradas([{ tipo: 1, paquete: 'com.x', titulo: 'Login', caja: [2, 2, 7, 7], nodos: [n(0, 'Button', { es: toca, texto: 'Entrar' })] }], 'com.x', 81)), 'dialog "Login"\n  button "Entrar"');
    const caja = (mas) => entradas([{ tipo: 1, paquete: 'com.x', titulo: '', caja: [0, 0, 9, 9], nodos: [n(0, 'EditText', { id: 'etUser', es: ['editable'], ...mas })] }], 'com.x', 81);
    for (const mas of [{}, { pista: 'Usuario' }, { letrero: 'Usuario' }]) assert.equal(localiza('etUser', caja(mas)).e?.rol, 'textbox', 'unos pasos grabados antes de ponerle nombre a la caja se pueden repetir después');
    const menu = [n(0, 'DrawerLayout'), n(1, 'LinearLayout', { es: ['no cuenta'] }), n(2, 'Button', { es: ['pulsable', 'no cuenta'], texto: 'Detrás' }), n(1, 'NavigationView'), n(2, 'Button', { es: toca, texto: 'Mapa' })];
    assert.deepEqual(entradas([{ tipo: 1, paquete: 'com.x', titulo: '', caja: [0, 0, 9, 9], nodos: menu }], 'com.x', 81).map((e) => [e.nombre, e.tapado]), [['Detrás', true], ['Mapa', false]]);
    // El marco de un mapa se deja tocar, pero solo envuelve a sus botones: no es uno más. Un dibujo suelto sin nombre, sí
    const marco = (...hijos) => resumen(entradas([{ tipo: 1, paquete: 'com.x', titulo: '', caja: [0, 0, 9, 9], nodos: [n(0, 'FrameLayout', { es: toca }), ...hijos.map((dice) => n(1, 'ImageView', { es: toca, dice }))] }], 'com.x', 81));
    assert.equal(marco('Acercar', 'Alejar'), 'button "Acercar"\nbutton "Alejar"');
    assert.equal(marco(), 'button');
    const de = (paquete) => `FATAL EXCEPTION: main\nProcess: ${paquete}, PID: 7\njava.lang.RuntimeException: fuera\nCaused by: java.lang.NumberFormatException: For input string: ""\n\tat java.lang.Integer.parseInt(Integer.java:1)\n\tat com.x.Main.suma(Main.kt:12)\n`;
    assert.equal(cierre(de('com.otra') + de('com.x'), 'com.x'), 'LA APP SE CIERRA: java.lang.NumberFormatException: For input string: "" (en Main.kt:12, suma)');
    assert.equal(cierre(de('com.xy'), 'com.x'), '');
  });

  it('compila el código de ahora, no lo que hubiera en dist, y sin tocar el proyecto', async () => {
    const d = await mkdtemp(join(tmpdir(), 'testarudo-')), proyecto = join(d, 'proyecto'), modulos = join(proyecto, 'node_modules'), pon = (r, t) => writeFile(join(proyecto, r), t), lee = (r) => readFile(join(r, 'index.html'), 'utf8');
    await mkdir(join(proyecto, 'dist'), { recursive: true });
    await symlink(AJUSTES.modulos, modulos, 'junction');
    try {
      await pon('package.json', '{}'); await pon('dist/index.html', 'viejo'); await pon('index.html', '<p>nuevo</p>');
      await pon('vite.config.js', 'import { writeFileSync } from "node:fs"; export default { plugins: [{ name: "x", closeBundle() { writeFileSync("dist/index.html", "pisado <p>nuevo</p>"); } }] }'); // como hace Nébula
      assert.match(await lee((await web(proyecto, join(d, 'una'))).raiz), /pisado.*nuevo/);
      assert.equal(await lee(join(proyecto, 'dist')), 'viejo');
      assert.ok(!(await readdir(join(d, 'una'))).includes('node_modules'), 'no deja el enlace a los módulos');
      await pon('vite.config.js', ''); await pon('index.html', '<script type="module" src="/no-esta.js"></script>');
      await assert.rejects(web(proyecto, join(d, 'dos')), /proyecto no compila:[^]*no-esta/);
    } finally { await unlink(modulos); }
  });

  it('avisa si la web no está compilada y no enseña archivos de fuera', async () => {
    const d = await mkdtemp(join(tmpdir(), 'testarudo-'));
    await writeFile(join(d, 'package.json'), '{}'); await writeFile(join(d, 'index.html'), '');
    await assert.rejects(web(d, join(d, 'copia')), /npm run build/);
    assert.equal((await fetch(`${url}..%2ftestarudo.mjs`)).status, 404);
  });

  it('pulsa un botón de Ionic, que lleva el icono por fuera en el código, y uno tapado de verdad no', async () => {
    const d = await mkdtemp(join(tmpdir(), 'testarudo-')); await writeFile(join(d, 'index.html'), `<!doctype html><title>x</title><style>x-boton{display:block;width:120px;height:60px}svg{width:100%;height:60px;background:#ccc}#capa{position:absolute;inset:0;background:#fff8}</style>
<p id="p">Nada</p><x-boton onclick="p.textContent='Guardado'"><svg></svg></x-boton><div style="position:relative;width:120px"><button onclick="p.textContent='Mal'">Borrar</button><div id="capa"></div></div><x-pestana onclick="p.textContent='Alquileres'"></x-pestana>
<script>customElements.define('x-pestana', class extends HTMLElement { constructor() { super(); this.attachShadow({ mode: 'open' }).innerHTML = '<button style="pointer-events:none">Alquilar</button>'; } }); customElements.define('x-boton', class extends HTMLElement { constructor() { super(); this.attachShadow({ mode: 'open' }).innerHTML = '<button aria-label="Guardar" style="width:100%;height:100%;padding:0"><slot></slot></button>'; } });</script>`);
    const s = await sirve(d);
    try {
      const { hechos, texto } = await pasada(`http://127.0.0.1:${s.address().port}/`, [P('Guardar'), P('Alquilar'), P('Borrar')]); // se para en el primero que no puede
      assert.match(cuenta(hechos[0]), /Nada → Guardado/); assert.match(texto, /Alquileres/); assert.match(hechos[2].error, /lo tapa <div id="capa"/);
    } finally { s.close(); s.closeAllConnections(); }
  });

  it('la rueda baja lo que hay en medio aunque el ratón se haya quedado en la barra de abajo', async () => {
    const d = await mkdtemp(join(tmpdir(), 'testarudo-')); await writeFile(join(d, 'index.html'), '<!doctype html><title>x</title><style>body{margin:0;height:100vh;display:grid;grid-template-rows:1fr 60px;overflow:hidden}main{overflow:auto}</style><main><button>Primero</button><div style="height:3000px"></div></main><nav><button>Taller</button></nav>');
    const s = await sirve(d);
    try { assert.match((await cuaderno(`http://127.0.0.1:${s.address().port}/`).usar({ pasos: [P('Taller'), { accion: 'rueda', texto: 'abajo' }] })).texto, /2\. Gira la rueda hacia abajo → [^]*Se mueve 300 px hacia arriba: «Primero»/); } finally { s.close(); s.closeAllConnections(); }
  });

  it('una app de Ionic la abre en una ventana de móvil', async () => {
    const d = await mkdtemp(join(tmpdir(), 'testarudo-')); await mkdir(join(d, 'dist')); await writeFile(join(d, 'dist', 'index.html'), '<p id="p"></p><script>p.textContent = `Mide ${innerWidth} por ${innerHeight}`</script>');
    const mide = async () => { const { donde, cierra } = await abre(d); try { return (await pasada(donde, [])).texto; } finally { cierra(); } };
    assert.match(await mide(), /Mide 1280 por 800/);
    await writeFile(join(d, 'ionic.config.json'), '{}');
    assert.match(await mide(), /Mide 390 por 844/);
    const { donde, cierra } = await abre(d), v = await graba(donde, { titulo: 'x', esperado: 'y', hechos: [{ paso: { accion: 'espera', texto: '0' }, cambios: [], sucesos: [] }] }, d, 'v').finally(cierra);
    assert.deepEqual([v.ancho, v.alto], [390, 844]);
    assert.ok((await readFile(join(d, 'v.webm'))).includes(Buffer.from('b0820186ba82034c', 'hex')), 'el vídeo mide 390 por 844: así lo escribe un .webm');
  });

  it('sin conexión, una app de móvil se abre igual pero no habla con su servidor; una web ni se abre', async () => {
    const d = await mkdtemp(join(tmpdir(), 'testarudo-')), C = (texto) => ({ accion: 'conexion', texto }); await mkdir(join(d, 'dist'));
    await writeFile(join(d, 'ionic.config.json'), '{}'); await writeFile(join(d, 'dist', 'otra.js'), 'p.textContent = "Otra parte de la app"');
    await writeFile(join(d, 'dist', 'index.html'), `<p id="p">Abierta</p><button onclick="fetch('http://tienda.test/api/visitas', { method: 'POST' }).then((r) => r.text(), () => 'No llega').then((t) => { p.textContent = t + ', ' + (navigator.onLine ? 'con' : 'sin') + ' red'; })">Visitar</button> <button onclick="import('/otra.js')">Otra</button>`);
    await writeFile(join(d, 'doble.json'), JSON.stringify({ nombre: 'x', bases: ['http://tienda.test/api'], usuarios: 'usuarios', entra: { usuario: 'ana', clave: '1' }, datos: '{ usuarios: [{ id: 1 }], visitas: [] }', grupos: [{ nombre: 'visitas', codigo: "({ datos }) => ({ 'POST /visitas': () => ({ visitas: datos.visitas.push(1) }) })" }] }));
    const { donde, cierra } = await abre(d);
    try {
      const [, , cortada, , abierta, otra, , vuelve] = (await cuaderno(donde).usar({ pasos: [C('cortada'), P('Visitar'), { accion: 'recarga' }, P('Visitar'), P('Otra'), C('normal'), P('Visitar')] })).texto.split(/\n(?=\d\. )/);
      assert.match(cortada, /No llega, sin red/); assert.match(abierta, /Abierta → No llega, sin red/); assert.match(otra, /Otra parte de la app/);
      assert.match(vuelve, /\{"visitas":1\}, con red/, 'lo que se pidió sin conexión no llegó al servidor');
    } finally { cierra(); }
    assert.match((await cuaderno(url).usar({ pasos: [C('cortada'), P('Sumar uno'), { accion: 'recarga' }] })).texto, /1\. Quita la conexión a Internet[^]*Llevas 0 → Llevas 1[^]*3\. Recarga la página → NO SE HA PODIDO: sin conexión/);
  });

  it('se pone en un sitio del mapa, y si no se dice nada es que no se ha dado permiso para saberlo', async () => {
    const d = await mkdtemp(join(tmpdir(), 'testarudo-')), U = (texto) => ({ accion: 'ubicacion', texto }); await mkdir(join(d, 'dist'));
    await writeFile(join(d, 'dist', 'index.html'), `<p id="p">Nada</p><button onclick="navigator.geolocation.getCurrentPosition(({ coords: c }) => { p.textContent = 'Estás en ' + c.latitude + ' y ' + c.longitude; }, (e) => { p.textContent = 'Sin permiso ' + e.code + '-' + Math.random(); })">Buscar</button>`);
    const { donde, cierra } = await abre(d);
    try {
      const [, sin, sitio, en, , fuera] = (await cuaderno(donde).usar({ pasos: [P('Buscar'), U('43.263, -2.935'), P('Buscar'), U('denegada'), P('Buscar')] })).texto.split(/\n(?=\d\. )/);
      assert.match(sin, /Sin permiso 1/); assert.match(sitio, /Ponte en 43\.263, -2\.935/); assert.match(en, /Estás en 43\.263 y -2\.935/); assert.match(fuera, /Sin permiso 1/);
    } finally { cierra(); }
  });

  it('adelanta el reloj, también al recargar, y lo que espera un rato sigue funcionando', async () => {
    const d = await mkdtemp(join(tmpdir(), 'testarudo-')), R = (texto) => ({ accion: 'reloj', texto }), dentroDe = (dias) => new Date(Date.now() + dias * 864e5).toLocaleDateString('sv-SE'); await mkdir(join(d, 'dist'));
    await writeFile(join(d, 'dist', 'index.html'), `<p id="p">Nada</p><button onclick="setTimeout(() => { p.textContent = new Date().toLocaleDateString('sv-SE') + ' ' + new Date(Date.now()).getFullYear(); }, 300)">Hoy</button>`);
    const { donde, cierra } = await abre(d);
    try {
      const [, hoy, , luego, , , mucho] = (await cuaderno(donde).usar({ pasos: [P('Hoy'), R('+2 días'), P('Hoy'), { accion: 'recarga' }, R('+1 día'), P('Hoy'), R('mañana')] })).texto.split(/\n(?=\d\. )/);
      assert.match(hoy, new RegExp(dentroDe(0))); assert.match(luego, new RegExp(dentroDe(2))); assert.match(mucho, new RegExp(dentroDe(3)), 'se suma a lo que ya se había adelantado');
    } finally { cierra(); }
    assert.match((await cuaderno(url).usar({ pasos: [R('mañana')] })).texto, /Adelanta el reloj mañana → NO SE HA PODIDO: falta decir cuánto/);
  });

  it('al adelantar el reloj pasa el tiempo también para el doble, y solo en esa pasada', async () => {
    const d = await mkdtemp(join(tmpdir(), 'testarudo-')), R = (texto) => ({ accion: 'reloj', texto }); await mkdir(join(d, 'dist'));
    await writeFile(join(d, 'dist', 'index.html'), `<p id="p">Nada</p><button onclick="fetch('https://x.example/api/quedan').then((r) => r.json()).then(([n]) => { p.textContent = 'Quedan ' + n; })">Ver</button>`);
    await writeFile(join(d, 'doble.json'), JSON.stringify({ bases: ['https://x.example/api'], entra: { usuario: 'ana', clave: '1' }, datos: '{ alquileres: [{ id: 1, hasta: hace(-5) }] }', grupos: [{ codigo: "({ datos }) => ({ 'GET /quedan': () => [Math.round((new Date(datos.alquileres[0].hasta) - new Date()) / 864e5)] })" }] }));
    const { donde, cierra } = await abre(d);
    try {
      const van = (await cuaderno(donde).usar({ pasos: [R('+1 día'), P('Ver'), R('+2 días'), P('Ver')] })).texto;
      assert.match(van, /2\. Pulsa «Ver» → [^]*Quedan 4[^]*4\. Pulsa «Ver» → [^]*Quedan 2/); assert.match((await cuaderno(donde).usar({ pasos: [P('Ver')] })).texto, /Quedan 5/);
    } finally { cierra(); }
  });

  it('agita el móvil', async () => {
    const d = await mkdtemp(join(tmpdir(), 'testarudo-')); await mkdir(join(d, 'dist'));
    await writeFile(join(d, 'dist', 'index.html'), `<p id="p">Quieto</p><button>Nada</button><script>addEventListener('devicemotion', ({ accelerationIncludingGravity: { x, y, z } }) => { p.textContent = Math.abs(Math.hypot(x, y, z) - 9.8) > 15 ? 'Agitado' : 'Se mueve poco'; })</script>`);
    const { donde, cierra } = await abre(d);
    try { assert.match((await cuaderno(donde).usar({ pasos: [{ accion: 'agita' }] })).texto, /1\. Agita el móvil → [^]*Agitado/); } finally { cierra(); }
  });

  it('compila una copia de los proyectos de Angular y de Ionic, esté donde esté lo compilado', async () => {
    const d = await mkdtemp(join(tmpdir(), 'testarudo-')), proyecto = join(d, 'clase'), pon = async (r, t) => { await mkdir(join(proyecto, r, '..'), { recursive: true }); await writeFile(join(proyecto, r), t); };
    await pon('angular.json', '{}'); await pon('package.json', '{"type":"commonjs"}'); await pon('src/texto.txt', 'el de ahora');
    await pon('www/index.html', 'el viejo'); await pon('android/app/enorme.txt', 'no se copia');
    // Un Angular de mentira: deja lo compilado donde lo deja el de verdad
    await pon('node_modules/@angular/cli/bin/ng.js', "const f = require('node:fs'), donde = f.readFileSync('src/donde.txt', 'utf8'); f.mkdirSync(donde, { recursive: true }); f.writeFileSync(donde + '/index.html', process.argv.slice(2).join(' ') + ' ' + f.readFileSync('src/texto.txt', 'utf8'));");
    for (const donde of ['www', 'www/browser', 'dist/clase/browser']) {
      await pon('src/donde.txt', donde);
      const salida = join(d, donde.replaceAll('/', '-')), { raiz } = await web(proyecto, salida);
      assert.equal(await readFile(join(raiz, 'index.html'), 'utf8'), 'build --source-map el de ahora');
      assert.deepEqual((await readdir(salida)).filter((x) => ['node_modules', 'android'].includes(x)), []);
    }
    assert.equal(await readFile(join(proyecto, 'www', 'index.html'), 'utf8'), 'el viejo', 'el proyecto no se toca');
    const aqui = fileURLToPath(new URL('.', import.meta.url));
    if (parse(aqui).root === parse(d).root) return; // con la copia en otro disco, Angular no encuentra los archivos de sus módulos si no se le dice esto
    const otro = await mkdtemp(join(aqui, 'otro-disco-'));
    try { assert.match(await readFile(join((await web(proyecto, otro)).raiz, 'index.html'), 'utf8'), /^build --preserve-symlinks --source-map/); } finally { await rm(otro, { recursive: true }); }
  });
});

it('si a Qwen4 se le cuela una palabra en chino, se le vuelve a preguntar', async (t) => {
  const pide = [], dice = ['alta, baja y 修改 de datos', 'alta, baja y cambio de datos'];
  t.mock.method(globalThis, 'fetch', async (_, { body }) => { pide.push(JSON.parse(body).messages[0].content.at(-1).text); return { json: async () => ({ choices: [{ finish_reason: 'stop', message: { content: JSON.stringify({ que: dice[pide.length - 1] ?? 'otra 修改 más' }) } }] }) }; });
  const forma = { type: 'object', properties: { que: { type: 'string' } } };
  assert.deepEqual(await pregunta('¿Qué hace?', [], forma), { que: 'alta, baja y cambio de datos' }); assert.equal(pide.length, 2); assert.match(pide[1], /¿Qué hace\?[^]*solo en español/);
  assert.deepEqual(await pregunta('¿Qué hace?', [], forma), { que: 'otra 修改 más' }, 'una vez y no más'); assert.equal(pide.length, 4);
  await pregunta('Traduce 修改', [], forma); assert.equal(pide.length, 5, 'si ya estaba en la pregunta, vale');
});

// Esta, fuera del grupo: tiene segundo y medio para pulsar un botón mientras graba, y con otras siete a la vez no siempre llega
it('si algo dura menos de lo que tarda el vídeo en enseñarlo, lo graba más deprisa', async (t) => {
  const d = await mkdtemp(join(tmpdir(), 'testarudo-')); await mkdir(join(d, 'dist'));
  await writeFile(join(d, 'dist', 'index.html'), '<p id="p">Tienda</p><button onclick="v.hidden = false; setTimeout(() => { v.hidden = true; }, 1500)">Añadir</button> <button id="v" hidden onclick="p.textContent = `Tu cesta`">Ver cesta</button>');
  const { donde, cierra } = await abre(d);
  try {
    const v = await graba(donde, { titulo: 'x', esperado: 'y', ...(await cuaderno(donde).repite([P('Añadir'), P('Ver cesta')])) }, d, 'v');
    if (!v.igual && process.env.GITHUB_ACTIONS) return t.skip('el ordenador de GitHub no llega a pulsarlo a tiempo');
    assert.ok(v.igual, 'el vídeo llega hasta la cesta'); assert.equal(v.tiempos.length, 3);
  } finally { cierra(); }
});
