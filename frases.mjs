// Los pasos, dichos como se los diría una persona a otra. Cada función va suelta, sin pedir nada de fuera, porque se meten también en el botón «Algo no va» y en la extensión del navegador.

/** El texto, listo para ponerlo dentro de una página sin que se confunda con ella. */
export const seguro = (t) => String(t).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
/** Hace un `di` con esas frases: di`Faltan ${3} pasos` busca «Faltan {0} pasos» y pone los huecos donde diga la otra lengua. Si falta la frase, sale como está escrita. También se mete dentro de las páginas. */
export const traductor = (frases) => (t, ...v) => { const clave = t.raw ? t.reduce((s, x, i) => `${s}{${i - 1}}${x}`) : t; return (Object.hasOwn(frases, clave) ? frases[clave] : clave).replace(/\{(\d)\}/g, (_, i) => v[i] ?? ''); };

/** Da `frasea`, que dice un paso en el idioma de ese `di`, y `TUYO`, lo que se pone en lugar de lo que es de cada uno: no se escribe su contraseña, se dice que ahí va la suya. */
export function fraseador(di) {
  const TUYO = { __proto__: null, clave: di`tu contraseña`, codigo: di`el código que te llegue`, tarjeta: di`los datos de tu tarjeta`, iban: di`tu número de cuenta`, dni: di`tu DNI`, correo: di`tu correo`, telefono: di`tu teléfono`, cp: di`tu código postal`, direccion: di`tu dirección`, nacimiento: di`tu fecha de nacimiento`, apellidos: di`tus apellidos`, usuario: di`tu usuario`, nombre: di`tu nombre` };
  const TECLA = { __proto__: null, Enter: di`Intro`, Escape: 'Esc', Win: 'Windows', ArrowDown: di`Flecha abajo`, ArrowUp: di`Flecha arriba` }, corta = (s, n) => (s.length > n ? `${s.slice(0, n)}…` : s);
  const sinIconos = (t) => t.replace(/[\p{Co}\p{So}\u{FE0F}\u{200D}]/gu, '').replace(/\s+/g, ' ').replace(/« /g, '«').replace(/ »/g, '»').trim();
  const llamado = (en) => { const t = en.split(' › ').at(-1).replace(/ #\d+$/, '').replace(/^[a-z]+\s+(?=")/, '').replace(/^"(.*)"/s, '$1').replace(/\s*:\s*$/, '').trim(); return t && !/^#\d+$/.test(t) ? di`«${t}»` : ''; };
  function frasea({ accion, en = '', letrero, texto = '', dato, a = '', veces = 1, intro, hasta, pestana, baja, mudo }) {
    const solo = sinIconos(letrero ? `«${letrero}»` : llamado(en)), sinNombre = !/«.*[\p{L}\d].*»/u.test(solo), q = corta(solo, 90), rol = /^\w+/.exec(en)?.[0];
    const pon = dato ? TUYO[dato] ?? di`ese dato` : di`«${corta(texto.replace(/\s+/g, ' ').trim(), 120)}»`, bis = veces === 2 ? ` ${di`dos veces`}` : veces > 2 ? ` ${di`${veces} veces`}` : '';
    const dicho = {
      __proto__: null, // si no, algo que se llame «constructor» encontraría el que traen todos los objetos
      pulsa: () => (sinNombre ? di`Pulsa aquí` : rol === 'checkbox' || rol === 'switch' ? di`Marca o desmarca ${q}` : rol === 'radio' || rol === 'option' ? di`Elige ${q}` : di`Pulsa ${q}`) + bis,
      doble: () => (sinNombre ? di`Haz doble clic aquí` : di`Haz doble clic en ${q}`), menu: () => (sinNombre ? di`Haz clic derecho aquí` : di`Haz clic derecho en ${q}`),
      selecciona: () => di`Selecciona ${pon}`,
      escribe: () => (mudo ? (sinNombre ? di`Escribe aquí` : di`Escribe en ${q}`) : hasta ? (sinNombre ? di`Muévelo hasta ${pon}` : di`Mueve ${q} hasta ${pon}`) : !dato && !texto ? (sinNombre ? di`Borra lo que pone aquí` : di`Borra lo que pone en ${q}`) : sinNombre ? di`Escribe aquí ${pon}` : di`En ${q} escribe ${pon}`),
      elige: () => (sinNombre ? di`Elige aquí ${pon}` : di`En ${q} elige ${pon}`), tecla: () => di`Pulsa la tecla ${TECLA[texto] ?? texto.replace('Control', 'Ctrl')}` + bis,
      sube: () => (sinNombre ? di`Pulsa aquí y elige tu archivo` : di`Pulsa ${q} y elige tu archivo`), arrastra: () => di`Arrastra ${q} hasta ${corta(sinIconos(llamado(a)), 90)}`,
      ve: () => di`Entra en ${texto.replace(/^https?:\/\/(www\.)?|\/$/g, '')}`, atras: () => di`Vuelve atrás`, recarga: () => di`Recarga la página`,
    }[accion]?.() ?? (accion ? String(accion) : di`Haz aquí un paso que no sé contar`);
    return dicho + (intro ? ` ${di`y pulsa Intro`}` : '') + (pestana ? `. ${di`Se abre otra pestaña`}` : '') + (baja ? `. ${di`Se descarga «${baja}»`}` : '');
  }
  return { TUYO, frasea };
}

/** Añade a la lista un paso recién oído. Lo que se va escribiendo en una caja es un solo paso, y pulsar tres veces lo mismo, también. */
export function junta(l, { que, momento, otra, ...paso }) {
  const u = l.at(-1), DE_CAJA = ['escribe', 'elige'], mismo = u?.quien === paso.quien;
  if (DE_CAJA.includes(paso.accion)) { const i = l.findLastIndex((p) => p.quien === paso.quien && p.accion === paso.accion); if (i > l.findLastIndex((p) => !DE_CAJA.includes(p.accion))) { l[i] = paso; return l; } }
  else if (mismo && paso.accion === 'tecla' && paso.texto === 'Enter' && u.accion === 'escribe') { u.intro = true; return l; }
  else if (mismo && u.accion === paso.accion && ['pulsa', 'tecla'].includes(paso.accion) && u.texto === paso.texto) { if (otra && /^"/.test(paso.en)) u.accion = 'doble'; else u.veces = (u.veces ?? 1) + 1; return l; }
  else if (mismo && paso.accion === 'sube' && u.accion === 'pulsa') l.pop();
  l.push(paso); return l;
}
