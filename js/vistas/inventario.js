// Inventario y producción: congelador, pulpas hechas, compras de materia prima y ganancia por pulpa.
import { estado, guardar, guardarFoto, borrarFoto } from '../db.js';
import { esc, uid, hoy, fechaCorta, num, usd, redondear, leerNumero, mesDe, suma, mesActual } from '../util.js';
import { existencia, movimientoMes, colorDe, producto, costoPulpa, usdDe } from '../calc.js';
import { cabecera, dinero, icono, planilla, botonModo, selectorMes, abrirHoja, aviso, confirmar, campo, selector, campoFotos, prepararFotos } from '../ui.js';
import { CATEGORIAS_COMPRA } from '../inicial.js';
import { escanear } from '../escaner.js';
import { refrescar, ui } from '../app.js';

let pestana = 'congelador';

function congelador(mes) {
  const ex = existencia();
  const mov = movimientoMes(mes);
  const pl = ui.enPlanilla('inventario');
  const prods = estado.productos;
  const cuerpo = pl
    ? planilla([{ t: 'Producto' }, { t: 'Hechas', num: 1 }, { t: 'Entregadas', num: 1 }, { t: 'Ajustes', num: 1 }, { t: 'Hay hoy', num: 1 }],
      prods.map((p) => [`<span class="pl-sabor" style="--c:${colorDe(p.id)}">${esc(p.nombre)}</span>`, mov[p.id].hecho || '', mov[p.id].entregado || '', mov[p.id].ajuste || '', `<b class="${ex[p.id] <= p.minimo ? 'rojo' : ''}">${num(ex[p.id])}</b>`]),
      ['Total', num(suma(prods, (p) => mov[p.id].hecho)), num(suma(prods, (p) => mov[p.id].entregado)), num(suma(prods, (p) => mov[p.id].ajuste)), num(suma(prods, (p) => ex[p.id]))])
    : `<ul class="congelador-lista">${prods.map((p) => {
      const n = ex[p.id], poco = n <= (p.minimo ?? 10);
      return `<li style="--c:${colorDe(p.id)}" class="${poco ? 'poco' : ''}">
        <span class="cl-nombre"><strong>${esc(p.nombre)}</strong><small>Este mes: ${mov[p.id].hecho} hechas, ${mov[p.id].entregado} entregadas</small>${poco ? `<small class="rojo">${n <= 0 ? 'No quedan' : 'Quedan pocas'}</small>` : ''}</span>
        <b class="cl-n">${num(n)}</b>
        <button class="btn-texto" data-a="contar" data-p="${p.id}">Contar</button></li>`;
    }).join('')}</ul>`;
  return `<div class="bloque-cab"><h2>Lo que hay en el congelador</h2>${botonModo('inventario', pl)}</div>${cuerpo}
    <p class="ayuda">«Contar» es para cuando cuentas las pulpas a mano y el número no cuadra: la app se ajusta a lo que contaste.</p>`;
}

function produccion(mes) {
  const lista = estado.producciones.filter((p) => mesDe(p.fecha) === mes).sort((a, b) => b.fecha.localeCompare(a.fecha));
  const pl = ui.enPlanilla('produccion');
  const cuerpo = pl
    ? planilla([{ t: 'Fecha' }, { t: 'Producto' }, { t: 'Pulpas', num: 1 }, { t: '' }],
      lista.map((p) => [fechaCorta(p.fecha), `<span class="pl-sabor" style="--c:${colorDe(p.producto)}">${esc(producto(p.producto)?.nombre || p.producto)}</span>`, num(p.cant), `<button class="link" data-a="borrarProd" data-id="${p.id}">Borrar</button>`]),
      ['Total', '', num(suma(lista, (p) => p.cant)), ''], { vacio: 'No anotaste producción este mes.' })
    : lista.length ? `<ul class="lista-simple">${lista.map((p) => `<li style="--c:${colorDe(p.producto)}" class="con-color"><span>${fechaCorta(p.fecha)}, ${esc(producto(p.producto)?.nombre || p.producto)}</span><b>${num(p.cant)}</b>
        <button class="btn-x" data-a="borrarProd" data-id="${p.id}" aria-label="Borrar">×</button></li>`).join('')}</ul>` : '<p class="vacio">No anotaste producción este mes.</p>';
  return `<button class="btn btn-primario btn-grande" data-a="hice">${icono('mas1')} Hoy hice pulpas</button>
    <div class="bloque-cab"><h2>Pulpas hechas</h2>${botonModo('produccion', pl)}</div>${cuerpo}`;
}

function compras(mes) {
  const lista = estado.compras.filter((c) => mesDe(c.fecha) === mes).sort((a, b) => b.fecha.localeCompare(a.fecha));
  const pl = ui.enPlanilla('compras');
  const total = suma(lista, (c) => c.usd);
  const porCat = {};
  for (const c of lista) for (const it of c.items) porCat[it.categoria] = (porCat[it.categoria] || 0) + it.usd;
  const filas = lista.flatMap((c) => c.items.map((it) => [fechaCorta(c.fecha), esc(it.categoria), esc(it.detalle || ''), esc(c.proveedor || ''), usd(it.usd), c.fotos?.length ? `<button class="link" data-a="verCompra" data-id="${c.id}">${c.fotos.length} foto${c.fotos.length > 1 ? 's' : ''}</button>` : '']));
  const cuerpo = pl
    ? planilla([{ t: 'Fecha' }, { t: 'En qué' }, { t: 'Detalle' }, { t: 'Proveedor' }, { t: 'Monto', num: 1 }, { t: 'Factura' }], filas, ['Total', '', '', '', usd(total), ''], { vacio: 'No anotaste compras este mes.' })
    : lista.length ? `<ul class="compras">${lista.map((c) => `<li><button class="compra-cab" data-a="verCompra" data-id="${c.id}">
        <span><strong>${c.items.map((i) => esc(i.categoria)).join(', ')}</strong><small>${fechaCorta(c.fecha)}${c.proveedor ? `, ${esc(c.proveedor)}` : ''}${c.fotos?.length ? ', con factura' : ''}</small></span>
        ${dinero(c.usd, { clase: 'der' })}</button></li>`).join('')}</ul>` : '<p class="vacio">No anotaste compras este mes.</p>';
  return `<button class="btn btn-primario btn-grande" data-a="compra">${icono('mas1')} Anotar una compra</button>
    <div class="total-seccion"><span>Gastado en el mes</span>${dinero(total)}</div>
    ${Object.keys(porCat).length ? `<ul class="chips">${Object.entries(porCat).sort((a, b) => b[1] - a[1]).map(([k, v]) => `<li>${esc(k)} <b>${usd(v)}</b></li>`).join('')}</ul>` : ''}
    <div class="bloque-cab"><h2>Compras de materia prima</h2>${botonModo('compras', pl)}</div>${cuerpo}`;
}

function ganancia(mes) {
  const { gastado, hechas, costo } = costoPulpa(mes);
  const filas = estado.productos.map((p) => {
    const pr = p.precio == null || p.precio === '' ? null : Number(p.precio);
    const gan = pr == null || !hechas ? null : pr - costo;
    return [`<span class="pl-sabor" style="--c:${colorDe(p.id)}">${esc(p.nombre)}</span>`, pr == null ? '<span class="gris">sin precio</span>' : usd(pr), hechas ? usd(costo) : '–', gan == null ? '–' : `<b class="${gan < 0 ? 'rojo' : 'verde'}">${usd(gan)}</b>`, gan == null || !pr ? '' : `${Math.round((gan / pr) * 100)}%`];
  });
  return `<section class="costo-pulpa">
      <div><span>Gastado en el mes</span>${dinero(gastado)}</div>
      <div><span>Pulpas hechas</span><b class="grande">${num(hechas)}</b></div>
      <div class="destacado"><span>Cada pulpa te cuesta</span>${hechas ? dinero(costo) : '<b>–</b>'}</div>
    </section>
    ${hechas ? '' : '<p class="ayuda">Para saber cuánto cuesta cada pulpa, anota en este mes las compras y las pulpas que hiciste.</p>'}
    <div class="bloque-cab"><h2>Cuánto ganas por pulpa</h2></div>
    ${planilla([{ t: 'Producto' }, { t: 'Precio', num: 1 }, { t: 'Costo', num: 1 }, { t: 'Ganas', num: 1 }, { t: '%', num: 1 }], filas, null)}
    <p class="ayuda">El costo es lo gastado en compras entre las pulpas hechas en el mes. Si cambias un precio en <a href="#/productos">Productos</a> o anotas otra compra, se recalcula solo.</p>`;
}

// Hoja para sumar pulpas hechas, varias a la vez
function hojaHice(pre = {}) {
  abrirHoja('Hoy hice pulpas', `${campo('fecha', 'Fecha', { tipo: 'date', valor: hoy() })}
    <div class="sabores en-hoja">${estado.productos.map((p) => `<div class="fila-sabor" style="--c:${colorDe(p.id)}">
      <span class="fs-nombre">${esc(p.nombre)}</span>
      <div class="paso"><button type="button" class="btn-paso" data-m="${p.id}" data-d="-1" aria-label="Menos">${icono('menos1')}</button>
      <input class="paso-n" name="p_${p.id}" inputmode="numeric" value="${pre[p.id] || ''}" placeholder="0" aria-label="${esc(p.nombre)}">
      <button type="button" class="btn-paso" data-m="${p.id}" data-d="1" aria-label="Más">${icono('mas1')}</button></div></div>`).join('')}</div>`, {
    boton: 'Sumar al inventario',
    enviar: (d) => {
      let total = 0;
      for (const p of estado.productos) {
        const n = Math.round(leerNumero(d['p_' + p.id]));
        if (n > 0) { estado.producciones.push({ id: uid(), fecha: d.fecha || hoy(), producto: p.id, cant: n }); total += n; }
      }
      if (!total) { aviso('Pon cuántas pulpas hiciste'); return false; }
      guardar(); refrescar(); aviso(`${total} pulpas sumadas al inventario`);
    },
  });
  const f = document.querySelector('#hoja form');
  f.addEventListener('click', (e) => {
    const b = e.target.closest('[data-m]');
    if (!b) return;
    const inp = f.elements['p_' + b.dataset.m];
    inp.value = Math.max(0, (Math.round(leerNumero(inp.value)) || 0) + Number(b.dataset.d)) || '';
  });
}

function filaCompra(k) {
  return `<div class="linea-compra" data-linea>
    ${selector('cat' + k, 'En qué', CATEGORIAS_COMPRA)}
    ${campo('det' + k, 'Detalle (opcional)', { extra: 'placeholder="Ej.: 3 cestas de mora"' })}
    <div class="campo"><label for="f-mon${k}">Monto</label><div class="monto-fila">
      <input id="f-mon${k}" name="mon${k}" inputmode="decimal" autocomplete="off" placeholder="0">
      <div class="moneda" role="radiogroup" aria-label="Moneda"><label><input type="radio" name="mon${k}_moneda" value="usd" checked><span>$</span></label><label><input type="radio" name="mon${k}_moneda" value="bs"><span>Bs</span></label></div>
    </div></div></div>`;
}

function hojaCompra() {
  let n = 1;
  abrirHoja('Anotar una compra', `${campo('fecha', 'Fecha', { tipo: 'date', valor: hoy() })}${campo('proveedor', 'A quién le compraste (opcional)')}
    <div data-lineas>${filaCompra(0)}</div>
    <button type="button" class="btn btn-suave" data-otro>${icono('mas1')} Agregar otro</button>
    ${campoFotos()}
    <label class="casilla"><input type="checkbox" name="pendiente"><span>Todavía no la pago</span></label>`, {
    boton: 'Guardar compra',
    enviar: async (d, form) => {
      const items = [];
      for (let k = 0; k < n; k++) {
        const monto = leerNumero(d['mon' + k]);
        if (!monto) continue;
        const moneda = d[`mon${k}_moneda`] || 'usd';
        items.push({ categoria: d['cat' + k], detalle: (d['det' + k] || '').trim(), monto, moneda, usd: redondear(usdDe(monto, moneda)) });
      }
      if (!items.length) { aviso('Pon el monto de la compra'); return false; }
      if (items.some((i) => i.moneda === 'bs' && !i.usd)) { aviso('Falta la tasa del día. Escríbela en Inicio.'); return false; }
      const fotos = [];
      for (const url of form._fotos || []) { const id = 'f' + uid(); await guardarFoto(id, url); fotos.push(id); }
      estado.compras.push({ id: uid(), fecha: d.fecha || hoy(), proveedor: (d.proveedor || '').trim(), items, usd: redondear(suma(items, (i) => i.usd)), fotos, pagada: !d.pendiente });
      await guardar(); refrescar(); aviso('Compra guardada');
    },
  });
  const f = document.querySelector('#hoja form');
  prepararFotos(f);
  f.querySelector('[data-otro]').addEventListener('click', () => {
    f.querySelector('[data-lineas]').insertAdjacentHTML('beforeend', filaCompra(n));
    f.querySelector(`[name=mon${n}]`).closest('[data-linea]').scrollIntoView({ block: 'center', behavior: 'smooth' });
    n++;
  });
}

// Lo que pasa al escanear una etiqueta en Inventario
async function trasEscanear() {
  const codigo = await escanear('Escanear pulpa');
  if (!codigo) return;
  const p = estado.productos.find((x) => x.codigo === codigo);
  if (p) { hojaHice({ [p.id]: 1 }); aviso(`${p.nombre}: pon cuántas hiciste`); return; }
  abrirHoja('Código nuevo', `<p class="texto-hoja">El código ${esc(codigo)} todavía no es de ningún producto. ¿De cuál es?</p>
    ${selector('prod', 'Producto', estado.productos.filter((x) => !x.codigo).map((x) => [x.id, x.nombre]))}`, {
    boton: 'Guardar código',
    enviar: (d) => { const pr = producto(d.prod); pr.codigo = codigo; guardar(); aviso(`Listo: ese código es de ${pr.nombre}`); },
  });
}

export default {
  render() {
    const mes = ui.mesDe('inventario');
    const tabs = [['congelador', 'Congelador'], ['produccion', 'Producción'], ['compras', 'Compras'], ['ganancia', 'Ganancia']];
    const cuerpo = { congelador, produccion, compras, ganancia }[pestana](mes);
    return `${cabecera('Inventario', { extra: `<button class="btn btn-suave btn-chico" data-a="escanear">${icono('escaner')} Escanear</button>` })}
      <div class="pestanas" role="tablist">${tabs.map(([k, t]) => `<button role="tab" aria-selected="${pestana === k}" data-a="pestana" data-p="${k}">${t}</button>`).join('')}</div>
      ${selectorMes(mes, 'inventario')}
      ${cuerpo}`;
  },
  acciones: {
    pestana(el) { pestana = el.dataset.p; refrescar({ arriba: true }); },
    hice() { hojaHice(); },
    compra() { hojaCompra(); },
    escanear() { trasEscanear(); },
    contar(el) {
      const p = producto(el.dataset.p);
      const ex = existencia()[p.id];
      abrirHoja(`Contar ${p.nombre}`, `<p class="texto-hoja">La app dice que hay ${num(ex)}. ¿Cuántas contaste en el congelador?</p>
        ${campo('n', 'Pulpas contadas', { valor: String(Math.max(0, ex)), req: true, extra: 'inputmode="numeric"' })}`, {
        boton: 'Guardar conteo',
        enviar: (d) => {
          const n = Math.round(leerNumero(d.n));
          if (n === ex) return;
          estado.ajustesInv.push({ id: uid(), fecha: hoy(), producto: p.id, cant: n - ex, motivo: 'Conteo' });
          guardar(); refrescar(); aviso('Inventario ajustado');
        },
      });
    },
    async borrarProd(el) {
      const pr = estado.producciones.find((x) => x.id === el.dataset.id);
      if (!(await confirmar(`Se borran ${pr.cant} pulpas de ${producto(pr.producto)?.nombre} del ${fechaCorta(pr.fecha)}.`, 'Borrar'))) return;
      estado.producciones = estado.producciones.filter((x) => x !== pr); guardar(); refrescar();
    },
    verCompra(el) {
      const c = estado.compras.find((x) => x.id === el.dataset.id);
      abrirHoja('Compra', `<ul class="lista-simple">${c.items.map((i) => `<li><span>${esc(i.categoria)}${i.detalle ? `: ${esc(i.detalle)}` : ''}</span><b>${i.moneda === 'bs' ? 'Bs ' + num(i.monto) : usd(i.monto)}</b></li>`).join('')}</ul>
        <p class="texto-hoja">${fechaCorta(c.fecha)}${c.proveedor ? `, ${esc(c.proveedor)}` : ''}. Total ${usd(c.usd)}. ${c.pagada ? 'Pagada.' : 'Pendiente de pago.'}</p>
        <div class="fotos-grandes" data-fotos="${(c.fotos || []).join(',')}"></div>
        <label class="casilla"><input type="checkbox" data-pagada ${c.pagada ? 'checked' : ''}><span>Pagada</span></label>
        <button type="button" class="btn btn-texto rojo" data-borrar>Borrar esta compra</button>`);
      const d = document.getElementById('hoja');
      import('./facturas.js').then((m) => m.pintarFotos(d.querySelector('[data-fotos]')));
      d.querySelector('[data-pagada]').addEventListener('change', (e) => { c.pagada = e.target.checked; guardar(); refrescar(); });
      d.querySelector('[data-borrar]').addEventListener('click', async () => {
        if (!(await confirmar('Se borra la compra con sus fotos.', 'Borrar'))) return;
        for (const f of c.fotos || []) await borrarFoto(f);
        estado.compras = estado.compras.filter((x) => x !== c); await guardar(); refrescar();
      });
    },
  },
};

export { hojaHice, trasEscanear };
export const mesInventario = () => ui.mes.inventario || mesActual();
