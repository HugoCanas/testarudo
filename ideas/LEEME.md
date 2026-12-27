# Ideas probadas en pequeño

Pruebas del 27 de diciembre de 2026. Funcionan, pero **no están metidas en el proyecto**: son para decidir cuáles merecen la pena. Se lanzan desde la carpeta de Testarudo, con `npm install` hecho.

| Carpeta | Qué demuestra | Cómo se prueba | Qué salió |
|---|---|---|---|
| `ensenaselo` | Haces algo una vez en una web y salen la guía con fotos y un vigilante. Sin IA | `node ideas/ensenaselo/prueba.mjs` | 5 pasos apuntados, la guía en 13 segundos, y avisa las dos veces que se estropea la web |
| `cualquier-ia` | Una IA que no es Hermes usa Testarudo, sin cambiar nada | `npm install --no-save @modelcontextprotocol/sdk` y `node ideas/cualquier-ia/prueba.mjs` | Se conecta, pulsa un botón roto y recibe el error y una foto |
| `estudiantes/java` | Usa programas de Java, en la consola y con ventanas, y dice en qué línea se rompen | Los `javac` de abajo, y `node prueba.mjs consola` o `node ventana.mjs` | 229 usos en 7 segundos y seis maneras de romperlo |
| `estudiantes/java/rayos` | La película de un programa: lo que vale cada variable, línea a línea | `java -cp clases Rayos consola/out Main "1,Ana,2,7,8,1,Luis,3,4,9,6,3,0" pasos.json`, con barras `\|` en vez de comas | 134 pasos en menos de un segundo |
| `estudiantes/sql` | Busca los datos con los que tu consulta y la buena no dan lo mismo | `pip install duckdb sqlglot` y `python profe.py` | 7 errores típicos, encontrados con 10 bases de datos o menos cada uno. No entiende el `(+)` de Oracle |

Para Java, desde `ideas/estudiantes/java`:

    javac -d clases manos/Manos.java
    javac -g -d clases rayos/Rayos.java
    javac -g -d consola/out consola/src/Main.java consola/src/Alumno.java
    javac -g -d ventana/out ventana/src/Agenda.java

## Lo que le falta a cada una

- **ensenaselo**: abrir una ventana de verdad para que la use una persona (ahora quien pulsa es un programa que solo mueve el ratón y teclea); no guardar contraseñas ni en los pasos ni en las fotos; que el vigilante se pare antes de comprar o enviar algo; repetirlo cada día.
- **cualquier-ia**: que arranque sola (`npx testarudo mcp`), con sus instrucciones para cada IA, y que se pueda elegir la web en vez de darla hecha.
- **estudiantes**: es un paquete aparte. El proyecto va ahora para todo el mundo.
