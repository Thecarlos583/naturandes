// Todas las cuentas de la app en un solo lugar: lo que suma la planilla, deudas, existencia y costos.
import { estado } from './db.js';
import { suma, mesDe, redondear, hoy } from './util.js';
import { SABORES } from './inicial.js';

export const producto = (id) => estado.productos.find((p) => p.id === id);
export const colorDe = (id) => SABORES[producto(id)?.sabor]?.color || '#7E4F2C';
export const tasa = () => Number(estado.tasa?.valor) || 0;
export const aBs = (u) => u * tasa();
export const productosPlanilla = () => estado.productos.filter((p) => p.enPlanilla);

// Un pago: { metodo: 'efectivo_usd' | 'efectivo_bs' | 'pago_movil', monto, tasa, usd, ref, banco }
export const METODOS = { efectivo_usd: 'Efectivo $', efectivo_bs: 'Efectivo Bs', pago_movil: 'Pago móvil' };
export function armarPago(metodo, monto, extra = {}) {
  const t = tasa();
  const enBs = metodo !== 'efectivo_usd';
  const usd = enBs ? (t ? monto / t : 0) : monto;
  return { metodo, monto: redondear(monto), tasa: t, usd: redondear(usd), ref: extra.ref || '', banco: extra.banco || '', fecha: extra.fecha || hoy() };
}

export function totalParada(parada) {
  let pulpas = 0, usd = 0, sinPrecio = 0;
  for (const [id, n] of Object.entries(parada.cant || {})) {
    if (!n) continue;
    pulpas += n;
    const pr = producto(id)?.precio;
    if (pr == null || pr === '') sinPrecio += n; else usd += n * Number(pr);
  }
  const pagado = suma(parada.pagos || [], (p) => p.usd);
  return { pulpas, usd: redondear(usd), sinPrecio, pagado: redondear(pagado), debe: redondear(Math.max(0, usd - pagado)), aFavor: redondear(Math.max(0, pagado - usd)) };
}

export function totalRuta(ruta) {
  const porProducto = {};
  let pulpas = 0, usd = 0, pagado = 0, debe = 0, sinPrecio = 0, visitados = 0, efUsd = 0, efBs = 0, pm = 0;
  for (const pa of ruta.paradas) {
    const t = totalParada(pa);
    for (const [id, n] of Object.entries(pa.cant || {})) porProducto[id] = (porProducto[id] || 0) + (n || 0);
    pulpas += t.pulpas; usd += t.usd; pagado += t.pagado; debe += t.debe; sinPrecio += t.sinPrecio;
    if (t.pulpas > 0 || t.pagado > 0) visitados++;
    for (const p of pa.pagos || []) {
      if (p.metodo === 'efectivo_usd') efUsd += p.monto;
      else if (p.metodo === 'efectivo_bs') efBs += p.monto;
      else pm += p.monto;
    }
  }
  return { porProducto, pulpas, usd: redondear(usd), pagado: redondear(pagado), debe: redondear(debe), sinPrecio, visitados, efUsd, efBs, pm };
}

export const saldoCobro = (c) => redondear(c.montoUsd - suma(c.abonos || [], (a) => a.usd));
export const cobrosAbiertos = () => estado.cobros.filter((c) => saldoCobro(c) > 0.009);
export const totalPorCobrar = () => redondear(suma(cobrosAbiertos(), saldoCobro));
export const saldoDeuda = (d) => redondear(d.montoUsd - suma(d.abonos || [], (a) => a.usd));

// Existencia en el congelador: lo producido + ajustes − lo entregado en rutas terminadas
export function existencia() {
  const ex = Object.fromEntries(estado.productos.map((p) => [p.id, 0]));
  for (const pr of estado.producciones) ex[pr.producto] = (ex[pr.producto] || 0) + pr.cant;
  for (const a of estado.ajustesInv) ex[a.producto] = (ex[a.producto] || 0) + a.cant;
  for (const r of estado.rutas) {
    if (r.estado !== 'terminada') continue;
    for (const pa of r.paradas) for (const [id, n] of Object.entries(pa.cant || {})) ex[id] = (ex[id] || 0) - (n || 0);
  }
  return ex;
}

// Movimiento del mes por producto (para el selector de meses de Inventario)
export function movimientoMes(mes) {
  const out = Object.fromEntries(estado.productos.map((p) => [p.id, { hecho: 0, entregado: 0, ajuste: 0 }]));
  for (const pr of estado.producciones) if (mesDe(pr.fecha) === mes && out[pr.producto]) out[pr.producto].hecho += pr.cant;
  for (const a of estado.ajustesInv) if (mesDe(a.fecha) === mes && out[a.producto]) out[a.producto].ajuste += a.cant;
  for (const r of estado.rutas) {
    if (r.estado !== 'terminada' || mesDe(r.fecha) !== mes) continue;
    for (const pa of r.paradas) for (const [id, n] of Object.entries(pa.cant || {})) if (out[id]) out[id].entregado += n || 0;
  }
  return out;
}

export function vendidoMes(mes) {
  let usd = 0, pulpas = 0;
  for (const r of estado.rutas) if (r.estado === 'terminada' && mesDe(r.fecha) === mes) { const t = totalRuta(r); usd += t.usd; pulpas += t.pulpas; }
  return { usd: redondear(usd), pulpas };
}

export function cobradoMes(mes) {
  let usd = 0;
  for (const r of estado.rutas) if (r.estado === 'terminada' && mesDe(r.fecha) === mes) usd += totalRuta(r).pagado;
  for (const c of estado.cobros) for (const a of c.abonos || []) if (mesDe(a.fecha) === mes && !a.enRuta) usd += a.usd;
  return redondear(usd);
}

// Costo por pulpa: todo lo gastado en compras del mes entre las pulpas hechas ese mes
export function costoPulpa(mes) {
  const gastado = redondear(suma(estado.compras.filter((c) => mesDe(c.fecha) === mes), (c) => c.usd));
  const hechas = suma(estado.producciones.filter((p) => mesDe(p.fecha) === mes), (p) => p.cant);
  return { gastado, hechas, costo: hechas ? gastado / hechas : 0 };
}

export const usdDe = (monto, moneda) => (moneda === 'bs' ? (tasa() ? monto / tasa() : 0) : monto);
