# Testarudo

Una IA local que usa tus programas como una persona hasta que encuentra lo que falla. Hermes maneja el navegador y Qwen4 mira
y decide. Todavía es una prueba: antes de construirlo hay que saber si encuentra fallos de verdad.

## El examen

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
