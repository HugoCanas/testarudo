# Testarudo

Una IA local que usa tus programas como una persona hasta que encuentra lo que falla. Webs; las apps de Android están a medias.

**Arrastra la carpeta de la web encima de `testarudo.bat`.** Pueden ser varias. Si es un proyecto de Vite, compila una copia del
código de ahora y prueba esa: el proyecto no se toca. Si no, hace falta que esté compilada (`dist\` o `build\`). Al acabar abre el informe: un vídeo de cada fallo, los pasos para repetirlo y un mapa de lo que ha visto. Con doble clic en el
`.bat` se abre la lista de todas las webs probadas.

Enciende Qwen4 él solo y usa la tarjeta gráfica: no a la vez que un juego. Tarda unos 40 minutos por web. Desde la terminal se
puede pedir que dé menos vueltas, con el número al final:

    node testarudo.mjs D:\IA\tareas\celdas D:\IA\tareas\reparto 3

Si al revisar un aviso ves que no es un fallo, ponle `"descartado": "por qué"` en el `sesion.json` de esa sesión y vuelve a pintarla:

    node -e "import('./informe.mjs').then(async (m) => { await m.pinta('sesiones/LA-SESION'); await m.portada('sesiones'); })"

## Cómo funciona

- **Hermes y Qwen4 deciden** qué probar, en cinco vueltas con cinco maneras de mirar (`FOCOS` en `manos-web.mjs`). Leen el encargo
  original de la web (`.agentes/TAREA.md` o `README.md`) para saber qué promete.
- **El código hace los pasos y dice qué ha cambiado** (`manos-web.mjs`): el texto de la pantalla, la imagen, lo que se descarga, los
  errores. También avisa si la página no cabe de ancho o si hay textos que están pero no se ven. Cada pasada empieza en un navegador
  limpio, así que cualquiera se puede repetir.
- **Un fallo solo se apunta si sale dos veces más** al repetir los mismos pasos sin IA.
- De la web no sale nada: los envíos a otros sitios y los enlaces de fuera se cortan.

Para probar otra cosa (un móvil, un programa de Windows) hacen falta otras manos con la misma función `pasada`.

Lo que no ve: fallos que solo salen con las animaciones puestas (se usa sin ellas, para leer valores finales), y lo que nadie ha
prometido por escrito ni salta a la vista.

`node --test` lo comprueba con una página pequeña (`prueba/`).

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
