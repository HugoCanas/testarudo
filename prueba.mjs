// Unos pasos convertidos en una prueba de Playwright: se deja en el proyecto y avisa si vuelve a fallar. Vale para lo que se enseñó una vez y para lo que ha contado alguien con «Algo no va».
// node prueba.mjs ARCHIVO.spec.js   → la pasa, sin tener que instalar nada en el proyecto
import { execFile } from 'node:child_process';
import { cp, mkdir, writeFile } from 'node:fs/promises';
import { realpathSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { aparte, pide, tira } from './ajustes.mjs';
import { di } from './idioma.mjs';

/** Lo que se pone donde la persona puso lo suyo. Lo de verdad se da en variables: TESTARUDO_CORREO, TESTARUDO_CLAVE… */
export const DE_PRUEBA = { correo: 'prueba@example.com', telefono: '600000000', cp: '48001', direccion: 'Calle Mayor 1', nacimiento: '1990-01-31', apellidos: 'Prueba Prueba', nombre: 'Prueba', dni: '00000000T' };
/** Y donde haría falta algo que solo sabe ella, con tal de poder seguir. */
export const INVENTADO = { ...DE_PRUEBA, clave: 'Prueba-1234', usuario: 'prueba', codigo: '000000', tarjeta: '4242 4242 4242 4242', iban: 'ES9121000418450200051332' };
const t = (x) => `'${JSON.stringify(String(x)).slice(1, -1).replace(/\\"/g, '"').replace(/'/g, "\\'")}'`, enUna = (x) => String(x).replace(/[\s\u2028\u2029]+/g, ' ').trim();
const PIXEL = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
/** Cómo se busca con Playwright lo mismo que toca ese paso. */
function sitio(en = '', sel, marco) {
  const [, rol, nombre, n] = /^([a-z]+) "(.*?)"(?: #(\d+))?$/s.exec(en) ?? [], letra = /^"(.+)"$/s.exec(en)?.[1], raiz = marco ? 'marco' : 'pagina';
  if (nombre) return `${raiz}.getByRole(${t(rol)}, { name: ${t(nombre)}, exact: true })${n ? `.nth(${n - 1})` : ''}`;
  return letra && !letra.endsWith('…') ? `${raiz}.getByText(${t(letra)}, { exact: true }).first()` : `${raiz}.locator(${t(sel || 'body')})`;
}

/**
 * El archivo entero. `para` es el paso en el que hay que quedarse, sin darlo. `nada` dice que el último paso no hacía nada y tendría que hacer algo, y `pone`, lo que se tiene que leer al acabar.
 * Lo personal va en variables, con algo inventado por si no están.
 */
export function enPlaywright({ titulo, cuenta = '', casa, pasos, frases = [], para, nada, pone = [], equipo }) {
  const valor = (p) => (p.dato ? `process.env.TESTARUDO_${p.dato.toUpperCase()} ?? ${t(INVENTADO[p.dato] ?? '')}` : t(p.texto ?? '')), usa = [];
  const linea = (p) => {
    const s = sitio(p.en, p.sel, p.marco), repite = (x) => (p.veces > 1 ? `for (let i = 0; i < ${p.veces}; i++) await ${x};` : `await ${x};`), intro = p.intro ? `\n  await pagina.keyboard.press('Enter');` : '';
    if (p.marco) usa.push(p.marco);
    const marco = p.marco ? `marco = pagina.frames().find((f) => f.url().startsWith(${t(p.marco)}));\n  ` : '';
    const de = { ve: () => `await pagina.goto(${t(p.texto)});`, atras: () => 'await pagina.goBack();', recarga: () => 'await pagina.reload();', tecla: () => repite(`pagina.keyboard.press(${t(p.texto)})`), pulsa: () => repite(/^(checkbox|radio|switch) /.test(p.en) ? `${s}.evaluate((e) => (e.labels?.[0] ?? e).click())` : `${s}.click()`), /* una casilla dibujada a mano no se ve: se pulsa su letrero */ doble: () => `await ${s}.dblclick();`, menu: () => `await ${s}.click({ button: 'right' });`,
      escribe: () => `await ${s}.fill(${/spinbutton/.test(p.en ?? '') && /^-?\d+,\d+$/.test(p.texto ?? '') ? valor({ ...p, texto: p.texto.replace(',', '.') }) : valor(p)});`, elige: () => `await ${s}.selectOption([${(p.entre?.es === p.texto ? [p.texto] : (p.texto ?? '').split(', ')).map((x) => `{ label: ${t(x)} }`).join(', ')}]);`, arrastra: () => `await ${s}.dragTo(${sitio(p.a, p.aSel, p.marco)});`,
      sube: () => `await ${s}.setInputFiles([${(p.archivo || 'prueba.txt').split(', ').map((x) => (/\.(png|jpe?g|webp|gif)$/i.test(x) ? `{ name: ${t(x)}, mimeType: 'image/png', buffer: Buffer.from('${PIXEL}', 'base64') }` : `{ name: ${t(x)}, mimeType: 'text/plain', buffer: Buffer.from('Prueba') }`)).join(', ')}]);` }[p.accion]?.() ?? '';
    return marco + (p.pestana ? `[pagina] = await Promise.all([pagina.waitForEvent('popup'), (async () => { ${de.replace(/\n\s*/g, ' ')} })()]);` : de) + intro;
  };
  const van = para === undefined ? pasos : pasos.slice(0, para), ojo = nada && van.length ? van.length - 1 : -1, cambia = van.some((p) => p.pestana);
  const cuerpo = van.map((p, i) => `  // ${i + 1}. ${enUna(frases[i] ?? '')}\n${i === ojo ? "  const antes = await pagina.locator('body').ariaSnapshot();\n" : ''}  ${linea(p)}\n${i === ojo ? `  await expect.poll(() => pagina.locator('body').ariaSnapshot(), ${t(di`Al hacerlo tiene que pasar algo`)}).not.toBe(antes);\n` : ''}`).join('');
  const opciones = equipo && { viewport: { width: equipo.vista[0], height: equipo.vista[1] }, ...(equipo.oscuro && { colorScheme: 'dark' }), ...(equipo.lengua && { locale: equipo.lengua }), ...(equipo.dedo && { hasTouch: true }) };
  return `// ${di`Hecho con Testarudo.`} ${di`Se pasa con`}: npx playwright test\nimport { expect, test } from '@playwright/test';\n${opciones ? `\ntest.use(${JSON.stringify(opciones).replace(/"(\w+)":/g, ' $1: ').replace(/"/g, "'").replace(/,\s*/g, ', ').replace(/\}/g, ' }')});\n` : ''}
${cuenta ? `// ${enUna(cuenta).slice(0, 300)}\n` : ''}test(${t(enUna(titulo).slice(0, 120))}, async ({ page }) => {
  ${cambia ? 'let' : 'const'} pagina = page;${usa.length ? '\n  let marco;' : ''}
  const errores = []; page.context().on('weberror', (e) => errores.push(e.error().message));
  await pagina.goto(${t(casa)});
${cuerpo}${para === undefined ? '' : `  // ${di`Aquí se para: el paso siguiente enviaría algo.`} ${enUna(frases[para] ?? '')}\n  await expect(${sitio(pasos[para].en, pasos[para].sel, pasos[para].marco)}).toBeEnabled();\n`}${pone.length ? `  await expect(pagina.getByText(${t(pone[0])}).first()).toBeVisible();\n` : '  await pagina.waitForTimeout(1000);\n'}  expect(errores, ${t(di`La web no tiene que dar errores`)}).toEqual([]);
});
`;
}

/** Pasa esa prueba con Playwright en una carpeta aparte, como si estuviera en un proyecto: [0 si ha ido bien, lo que ha dicho]. */
export async function pasa(prueba) {
  const suyo = aparte('prueba'), pw = dirname(pide.resolve('playwright/package.json')), suya = join(suyo, 'node_modules', '@playwright', 'test');
  try {
    await mkdir(suya, { recursive: true }); await writeFile(join(suya, 'package.json'), '{"name":"@playwright/test","type":"module","exports":"./index.js"}'); await writeFile(join(suya, 'index.js'), `export * from ${JSON.stringify(pathToFileURL(join(pw, 'test.mjs')).href)};`);
    await writeFile(join(suyo, 'package.json'), '{"type":"module"}'); await cp(prueba, join(suyo, 'esta.spec.js'));
    return await new Promise((ok) => { execFile(process.execPath, [join(pw, 'cli.js'), 'test', '--reporter=line', '--trace=off', '--timeout=15000'], { cwd: suyo, env: { ...process.env, CI: '', NODE_TEST_CONTEXT: '' }, maxBuffer: 1e8 }, (e, bien, mal) => ok([e ? e.code || 1 : 0, (bien + mal).replace(/\x1b\[[0-9;]*[A-Za-z]/g, '')])); });
  } finally { await tira(suyo); }
}

if (process.argv[1] && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) { const [mal, dice] = await pasa(resolve(process.argv[2])); console.log(dice); process.exitCode = mal ? 1 : 0; }
