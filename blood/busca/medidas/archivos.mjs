// Hace archivos de verdad (docx, odt, xlsx, eml, html…) a partir de textos, para medir y para las pruebas. Sin librerías.
import { crc32, deflateRawSync } from 'node:zlib';

const x = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const XML = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';

/** Un zip con esos archivos: `[[nombre, contenido], …]`. El primero, sin comprimir, como piden los odt. */
export function zip(entradas) {
  const locales = [], central = []; let at = 0;
  entradas.forEach(([nombre, contenido], i) => {
    const n = Buffer.from(nombre), d = Buffer.from(contenido), c = i ? deflateRawSync(d) : d, m = i ? 8 : 0, h = Buffer.alloc(30), k = Buffer.alloc(46);
    h.writeUInt32LE(0x04034b50, 0); h.writeUInt16LE(20, 4); h.writeUInt16LE(0x800, 6); h.writeUInt16LE(m, 8); h.writeUInt16LE(0x21, 12); h.writeUInt32LE(crc32(d), 14); h.writeUInt32LE(c.length, 18); h.writeUInt32LE(d.length, 22); h.writeUInt16LE(n.length, 26);
    k.writeUInt32LE(0x02014b50, 0); k.writeUInt16LE(20, 4); k.writeUInt16LE(20, 6); h.copy(k, 8, 6, 28); k.writeUInt32LE(at, 42);
    locales.push(h, n, c); central.push(k, n); at += 30 + n.length + c.length;
  });
  const c = Buffer.concat(central), f = Buffer.alloc(22);
  f.writeUInt32LE(0x06054b50, 0); f.writeUInt16LE(entradas.length, 8); f.writeUInt16LE(entradas.length, 10); f.writeUInt32LE(c.length, 12); f.writeUInt32LE(at, 16);
  return Buffer.concat([...locales, c, f]);
}

// El texto se escribe como en Markdown: `# título` es un título, y `a | b | c` una fila de una tabla
const lineas = (t) => t.trim().split('\n');
const partes = (t) => { const l = []; for (const s of lineas(t)) { if (!s.trim()) continue; const f = s.includes(' | '), u = l.at(-1); if (f && u?.tabla) u.tabla.push(s.split(' | ')); else if (f) l.push({ tabla: [s.split(' | ')] }); else l.push(s.startsWith('# ') ? { titulo: s.slice(2) } : { texto: s }); } return l; };

export function docx(t) {
  const p = (s, e = '') => `<w:p>${e}<w:r><w:t xml:space="preserve">${x(s)}</w:t></w:r></w:p>`;
  const c = partes(t).map((q) => q.tabla ? `<w:tbl>${q.tabla.map((f) => `<w:tr>${f.map((k) => `<w:tc>${p(k)}</w:tc>`).join('')}</w:tr>`).join('')}</w:tbl>` : q.titulo ? p(q.titulo, '<w:pPr><w:pStyle w:val="Ttulo1"/></w:pPr>') : p(q.texto)).join('');
  return zip([['[Content_Types].xml', `${XML}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="xml" ContentType="application/xml"/></Types>`], ['word/document.xml', `${XML}<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${c}</w:body></w:document>`]]);
}
export function odt(t) {
  const c = partes(t).map((q) => q.tabla ? `<table:table>${q.tabla.map((f) => `<table:table-row>${f.map((k) => `<table:table-cell><text:p>${x(k)}</text:p></table:table-cell>`).join('')}</table:table-row>`).join('')}</table:table>` : q.titulo ? `<text:h text:outline-level="1">${x(q.titulo)}</text:h>` : `<text:p>${x(q.texto)}</text:p>`).join('');
  return zip([['mimetype', 'application/vnd.oasis.opendocument.text'], ['content.xml', `${XML}<office:document-content xmlns:office="urn:oasis:names:tc:opendocument:xmlns:office:1.0" xmlns:text="urn:oasis:names:tc:opendocument:xmlns:text:1.0" xmlns:table="urn:oasis:names:tc:opendocument:xmlns:table:1.0"><office:body><office:text>${c}</office:text></office:body></office:document-content>`]]);
}
/** Una hoja de cálculo. Lo que parece un número va como número, y una fecha `2025-03-12`, como la guarda Excel. */
export function xlsx(t, hoja = 'Hoja1') {
  const s = [], col = (i) => String.fromCharCode(65 + i);
  const filas = lineas(t).map((l, r) => `<row r="${r + 1}">${l.split(' | ').map((v, i) => {
    const a = `${col(i)}${r + 1}`; if (/^\d{4}-\d\d-\d\d$/.test(v)) return `<c r="${a}" s="1"><v>${Date.parse(v) / 864e5 + 25569}</v></c>`;
    if (/^-?\d+(\.\d+)?$/.test(v)) return `<c r="${a}"><v>${v}</v></c>`;
    s.push(v); return `<c r="${a}" t="s"><v>${s.length - 1}</v></c>`; }).join('')}</row>`).join('');
  const M = 'xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"';
  return zip([['[Content_Types].xml', '<Types/>'], ['xl/workbook.xml', `${XML}<workbook ${M} xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="${x(hoja)}" sheetId="1" r:id="rId1"/></sheets></workbook>`],
    ['xl/_rels/workbook.xml.rels', `${XML}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/></Relationships>`],
    ['xl/styles.xml', `${XML}<styleSheet ${M}><cellXfs count="2"><xf numFmtId="0"/><xf numFmtId="14"/></cellXfs></styleSheet>`], ['xl/sharedStrings.xml', `${XML}<sst ${M}>${s.map((v) => `<si><t>${x(v)}</t></si>`).join('')}</sst>`], ['xl/worksheets/sheet1.xml', `${XML}<worksheet ${M}><sheetData>${filas}</sheetData></worksheet>`]]);
}
export const html = (t) => { const p = partes(t), h = p.find((q) => q.titulo)?.titulo ?? ''; return `<!doctype html><html lang="es"><head><meta charset="utf-8"><title>${x(h)}</title><style>p{color:#333}</style><script>var importe = "no es texto";</script></head><body>${p.map((q) => q.tabla ? `<table>${q.tabla.map((f) => `<tr>${f.map((k) => `<td>${x(k)}</td>`).join('')}</tr>`).join('')}</table>` : q.titulo ? `<h1>${x(q.titulo)}</h1>` : `<p>${x(q.texto)}</p>`).join('\n')}</body></html>`; };
export const csv = (t) => `\ufeff${lineas(t).map((l) => l.split(' | ').map((c) => (/[";\n]/.test(c) ? `"${c.replaceAll('"', '""')}"` : c)).join(';')).join('\r\n')}\r\n`;
/** Un correo como los que guarda Thunderbird: `De`, `Para`, `Asunto` y `Fecha` en las primeras líneas, y luego el texto. */
export function eml(t, base64 = false) {
  const [cabeza, ...resto] = t.trim().split('\n\n'), d = Object.fromEntries(cabeza.split('\n').map((l) => [l.slice(0, l.indexOf(':')), l.slice(l.indexOf(':') + 1).trim()]));
  const q = (s) => (/^[\x20-\x7e]*$/.test(s) ? s : `=?UTF-8?B?${Buffer.from(s).toString('base64')}?=`), cuerpo = Buffer.from(resto.join('\n\n'), base64 ? 'utf8' : 'latin1');
  const qp = cuerpo.toString('latin1').replace(/[=\x80-\xff]/g, (c) => `=${c.charCodeAt(0).toString(16).toUpperCase().padStart(2, '0')}`).split('\n').map((l) => l.replace(/(.{1,72}(?![0-9A-F]?$))(?=.)/g, (m) => (/=[0-9A-F]?$/.test(m) ? m : `${m}=\r\n`))).join('\r\n');
  const parte = base64 ? `Content-Type: text/plain; charset=UTF-8\r\nContent-Transfer-Encoding: base64\r\n\r\n${cuerpo.toString('base64').replace(/.{76}/g, '$&\r\n')}` : `Content-Type: text/plain; charset="iso-8859-1"\r\nContent-Transfer-Encoding: quoted-printable\r\n\r\n${qp}`;
  return `From: ${q(d.De)}\r\nTo: ${q(d.Para)}\r\nSubject: ${q(d.Asunto)}\r\nDate: ${d.Fecha}\r\nMIME-Version: 1.0\r\nContent-Type: multipart/alternative; boundary="corte"\r\n\r\n--corte\r\n${parte}\r\n--corte\r\nContent-Type: text/html; charset=UTF-8\r\n\r\n<p>La misma carta, con adornos.</p>\r\n--corte--\r\n`;
}
/** Como lo guardaban los programas antiguos de Windows. */
export const win = (t) => { const m = new Map([['€', 0x80], ['“', 0x93], ['”', 0x94], ['–', 0x96], ['’', 0x92]]); return Buffer.from([...t.replaceAll('\n', '\r\n')].map((c) => m.get(c) ?? c.codePointAt(0))); };
export const utf16 = (t) => Buffer.from(`\ufeff${t.replaceAll('\n', '\r\n')}`, 'utf16le');

/** Un archivo con ese nombre: la extensión dice cómo se hace. Delante, `win:` o `utf16:` cambian cómo se guardan las letras. */
export function archivo(nombre, t) {
  const [, como, limpio] = /^(?:(win|utf16|b64):)?(.*)$/.exec(nombre), ext = limpio.split('.').at(-1);
  if (como === 'win') return [limpio, win(t)]; if (como === 'utf16') return [limpio, utf16(t)];
  const hace = { docx, odt, xlsx, html, csv, eml: (s) => eml(s, como === 'b64') }[ext];
  return [limpio, hace ? hace(t) : t];
}
