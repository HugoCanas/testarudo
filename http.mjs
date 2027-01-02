import { spawn } from 'node:child_process'; import { createServer } from 'node:http'; import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs'; import { tmpdir } from 'node:os';
const CH = process.env.CH ?? '/usr/bin/google-chrome', base = ['--no-first-run', '--no-default-browser-check', '--disable-background-networking', '--disable-component-update', '--disable-sync', '--headless=new', '--remote-debugging-port=0', ...(process.env.CH ? ['--no-sandbox'] : [])];
const no = JSON.stringify({ https_only_mode_enabled: false, https_first_balanced_mode_enabled: false, https_first_mode_incognito_enabled: false });
const casos = [['tal cual', [], ''], ['sin HttpsUpgrades', ['--disable-features=HttpsUpgrades'], ''], ['sin los HttpsFirst', ['--disable-features=HttpsUpgrades,HttpsFirstBalancedModeAutoEnable,HttpsFirstBalancedMode,HttpsFirstModeIncognito'], ''], ['ajuste quitado', [], no]];
for (const host of ['tienda-rara.top', 'example.com']) for (const propio of [true, false]) await Promise.all(casos.map(async ([n, mas, pref]) => {
  const pide = [], s = createServer((q, r) => { if (q.url.includes(host)) pide.push(q.url); r.end('<h1>hola</h1>'); }).on('connect', (q, c) => { if (q.url.includes(host)) pide.push(`CONNECT ${q.url}`); c.on('error', () => {}); c.end('HTTP/1.1 502 Bad Gateway\r\n\r\n'); }); await new Promise((o) => s.listen(0, '127.0.0.1', o));
  const d = mkdtempSync(`${tmpdir()}/perfil-`); if (pref) { mkdirSync(`${d}/Default`); writeFileSync(`${d}/Default/Preferences`, pref); }
  const h = spawn(CH, [...base, ...mas, `--user-data-dir=${d}`, `--proxy-server=http://127.0.0.1:${s.address().port}`, 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
  const w = new WebSocket(await new Promise((o, mal) => { let t = ''; setTimeout(() => mal(Error(t)), 20000).unref(); h.stderr.on('data', (x) => { t += x; const m = /ws:\/\/\S+/.exec(t); if (m) o(m[0]); }); })); await new Promise((o) => { w.onopen = o; });
  let id = 0; const di = (method, params = {}, sessionId) => new Promise((o) => { const yo = ++id; w.addEventListener('message', (e) => { const m = JSON.parse(e.data); if (m.id === yo) o(m.result ?? m.error); }); w.send(JSON.stringify({ id: yo, method, params, sessionId })); });
  const ctx = propio ? (await di('Target.createBrowserContext')).browserContextId : undefined, { targetId } = await di('Target.createTarget', { url: 'about:blank', browserContextId: ctx }), { sessionId } = await di('Target.attachToTarget', { targetId, flatten: true });
  const r = await Promise.race([di('Page.navigate', { url: `http://${host}/` }, sessionId), new Promise((o) => setTimeout(o, 12000, { errorText: 'tarda' }))]); console.log(`${host} · ${propio ? 'contexto aparte' : 'perfil'} · ${n} → ${r.errorText ?? 'se abre'} · ${pide.join(' ')}`);
  h.kill(); s.close(); s.closeAllConnections();
}));
process.exit(0);
