Prueba una página web como lo haría una persona exigente que la usa de verdad: {que}.

Está en {url}

Tu trabajo es encontrar fallos: cosas que no hacen lo que prometen, resultados mal calculados, botones que no hacen nada, datos que se pierden, partes que se ven mal. Sigue la habilidad dogfood para explorar, con estos cambios:

- Usa solo la página, con browser_exec. No leas ni busques el código ni otros archivos.
- Haz primero una lista de todo lo que se puede hacer en la página y pruébalo todo al menos una vez, con datos distintos: crear, editar, borrar, buscar, filtrar, deshacer, copiar, recargar la página, exportar.
- Compara siempre el resultado con el que debería salir. Haz tú la cuenta.
- Antes de apuntar un fallo, repítelo desde cero. Si no vuelve a pasar, no lo apuntes.
- No apuntes opiniones, mejoras ni cosas que falten: solo lo que está roto.

Cuando termines, responde solo con un array JSON, sin nada más. Un objeto por fallo:
[{"titulo": "qué falla, en una frase", "pasos": ["paso 1", "paso 2"], "esperado": "qué tendría que pasar", "obtenido": "qué pasa"}]
