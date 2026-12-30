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

Está escrito en [Blood](https://github.com/anomalyco/blood), que es muy nuevo: míralo como un experimento. De momento se compila en Linux. Desde la carpeta `blood/`:

```bash
blood pkg fetch
blood build testarudo.testigo.main -o salida/testigo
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

Con `--pagina` se pregunta siempre en la página. **Es lo más seguro**: algunas apps se pueden configurar para que digan que sí solas, y el testigo no puede saber quién ha contestado.

Puedes contestar:

- **No.** A la IA se le dice que has dicho que no.
- **Sí, solo esta vez.** Vale para esa petición, con esos datos, una vez. Si la IA cambia una letra, se vuelve a preguntar.
- **Sí, y siempre.** La pregunta dice exactamente a qué: por ejemplo, usar «write_file» de «Archivos» dentro de la carpeta `/home/ana/Documentos/notas`. Vale solo para esa herramienta, de ese programa y en esa carpeta. No sale cuando se trata de borrar, enviar, comprar o ejecutar, ni con archivos delicados, como los que guardan contraseñas.

Pasados cinco minutos sin respuesta, es que no. Se cambia con `--espera=10`. Hay apps que se cansan antes; entonces tampoco se hace.

Leer no se pregunta, menos si es algo delicado. Con `--todo` se pregunta también por leer.

### Qué le parece peligroso

Lo decide por el nombre de la herramienta y por lo que se le manda. **Si no está claro, pregunta.** Los programas también pueden decir de sí mismos «yo solo leo» o «yo borro». Lo primero no quita ninguna pregunta; lo segundo sí la añade.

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

Está en `~/.testigo`, o donde diga `TESTIGO_CARPETA`, y solo lo puede abrir tu usuario. Ocupa como mucho unos 100 MB: al llegar ahí se borra lo más viejo.

- **Lo que se lee no se copia**, solo cuánto era. De lo que se escribe o se envía se guarda el principio.
- **Las contraseñas, las claves y las tarjetas se tapan.** Se conocen por su forma o por cómo se llama el dato. Una contraseña suelta en medio de un texto, sin nada que lo diga, no se nota y se guarda.
- **Si no se puede apuntar, no se hace.**
- **Cada línea lleva la huella de la anterior.** `testigo repasa` nota si alguien cambia una línea suelta o quita una de en medio. **No nota** si quitan el final, ni si alguien que entiende rehace el cuaderno entero. Para eso, apunta la última huella fuera del ordenador y otro día haz `testigo repasa HUELLA`.

## Lo que no hace

- **Solo ve lo que pasa por MCP.** Si tu app de IA también puede escribir órdenes en una terminal, manejar el navegador o tocar archivos por su cuenta, eso no pasa por aquí. Y desde una terminal también podría cambiar el cuaderno o contestar por ti.
- **Se fía del nombre de las herramientas.** Un programa que mienta puede llamar «leer» a algo que borra. Y un programa malo puede hacer lo que quiera nada más abrirse, sin que nadie se lo pida. No pongas programas de los que no te fíes: el testigo no es una jaula.
- **Apunta lo que contesta el programa, no lo que ha hecho de verdad.** Si dice «borrado», se cuenta como borrado.
- **No vale para programas de MCP que están en internet**, los que se ponen con una dirección `https://`.
- **No está probado en Windows ni en Mac.** En Windows, además, a `npx` habría que llamarlo con `cmd /c npx`.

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
| `permiso.blood`, `pagina.blood`, `reglas.blood` | preguntar, y los «siempre» |
| `registro.blood`, `tapa.blood` | el cuaderno, y tapar los secretos |
| `cuenta.blood`, `mira.blood` | contarlo con palabras |
