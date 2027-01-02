// viva.mjs contra viva/: nombres de botones de verdad, en cada clase de botón.
import { pesaMucho } from '../../viva.mjs';
import { TEXTOS } from '../azar.mjs';

export const funciones = { pesaMucho };

const NOMBRES = ['Borrar', 'Eliminar cuenta', 'Cancelar', 'Cerrar sesión', 'Cierra tu cuenta', 'Darse de baja', 'Log out', 'Sign out', 'Delete', 'Quitar negrita', 'Remove bold', 'Borrar filtros', 'Cancelar búsqueda', 'Rechazar cookies', 'Devolver pedido', 'Devuélvelo', 'Repetir mi último pedido', 'Volver a comprar', 'Order again', 'Go live', 'Salir en directo', 'Merge', 'Merge cells', 'Fusionar', 'Importar', 'Import', 'Important', 'Enviar', 'Comprar', 'Pagar ahora', 'Reservar', 'Publicar', 'Guardar', 'Siguiente', 'Aceptar', 'Send', 'Buy', 'Book', 'Subscribe', 'Buscar', 'Search', 'Negrita"', 'Sangría', 'Bullets', 'Underlined', '', 'ELIMINAR', 'İmport', 'close your account'];

export function* casos({ elige, entero, uno, texto }, cuantos) {
  const boton = () => ({ enlace: uno() < 0.25, busca: uno() < 0.15, manda: uno() < 0.5, post: uno() < 0.4, cajas: entero(0, 4) });
  for (const n of [...NOMBRES, ...TEXTOS]) for (const lleva of [false, true]) { yield ['pesaMucho', n, { enlace: false, busca: false, manda: false, post: false, cajas: 0 }, lleva]; yield ['pesaMucho', n, { enlace: false, busca: false, manda: true, post: true, cajas: 2 }, lleva]; }
  for (let i = 0; i < cuantos; i++) yield ['pesaMucho', uno() < 0.8 ? elige(NOMBRES) : uno() < 0.5 ? `${elige(NOMBRES)} ${elige(NOMBRES)}` : texto(8), boton(), uno() < 0.6];
}
