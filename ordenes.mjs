// Todo lo que sabe hacer Testarudo, en un solo sitio: de aquí salen la ayuda, las órdenes y los botones de su página.
import { di } from './idioma.mjs';

export const ORDENES = [
  { nombres: ['mira', 'vistazo', 'check'], archivo: 'vistazo.mjs', como: `mira ${di`WEB`}`, dice: di`Abre una web entera y te enseña lo que está roto, con una foto de cada cosa` },
  { nombres: ['enseña', 'teach'], archivo: 'ensena.mjs', como: `${di`enseña`} [${di`WEB`}]`, dice: di`Haces algo una vez, en una web o en un programa de Windows, y sale la guía hecha, con fotos, en página y en PDF` },
  { nombres: ['vigila', 'watch'], archivo: 'repite.mjs', como: `${di`vigila`} ${di`GUÍA`}`, dice: di`Repite solo lo que le enseñaste, o mira otra vez una web, y avisa si algo ha cambiado. Con --en-github, cada mañana` },
  { nombres: ['boton', 'button'], archivo: 'boton.mjs', como: `${di`boton`} ${di`CARPETA`}`, dice: di`Pone en tu web el botón «Algo no va»: quien la usa te cuenta el fallo con los pasos que ha dado` },
  { nombres: ['fallo', 'bug'], archivo: 'fallo.mjs', como: `${di`fallo`} ${di`AVISO`}`, dice: di`Repite lo que le ha pasado a esa persona, dice si es verdad y dónde se rompe` },
  { nombres: ['extension'], archivo: 'extension.mjs', como: 'extension', dice: di`Pone Testarudo en tu navegador (Chrome, Edge o Brave), para hacer guías y contar fallos sin salir de él` },
  { nombres: ['mcp'], archivo: 'mcp.mjs', como: `mcp [${di`WEB`}]`, dice: di`Le da manos a tu IA (Claude Code, Cursor…) para que pruebe webs y haga guías` },
  { nombres: ['prueba', 'test'], archivo: 'testarudo.mjs', como: `${di`prueba`} ${di`WEB`}`, dice: di`La IA de tu ordenador (Ollama, LM Studio…) usa la web como una persona hasta encontrar lo que falla, con un vídeo de cada fallo`, ia: true },
  { nombres: ['ia', 'ai'], archivo: 'ia.mjs', como: `${di`ia`} [${di`MODELO`}]`, dice: di`Mira qué IA hay en tu ordenador, le hace un examen corto y elige cuál se usa`, ia: true },
  { nombres: ['taller', 'workshop'], archivo: 'taller.mjs', como: di`taller`, dice: di`El Taller, con todas las herramientas para tus propios programas`, ia: true, callada: true },
];
