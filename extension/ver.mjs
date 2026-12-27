// La guía como la verá quien la reciba. En las páginas de una extensión no corre lo que va escrito dentro, así que se le da vida desde aquí.
import { textosDe, vida } from './comun/hoja.mjs';
import { lee } from './cajon.mjs';
import { entera } from './entera.mjs';
import { di, IDIOMA } from './lengua.mjs';

const x = await lee(Number(new URLSearchParams(location.search).get('id')));
if (!x) document.body.textContent = di`Esto ya no está: se ha borrado.`;
else {
  const d = new DOMParser().parseFromString(await entera(x.g), 'text/html'); for (const s of d.querySelectorAll('script')) s.remove();
  document.documentElement.lang = IDIOMA; document.head.append(...d.head.querySelectorAll('meta[name],style')); document.title = d.title; document.body.style.cssText = d.body.style.cssText; document.body.replaceChildren(...d.body.childNodes); vida(textosDe(di));
}
