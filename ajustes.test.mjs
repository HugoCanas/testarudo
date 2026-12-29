// node --test ajustes.test.mjs
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdir, readdir, readFile, utimes, writeFile } from 'node:fs/promises';
import { basename, join } from 'node:path';
import { after, it } from 'node:test';
import { aparte, candado, carpetaNueva, guardaEntero, lanzaDeFuera, lanzaEncerrado, pide, tira } from './ajustes.mjs';

const D = aparte('ajustes'), { chromium } = pide('playwright'), abre = chromium.launch, caja = process.env.TESTARUDO_SIN_CAJA; delete process.env.TESTARUDO_SIN_CAJA;
after(async () => { chromium.launch = abre; if (caja !== undefined) process.env.TESTARUDO_SIN_CAJA = caja; await tira(D); });

it('el candado: solo entra uno, no cuenta el de un programa que ya no está, y nadie suelta el de otro', async () => {
  const f = join(D, 'candado'), suelta = await candado(f); assert.equal(await candado(f), undefined); setTimeout(suelta, 400); const otra = await candado(f, 5000); assert.ok(otra, 'espera a que lo suelten'); await suelta(); assert.ok(existsSync(f), 'el primero ya no puede soltar el del segundo'); await otra(); assert.ok(!existsSync(f));
  const { pid } = spawnSync(process.execPath, ['-e', '']); await writeFile(f, String(pid)); const t = Date.now(), mia = await candado(f, 5000); assert.ok(mia && Date.now() - t < 2000, 'el que lo tenía se cerró de golpe'); await mia();
  await writeFile(f, `${process.pid} otro`); assert.equal(await candado(f), undefined, 'el que lo tiene sigue en marcha'); await utimes(f, new Date(), new Date(Date.now() - 21 * 60000)); const vieja = await candado(f, 5000); assert.ok(vieja, 'a los veinte minutos ya no cuenta'); await vieja();
});

it('lo que se guarda se cambia de una vez, y si no se puede no deja restos', async () => {
  const f = join(D, 'entero.json'); await Promise.all(Array.from({ length: 30 }, (_, i) => guardaEntero(f, `${i}`.repeat(5000), { mode: 0o600 }))); assert.match(await readFile(f, 'utf8'), /^(\d+?)\1*$/); assert.deepEqual((await readdir(D)).filter((x) => x.startsWith('entero')), ['entero.json']);
  await mkdir(join(D, 'ocupado', 'dentro'), { recursive: true }); await assert.rejects(guardaEntero(join(D, 'ocupado'), 'x')); assert.deepEqual((await readdir(D)).filter((x) => x.startsWith('ocupado')), ['ocupado']);
});

it('una carpeta nueva no pisa la que ya hay', () => { assert.deepEqual([1, 2, 3].map(() => basename(carpetaNueva(join(D, 'informes', 'a')))), ['a', 'a-2', 'a-3']); });

it('una web de fuera se abre encerrada; donde no se puede, como siempre; y si falla otra cosa, no se esconde', async () => {
  const pedidos = [], con = (f) => { pedidos.length = 0; chromium.launch = async (o) => { pedidos.push(!!o.chromiumSandbox); return f(o); }; }, falla = (t) => { throw new Error(t); };
  con(() => 'nav'); assert.equal(await lanzaDeFuera(), 'nav'); assert.deepEqual(pedidos, [true]);
  con((o) => (o.chromiumSandbox ? falla('No usable sandbox!') : 'sin caja')); assert.equal(await lanzaDeFuera(), 'sin caja'); assert.deepEqual(pedidos, [true, true, true, false]); await assert.rejects(lanzaEncerrado(), /no se puede encerrar/, 'lo de «¿Me fío?» sigue sin abrirse');
  con(() => falla('se ha roto')); await assert.rejects(lanzaDeFuera(), /se ha roto/); assert.deepEqual(pedidos, [true]);
  // Y lo que se aconseja es la versión que se usa, que es la única que vale
  con(() => falla("Executable doesn't exist")); const orden = `npx -y playwright@${pide('playwright/package.json').version} install chromium`; for (const f of [lanzaEncerrado, lanzaDeFuera]) await assert.rejects(f(), (e) => e.message.endsWith(orden)); chromium.launch = abre;
  const sale = execFileSync(process.execPath, ['--input-type=module', '-e', `const { ffmpeg } = await import(${JSON.stringify(new URL('ajustes.mjs', import.meta.url).href)}); try { ffmpeg(); } catch (e) { console.log(e.message); }`], { encoding: 'utf8', env: { ...process.env, PLAYWRIGHT_BROWSERS_PATH: join(D, 'nada') } }); assert.ok(sale.trim().endsWith(orden.replace('chromium', 'ffmpeg')), sale);
});
