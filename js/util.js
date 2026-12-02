// Utilidades: formato de montos, fechas, identificadores y escape de texto.

export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const fmtNum = (n, dec) => new Intl.NumberFormat('es-VE', { minimumFractionDigits: dec, maximumFractionDigits: dec }).format(n || 0);

export const usd = (n) => '$' + fmtNum(n, 2);
export const bs = (n) => 'Bs ' + fmtNum(n, 2);
export const num = (n) => fmtNum(n, 0);
export const redondear = (n) => Math.round((Number(n) || 0) * 100) / 100;

// Lee un número escrito a la venezolana o a la gringa: "1.234,5", "1234.5", "12,5"
export function leerNumero(txt) {
  if (typeof txt === 'number') return txt;
  let s = String(txt ?? '').trim().replace(/[^\d.,-]/g, '');
  if (!s) return 0;
  const coma = s.lastIndexOf(','), punto = s.lastIndexOf('.');
  if (coma > -1 && punto > -1) {
    s = coma > punto ? s.replace(/\./g, '').replace(',', '.') : s.replace(/,/g, '');
  } else if (coma > -1) {
    s = s.replace(',', '.');
  } else if (punto > -1 && /^\d{1,3}(\.\d{3})+$/.test(s)) {
    s = s.replace(/\./g, '');
  }
  const n = parseFloat(s);
  return Number.isFinite(n) ? n : 0;
}

// Fechas en texto local "AAAA-MM-DD" (sin líos de zona horaria)
export const hoy = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
export const mesDe = (fecha) => String(fecha || '').slice(0, 7);
export const mesActual = () => hoy().slice(0, 7);

const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];

export function nombreMes(mes) {
  const [a, m] = mes.split('-').map(Number);
  return `${MESES[m - 1]} ${a}`;
}
export function moverMes(mes, delta) {
  const [a, m] = mes.split('-').map(Number);
  const d = new Date(a, m - 1 + delta, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}
export function fechaLarga(f) {
  if (!f) return '';
  const [a, m, d] = f.split('-').map(Number);
  const dt = new Date(a, m - 1, d);
  return `${DIAS[dt.getDay()]} ${d} de ${MESES[m - 1]}`;
}
export function fechaCorta(f) {
  if (!f) return '';
  const [, m, d] = f.split('-').map(Number);
  return `${d} ${MESES[m - 1].slice(0, 3)}`;
}
export function diasEntre(a, b) {
  const pa = a.split('-').map(Number), pb = b.split('-').map(Number);
  return Math.round((new Date(pb[0], pb[1] - 1, pb[2]) - new Date(pa[0], pa[1] - 1, pa[2])) / 86400000);
}

export const suma = (arr, f = (x) => x) => arr.reduce((t, x) => t + (Number(f(x)) || 0), 0);

// Teléfono venezolano a formato de wa.me (58 + número sin el 0)
export function telWa(tel) {
  const d = String(tel || '').replace(/\D/g, '');
  if (!d) return '';
  if (d.startsWith('58')) return d;
  return '58' + d.replace(/^0/, '');
}
export const enlaceWa = (texto, tel) => `https://wa.me/${telWa(tel)}?text=${encodeURIComponent(texto)}`;
