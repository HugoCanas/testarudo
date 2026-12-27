// node --test oye.test.mjs
import assert from 'node:assert/strict';
import { it } from 'node:test';
import { lanza } from './ajustes.mjs';
import { oye } from './oye.mjs';

const TODO = `<style>.x::before{content:"★ "}</style><label>Clave<input type=password></label><label>Foto<input type=file></label><input placeholder="Buscar" type=search><label>Día<input type=date></label><label>Color<input type=color></label><select aria-label="Talla"><option>S</select><select multiple aria-label="Varios"><option>S</select>
<button><svg viewBox="0 0 1 1"><title>Cerrar</title></svg></button><button><img alt="Lupa" src="data:,"> Buscar</button><button><span>Uno</span><span>Dos</span><div>Tres</div></button><button><span style="display:inline-block">Uno</span><span>Dos</span></button><button class=x>Favorito</button><div role=button tabindex=0 aria-label="Menú">☰</div>
<a href="#">Ver <b>más</b></a><label><input type=checkbox> Acepto las <a href="#c">condiciones</a></label><input type=submit><input type=range aria-label=Volumen><div contenteditable role=textbox aria-label=Nota>hola</div><button title="Borrar">🗑</button><button title="Subir"></button><button disabled>No</button><label for=k>Con <i>cursiva</i> y <span hidden>oculto</span></label><input id=k>
<span id=t>Mi título</span><button aria-labelledby="t u">X</button><b id=u hidden>escondido</b><input list=l aria-label=Ciudad><datalist id=l><option>Bilbao</datalist><input type=number title=Cuántos><div role=tab>Pestaña <span aria-hidden=true>▼</span></div><div role=switch aria-checked=true>Oscuro</div><button>Repetido</button><button>Repetido</button><textarea placeholder="Cuenta algo"></textarea>`;

it('llama a cada cosa igual que la buscarán después las manos', async () => {
  const n = await lanza();
  try {
    const p = await n.newPage(); await p.setContent(TODO); await p.evaluate(`(${oye})(() => {})`);
    const mal = await p.evaluateHandle(() => [...document.querySelectorAll('a,button,input,select,textarea,[role]')]).then((l) => l.getProperties()).then((l) => Promise.all([...l.values()].map(async (h) => {
      const e = h.asElement(), [r, nombre] = await e.evaluate((x) => [window.testarudoOye.rol(x), window.testarudoOye.nombre(x)]), hay = await p.getByRole(r, nombre ? { name: nombre, exact: true } : {}).evaluateAll((l, x) => l.includes(x), e);
      return hay ? undefined : `${r} "${nombre}": ${await e.evaluate((x) => x.outerHTML)}`;
    })));
    assert.deepEqual(mal.filter(Boolean), []);
    assert.deepEqual(await p.evaluate(() => [...document.querySelectorAll('button')].slice(-2).map((e) => window.testarudoOye.dicho(e))), ['button "Repetido" #1', 'button "Repetido" #2']);
  } finally { await n.close(); }
});

it('un toque en un texto cualquiera solo es un paso si hace algo él, no si lo hace lo que se toca después', async () => {
  const n = await lanza();
  try {
    const p = await n.newPage(), oidos = []; await p.exposeFunction('cuenta', (x) => { if (x.que === 'paso') oidos.push(`${x.accion} ${x.en}`); });
    await p.route('**/*', (r) => r.fulfill({ contentType: 'text/html', body: '<h1>Panes</h1><div onclick="this.after(document.createElement(\'hr\'))">Ficha</div><a href="/otra">Seguir</a>' })); await p.goto('http://web.test/'); await p.evaluate(`(${oye})(window.cuenta)`);
    await p.locator('div').click(); await p.waitForTimeout(220); assert.deepEqual(oidos, ['pulsa "Ficha"']);
    await p.locator('h1').click(); await p.locator('a').click(); await p.waitForURL('**/otra'); await p.waitForTimeout(100); assert.deepEqual(oidos.slice(1), ['pulsa link "Seguir"'], 'el título no ha hecho nada');
  } finally { await n.close(); }
});
