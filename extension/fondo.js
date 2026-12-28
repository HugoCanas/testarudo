// Al pulsar el icono se abre el panel. Y al cerrar el último, la extensión deja de poder ver las webs: el permiso se pide al usarla y se devuelve al acabar.
let abiertos = 0;
chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true }).catch(() => {});
chrome.runtime.onConnect.addListener((p) => { abiertos++; p.onDisconnect.addListener(() => { if (!--abiertos) chrome.permissions.remove({ origins: ['<all_urls>'] }).catch(() => {}); }); });
