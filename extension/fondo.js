// Al pulsar el icono se abre el panel. Y al cerrarlo, la extensión deja de poder ver las webs: el permiso se pide al usarla y se devuelve al acabar.
chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true }).catch(() => {});
chrome.runtime.onConnect.addListener((p) => p.onDisconnect.addListener(() => { chrome.permissions.remove({ origins: ['<all_urls>'] }).catch(() => {}); }));
