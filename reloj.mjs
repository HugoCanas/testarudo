// Que lo pendiente se mire también con Testarudo cerrado: una tarea del propio sistema (el Programador de tareas de Windows, launchd en un Mac, systemd en Linux) que cada diez minutos mira si toca algo y se cierra.
// Solo se pone si la persona lo pide, y se quita igual de fácil.
import { execFile } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdir, unlink, writeFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { di, SU_IDIOMA } from './idioma.mjs';

export const NOMBRE = 'testarudo-avisos';
const MINUTOS = 10, corre = (que, args) => new Promise((ok) => { execFile(que, args, { windowsHide: true, timeout: 40000 }, (e, sale, mal) => ok({ bien: !e, dice: `${sale}${mal}`.trim() || e?.message || '' })); });
/** Lo que se ejecuta cada vez: este mismo programa, con su Node, sin ventana. */
export const orden = () => [process.execPath, join(dirname(fileURLToPath(import.meta.url)), 'avisame.mjs'), '--mira', `--idioma=${SU_IDIOMA}`, ...(process.env.TESTARUDO_CARPETA ? [`--carpeta=${process.env.TESTARUDO_CARPETA}`] : [])];

const xml = (t) => String(t).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`), ps = (t) => `'${String(t).replaceAll("'", "''")}'`, powershell = (t) => corre('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', `$ErrorActionPreference='Stop';${t}`]);
const DE_MAC = join(homedir(), 'Library', 'LaunchAgents', `${NOMBRE}.plist`), DE_LINUX = join(process.env.XDG_CONFIG_HOME ?? join(homedir(), '.config'), 'systemd', 'user'), usuario = () => `gui/${process.getuid()}`;
const escribe = async (f, t) => { await mkdir(dirname(f), { recursive: true }); await writeFile(f, t); };
const DE = {
  win32: { // con conhost no se abre ninguna ventana negra. Y también con batería, que si no Windows no la arranca
    pon: () => powershell(`$a=New-ScheduledTaskAction -Execute 'conhost.exe' -Argument ${ps(['--headless', ...orden().map((x) => `"${x}"`)].join(' '))} -WorkingDirectory ${ps(homedir())};$t=New-ScheduledTaskTrigger -Once -At (Get-Date).AddMinutes(2) -RepetitionInterval (New-TimeSpan -Minutes ${MINUTOS});$s=New-ScheduledTaskSettingsSet -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -StartWhenAvailable -MultipleInstances IgnoreNew -ExecutionTimeLimit (New-TimeSpan -Minutes 20);Register-ScheduledTask -TaskName '${NOMBRE}' -Action $a -Trigger $t -Settings $s -Description ${ps(di`Lo que le has pedido a Testarudo que mire o que haga solo. Se quita desde Testarudo.`)} -Force | Out-Null`),
    quita: () => powershell(`Unregister-ScheduledTask -TaskName '${NOMBRE}' -Confirm:$false`), esta: async () => (await corre('schtasks.exe', ['/Query', '/TN', NOMBRE])).bien },
  darwin: {
    async pon() { await escribe(DE_MAC, `<?xml version="1.0" encoding="UTF-8"?>\n<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">\n<plist version="1.0"><dict><key>Label</key><string>${NOMBRE}</string><key>ProgramArguments</key><array>${orden().map((x) => `<string>${xml(x)}</string>`).join('')}</array><key>StartInterval</key><integer>${MINUTOS * 60}</integer><key>ProcessType</key><string>Background</string></dict></plist>\n`); await corre('launchctl', ['bootout', `${usuario()}/${NOMBRE}`]); return corre('launchctl', ['bootstrap', usuario(), DE_MAC]); },
    async quita() { const r = await corre('launchctl', ['bootout', `${usuario()}/${NOMBRE}`]); await unlink(DE_MAC).catch(() => {}); return { ...r, bien: true }; }, esta: async () => existsSync(DE_MAC) },
  linux: {
    async pon() { const entre = (x) => `"${x.replace(/[\\"]/g, '\\$&').replaceAll('%', '%%').replaceAll('$', '$$$$')}"`; await escribe(join(DE_LINUX, `${NOMBRE}.service`), `[Unit]\nDescription=${di`Lo que le has pedido a Testarudo que mire o que haga solo`}\n[Service]\nType=oneshot\nExecStart=${orden().map(entre).join(' ')}\n`); await escribe(join(DE_LINUX, `${NOMBRE}.timer`), `[Unit]\nDescription=Testarudo\n[Timer]\nOnActiveSec=2min\nOnUnitActiveSec=${MINUTOS}min\nPersistent=true\n[Install]\nWantedBy=timers.target\n`); await corre('systemctl', ['--user', 'daemon-reload']); return corre('systemctl', ['--user', 'enable', '--now', `${NOMBRE}.timer`]); },
    async quita() { const r = await corre('systemctl', ['--user', 'disable', '--now', `${NOMBRE}.timer`]); for (const x of ['service', 'timer']) await unlink(join(DE_LINUX, `${NOMBRE}.${x}`)).catch(() => {}); return { ...r, bien: true }; }, esta: async () => existsSync(join(DE_LINUX, `${NOMBRE}.timer`)) },
};
const suyo = () => DE[process.platform];
/** Si ya se mira con Testarudo cerrado. */
export const puesto = async () => (await suyo()?.esta()) ?? false;
export async function pon() { const r = (await suyo()?.pon()) ?? { bien: false, dice: di`en este sistema no sé hacerlo` }; if (!r.bien) { await suyo()?.quita(); throw new Error(`${di`No he podido dejarlo puesto`}: ${r.dice.split('\n')[0]}`); } }
export async function quita() { const r = await suyo()?.quita(); if (r && !r.bien && (await puesto())) throw new Error(`${di`No he podido quitarlo`}: ${r.dice.split('\n')[0]}`); }
