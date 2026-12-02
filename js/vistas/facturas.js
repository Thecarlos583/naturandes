// Facturas: de compras y de ventas, con fotos, pagadas o pendientes. Incluye las fotos de las compras de materia prima.
import { estado, guardar, guardarFoto, leerFoto, borrarFoto } from '../db.js';
import { esc, uid, hoy, fechaCorta, usd, redondear, mesDe } from '../util.js';
import { usdDe, tasa } from '../calc.js';
import { cabecera, dinero, icono, selectorMes, abrirHoja, aviso, confirmar, campo, campoMonto, montoForm, campoFotos, prepararFotos } from '../ui.js';
import { refrescar, ui } from '../app.js';

let busqueda = '';
let filtro = 'todas';

// Todas juntas: las facturas sueltas y las compras que tienen foto
function todas() {
  const f = estado.facturas.map((x) => ({ ...x, origen: 'factura' }));
  const c = estado.compras.filter((x) => x.fotos?.length).map((x) => ({
    id: x.id, origen: 'compra', tipo: 'compra', fecha: x.fecha, quien: x.proveedor || x.items.map((i) => i.categoria).join(', '),
    detalle: x.items.map((i) => i.detalle || i.categoria).join(', '), usd: x.usd, estado: x.pagada ? 'pagada' : 'pendiente', fotos: x.fotos,
  }));
  return [...f, ...c].sort((a, b) => b.fecha.localeCompare(a.fecha));
}

export async function pintarFotos(cont) {
  if (!cont) return;
  const ids = (cont.dataset.fotos || '').split(',').filter(Boolean);
  for (const id of ids) {
    const url = await leerFoto(id);
    if (!url) continue;
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'foto-grande';
    b.innerHTML = `<img src="${url}" alt="Foto de la factura">`;
    b.addEventListener('click', () => b.classList.toggle('ampliada'));
    cont.appendChild(b);
  }
}

function listaHTML(mes) {
  const q = busqueda.trim().toLowerCase();
  const lista = todas().filter((f) => mesDe(f.fecha) === mes && (filtro === 'todas' || f.estado === filtro || f.tipo === filtro)
    && (!q || `${f.quien} ${f.detalle || ''}`.toLowerCase().includes(q)));
  if (!lista.length) return `<p class="vacio">${q ? 'No hay facturas con esa búsqueda en este mes.' : 'No hay facturas este mes.'}</p>`;
  return `<ul class="facturas">${lista.map((f) => `<li><button class="factura" data-a="ver" data-id="${f.id}" data-o="${f.origen}">
    <span class="fac-foto" data-mini="${(f.fotos || [])[0] || ''}">${f.fotos?.length ? '' : icono('camara')}</span>
    <span class="fac-txt"><strong>${esc(f.quien)}</strong><small>${f.tipo === 'venta' ? 'Venta' : 'Compra'}, ${fechaCorta(f.fecha)}</small>
      <em class="estado-${f.estado}">${f.estado === 'pagada' ? 'Pagada' : 'Pendiente'}</em></span>
    ${dinero(f.usd, { clase: 'der' })}</button></li>`).join('')}</ul>`;
}

async function miniaturas() {
  for (const el of document.querySelectorAll('[data-mini]')) {
    if (!el.dataset.mini || el.firstChild) continue;
    const url = await leerFoto(el.dataset.mini);
    if (url) el.innerHTML = `<img src="${url}" alt="">`;
  }
}

export default {
  render() {
    const mes = ui.mesDe('facturas');
    const filtros = [['todas', 'Todas'], ['pendiente', 'Pendientes'], ['pagada', 'Pagadas'], ['venta', 'Ventas'], ['compra', 'Compras']];
    return `${cabecera('Facturas', { atras: '#/mas' })}
      <div class="campo buscador"><label for="buscar" class="oculto">Buscar</label><input id="buscar" type="search" placeholder="Buscar por nombre o detalle" value="${esc(busqueda)}" data-i="buscar"></div>
      <div class="chips-filtro">${filtros.map(([k, t]) => `<button data-a="filtro" data-p="${k}" aria-pressed="${filtro === k}">${t}</button>`).join('')}</div>
      ${selectorMes(mes, 'facturas')}
      <button class="btn btn-primario btn-grande" data-a="nueva">${icono('camara')} Guardar una factura</button>
      <div id="lista-facturas">${listaHTML(mes)}</div>`;
  },
  despues() { miniaturas(); },
  entradas: {
    buscar(el) { busqueda = el.value; document.getElementById('lista-facturas').innerHTML = listaHTML(ui.mesDe('facturas')); miniaturas(); },
  },
  acciones: {
    filtro(el) { filtro = el.dataset.p; refrescar(); },
    nueva() {
      abrirHoja('Guardar una factura', `<fieldset class="metodos"><legend>Es de</legend>
          <label><input type="radio" name="tipo" value="compra" checked><span>Una compra</span></label>
          <label><input type="radio" name="tipo" value="venta"><span>Una venta</span></label></fieldset>
        ${campo('quien', 'A quién (proveedor o cliente)', { req: true })}${campo('detalle', 'Detalle (opcional)')}
        ${campoMonto('monto')}${campo('fecha', 'Fecha', { tipo: 'date', valor: hoy() })}
        <fieldset class="metodos"><legend>Estado</legend>
          <label><input type="radio" name="estado" value="pagada" checked><span>Pagada</span></label>
          <label><input type="radio" name="estado" value="pendiente"><span>Pendiente</span></label></fieldset>
        ${campoFotos()}`, {
        boton: 'Guardar factura',
        enviar: async (d, form) => {
          const { monto, moneda } = montoForm(d, 'monto');
          const u = usdDe(monto, moneda);
          if (!u) { aviso(moneda === 'bs' && !tasa() ? 'Falta la tasa del día' : 'Escribe el monto'); return false; }
          const fotos = [];
          for (const url of form._fotos || []) { const id = 'f' + uid(); await guardarFoto(id, url); fotos.push(id); }
          estado.facturas.push({ id: uid(), tipo: d.tipo, fecha: d.fecha || hoy(), quien: d.quien.trim(), detalle: (d.detalle || '').trim(), usd: redondear(u), monto, moneda, estado: d.estado, fotos });
          await guardar(); refrescar(); aviso('Factura guardada');
        },
      });
      prepararFotos(document.querySelector('#hoja form'));
    },
    ver(el) {
      if (el.dataset.o === 'compra') {
        // Las compras se abren desde Inventario, donde viven
        ui.mes.inventario = ui.mesDe('facturas');
        import('./inventario.js').then((m) => m.default.acciones.verCompra(el));
        return;
      }
      const f = estado.facturas.find((x) => x.id === el.dataset.id);
      abrirHoja(f.tipo === 'venta' ? 'Factura de venta' : 'Factura de compra', `<p class="texto-hoja"><b>${esc(f.quien)}</b>${f.detalle ? `, ${esc(f.detalle)}` : ''}<br>${fechaCorta(f.fecha)}. ${usd(f.usd)}</p>
        <div class="fotos-grandes" data-fotos="${f.fotos.join(',')}"></div>
        <label class="casilla"><input type="checkbox" data-pagada ${f.estado === 'pagada' ? 'checked' : ''}><span>Pagada</span></label>
        <button type="button" class="btn btn-texto rojo" data-borrar>Borrar esta factura</button>`);
      const d = document.getElementById('hoja');
      pintarFotos(d.querySelector('[data-fotos]'));
      d.querySelector('[data-pagada]').addEventListener('change', (e) => { f.estado = e.target.checked ? 'pagada' : 'pendiente'; guardar(); refrescar(); });
      d.querySelector('[data-borrar]').addEventListener('click', async () => {
        if (!(await confirmar('Se borra la factura con sus fotos.', 'Borrar'))) return;
        for (const id of f.fotos) await borrarFoto(id);
        estado.facturas = estado.facturas.filter((x) => x !== f); await guardar(); refrescar();
      });
    },
  },
};
