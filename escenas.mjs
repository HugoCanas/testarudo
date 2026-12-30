// Junta lo que alguien va haciendo en una web en escenas: una foto, y los pasos que se dan en ella. Sin pedir nada de fuera, porque lo usan la ventana de Enseña y la extensión del navegador.
const ESCRIBE = new Set(['escribe', 'elige']);

/**
 * Cada escena es { foto, mide, url, titulo, tapa, pasos: [{ paso, caja, envia }] }. Lo que se escribe y el botón que se pulsa después van en la misma foto, que es la de justo antes de pulsar: lo que veía la persona.
 * `h` es la pestaña, y sabe dar la foto de justo antes de un momento, h.antesDe(t), y la última, h.ultima(): cada una, { data, mide }.
 */
export function escenario() {
  const escenas = []; let abierta;
  const todos = () => escenas.flatMap((e) => e.pasos), cierra = () => { clearTimeout(abierta?.reloj); abierta = undefined; };
  const nueva = (h, m) => { const e = { h, url: m.url, titulo: m.titulo, pasos: [] }; escenas.push(e); return e; };
  const pon = (e, m, foto) => { Object.assign(e, { tapa: m.tapa, ...(foto && { foto: foto.data, mide: foto.mide }) }); for (const p of e.pasos) p.caja = m.cajas[p.quien] ?? p.caja; };
  return {
    escenas,
    /** Un paso recién oído, con cómo estaba la pantalla justo antes. */
    apunta(h, x, m) {
      const { accion, en, letrero, texto, dato, quien, sel, a, aSel, archivo, hasta, otra, marco, mudo, entre } = x, paso = { accion, en, ...(letrero && { letrero }), ...(texto !== undefined && { texto }), ...(dato && { dato }), ...(a && { a, aSel }), ...(archivo && { archivo }), ...(hasta && { hasta }), ...(marco && { marco }), ...(mudo && { mudo }), sel, ...(entre && { entre }) }, uno = { quien, paso, caja: m.caja, t: m.t, ...(m.punto && { punto: m.punto }) }, u = todos().at(-1);
      if (ESCRIBE.has(accion)) { // lo que se va escribiendo es un solo paso
        if (abierta && (abierta.h !== h || !abierta.pasos.every((p) => m.cajas[p.quien]))) cierra(); // lo de antes ya no se ve entero: otra foto
        abierta ??= nueva(h, m);
        const ya = abierta.pasos.find((p) => p.quien === quien && p.paso.accion === accion), e = abierta;
        if (ya) Object.assign(ya, { paso, t: m.t }); else abierta.pasos.push(uno);
        pon(e, m, e.foto ? undefined : h.antesDe(m.t));
        clearTimeout(e.reloj); e.reloj = setTimeout(() => pon(e, m, h.ultima()), 250);
        return;
      }
      if (accion === 'tecla' && texto === 'Enter' && abierta?.h === h && abierta.pasos.at(-1).quien === quien) { Object.assign(abierta.pasos.at(-1), { t: m.t }).paso.intro = true; pon(abierta, m, h.antesDe(m.t)); return void cierra(); }
      if (u?.quien === quien && u.paso.accion === accion && ['pulsa', 'tecla'].includes(accion) && u.paso.texto === texto) { // otra vez lo mismo: el «+» de una cantidad, o un doble clic en algo que no es un botón
        if (otra && /^"/.test(en)) u.paso.accion = 'doble'; else u.paso.veces = (u.paso.veces ?? 1) + 1;
        u.t = m.t; return;
      }
      if (u?.quien === quien && accion === 'sube' && u.paso.accion === 'pulsa') { u.paso = paso; return; }
      const cabe = abierta?.h === h && abierta.pasos.every((p) => m.cajas[p.quien]);
      if (!cabe) cierra();
      const e = abierta ?? nueva(h, m);
      e.pasos.push(uno); pon(e, m, h.antesDe(m.t)); cierra();
    },
    /** Ha llegado otra foto de esa pestaña: si se está escribiendo en ella, vale la nueva. */
    refresca(h) { const f = h.ultima(); if (abierta?.h === h && f) Object.assign(abierta, { foto: f.data, mide: f.mide }); },
    /** Ha ido a una página escribiendo su dirección, o ha vuelto atrás: no hay nada que enseñar en la foto. */
    va(h, { url, titulo, vuelta }) { cierra(); escenas.push({ h, url, titulo, pasos: [{ paso: vuelta ? { accion: 'atras' } : { accion: 've', texto: url }, caja: null }], tapa: [], sinFoto: true }); },
    /** El último paso que se dio como mucho tres segundos antes de `t`: es el que ha provocado lo que acaba de pasar. */
    deQuien: (t) => todos().findLast((p) => p.t <= t && t - p.t < 3000),
    /** El último paso, que se hizo en `quien`, era en realidad otra cosa: un doble clic, o llevarlo a otro sitio. Dice si lo ha encontrado. */
    corrige(quien, mas) { const u = todos().at(-1); if (u?.quien !== quien) return false; Object.assign(u.paso, mas); if (u.paso.veces > 1) u.paso.veces--; else delete u.paso.veces; return true; },
    /** Quita el último paso. En la web, lo hecho, hecho está. */
    quita() { cierra(); const e = escenas.at(-1); e?.pasos.pop(); if (e && !e.pasos.length) escenas.pop(); },
    /** Se acabó: lo que se estuviera escribiendo se queda con la última foto. */
    acaba() { clearTimeout(abierta?.reloj); if (abierta) pon(abierta, { tapa: abierta.tapa, cajas: {} }, abierta.h.ultima()); cierra(); return escenas.map(({ h, reloj, ...e }) => ({ ...e, sinFoto: !e.foto })); },
  };
}

/** La guía con lo que se le ha cambiado al retocarla: textos, pasos que se quitan y trozos que se tapan. */
export const conCambios = (g, x) => ({ ...g, titulo: x.titulo, que: x.que, ...(x.fallo && { fallo: { ...g.fallo, ...x.fallo } }), escenas: x.escenas.map((e) => ({ ...g.escenas[e.i], tapa: e.tapa, pasos: e.pasos.map((p) => ({ ...g.escenas[e.i].pasos[p.i], dicho: p.dicho, para: p.para })) })).filter((e) => e.pasos.length), final: { ...g.final, dicho: x.final.dicho, tapa: x.final.tapa } });

const COMPRA = /compra|paga|pedido|encarg|reserv|contrat|publica|borr|elimin|buy|pay|order|checkout|book|publish|delete|remove|devu[eé]lv|devolver|refund|\bmerge|fusionar|go live|en directo|\bimport(ar?|ing)?\b/i, ENVIA = /confirm|acepta|guarda|env[ií]a|suscri|apunt|inscri|reg[ií]str|send|submit|save|subscribe|sign.?up|accept/i;
/** Los pasos que compran, envían o borran algo. Entrar con la cuenta o buscar no cuentan. */
export const pesan = (l) => l.flatMap(({ paso, envia }, k) => (envia && ['pulsa', 'doble'].includes(paso.accion) && (COMPRA.test(paso.en) || (ENVIA.test(paso.en) && !l.slice(Math.max(0, k - 2), k).some((x) => x.paso.dato === 'clave'))) ? [k] : []));
/** Si ese control tiene pinta de comprar, enviar o borrar, aunque no se haya visto salir nada. */
export const suenaA = (en) => COMPRA.test(en) || ENVIA.test(en);
/** Hasta dónde se puede repetir solo: antes del primero de esos. */
export const dondePara = (escenas) => pesan(escenas.flatMap((e) => e.pasos))[0];
/** De lo grabado, la guía: con sus textos, lista para retocar. */
export function redacta({ escenas, final }, { titulo, donde }, { di, frasea }) {
  const l = escenas.map(({ foto, mide, url, titulo, tapa, pasos, sinFoto }) => ({ foto, mide, url, titulo, tapa, sinFoto, pasos: pasos.map(({ paso, caja, envia }) => ({ dicho: frasea(paso), paso, caja, ...(envia && { envia }) })) })), n = dondePara(l);
  l.flatMap((e) => e.pasos).forEach((p, i) => { if (i === n) p.para = true; });
  return { titulo, donde, hecha: new Date().toISOString(), escenas: l, final: { ...final, dicho: final.titulares?.[0] ? di`Al acabar pone «${final.titulares[0]}».` : di`Al acabar queda así.` } };
}
