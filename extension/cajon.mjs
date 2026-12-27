// Donde se guardan las guías y los avisos, con sus fotos: en este navegador, y en ningún otro sitio.
const abre = () => new Promise((ok, mal) => { const r = indexedDB.open('testarudo', 1); r.onupgradeneeded = () => r.result.createObjectStore('cosas', { keyPath: 'id', autoIncrement: true }); r.onsuccess = () => ok(r.result); r.onerror = () => mal(r.error); });
const hace = async (modo, f) => { const b = await abre(); try { return await new Promise((ok, mal) => { const t = b.transaction('cosas', modo), r = f(t.objectStore('cosas')); t.oncomplete = () => ok(r.result); t.onabort = t.onerror = () => mal(t.error); }); } finally { b.close(); } };

/** Guarda una cosa y da su número. */
export const guarda = (x) => hace('readwrite', (c) => c.put(x));
export const lee = (id) => hace('readonly', (c) => c.get(id));
export const borra = (id) => hace('readwrite', (c) => c.delete(id));
/** Todas, de la más nueva a la más vieja. */
export const todas = async () => (await hace('readonly', (c) => c.getAll())).reverse();
