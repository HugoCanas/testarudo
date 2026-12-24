// node --test examina.test.mjs
import assert from 'node:assert/strict';
import { mkdir, mkdtemp, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { it } from 'node:test';
import { codigo } from './codigo.mjs';
import { evidencia, mesa } from './examina.mjs';
import { pintaExamen } from './informe.mjs';
import { prepara } from './manos-web.mjs';
import { cuaderno } from './testarudo.mjs';

it('guarda el resultado de cada punto con su prueba, y no deja darlo sin ella', async () => {
  const d = await mkdtemp(join(tmpdir(), 'testarudo-')), web = join(d, 'web'), clave = `AIza${'x'.repeat(35)}`;
  await mkdir(web);
  await writeFile(join(web, 'index.html'), `<!doctype html><title>x</title><h1>Notas</h1><button onclick="p.textContent='Guardado'">Guardar</button><p id="p"></p><!--\n${clave} --><p style="margin-top:3000px">Al final del todo</p>${'\n'.repeat(30)}<script>/* bastante más abajo */</script>`); await mkdir(join(web, 'src')); await writeFile(join(web, 'src', 'notas.js'), `${'\n'.repeat(49)}export const guarda = 'aquí se guarda';`);
  const { donde, cierra } = await prepara(web, join(d, 'copia'));
  try {
    const c = cuaderno(donde), cod = codigo(web), lista = [{ que: 'Guarda la nota', cita: 'Se puede guardar <una> nota' }, { que: 'Usa una base de datos', cita: 'Con SQLite', vale: 2 }, { que: 'Otro', cita: 'Otro' }], m = mesa(c, cod, lista, [1, 2]);
    await m.usar({ pasos: [{ accion: 'pulsa', en: 'Guardar' }, { accion: 'recarga' }] });
    const da = async (a) => (await m.dictamen({ porque: 'Lo he visto', ...a })).texto;
    assert.match(await da({ punto: 3, resultado: 'cumple', pasada: 1 }), /no te toca/);
    assert.match(await da({ punto: 1, resultado: 'cumple' }), /Falta la prueba/);
    assert.match(await da({ punto: 1, resultado: 'cumple', pasada: 7 }), /no existe/);
    assert.match(await da({ punto: 1, resultado: 'cumple', porque: 'Se guarda (notas.js:50) y se ve. En otro.js no hay nada', pasada: 1, paso: 1 }), /Guardado el punto 1\. Te quedan: 2/);
    assert.match(lista[0].prueba.pasos.at(-1).sale, /Guardado/); // la prueba acaba en el paso que ha dicho, antes de recargar
    assert.equal(lista[0].prueba.pasos.length, 1);
    assert.match(evidencia(lista[0]), /1\. Pulsa «Guardar» → [^]*Al final del todo/, 'quien revisa lee también lo que no cabe en la foto');
    assert.match(evidencia(lista[0]), /src\/notas\.js, líneas 10 a 50 de 50:[^]*aquí se guarda/, 'y los archivos que cita la explicación');
    assert.equal(lista[0].prueba.codigo, undefined);
    assert.match(await da({ punto: 2, resultado: 'falta', buscado: 'sqlite', archivo: 'index.html', linea: 2 }), /responde FIN/);
    assert.match(lista[1].prueba.busca, /no está en el código/);
    assert.match(evidencia(lista[1]), /no está en el código[^]*bastante más abajo|bastante más abajo[^]*no está en el código/, 'y más código que el que sale en la página');
    assert.doesNotMatch(lista[1].prueba.codigo, /bastante más abajo/);
    assert.doesNotMatch(evidencia(lista[1]) + lista[1].prueba.codigo + (await m.busca({ texto: 'aiza' })).texto, /xxxxx/, 'las claves no salen');
    await writeFile(join(d, 'examen.json'), JSON.stringify({ nombre: 'web', minutos: 1, puntos: lista.slice(0, 2).map((p) => ({ ...p, prueba: { ...p.prueba, foto: undefined } })) }));
    assert.match(await readFile(await pintaExamen(d), 'utf8'), /Cumple 1 de 2[^]*1 falta[^]*Se puede guardar &#60;una&#62; nota/);
  } finally { cierra(); }
});
