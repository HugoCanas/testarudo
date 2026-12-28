# Los pasos de `testarudo usa`

Cada paso va entre comillas: `"acción:control=valor"`. El control se llama como sale en la pantalla: `Guardar`, o `button "Guardar"` si hay varias cosas con ese nombre. Si hay varios iguales, con número: `Quitar #2`.

| Paso | Qué hace |
|---|---|
| `pulsa:Guardar` | Un clic. También `doble:` (dos clics), `menu:` (clic derecho) y `pasa:` (dejar el ratón encima) |
| `escribe:Nombre=Ana` | Cambia lo que pone en una caja. Las fechas, así: `escribe:Día=2027-03-15` |
| `elige:País=España` | Elige en una lista |
| `teclea:hola` | Escribe donde esté el cursor |
| `tecla:Enter` | Una tecla o varias: `tecla:Ctrl+Z`, `tecla:ArrowDown`, `tecla:Tab` |
| `sube:Foto=./foto.jpg` | Sube un archivo |
| `arrastra:Tarjeta=Hecho` | Arrastra hasta otro control, o una distancia: `arrastra:Tarjeta=+200,-50` |
| `recarga`, `atras` | Vuelve a cargar la página, o vuelve a la de antes |
| `espera:2` | Espera dos segundos |
| `ventana:390x800` | Cambia el tamaño de la ventana, para verla como en un móvil |
| `rueda:abajo` | Baja por la página |
| `conexion:cortada` | La deja sin Internet. `conexion:normal` se la devuelve |
| `reloj:+2 días` | Adelanta el reloj, para lo que depende de la fecha |
| `ubicacion:43.263,-2.935` | Dónde está la persona. `ubicacion:denegada` si no da permiso |
| `lee:Total` | Enseña cómo está una cosa y cuánto mide |

También valen en JSON, en la orden, en un archivo o por la entrada (`-`). Es más cómodo si hay comillas:

```sh
testarudo usa WEB pasos.json
echo '[{ "accion": "pulsa", "en": "Guardar" }]' | testarudo usa WEB -
```

Opciones: `--foto=pantalla.jpg` guarda cómo queda al final, `--guia="Título"` hace la guía de esos pasos y `--fallo="Qué falla"` lo demuestra con un vídeo.
