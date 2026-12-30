// Hace lados.blood: hacia dónde se lee cada letra de Unicode. Node no lo dice, pero se le puede sacar: según lo que se le ponga al lado, admite o no el nombre de una web.
//   node blood/datos/lados.mjs
import { writeFileSync } from 'node:fs';
import { domainToASCII, domainToUnicode } from 'node:url';

const vale = (s) => domainToASCII(s) !== '';
/** `undefined`: esa letra no puede estar en un nombre, o no está sola en él, y da igual lo que ponga la tabla. */
function ladoDe(c) {
  if (c >= 0xd800 && c < 0xe000) return undefined;
  if (c === 0x200c || c === 0x200d) return 'Signo'; // las invisibles que juntan y separan letras solo valen detrás de algunas
  const x = String.fromCodePoint(c); if (!['a', 'א'].some((y) => domainToUnicode(domainToASCII(y + x)) === y + x)) return undefined; // un acento se junta con la a, pero no con la hebrea
  if (!vale(`a${x}a`)) return vale(`א1${x}`) ? 'Izquierda' : 'CifraArabe';
  if (!vale(`א${x}א`)) return 'Derecha';
  if (!vale(`א${x}`)) return 'Signo';
  return vale(`א٠${x}`) ? 'Marca' : 'Cifra';
}
const l = []; for (let c = 0; c < 0x110000; c++) { const x = ladoDe(c); if (x && x !== l.at(-1)?.[1]) l.push([c, x]); }
const trozos = l.map(([c, x]) => `(0x${c.toString(16)}, .${x})`), filas = []; for (let i = 0; i < trozos.length; i += 5) filas.push(`    ${trozos.slice(i, i + 5).join(', ')},`);
writeFileSync(new URL('lados.blood', import.meta.url), `/// Hecho por lados.mjs con Node ${process.version}: no se toca a mano.
namespace testarudo.datos

/// Hacia dónde se lee una letra.
@derive(Copy, Eq)
priv enum Lado {
    /// Hacia la derecha, como las nuestras
    Derecha
    /// Hacia la izquierda, como las hebreas y las árabes
    Izquierda
    Cifra
    /// Las cifras con las que se escriben los números en árabe
    CifraArabe
    /// Los acentos y demás marcas, que van con la letra de antes
    Marca
    /// Guiones, dibujos y lo demás, que no van hacia ningún sitio
    Signo
}

/// Desde qué letra vale cada lado, hasta la siguiente.
const LADOS: [(u32, Lado); ${l.length}] = [
${filas.join('\n')}
]

priv fn lado_de(c: u32) -> Lado {
    let a: u64 = 0
    let b = LADOS.len()
    while b - a > 1 {
        let m = (a + b) / 2
        if c < LADOS[m].0 { b = m } else { a = m }
    }
    LADOS[a].1
}
`);
console.log(l.length);
