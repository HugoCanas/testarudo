// ¿Me fío? Lo que delata un mensaje, una dirección o una página que no es lo que dice ser, y los trucos para meter prisa al comprar. Cada cosa sale con su prueba, y son hechos: no se acusa a nadie.
// Sin pedir nada de fuera, porque lo usan mefio.mjs y la extensión del navegador.

const llano = (t) => String(t ?? '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim(), limpio = (t) => String(t ?? '').replace(/\s+/g, ' ').trim(), corta = (t, n = 160) => (t.length > n ? `${t.slice(0, n - 1).trimEnd()}…` : t), junta = (l, y = 'y') => (l.length < 2 ? l[0] ?? '' : `${l.slice(0, -1).join(', ')} ${y} ${l.at(-1)}`);
const TAL_CUAL = (t, ...v) => (typeof t === 'string' ? t : t.reduce((s, x, i) => s + x + (v[i] ?? ''), ''));

// ── Las marcas por las que más se hacen pasar, y sus direcciones de verdad ──
// Nombre | cómo la escriben | sus direcciones. Con *, también vale su nombre con la terminación de cualquier país. Con ~, es una palabra corriente y sola no dice nada.
const LISTA = `
Correos|correos,correos express|correos.es correos.com correosexpress.com correosexpress.es correosmarket.com|~
SEUR|seur|seur.com seur.es
MRW|mrw|mrw.es mrw.com
GLS|gls|gls-spain.es gls-spain.com gls-group.com gls-group.eu gls-pakete.de gls-info.nl
DHL|dhl|dhl.com|*
UPS|ups|ups.com|~
FedEx|fedex|fedex.com|*
la Agencia Tributaria|agencia tributaria,aeat,agenciatributaria|agenciatributaria.gob.es agenciatributaria.es aeat.es
la Seguridad Social|seguridad social,seguridadsocial,seg social|seg-social.es seg-social.gob.es
la DGT|dgt,direccion general de trafico|dgt.es dgt.gob.es
el SEPE|sepe|sepe.es sepe.gob.es
la Policía Nacional|policia nacional|policia.es policia.gob.es
la Guardia Civil|guardia civil,guardiacivil|guardiacivil.es
BBVA|bbva|bbva.com|*
Banco Santander|santander,banco santander,bancosantander|bancosantander.es santander.com|*
CaixaBank|caixabank,la caixa,lacaixa|caixabank.es caixabank.com caixabank.cat lacaixa.es
Banco Sabadell|sabadell,banco sabadell,bancosabadell,bancsabadell|bancsabadell.com bancosabadell.com grupbancsabadell.com
Bankinter|bankinter|bankinter.com bankinter.es
ING|ing|ing.com|*~
Unicaja|unicaja|unicajabanco.es unicaja.es
Kutxabank|kutxabank|kutxabank.es kutxabank.com
Ibercaja|ibercaja|ibercaja.es ibercaja.com
Abanca|abanca|abanca.com
Openbank|openbank|openbank.es openbank.com
Revolut|revolut|revolut.com revolut.me
Bizum|bizum|bizum.es bizum.com
Endesa|endesa|endesa.com endesaclientes.com endesa.es
Iberdrola|iberdrola|iberdrola.es iberdrola.com
Naturgy|naturgy|naturgy.es naturgy.com
Movistar|movistar|movistar.es movistar.com telefonica.com telefonica.es|*
Vodafone|vodafone|vodafone.com|*
Orange|orange|orange.com|*~
El Corte Inglés|el corte ingles,elcorteingles|elcorteingles.es elcorteingles.com elcorteingles.pt
Mercadona|mercadona|mercadona.es mercadona.com mercadona.pt
Carrefour|carrefour|carrefour.com|*
Lidl|lidl|lidl.com|*
Zara|zara|zara.com inditex.com|~
Decathlon|decathlon|decathlon.com|*
Ikea|ikea|ikea.com
MediaMarkt|mediamarkt,media markt|mediamarkt.com|*
Wallapop|wallapop|wallapop.com
Vinted|vinted|vinted.com|*
Renfe|renfe|renfe.com renfe.es
USPS|usps|usps.com
Royal Mail|royal mail,royalmail|royalmail.com
Evri|evri|evri.com
HMRC|hmrc|hmrc.gov.uk gov.uk
DVLA|dvla|gov.uk
NHS|nhs|nhs.uk|~
HSBC|hsbc|hsbc.com|*
Barclays|barclays|barclays.com barclays.co.uk
Lloyds|lloyds,lloydsbank|lloydsbank.com lloydsbank.co.uk lloydsbankinggroup.com|~
NatWest|natwest|natwest.com
Bank of America|bank of america,bankofamerica|bankofamerica.com bofa.com
E-ZPass|ezpass,e zpass|e-zpassny.com e-zpassiag.com ezpassnj.com ezpassva.com|~
IRS|irs|irs.gov|~
Chase|chase|chase.com|~
Wells Fargo|wells fargo,wellsfargo|wellsfargo.com
Microsoft|microsoft,office 365,microsoft 365,onedrive,outlook|microsoft.com microsoftonline.com live.com office.com office365.com outlook.com windows.com sharepoint.com azure.com msn.com bing.com skype.com xbox.com onedrive.com microsoft365.com cloud.microsoft windows.net aka.ms|*
Google|google,gmail|google.com gmail.com youtube.com withgoogle.com googlemail.com goo.gl g.co google.dev|*
Apple|apple,icloud,apple id|apple.com icloud.com me.com apple.co|~
Amazon|amazon,amazon prime|amazon.com amzn.to amzn.eu a.co primevideo.com amazon.jobs awsapps.com|*
LinkedIn|linkedin|linkedin.com lnkd.in
Facebook|facebook|facebook.com fb.com fb.me meta.com messenger.com
Instagram|instagram|instagram.com ig.me
WhatsApp|whatsapp|whatsapp.com wa.me whatsapp.net
Telegram|telegram|telegram.org t.me telegram.me
TikTok|tiktok|tiktok.com
Netflix|netflix|netflix.com netflix.net
Disney+|disney,disney plus,disneyplus|disneyplus.com disney.com|*
Spotify|spotify|spotify.com spotify.link
PayPal|paypal|paypal.com paypal.me paypalobjects.com
Visa|visa|visa.com|*~
Booking|booking,booking com|booking.com|~
Airbnb|airbnb|airbnb.com|*
eBay|ebay|ebay.com|*
AliExpress|aliexpress|aliexpress.com|*
Temu|temu|temu.com
Shein|shein|shein.com|*
Steam|steam,steamcommunity,steampowered|steampowered.com steamcommunity.com|~
Roblox|roblox|roblox.com
Discord|discord|discord.com discord.gg
Dropbox|dropbox|dropbox.com
DocuSign|docusign|docusign.com docusign.net|*
Adobe|adobe|adobe.com
Binance|binance|binance.com
Coinbase|coinbase|coinbase.com
MetaMask|metamask|metamask.io
ChatGPT|chatgpt,openai|chatgpt.com openai.com
Claude|claude,anthropic|claude.ai claude.com anthropic.com|~`;
export const MARCAS = LISTA.trim().split('\n').map((x) => { const [nombre, alias, dominios, mas = ''] = x.split('|'); return { nombre, alias: alias.split(','), dominios: dominios.split(' '), paises: mas.includes('*'), comun: mas.includes('~') }; });

const DOBLES = /^(com|org|net|edu|gob|gov|mil|nom|co|ac|or|ne|go|gub|gouv|ltd|plc|info|web)$/, GRATIS = 'github.io gitlab.io pages.dev workers.dev web.app firebaseapp.com vercel.app netlify.app blogspot.com wixsite.com weebly.com webflow.io herokuapp.com glitch.me replit.app onrender.com wordpress.com my.canva.site notion.site framer.website framer.app lovable.app bolt.host base44.app duckdns.org ngrok-free.app ngrok.io trycloudflare.com r2.dev azurewebsites.net square.site godaddysites.com carrd.co strikingly.com jimdosite.com surge.sh fly.dev'.split(' ');
const DE_CUALQUIERA = /^((sites|docs|drive|script|forms)\.google\.com|forms\.gle|forms\.(office|microsoft)\.com|[\w-]+\.sharepoint\.com|onedrive\.live\.com|1drv\.ms|(www\.)?dropbox\.com|t\.me|wa\.me|discord\.gg|[\w.-]+\.(typeform|jotform|canva|notion|zohopublic|hubspotpagebuilder|mystrikingly|myshopify|s3\.amazonaws)\.(com|site|eu)|storage\.googleapis\.com|(www\.)?(canva|jotform|tally)\.(com|so)|linktr\.ee|telegra\.ph)$/;
const CORTAS = new Set('bit.ly t.co tinyurl.com goo.gl ow.ly is.gd cutt.ly rebrand.ly s.id shorturl.at rb.gy t.ly acortar.link n9.cl buff.ly soo.gd qrco.de v.gd tiny.cc bl.ink short.io lnkd.in urlz.fr'.split(' '));
/** El trozo de la dirección que se compra, que es el que dice de quién es: en «correos.es.pago-x.top», pago-x.top. */
export function dominioDe(host = '') {
  const h = host.toLowerCase().replace(/\.$/, ''), g = GRATIS.find((x) => h.endsWith(`.${x}`)); if (/^[\d.]+$/.test(h) || h.includes(':')) return h; if (g) return h.split('.').slice(-(g.split('.').length + 1)).join('.');
  const l = h.split('.'); return l.slice(l.length > 2 && l.at(-1).length === 2 && DOBLES.test(l.at(-2)) ? -3 : -2).join('.');
}
/** Las direcciones que solo existen dentro de una casa o de una empresa. Tiene que serlo entera: «localhost.top» y «10.pagos.top» son de fuera. */
export const esDentro = (h) => /^localhost\.?$|\.(localhost|local|lan|home|internal)\.?$/i.test(h) || (/^\d+(\.\d+){3}$/.test(h) && /^(0|10|127)\.|^192\.168\.|^169\.254\.|^172\.(1[6-9]|2\d|3[01])\./.test(h)) || /^\[(::1?\]|::ffff:|fe80:|f[cd][\da-f]{2}:)/i.test(h);
/** Lo mismo, dicho para el navegador: que no encuentre ninguna, aunque a una web de fuera la redirijan allí. Cada `???` son hasta tres cifras: con un solo asterisco se taparía también «10.pagos.top». */
export const SIN_CASA = [...['localhost', '*.localhost', '*.local', '*.lan', '*.home', '*.internal'].flatMap((x) => [x, `${x}.`]), ...['0', '10', '127'].map((x) => `${x}.???.???.???`), ...['192.168', '169.254', ...Array.from({ length: 16 }, (_, i) => `172.${16 + i}`)].map((x) => `${x}.???.???`), '::', '::1', '::ffff:*', 'fe80:*', 'fc??:*', 'fd??:*'].map((x) => `MAP ${x} ~NOTFOUND`).join(', ');
/** Si esa dirección es de la marca. */
export const esDe = (m, host) => { const d = dominioDe(host); return m.dominios.some((x) => d === x || host === x || host.endsWith(`.${x}`)) || (m.paises && m.dominios.some((x) => new RegExp(`^${x.split('.')[0]}\\.(com|[a-z]{2}|com?\\.[a-z]{2})$`).test(d))); };
/** «xn--pypal-4ve» como se lee: pаypal, con una a que no es una a (RFC 3492). */
export function descifra(host) {
  return host.split('.').map((p) => {
    if (!p.startsWith('xn--')) return p; const t = p.slice(4), corte = t.lastIndexOf('-'), l = corte > 0 ? [...t.slice(0, corte)] : []; let n = 128, i = 0, sesgo = 72, k = corte > 0 ? corte + 1 : 0;
    while (k < t.length) { const antes = i; let w = 1; for (let b = 36; ; b += 36) { const c = t.charCodeAt(k++), d = c < 58 ? c - 22 : c - 97; if (!(d >= 0 && d < 36)) return p; i += d * w; const u = b <= sesgo ? 1 : b >= sesgo + 26 ? 26 : b - sesgo; if (d < u) break; w *= 36 - u; } const m = l.length + 1; let d = antes ? (i - antes) >> 1 : Math.floor((i - antes) / 700); d += Math.floor(d / m); let q = 0; for (; d > 455; q += 36) d = Math.floor(d / 35); sesgo = q + Math.floor((36 * d) / (d + 38)); n += Math.floor(i / m); i %= m; if (n > 0x10ffff) return p; l.splice(i++, 0, String.fromCodePoint(n)); }
    return l.join('');
  }).join('.');
}
const PARECEN = { а: 'a', е: 'e', о: 'o', р: 'p', с: 'c', у: 'y', х: 'x', і: 'i', ј: 'j', ѕ: 's', ԁ: 'd', ԛ: 'q', ԝ: 'w', һ: 'h', ӏ: 'l', к: 'k', м: 'm', т: 't', в: 'b', н: 'h', ο: 'o', α: 'a', ν: 'v', ρ: 'p', τ: 't', κ: 'k', ε: 'e', ι: 'i', υ: 'u', ı: 'i', ł: 'l', ɡ: 'g', ո: 'n', օ: 'o', 0: 'o', 1: 'l', 3: 'e', 4: 'a', 5: 's', 7: 't', 8: 'b' };
const comoSeLee = (t) => [...t.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()].map((c) => PARECEN[c] ?? c).join('').replace(/rn/g, 'm').replace(/vv/g, 'w'), igualado = (t) => comoSeLee(t).replace(/i/g, 'l');
/** Si se pasa de una palabra a la otra cambiando, quitando, poniendo o dando la vuelta a una sola letra. */
const casiIgual = (a, b) => { if (Math.abs(a.length - b.length) > 1 || a === b) return false; let i = 0; while (a[i] === b[i]) i++; let x = a.length, y = b.length; while (x > i && y > i && a[x - 1] === b[y - 1]) { x--; y--; } const [p, q] = [a.slice(i, x), b.slice(i, y)]; return p.length + q.length < 3 || (p.length === 2 && q.length === 2 && p[0] === q[1] && p[1] === q[0]); };
const NO_ES = /^(correo|corres|orang|oranges|sant|visas|visat|amazonas|applet|apples|steams|steamy|teams|google|telegrama|telegraf|instagrama|bookings|cooking|looking|nike|disneys|adobes|discos|discord|disco)$/;

/** Lo que dice la dirección por sí sola, sin abrirla: [{ id, peso: 'no'|'ojo'|'dato', dice, porque }]. */
export function miraDireccion(url, di = TAL_CUAL) {
  const l = []; let u; try { u = new URL(url); } catch { return l; } const host = descifra(u.hostname.toLowerCase()), d = dominioDe(host), libre = GRATIS.find((x) => host.endsWith(`.${x}`)), trozos = host.split('.').slice(0, libre ? -libre.split('.').length : -1).flatMap((x) => x.split('-')).filter(Boolean), pega = host.split('.').slice(0, libre ? -libre.split('.').length : -1).join(' ').replace(/-/g, ' ');
  const suyas = DE_CUALQUIERA.test(host) ? [] : MARCAS.filter((m) => esDe(m, host)), cualquiera = libre ?? (DE_CUALQUIERA.test(host) ? host.replace(/^www\./, '') : undefined), aparece = MARCAS.find((m) => !suyas.length && !esDe(m, host) && m.alias.some((a) => ` ${pega} `.includes(` ${a} `) || (a.length > 3 && trozos.includes(a.replace(/ /g, ''))))), imita = !aparece && !suyas.length && !DE_CUALQUIERA.test(host) && MARCAS.find((m) => m.alias.some((a) => { const x = a.replace(/ /g, ''); return x.length > 3 && trozos.some((t) => t !== x && !NO_ES.test(t) && ((igualado(t) === igualado(x) && !/^\d/.test(t)) || (x.length > 5 && casiIgual(comoSeLee(t), x)))); }));
  const deVerdad = (m) => m.dominios[0], calcada = imita && imita.alias.some((a) => trozos.some((t) => igualado(t) === igualado(a.replace(/ /g, '')))), delante = MARCAS.flatMap((m) => m.dominios.map((x) => [m, x])).find(([m, x]) => !esDe(m, host) && host.startsWith(`${x}.`)), deCasa = esDentro(host);
  if (u.username) l.push({ id: 'arroba', peso: 'no', dice: di`Lo que va antes de la @ es un señuelo: la dirección de verdad es ${d}`, porque: di`Se usa para que parezca otra página. Casi nadie lo hace de buena fe.` });
  if (delante) l.push({ id: 'delante', marca: delante[0].nombre, peso: 'no', dice: di`Empieza por ${delante[1]} para que piques, pero es de ${d}`, porque: di`Lo que manda es el final. Lo de delante lo pone quien quiere.` });
  if (imita) l.push({ id: 'imita', marca: imita.nombre, peso: calcada ? 'no' : 'ojo', dice: calcada ? di`${d} imita el nombre de ${imita.nombre} cambiando alguna letra` : di`${d} se parece mucho al nombre de ${imita.nombre}, pero no lo es`, porque: di`La de ${imita.nombre} es ${deVerdad(imita)}.` });
  if (aparece && !delante) l.push({ id: 'lleva', marca: aparece.nombre, peso: aparece.comun && !/pago|paquete|envio|entrega|login|acceso|cliente|segur|verif|soporte|support|secure|account|cuenta|tasa|aduana|multa|update|track|pay|bill/.test(pega) ? 'dato' : 'ojo', dice: di`Lleva el nombre de ${aparece.nombre}, pero ${d} no es suya`, porque: di`La de ${aparece.nombre} es ${deVerdad(aparece)}. Lo que manda es el final, ${d}: lo de delante lo pone quien quiere.` });
  if (/^[\d.]+$/.test(host) && !deCasa) l.push({ id: 'numeros', peso: 'ojo', dice: di`En vez de un nombre tiene números: ${host}`, porque: di`Una empresa de verdad tiene su nombre en la dirección.` });
  if (cualquiera) l.push({ id: 'gratis', peso: 'dato', dice: di`Está hecha en un sitio donde cualquiera monta una página gratis (${cualquiera})`, porque: di`Vale para un proyecto personal. Un banco, una tienda grande o la Administración tienen la suya.` });
  if (CORTAS.has(d)) l.push({ id: 'corta', peso: 'dato', dice: di`Es una dirección acortada: no se ve a dónde lleva hasta que se abre`, porque: '' });
  if (u.protocol === 'http:' && !deCasa) l.push({ id: 'insegura', peso: 'dato', dice: di`Lo que escribas ahí viaja sin proteger`, porque: di`La dirección empieza por http y no por https.` });
  if (suyas.length) l.push({ id: 'suya', marca: suyas[0].nombre, peso: 'bien', dice: di`La dirección sí es de ${suyas[0].nombre} (${d})`, porque: '' });
  return l.map((x) => ({ ...x, donde: d }));
}

// ── La página ──
/** Va dentro de la página: lo que hace falta para saber qué es, qué pide y qué dice en pequeño. */
export function mirada() {
  const limpio = (t) => (t ?? '').replace(/\s+/g, ' ').trim(), ve = (e) => e.checkVisibility({ visibilityProperty: true, opacityProperty: true }) && e.getBoundingClientRect().width > 1, camino = (e) => window.vistazo?.camino?.(e), meta = (n) => limpio(document.querySelector(`meta[property="${n}"],meta[name="${n}"]`)?.content).slice(0, 120);
  const etiqueta = (e) => { const l = e.labels?.[0]; if (!l) return ''; const x = l.cloneNode(true); for (const s of x.querySelectorAll('select,textarea,input,script,style')) s.remove(); return limpio(x.textContent); };
  const campos = [...document.querySelectorAll('input:not([type=hidden],[type=submit],[type=button],[type=image],[type=reset]),select,textarea')].filter(ve).slice(0, 80).map((e) => ({ tipo: e.type, auto: e.autocomplete ?? '', nombre: limpio([etiqueta(e), e.getAttribute('aria-label'), e.placeholder, e.name, e.id].filter(Boolean).join(' ')).slice(0, 140), rotulo: (etiqueta(e) || limpio(e.getAttribute('aria-label')) || limpio(e.placeholder)).slice(0, 160), marcada: e.type === 'checkbox' && e.defaultChecked, sel: camino(e) }));
  const formularios = [...document.forms].filter(ve).map((f) => ({ va: (() => { try { return new URL(f.getAttribute('action') || location.href, location.href).hostname; } catch { return ''; } })(), clave: !!f.querySelector('[type=password]') }));
  const arriba = [...document.querySelectorAll('img[alt],svg[aria-label],[role=img][aria-label]')].filter((e) => ve(e) && e.getBoundingClientRect().top + scrollY < 200 && e.getBoundingClientRect().width > 20).map((e) => limpio(e.getAttribute('alt') || e.getAttribute('aria-label'))).filter(Boolean).slice(0, 4);
  // Lo escrito, con su tamaño y cuánto destaca del fondo
  const luz = (c) => { const [r, g, b] = c.map((v) => { const x = v / 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; }, color = (t) => (t.match(/[\d.]+/g) ?? []).map(Number), fondo = (e) => { for (let x = e; x; x = x.parentElement) { const s = getComputedStyle(x), c = color(s.backgroundColor); if (s.backgroundImage !== 'none') return undefined; if (c.length === 3 || c[3] > 0.95) return c.slice(0, 3); } return [255, 255, 255]; };
  const letras = []; const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); const vistos = new Set();
  while (w.nextNode() && letras.length < 4000) { const e = w.currentNode.parentElement; if (!e || vistos.has(e) || !limpio(w.currentNode.data) || e.closest('script,style,noscript,template') || !ve(e)) continue; vistos.add(e); const s = getComputedStyle(e), f = fondo(e), a = color(s.color), c = f && a.length >= 3 ? (() => { const [x, y] = [luz(a), luz(f)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); })() : undefined; const bloque = e.closest('p,li,td,label,small,div,span,section,footer') ?? e; letras.push({ dice: limpio(bloque.innerText).length < 700 ? limpio(bloque.innerText) : limpio(e.innerText), px: Number.parseFloat(s.fontSize), contraste: c && Math.round(c * 10) / 10, sel: camino(e) }); }
  // El aviso de las cookies: qué se puede contestar sin buscar más
  const aviso = [...document.querySelectorAll('div,section,aside,dialog,form')].filter((e) => /cookie/i.test(e.innerText ?? '') && ve(e) && (/^(fixed|sticky)$/.test(getComputedStyle(e).position) || e.matches('dialog,[role=dialog],[aria-modal=true]') || /cookie|consent|cmp|onetrust|didomi/i.test(`${e.id} ${e.className}`)) && e.querySelector('button,a[href],[role=button]')).sort((a, b) => a.innerText.length - b.innerText.length).find((e) => [...e.querySelectorAll('button,[role=button],input[type=submit],a')].some((b) => ve(b) && /acept|allow|agree|accept|entendido|de acuerdo|consent/i.test(b.innerText || b.value || '')));
  const enlaces = [...document.querySelectorAll('a[href]')].map((a) => limpio(a.innerText || a.getAttribute('aria-label'))).filter(Boolean), codigo = [...document.scripts].filter((s) => !s.src).map((s) => s.textContent).join('\n').slice(0, 200000);
  const sueltos = [], t = document.createTreeWalker(document.documentElement, NodeFilter.SHOW_TEXT); while (t.nextNode() && sueltos.length < 6000) if (!t.currentNode.parentElement?.closest('script,style') && t.currentNode.data.trim()) sueltos.push(t.currentNode.data); const todo = sueltos.join('\n').slice(0, 200000); // también lo que está escondido, y cada cosa en su línea
  return { titulo: limpio(document.title).slice(0, 160), sitio: meta('og:site_name') || meta('application-name'), h1: limpio(document.querySelector('h1')?.innerText).slice(0, 160), arriba, campos, formularios, letras, cookies: aviso && [...aviso.querySelectorAll('button,[role=button],input[type=submit],a')].filter(ve).map((b) => limpio(b.innerText || b.value || b.getAttribute('aria-label'))).filter(Boolean).slice(0, 12), legal: enlaces.some((t) => /aviso legal|t[eé]rminos|condiciones|legal notice|terms|impressum|mentions l[eé]gales/i.test(t)), contacto: enlaces.some((t) => /contact|cont[aá]ct|escr[ií]benos|atenci[oó]n al cliente|help|ayuda/i.test(t)), texto: (document.body?.innerText ?? '').slice(0, 30000), codigo, todo, copia: /clipboard\s*\.\s*write|execCommand\(\s*['"]copy/.test(codigo) };
}

/** Lo que pide una página, dicho como lo diría una persona. */
const PIDE = [['tarjeta', /cc-number|card.?num|n[uú]mero.*tarjeta|tarjeta de (cr[eé]dito|d[eé]bito)|\bcard number/i], ['cvv', /cc-csc|\bcv[cv]2?\b|\bcsc\b|c[oó]digo de seguridad|security code/i], ['clave', /password|contrase|clave de acceso|\bclave\b/i], ['pin', /\bpin\b|clave de firma|coordenadas|\botp\b|c[oó]digo (sms|de (verificaci[oó]n|confirmaci[oó]n))|one-time-code|verification code/i], ['semilla', /frase (de recuperaci[oó]n|semilla)|seed phrase|recovery phrase|12.palabras|private key|clave privada/i], ['dni', /\b(dni|nif|nie|pasaporte|passport)\b|social security/i], ['iban', /\biban\b|n[uú]mero de cuenta|account number/i], ['telefono', /\btel\b|tel[eé]fono|m[oó]vil|phone|celular/i], ['correo', /e-?mail|correo/i], ['direccion', /direcci[oó]n|address|calle|street/i], ['nacimiento', /nacimiento|birth|bday/i]];
const DICHO = (di) => ({ tarjeta: di`el número de tu tarjeta`, cvv: di`el código de detrás de la tarjeta`, clave: di`una contraseña`, pin: di`un PIN o un código que te llega al móvil`, semilla: di`las palabras secretas de tu monedero`, dni: di`tu DNI`, iban: di`tu número de cuenta`, telefono: di`tu teléfono`, correo: di`tu correo`, direccion: di`tu dirección`, nacimiento: di`tu fecha de nacimiento` }), GRAVES = ['tarjeta', 'cvv', 'clave', 'pin', 'semilla', 'dni', 'iban'];
export const loQuePide = (p) => { const l = new Set(); for (const c of p.campos) { if (c.tipo === 'password') l.add(/\bpin\b|firma/i.test(c.nombre) ? 'pin' : 'clave'); else { const x = PIDE.find(([, r]) => r.test(`${c.auto} ${c.nombre}`)); if (x) l.add(x[0]); } if (c.tipo === 'email') l.add('correo'); if (c.tipo === 'tel') l.add('telefono'); } return PIDE.map(([k]) => k).filter((k) => l.has(k)); };

const RELLENO = /\b(espana|spain|oficial|official|web|sede|electronica|banco|bank|online|on line|iniciar|inicia|inicio|sesion|login|log|sign|signin|acceso|accede|acceder|area|clientes?|cliente|soporte|support|ayuda|help|bienvenid[oa]s?|welcome|home|portal|a|al|to|in|de|del|la|el|los|tu|your|cuenta|account|secure|seguro|es|com|verificacion|verificar|verify|pago|pagos|envio|envios|seguimiento|tracking|logo|logotipo)\b/g;
/** Por quién se presenta la página: porque su título o su logotipo es ese nombre, no porque lo nombre de pasada. */
export function sePresenta(p) {
  const trozos = [...`${p.titulo}`.split(/\s+[|·–—:»-]\s+|\s*[|·:»]\s*/), p.sitio, ...(p.arriba ?? []).slice(0, 2)].filter(Boolean).map((t) => ({ entero: llano(t), solo: llano(t).replace(RELLENO, ' ').replace(/\s+/g, ' ').trim() }));
  return MARCAS.find((m) => m.alias.some((a) => trozos.some((t) => t.entero === a || t.solo === a)));
}

const FIRMA = [
  ['renueva', /renovaci[oó]n autom[aá]tica|se renovar[aá](?! el contrato de trabajo)|renueva (de forma )?autom[aá]tica(mente)?|auto-?renew|renews? automatically/i, 'ojo', (di) => di`Se renueva solo: si no lo cancelas, te vuelven a cobrar`],
  ['prueba', /(prueba|trial|primer(os)? (mes|\d+ (d[ií]as|meses))|gratis (durante|los)|free for|first (month|\d+ (days|months)))[^.]{0,140}(despu[eé]s|luego|a partir|then|after|posteriormente)[^.]{0,90}(€|\$|£|\beur\b|euros?)/i, 'ojo', (di) => di`Lo gratis se acaba, y después se paga`],
  ['permanencia', /permanencia|compromiso m[ií]nimo|(m[ií]nimo|periodo) de \d+ meses|minimum (term|contract)/i, 'ojo', (di) => di`Te obliga a quedarte un tiempo`],
  ['penaliza', /penalizaci[oó]n|cargo por cancelaci[oó]n|coste de cancelaci[oó]n|early termination|cancellation fee/i, 'ojo', (di) => di`Irte antes cuesta dinero`],
  ['nodevuelve', /no (se )?(admiten|aceptan|realizan|hacen)( cambios (ni|o))? devoluciones|no (es )?reembolsable|non-?refundable|no refunds/i, 'ojo', (di) => di`No devuelven el dinero`],
  ['siniva', /iva no incluido|sin iva|\+ ?iva\b|m[aá]s iva|(excl\.?|excluding|plus|\+) ?vat/i, 'dato', (di) => di`Al precio le falta el IVA`],
  ['gastos', /gastos de (gesti[oó]n|tramitaci[oó]n|manipulaci[oó]n)|(handling|service|booking) fee/i, 'dato', (di) => di`Hay gastos que no están en el precio`],
  ['premium', /(sms|mensajes?|llamadas?)[^.]{0,30}(premium|tarificaci[oó]n)|\b(803|806|807|905|118\d\d)[ .\d]{3,}|coste (m[aá]ximo )?(de la )?llamada/i, 'ojo', (di) => di`Llamar o escribir ahí cuesta dinero`],
  ['ceden', /(ced(er|emos|eremos|idos)|compart(ir|imos|iremos|idos)|comunica(r|remos))[^.]{0,60}(terceros|socios|colaboradores|empresas del grupo)|share[^.]{0,60}(partners|third part)/i, 'dato', (di) => di`Pasan tus datos a otras empresas`],
];
/** Las condiciones que importan, con la frase tal cual y si está escrita en pequeño o en pálido. */
export function letraPequena(p, di = TAL_CUAL) {
  return FIRMA.flatMap(([id, r, peso, dice]) => { const x = p.letras.filter((y) => r.test(y.dice)).sort((a, b) => a.dice.length - b.dice.length)[0]; if (!x) return []; const frase = x.dice.split(/(?<=[.!?])\s+/).find((f) => r.test(f)) ?? x.dice, pequena = x.px < 12, palida = x.contraste !== undefined && x.contraste < 3.5; return [{ id, peso, dice: dice(di), cita: corta(frase, 260), sel: x.sel, porque: pequena && palida ? di`Está escrito en pequeño y casi del color del fondo.` : pequena ? di`Está escrito en pequeño (${Math.round(x.px)} píxeles).` : palida ? di`Está escrito casi del color del fondo.` : '' }]; });
}

const SOPORTE = /(virus|infectad|troyano|spyware|malware|hackead|bloquead|infected|hacked|locked|blocked)[^]{0,400}?(llam[ae]|contact|call|soporte|support|asistencia)[^]{0,160}?((?:\+|00)?\d[\d ().-]{7,16}\d)/i;
export const ORDEN = /powershell|mshta|\bcmd(\.exe)? ?\/[ck]|\biex\b|invoke-(webrequest|expression)|\biwr\b|osascript|curl [^\n]{0,200}\| ?(ba|z)?sh|base64 (-d|--decode)|rundll32|regsvr32|msiexec/i, PEGALA = /(win(dows)?|⊞|❖)\s*(key|tecla)?\s*\+\s*[rx]\b|tecla windows[^.]{0,40}\br\b|(abre|open)[^.]{0,30}(terminal|powershell|s[ií]mbolo del sistema|ejecutar|run dialog)|(ctrl|control|⌘|cmd)\s*\+\s*v[^.]{0,60}(enter|intro)/i;
/** Lo que se ve en la página: a quién dice que pertenece, qué pide y qué firma quien acepta. */
export function miraPagina(p, url, di = TAL_CUAL) {
  const l = [], host = new URL(url).hostname, d = dominioDe(descifra(host)), pide = loQuePide(p), graves = pide.filter((k) => GRAVES.includes(k)), dicho = DICHO(di), m = sePresenta(p), ajena = m && !esDe(m, host) ? m : undefined, cualquiera = DE_CUALQUIERA.test(host) || GRATIS.some((x) => host.endsWith(`.${x}`));
  // Las instrucciones suelen estar escondidas hasta que se pulsa, y por eso se mira también lo que no se ve. Una noticia que lo cuenta es larga; la trampa, no
  const pegala = PEGALA.exec(`${p.texto}\n${p.todo}`), orden = ORDEN.test(p.codigo) || ORDEN.test(p.todo), humano = /captcha|robot|humano|\bhuman\b|verif(y|ic)|cloudflare/i.test(`${p.texto}\n${p.todo.slice(0, 20000)}`);
  if (pegala && humano && (orden || p.copia) && p.texto.length < 1800) l.push({ id: 'pega', peso: 'no', dice: di`Te pide pegar una orden en tu ordenador. Eso instala un virus`, porque: di`Ninguna página comprueba que eres una persona haciéndote pulsar Windows + R o abrir el Terminal. Es un engaño muy extendido.`, cita: corta(limpio(pegala[0]), 80) });
  else if (pegala && orden && !humano && p.texto.length < 6000) l.push({ id: 'orden', peso: 'ojo', dice: di`Te pide ejecutar una orden en tu ordenador`, porque: di`Hazlo solo si has venido a instalar ese programa y estás seguro de que la web es la suya.`, cita: corta(limpio(pegala[0]), 80) });
  const asusta = SOPORTE.exec(`${p.dialogos ?? ''}\n${p.texto}`); if (asusta && /windows|microsoft|apple|mac\b|ordenador|equipo|computer|\bpc\b|m[oó]vil|device/i.test(p.texto + (p.dialogos ?? '')) && (p.dialogos || p.texto.length < 4000)) l.push({ id: 'soporte', peso: 'no', dice: di`Te asusta con un virus para que llames a un teléfono`, porque: di`Una página no puede saber si tu ordenador tiene un virus, y nadie pone ahí su teléfono para ayudarte. Cierra la ventana y ya está.`, cita: corta(limpio(asusta[3]), 40) });
  if (pide.includes('semilla')) l.push({ id: 'semilla', peso: 'no', dice: di`Pide las palabras secretas de tu monedero de criptomonedas`, porque: di`Quien las tiene se lo lleva todo. Nadie de verdad las pide nunca.` });
  if (ajena) l.push({ id: 'pasa', marca: ajena.nombre, peso: graves.length || pide.includes('telefono') ? 'no' : 'ojo', dice: di`Se presenta como ${ajena.nombre}, pero la dirección es ${d}`, porque: di`La de ${ajena.nombre} es ${ajena.dominios[0]}. Entra escribiéndola tú, no desde el mensaje.` });
  if (graves.length) l.push({ id: 'pide', peso: ajena ? 'no' : 'dato', dice: di`Pide ${junta(graves.map((k) => dicho[k]), di`y`)}`, porque: graves.includes('pin') ? di`El código que te llega al móvil es la llave de tu cuenta: no se lo des a nadie, ni aunque te llamen.` : '' });
  if (graves.length && cualquiera && !ajena) l.push({ id: 'cualquiera', peso: 'ojo', dice: di`Eso lo pide una página que puede haber hecho cualquiera`, porque: di`${host} deja montar páginas y formularios gratis a todo el mundo.` });
  const fuera = p.formularios.find((f) => f.va && dominioDe(f.va) !== dominioDe(host) && (f.clave || graves.length)); if (fuera) l.push({ id: 'manda', peso: 'ojo', dice: di`Lo que escribas no va a esta web, sino a ${dominioDe(fuera.va)}`, porque: di`Puede ser su empresa de cobros. Si no te suena, no sigas.` });
  if (graves.length && !p.legal && !p.contacto && !(m && !ajena)) l.push({ id: 'nadie', peso: 'ojo', dice: di`No dice quién está detrás`, porque: di`Pide datos importantes y no hay aviso legal, ni condiciones, ni una forma de contacto. En Europa es obligatorio.` });
  const marcadas = p.campos.filter((c) => c.marcada && c.rotulo && !/record|remember|mantener|sesi[oó]n|necesari|t[eé]cnicas|esencial|necessary|essential|keep me/i.test(c.rotulo)); if (marcadas.length) l.push({ id: 'marcadas', peso: 'ojo', dice: marcadas.length === 1 ? di`Hay una casilla que ya viene marcada` : di`Hay ${marcadas.length} casillas que ya vienen marcadas`, porque: di`Si no la quitas, estás diciendo que sí sin haberlo elegido.`, cita: marcadas.slice(0, 4).map((c) => `«${corta(c.rotulo, 120)}»`).join(' · '), sel: marcadas[0].sel });
  if (p.cookies?.length && !p.cookies.some((t) => /rechaz|deneg|(solo|s[oó]lo|[uú]nicamente) .*(necesari|esencial|t[eé]cnic|obligator)|reject|decline|deny|refuse|necessary only|only (necessary|essential)|continuar sin/i.test(t))) l.push({ id: 'cookies', peso: 'dato', dice: di`Para aceptar las cookies hay un botón; para decir que no, hay que buscarlo`, porque: di`Rechazar tendría que ser igual de fácil.`, cita: p.cookies.slice(0, 5).map((t) => `«${corta(t, 40)}»`).join(' · ') });
  return [...l, ...letraPequena(p, di)];
}

// ── Quién se entera de que has entrado ──
const MIRAN = [['Google', /(^|\.)(google-analytics|googletagmanager|doubleclick|googleadservices|googlesyndication|analytics\.google)\.(com|net)$/], ['Meta (Facebook e Instagram)', /(^|\.)(facebook\.net|facebook\.com)$/], ['TikTok', /(^|\.)(analytics\.tiktok|tiktok)\.com$|(^|\.)ttwstatic\.com$/], ['Microsoft', /(^|\.)(bat\.bing\.com|clarity\.ms|adnxs\.com)$/], ['X', /(^|\.)(ads-twitter|analytics\.twitter)\.com$/], ['LinkedIn', /(^|\.)(licdn|ads\.linkedin)\.com$/], ['Snapchat', /(^|\.)(sc-static\.net|tr\.snapchat\.com)$/], ['Pinterest', /(^|\.)(ct\.pinterest\.com|pinimg\.com)$/], ['Amazon', /(^|\.)amazon-adsystem\.com$/], ['Criteo', /(^|\.)criteo\.(com|net)$/], ['Taboola', /(^|\.)taboola\.com$/], ['Outbrain', /(^|\.)outbrain\.com$/], ['Adobe', /(^|\.)(demdex\.net|omtrdc\.net)$/], ['Yandex', /(^|\.)yandex\.(ru|com)$/], ['Comscore', /(^|\.)scorecardresearch\.com$/], ['HubSpot', /(^|\.)(hs-analytics|hubspot|hs-scripts)\.(net|com)$/], ['Klaviyo', /(^|\.)klaviyo\.com$/], ['PubMatic', /(^|\.)pubmatic\.com$/], ['Magnite', /(^|\.)rubiconproject\.com$/], ['Adform', /(^|\.)adform\.net$/], ['Teads', /(^|\.)teads\.tv$/], ['Quantcast', /(^|\.)(quantserve|quantcount)\.com$/]];
const GRABAN = [['Hotjar', /(^|\.)hotjar\.(com|io)$/], ['Microsoft Clarity', /(^|\.)clarity\.ms$/], ['FullStory', /(^|\.)fullstory\.com$/], ['Mouseflow', /(^|\.)mouseflow\.com$/], ['Smartlook', /(^|\.)smartlook\.(com|cloud)$/], ['Lucky Orange', /(^|\.)luckyorange\.(com|net)$/], ['LogRocket', /(^|\.)(logrocket|lr-ingest)\.(com|io)$/], ['Yandex Metrica', /(^|\.)mc\.yandex\.ru$/]];
/** `hosts`: a quién ha pedido cosas la página nada más abrirse, sin haber aceptado nada. */
export function quienMira(hosts, di = TAL_CUAL) {
  const de = (l) => l.filter(([, r]) => hosts.some((h) => r.test(h))).map(([n]) => n), miran = de(MIRAN), graban = de(GRABAN), l = [];
  if (graban.length) l.push({ id: 'graban', peso: 'dato', dice: di`Graba lo que haces en la página: dónde pulsas y por dónde mueves el ratón`, porque: di`Con ${junta(graban, di`y`)}, y ha empezado antes de que aceptes nada.` });
  if (miran.length) l.push({ id: 'miran', peso: 'dato', dice: di`Sin que aceptes nada, ya saben que has entrado: ${junta(miran, di`y`)}`, porque: di`En Europa hay que pedirte permiso antes.` }); return l;
}

// ── Las prisas ──
/** Va dentro de la página: lo que parece una cuenta atrás, con los segundos que marca. Los números pueden ir cada uno en su caja. */
export function relojes() {
  const l = []; for (const e of document.body.querySelectorAll('*')) {
    if (!e.checkVisibility({ visibilityProperty: true, opacityProperty: true })) continue; const t = (e.innerText ?? '').trim(); if (!t || t.length > 90 || !/\d/.test(t)) continue;
    const n = [...t.matchAll(/\d+/g)].map((m) => Number(m[0])); if (n.length < 2 || n.length > 4 || n.slice(-2).some((x) => x > 59) || /[€$£%]/.test(t)) continue; const dos = /\d{1,3}\s*:\s*\d{2}/.test(t), unidades = /\b(d[ií]as?|days?|h|hrs?|horas?|hours?|m|min|mins|minutos?|minutes?|s|seg|sec|segundos?|seconds?)\b/i.test(t.replace(/\d+/g, ' ')); if (!dos && !unidades) continue;
    let c = e; while (c.parentElement && c.parentElement !== document.body && (c.innerText ?? '').length < 60 && (c.parentElement.innerText ?? '').length < 260) c = c.parentElement; const cerca = (c.innerText ?? t).replace(/\s+/g, ' ').trim(); // de qué es la cuenta atrás lo dice lo que tiene al lado
    l.push({ clave: cerca.replace(/\d+/g, '#').slice(0, 160), de: performance.now() / 1000, segundos: n.reverse().reduce((s, x, i) => s + x * [1, 60, 3600, 86400][i], 0), cuantos: n.length, dice: t.replace(/\s+/g, ' '), largo: t.length, cerca: cerca.slice(0, 200) });
  }
  return l.sort((a, b) => b.cuantos - a.cuantos || a.largo - b.largo).slice(0, 12);
}
const PRISA = [['viendo', '(\\d+)\\s+(?:personas?|clientes?|usuarios?|visitantes?|people|visitors?|shoppers?|others?)[^.!\\n]{0,40}(?:viendo|mirando|viewing|looking|watching)'], ['quedan', '(?:quedan?|only|just|[uú]ltim[oa]s)\\s+(?:solo |s[oó]lo )?(\\d+)(?![\\d.,]*\\s*(?:€|\\$|d[ií]as?|horas?|minutos?|days?|hours?|minutes?))'], ['vendidos', '(\\d+)\\s+(?:vendid[oa]s?|comprad[oa]s?|personas? (?:lo )?han comprado|sold|bought|pedidos)[^.!\\n]{0,40}(?:hoy|[uú]ltim|today|last|hora|24)']];
/** Va dentro de la página: lo que mete prisa con un número. */
export function prisas(PRISA) { const t = (document.body?.innerText ?? '').split('\n').map((x) => x.replace(/\s+/g, ' ').trim()).filter((x) => x && x.length < 200); return PRISA.flatMap(([id, r]) => { const f = t.find((x) => new RegExp(r, 'i').test(x)), m = f && new RegExp(r, 'i').exec(f); return m ? [{ id, n: Number(m[1]), dice: f }] : []; }); }
export { PRISA };
/** Lo que se ve al abrirla como varias personas distintas. `cuenta`: { antes, ahora, pasan, manana?, luego? } en segundos; `numeros`: [{ id, dice, bajo, bajo2, alto }]. */
export function trucos({ cuenta, numeros = [] } = {}, di = TAL_CUAL) {
  const l = [], dilo = (s) => (s >= 86400 ? di`${Math.floor(s / 86400)} días y ${Math.floor((s % 86400) / 3600)} horas` : s >= 3600 ? di`${Math.floor(s / 3600)} h y ${Math.floor((s % 3600) / 60)} min` : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`);
  if (cuenta && cuenta.pasan >= 15 && Math.abs(cuenta.ahora - cuenta.antes) <= 3) l.push({ id: 'cuenta', peso: 'ojo', dice: di`La cuenta atrás empieza de nuevo con cada persona que entra`, porque: di`La he abierto dos veces, como dos personas distintas y con ${cuenta.pasan} segundos de diferencia: las dos veces marcaba ${dilo(cuenta.antes)}. Si fuera de verdad, la segunda marcaría menos.`, cita: cuenta.dice });
  else if (cuenta?.manana !== undefined && Math.abs(cuenta.luego - (cuenta.antes - (cuenta.mueve ?? 7200))) <= 8 && Math.abs(cuenta.manana - cuenta.antes) <= 8) l.push({ id: 'diaria', peso: 'ojo', dice: di`La oferta «acaba» todos los días`, porque: di`He adelantado un día el reloj del navegador y la cuenta atrás vuelve a marcar lo mismo, ${dilo(cuenta.antes)}. Mañana seguirá ahí.`, cita: cuenta.dice });
  for (const x of numeros) if (x.bajo === x.bajo2 && x.alto !== undefined && x.alto !== x.bajo) l.push({ id: 'inventado', peso: 'ojo', dice: x.id === 'viendo' ? di`El número de personas que lo están mirando es inventado` : x.id === 'quedan' ? di`Los que «quedan» son un número inventado` : di`Los que «se han vendido» son un número inventado`, porque: di`Lo saca tu propio navegador al azar: con un azar bajo pone ${x.bajo}, y con uno alto, ${x.alto}.`, cita: x.dice });
  return l;
}

// ── El mensaje ──
/** Las estafas de siempre, cómo se reconocen y cómo funcionan. Hacen falta todas sus señales. */
const CUENTOS = [
  ['hijo', [/(?<!\p{L})(mam[aá]|pap[aá]|mami|papi|mum|mom|dad)(?!\p{L})/iu, /(nuevo|otro|new) (n[uú]mero|m[oó]vil|tel[eé]fono|number|phone)|(m[oó]vil|tel[eé]fono|phone)[^.]{0,40}(rot|ca[ií]do|estrope|mojad|perd|broke|lost)|(roto|estropead\w*|perdid\w*|ca[ií]do|mojad\w*) (el |mi )?(m[oó]vil|tel[eé]fono)/i], 'no', (di) => [di`el hijo que ha perdido el móvil`, di`Escriben desde un número nuevo haciéndose pasar por un hijo y, al rato, piden dinero con prisa. Llámale al número de siempre antes de nada.`]],
  ['codigo', [/c[oó]digo|\bcode\b/i, /(p[aá]sa|env[ií]a|manda|reenv[ií]a|dime|di|dame|send|forward|tell)\w*[^.]{0,60}(c[oó]digo|\bcode\b)|c[oó]digo[^.]{0,40}(por error|equivocad|by mistake)/i], 'no', (di) => [di`el código que llega «por error»`, di`Ese código abre tu cuenta, casi siempre la de WhatsApp. Quien lo pide se queda con ella. No se lo des a nadie.`]],
  ['bizum', [/bizum/i, /acepta|solicitud|autoriza|confirma[^.]{0,30}(recibir|cobr)/i], 'no', (di) => [di`el Bizum al revés`, di`En vez de mandarte dinero te mandan una petición: al aceptarla, pagas tú. Para cobrar un Bizum no hay que aceptar nada.`]],
  ['remoto', [/anydesk|teamviewer|quick ?assist|asistencia r[aá]pida|rustdesk|control remoto|remote (access|control)/i], 'no', (di) => [di`el falso técnico`, di`Con ese programa ven y manejan tu ordenador o tu móvil, y con él entran en tu banco. Ni un banco ni Microsoft te lo van a pedir.`]],
  ['regalo', [/tarjetas? (de )?regalo|gift cards?|(google play|steam|apple|amazon)[^.]{0,20}(c[oó]digos?|tarjetas?|cards?)/i, /compra|manda|env[ií]a|foto|rasca|buy|send|scratch/i], 'no', (di) => [di`pagar con tarjetas regalo`, di`Nadie cobra una deuda, una multa ni un premio con tarjetas regalo. Una vez dado el código, el dinero no se recupera.`]],
  ['chantaje', [/te (he |hemos )?(grabad|graba|infectad|hackead)|(v[ií]deo|webcam|c[aá]mara)[^.]{0,80}(contactos|familia|amigos)|recorded you/i, /pag|bitcoin|btc|transfer|pay/i], 'no', (di) => [di`el chantaje con un vídeo que no existe`, di`Lo mandan igual a miles de personas. No tienen nada. No contestes ni pagues, aunque pongan una contraseña tuya: la sacan de listas robadas.`]],
  ['paquete', [/paquete|env[ií]o|entrega|reparto|aduana|parcel|package|delivery|customs/i, /pag(a|o|ue|ar)|tasas?|€|\beur|direcci[oó]n (incompleta|incorrecta|err[oó]nea)|reprogram|retenid|no (hemos|se ha) podid|fee|reschedul|held/i, 'enlace'], 'ojo', (di) => [di`el paquete retenido`, di`Piden una cantidad pequeña para quedarse con tu tarjeta. Si esperas un paquete, entra tú en la web de la empresa y pon allí el número de seguimiento.`]],
  ['paquete', [/paquete|env[ií]o|entrega|aduana|parcel|package|customs/i, /retenid|aduana|devuelt|bloquead|pendiente de pago|held|returned|customs/i, /(?<!\p{L})(pague|paga|abone|abona|ingrese|transfiera)(?!\p{L})|(debe|debes|tiene que|tienes que|hay que|es necesario) (pagar|abonar)|(please|must|to) pay/iu], 'ojo', (di) => [di`el paquete retenido`, di`Piden una cantidad pequeña para quedarse con tu tarjeta. Si esperas un paquete, entra tú en la web de la empresa y pon allí el número de seguimiento.`]],
  // Que lo mandes contestando. «Nunca envíes tu clave» y «te enviamos tu tarjeta nueva» son avisos de los buenos
  ['contesta', [/(?<!(?<!\p{L})(no|nunca|jam[aá]s|never|not|don['’]t)\s(\p{L}+\s){0,3})(?<!(?<!\p{L})(te|le|se|os|nos)\s)(?<!\p{L})(env[ií][ae](n?os|me)?|m[aá]nd[ae](n?os|me)?|facil[ií]t[ae](n?os|me)?|ind[ií]qu?[ae](n?os|me)?|d[ií]ga(n?os|me)|d[ií](me|nos)|respond[ae]|contest[ae]|send|reply|text)(?!\p{L})[^.!?\n]{0,40}?((?<!\p{L})(n[uú]mero|datos|foto|fotos|d[ií]gitos|number|details|photo)( y \p{L}+)? (de |of )?(la |tu |su |your |the )?(tarjeta|card)|(?<!\p{L})(su|your) (tarjeta|card)(?! (nuev|de (?!cr[eé]dito|d[eé]bito)|a |antigu|caducad|en |regalo))|(?<!\p{L})(cvv|cvc)(?!\p{L})|(?<!\p{L})(tu|su|your) (pin|clave|claves|contraseñas?|password|passcode)(?!\p{L}))/iu], 'no', (di) => [di`que mandes tu tarjeta o tu clave en un mensaje`, di`Ninguna empresa, ni tu banco, pide eso contestando a un mensaje. Quien lo recibe puede pagar con ello al momento.`]],
  ['multa', [/multa|sanci[oó]n|infracci[oó]n|\bdgt\b|(toll|unpaid)[^.]{0,20}(fee|toll|fine)|\bfine\b/i, 'enlace'], 'ojo', (di) => [di`la multa por mensaje`, di`La DGT no manda multas por SMS ni por correo con un enlace para pagar. Llegan por carta certificada o a su aplicación.`]],
  ['banco', [/cuenta|tarjeta|banc|acceso|account|card|access|log ?in|bbva|santander|caixabank|sabadell|bankinter|unicaja|kutxabank|ibercaja|abanca|paypal|\bING\b/i, /bloquead|suspendid|limitad|desactivad|inusual|no autorizad|sospechos|nuevo dispositivo|cargo de|locked|suspend|unusual|unauthori/i, 'enlace o teléfono'], 'ojo', (di) => [di`el aviso falso del banco`, di`Un banco no te manda un enlace para que entres ni te pide las claves. Abre tú su aplicación, o llama al número que viene en tu tarjeta.`]],
  ['hacienda', [/devoluci[oó]n|reembolso|abono|refund/i, /hacienda|agencia tributaria|aeat|seguridad social|tax/i, 'enlace'], 'ojo', (di) => [di`la devolución de Hacienda`, di`Hacienda no paga las devoluciones con un enlace ni pide la tarjeta. Lo puedes ver entrando tú en su sede.`]],
  ['premio', [/has (ganado|sido (seleccionad|elegid))|felicidades|enhorabuena|premio|ganador|you('ve| have) (won|been selected)|congratulations|winner/i, /reclam|recog|recib|pulsa|clic|enlace|gastos de env[ií]o|claim|click|redeem|shipping/i], 'ojo', (di) => [di`el premio de un sorteo en el que no has jugado`, di`Piden «solo los gastos de envío» para quedarse con tu tarjeta, o te apuntan a un pago de cada mes.`]],
  ['trabajo', [/trabajo|empleo|oferta laboral|job|part.?time|\bearn\b/i, /(desde casa|whats?app|telegram|like|me gusta|valorar|rese[nñ]as|sin experiencia|remote|no experience)/i, /€|\$|eur|al d[ií]a|por d[ií]a|a day|daily|comisi[oó]n|ganar?/i], 'ojo', (di) => [di`el trabajo fácil`, di`Empiezan pagando poco por dar «me gusta» y luego piden que pongas dinero tú para cobrar más. Ese dinero no vuelve.`]],
  ['inversion', [/invert|inversi[oó]n|cripto|bitcoin|trading|invest|crypto/i, /garantizad|rentabilidad|beneficios?|duplica|sin riesgo|\d+ ?%|ganancias|guaranteed|profit|risk.free/i], 'ojo', (di) => [di`la inversión que no puede perder`, di`Nadie puede prometer ganancias seguras. En España puedes mirar si una empresa tiene permiso en la web de la CNMV.`]],
  ['cobro', [/(se (le |te )?(han? |van? a )?(cobrad|cargad|renovad|cobrar|cargar|renovar)|will be charged|has been charged|your (subscription|order)|(invoice|payment|purchase)[^]{0,80}(not|n['’]t) (authori[sz]e|recogni[sz]e|make|place))/i, /llam|cancel|anular|call|dispute/i, 'teléfono'], 'ojo', (di) => [di`la factura que no es tuya`, di`Quieren que llames asustado para cancelarla, y en esa llamada te sacan la tarjeta o el control del ordenador. Mira el cargo en tu banco, no llames a ese número.`]],
  ['herencia', [/herencia|fondos|beneficiari|heredero|inheritance|funds|beneficiary/i, /mill[oó]n|millones|million|abogad|lawyer|barrister/i], 'no', (di) => [di`la herencia de un desconocido`, di`Piden adelantar gastos para cobrar una fortuna que no existe.`]],
];
const APRIETA = /urgente|[uú]ltimo aviso|(en|antes de) (las pr[oó]ximas )?\d+ ?(h\b|horas)|inmediat|hoy mismo|de lo contrario|si no (lo haces|responde|paga|act[uú]a)|evitar? (el|la|un|una) (bloqueo|cargo|cancelaci|sanci|recargo)|urgent|within \d+ hours|immediately|final notice/i;
const TELEFONO = /(?:(?:\+|00)\d{1,3}[ .-]?)?(?:\d[ .-]?){9,12}/, ENLACE = /(?:https?:\/\/|www\.)[^\s<>"'«»)\]]+|(?<![@\w.])(?:[a-z\d](?:[a-z\d-]*[a-z\d])?\.)+(?:com|es|net|org|info|top|xyz|shop|online|site|club|app|link|live|store|icu|vip|io|co|me|eu|cat|gal|eus|ly|gl|cc|pw|ru|cn|tk|ml|ga|cf|gq|life|world|today|click|buzz|fun|space|website|win|bid|loan|work|cfd|sbs|bond|help|support|pro|biz|mx|ar|cl|pe|pt|fr|it|de|uk|us|dev|gob\.es|com\.es)(?::\d+)?(?:\/[^\s<>"'«»)\]]*)?/giu;
/** Los enlaces de un mensaje, como direcciones enteras. También los que vienen troceados para que no salte ningún filtro: hxxps, [.] */
export const enlacesDe = (t) => [...new Set([...String(t ?? '').replace(/hxxp/gi, 'http').replace(/\[\.\]|\(\.\)/g, '.').matchAll(ENLACE)].map(([x]) => { const y = x.replace(/[.,;:!?…]+$/, ''); try { return new URL(/^https?:/i.test(y) ? y : `https://${y}`).href; } catch { return undefined; } }).filter(Boolean))];
/** Lo que delata al mensaje por lo que dice. */
export function miraMensaje(texto, di = TAL_CUAL) {
  const t = String(texto ?? ''), sin = t.replace(ENLACE, ' '), hay = { enlace: enlacesDe(t).length > 0, teléfono: TELEFONO.test(sin) }, l = [];
  for (const [id, senales, peso, dice] of CUENTOS) if (senales.every((s) => (typeof s === 'string' ? s.split(' o ').some((x) => hay[x]) : s.test(sin)))) { const [como, porque] = dice(di); l.push({ id, cuento: true, peso, dice: di`Se parece a una estafa muy conocida: ${como}`, porque }); if (l.length > 1) break; }
  if (l.length && APRIETA.test(sin)) l.push({ id: 'prisa', peso: 'dato', dice: di`Mete prisa`, porque: di`Es para que no te dé tiempo a pensarlo. Si es de verdad, puede esperar a que lo compruebes.`, cita: corta(limpio(sin.split(/(?<=[.!?\n])/).find((f) => APRIETA.test(f)) ?? ''), 160) });
  return l;
}

// ── «¿Me fío de esto?», dicho con palabras ──
const DUDA = /¿?\s*(?:(?:crees|mira|m[ií]rame|dime|comprueba|sabes|quiero saber|do you think|check|tell me)\s+(?:que\s+|si\s+|if\s+)?)?(?:(?:me|te|nos)\s+(?:puedo\s+|podemos\s+)?f[ií](?:o|ar|amos)(?!\p{L})|(?:puedo|podemos)\s+fiar(?:me|nos)(?!\p{L})|(?:(?:esto|este|esta)\s+(?:mensaje|correo|sms|enlace|web|p[aá]gina|oferta|tienda|anuncio)?\s*)?(?:es|ser[aá]|parece)\s+(?:una?\s+)?(?:estafa|timo|fraude|enga[ñn]o|phishing|trampa|de\s+fiar|fiable|leg[ií]tim[oa])(?!\p{L})|huele\s+a\s+(?:estafa|timo)|(?:is\s+(?:this|it|that)\s+)(?:an?\s+)?(?:\p{L}+\s+)?(?:scam|legit|legitimate|phishing|fraud|trustworthy)(?!\p{L})|can\s+i\s+trust|scam\s+or\s+not)/iu;
const DUDA_FLOJA = /¿?\s*(?:(?:esto|este mensaje|este correo|esta web)\s+)?(?:es|ser[aá])\s+(?:verdad|segur[oa]|real|fals[oa]|de verdad)\s*\??|is\s+(?:this|it)\s+(?:real|safe|true|fake)/iu, DE_PASO = /^(?:[\s¿?:;,.\-–—"«»]|(?:de|en|este|esta|esto|ese|esa|el|la|los|las|un|una|mensaje|correo|sms|enlace|web|p[aá]gina|oferta|tienda|anuncio|que me (?:han|ha) (?:mandado|llegado|enviado|entrado)|me ha llegado|this|that|message|email|website|site|link|the)(?![\p{L}.\d-]))+/iu;
const MANDATO = /^\W*(?:por favor\W+)?(?:av[ií]s|busca|b[uú]sc|mira|m[ií]ra|revisa|haz|h[aá]z|quiero|necesito|pon|entra|abre|ve a|descarga|desc[aá]rga|compra|reserva|pide|p[ií]de|cada|resum|res[uú]m|traduce|dime|dame|ense[ñn]|c[oó]mo|qu[eé]|cu[aá]|d[oó]nde|por qu[eé]|find|look|check|get|buy|book|open|go to|every|how|what|where|when|why|tell|show|make|summar)/iu;
/** Si se pregunta por algo que va aparte, como una foto: «¿me fío?», «¿esto es una estafa?». */
export const esDuda = (t) => DUDA.test(t) || /\bis (this|that|it)\b.{0,25}\b(scam|legit|phishing|fraud|trustworthy)/i.test(t) || (DUDA_FLOJA.test(t) && !/[\p{L}\d]/u.test(t.replace(DUDA_FLOJA, '').replace(DE_PASO, '')));
/** Si lo que se escribe es una duda de estas, el mensaje o la web por la que se pregunta. También vale pegar sin más un mensaje que huele mal. */
export function dudaDe(texto) {
  const t = String(texto ?? '').trim(), raro = (x) => miraMensaje(x).some((y) => y.cuento) || enlacesDe(x).some((u) => miraDireccion(u).some((y) => ['no', 'ojo'].includes(y.peso))), quita = (r) => { const m = r.exec(t); return m && [t.slice(0, m.index), t.slice(m.index + m[0].length)].map((x) => x.replace(DE_PASO, '').replace(/[\s¿:]+$/, '').trim()).filter(Boolean).join('\n'); };
  const seguro = quita(DUDA); if (seguro && (enlacesDe(seguro).length || seguro.split(/\s+/).length > 3)) return seguro.replace(/\?+$/, ''); const flojo = quita(DUDA_FLOJA); if (flojo && (raro(flojo) || (enlacesDe(flojo).length && flojo.length < 300))) return flojo.replace(/\?+$/, '');
  return !MANDATO.test(t) && t.split(/\s+/).length > 4 && raro(t) ? t : undefined;
}

// ── Lo que se dice al final ──
const SOSPECHA = ['lleva', 'imita', 'numeros', 'nadie', 'manda', 'nueva', 'descarga', 'disfraz', 'casa', 'avisos', 'cualquiera'];
/** 'no' (no te fíes), 'ojo' (con cuidado) o 'nada' (no se ve nada raro, que no es lo mismo que ser de fiar). */
export function juicio(l) { const hay = (id) => l.some((x) => x.id === id); if (l.some((x) => x.peso === 'no') || (['lleva', 'imita'].some(hay) && (hay('pide') || l.some((x) => x.cuento))) || (l.some((x) => x.cuento) && ['nueva', 'descarga', 'gratis', 'numeros', 'disfraz'].some(hay)) || SOSPECHA.filter(hay).length > 2) return 'no'; return l.some((x) => x.peso === 'ojo') ? 'ojo' : 'nada'; }
/** Qué hacer ahora. */
export function consejos(l, que = juicio(l), di = TAL_CUAL, dentro = false, enlace = true) { // `dentro`: ya tiene la página delante
  const hay = (...ids) => l.some((x) => ids.includes(x.id)), marca = l.find((x) => x.marca)?.marca;
  if (que === 'nada') return [di`Que no haya visto nada raro no quiere decir que sea de fiar. Si vas a pagar, busca antes el nombre de la tienda y mira qué cuentan otros.`];
  if (que === 'ojo' && !l.some((x) => x.cuento || ['pasa', 'ia'].includes(x.id) || SOSPECHA.includes(x.id))) return [di`No tiene por qué ser una estafa, pero no decidas con prisa. Lee lo que está marcado antes de aceptar.`];
  return [...(que === 'no' ? [dentro ? di`Cierra esta página y no pongas ningún dato.` : enlace ? di`No abras el enlace, no contestes y no pongas ningún dato. Bórralo.` : di`No contestes ni des ningún dato. Bórralo.`] : [di`No pongas ningún dato hasta estar seguro.`]), marca ? di`Si crees que puede ser verdad, entra tú en la web o la aplicación de ${marca}, escribiendo su dirección. Nunca desde el mensaje.` : di`Si crees que puede ser verdad, compruébalo por otro camino: llama tú, a un número que ya tuvieras.`,
    ...(que === 'no' ? [di`Si ya has puesto la tarjeta o las claves del banco, llama ahora a tu banco. Si has puesto una contraseña, cámbiala en todos los sitios donde la uses.`, ...(hay('pega', 'descarga') ? [di`Si has pegado esa orden o has abierto ese archivo, desconecta el ordenador de Internet y pide ayuda antes de volver a entrar en tu banco.`] : []), di`En España te ayudan gratis en el 017, el teléfono de INCIBE.`] : [])];
}
export const TITULO = (que, di = TAL_CUAL) => ({ no: di`No te fíes`, ojo: di`Ve con cuidado`, nada: di`No veo nada raro` })[que];
