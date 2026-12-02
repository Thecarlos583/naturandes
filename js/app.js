// Arranque: carga los datos, pinta la vista según la dirección (#/ruta, #/cobros...) y reparte los toques.
import { cargar, estado, guardar } from './db.js';
import { mesActual, moverMes, hoy } from './util.js';
import { aviso } from './ui.js';
import inicio from './vistas/inicio.js';
import ruta from './vistas/ruta.js';
import cobros from './vistas/cobros.js';
import inventario from './vistas/inventario.js';
import mas from './vistas/mas.js';
import ganado from './vistas/ganado.js';
import finanzas from './vistas/finanzas.js';
import facturas from './vistas/facturas.js';
import agenda from './vistas/agenda.js';
import clientes from './vistas/clientes.js';
import productos from './vistas/productos.js';
import ajustes from './vistas/ajustes.js';

const VISTAS = { inicio, ruta, cobros, inventario, mas, ganado, finanzas, facturas, agenda, clientes, productos, ajustes };
// Pestaña de la barra que queda encendida para cada vista
const PESTANA = { ganado: 'mas', finanzas: 'mas', facturas: 'mas', agenda: 'mas', clientes: 'mas', productos: 'mas', ajustes: 'mas' };

const escritorio = matchMedia('(min-width: 900px)');
export const ui = {
  mes: {},
  modo: {},
  mesDe: (sec) => ui.mes[sec] || mesActual(),
  enPlanilla: (sec) => (sec in ui.modo ? ui.modo[sec] : escritorio.matches),
};

let actual = null, params = [];
const raiz = () => document.getElementById('vista');

export function ir(hash) {
  if (location.hash === hash) refrescar(); else location.hash = hash;
}

export function refrescar({ arriba = false } = {}) {
  const y = window.scrollY;
  raiz().innerHTML = actual.render(params);
  actual.despues?.(params);
  window.scrollTo(0, arriba ? 0 : y);
}

function navegar() {
  const partes = (location.hash.replace(/^#\/?/, '') || 'inicio').split('/');
  const nombre = VISTAS[partes[0]] ? partes[0] : 'inicio';
  actual = VISTAS[nombre];
  params = partes.slice(1).map(decodeURIComponent);
  document.querySelectorAll('.barra a').forEach((a) => {
    const on = a.dataset.p === (PESTANA[nombre] || nombre);
    a.classList.toggle('on', on);
    if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  });
  document.body.dataset.vista = nombre;
  refrescar({ arriba: true });
}

// Acciones que sirven en cualquier vista
const GLOBALES = {
  mes(el) { ui.mes[el.dataset.sec] = moverMes(ui.mesDe(el.dataset.sec), Number(el.dataset.d)); refrescar(); },
  modo(el) { ui.modo[el.dataset.sec] = !ui.enPlanilla(el.dataset.sec); refrescar(); },
};

function repartir(tipo) {
  return async (ev) => {
    const { attr, clave, mapa } = { click: { attr: 'a', mapa: 'acciones' }, change: { attr: 'c', mapa: 'cambios' }, input: { attr: 'i', mapa: 'entradas' } }[tipo];
    const el = ev.target.closest(`[data-${attr}]`);
    if (!el || !raiz().contains(el)) return;
    const n = el.dataset[attr];
    const fn = actual[mapa]?.[n] || (tipo === 'click' && GLOBALES[n]);
    if (!fn) return;
    if (el.tagName === 'A' || el.tagName === 'BUTTON') ev.preventDefault();
    try { await fn(el, ev); } catch (e) { console.error(e); aviso('Algo falló: ' + e.message); }
  };
}

// Tasa del día desde el BCV (vía dolarapi). Sin internet se queda la última guardada.
export async function actualizarTasa({ silencio = true } = {}) {
  try {
    const r = await fetch('https://ve.dolarapi.com/v1/dolares/oficial', { cache: 'no-store' });
    if (!r.ok) throw new Error('sin respuesta');
    const j = await r.json();
    const v = Number(j.promedio || j.venta || j.compra);
    if (!v) throw new Error('sin tasa');
    estado.tasa = { valor: v, fecha: (j.fechaActualizacion || new Date().toISOString()).slice(0, 10), fuente: 'auto' };
    await guardar();
    if (!silencio) aviso('Tasa actualizada');
    return true;
  } catch {
    if (!silencio) aviso('Sin internet: se usa la última tasa');
    return false;
  }
}

async function arrancar() {
  await cargar();
  document.addEventListener('click', repartir('click'));
  document.addEventListener('change', repartir('change'));
  document.addEventListener('input', repartir('input'));
  window.addEventListener('hashchange', navegar);
  escritorio.addEventListener('change', () => refrescar());
  navegar();
  if (estado.tasa.fecha !== hoy()) actualizarTasa().then((ok) => ok && refrescar());
  if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('./sw.js');
}

arrancar();
