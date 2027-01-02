<img src="extension/iconos/testarudo.svg" alt="" width="64">

# Testarudo

**Un ayudante que usa Internet por ti, en tu ordenador.** Te dice si un mensaje es una estafa, te avisa cuando baja un precio, repite lo que le enseñas una vez y encuentra lo que está roto en una web.

Es gratis, no hay que crear ninguna cuenta y funciona en Windows, Mac y Linux. Antes de comprar, enviar o borrar algo, siempre pregunta.

*[In English](README.en.md): Testarudo is a helper that uses the web for you, on your own computer.*

![La página de Testarudo: una caja donde escribir lo que necesitas y ejemplos de lo que se le puede pedir](fotos/casa.jpg)

## Empezar

### En Windows, con doble clic

1. Descarga el ZIP: arriba en esta página, botón verde **Code** y después **Download ZIP**.
2. Haz clic derecho en el ZIP, elige **Extraer todo** y entra en la carpeta que sale. Si lo abres sin extraerlo, no funciona.
3. Doble clic en **Instalar Testarudo**. Te cuenta lo que va a hacer y espera a que le digas que sí.

Quedan un icono en el escritorio y otro en el menú Inicio. Al abrirlo, su página sale en tu navegador, y ahí escribes lo que necesitas con tus palabras. No hacen falta permisos de administrador ni instalar nada antes: si te falta Node.js, que es lo que lo hace funcionar, lo descarga de su web oficial y lo guarda en la carpeta de Testarudo.

> [!NOTE]
> Es probable que Windows avise de que no conoce el programa. Es porque no lleva firma digital, que es de pago. El aviso no dice que sea malo ni que sea bueno: si has descargado el ZIP de esta página y quieres seguir, pulsa «Ejecutar», o «Más información» y «Ejecutar de todas formas» si la ventana es azul. Si no te fías, o si tu antivirus lo bloquea, no lo instales y no apagues ninguna protección.

- **Para cerrarlo:** cerrar la pestaña no basta. Pulsa «Cerrar Testarudo», abajo en su página.
- **Para ponerlo al día:** «Buscar una versión nueva», abajo en su página, o `testarudo actualiza`. Solo ofrece versiones que han pasado sus pruebas en GitHub, dice de dónde vienen y pregunta antes de cambiar nada. También vale descargar el ZIP otra vez y repetir los pasos. Tus datos y tus guías siguen ahí.
- **Para quitarlo:** Configuración > Aplicaciones > Testarudo. Lo tuyo no se borra, y te dice en qué carpetas queda.

### Desde la terminal, en Windows, Mac o Linux

1. Instala [Node.js](https://nodejs.org), versión 22 o más nueva. Es el programa que lo hace funcionar.
2. Abre una terminal. En Windows: tecla de Windows, escribe `cmd` y pulsa Intro.
3. Pega esto y pulsa Intro:

   ```sh
   npx -y github:HugoCanas/testarudo#mejoras
   ```

Se abre su página en tu navegador.

> [!NOTE]
> La primera vez tarda más, porque se descarga. Usa el Chrome o el Edge que ya tengas. Habla español o inglés, según tu ordenador; para elegirlo, añade `--idioma=es`.

## Qué puede hacer por ti

| Quieres… | Escríbele, por ejemplo |
|---|---|
| Saber si un mensaje o una tienda son un engaño | ¿Me fío de este mensaje? Su paquete está retenido… |
| Saber algo, o el precio más barato | ¿Cuánto cuestan 32 GB de RAM? |
| Que te avise cuando pase algo en una web | Avísame cuando tienda.com/zapatillas baje de 50 € |
| Que haga algo cada cierto tiempo * | Cada mañana a las 8 mira mi-periodico.com y hazme un resumen |
| Que haga algo en un programa de Windows * | Abre el Bloc de notas y escribe la lista de la compra |
| Una guía con fotos para enseñar a alguien | Hazme una guía de cómo se pide cita en mi-salud.es |
| Que repita lo que ya le has enseñado | Descarga la factura |
| Saber qué está roto en una web | Mira qué está roto en mi-web.com |

\* Esto necesita una IA en tu ordenador. [Mira cómo se pone](#la-ia-si-la-quieres).

### ¿Me fío?

Pega un mensaje raro y te dice si es un engaño, por qué, y qué hacer. Si lleva un enlace, lo abre por ti en un navegador aparte y vacío, sin tus cuentas ni tus datos. También vale una foto o una captura del mensaje, si la IA de tu ordenador ve fotos.

![El resultado de un mensaje que pedía la tarjeta: «No te fíes», y debajo qué hacer paso a paso](fotos/mefio.jpg)

> [!IMPORTANT]
> No lo reconoce todo. «No veo nada raro» no quiere decir que sea de fiar. En España, el 017 de INCIBE ayuda gratis con estas dudas.

### Programas de Windows

Una IA puede usar por ti los programas de tu ordenador: el Bloc de notas, Word o el del trabajo. Mueve el ratón y el teclado de verdad. Si mueves tú el ratón, para.

Antes de guardar, enviar, borrar o cerrar algo, te enseña una foto y te pregunta. Tampoco mira un programa que no has nombrado sin pedirte permiso. Nunca toca la terminal, los ajustes de Windows, los gestores de contraseñas, los navegadores ni los juegos en línea.

### Enséñaselo una vez

Haces algo tú, en una web o en un programa de Windows, y sale la guía con los pasos y las fotos, en una página y en PDF. Si era en una web, después puede repetirlo por ti con otros datos.

### Lo que está roto en una web

La abre en un ordenador y en un móvil, y en un minuto te enseña cada fallo con su foto y cómo se arregla. No necesita ninguna IA.

![Tres fallos de una web de ejemplo: una foto que no se ve, un texto que pone «undefined km» y una tabla que no cabe en un móvil](fotos/vistazo.jpg)

## Desde la terminal

Con Node.js instalado, escribe siempre `npx -y github:HugoCanas/testarudo#mejoras` y detrás una de estas:

| Orden | Qué hace |
|---|---|
| `mira mi-web.com` | Busca lo que está roto |
| `mefio "MENSAJE O WEB"` | Dice si es un engaño |
| `avisa "CUANDO…"` | Te avisa cuando pase. Con `--siempre`, también si Testarudo está cerrado |
| `cada "mañana a las 8…"` | Hace algo solo cada cierto tiempo |
| `enseña mi-web.com` | Aprende algo viéndotelo hacer y saca la guía |
| `haz` | Repite lo que le enseñaste |
| `vigila GUÍA` | Comprueba que lo que le enseñaste sigue funcionando |
| `movil` | Conecta tu móvil: te llegan los avisos y contestas desde ellos |
| `extension` | Lo pone en Chrome, Edge o Brave: con un botón sabes si fiarte de la página que tienes abierta |
| `ayuda` | Las enseña todas |

## La IA, si la quieres

Para entender cualquier frase, resumir y hacer rutinas hace falta una IA en tu ordenador. Vale cualquiera de [Ollama](https://ollama.com) o [LM Studio](https://lmstudio.ai), que son gratis. Con esta orden mira cuáles tienes y elige la que mejor le va:

```sh
npx -y github:HugoCanas/testarudo#mejoras ia
```

### Con la IA que ya usas

Claude Code, Cursor, VS Code y otras pueden usar Testarudo como herramienta. En Claude Code:

```sh
claude mcp add testarudo -- npx -y github:HugoCanas/testarudo#mejoras mcp
```

En las que se configuran con un archivo, suele ser así:

```json
{
  "mcpServers": {
    "testarudo": { "command": "npx", "args": ["-y", "github:HugoCanas/testarudo#mejoras", "mcp"] }
  }
}
```

## Tus datos

Lo que haces se queda en tu ordenador. Algo sale solo en estos casos:

- **Las webs que le pides abrir** reciben la visita, como si las abrieras tú. Abrir el enlace de un mensaje puede decirle a quien lo mandó que alguien lo ha abierto.
- **Si preguntas algo que hay que buscar**, las palabras de la búsqueda van a DuckDuckGo y a Wikipedia, sin nada sobre ti, y se abren las páginas que salgan. Si una no deja entrar a los programas, no se insiste: te lo dice y te da el enlace.
- **En «¿Me fío?»** se pregunta al registro oficial de direcciones desde cuándo existe esa web. Solo se envía su nombre.
- **Si conectas el móvil**, los avisos pasan por [ntfy](https://ntfy.sh). El nombre de tu canal es la llave: no se lo des a nadie. También puedes usar tu propio servidor.
- **Si lo usas desde otra IA**, esa IA ve lo que Testarudo le cuenta.

Tus datos guardados, como el nombre o el correo, no se le enseñan a ninguna IA.

## Para quien programa

- [AGENTS.md](AGENTS.md): cómo está hecho y cómo se prueban los cambios.
- [LEEME.md](LEEME.md): las herramientas para trabajos de clase, como el manual, la memoria, la defensa y los exámenes.

## Licencia

[MIT](LICENSE): puedes usarlo, cambiarlo y compartirlo, también para ganar dinero, si mantienes el aviso con el nombre del autor. Se ofrece tal cual, sin garantía.

No todo es de este proyecto: `extension/axe.js` es [axe-core](https://github.com/dequelabs/axe-core), con licencia MPL 2.0, y las habilidades de `.claude/skills/` tienen [las suyas](.claude/skills/LICENCIAS.md).
