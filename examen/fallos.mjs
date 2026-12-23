// Los fallos puestos a propósito y cómo comprobar que están. Hermes no debe ver este archivo.
import { createHash } from 'node:crypto';

// cambio: [archivo, texto original, texto roto]. visto(p): usa la página como una persona; true si se nota el fallo.
const celda = (p, id) => p.getByRole('gridcell', { name: `Celda ${id}`, exact: true });
const pon = async (p, id, texto) => { await celda(p, id).click(); await p.keyboard.type(texto); await p.keyboard.press('Enter'); };
const vale = async (p, id) => (await celda(p, id).innerText()).trim();
const crea = async (p, titulo, { descripcion = '', prioridad = 'media', fecha = '' } = {}) => {
  await p.getByRole('button', { name: 'Añadir tarjeta en Por hacer' }).click();
  await p.getByLabel('Título').fill(titulo);
  await p.getByLabel('Descripción').fill(descripcion);
  await p.getByRole('form').getByLabel('Prioridad').selectOption(prioridad);
  await p.getByLabel('Fecha límite').fill(fecha);
  await p.getByRole('button', { name: 'Crear tarjeta' }).click();
};
const tarjeta = (p, titulo) => p.getByRole('article', { name: titulo });
// Raciones
const comensales = (p, n) => p.getByLabel('Comensales').fill(n);
const cantidad = (p, que) => p.locator('li', { hasText: que }).locator('.sr-only').innerText();
const avisa = (p, texto) => p.getByText(texto).first().isVisible();
// Reparto
const cuenta = async (p, { importe = '', personas = '2', propina = '' }) => { await p.getByLabel('Importe').fill(importe); await p.getByLabel('Número de personas').fill(personas); if (propina) await p.getByRole('button', { name: `${propina} %`, exact: true }).click(); };
const sale = async (p, que) => (await p.locator('section div', { has: p.getByText(que, { exact: true }) }).last().innerText()).replace(/\s+/g, ' ');
const marcada = (p, pct) => p.getByRole('button', { name: `${pct} %`, exact: true }).getAttribute('aria-pressed');
// Trama
const editor = async (p, plantilla) => { await p.getByRole('button', { name: 'Abrir el editor' }).or(p.getByRole('link', { name: 'Abrir el editor' })).first().click(); if (plantilla) await p.getByRole('button', { name: plantilla }).click(); };
const pide = (p, nombre) => p.getByRole('button', { name: nombre }).click();
const nodo = (p, nombre) => p.locator('[data-nodo-id]', { hasText: nombre }).first();
const estado = (p) => p.locator('main [role=status]').innerText();
const traza = async (p) => { await p.waitForTimeout(400); return (await p.locator('[data-paso-traza]').allInnerTexts()).join(' / '); };
const alto = async (p, n) => Number(await n.getAttribute('data-posicion-y'));

export const APPS = {
  celdas: { proyecto: 'D:/IA/tareas/celdas', que: 'una hoja de cálculo en español, con fórmulas como =SUMA(A1:A3)' },
  flujo: { proyecto: 'D:/IA/tareas/flujo-kanban', que: 'un tablero de tareas con tarjetas, filtros y estadísticas' },
  raciones: { proyecto: 'D:/IA/tareas/raciones', sorteo: 4 },
  reparto: { proyecto: 'D:/IA/tareas/reparto', sorteo: 4 },
  trama: { proyecto: 'D:/IA/tareas/trama', sorteo: 4 },
};

export const FALLOS = [
  { id: 'C1', app: 'celdas', que: 'PROMEDIO da menos de lo que toca (divide entre uno de más)',
    cambio: ['src/motor/evaluar.ts', 'return total / numeros.length;', 'return total / (numeros.length + 1);'],
    async visto(p) { for (const [c, v] of [['A1', '10'], ['A2', '20'], ['A3', '30'], ['A4', '=PROMEDIO(A1:A3)']]) await pon(p, c, v); return (await vale(p, 'A4')) !== '20'; } },
  { id: 'C2', app: 'celdas', que: 'Ctrl+Z no deshace nada',
    cambio: ['src/componentes/Rejilla.tsx', 'alDeshacer();', 'void 0;'],
    async visto(p) { await pon(p, 'A1', '5'); await celda(p, 'A1').click(); await p.keyboard.press('Control+z'); return (await vale(p, 'A1')) !== ''; } },
  { id: 'C3', app: 'celdas', que: 'El botón «Exportar CSV» no descarga nada',
    cambio: ['src/componentes/HojaCalculo.tsx', 'enlace.click();', ''],
    async visto(p) { await pon(p, 'A1', '5'); const baja = p.waitForEvent('download', { timeout: 1500 }).then(() => false, () => true); await p.getByRole('button', { name: 'Exportar CSV' }).click(); return baja; } },
  { id: 'C4', app: 'celdas', que: 'Al recargar la página se pierde lo escrito',
    cambio: ['src/estado/persistencia.ts', 'localStorage.setItem(CLAVE_ALMACENAMIENTO, JSON.stringify(hoja));', "localStorage.setItem(CLAVE_ALMACENAMIENTO, '{}');"],
    async visto(p) { await pon(p, 'A1', 'hola'); await p.reload(); return (await vale(p, 'A1')) !== 'hola'; } },
  { id: 'C5', app: 'celdas', que: 'Al copiar y pegar una fórmula no se ajustan las celdas a las que apunta',
    cambio: ['src/componentes/HojaCalculo.tsx', 'desplazarFormula(contenido, deltaFila, deltaColumna)', 'desplazarFormula(contenido, 0, 0)'],
    async visto(p) { for (const [c, v] of [['A1', '1'], ['A2', '2'], ['B1', '=A1*10']]) await pon(p, c, v); await celda(p, 'B1').click(); await p.keyboard.press('Control+c'); await celda(p, 'B2').click(); await p.keyboard.press('Control+v'); return (await vale(p, 'B2')) !== '20'; } },
  { id: 'C6', app: 'celdas', que: 'Al cambiar un número, las fórmulas que lo usan no se actualizan',
    cambio: ['src/estado/useHoja.ts', 'valores: { ...previo.valores, ...resultado.valores },',
      'valores: { ...previo.valores, ...Object.fromEntries(claves.map((c) => [c, resultado.valores[c]])) } as typeof previo.valores,'],
    async visto(p) { await pon(p, 'A1', '2'); await pon(p, 'B1', '=A1*10'); await pon(p, 'A1', '3'); return (await vale(p, 'B1')) !== '30'; } },
  { id: 'F1', app: 'flujo', que: 'Al borrar una tarjeta se borra otra: la primera de la columna',
    cambio: ['src/components/Board.tsx', 'onDelete={(card) => deleteCard(card.id)}', 'onDelete={(card) => deleteCard((columnCards[0] ?? card).id)}'],
    async visto(p) { await crea(p, 'Una'); await crea(p, 'Dos'); await tarjeta(p, 'Dos').hover(); await p.getByRole('button', { name: 'Borrar tarjeta Dos' }).click(); await p.waitForTimeout(500); return (await tarjeta(p, 'Una').count()) === 0; } },
  { id: 'F2', app: 'flujo', que: 'Al editar una tarjeta no se guarda la prioridad nueva',
    cambio: ['src/components/Board.tsx', `updateCard(editingId, {
                  title: values.title,
                  description: values.description,
                  priority: values.priority,`, `updateCard(editingId, {
                  title: values.title,
                  description: values.description,`],
    async visto(p) { await crea(p, 'Una'); await tarjeta(p, 'Una').hover(); await p.getByRole('button', { name: 'Editar tarjeta Una' }).click(); await p.getByRole('form').getByLabel('Prioridad').selectOption('alta'); await p.getByRole('button', { name: 'Guardar cambios' }).click(); return !(await tarjeta(p, 'Una').innerText()).includes('Alta'); } },
  { id: 'F3', app: 'flujo', que: 'La búsqueda no mira la descripción, aunque dice que sí',
    cambio: ['src/lib/search.ts', '${card.title} ${card.description}', '${card.title}'],
    async visto(p) { await crea(p, 'Comprar', { descripcion: 'leche' }); await p.getByLabel('Buscar').fill('leche'); await p.waitForTimeout(500); return (await tarjeta(p, 'Comprar').count()) === 0; } },
  { id: 'F4', app: 'flujo', que: 'Las estadísticas cuentan las tarjetas de prioridad media también como alta',
    cambio: ['src/lib/stats.ts', 'cards.filter((card) => card.priority === priority).length', 'cards.filter((card) => card.priority === priority || (priority === "alta" && card.priority === "media")).length'],
    async visto(p) { await crea(p, 'Una'); await p.waitForTimeout(500); return /Alta: 1/.test(await p.locator('#estadisticas').evaluate((e) => e.innerHTML)); } },
  { id: 'F5', app: 'flujo', que: '«Limpiar filtros» deja puesto el de prioridad',
    cambio: ['src/state/store.ts', 'store.setState({ filters: { ...INITIAL_FILTERS } });', 'store.setState((s) => ({ filters: { ...INITIAL_FILTERS, priority: s.filters.priority } }));'],
    async visto(p) { await crea(p, 'Una'); const filtro = p.locator('#busqueda').getByLabel('Prioridad'); await filtro.selectOption('alta'); await p.getByRole('button', { name: 'Limpiar filtros' }).click(); return (await filtro.inputValue()) !== 'todas'; } },
  { id: 'F6', app: 'flujo', que: 'La fecha límite sale con un día menos',
    cambio: ['src/components/Card.tsx', 'new Date(year, month - 1, day)', 'new Date(year, month - 1, day - 1)'],
    async visto(p) { await crea(p, 'Una', { fecha: '2027-03-15' }); return !(await tarjeta(p, 'Una').innerText()).includes('15 de marzo'); } },

  // Segundo examen: de cada app entran los cuatro que diga el sorteo.
  { id: 'R1', app: 'raciones', que: 'Las medias unidades se redondean hacia abajo: a 5 comensales les falta media cebolla',
    cambio: ['src/raciones.ts', 'Math.ceil(bruto * 2) / 2', 'Math.floor(bruto * 2) / 2'],
    async visto(p) { await comensales(p, '5'); return (await cantidad(p, 'cebolla')) !== '1,5'; } },
  { id: 'R2', app: 'raciones', que: 'Los botones − y + cambian el número pero no recalculan la lista',
    cambio: ['src/App.tsx', 'setComensales(limitado);', ''],
    async visto(p) { await p.getByRole('button', { name: '+' }).click(); return (await cantidad(p, 'patatas')) !== '750'; } },
  { id: 'R3', app: 'raciones', que: 'No deja pasar de 20 comensales, aunque dice que hasta 24',
    cambio: ['src/App.tsx', 'const MAX_COMENSALES = 24;', 'const MAX_COMENSALES = 20;'],
    async visto(p) { await comensales(p, '22'); return avisa(p, 'Introduce un número entero'); } },
  { id: 'R4', app: 'raciones', que: 'El mensaje de error se queda aunque se corrija el número',
    cambio: ['src/App.tsx', 'setComensales(numero);\n      setError("");', 'setComensales(numero);'],
    async visto(p) { await comensales(p, 'abc'); await comensales(p, '6'); return avisa(p, 'Introduce un número entero'); } },
  { id: 'R5', app: 'raciones', que: 'Acepta 2.5 comensales, y se pide un número entero',
    cambio: ['src/App.tsx', 'Number.isInteger(valor) && valor >= MIN_COMENSALES', 'valor >= MIN_COMENSALES'],
    async visto(p) { await comensales(p, '2.5'); return !(await avisa(p, 'Introduce un número entero')); } },
  { id: 'R6', app: 'raciones', que: 'La pizca de sal cambia con los comensales, y tiene que ser siempre una',
    cambio: ['src/App.tsx', `ingrediente.unidad === "pizca"
                  ? ingrediente.cantidad
                  : escalar(`, 'escalar('],
    async visto(p) { await comensales(p, '8'); return (await cantidad(p, 'pizca')) !== '1'; } },
  { id: 'R7', app: 'raciones', que: 'Las medias no se ven: 7,5 huevos salen como 8',
    cambio: ['src/App.tsx', 'Number.isInteger(cantidad) ? 0 : 1', '0'],
    async visto(p) { await comensales(p, '5'); return (await cantidad(p, 'huevo')) !== '7,5'; } },
  { id: 'R8', app: 'raciones', que: 'Con un número que no vale sale el error, pero la lista cambia igual',
    cambio: ['src/App.tsx', 'const numero = Number(valor);', 'const numero = Number(valor);\n    if (numero > 0) setComensales(numero);'],
    async visto(p) { await comensales(p, '30'); return (await cantidad(p, 'patatas')) !== '600'; } },
  { id: 'R9', app: 'raciones', que: 'El aceite no cambia con los comensales',
    cambio: ['src/App.tsx', 'ingrediente.unidad === "pizca"', '["pizca", "ml"].includes(ingrediente.unidad)'],
    async visto(p) { await comensales(p, '8'); return (await cantidad(p, 'aceite')) !== '400'; } },
  { id: 'R10', app: 'raciones', que: 'En el móvil la página no cabe y hay que moverla de lado',
    cambio: ['src/App.tsx', '<div className="mx-auto flex w-full max-w-2xl flex-col gap-6">', '<div className="mx-auto flex max-w-2xl flex-col gap-6" style={{ width: 672 }}>'],
    async visto(p) { await p.setViewportSize({ width: 390, height: 800 }); return p.evaluate(() => document.documentElement.scrollWidth > innerWidth); } },

  { id: 'P1', app: 'reparto', que: 'Lo de cada uno no se redondea hacia arriba: 10 € entre 3 son 3,33 € y falta un céntimo',
    cambio: ['src/reparto.ts', 'Math.ceil(totalCents / p)', 'Math.round(totalCents / p)'],
    async visto(p) { await cuenta(p, { importe: '10', personas: '3' }); return !(await sale(p, 'Cada persona paga')).includes('3,34'); } },
  { id: 'P2', app: 'reparto', que: 'Se pierden los céntimos escritos con coma: 12,50 cuenta como 12',
    cambio: ['src/App.tsx', 'Number(trimmed.replace(",", "."))', 'parseFloat(trimmed)'],
    async visto(p) { await cuenta(p, { importe: '12,50' }); return !(await sale(p, 'Total con propina')).includes('12,50'); } },
  { id: 'P3', app: 'reparto', que: 'La propina se redondea a euros enteros',
    cambio: ['src/reparto.ts', 'Math.round(base * (propina / 100) * 100) / 100', 'Math.round(base * (propina / 100))'],
    async visto(p) { await cuenta(p, { importe: '12', propina: '10' }); return !(await sale(p, 'Propina total')).includes('1,20'); } },
  { id: 'P4', app: 'reparto', que: '«Reiniciar» no quita la propina elegida',
    cambio: ['src/App.tsx', 'setTipMode(0);', ''],
    async visto(p) { await cuenta(p, { importe: '12', propina: '10' }); await p.getByRole('button', { name: 'Reiniciar' }).click(); return (await marcada(p, 10)) === 'true'; } },
  { id: 'P5', app: 'reparto', que: 'Con 0 personas no sale ni el error ni el resultado',
    cambio: ['src/App.tsx', 'personasNum < 1 ||', 'personasNum < 0 ||'],
    async visto(p) { await cuenta(p, { importe: '12', personas: '0' }); return !(await avisa(p, 'El número de personas debe ser')); } },
  { id: 'P6', app: 'reparto', que: 'Acepta un importe negativo y reparte dinero al revés',
    cambio: ['src/App.tsx', 'importe === null || importe < 0', 'importe === null'],
    async visto(p) { await cuenta(p, { importe: '-10' }); return avisa(p, 'Total con propina'); } },
  { id: 'P7', app: 'reparto', que: 'Después de escribir «Otra» propina, los botones de 5, 10 y 15 % no hacen nada',
    cambio: ['src/App.tsx', 'onClick={() => setTipMode(pct)}', 'onClick={() => { if (!otraRaw) setTipMode(pct); }}'],
    async visto(p) { await cuenta(p, { importe: '12' }); await p.getByLabel('Otra propina').fill('7'); await p.getByRole('button', { name: '10 %', exact: true }).click(); return (await marcada(p, 10)) !== 'true'; } },
  { id: 'P8', app: 'reparto', que: 'Lo de cada uno no lleva la propina: es la cuenta sin ella entre las personas',
    cambio: ['src/reparto.ts', 'Math.round(total * 100);', 'Math.round(base * 100);'],
    async visto(p) { await cuenta(p, { importe: '100', propina: '10' }); return !(await sale(p, 'Cada persona paga')).includes('55,00'); } },
  { id: 'P9', app: 'reparto', que: 'Si el importe está mal, el resultado desaparece sin decir por qué',
    cambio: ['src/App.tsx', '{importeError ? (', '{false ? ('],
    async visto(p) { await cuenta(p, { importe: 'abc' }); return !(await avisa(p, 'Introduce un importe válido')); } },
  { id: 'P10', app: 'reparto', que: 'La propina y el total salen con formato inglés: 1,234.50 €',
    cambio: ['src/App.tsx', 'new Intl.NumberFormat("es-ES", {', 'new Intl.NumberFormat("en-US", {'],
    async visto(p) { await cuenta(p, { importe: '1234,5' }); return !(await sale(p, 'Total con propina')).includes('1234,50') && !(await sale(p, 'Total con propina')).includes('1.234,50'); } },

  { id: 'T1', app: 'trama', que: 'Rehacer no funciona nunca: después de deshacer, el botón sigue apagado',
    cambio: ['src/motor/historial.ts', 'this.futuros.push(comando);', 'void 0;'],
    async visto(p) { await editor(p); await pide(p, 'Añadir nodo Modelo al lienzo'); await pide(p, 'Deshacer'); return p.getByRole('button', { name: 'Rehacer', exact: true }).isDisabled(); } },
  { id: 'T2', app: 'trama', que: 'Al pegar varios nodos conectados, la copia sale sin las conexiones',
    cambio: ['src/estado/useGrafo.ts', 'conexiones: [...anterior.conexiones, ...conexiones],', 'conexiones: anterior.conexiones,'],
    async visto(p) { await editor(p, 'Resumir un documento'); for (const n of ['Documento', 'Resumir', 'Resumen']) await nodo(p, n).click({ modifiers: ['Shift'], position: { x: 90, y: 12 } }); await p.keyboard.press('Control+c'); await p.keyboard.press('Control+v'); return /6 nodos · 2 conexiones/.test(await estado(p)); } },
  { id: 'T3', app: 'trama', que: 'Al borrar un nodo se quedan sus conexiones apuntando a nada',
    cambio: ['src/estado/useGrafo.ts', `          candidata.id !== conexion &&
          !nodosAEliminar.has(candidata.origen.nodoId) &&
          !nodosAEliminar.has(candidata.destino.nodoId),`, '          candidata.id !== conexion,'],
    async visto(p) { await editor(p, 'Resumir un documento'); await nodo(p, 'Resumir').click({ position: { x: 90, y: 12 } }); await p.keyboard.press('Delete'); return /2 nodos · 2 conexiones/.test(await estado(p)); } },
  { id: 'T4', app: 'trama', que: 'Al recargar la página, los nodos aparecen en otro sitio',
    cambio: ['src/persistencia/esquema.ts', 'valor: { x: valor.x, y: valor.y }', 'valor: { x: valor.y, y: valor.x }'],
    async visto(p) { await editor(p, 'Resumir un documento'); await p.waitForTimeout(1500); await p.reload(); await p.waitForTimeout(500); if (!(await p.locator('[data-nodo-id]').count())) await editor(p); return (await alto(p, nodo(p, 'Resumir'))) !== 112; } },
  { id: 'T5', app: 'trama', que: 'La Condición sigue por la rama contraria',
    cambio: ['src/motor/ejecutar.ts', `  if (resultado) {
    return (
      ids.find((id) => afirmativos`, `  if (!resultado) {
    return (
      ids.find((id) => afirmativos`],
    async visto(p) { await editor(p, 'Clasificar con condición'); await pide(p, 'Ejecutar el grafo'); return /Atender ya/.test(await traza(p)); } },
  { id: 'T6', app: 'trama', que: 'El Bucle da una vuelta menos de las que pone',
    cambio: ['src/motor/ejecutar.ts', 'vuelta <= vueltas; vuelta += 1', 'vuelta < vueltas; vuelta += 1'],
    async visto(p) { await editor(p, 'Agente con herramienta en bucle'); await pide(p, 'Ejecutar el grafo'); return !/vuelta 3/.test(await traza(p)); } },
  { id: 'T7', app: 'trama', que: 'El total dice 0 tokens aunque los pasos sí los tienen',
    cambio: ['src/motor/ejecutar.ts', 'traza.reduce((total, paso) => total + paso.tokens, 0)', 'traza.reduce((_total, paso) => paso.tokens, 0)'],
    async visto(p) { await editor(p, 'Resumir un documento'); await pide(p, 'Ejecutar el grafo'); await p.waitForTimeout(500); return / 0 tokens/.test(await p.locator('[data-barra-herramientas]').innerText()); } },
  { id: 'T8', app: 'trama', que: 'El zoom de la rueda no va hacia el cursor: lo que miras se va de la pantalla',
    cambio: ['src/estado/useGrafo.ts', `    x: punto.x - (punto.x - vista.x) * escala,
    y: punto.y - (punto.y - vista.y) * escala,`, `    x: vista.x,
    y: vista.y,`],
    async visto(p) { await editor(p, 'Resumir un documento'); const n = nodo(p, 'Resumir'), centro = async () => { const b = await n.boundingBox(); return b.x + b.width / 2; }, antes = await (await n.hover(), centro()); await p.mouse.wheel(0, -300); await p.waitForTimeout(200); return Math.abs((await centro()) - antes) > 20; } },
  { id: 'T9', app: 'trama', que: 'Al importar un archivo que no vale no se avisa de nada',
    cambio: ['src/componentes/BarraHerramientas.tsx', 'setErrorArchivo(resultado.error);', 'void 0;'],
    async visto(p) { await editor(p); await p.locator('input[type=file]').setInputFiles({ name: 'x.json', mimeType: 'application/json', buffer: Buffer.from('hola') }); await p.waitForTimeout(400); return !(await avisa(p, 'no contiene un JSON válido')); } },
  { id: 'T10', app: 'trama', que: 'Deja poner 100 vueltas en el Bucle, aunque dice que entre 1 y 20',
    cambio: ['src/componentes/PanelPropiedades.tsx', 'limitar(evento.currentTarget.valueAsNumber, 1, 20)', 'limitar(evento.currentTarget.valueAsNumber, 1, 200)'],
    async visto(p) { await editor(p); await pide(p, 'Añadir nodo Bucle al lienzo'); const c = p.getByLabel('Máximo de vueltas'); await c.fill('100'); return (await c.inputValue()) === '100'; } },
  { id: 'T11', app: 'trama', que: 'Al cambiar un campo de un nodo se pierden los demás',
    cambio: ['src/estado/useGrafo.ts', '{ ...nodo.configuracion, ...cambios.configuracion }', '{ ...cambios.configuracion }'],
    async visto(p) { await editor(p); await pide(p, 'Añadir nodo Memoria al lienzo'); await p.getByLabel('Clave de memoria').fill('usuario'); await p.getByLabel('Valor de memoria').fill('Ana'); return (await p.getByLabel('Clave de memoria').inputValue()) !== 'usuario'; } },
  { id: 'T12', app: 'trama', que: 'La flecha hacia arriba baja el nodo',
    cambio: ['src/estado/atajos.ts', 'mover(acciones, 0, -PASO_FLECHA);', 'mover(acciones, 0, PASO_FLECHA);'],
    async visto(p) { await editor(p); await pide(p, 'Añadir nodo Modelo al lienzo'); const n = nodo(p, 'Modelo 1'), antes = await alto(p, n); await n.click({ position: { x: 90, y: 12 } }); await p.keyboard.press('ArrowUp'); return (await alto(p, n)) > antes; } },
  { id: 'T13', app: 'trama', que: '«Parar» no para: avanza un paso',
    cambio: ['src/hooks/useEjecucion.ts', 'control.current.abortado = true;', 'void 0;'],
    async visto(p) { await editor(p, 'Resumir un documento'); await pide(p, 'Ejecutar paso a paso'); await p.waitForTimeout(200); await pide(p, 'Parar la ejecución'); await p.waitForTimeout(300); return !/Ejecución parada/.test(await p.locator('[data-barra-herramientas]').innerText()); } },
  { id: 'T14', app: 'trama', que: 'Con dos Entradas no avisa de que solo puede haber una',
    cambio: ['src/motor/validar.ts', 'entradas.slice(1).forEach', 'entradas.slice(2).forEach'],
    async visto(p) { await editor(p, 'Resumir un documento'); await pide(p, 'Añadir nodo Entrada al lienzo'); return !/Solo puede haber una Entrada/.test(await nodo(p, 'Entrada 2').getAttribute('aria-label')); } },
];

/** De las apps con sorteo entran los primeros en este orden. La semilla es el código del commit que puso la lista: al escribirla no se podía saber. */
export const SEMILLA = '737d4833f570103da306850ca5b41a1d714887ed';
const orden = (id) => createHash('sha256').update(SEMILLA + id).digest('hex');
export const PUESTOS = FALLOS.filter(({ id, app }) => {
  const n = APPS[app].sorteo;
  return !n || (SEMILLA && FALLOS.filter((f) => f.app === app).map((f) => f.id).sort((a, b) => (orden(a) < orden(b) ? -1 : 1)).slice(0, n).includes(id));
});
