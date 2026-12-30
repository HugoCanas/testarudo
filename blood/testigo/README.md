# El testigo

Cada vez más gente deja que una IA use su ordenador: que mire carpetas, que mande correos, que cambie cosas. El testigo se pone en medio y hace tres cosas:

1. **Apunta** todo lo que pide la IA y lo que pasó después.
2. **Te pregunta** antes de borrar, enviar, comprar, cambiar o ejecutar algo. Si no contestas, es que no.
3. **Te lo cuenta** con palabras corrientes cuando quieras.

```text
$ testigo mira "¿qué ha tocado hoy?"
A las 10:32, Claude borró el archivo factura.pdf (dijiste que sí).
A las 10:40, Claude quiso enviar algo a ana@web.es, dijiste que no y no se hizo.
```

Funciona con cualquier app de IA y cualquier programa que hablen **MCP por la entrada y la salida**, que es como se enchufan las herramientas que se abren en tu ordenador. No usa internet, no lleva cuentas y no manda nada a ningún sitio.

## Ponerlo

Está escrito en [Blood](https://github.com/anomalyco/blood), que es muy nuevo: míralo como un experimento. Se compila en Linux y en Windows. Desde la carpeta `blood/`:

```bash
blood pkg fetch
blood build testarudo.testigo.main -o salida/testigo      # en Windows, salida/testigo.exe
```

Después, en los ajustes de tu app de IA, busca el programa que quieras vigilar y pon `testigo` y `--` delante de su orden. Si tenías esto:

```json
{
  "mcpServers": {
    "archivos": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-filesystem", "/home/ana/Documentos"]
    }
  }
}
```

queda así, con el sitio donde hayas dejado `testigo`:

```json
{
  "mcpServers": {
    "archivos": {
      "command": "/home/ana/testigo",
      "args": ["--nombre=Archivos", "--pagina", "--", "npx", "-y", "@modelcontextprotocol/server-filesystem", "/home/ana/Documentos"]
    }
  }
}
```

Con Testarudo es igual: `"args": ["--nombre=Testarudo", "--pagina", "--", "node", "/home/ana/testarudo/entra.mjs", "mcp"]`.

Hay que hacerlo **en cada programa**. El que no pase por el testigo, el testigo no lo ve.

## Cómo te pregunta

Si tu app sabe preguntar (en MCP se llama *elicitation*), la pregunta sale en la misma app. Si no sabe, se abre una página en tu navegador que está en tu propio ordenador.

Con `--pagina` se pregunta siempre en la página. **Es lo más seguro**: algunas apps se pueden configurar para que digan que sí solas, y el testigo no puede saber quién ha contestado. Por eso, al contarlo, no dice «dijiste que sí», sino «en la app se dijo que sí».

Puedes contestar:

- **No.** A la IA se le dice que has dicho que no.
- **Sí, solo esta vez.** Vale para esa petición, con esos datos, una vez. Si la IA cambia una letra, se vuelve a preguntar.
- **Sí, y siempre.** La pregunta dice exactamente a qué: por ejemplo, usar «write_file» de «Archivos» dentro de la carpeta `/home/ana/Documentos/notas`. Vale solo para esa herramienta, de ese programa y en esa carpeta. No sale cuando se trata de borrar, enviar, comprar o ejecutar, ni con archivos delicados, como los que guardan contraseñas, ni con los que se ejecutan solos, como `.bashrc`. Tampoco si la IA no dice la ruta entera (`notas/a.txt`), porque el testigo no puede saber en qué carpeta está.

Pasados cinco minutos sin respuesta, es que no. Se cambia con `--espera=10`. Hay apps que se cansan antes; entonces tampoco se hace.

Leer no se pregunta, con tres excepciones: los sitios donde se guardan contraseñas, lo que está fuera de tu ordenador (en una dirección de internet pueden ir datos tuyos) y las rutas escritas de forma rara. Con `--todo` se pregunta siempre.

### Qué le parece peligroso

Lo decide por el nombre de la herramienta, por cómo se describe y por lo que se le manda. Una que se llame «consultar» pregunta si le mandan `DROP TABLE clientes`, y una con un nombre que no conoce pregunta siempre. **Si no está claro, pregunta.** Los programas también pueden decir de sí mismos «yo solo leo» o «yo borro». Lo primero no quita ninguna pregunta; lo segundo sí la añade.

Para ver si acierta hay una lista con 141 llamadas a herramientas de archivos, correo, calendario, navegador, git y notas, en [herramientas.mjs](herramientas.mjs). De las 65 que cambian algo, pregunta por todas. De las 76 que solo miran, pregunta de más por 4. La lista está escrita a mano por quien hizo el testigo: con otras herramientas puede salir peor.

## Ver lo que ha pasado

| Orden | Qué hace |
| --- | --- |
| `testigo mira` | lo de hoy |
| `testigo mira "¿qué ha borrado ayer?"` | entiende hoy, ayer, semana, todo, tocado, borrado, enviado, comprado, leído, escrito y ejecutado |
| `testigo mira todo factura.pdf` | todo lo que tenga que ver con ese archivo |
| `testigo mira --detalle` | también lo que se mandó y lo que se contestó |
| `testigo repasa` | si alguien ha cambiado el cuaderno |
| `testigo reglas` | a qué has dicho «siempre» |
| `testigo olvida 1` | quita la regla 1 |

Son palabras sueltas, no una IA: si preguntas otra cosa, busca esas palabras en lo apuntado.

## El cuaderno

Está en `~/.testigo`, o donde diga `TESTIGO_CARPETA`, y solo lo puede abrir tu usuario. En Windows eso es así mientras esté dentro de tu carpeta personal: en otro sitio lo verá quien pueda ver ese sitio. Ocupa como mucho unos 100 MB: al llegar ahí se borra lo más viejo, así que una IA que hiciera miles y miles de llamadas podría hacer sitio a costa de lo de antes. Con el cuaderno lleno, contarlo tarda unos segundos.

- **Lo que se lee no se copia**, solo cuánto era. De lo que se escribe o se envía se guarda el principio.
- **Las contraseñas, las claves y las tarjetas se tapan.** Se conocen por su forma o por cómo se llama el dato. Una contraseña suelta en medio de un texto, sin nada que lo diga, no se nota y se guarda. Y en la pregunta sí se ve lo que parezca una clave si lleva una orden dentro, para que no se esconda nada detrás.
- **Si no se puede apuntar, no se hace.**
- **Cada línea lleva la huella de la anterior.** `testigo repasa` nota si alguien cambia una línea suelta o quita una de en medio, y entonces `testigo mira` también avisa. **No nota** si quitan el final, ni si alguien que entiende rehace el cuaderno entero. Para eso, apunta la última huella fuera del ordenador y otro día haz `testigo repasa HUELLA`.

## Lo que no hace

- **Solo ve lo que pasa por MCP.** Si tu app de IA también puede escribir órdenes en una terminal, manejar el navegador o tocar archivos por su cuenta, eso no pasa por aquí. Y con una terminal también podría cambiar el cuaderno o contestar por ti en la página: es un programa tuyo como otro cualquiera.
- **En Mac, otro usuario del mismo ordenador podría contestar por ti.** La dirección que abre el navegador lleva un código de un solo uso, y allí los demás usuarios ven las órdenes en marcha. En Linux se comprueba quién se conecta. En Windows no se ha podido probar con dos usuarios.
- **Se fía del nombre de las herramientas.** Un programa que mienta puede llamar «leer» a algo que borra. Y un programa malo puede hacer lo que quiera nada más abrirse, sin que nadie se lo pida. No pongas programas de los que no te fíes: el testigo no es una jaula.
- **Apunta lo que contesta el programa, no lo que ha hecho de verdad.** Si dice «borrado», se cuenta como borrado.
- **No vale para programas de MCP que están en internet**, los que se ponen con una dirección `https://`.
- **No está probado en Mac.** En Windows pasa las mismas pruebas en un Windows Server de GitHub, pero nadie lo ha usado todavía con una app de verdad. Allí a `npx` hay que llamarlo con `cmd /c npx`, y si la carpeta lleva un nombre corto, como `RUNNER~1`, no se ofrece «siempre».

## En qué se parece a otros

Ya existen programas que se ponen en medio de MCP, y varios son más completos. Los que más se parecen, mirados en diciembre de 2026 leyendo lo que dicen de sí mismos, sin probarlos:

- **[HOL Guard](https://github.com/hashgraph-online/hol-guard)** es gratis, no necesita cuenta y también pregunta en la app o en una página de tu ordenador. Además vigila las órdenes de terminal y lo que se instala, según la app. **Si programas con una IA, te protege más que esto.**
- **[Helio](https://github.com/gethelio/helio)** es para empresas: reglas, presupuestos y quién aprueba qué, en un archivo de configuración.

El testigo es para quien no va a escribir reglas: no hay nada que configurar, pregunta y cuenta con frases normales en español o en inglés, y es un solo archivo de unos 2 MB.

## Probarlo

```bash
blood check && blood lint && blood test testigo/*.blood
node --test testigo/prueba.mjs     # con una app y un programa de mentira, y con el MCP de Testarudo
```

## Por dentro

| Archivo | Qué hace |
| --- | --- |
| `main.blood` | las órdenes y el arranque |
| `hilos.blood`, `lados.blood` | un hilo para oír a cada lado y otro para hablarle |
| `centro.blood` | la única cola por la que pasa todo, de uno en uno |
| `pasa.blood`, `vuelve.blood` | lo que va de la app al programa, y lo que vuelve |
| `verbos.blood`, `cosas.blood`, `juicio.blood` | qué hace una herramienta, con qué, y si hay que preguntar |
| `bases.blood` | si una orden de base de datos cambia algo |
| `permiso.blood`, `pagina.blood`, `reglas.blood` | preguntar, y los «siempre» |
| `registro.blood`, `tapa.blood` | el cuaderno, y tapar los secretos |
| `cuenta.blood`, `mira.blood` | contarlo con palabras |
| `letras.blood` | quitar lo que no se ve o engaña a la vista |
| `falso.mjs`, `herramientas.mjs` | para las pruebas: un programa que se porta mal y listas de herramientas |
