# Testarudo en Blood

[Blood](https://github.com/anomalyco/blood) es un lenguaje de programación nuevo, pensado para que lo escriban las IA y sus agentes. Aquí se va pasando a Blood la parte de Testarudo que son cuentas y textos.

**Lo que se usa sigue siendo el JavaScript.** Esto es una copia para probar, y no cambia nada de lo que ya hacías. Hay tres motivos:

- Los propios autores de Blood dicen que todavía no es para usarlo de verdad.
- En Windows está a medias, y Testarudo se usa sobre todo en Windows.
- Para compilarlo hace falta tener Clang instalado, y Testarudo quiere funcionar con lo que ya tienes.

Tampoco hay en Blood un Playwright, así que lo que maneja el navegador no se puede pasar.

## Probarlo (en Linux)

Hace falta Clang 16 o más nuevo, Node y [Blood 0.0.26](https://github.com/anomalyco/blood/releases/tag/v0.0.26). Desde esta carpeta:

```bash
blood pkg fetch                          # la primera vez: baja los dos paquetes de Blood que se usan
blood build -o salida/testarudo-blood    # compila
salida/testarudo-blood qr "https://hola.es"
```

## Comprobar que contesta lo mismo

```bash
blood check && blood lint && blood test  # que está bien escrito
node iguales.mjs                         # que contesta igual que el JavaScript
node iguales.mjs qr --casos=50000        # solo un módulo, con más casos
```

`iguales.mjs` les hace las mismas preguntas al JavaScript de verdad y al programa de Blood, y compara las respuestas letra por letra. Los casos son textos raros elegidos a mano y miles inventados. Con otra `--semilla=` salen otros.

## Qué está pasado

| JavaScript | Blood | Qué hay |
| --- | --- | --- |
| `qr.mjs` | `qr/` | Entero: `tablero`, `trazo` y `enLetras` |

Lo demás de `js/` no es de Testarudo. Es lo que JavaScript trae hecho y en Blood falta o funciona distinto:

| Archivo | Para qué |
| --- | --- |
| `js/texto.blood` | contar y cortar textos como `length` y `slice`, y los espacios de `trim` |
| `js/clases.blood` | qué es una letra, una cifra o un acento |
| `js/caja.blood` | `toLowerCase` y `toUpperCase` |
| `js/acentos.blood` | `normalize('NFD')` y quitar acentos |
| `js/numero.blood` | escribir números como `String(n)`, y `Math.round` |
| `js/regla.blood` | expresiones regulares |
| `js/fecha.blood` | `new Date(…)` con la hora de un sitio y sus cambios de hora |
| `js/valor.blood` | los datos que van y vienen de `iguales.mjs` |
| `js/tablas.blood` | las tablas de letras. No se toca a mano: la escribe `node tablas.mjs` |

## Lo que se sabe que es distinto

- **Medias letras.** JavaScript puede partir un emoji por la mitad, y Blood no. Donde quedaría medio emoji, Blood pone `�`, que es lo que pone JavaScript al guardarlo en un archivo.
- **Expresiones regulares sin la `u`.** Para JavaScript un emoji son dos letras, y para Blood, una.
- **`\p{…}` en las expresiones regulares.** Blood lleva Unicode 16 y Node, el 17: hay 4791 letras nuevas que no conoce, casi todas chinas. `js/clases.blood` sí las conoce.
- **`(?<=…)` sin un largo máximo**, como `(?<=\s+)`. Blood no puede y lo dice. En Testarudo hay dos expresiones así, una en `avisame.mjs` y otra en `enganos.mjs`.
- **Un grupo dentro de una repetición**, como `(?:(a)|b)*`. JavaScript lo olvida en cada vuelta y Blood no. En Testarudo hay tres así, en `pide.mjs` y `manos-windows.mjs`, pero solo miran si se cumple o cambian el texto entero, y ahí da igual.
- **`\p{Lu}` con la `i`.** Blood acepta minúsculas que no tienen una mayúscula propia, como la `ı` turca. En Testarudo no se usa.
- **Los años del 0 al 99.** Para `new Date(26, 0)`, JavaScript entiende 1926 y `js/fecha.blood`, el año 26.

`iguales.mjs` cuenta aparte las de las expresiones regulares y las enseña siempre.

## Cuánto corre

Medido en Linux, con cuatro procesadores compartidos con otros programas. Es la mediana de varias veces y cuenta también lo que tarda en arrancar:

| | Blood | Node |
| --- | --- | --- |
| Un código cuadrado | 2 ms | 29 ms (18 son de arrancar Node) |
| 1000 códigos seguidos | 171 ms | 1117 ms |
| 20 000 códigos seguidos | 3,4 s | 20,5 s |

Un código cuadrado se hace una vez y en Node ya sale al momento, así que nadie lo va a notar. El programa ocupa 1 MB y, una vez compilado, no necesita ni Node ni Blood.

## Pasar otro módulo

1. Escríbelo en una carpeta con su nombre, con `namespace testarudo.nombre`.
2. Apunta sus funciones en el archivo de tu grupo: `registro/grupo1.blood`, `grupo2.blood` o `grupo3.blood`. `registro/base.blood` es un ejemplo.
3. Haz `casos/nombre.mjs` con las funciones de verdad y los casos. `casos/qr.mjs` es un ejemplo corto.
4. `node iguales.mjs nombre`. Lo que salga distinto se arregla; si no se puede, se apunta aquí arriba.
