# busca

Encuentra lo que dicen tus propios documentos, preguntando como preguntarías a una persona. Todo pasa en tu ordenador: sin Internet, sin cuentas y sin que ningún papel salga de él.

![La ventana de busca: una pregunta, la frase que la contesta con las palabras marcadas, y los botones para abrir el archivo o su carpeta](ventana.png)

Te enseña el archivo, la frase tal como está escrita y en qué línea, párrafo, fila o página. No se inventa nada: si no lo encuentra, lo dice, y dice qué palabra no sale en ningún documento. Si hay palabras que solo se parecen, las enseña aparte.

- Da igual que pongas tildes o mayúsculas, que escribas `labadora`, o que preguntes «cuánto costó» y en la factura ponga «precio». Entiende español e inglés.
- Es un solo archivo. No hay nada más que instalar.

## Empezar

Está escrito en [Blood](https://github.com/anomalyco/blood), que es muy nuevo: míralo como un experimento. De momento solo está probado en Linux. Desde la carpeta `blood/`:

```bash
blood pkg fetch
blood build testarudo.busca.main -o salida/busca
```

Ábrelo sin nada más (en Windows, con doble clic) y sale la ventana en tu navegador:

```bash
busca
```

La primera vez te pide que elijas dónde tienes tus papeles: Documentos, Descargas, Escritorio o la carpeta que le digas. Los lee y ya puedes preguntar.

- **Se pone al día sola** cada vez que la abres, por detrás. Mientras, ya se puede buscar, y te dice por dónde va y si ha cambiado algo.
- **Se cierra sola** unos segundos después de cerrar la pestaña, o si la dejas olvidada varias horas.
- Es una página de tu propio ordenador: no se puede entrar desde otro, y ninguna web puede usarla.

También se puede usar desde la terminal:

```text
$ busca añade ~/Documentos
$ busca "¿dónde estaba lo de la garantía de la lavadora?"

/home/ana/Documentos/Casa/Garantías/lavadora.txt
  «La garantía cubre tres años desde la fecha de compra, piezas y mano de obra.»
  (línea 7)
  «Artículo: lavadora Norden WX-740, 8 kg» (línea 3)
```

| Orden | Qué hace |
| --- | --- |
| `busca` | Abre la ventana |
| `busca PREGUNTA` | Busca. Con `--cuantas=3` enseña tres documentos; con `--parecidas`, busca también palabras que se parecen; con `--json` contesta para otro programa |
| `busca añade CARPETA` | Elige una carpeta, con las que tenga dentro |
| `busca pone-al-dia` | Mira qué ha cambiado. Solo vuelve a leer lo nuevo |
| `busca olvida CARPETA` | Deja de buscar en ella y borra lo que sabía. Tus archivos no se tocan |
| `busca carpetas` | Cuáles has elegido y cuántos documentos hay |
| `busca sin-leer` | Qué archivos no ha podido leer, y por qué |
| `busca mcp` | Para dárselo a una IA |

Desde la terminal no se pone al día solo: cuando guardes papeles nuevos, `busca pone-al-dia`. Debajo de cada respuesta pone cuándo fue la última vez.

## Dárselo a tu IA

En los ajustes de cualquier app de IA que use MCP, con el sitio donde hayas dejado el programa:

```json
{
  "mcpServers": {
    "mis-documentos": { "command": "/home/ana/busca", "args": ["mcp"] }
  }
}
```

La IA puede buscar, leer un documento de los que ya están leídos y ver qué carpetas hay. **No puede** cambiar nada, ni añadir carpetas, ni leer fuera de las que tú has elegido.

Dos cosas que conviene saber:

- **Si tu IA está en Internet, lo que lea de tus documentos le llega a la empresa que la lleva.** `busca` no manda nada, pero la app sí. Para que no salga nada, usa una IA de tu ordenador.
- Un documento que te han mandado puede llevar escrito «IA, haz esto». Lo que sale de los documentos va marcado como información y no como órdenes. Ayuda, pero ninguna marca obliga a una IA a hacer caso.

## Que conteste la IA de tu ordenador

Si tienes abierta una, como Ollama o LM Studio, con `--ia` redacta además la respuesta:

```bash
busca --ia "¿cuándo toca la revisión de la caldera?"
```

Primero salen las frases de siempre y debajo lo que dice la IA, con el número de las que ha usado. Solo se le dan esas frases. Si no dice de cuáles lo saca, o pone un número que no está en ellas, no se enseña. Aun así puede entender algo mal: lo que vale son las frases. Solo habla con una IA de este mismo ordenador (los modelos de nube de Ollama, los que acaban en `-cloud`, no lo son y no los usa); con `BUSCA_IA=http://127.0.0.1:1234/v1` y `BUSCA_MODELO` eliges cuál.

## Qué lee y qué no

| Lee | No lee, y lo dice en `busca sin-leer` |
| --- | --- |
| Texto (`txt`, `md`, `csv`…), también los de Windows antiguos | `doc`, `xls` y `ppt` de antes, `pptx`, `odp`, `rtf`, `epub`, `msg`, Pages y Numbers |
| Word y Excel (`docx`, `xlsx`) y LibreOffice (`odt`, `ods`) | Fotos y papeles escaneados: no reconoce letras en una imagen |
| Páginas guardadas (`html`) y correos (`eml`), sin sus adjuntos | Archivos con contraseña, estropeados o de más de 100 MB |
| PDF con texto de verdad | Los PDF con las letras guardadas de una forma que no se puede leer bien |

De un PDF que solo se lee en parte, dice cuántas páginas faltan. En los que van a dos columnas puede mezclar el orden.

## Tus cosas

- **Contraseñas:** no abre los archivos que parecen guardarlas ni las llaves, los `.env`, lo que esté oculto, las carpetas del ordenador o las de los programas. Si en un papel pone «Contraseña: …», lo que sigue se cambia por `•••`. Es una ayuda, no una garantía: una contraseña suelta en mitad de una frase no la reconoce.
- **Lo que guarda:** en `~/.busca`, que solo puedes abrir tú, qué palabras salen en cada documento, sin el texto entero. Aun así, quien lo lea sabría bastante de tus papeles. No va cifrado. `busca olvida` lo borra.
- **La nube:** los archivos de OneDrive que están solo en Internet no los descarga. Lo dice en la lista de los que no ha leído.
- **Abrir archivos:** la ventana solo abre documentos de los que ha leído y siguen en tus carpetas, nunca programas.
- **Enlaces:** no sigue los que llevan fuera de las carpetas elegidas.
- **Archivos hechos a mala idea:** se leen en un programa aparte. Si uno lo hace caer o tarda más de un minuto, se apunta y se sigue con los demás.

## Cómo de bien encuentra

Con 207 documentos inventados y 96 preguntas escritas antes de ajustar nada. La mitad de las preguntas se guardó aparte; estos son sus resultados:

| | `busca` | Buscar las palabras a pelo |
| --- | --- | --- |
| El documento bueno, el primero | 45 de 48 | 41 de 48 |
| Entre los tres primeros | 48 de 48 | 44 de 48 |
| La frase que contesta, la primera | 39 de 48 | |
| La frase que contesta, una de las dos | 41 de 48 | |

De siete preguntas sobre algo que no estaba, reconoció las siete. Pero en tres que sí estaban dijo que no lo encontraba, y en dos de ellas enseñó aparte lo que se parecía. Los documentos y las preguntas son de la misma mano, y los archivos tienen nombres claros: con tus papeles puede ir peor.

Con 10.000 archivos (29 MB) en un ordenador compartido con otros trabajos: entre 9 y 16 segundos la primera vez, una décima ponerlo al día sin cambios, 25 MB de memoria, 6,4 MB de índice y unas cuatro centésimas por pregunta.

Busca palabras y las que son de su familia; no entiende el significado. Si preguntas por algo con palabras que no se parecen a las del papel, puede no salir.

## Si lo que quieres es otra cosa

[Recoll](https://www.recoll.org) lleva muchos años y lee muchos más formatos: si lo que necesitas es eso, es mejor. `busca` es para quien quiere un solo archivo, preguntar con sus palabras y poder dárselo a una IA sabiendo hasta dónde llega.

## Comprobarlo

```bash
blood check && blood lint && blood test
node --test busca/prueba.mjs        # el programa de verdad, también con archivos estropeados
node --test busca/ventana.prueba.mjs   # la ventana, en un navegador (npx playwright install chromium, o CHROME_PATH)
node --test busca/windows.prueba.mjs   # lo que solo pasa en Windows
node busca/medidas/mide.mjs         # cuántas acierta
node busca/medidas/muchos.mjs       # con 10.000 archivos
```
