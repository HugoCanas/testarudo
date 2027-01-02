# Testarudo en Blood

[Blood](https://github.com/anomalyco/blood) es un lenguaje de programación nuevo, pensado para que lo escriban las IA y sus agentes. Aquí se va pasando Testarudo a Blood.

**Lo que se usa sigue siendo el JavaScript.** Esto es una copia para probar, y no cambia nada de lo que ya hacías. Hay tres motivos:

- Los propios autores de Blood dicen que todavía no es para usarlo de verdad.
- En Windows está a medias, y Testarudo se usa sobre todo en Windows.
- Para compilarlo hace falta tener Clang instalado, y Testarudo quiere funcionar con lo que ya tienes.

Tampoco hay en Blood un Playwright. Para eso está `navegador/`, que habla él solo con Chrome o Edge: lo usan «¿Me fío?» y «Avísame cuando», y `halla/`.

## ¿Me fío? y Avísame cuando, sin Node

Hace falta Chrome o Edge, nada más:

```bash
salida/testarudo-blood me-fio "Correos: su paquete está retenido. Pague 1,99 € en http://correos-pago.top/x"
salida/testarudo-blood me-fio < mensaje.txt
salida/testarudo-blood me-fio --sin-abrir --informe=pagina.html "…"   # sin Internet, y una página para enseñársela a alguien
salida/testarudo-blood avisa "cuando las zapatillas de tienda.com/zapas bajen de 50 €"
salida/testarudo-blood avisa --mira                                    # mira lo que toque; --quita=n deja uno
```

`me-fio` abre el enlace en un navegador aparte, como móvil y como ordenador, sin dejarle llegar a los aparatos de casa ni bajar nada, y deja el informe con las fotos en `mefio/`. Pregunta a la IA que haya (`--sin-ia`, no). Acaba con un 1 si no hay que fiarse, con un 0 si no lo ve tan claro y con un 2 si no ha podido mirar.

`avisa` comparte los avisos con el de siempre y avisa con lo que trae cada sistema (`notify-send`, `osascript`, el aviso de Windows). `mcp-blood` tiene las dos herramientas, `mefio` y `avisa`, y también `revisa` (solo con direcciones).

Lo que todavía hace solo el de siempre: leer la foto de un mensaje y reconocer un logotipo, los avisos que necesitan una IA, los de una guía, los de una web en la que se ha entrado con cuenta, avisar al móvil, mirar solo cada cierto tiempo (hay que llamar a `avisa --mira`) y salir por un intermediario que vaya cifrado (`https://`).

## Mira qué está roto en una web, sin Node

```bash
salida/testarudo-blood mira tienda.com                 # --paginas=N, --json, --exige (acaba con un 1 si hay algo roto)
```

Es el Vistazo: abre la portada y las páginas a las que lleva en un PC y en un móvil, pregunta por los enlaces, rellena los formularios sin que salga nada del navegador y deja la página con las fotos en `testarudo/vistazos/`, comparada con la vez anterior. Lo que se ejecuta dentro de la web es el mismo JavaScript (`node vistazo/piezas.mjs` lo saca). Lo que no hace, y el informe o la orden lo dicen: pulsar los botones (`--pulsa`) ni mirar carpetas. Para saber si la puede usar quien no ve, lee `axe-core` (650 KB, MPL-2.0, no va dentro) de `node_modules` o de la carpeta de `TESTARUDO_AXE`; sin él, no mira contraste, tamaño para el dedo, nombres ni el resto de esas reglas. Va más despacio que el de siempre, porque abre las páginas de una en una. El idioma de la vez anterior tiene que ser el mismo para comparar.

## Hacer los programas (en Linux)

Hace falta Clang 16 o más nuevo, Node y [Blood 0.0.26](https://github.com/anomalyco/blood/releases/tag/v0.0.26). Desde esta carpeta, la primera vez, `blood pkg fetch`: baja los paquetes de Blood que se usan. Son siete programas, para que el que solo hace cuentas no lleve detrás un servidor:

| Programa | Qué hace | Cómo se hace | Ocupa |
| --- | --- | --- | --- |
| `testarudo-blood` | `me-fio`, `mira`, `avisa`, `qr` y las comparaciones | `blood build -o salida/testarudo-blood` | 6,3 MB |
| `servicio-blood` | la puerta y una parte de la página de casa, en `127.0.0.1` | `blood build testarudo.servicio.main -o salida/servicio-blood` | 3 MB |
| `ia-blood` | dice qué IA hay en marcha en este ordenador | `blood build testarudo.ia.main -o salida/ia-blood` | 2,6 MB |
| `pregunta` | contesta lo que se sabe leyendo Internet: `pregunta "¿cuánto cuestan 32 GB de RAM?"` enseña lo hallado enseguida y, si hay una IA en el ordenador, su respuesta según la escribe. Con Ctrl+C se corta. Usa un Chrome o Edge | `blood build testarudo.pregunta.main -o salida/pregunta` | 2,3 MB |
| `mcp-blood` | Testarudo dentro de una IA, con cuatro herramientas: `revisa`, `mefio`, `avisa` y `rutina` | `blood build testarudo.maletin.main -o salida/mcp-blood` | 5,2 MB |
| `testigo` | apunta lo que una IA hace con sus herramientas y te pregunta antes de borrar, enviar o comprar. No sale del JavaScript: es nuevo ([cómo se usa](testigo/README.md)) | `blood build testarudo.testigo.main -o salida/testigo` | 2 MB |
| `busca` | encuentra lo que dicen tus documentos, con la frase exacta y sin Internet; también se le puede dar a una IA. No sale del JavaScript: es nuevo ([cómo se usa](busca/README.md)) | `blood build testarudo.busca.main -o salida/busca` | 3,9 MB |
| `navegador` | maneja un Chrome o Edge: una orden de JSON por línea (`--ordenes`), para probar `navegador/`. No sale del JavaScript | `blood build testarudo.navegador.main -o salida/navegador` | 0,9 MB |

Una vez hechos no necesitan ni Node ni Blood. En Windows es lo mismo, acabado en `.exe`; GitHub lo intenta cada vez que se toca algo de aquí, y guarda allí los programas. Para lo que hace falta: [Blood en Windows](https://github.com/anomalyco/blood/blob/v0.0.26/docs/windows-bootstrap.md).

## Comprobar que contesta lo mismo

```bash
blood check && blood lint && blood test  # que está bien escrito
node iguales.mjs                         # que contesta igual que el JavaScript
node iguales.mjs qr --casos=50000        # solo un módulo, con más casos
node servicio.mjs                        # el servidor, preguntando lo mismo a los dos por la red
node servicio-ia.mjs                     # hablar con una IA, que es de mentira
node servicio-mcp.mjs                    # las herramientas para otras IA
node --test navegador/prueba.mjs         # el navegador, con el Chrome o Edge que haya (o CHROME_PATH)
node halla/prueba.mjs                    # `pregunta` entero, con Wikipedia, buscador, tiendas e IA de mentira
node --test mefio/prueba.mjs avisame/prueba.mjs maletin/prueba.mjs vistazo/prueba.mjs  # abrir webs, los dos contra las mismas páginas
```

`iguales.mjs` les hace las mismas preguntas al JavaScript de verdad y al programa de Blood, y compara las respuestas letra por letra. Los casos son textos raros elegidos a mano y miles inventados. Con otra `--semilla=` salen otros.

Algunos archivos los escribe un programa a partir del JavaScript: si cambian las frases o el aspecto de una página, se vuelven a hacer con `node idioma/ingles.mjs`, `node guiones/guiones.mjs` (el JavaScript que se ejecuta dentro de las webs, tal cual), `node hoja/piezas.mjs`, `node halla/piezas.mjs`, `node mefio/piezas.mjs`, `node vistazo/piezas.mjs` y `node cautela/piezas.mjs`.

## Qué está pasado

«Entero» quiere decir que está todo lo que ese archivo da a los demás.

| JavaScript | Blood | Qué hay | Qué no, y por qué |
| --- | --- | --- | --- |
| `actualiza.mjs` | `entra/falta.blood` | Qué archivos le faltan a una copia | Mirar en GitHub si hay otra versión, descargarla y cambiarla: va cifrado, y esa parte de Blood no la ha revisado nadie de fuera |
| `aduana.mjs` | `aduana/` | De quién es una dirección de números: de la casa, de este ordenador o de Internet. Y la puerta por la que sale el navegador | Lo que falta del `.mjs`: un intermediario que vaya cifrado (`https://`) |
| `apuntes.mjs` | `apuntes/` | Entero | |
| `avisame.mjs` | `avisame/` | Entender lo que se pide, abrir la web, decidir si hay que avisar, avisar en la pantalla y lo guardado | Lo que pide una IA, las guías, las webs con cuenta, el móvil y mirarlo solo |
| `casa.mjs` | `servicio/` | Quién puede entrar, el móvil, los avisos y las rutinas, también contestar a qué hora se quiere una | Los trabajos, el chat, ponerse al día y todo lo que abre un navegador: de los avisos y las rutinas dice que eso lo hace el de siempre, y lo demás contesta que no está |
| `cautela.mjs` | `cautela/` | Entero: qué se pregunta antes de pulsar, teclear o escribir en un programa de Windows, y cuáles no se tocan | |
| `casillas.mjs` | `casillas/`, `patron/` | Con qué se rellena cada casilla y qué botones envían | Encontrar las casillas y vaciarlas: se ejecuta dentro de la página |
| `codigo.mjs` | `codigo/` | Entero | |
| `direcciones.mjs` | `direcciones/` | Entero | |
| `en.mjs`, `idioma.mjs` | `idioma/` | Todas las frases en inglés, y elegir el idioma | |
| `enganos.mjs` | `enganos/` | Todas las reglas: direcciones, mensajes, páginas y prisas | `mirada`, `relojes` y `prisas` van tal cual (`guiones/`): se ejecutan dentro de la página |
| `entra.mjs`, `ordenes.mjs` | `entra/`, `ordenes/` | Qué orden se ha pedido y con qué, y si a la carpeta le faltan archivos | Mirar si están las librerías que usa |
| `escenas.mjs` | `escenas/` | Entero | |
| `fallo.mjs` | `fallo/` | Leer un aviso de «Algo no va», qué se puede decir al repetirlo y qué se contesta | Repetirlo y hacer la página, que son del navegador; del aviso, fechas que no sean como las de `toISOString` |
| `formularios.mjs` | `formularios/` | Cuáles se prueban y qué se cuenta de ellos | Rellenarlos y enviarlos: es el navegador |
| `frases.mjs` | `frases/` | Entero | |
| `haz.mjs` | `haz/`, `maletin/parecida.blood`, `maletin/estropeadas.blood` | Qué se puede cambiar al repetir una guía, las fechas y tapar lo de la persona. `cual`: saber cuál se pide con otras palabras. Y qué guías están estropeadas | Lo demás maneja el navegador |
| `halla.mjs` | `halla/` | Entero: buscar en Wikipedia y en el buscador, leer cinco páginas a la vez, los trozos que contestan y los precios | Wikipedia se pide también con el navegador, detrás de la misma aduana |
| `hoja.mjs` | `hoja/` | La página de una guía entera | El programa que lleva dentro se copia tal cual: lo ejecuta el navegador |
| `ia.mjs` | `ia/` | Encontrar las IA de este ordenador, hablar con ellas recibiendo la respuesta según la escriben y sin esperar minutos a una que se ha parado, entender lo que contestan, llevar un encargo entero (`encarga`) distinguir las que Ollama enseña como tuyas pero contestan desde Internet, y apuntar si se les pueden mandar fotos. Mientras no se diga que sí, no les llega ninguna; preguntarlo no lo hace todavía ningún programa de Blood | Las IA de fuera: van cifradas, y esa parte de Blood no la ha revisado nadie de fuera. `examina` y elegir una para siempre: faltan |
| `informe.mjs` | `mefio/informe.blood` | Lo que usa ¿Me fío?, y `pintaVistazo` en `vistazo/informe.blood` | Los informes de las pruebas largas: no se ha hecho |
| `juzga.mjs` | `juzga/`, `paraia/`, `codigo/` | Entero | |
| `mcp.mjs` | `maletin/` | Hablar con la IA, leer las guías, decir cuáles están estropeadas, `rutina`, `revisa`, `mefio` y `avisa` | Las demás herramientas: usan el navegador o Windows |
| `mefio.mjs` | `mefio/` | Mirar el mensaje, abrir el enlace, cuándo se hizo la web, qué opina la IA y el informe con fotos | Leer la foto de un mensaje y reconocer un logotipo |
| `movil.mjs` | `movil/` | Encenderlo, apagarlo y preparar el mensaje | Mandarlo y escuchar: van cifrados |
| `pantalla.mjs` | `pantalla/` | Entero | |
| `paradas.mjs` | `paradas/` | Entero | |
| `paraia.mjs` | `paraia/` | Cómo ve una web una IA | `ofrecidas` y `queOfrece`: se ejecutan dentro de la página |
| `pide.mjs` | `pregunta/` | El camino rápido de lo que se pregunta: lo hallado, el encargo a la IA, su respuesta según la escribe y los precios que no estaban, que no se enseñan | La conversación entera, con herramientas, rutinas y fotos |
| `planos.mjs` | `planos/` | Entero | |
| `prueba.mjs` | `prueba/` | La prueba de Playwright que se hace con unos pasos | `pasa`, que lanza Playwright |
| `qr.mjs` | `qr/` | Entero | |
| `reloj.mjs` | `reloj/` | Qué habría que mandarle a cada sistema | Mandárselo y ver si ya está puesto: aquí no se toca ninguna tarea |
| `rutinas.mjs` | `rutinas/` | Cuándo toca, qué hay nuevo, lo guardado, y preguntar si la hora parece cambiada | Hacerlas, y que dos programas no las hagan a la vez |
| `servidor.mjs` | `servidor/` | La llave y la firma. Lo que contesta por la red está en `servicio/` | |
| `usado.mjs` | `usado/` | Qué código no se usa | `vigila`: habla con el navegador |
| `vistas.mjs` | `vistas/` | Lo que se manda a las pantallas del chat | |
| `vistazo.mjs` | `vistazo/` | El recorrido, los enlaces, los formularios, las fotos, lo que cambia y la página | `--pulsa`, las carpetas y mirar varias páginas a la vez |
| `viva.mjs` | `viva/` | Si un botón de una web borra, compra o envía algo | Abrir la web y usarla, que es del navegador |

## El navegador

`navegador/` da a los demás un servicio, `Navegador` (`abre`, `ve_a`, `espera`, `evalua`, `pulsa`, `escribe`, `tecla`, `foto`, `url`, `titulo`, `cierra_pestana`, `cierra`; `ordena` (una orden suelta al navegador), `sucesos` y `modo` (cortarle la red a la pestaña); y para mirar algo de lo que no se fía uno, `abre_como`, `registro`, `quieta`, `en_marcos` y `foto_jpg`), y su capa de verdad, `DeVerdad`. En las pruebas se pone otra de mentira. El cifrado lo hace el navegador. Usa una carpeta nueva que borra al acabar, no deja que se descargue nada ni que entren imágenes, vídeo o letras, contesta que no a los diálogos y no esconde que es un programa. Con `CHROME_PATH` se le dice cuál abrir; con `TESTARUDO_SIN_CAJA=1`, que lo abra sin su caja de seguridad (como root o en un contenedor); y `HTTPS_PROXY` se le pasa.

Una pestaña de `abre_como` es como de otra persona, y de ella se apunta por dónde pasa, qué pide, qué intenta bajar y qué dice; las ventanas que abra se cierran y a lo de casa no llega. Lo que no hace: con `abre`, las ventanas que abra una web por su cuenta no las vigila; un intermediario con usuario y contraseña no le vale; `pulsa` no espera a que aparezca lo que se pide; y en Windows, si se mata el programa, el navegador se cierra pero su carpeta se queda en la temporal.

Lo que no sale en la tabla no está pasado: [PENDIENTE.md](PENDIENTE.md) dice qué se puede pasar de cada archivo y qué no. Casi todo maneja el navegador (`motor.mjs`, `ensena.mjs`, `dentro.mjs`…) o los programas de Windows.

`datos/`, `dicho/`, `ficha/` y `listas/` son ayudas que usan varios. Lo de `js/` no es de Testarudo: es lo que JavaScript trae hecho y en Blood falta o funciona distinto:

| Archivo | Para qué |
| --- | --- |
| `js/texto.blood` | contar y cortar textos como `length` y `slice`, y los espacios de `trim` |
| `js/clases.blood` | qué es una letra, una cifra o un acento |
| `js/caja.blood` | `toLowerCase` y `toUpperCase` |
| `js/acentos.blood` | `normalize('NFD')` y quitar acentos |
| `js/numero.blood` | escribir números como `String(n)`, y `Math.round` |
| `js/regla.blood` | expresiones regulares |
| `js/patron.blood` | escribir una expresión regular de JavaScript como la entiende Blood |
| `js/fecha.blood` | `new Date(…)` con la hora de un sitio y sus cambios de hora |
| `js/fecha_escrita.blood` | leer una fecha escrita como la guarda Testarudo |
| `js/base64.blood` | leer lo que va escrito en base64 |
| `js/valor.blood` | los datos que van y vienen de `iguales.mjs` |
| `js/tablas.blood` | las tablas de letras. No se toca a mano: la escribe `node tablas.mjs` |

## Lo que se sabe que es distinto

Las comparaciones cuentan esto aparte y lo enseñan siempre. Nada de aquí cambia lo que se dice de un mensaje o de una web normales.

**Textos y expresiones regulares**

- **Medias letras.** JavaScript puede partir un emoji por la mitad, y Blood no. Donde quedaría medio emoji, Blood pone `�`, que es lo que pone JavaScript al guardarlo en un archivo.
- **Expresiones sin la `u`.** Para JavaScript un emoji son dos letras y para Blood, una. `js/regla.blood` lo tiene en cuenta casi siempre.
- **`\p{…}` y las letras nuevas.** Blood lleva Unicode 16 y Node, el 17: hay 4791 letras que no conoce, casi todas chinas. `js/clases.blood` sí las conoce.
- **`(?<=…)` sin un largo máximo**, como `(?<=\s+)`. Blood no puede y lo dice. Las dos que había en Testarudo se miran a mano.
- **Un grupo dentro de una repetición**, como `(?:(a)|b)*`. JavaScript lo olvida en cada vuelta y Blood no. Donde pasa en Testarudo, da igual.
- **`\p{Lu}` con la `i`.** Blood acepta minúsculas que no tienen una mayúscula propia, como la `ı` turca.
- **JSON mal hecho.** Los dos dicen que no se entiende, cada uno con sus palabras. Con más de 2000 cosas unas dentro de otras, Blood se para antes.
- **Fechas.** Solo se leen como las guarda Testarudo. Y para `new Date(26, 0)`, JavaScript entiende 1926 y Blood, el año 26.

**Direcciones**

- Un trozo cifrado que acaba en guion (`xn--…-`): Node 22 lo admite, y Blood no.
- Nombres con letras hebreas o árabes mezcladas con signos muy nuevos: Node los rechaza, y Blood los admite.

**Los otros programas**

- **`servicio-blood`** contesta 400 a las direcciones mal escritas antes de mirar nada más, no admite peticiones de más de 1 MB y, cuando algo sale bien, solo dice que está hecho.
- **`ia-blood`** solo sabe cuánta memoria tiene el ordenador en Linux. En los demás cuenta con 16 GB, y podría elegir otro modelo. Si no encuentra ninguna IA o la que se le pide, lo dice en español.
- **`mcp-blood`** dice los errores del protocolo con otras palabras. El número del error es el mismo. Y una guía cambiada a mano que en la lista de lo que se podía elegir (`nombres`) tenga un texto en vez de una lista, para JavaScript está estropeada y para Blood no.
- **En Windows** no se sabe el idioma del ordenador: se habla en español si no se pide `--idioma=en`.

## Cuánto corre

Medido en Linux el 30 de diciembre de 2026, en un ordenador compartido con otros programas. Es la mediana de 41 veces y cuenta lo que tarda en arrancar. Arrancar Node sin hacer nada son 27 ms.

| | Blood | Node |
| --- | --- | --- |
| Mirar un mensaje sin abrir el enlace, y guardar el informe | 9 ms | 196 ms (237 con `testarudo mefio`) |
| Un código cuadrado | 3 ms | 38 ms |
| Que otra IA pregunte qué herramientas hay | 3 ms, con 2 herramientas (antes de `mefio`) | 327 ms, con todas |

Casi todo es arrancar. El de siempre carga además lo que necesita para abrir el navegador, que aquí no está: no son dos programas iguales. Cuando ya está en marcha, la cosa cambia:

| Seguidos, en un solo programa | Blood | Node |
| --- | --- | --- |
| 5000 mensajes, solo las reglas | 225 ms | 115 ms |
| 1000 códigos cuadrados | 185 ms | 1118 ms |

Con las reglas de los mensajes, que son expresiones regulares, **Node va el doble de rápido**. Con las cuentas del código cuadrado gana Blood. En Blood se cuenta también leer los casos y escribir las respuestas; en Node, no.

Nadie va a notar la diferencia al mirar un mensaje: 0,2 segundos ya es al momento, y preguntar a una IA o abrir una web tarda mucho más. Lo que sí cambia es el tamaño: 6 MB en un solo archivo, contra los 124 MB de Node y los 67 MB de las librerías de Testarudo.

## Pasar otro módulo

1. Escríbelo en una carpeta con su nombre, con `namespace testarudo.nombre`.
2. Apunta sus funciones en `registro/`: lo de textos en `grupo1.blood`, lo de juzgar en `grupo2.blood` y lo que habla con archivos o con otros programas en `grupo3.blood`. `registro/base.blood` es un ejemplo.
3. Haz `casos/nombre.mjs` con las funciones de verdad y los casos. `casos/qr.mjs` es un ejemplo corto.
4. `node iguales.mjs nombre`. Lo que salga distinto se arregla; si no se puede, se apunta aquí arriba y en las `conocidas` de sus casos.
5. Añade el `.mjs` a la lista de `.github/workflows/blood.yml`, para que se compare cuando cambie.
