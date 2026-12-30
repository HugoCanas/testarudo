// Todo lo que sabe hacer Testarudo, en un solo sitio: de aquí salen la ayuda, las órdenes y los botones de su página.
import { di } from './idioma.mjs';

export const ORDENES = [
  { nombres: ['pide', 'ask'], archivo: 'pide.mjs', como: `${di`pide`} "${di`LO QUE SEA`}"`, dice: di`Se lo dices con tus palabras y lo hace: busca, reserva, rellena, revisa. Usa la IA de tu ordenador, y antes de comprar, enviar o borrar pregunta` },
  { nombres: ['mira', 'vistazo', 'check'], archivo: 'vistazo.mjs', como: `${di`mira`} ${di`WEB`}`, dice: di`Abre una web entera y te enseña lo que está roto, con una foto de cada cosa` },
  { nombres: ['mefio', 'me-fio', 'fio', 'trust'], archivo: 'mefio.mjs', como: `${di`mefio`} "${di`MENSAJE O WEB`}"`, dice: di`Dice si un mensaje, un enlace o una tienda son un engaño, y qué hacer. Abre el enlace por ti en un navegador aparte y vacío` },
  { nombres: ['enseña', 'teach'], archivo: 'ensena.mjs', como: `${di`enseña`} [${di`WEB`}]`, dice: di`Haces algo una vez, en una web o en un programa de Windows, y sale la guía hecha, con fotos, en página y en PDF` },
  { nombres: ['haz', 'do'], archivo: 'haz.mjs', como: `${di`haz`} ["${di`LO QUE SEA`}"]`, dice: di`Hace por ti lo que le enseñaste, con los datos que le digas. Antes de comprar, enviar o borrar se para y pregunta` },
  { nombres: ['vigila', 'watch'], archivo: 'repite.mjs', como: `${di`vigila`} ${di`GUÍA`}`, dice: di`Repite solo lo que le enseñaste, o mira otra vez una web, y avisa si algo ha cambiado. Si solo es un botón que ahora se llama de otra manera, lo busca con tu IA y arregla la guía. Con --en-github, cada mañana` },
  { nombres: ['avisa', 'avisame', 'avísame', 'alert'], archivo: 'avisame.mjs', como: `${di`avisa`} "${di`CUANDO…`}"`, dice: di`Se queda pendiente de una web y te avisa cuando pase lo que le digas: que baje de precio, que vuelva a haber, que salga la nota, que quede cita. Con --siempre, también cuando está cerrado` },
  { nombres: ['cada', 'rutina', 'rutinas', 'every'], archivo: 'rutinas.mjs', como: `${di`cada`} "${di`CUÁNTO Y QUÉ`}"`, dice: di`Hace algo solo cada cierto tiempo: «mañana a las 8 mira mi-periodico.com y hazme un resumen», «lunes a las 9 descarga la factura». Usa la IA de tu ordenador, o lo que ya le enseñaste` },
  { nombres: ['movil', 'móvil', 'phone'], archivo: 'movil.mjs', como: di`movil`, dice: di`Conecta tu móvil, sin crear ninguna cuenta: te llegan los avisos, contestas «Sí, hazlo» desde ellos y le pides cosas a la IA de tu ordenador` },
  { nombres: ['boton', 'button'], archivo: 'boton.mjs', como: `${di`boton`} ${di`CARPETA`}`, dice: di`Pone en tu web el botón «Algo no va»: quien la usa te cuenta el fallo con los pasos que ha dado` },
  { nombres: ['fallo', 'bug'], archivo: 'fallo.mjs', como: `${di`fallo`} ${di`AVISO`}`, dice: di`Repite lo que le ha pasado a esa persona, dice si es verdad y dónde se rompe` },
  { nombres: ['extension'], archivo: 'extension.mjs', como: 'extension', dice: di`Pone Testarudo en tu navegador (Chrome, Edge o Brave), para hacer guías y contar fallos sin salir de él` },
  { nombres: ['usa', 'use'], archivo: 'usa.mjs', como: `${di`usa`} ${di`WEB`} "${di`PASO`}"…`, dice: di`Usa una web paso a paso desde la terminal y cuenta qué cambia: "escribe:Nombre=Ana" "pulsa:Guardar". Lo aprende cualquier IA con: npx skills add HugoCanas/testarudo` },
  { nombres: ['mcp'], archivo: 'mcp.mjs', como: `mcp [${di`WEB`}]`, dice: di`Le da manos a tu IA (Claude Code, Cursor…) para que pruebe webs y haga guías` },
  { nombres: ['prueba', 'test'], archivo: 'testarudo.mjs', como: `${di`prueba`} ${di`WEB`}`, dice: di`La IA de tu ordenador (Ollama, LM Studio…) usa la web como una persona hasta encontrar lo que falla, con un vídeo de cada fallo. Si la IA es pequeña, la guía paso a paso y dice también lo que va bien; con --libre va por su cuenta, y con --guiada se guía a cualquiera`, ia: true },
  { nombres: ['ia', 'ai'], archivo: 'ia.mjs', como: `${di`ia`} [${di`MODELO`}]`, dice: di`Mira qué IA hay en tu ordenador, le hace un examen corto y elige cuál se usa`, ia: true },
  { nombres: ['datos', 'me'], archivo: 'cuentas.mjs', como: di`datos`, dice: di`Guarda en tu ordenador tu nombre, tu correo y lo que más escribes, para no darlo cada vez. Ninguna IA los ve` },
  { nombres: ['actualiza', 'actualizar', 'update'], archivo: 'actualiza.mjs', como: `${di`actualiza`} [${di`CARPETA`}]`, dice: di`Mira si hay una versión más nueva de Testarudo y, si le dices que sí, la pone. Dice de dónde viene, tus datos no se tocan y, si falla, se queda la que tenías` },
  { nombres: ['taller', 'workshop'], archivo: 'taller.mjs', como: di`taller`, dice: di`El Taller, con todas las herramientas para tus propios programas`, ia: true, callada: true },
];
