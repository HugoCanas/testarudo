// Textos que cumplen una expresión regular: con palabras al azar casi ninguno la cumple, y así se prueban todas sus ramas.
import { readFileSync } from 'node:fs';

/** Las expresiones regulares que hay en un .mjs, encontradas a ojo. */
export function patronesDe(archivo) {
  const t = readFileSync(new URL(`../${archivo}`, import.meta.url), 'utf8'), l = new Map();
  for (const [, p, b] of t.matchAll(/(?<![\w)\]])\/((?![*/])(?:\\.|\[(?:\\.|[^\]\\\n])*\]|[^/\\\n[])+)\/([gimsuv]*)(?![\w/])/g)) try { l.set(p, new RegExp(p, b.replace('g', ''))); } catch { /* no era una */ }
  return [...l.values()];
}

const DE_TODO = [...' aeo1n-é.x,€😀«\n'];
/** Un texto que cumple `r`, o casi: lo que mira sin gastar letras, como `(?=…)` y `\b`, no se tiene en cuenta. */
export function queCumpla(r, { elige, entero, uno }) {
  const p = r.source, U = r.flags.includes('u') ? 'u' : ''; let i = 0;
  const deClase = (c) => { const x = new RegExp(c, `i${U}`), l = [...c.slice(1, -1), ...DE_TODO].filter((y) => x.test(y)); return l.length ? elige(l) : ''; };
  const clase = () => { const de = i++; if (p[i] === '^') i++; for (; p[i] !== ']'; i++) if (p[i] === '\\') i++; return p.slice(de, ++i); };
  const veces = () => { let a = 1, b = 1; const m = /^(?:[*+?]|\{(\d+)(,?)(\d*)\})/.exec(p.slice(i)); if (!m) return () => 1; i += m[0].length; if (p[i] === '?') i++; if (m[0] === '*') [a, b] = [0, 3]; else if (m[0] === '+') [a, b] = [1, 4]; else if (m[0] === '?') [a, b] = [0, 1]; else { a = Number(m[1]); b = m[3] ? Number(m[3]) : m[2] ? a + 3 : a; } return () => (uno() < 0.05 ? b : entero(a, Math.min(b, a + 8))); };
  const UNA = { d: () => String(entero(0, 9)), s: () => elige([' ', ' ', '\n']), w: () => elige([...'abz9_']), S: () => elige([...'a1é']), D: () => 'x', W: () => ' ', n: () => '\n', b: () => '', B: () => '' };
  /** Lee hasta el paréntesis que cierra y da una función que hace un texto. */
  const grupo = () => {
    const ramas = [[]];
    while (i < p.length && p[i] !== ')') {
      if (p[i] === '|') { i++; ramas.push([]); continue; }
      let f;
      if (p[i] === '(') { i++; const mira = /^\?(?:[=!]|<[=!])/.test(p.slice(i)), m = /^\?(?::|[=!]|<[=!]|<\w+>)/.exec(p.slice(i)); if (m) i += m[0].length; const g = grupo(); i++; f = mira ? () => '' : g; }
      else if (p[i] === '[') { const c = clase(); f = () => deClase(c); }
      else if (p[i] === '\\') { const c = p[i + 1]; i += 2; if (/[pP]/.test(c)) { const q = /^\{[^}]*\}/.exec(p.slice(i))[0]; i += q.length; f = () => elige(c === 'P' ? [' ', '.'] : /Lu/.test(q) ? ['A', 'Ñ'] : ['a', 'ñ', 'z']); } else f = UNA[c] ?? (() => c); }
      else if (p[i] === '.') { i++; f = () => elige(DE_TODO.slice(0, -1)); }
      else if (/[\^$]/.test(p[i])) { i++; f = () => ''; }
      else { const c = String.fromCodePoint(p.codePointAt(i)); i += c.length; f = () => c; }
      const n = veces(); ramas.at(-1).push(() => Array.from({ length: n() }, f).join(''));
    }
    return () => elige(ramas).map((f) => f()).join('');
  };
  const t = grupo()(); return uno() < 0.1 ? t.toUpperCase() : t;
}
