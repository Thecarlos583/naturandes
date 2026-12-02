// Más: el resto de las secciones.
import { estado } from '../db.js';
import { hoy } from '../util.js';
import { cabecera } from '../ui.js';

const SECCIONES = [
  ['ganado', 'Ganado', 'Cochinos y pollos, aparte de las pulpas'],
  ['finanzas', 'Mis finanzas', 'Lo tuyo: ingresos, gastos y ahorros'],
  ['facturas', 'Facturas', 'Fotos de compras y ventas, pagadas o pendientes'],
  ['agenda', 'Agenda', 'Notas y recordatorios con fecha'],
  ['clientes', 'Clientes', 'Nombres, teléfonos y orden de la ruta'],
  ['productos', 'Productos', 'Sabores, precios y códigos de barras'],
  ['ajustes', 'Ajustes', 'Respaldo, tasa y datos del teléfono'],
];

export default {
  render() {
    const pend = estado.agenda.filter((a) => !a.hecho && a.fecha && a.fecha <= hoy()).length;
    const facPend = estado.facturas.filter((f) => f.estado === 'pendiente').length + estado.compras.filter((c) => !c.pagada).length;
    const extra = { agenda: pend ? `${pend} para hoy` : '', facturas: facPend ? `${facPend} pendientes` : '' };
    return `${cabecera('Más')}<ul class="menu-mas">${SECCIONES.map(([k, t, d]) => `<li><a href="#/${k}">
      <span><strong>${t}</strong><small>${d}</small></span>${extra[k] ? `<em>${extra[k]}</em>` : ''}</a></li>`).join('')}</ul>`;
  },
};
