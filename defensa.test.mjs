import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdir, mkdtemp, readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { defensa } from './defensa.mjs';

const { PNG } = createRequire('D:/IA/agentes/navegador/package.json')('playwright-core/lib/utilsBundle');
const rellena = (f) => (f.type === 'object' ? Object.fromEntries(Object.entries(f.properties).map(([k, v]) => [k, rellena(v)])) : f.type === 'array' ? Array.from({ length: f.minItems ?? 1 }, (_, i) => (f.items.enum ? f.items.enum[i % f.items.enum.length] : rellena(f.items))) : f.enum?.[0] ?? (/Cómo lo hace/.test(f.description) ? 'Palabra '.repeat(70) : "Lo que diría la IA', "));
const LEE = `import json, sys
from pptx import Presentation
print(json.dumps([{'titulo': s.shapes.title.text_frame.text, 'textos': [x.text_frame.text for x in s.shapes if x.has_text_frame], 'fotos': sum(x.shape_type == 13 for x in s.shapes), 'notas': s.notes_slide.notes_text_frame.text} for s in Presentation(sys.argv[1]).slides]))`;

test('hace un PowerPoint editable con lo que ya se sabe del proyecto, y la demostración solo lleva pasos comprobados', async () => {
  const d = await mkdtemp(join(tmpdir(), 'defensa-')), pon = async (f, x) => { await mkdir(dirname(join(d, f)), { recursive: true }); await writeFile(join(d, f), typeof x === 'string' || Buffer.isBuffer(x) ? x : JSON.stringify(x)); };
  const pinta = (gris) => PNG.sync.write(Object.assign(new PNG({ width: 390, height: 844 }), { data: Buffer.alloc(390 * 844 * 4, gris) })), foto = pinta(200), tienda = pinta(90);
  await pon('app/package.json', { dependencies: { '@capacitor/camera': '8' } });
  await pon('app/src/api.ts', "export const pide = () => fetch('/api/pedidos', { method: 'POST' });\n"); await pon('backend/src/Pedidos.php', "<?php\n#[Route('/api/pedidos')]\nclass Pedidos {}\n");
  for (const f of ['tapa.png', 'app-1.png', 'base-de-datos-1.png']) await pon(`memoria/${f}`, foto);
  await pon('memoria/app-2.png', tienda); await pon('memoria/dibujo.png', foto); await pon('memoria/dibujo.svg', '<svg xmlns="http://www.w3.org/2000/svg" width="40" height="30"/>');
  const comun = { que: 'Una parte', tecnologias: [{ nombre: 'typescript', titulo: 'TypeScript', version: '5', para: 'El código' }, { nombre: 'lottie', titulo: 'Lottie', version: '1', para: 'Lo que se mueve' }, { nombre: '@angular', titulo: 'Angular', version: '22', para: 'Las pantallas' }, { nombre: 'leaflet', titulo: 'Leaflet', version: '1', para: 'El mapa' }], tablas: [], areas: [], api: [], pantallas: [], pruebas: [], codigo: [] };
  await pon('memoria/memoria.json', { nombre: 'Mi tienda', que: 'Una tienda', hace: ['Comprar'], marca: 'rgb(40 90 120)', movil: true, portada: 'tapa.png', dibujos: ['dibujo.svg', 'dibujo.png'], partes: [
    { ...comun, nombre: 'backend', tipo: 'Servidor con Symfony', tablas: ['cliente', 'pedido'].map((nombre) => ({ nombre, que: 'Guarda cosas', columnas: [] })), areas: [{ nombre: '', tablas: ['cliente', 'pedido'] }], api: [{ titulo: 'Pedidos', archivo: 'src/Pedidos.php', llamadas: [{ metodo: 'POST', ruta: '/api/pedidos', que: 'Crea un pedido' }] }], codigo: [{ archivo: 'src/Pedidos.php', que: 'Los pedidos' }] },
    { ...comun, nombre: 'app', tipo: 'Web con Angular', pantallas: [{ ruta: '/entrar', nombre: 'Entrar', que: 'Entra', foto: 'app-1.png' }, { ruta: '/tienda', nombre: 'Tienda', que: 'Compra', foto: 'app-2.png' }], codigo: [{ archivo: 'src/api.ts', que: 'Llama al servidor' }], pruebas: [{ archivo: 'src/api.spec.ts', nombres: ['pide', 'cobra'], mal: 0, que: `Que pide bien ${'y muchas cosas más '.repeat(20)}` }] }] });
  await pon('manual/manual.json', { nombre: 'Mi tienda', apartados: [{ titulo: 'Entrar', para: 'Para entrar', final: 'Se ve la tienda', ruta: '/tienda', foto: 'fin.png', escenas: [{ ruta: '/entrar', pasos: [{ dicho: 'En «Email» escribe «demo@x.es»' }] }] }, { titulo: 'Comprar', para: 'Para comprar', tras: 0, final: 'Está en la cesta', ruta: '/cesta', foto: 'fin.png', escenas: [{ ruta: '/tienda', pasos: [{ dicho: 'Pulsa «Comprar»' }, { dicho: 'Pulsa «Pagar»' }] }] }, { titulo: 'Alquilar', para: 'Para alquilar', tras: 0, final: 'Está alquilado', ruta: '/tienda', foto: 'fin.png', escenas: [{ ruta: '/tienda', pasos: [{ dicho: 'Pulsa «Alquilar»' }] }] }] }); await pon('manual/fin.png', foto);
  const preguntas = [], sale = await defensa({ memoria: join(d, 'memoria'), carpetas: [join(d, 'backend'), join(d, 'app')], manual: join(d, 'manual'), cuenta: 'demo@x.es', sesion: { fallos: [{ titulo: 'El filtro no filtra' }, { titulo: 'Uno ya arreglado', ahora: { estado: 'ya no' } }] }, destino: join(d, 'sale'), minutos: 10, avisa() {}, pide: async (t, f, forma) => { preguntas.push([t, forma, f]); const r = rellena(forma); if (r.elegidos) r.elegidos = ['Comprar', 'Alquilar']; return r.elegidas?.[0].cual ? { ...r, elegidas: ['Tienda', 'Entrar', 'Tienda'].map((cual) => ({ cual, pie: 'Se compra.' })) } : r; } });
  assert.deepEqual(sale.mal, []);
  const dias = JSON.parse(execFileSync('python', ['-X', 'utf8', '-c', LEE, sale.pptx], { encoding: 'utf8' })), hechas = JSON.parse(await readFile(join(d, 'sale', 'defensa.json'), 'utf8')).dias;
  assert.deepEqual(hechas.map((x) => x.tipo), ['portada', 'que', 'pantallas', 'partes', 'tecnologias', 'datos', 'camino', 'demo', 'decisiones', 'pruebas', 'mejoras', 'fin']);
  assert.deepEqual(dias.map((x) => x.titulo.replace(/\s+/g, ' ')), hechas.map((x) => x.titulo));
  assert.equal(hechas[3].titulo, 'Un servidor con Symfony y una web con Angular', 'cuántas partes hay lo dice el programa, que no se equivoca');
  assert.ok(preguntas.some(([t, , f]) => /dibujo/.test(t) && f.length === 1 && f[0].equals(foto))); assert.match(preguntas.at(-1)[0], /\[partes\] [^\n]*Lo que se ve en el dibujo: Lo que diría la IA/); assert.match(preguntas.at(-1)[0], /\[datos\] [^\n]*cliente, pedido/);
  assert.ok(!JSON.stringify(preguntas[0][1].properties.tecnologias).includes('TypeScript'), 'lo que trae cualquier proyecto recién creado no se elige');
  assert.ok(preguntas.some(([t]) => t.includes('la cámara (app/package.json)')), 'dice en qué archivos se usa');
  assert.equal(Math.round(hechas.reduce((s, x) => s + x.segundos, 0) / 60), 10);
  const demo = dias[7]; assert.match(demo.notas, /^«demo@x\.es» es [^\n]*de mentira[^\n]*\n\nComprar\n1\. En «Email» escribe «demo@x\.es»\n2\. Pulsa «Comprar»\n3\. Pulsa «Pagar»\nSe ve: Está en la cesta\n\nAlquilar\n1\. Ve a la pantalla «Tienda»\n2\. Pulsa «Alquilar»\nSe ve: Está alquilado/, 'lo que hace falta antes también se dice, y no se entra dos veces');
  assert.deepEqual([dias[2].fotos, demo.fotos, dias[5].fotos, dias[3].fotos], [2, 1, 1, 1], 'la misma pantalla no sale dos veces'); assert.ok(dias[9].titulo.startsWith('2 pruebas automáticas, y pasan todas')); assert.ok(dias[1].notas);
  assert.deepEqual(await readFile(join(d, 'sale', hechas[0].foto)), tienda, 'la portada enseña la pantalla que mejor lo cuenta, no la de entrar');
  assert.ok(dias.every((x) => [x.titulo, ...x.textos, x.notas].every((t) => !/[',.]\s*$/.test(t) || /(Palabra|manual\.)\s*$/.test(t))), 'sin comillas sueltas ni puntos al final'); assert.ok(dias[8].textos.some((t) => /(Palabra ?){70}/.test(t)), 'lo que no cabe, sale más pequeño');
  assert.ok(!dias[9].textos.some((t) => t.includes('muchas cosas'))); assert.match(demo.notas, /móvil de verdad[^]*- La cámara: Lo que diría la IA/); assert.ok(demo.textos.includes('Con el móvil en la mano: la cámara'));
  const textos = preguntas.map(([t]) => t); assert.ok(preguntas.every(([, f]) => Object.keys(f.properties).at(-1) === 'titulo' || !f.properties.titulo), 'el título se pone cuando ya se sabe lo que lleva');
  assert.ok(textos.some((t) => t.includes('- El filtro no filtra')) && !textos.some((t) => t.includes('Uno ya arreglado')), 'lo que ya está arreglado no es algo por mejorar');
  assert.ok(textos.some((t) => t.includes('app/src/api.ts') && t.includes('backend/src/Pedidos.php') && t.includes("method: 'POST'")), 'para contar una petición lee los archivos por donde pasa');
  for (const f of [sale.pdf, sale.guion]) assert.equal((await readFile(f)).subarray(0, 5).toString(), '%PDF-');
  assert.doesNotMatch(await readFile(sale.html, 'utf8'), /undefined|NaN|\[object/);
});
