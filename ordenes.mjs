// Todo lo que sabe hacer Testarudo, en un solo sitio: de aquí salen la ayuda, las órdenes y los botones de su página.
import { di } from './idioma.mjs';

export const ORDENES = [
  { nombres: ['mira', 'vistazo', 'check'], archivo: 'vistazo.mjs', como: `mira ${di`WEB`}`, dice: di`Abre una web entera y te enseña lo que está roto, con una foto de cada cosa` },
  { nombres: ['enseña', 'teach'], archivo: 'ensena.mjs', como: `${di`enseña`} [${di`WEB`}]`, dice: di`Haces algo una vez y sale la guía hecha, con fotos, en página y en PDF` },
  { nombres: ['vigila', 'watch'], archivo: 'repite.mjs', como: `${di`vigila`} ${di`GUÍA`}`, dice: di`Repite solo lo que le enseñaste y avisa si ya no sale igual` },
  { nombres: ['mcp'], archivo: 'mcp.mjs', como: `mcp [${di`WEB`}]`, dice: di`Le da manos a tu IA (Claude Code, Cursor…) para que pruebe webs y haga guías` },
  { nombres: ['taller', 'workshop'], archivo: 'taller.mjs', como: di`taller`, dice: di`El Taller, con todas las herramientas para tus propios programas`, ia: true, callada: true },
];
