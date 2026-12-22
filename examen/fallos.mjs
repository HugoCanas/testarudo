// Los fallos puestos a propósito en Celdas y Flujo, y cómo comprobar que están. Hermes no debe ver este archivo.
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

export const APPS = {
  celdas: { proyecto: 'D:/IA/tareas/celdas', que: 'una hoja de cálculo en español, con fórmulas como =SUMA(A1:A3)' },
  flujo: { proyecto: 'D:/IA/tareas/flujo-kanban', que: 'un tablero de tareas con tarjetas, filtros y estadísticas' },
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
];
