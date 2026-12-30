# Testarudo

Una IA local que usa tus programas como una persona. Empezó buscando lo que falla; con las mismas manos ahora también lo arregla en una copia,
corrige un trabajo con su enunciado, escribe el manual y la memoria, prepara la defensa y te pone exámenes. Todo se hace en este PC, sin mandar tu código a ningún sitio.

**Para probarlo ahora, con cualquier web y en cualquier ordenador**, sin IA ni tarjeta gráfica, basta con tener [Node.js](https://nodejs.org) y escribir esto en una terminal:

    npx -y github:HugoCanas/testarudo#mejoras mi-web.com

En un minuto deja una página con lo que está roto, una foto de cada sitio y cómo se arregla. Es [Vistazo](#vistazo-lo-que-está-roto-en-una-web-en-un-minuto). Lo demás necesita una IA en tu ordenador.

![Tres fallos que ha encontrado Vistazo en una web de ejemplo: una foto que no se ve, un texto que pone «undefined km» y una tabla que no cabe en un móvil](fotos/vistazo.jpg)

**Doble clic en `taller.bat`**: salen todos tus programas en una página, con un botón para cada cosa. Arriba pone siempre si la tarjeta gráfica
está libre para jugar, y un botón lo para todo. Hace los trabajos de uno en uno, y si encendió él la IA, la apaga al acabar.
Para dejarlo por la noche, pon varios en la cola y marca «Apagar el PC cuando acabe todo»: al terminar espera dos minutos, por si estás delante, y lo apaga sin cerrar a la fuerza lo
que tengas sin guardar.

| | Para qué | Sin el Taller: arrastra… |
|---|---|---|
| **Vistazo** | Abre una web en un PC y en un móvil y dice en un minuto lo que está roto. Sin IA, y vale con su dirección | la carpeta a `vistazo.bat`, o doble clic y escribe la dirección |
| **Testarudo** | Usa el programa hasta encontrar lo que falla. Un vídeo de cada fallo y los pasos | la carpeta a `testarudo.bat` |
| **Antes y ahora** | Después de arreglar: repite cada fallo en la versión de entonces y en la de ahora | la carpeta a `repasar.bat` |
| **Arreglador** | Arregla en una copia los fallos que encontró. Decides tú si te quedas el cambio | la carpeta a `arreglar.bat` |
| **Examinador** | Compara un programa con su enunciado, punto por punto, con la prueba de cada cosa y la nota | el enunciado y la carpeta, juntos, a `examinar.bat` |
| **Manual** | Escribe el manual de usuario, con una foto de cada paso, en una página y en PDF. También hace un vídeo que lo enseña | la carpeta a `manual.bat` |
| **Memoria** | Escribe la documentación técnica que piden al entregar: el dibujo de la base de datos, lo que contesta el servidor, las pantallas y las pruebas. En PDF y en un texto que puedes retocar | la carpeta (o la del trabajo en grupo entero) a `memoria.bat` |
| **Defensa** | Hace las diapositivas para defender el proyecto, en un PowerPoint que puedes cambiar, con lo que hay que decir en cada una | la carpeta a `defensa.bat` |
| **Entrega** | Hace el ZIP para entregar sin lo que sobra y lo prueba en una carpeta vacía, como si lo abriera el profesor. Sin IA | la carpeta de cualquier trabajo a `entrega.bat` |
| **Tribunal** | Te hace las preguntas que te haría un profesor sobre tu código y te dice qué te ha faltado | la carpeta a `tribunal.bat` |
| **Simulacro** | Te escribe un examen práctico nuevo sobre tu proyecto, con reloj y puntos. Lo corrige el Examinador | la carpeta (y, si quieres, un examen de clase) a `simulacro.bat` |
| **Solucionario** | Resuelve ese examen en una copia, comprueba cada punto usándola y te explica cada cambio | la carpeta a `solucionario.bat` |
| **El Doble** | Hace un servidor de mentira leyendo tu código, para usar y probar una app sin el de verdad | la carpeta de la app a `doble.bat` |

Sirven para webs (Vite, Angular, Ionic o ya compiladas) y para apps de Android, salvo donde se diga otra cosa. Tus proyectos nunca se tocan: se
trabaja en copias. Todas menos «Vistazo», «Antes y ahora» y «Entrega» usan la tarjeta gráfica: no a la vez que un juego.

## Vistazo: lo que está roto en una web, en un minuto

Doble clic en `vistazo.bat` y escribe la dirección, o arrastra encima la carpeta. En el Taller, pega la dirección en «Añadir otro programa». Desde la terminal,
`node vistazo.mjs mi-web.com`. La primera vez, haz `npm install` en esta carpeta. Si no tienes Chrome ni Edge, te dice cómo bajar un navegador.

Abre hasta quince páginas en un PC y en un móvil, comprueba los enlaces y deja una página que se entiende sin saber programar: qué está roto, por qué importa, cómo se arregla y una
foto del sitio exacto. Al final lleva un texto para pegárselo a la IA que te haya hecho la web, con cada fallo y dónde está.

- **Roto:** enlaces y archivos que no existen, fotos que no salen, errores al abrir o al pulsar, páginas en blanco, textos como «undefined» o «NaN», lo que no cabe en un móvil, claves
  secretas a la vista de cualquiera y webs publicadas que buscan cosas en tu propio ordenador (`localhost`).
- **Mejorable:** textos que cuesta leer, botones y casillas sin nombre, fotos sin descripción o enormes, y cómo sale la web en Google y al mandarla por WhatsApp.

Solo avisa de lo que se puede comprobar, y lo que falla lo mira dos veces. Lo que no puede saber lo dice al final.

**En una web publicada solo mira.** No envía formularios, no pulsa botones, no entra en lo que su `robots.txt` pide que no se abra y no toca nada que se llame salir o borrar. Si la web es
tuya, con `--pulsa` prueba también cada botón de la portada, sin dejar que se envíe nada. Con una carpeta trabaja en una copia, y ahí sí los pulsa todos.

Con `--exige` termina en error si hay algo roto: sirve para que un programa que publica la web sola se pare antes. Con `--paginas=30` abre más páginas.

## Testarudo: encontrar lo que falla

Si es un proyecto de Vite, de Angular o de Ionic, compila una copia del código de ahora y prueba esa. Si no, hace falta que la web esté compilada
(`dist\`, `build\` o `www\`). Al acabar abre el informe: un vídeo de cada fallo, los pasos para repetirlo y un mapa de lo que ha visto. Con doble
clic en `testarudo.bat`, sin arrastrar nada, se abre la lista de todo lo probado.

Las webs pequeñas han tardado de 20 a 25 minutos y las grandes de 50 a 90. Desde la terminal se puede pedir que dé menos vueltas, con el
número al final:

    node testarudo.mjs D:\IA\tareas\celdas D:\IA\tareas\reparto 3

**Si la IA de tu ordenador es pequeña** (hasta unos 10.000 millones de parámetros, como `qwen3.5:4b`), la primera vuelta la lleva el programa: rellena, añade,
quita, recarga y hace las cuentas él, y a la IA solo le hace preguntas cortas. El informe dice también lo que va bien. Si no pides más vueltas, acaba ahí. Con `--libre`
la IA va por su cuenta, como siempre, y con `--guiada` se guía también a una grande.

**Se puede parar cuando quieras**, para jugar o porque te vas. Guarda por dónde va en cada paso, y otro día sigue con la misma copia, los fallos que llevaba y las
vueltas que faltaban: en el Taller, «Seguir por donde iba», y desde la terminal, `node testarudo.mjs CARPETA --sigue`. De la vuelta que estaba a medias se pierde lo que
Hermes estuviera pensando, no lo que ya había apuntado.

Si al revisar un aviso ves que no es un fallo, ponle `"descartado": "por qué"` en el `sesion.json` de esa sesión y vuelve a pintarla:

    node -e "import('./informe.mjs').then(async (m) => { await m.pinta('sesiones/LA-SESION'); await m.portada('sesiones'); })"

## Después de arreglar: antes y ahora

**Doble clic en `repasar.bat`.** Repite los fallos que ya encontró, con los mismos pasos, en la versión de entonces (cada sesión guarda la suya en
`copia\`) y en la de ahora, y abre una página con los dos vídeos de cada fallo, uno al lado del otro. Si arrastras una carpeta encima, repasa
solo ese programa. Son unos veinte segundos por fallo, y no gasta tarjeta gráfica.

De cada fallo dice una de estas cosas:

- **Ya no sale**: el último paso, que es donde se veía el fallo, hace ahora otra cosa.
- **Sigue saliendo**: el texto y la imagen salen exactamente igual que entonces.
- **Hay que mirarlo**, o los pasos ya no se pueden dar: ha cambiado algo, pero un programa no puede saber si es justo eso. Si Qwen4 está encendido lo
  mira él, con las fotos y lo que cuenta cada paso, y escribe por qué. Solo se le hace caso cuando dice que está arreglado; si no, te lo deja a ti.

## Arreglador: arreglarlo en una copia

Hermes recibe el aviso de Testarudo (lo que promete el programa, lo que hace y los pasos), busca la causa en el código, cambia una copia y pide que
se compruebe. Comprobar es compilar, pasar las pruebas del proyecto y repetir los pasos del fallo. Luego Qwen4, que no sabe cómo lo ha hecho,
compara la versión de antes con la de ahora y dice si está arreglado. Si no, se deshace y lo intenta otra vez sabiendo lo que salió mal.

**También mira las demás pantallas.** Vuelve a abrir todas las que encontró Testarudo, antes y después del arreglo, y enseña las que ya no se ven igual. Si en alguna quedan textos
pegados que estaban separados («Zelda19,99 €»), el arreglo no vale. Lo demás lo decides tú, porque puede ser a propósito. Solo en webs, y con sesiones hechas a partir de ahora: las de
antes no guardaban cómo se llega a cada pantalla.

Al acabar abre una página con los dos vídeos de cada fallo, el cambio exacto y la orden para aplicarlo. **A tu proyecto no llega nada si no la
ejecutas tú.** Las pruebas no se pueden cambiar, para que no «arregle» la prueba en vez del programa. Sabe con webs de Vite, de Angular y de Ionic; con apps de Android todavía no.

Con `testarudo-y-arregla.bat` prueba una o varias webs y arregla lo que encuentre, para dejarlo puesto por la noche.

**Su examen (2026-12-24): 18 de 18.** Son los fallos puestos a propósito que Testarudo encontró en los exámenes de abajo, uno por copia. Los arregló
todos al primer intento, en 0,9 a 2,3 minutos cada uno, y en ninguno se nota ya el fallo con una comprobación que él no ve. En 15 dejó justo el código
que había antes de estropearlo. Son fallos de una línea que puse yo. Dos de los 18 (F2 y R10) los repetí después de arreglar la herramienta, que rechazaba un cambio por dos espacios de más y no decía cuándo la página sí cabe de ancho. Lo que hizo en cada
uno, tal cual: `examen/arreglador-2026-12-24.jsonl`.

**Con fallos de verdad: 8 de 8.** Son ocho que estaban en Raciones, Reparto, Trama y Flujo desde que se hicieron, sin que los pusiera nadie: un campo que no hace
caso a las flechas, avisos en inglés, un mapa que tapa un botón en el móvil… Los arregló también al primer intento, en 0,9 a 7,5 minutos (casi todos en menos
de 3). Leí los ocho cambios y miré las fotos de antes y ahora: son los que habría hecho yo.

## Examinador: ¿cumple su enunciado?

Saca del enunciado lo que pide, punto por punto, y Hermes comprueba cada uno: usa el programa, hace las cuentas y, si hace falta, lee el código. Cada punto
sale con su prueba: los pasos y la foto, o el archivo y la línea. Después otro corrector mira esa prueba y dice si de verdad demuestra lo que se afirma; lo que
no quede claro se comprueba otra vez desde el principio.

**Su prueba (2026-12-24):** Raciones con cuatro fallos puestos a propósito y su propio enunciado. De 21 puntos encontró los cuatro fallos, cada uno con su archivo y su
línea, y no acusó a nada que estuviera bien. De paso vio uno de verdad: la pestaña se llama «App». Tardó 45 minutos. Al que revisa las pruebas le faltaban datos y dudaba
de más; ahora lee el enunciado entero, la pantalla completa y los archivos que se citan. Le di siete dictámenes buenos y cinco falsos: aceptó los siete y rechazó los cinco.
Falta probarlo con una app de Android.

## Manual: cómo se usa, con fotos y un vídeo

Hermes usa el programa tarea por tarea y guarda los pasos de cada una. Un programa sin IA los repite desde cero, hace la foto de cada paso y señala lo que hay que
tocar. Sale por capítulos, en una página y en PDF, con un vídeo de dos minutos que enseña lo principal.

**Su prueba (2026-12-24), con la app Ionic de JuegAlmi y su doble:** 24 minutos y 23 apartados, desde registrarse hasta cancelar una reparación. El PDF tiene 18 páginas y el
vídeo dura 2:03. La primera vez se le llenó la memoria y solo guardó 5 apartados; por eso ahora trabaja en vueltas cortas y guarda cada uno en cuanto lo tiene.

## Memoria: la documentación técnica

Las tablas y sus relaciones, las rutas del servidor, las versiones, las pantallas y las pruebas las saca del código un programa sin IA, así que son las que hay. Qwen4 solo
escribe para qué sirve cada cosa, con el archivo delante, y si nombra algo que no existe se le vuelve a preguntar. Entiende servidores de Symfony con Doctrine, apps de Android con
Room y webs de Vite, Angular e Ionic. No enseña claves ni direcciones de servidores. Deja una página, un PDF, un texto (`.md`) para retocarla y los dibujos sueltos.

**Su prueba (2026-12-24), con el trabajo en grupo entero (Ionic, Android y Symfony):** poco más de un minuto y 40 páginas. Comparé la base de datos con sus migraciones: las 25 tablas y
las 134 columnas son iguales. Lo que escribe la IA lo leí, pero léelo tú antes de entregarlo: lo firmas tú.

## Defensa: las diapositivas y lo que hay que decir

Junta lo que ya saben las otras: la Memoria (qué hay en el código), el Manual (pasos que se sabe que funcionan, para la demostración) y Testarudo (lo que falla). Hace un
PowerPoint normal, con sus cuadros de texto para cambiarlos, un guion en PDF con el minuto en que va cada una, y una página
para repasarlo.

**Su prueba (2026-12-24), con JuegAlmi:** 2 minutos (con la Memoria y el Manual ya hechos) y 12 diapositivas para 15 minutos. El PowerPoint lo he mirado dibujándolo con un programa,
porque en este PC no hay Office: ábrelo una vez antes del día de la defensa.

## Entrega: el ZIP, probado como lo abriría el profesor

Arrastra la carpeta de cualquier trabajo a `entrega.bat` (o el botón del Taller, para los programas que salen ahí). No usa ni la IA ni la tarjeta gráfica, así que también vale en clase.

1. **Hace el ZIP** sin lo que se vuelve a generar (`node_modules`, `dist`, `build`, `bin`, el `Library` de Unity…), sin lo que es de tus herramientas y sin lo secreto (`.env`). Dice qué deja fuera y por qué.
2. **Lee lo que va dentro** y avisa de lo que en tu ordenador funciona y en otro no: rutas como `C:\Users\…`, archivos que no están, nombres con otras mayúsculas, datos que solo tienes en tu `.env`
   y claves a la vista. De lo secreto solo dice cómo se llama, nunca lo que vale.
3. **Lo descomprime en una carpeta vacía y lo usa.** Una web de Vite o Angular la instala, la compila y la abre; las páginas de HTML sueltas las abre todas. En las dos pulsa una vez cada botón y
   cada enlace, en el PC y en un móvil. Los programas de Java los compila cada uno por su cuenta. Android, PHP, Unity y SQL van en el ZIP, pero no los prueba, y lo dice.

Arriba del todo pone si está listo o qué hay que arreglar. Todo queda en `entregas`, y tu carpeta no se toca. Para un trabajo en grupo, arrastra la carpeta entera.

## El Doble: usar una app sin su servidor

Una app que habla con un servidor (la API de un trabajo en grupo, por ejemplo) no se puede probar si ese servidor está apagado, y si está encendido,
probarla cambia datos de verdad. El Doble lee el código de la app y el del servidor, si está al lado en `backend\`, `servidor\`, `server\`, `api\` o
`symfony\`, y hace uno de mentira que contesta igual: los mismos datos de ejemplo, las mismas reglas y los mismos avisos de error. Lo que se crea, se
cambia o se borra se queda, y cada navegador empieza con sus propios datos. Si al servidor le falta la foto de algo y en su proyecto hay una con su nombre
(`EldenRing.jpeg` para «Elden Ring»), pone esa.

Mientras lo escribe se corrige solo: ejecuta cada petición, mira que lo que contesta encaje con los tipos que la app tiene escritos (con su propio
TypeScript) y que nadie vea lo de otro usuario. Si algo no encaja porque el servidor de verdad contesta otra cosa, no lo tapa: lo apunta.

Deja dos cosas en `dobles\LA-APP\`:

- `index.html`, la documentación de la API: cada petición con un ejemplo, y arriba lo que la app y el servidor no tienen igual. En `openapi.json` está lo
  mismo para abrirlo en Postman o en Swagger.
- El doble, que usan solos Testarudo, el Examinador y el Manual cuando les toca esa app.

`doble.bat` abre la app con él en `http://127.0.0.1:5350` (la segunda vez ya no usa la tarjeta gráfica). Si estás programando con `ionic serve` o
`npm run dev`, pon esa dirección en vez de la del servidor. Para hacerlo otra vez porque ha cambiado el código: `node doble.mjs CARPETA --otra-vez`.

**Su prueba (2026-12-24), con JuegAlmi, el trabajo en grupo:** 9 minutos desde cero. Encontró las 27 peticiones, las mismas que conté yo a mano, y no dejó
ninguna mal. Luego usé la app con él, con las mismas manos que Testarudo: entrar, comprar, alquilar, devolver (cobra lo que toca) y registrarse, y el usuario
nuevo empieza sin pedidos. Con un DNI que ya estaba, sale el mismo aviso que da el servidor. Y encontró un desajuste que está de verdad en el código: de una
reparación cancelada el servidor manda `paso: null`, y la app espera un número. Usándolo más salió un error suyo: al devolver un juego, el contador de
alquileres de la portada no bajaba. Arreglado y rehecho: devolver, alquilar y comprar cambian el contador que toca. Es la única app de verdad con la que
lo he probado.

## Tribunal: defender tu propio código

Lee el proyecto entero y prepara las preguntas que haría un profesor: cómo funciona algo, por qué está escrito así, qué pasaría si quitas una línea y qué está
mal resuelto. Cada una sale con el trozo de código delante. Contestas escribiendo, como si hablaras, y te dice qué ideas has dicho, cuáles te faltan y qué has
dicho que no es verdad; si te falta algo, te lo vuelve a preguntar de otra forma. Son diez por sesión, y al día siguiente empieza por las que peor te salieron.
Las preguntas las repasa antes otro profesor, que no sabe quién las ha escrito y quita lo que no sea cierto en tu código.

**Su prueba (2026-12-24), con App-Almi.** Preparó doce preguntas (la primera a los 2 minutos; mientras contestas prepara las demás) y las comprobé con el código
delante: todas van de cosas que están ahí, aunque una habla de algo que ese día estaba apagado en el código. De las 41 ideas que espera oír, una está mal en parte:
dice que la clave de los mapas se limita por IP, y en Android es por paquete y firma. Dos señalaban fallos de verdad que nadie había visto. Para saber si corrige bien
contesté a cuatro preguntas de cuatro maneras:

| Mi respuesta | Notas |
|---|---|
| Buena, con palabras de alumno y alguna falta | 10, 10, 8,8 y 10 |
| Vaga | 2,5, 1,3, 2,5 y 3,3 |
| Equivocada | 0, 0, 1,3 y 0 |
| «No lo sé» | 0, 0, 0 y 0 |

En las equivocadas explica cuál es el error y cómo es en tu código. Las respuestas y lo que contestó, tal cual: `examen/tribunal-2026-12-24.json`.

## Simulacro: un examen nuevo sobre tu proyecto

Lee tu proyecto y, si se lo das, un examen de clase para copiar su estilo. Escribe cinco ejercicios que el proyecto todavía no hace, con sus puntos, una pista
y un reloj. Otro profesor los repasa y quita los que ya están hechos, no se pueden hacer o no se entienden.

**Su prueba (2026-12-24), con App-Almi y un examen de clase de muestra:** 4 minutos. Los cinco ejercicios son claros, encajan con la app y dicen qué pasa en los casos
raros (sin resultados, al cancelar, al repetir). Un defecto: todos valen 2 puntos, aunque unos cuestan más que otros. Falta probar la corrección, que la hace el Examinador.

## Apps de Android

**Arrastra la carpeta del proyecto de Android Studio, o un `.apk` suelto.** Prueba la última que hayas compilado con Run, y avisa si
después has cambiado el código. Lo que tiene que hacer la app lo lee del `README.md` del proyecto (o del que haya al lado del `.apk`):
sin él solo puede apuntar lo que salta a la vista.

- Usa el emulador de Android Studio, nunca un móvil de verdad. Lo enciende sin ventana, y al apagarlo no queda nada de lo que instala.
- La app se queda sin Internet. Si lo necesita hay que pedirlo: `node testarudo.mjs D:\ruta\MiApp --internet`
- El emulador gasta casi 4 GB de memoria y sube con el rato, así que se reinicia en cada vuelta. Para que quepa, Testarudo enciende Qwen4 con
  `qwen4-basalt-menos-ram.bat` (3 bits, 7 GB de memoria como mucho) y no con el de siempre. Si ya lo tenías encendido con el normal, no cabe: te lo dice antes de empezar, y basta con cerrar su ventana.
- Además de lo que se ve, nota si la app se cierra (y en qué línea del código), si se queda colgada, los avisos que se van solos y lo que
  se pierde al girar el móvil o al volver después de un rato.

## Cómo funciona

- **Hermes y Qwen4 deciden** qué probar, en cinco vueltas con cinco maneras de mirar (`FOCOS` en `manos-web.mjs` y en `manos-android.mjs`). Leen el encargo
  original (`.agentes/TAREA.md` o `README.md`) para saber qué promete.
- **Antes de empezar, un programa sin IA toca una vez cada botón y cada enlace** que sale al abrir la web, en el PC y en un móvil, y le da a Hermes
  los que no responden. Es casi un segundo por botón, y así no depende de que se le ocurra probarlos todos.
- **En el móvil, después de la segunda vuelta, un programa sin IA repite lo que ya ha hecho Hermes girando el móvil a cada paso** y volviéndolo a
  poner derecho. Si la app se cierra, busca el giro que la rompe y lo apunta. Lo demás que se pierda se lo cuenta a Hermes, que decide si es un fallo.
- **El código hace los pasos y dice qué ha cambiado** (las «manos»): el texto de la pantalla, la imagen, lo que se descarga, los
  errores. También avisa si la página no cabe de ancho, si hay textos que están pero no se ven, si dos salen pegados («Forza Horizon 539,99 €»)
  o si un ajuste no hace más que cambiarse a sí mismo. Cada pasada empieza en un navegador
  limpio, así que cualquiera se puede repetir.
- **También pueden quedarse sin conexión, ponerse en un sitio del mapa, adelantar el reloj y agitar el móvil**, en la web y en el móvil. Así se comprueba qué pasa sin
  Internet, a qué distancia dice que estás o si avisa cuando faltan dos días (para el doble pasa el mismo tiempo). Una app de Ionic sin conexión se abre igual, como en el móvil: solo falla lo que pide a su servidor.
- **Cada aviso tiene que citar la frase que no se cumple**, del encargo o de la pantalla. Si cita media, se le enseña entera antes de apuntarlo.
- **Un fallo solo se apunta si sale dos veces más** al repetir los mismos pasos sin IA. Si hay algo en marcha, como un contador, los números no
  cuentan: salen distintos cada vez aunque el fallo sea el mismo.
- **El informe dice también qué funciones de tu código no se han ejecutado en toda la prueba**, con su archivo y su línea. O nadie ha llegado hasta ahí, o ya no las usa nadie y sobran.
  Lo cuenta el propio navegador, y vale para Vite, Angular y las webs sin compilar. Con `--pistas`, además se lo va contando a Hermes entre vuelta y vuelta para que lo busque;
  está apagado hasta comprobar con Trama si así encuentra más.
- Si una vuelta se corta, se repite una vez. Si se vuelve a cortar, el informe dice que está incompleto y por qué.
- De la web no sale nada: los envíos a otros sitios y los enlaces de fuera se cortan.

**Cuánto tarda y en qué:** después de cada encargo dice cuánto se ha ido en usar el programa y cuánto en que Qwen4 lea y escriba, y lo apunta en `tiempos.csv`, con el modelo y la
versión de Basalt. Sirve para dos cosas: saber qué merece la pena acelerar, y ver si un cambio se nota de verdad, haciendo el mismo trabajo antes y después. Se abre con Excel,
pero ciérralo antes de lanzar otro: mientras está abierto no se puede escribir en él.

Para probar otra cosa (un programa de Windows, por ejemplo) hacen falta otras manos con las mismas funciones que `manos-android.mjs`.

Lo que no ve: fallos que solo salen con las animaciones puestas (se usa sin ellas, para leer valores finales), y lo que nadie ha
prometido por escrito ni salta a la vista.

Las comprobaciones, con una página y una app pequeñas: `node --test "*.test.mjs"` (dos minutos) y `node --test android/prueba.mjs` (enciende el emulador; ocho).

**En otro ordenador:** las rutas de este PC están todas en `ajustes.mjs`. En otro, `npm install` baja Playwright y lo que hace falta para las comprobaciones, y lo que esté en
otro sitio se dice en un `ajustes.json` al lado, por ejemplo `{ "casas": ["C:\\proyectos"] }`. Cada vez que se sube algo a GitHub, las comprobaciones se pasan solas en un Windows de allí
(`.github/workflows/pruebas.yml`), menos las de Android y Angular. Para usar Testarudo de verdad sí hacen falta Hermes, Qwen4 y una tarjeta gráfica.

## El primer examen

Dos apps, Celdas y Flujo, copiadas con seis fallos puestos a propósito en cada una (`examen/fallos.mjs`). `romper.mjs` compila
las copias sin tocar los proyectos y `comprobar.mjs` confirma que cada fallo se nota en la copia rota y no en la sana.

Hermes recibe `examen/encargo.md` y no sabe cuántos fallos hay ni cuáles son. **Aprueba si encuentra 6 de los 12 o más, y si al
menos la mitad de lo que apunta es un fallo de verdad.** También cuentan como verdaderos los fallos que ya tuviera la app. La
regla se escribió antes de hacer el examen.

### Resultado (2026-12-22): aprobado

Encontró **8 de los 12**, y los 9 fallos que apuntó eran de verdad: los 8 puestos y uno que Celdas ya tenía (la barra de fórmulas
invita a escribir y no deja). Tardó 35 minutos en total. Cada uno se repitió a mano en la copia rota y en la sana. Su respuesta,
tal cual, está en `examen/respuesta-2026-12-22.json`.

Se le escaparon cuatro: deshacer (probó Ctrl+Z, vio que no pasaba nada y no lo apuntó), exportar (vio que el archivo se preparaba, no
que nunca se descargaba), copiar fórmulas (solo copió números) y buscar por la descripción.

Es una sola vuelta por app y los fallos los elegí yo. Hubo un primer intento, anulado sin puntuar: el navegador se quedaba colgado un
minuto en cada clic.

## El segundo examen: apps que no conoce

El primero se hizo con dos apps que después usé para arreglar la herramienta, así que ya no sirven de medida. Este va con tres que
Testarudo no ha usado nunca: **Raciones, Reparto y Trama**.

- Lista de 34 fallos creíbles (10, 10 y 14) en `examen/fallos.mjs`. Cada uno se nota en su copia y no en la sana (`comprobar.mjs`).
- **Los elige un sorteo, no yo**: cuatro por app. El orden sale de la semilla y el nombre del fallo, y la semilla es el código del
  commit que añade esta lista y esta regla, que al escribirlas no se podía saber. Si uno de los elegidos no se nota estando juntos,
  entra el siguiente.
- Una sesión de cinco vueltas por app, sin tocar la herramienta después del sorteo. Si se corta por algo ajeno (se va la luz, se
  cierra Qwen4), se anula, se repite y se dice.
- **Aprueba si encuentra 8 de los 12 o más, y si al menos tres de cada cuatro avisos son fallos de verdad.** También cuentan como
  verdaderos los que ya tuviera la app, si contradicen su encargo o lo que ella misma dice, o si se pierde trabajo.
- Qué fallo enseña cada aviso lo dice un programa (`juez.mjs`), repitiendo sus pasos en la copia sana y en las que tienen un solo
  fallo. Si enseña dos, cuenta el que describe.

Lo que no es del todo limpio: la lista la he escrito yo, y leí Trama por dentro antes de añadir los gestos de ratón que le faltaban a
la herramienta (arrastrar una distancia, la rueda, el clic derecho).

### Resultado (2026-12-23): aprobado por los pelos

| App | Fallos puestos que encontró | Avisos que son de verdad | Tiempo |
|---|---|---|---|
| Raciones | 4 de 4 | 5 de 8 | 19 min |
| Reparto | 4 de 4 | 5 de 5 | 26 min |
| Trama | 1 de 4 | 4 de 5 | 87 min |
| **Total** | **9 de 12** | **14 de 18 (78 %)** | 2 h 12 min |

Hacían falta 8 de 12 y tres de cada cuatro. **En lo segundo pasa por un aviso, y dos de los que doy por buenos son discutibles**: que en
Raciones el campo se anuncie como un control que sube y baja con las flechas y no lo haga, y que Trama diga «1 error. Corrígelos». Sin
esos dos serían 12 de 18 y habría suspendido.

- Fallos que las apps ya tenían y encontró él solo: el de las flechas de Raciones; en Reparto, pasar con el tabulador por «Otra» borra la
  propina elegida; en Trama, el aviso «El grafo tiene 1 error» se queda puesto después de arreglarlo, la falta de concordancia, y en el
  móvil el minimapa tapa el botón de borrar.
- Avisos falsos: tres de Raciones (que falte la marca de campo no válido, que estaba y no se la enseñaba yo; que la lista cambie mientras
  se escribe «25», que pasa por «2»; y que + y − cuenten desde el último valor bueno, que nadie prometió otra cosa) y uno de Trama
  (leyó media frase de la ayuda).
- Se le escaparon tres, los tres de Trama: pegar nodos pierde las conexiones, al recargar cambian de sitio y la flecha arriba baja el nodo.

**En las dos apps pequeñas encontró todo lo puesto; en la grande se quedó corto.** De los tres que se escaparon, dos eran culpa de la herramienta: escribía
«ArrowUp» en vez de pulsar la flecha y no decía hacia dónde se movían las cosas. Está arreglado después del examen, así que no cambia la
nota y Trama ya no sirve de medida. Sus respuestas, tal cual: `examen/respuesta-2026-12-23-*.json`.

Probé también a que Qwen4 revisara los avisos antes de darlos por buenos: acierta 22 de 28, pero tira 5 fallos de verdad. No está puesto.

## El examen de los avisos: ¿serviría otra IA para dudar?

`node examen/avisos.mjs --modelo NOMBRE` le enseña a un modelo, uno a uno, los avisos que ya se revisaron a mano en las sesiones, sin decirle lo que se decidió. Ve lo que pide el encargo, lo que
cambia de verdad en cada paso (se repiten en la copia, sin IA) y cómo queda la pantalla. `NOMBRE` es el que tenga en Basalt; sin `--modelo` se examina Qwen4.

**Sirve si pone en duda la mitad de los falsos o más, y como mucho 1 de cada 20 buenos.** La regla se escribió antes de examinar a ninguno. Si alguno aprueba, nunca borraría avisos: solo
marcaría los dudosos. Las respuestas se guardan en `examen/avisos`, que no se sube, y si se corta sigue por donde iba.
