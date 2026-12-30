// patron/ contra RegExp: qué patrones acepta JavaScript con la u y con la v, que son los de las casillas de una web.
const vale = (banderas) => (p) => { try { new RegExp(p, banderas); return true; } catch { return false; } };
const cumplen = (p, l) => { let r; try { r = new RegExp(`^(?:${p})$`, 'v'); } catch { return undefined; } return l.filter((t) => r.test(t)); };
export const funciones = { valeConU: vale('u'), valeConV: vale('v'), cumplen };

/** De webs de verdad, y los que JavaScript mira con lupa. */
export const PATRONES = ['', '[0-9]{5}', '\\d{9}', '[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\\.[A-Za-z]{2,}', '[A-Za-z0-9._%+\\-]+@[a-z0-9.\\-]+\\.[a-z]{2,4}$', '[0-9]{3}\\-[0-9]{3}', '[0-9]{8}[A-Za-z]', '(\\+34|0034|34)?[ \\-]*(6|7)[ \\-]*([0-9][ \\-]*){8}', '^\\+?[0-9 ()-]{9,}$', '.{8,}', '(?=.*\\d)(?=.*[a-z])(?=.*[A-Z]).{8,}', '[^\\s@]+@[^\\s@]+', '\\p{L}+', '\\p{L', '\\p{}', '\\pL', '[\\p{L} ]+', '\\_', '\\ ', '\\/', '\\-', '[\\-]', '[\\_]', '[/]', '[(]', '[a-]', '[-a]', '[a-z&&[aeiou]]', '[a-z--b]', '[[a-z]--[b]]', '[[a-z]&&\\w]', '[a&&b--c]', '[&&]', '[a&b]', '[!!]', '[\\!!]', '[$$]', '[\\q{abc|d}]', '[\\q{a-b}]', '\\q{a}', 'a{2', 'a{2}', 'a{,2}', 'a{3,2}', 'a{99999999999,9999999999}', '{', '}', ']', '[', '(', ')', '(a', 'a)', '(?a)', '(?i:a)', '(?<n>a)\\k<n>', '(?<n>a)(?<n>b)', '(?<n>a)|(?<n>b)', '\\k<n>', '\\k', '(?<1>a)', '(?<año>a)', '(?<$>a)', '(?<>a)', '(?<n', '\\1', '(a)\\1', '\\1(a)', '(a)\\2', '[(]\\1', '\\0', '\\00', '\\01', '[\\0]', '[\\1]', '\\c', '\\cA', '\\c1', '[\\cA]', '\\x4', '\\x41', '\\u12', '\\u{110000}', '\\u{}', '\\u{41', '\\ud83d\\ude00', '[\\ud83d\\ude00-\\ud83d\\ude05]', '[😀-😅]', '[😅-😀]', '[z-a]', '[a-\\d]', '[\\d-a]', '[\\d-]', '[\\w-_]', '[\\w.-]', '[\\b]', '[\\B]', '\\B*', '\\b+', '^*', '$?', '*', '+a', 'a**', 'a*?', 'a*??', '(?=a)*', '(?!a)+', '(?<=a)?', '(?:a)*', '|', '|*', 'a|*', '()', '[]', '[^]', '[^^]', '[]]', '[a', '[\\', '\\', '/', '(?:', '(?', '(?<', '(?<=', '(?<a', '[a-b-c]', '[a--b]', '[^a--b]', '[a-z--b-c]', '[\\d--\\d]', '[[]]', '[[^a]b]', '[a[b]c--d]'];
const TROZOS = [...'abzAZ019 .,:;-_/|()[]{}^$*+?\\&!#%<>=@~é😀', '\\d', '\\w', '\\p{L}', '\\p{Lu}', '\\-', '\\.', '\\/', '\\b', '\\1', '\\k<n>', '\\u00e1', '\\u{1f600}', '\\x41', '[', ']', '[^', '[a-z', '(?:', '(?=', '(?<=', '(?!', '(?<n>', '(', ')', '{2}', '{2,}', '{1,3}', '--', '&&', '\\q{', '}'];

const DE_PRUEBA = ['', 'a', 'b', 'c', 'é', 'Z', '😀', '5', '-', '&', '!', ' ', 'ab', 'abc', 'aa', 'd', '12345', '612345678', '612 345 678', 'ana@example.com', 'Ana1234567', '/', '(', '{', '\n'];
const DE_CLASES = ['[', '[', ']', ']', '[^', 'a-z', 'a', 'b', 'é', '--', '--', '&&', '&&', '\\d', '\\w', '\\p{L}', '\\q{abc|d}', '\\&', '-', '1', '+', '*'];

export function* casos({ entero, texto }, cuantos) {
  for (const p of PATRONES) if (!/\\k<|\\1/.test(p)) yield ['cumplen', p, DE_PRUEBA];
  for (let i = 0; i < cuantos; i++) yield ['cumplen', `[${texto(entero(1, 7), DE_CLASES)}]`, DE_PRUEBA];
  for (const p of PATRONES) for (const f of ['valeConU', 'valeConV']) for (const q of [p, `^(?:${p})$`]) yield [f, q];
  for (let i = 0; i < cuantos * 4; i++) { const p = texto(entero(1, 9), TROZOS); for (const f of ['valeConU', 'valeConV']) yield [f, p]; }
}
