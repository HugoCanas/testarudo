# Testarudo

Una IA local que usa tus programas como una persona hasta que encuentra lo que falla. Sirve para webs y para apps de Android.

**Arrastra la carpeta de la web encima de `testarudo.bat`.** Pueden ser varias. Si es un proyecto de Vite, compila una copia del
código de ahora y prueba esa: el proyecto no se toca. Si no, hace falta que esté compilada (`dist\` o `build\`). Al acabar abre el informe: un vídeo de cada fallo, los pasos para repetirlo y un mapa de lo que ha visto. Con doble clic en el
`.bat` se abre la lista de todas las webs probadas.

Enciende Qwen4 él solo y usa la tarjeta gráfica: no a la vez que un juego. Las webs pequeñas han tardado de 20 a 25 minutos y las
grandes de 50 a 90. Desde la terminal se puede pedir que dé menos vueltas, con el número al final:

    node testarudo.mjs D:\IA\tareas\celdas D:\IA\tareas\reparto 3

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
  errores. También avisa si la página no cabe de ancho, si hay textos que están pero no se ven
  o si un ajuste no hace más que cambiarse a sí mismo. Cada pasada empieza en un navegador
  limpio, así que cualquiera se puede repetir.
- **Cada aviso tiene que citar la frase que no se cumple**, del encargo o de la pantalla. Si cita media, se le enseña entera antes de apuntarlo.
- **Un fallo solo se apunta si sale dos veces más** al repetir los mismos pasos sin IA. Si hay algo en marcha, como un contador, los números no
  cuentan: salen distintos cada vez aunque el fallo sea el mismo.
- Si una vuelta se corta, se repite una vez. Si se vuelve a cortar, el informe dice que está incompleto y por qué.
- De la web no sale nada: los envíos a otros sitios y los enlaces de fuera se cortan.

Para probar otra cosa (un programa de Windows, por ejemplo) hacen falta otras manos con las mismas funciones que `manos-android.mjs`.

Lo que no ve: fallos que solo salen con las animaciones puestas (se usa sin ellas, para leer valores finales), y lo que nadie ha
prometido por escrito ni salta a la vista.

Las comprobaciones, con una página y una app pequeñas: `node --test "*.test.mjs"` (dos minutos) y `node --test android/prueba.mjs` (enciende el emulador; ocho).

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
