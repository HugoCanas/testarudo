// Al pulsar el icono se abre el panel. Y al cerrar el último, la extensión deja de poder ver las webs: el permiso se pide al usarla y se devuelve al acabar.
let abiertos = 0; const devuelve = () => { if (!abiertos) chrome.permissions.remove({ origins: ['<all_urls>'] }).catch(() => {}); };
chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true }).catch(() => {});
chrome.runtime.onConnect.addListener((p) => { abiertos++; p.onDisconnect.addListener(() => { abiertos--; devuelve(); }); });
for (const ev of [chrome.runtime.onStartup, chrome.runtime.onInstalled]) ev.addListener(devuelve); // si se cerró el navegador con el panel abierto, nadie lo había devuelto
