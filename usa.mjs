#!/usr/bin/env node
// Usar una web desde la terminal, paso a paso, como lo haría una persona. Es para las IA que solo tienen una terminal (Codex, Claude Code, Gemini, Cursor…), y para quien prefiera escribirlo.
// testarudo usa mi-web.com                                               lo que hay en la pantalla, con palabras
// testarudo usa mi-web.com "escribe:Nombre=Ana" "pulsa:Guardar"          hace esos pasos, siempre desde cero, y cuenta qué cambia en cada uno
//    --foto=pantalla.jpg     guarda cómo queda      --envia    en una web publicada, enviar de verdad (sin esto no se envía nada)
// Si un paso no se ha podido dar, acaba con el código 1
//    --guia="Pedir cita"     hace la guía con fotos de esos pasos
//    --fallo="El total no cuenta la cantidad" --esperado="6,00 €" --obtenido="3,00 €" [--promesa="Total"] [--paso=2] [--seguro]     repite los pasos dos veces y, si vuelve a salir, lo deja demostrado con un vídeo
// Los pasos también valen en JSON, en un archivo .json o por la entrada (-): [{ "accion": "pulsa", "en": "Guardar" }]
import { existsSync, readFileSync, realpathSync } from 'node:fs';
import { writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { di } from './idioma.mjs';
import { maletin } from './mcp.mjs';

const SOLO_TEXTO = /^(teclea|tecla|espera|ventana|conexion|ubicacion|reloj|rueda|agita)$/, CON_VALOR = /^(escribe|elige|sube|arrastra)$/, NUMERO = /^\d+$/;
/** «escribe:Nombre=Ana» es { accion: 'escribe', en: 'Nombre', texto: 'Ana' }. */
export function pasoDe(t) {
  const [, accion, resto] = /^\s*([\p{L}]+)\s*(?::\s*([^]*))?$/u.exec(t) ?? []; if (!accion) throw new Error(di`No entiendo el paso «${t}». Se escribe así: pulsa:Guardar, escribe:Nombre=Ana, tecla:Enter.`); const a = accion.toLowerCase(); if (resto === undefined) return { accion: a }; if (SOLO_TEXTO.test(a)) return { accion: a, texto: resto }; if (!CON_VALOR.test(a)) return { accion: a, en: resto };
  const i = resto.search(/=(?=(?:[^"]*"[^"]*")*[^"]*$)/); if (i < 0) throw new Error(di`Al paso «${t}» le falta el valor: ${a}:${resto}=…`); const en = resto.slice(0, i).trim(), v = resto.slice(i + 1).trim(); return a === 'arrastra' ? { accion: a, en, a: v } : a === 'sube' ? { accion: a, en, archivo: v.split(/[\\/]/).at(-1), texto: existsSync(v) ? readFileSync(v, 'utf8') : '' } : { accion: a, en, texto: v };
}
/** Los pasos, como vengan. */
export const pasosDe = (l, lee = () => readFileSync(0, 'utf8')) => l.flatMap((t) => { const j = t === '-' ? lee() : /\.json$/i.test(t) && existsSync(t) ? readFileSync(t, 'utf8') : /^\s*[[{]/.test(t) ? t : undefined; if (j === undefined) return [pasoDe(t)]; try { return [JSON.parse(j)].flat(); } catch (e) { throw new Error(di`Esos pasos no son JSON: ${e.message}`); } });

if (process.argv[1] && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) {
  const args = process.argv.slice(2), op = (n) => args.find((x) => x.startsWith(`--${n}=`))?.slice(n.length + 3), [donde, ...resto] = args.filter((x) => !x.startsWith('--')), m = maletin(), usa = (n, a) => m.tools.find((t) => t.name === n).haz(a, (x) => console.error(`   ${x}`));
  try {
    if (!donde) throw new Error(di`Falta la web: testarudo usa mi-web.com "escribe:Nombre=Ana" "pulsa:Guardar"`);
    const pasos = pasosDe(resto), a = await usa('abre', { donde, envia: args.includes('--envia') }); if (!pasos.length) console.log(a.texto ?? a);
    const r = pasos.length ? await usa('usar', { pasos, pantalla: true, foto: !!op('foto') }) : a; if (pasos.length) { console.log(r.texto ?? r); if (m.abierta().c.pasadas.at(-1)?.hechos.at(-1)?.error) process.exitCode = 1; } if (op('foto') && r.foto) { await writeFile(op('foto'), r.foto); console.log(`\n${di`La foto`}: ${op('foto')}`); }
    if (op('guia')) { const g = await usa('guia', { titulo: op('guia'), pasada: 2, ...(op('que') && { que: op('que') }) }); console.log(`\n${g.texto ?? g}`); }
    if (op('fallo')) {
      const que = { titulo: op('fallo'), pasada: 2, paso: NUMERO.test(op('paso')) ? Number(op('paso')) : pasos.length, promesa: op('promesa') ?? op('esperado') ?? op('fallo'), esperado: op('esperado') ?? '', obtenido: op('obtenido') ?? '' }, apuntados = () => m.abierta().c.fallos.length; let f = await usa('apuntar', que); if (!apuntados() && args.includes('--seguro')) f = await usa('apuntar', que); console.log(`\n${f.texto ?? f}`);
      if (apuntados()) { console.log(`\n${(await usa('informe', {})).texto}`); process.exitCode = 0; /* que ese paso no se pueda dar es lo que se quería demostrar */ } else { console.log(di`Si después de pensarlo sigue siendo un fallo, repítelo con --seguro.`); process.exitCode = 1; }
    }
  } catch (e) { console.log(`\n${e.message}`); process.exitCode = 1; }
  await m.cierra(); process.exit();
}
