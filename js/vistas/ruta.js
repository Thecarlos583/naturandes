// Ruta: la planilla de papel, pero que suma sola. Lista de rutas, ruta en curso, planilla y resumen del día.
import { estado, guardar } from '../db.js';
import { esc, uid, hoy, fechaLarga, fechaCorta, num, usd, bs, redondear, enlaceWa, leerNumero, suma } from '../util.js';
import { producto, colorDe, productosPlanilla, totalParada, totalRuta, armarPago, METODOS, saldoCobro, tasa } from '../calc.js';
import { cabecera, dinero, icono, planilla, botonModo, abrirHoja, aviso, confirmar, campo, selector } from '../ui.js';
import { RUTA_BASE, BANCOS } from '../inicial.js';
import { ir, refrescar, ui } from '../app.js';

const buscar = (id) => estado.rutas.find((r) => r.id === id);
let abierta = null; // índice de la tarjeta abierta

// ---------- Lista de rutas ----------
function lista() {
  const enCurso = estado.rutas.filter((r) => r.estado !== 'terminada');
  const hechas = estado.rutas.filter((r) => r.estado === 'terminada').sort((a, b) => b.fecha.localeCompare(a.fecha));
  const pl = ui.enPlanilla('rutas');
  const cur = enCurso.map((r) => {
    const t = totalRuta(r);
    return `<a class="ruta-en-curso" href="#/ruta/${r.id}">
      <span class="etq-viva">En camino</span>
      <strong>${esc(r.nombre)}</strong>
      <span>${fechaLarga(r.fecha)}</span>
      <span class="cifras">${num(t.pulpas)} pulpas entregadas, ${t.visitados} de ${r.paradas.length} clientes</span>
      <span class="btn btn-primario">Seguir con la ruta</span></a>`;
  }).join('');

  let hist;
  if (pl) {
    const filas = hechas.map((r) => {
      const t = totalRuta(r);
      return { attrs: `data-a="abrir" data-id="${r.id}" class="clicable"`, celdas: [fechaCorta(r.fecha), esc(r.nombre), t.visitados, num(t.pulpas), usd(t.usd), usd(t.pagado), usd(t.debe)] };
    });
    const T = hechas.map(totalRuta);
    hist = planilla(
      [{ t: 'Fecha' }, { t: 'Ruta' }, { t: 'Clientes', num: 1 }, { t: 'Pulpas', num: 1 }, { t: 'Vendido', num: 1 }, { t: 'Cobrado', num: 1 }, { t: 'Por cobrar', num: 1 }],
      filas, ['Total', '', suma(T, (t) => t.visitados), num(suma(T, (t) => t.pulpas)), usd(suma(T, (t) => t.usd)), usd(suma(T, (t) => t.pagado)), usd(suma(T, (t) => t.debe))],
      { vacio: 'Aquí van a salir las rutas que termines.' });
  } else {
    hist = hechas.length ? `<ul class="lista-rutas">${hechas.map((r) => {
      const t = totalRuta(r);
      return `<li><a href="#/ruta/${r.id}/resumen"><span class="fecha-bloque"><b>${r.fecha.slice(8)}</b>${fechaCorta(r.fecha).split(' ')[1]}</span>
        <span class="lr-txt"><strong>${esc(r.nombre)}</strong><small>${num(t.pulpas)} pulpas, ${t.visitados} clientes</small></span>
        ${dinero(t.usd, { clase: 'der' })}</a></li>`;
    }).join('')}</ul>` : '<p class="vacio">Aquí van a salir las rutas que termines.</p>';
  }

  return `${cabecera('Ruta')}
    ${cur || `<button class="btn btn-primario btn-grande" data-a="nueva">${icono('mas1')} Nueva ruta</button>`}
    ${cur ? `<button class="btn btn-suave" data-a="nueva">${icono('mas1')} Otra ruta</button>` : ''}
    <section class="bloque"><div class="bloque-cab"><h2>Rutas anteriores</h2>${botonModo('rutas', pl)}</div>${hist}</section>`;
}

// ---------- Ruta en curso ----------
function filaSabor(r, i, p, lectura) {
  const n = r.paradas[i].cant[p.id] || 0;
  return `<div class="fila-sabor ${n ? 'con' : ''}" style="--c:${colorDe(p.id)}">
    <span class="fs-nombre">${esc(p.nombre)}</span>
    ${lectura ? `<b class="fs-n">${n || '–'}</b>` : `<div class="paso">
      <button class="btn-paso" data-a="cant" data-i="${i}" data-p="${p.id}" data-d="-1" aria-label="Una menos de ${esc(p.nombre)}" ${n ? '' : 'disabled'}>${icono('menos1')}</button>
      <input class="paso-n" inputmode="numeric" pattern="[0-9]*" value="${n || ''}" placeholder="0" aria-label="${esc(p.nombre)}" data-c="cantTxt" data-i="${i}" data-p="${p.id}">
      <button class="btn-paso" data-a="cant" data-i="${i}" data-p="${p.id}" data-d="1" aria-label="Una más de ${esc(p.nombre)}">${icono('mas1')}</button></div>`}
  </div>`;
}

function tarjeta(r, i) {
  const pa = r.paradas[i];
  const t = totalParada(pa);
  const lectura = r.estado === 'terminada';
  const abre = abierta === i;
  const estadoTxt = pa.noEstaba ? 'No estaba o cerrado' : t.pulpas ? `${num(t.pulpas)} pulpas` : 'Sin entregar';
  const pagos = (pa.pagos || []).map((p, k) => `<li><span>${METODOS[p.metodo]}${p.ref ? ` · ref. ${esc(p.ref)}` : ''}</span>
    <b>${p.metodo === 'efectivo_usd' ? usd(p.monto) : bs(p.monto)}</b>
    ${lectura ? '' : `<button class="btn-x" data-a="quitarPago" data-i="${i}" data-k="${k}" aria-label="Quitar pago">×</button>`}</li>`).join('');
  return `<article class="parada ${abre ? 'abierta' : ''} ${pa.noEstaba ? 'ausente' : ''} ${t.pulpas ? 'hecha' : ''}" id="parada-${i}">
    <button class="parada-cab" data-a="abrirParada" data-i="${i}" aria-expanded="${abre}">
      <span class="orden">${i + 1}</span>
      <span class="pc-nombre"><strong>${esc(pa.nombre)}</strong><small>${estadoTxt}</small></span>
      <span class="pc-total">${t.pulpas ? (t.sinPrecio && !t.usd ? '<small>sin precio</small>' : `<b>${usd(t.usd)}</b>`) : ''}${t.debe > 0 ? `<small class="rojo">debe ${usd(t.debe)}</small>` : t.pulpas && t.pagado ? '<small class="verde">pagó</small>' : ''}</span>
    </button>
    ${abre ? `<div class="parada-cuerpo">
      ${pa.noEstaba ? '' : `<div class="sabores">${productosPlanilla().map((p) => filaSabor(r, i, p, lectura)).join('')}</div>`}
      <div class="parada-total">
        <div><span>Total</span><b>${num(t.pulpas)} pulpas</b></div>
        <div><span>Monto</span>${t.usd ? dinero(t.usd) : '<b>–</b>'}${t.sinPrecio ? `<small class="nota-precio">${t.sinPrecio} sin precio</small>` : ''}</div>
        <div><span>Pagó</span>${dinero(t.pagado)}</div>
        <div class="${t.debe ? 'rojo' : ''}"><span>Quedó debiendo</span>${dinero(t.debe)}</div>
      </div>
      ${pagos ? `<ul class="pagos">${pagos}</ul>` : ''}
      ${lectura ? (pa.nota ? `<p class="nota">${esc(pa.nota)}</p>` : '') : `<div class="parada-acciones">
        <button class="btn btn-verde" data-a="pago" data-i="${i}">Registrar pago</button>
        <label class="casilla"><input type="checkbox" data-c="noEstaba" data-i="${i}" ${pa.noEstaba ? 'checked' : ''}><span>No estaba o cerrado</span></label>
      </div>
      <div class="campo"><label for="nota-${i}">Nota</label><input id="nota-${i}" value="${esc(pa.nota || '')}" data-c="nota" data-i="${i}" placeholder="Ej.: pasar el jueves"></div>
      ${i + 1 < r.paradas.length ? `<button class="btn btn-suave" data-a="abrirParada" data-i="${i + 1}">Siguiente: ${esc(r.paradas[i + 1].nombre)}</button>` : ''}`}
    </div>` : ''}
  </article>`;
}

function barraTotales(r) {
  const t = totalRuta(r);
  return `<div class="ruta-totales" id="ruta-totales">
    <div><span>Pulpas</span><b>${num(t.pulpas)}</b></div>
    <div><span>Vendido</span><b>${usd(t.usd)}</b></div>
    <div><span>Cobrado</span><b>${usd(t.pagado)}</b></div>
    <div class="${t.debe ? 'rojo' : ''}"><span>Por cobrar</span><b>${usd(t.debe)}</b></div>
  </div>`;
}

function planillaRuta(r) {
  const prods = productosPlanilla();
  const lectura = r.estado === 'terminada';
  const cols = [{ t: 'Clientes' }, ...prods.map((p) => ({ t: p.nombre, color: colorDe(p.id), num: 1, vertical: 1 })), { t: 'Total pulpas', num: 1, vertical: 1 }, { t: 'Monto', num: 1 }, { t: 'Pagó', num: 1 }, { t: 'Debe', num: 1 }];
  const filas = r.paradas.map((pa, i) => {
    const t = totalParada(pa);
    return {
      attrs: pa.noEstaba ? 'class="ausente"' : '',
      celdas: [`<span class="pl-cli">${esc(pa.nombre)}</span>`,
        ...prods.map((p) => lectura || pa.noEstaba ? (pa.cant[p.id] || '–') : `<input class="celda" inputmode="numeric" value="${pa.cant[p.id] || ''}" data-c="cantTxt" data-i="${i}" data-p="${p.id}" aria-label="${esc(pa.nombre)}, ${esc(p.nombre)}">`),
        `<b data-tot="p${i}">${t.pulpas || ''}</b>`, `<span data-tot="u${i}">${t.usd ? usd(t.usd) : ''}</span>`,
        lectura ? usd(t.pagado) : `<button class="link" data-a="pago" data-i="${i}" data-tot="g${i}">${t.pagado ? usd(t.pagado) : 'Cobrar'}</button>`,
        `<span data-tot="d${i}" class="${t.debe ? 'rojo' : ''}">${t.debe ? usd(t.debe) : ''}</span>`],
    };
  });
  const T = totalRuta(r);
  const tot = ['Totales', ...prods.map((p, k) => `<b data-tot="s${k}">${T.porProducto[p.id] || ''}</b>`), `<b data-tot="tp">${num(T.pulpas)}</b>`, `<b data-tot="tu">${usd(T.usd)}</b>`, `<b data-tot="tg">${usd(T.pagado)}</b>`, `<b data-tot="td">${usd(T.debe)}</b>`];
  return `<div class="hoja-papel">
    <div class="papel-cab"><span>Ruta: <b>${esc(r.nombre)}</b></span><span>Fecha del despacho: <b>${fechaLarga(r.fecha)}</b></span></div>
    ${planilla(cols, filas, tot, { clase: 'pl-ruta' })}</div>`;
}

function vistaRuta(r) {
  const pl = ui.enPlanilla('ruta');
  const lectura = r.estado === 'terminada';
  if (abierta === null && !lectura) {
    const k = r.paradas.findIndex((pa) => !totalParada(pa).pulpas && !pa.noEstaba);
    abierta = k === -1 ? null : k;
  }
  return `${cabecera(r.nombre, { atras: '#/ruta' })}
    <div class="sub-fila"><p class="sub-cab">${fechaLarga(r.fecha)}${lectura ? ', terminada' : ''}</p>${botonModo('ruta', pl)}</div>
    ${barraTotales(r)}
    ${pl ? planillaRuta(r) : `<div class="paradas">${r.paradas.map((_, i) => tarjeta(r, i)).join('')}</div>`}
    ${lectura ? `<div class="acciones-pie">
        <a class="btn btn-primario" href="#/ruta/${r.id}/resumen">Ver resumen del día</a>
        <button class="btn btn-suave" data-a="reabrir">Reabrir para corregir</button></div>`
      : `<div class="acciones-pie">
        <button class="btn btn-suave" data-a="agregarCliente">${icono('mas1')} Agregar cliente</button>
        <button class="btn btn-primario btn-grande" data-a="terminar">Terminar ruta</button>
        <button class="btn btn-texto rojo" data-a="borrarRuta">Borrar esta ruta</button></div>`}`;
}

// ---------- Resumen del día ----------
function textoResumen(r) {
  const t = totalRuta(r);
  const f = fechaLarga(r.fecha);
  const lineas = [`*NATURANDES*`, `Ruta ${r.nombre}`, f.charAt(0).toUpperCase() + f.slice(1), '',
    `Clientes visitados: ${t.visitados} de ${r.paradas.length}`, `Pulpas entregadas: ${num(t.pulpas)}`];
  for (const p of estado.productos) if (t.porProducto[p.id]) lineas.push(`- ${p.nombre}: ${t.porProducto[p.id]}`);
  lineas.push('', `Vendido: ${usd(t.usd)}${t.sinPrecio ? ` (más ${t.sinPrecio} pulpas sin precio)` : ''}`);
  lineas.push(`Cobrado en dólares: ${usd(t.efUsd)}`);
  lineas.push(`Cobrado en bolívares: ${bs(t.efBs + t.pm)}${t.pm ? ` (pago móvil ${bs(t.pm)})` : ''}`);
  lineas.push(`Total cobrado: ${usd(t.pagado)}`, `Quedó por cobrar: ${usd(t.debe)}`);
  const deben = r.paradas.map((pa) => [pa.nombre, totalParada(pa).debe]).filter(([, d]) => d > 0);
  if (deben.length) { lineas.push('', 'Quedaron debiendo:'); for (const [n, d] of deben) lineas.push(`- ${n}: ${usd(d)}`); }
  const fuera = r.paradas.filter((pa) => pa.noEstaba).map((pa) => pa.nombre);
  if (fuera.length) lineas.push('', `No estaban: ${fuera.join(', ')}`);
  return lineas.join('\n');
}

function resumen(r) {
  const t = totalRuta(r);
  const max = Math.max(1, ...Object.values(t.porProducto));
  const barras = estado.productos.filter((p) => t.porProducto[p.id]).map((p) => `<li style="--c:${colorDe(p.id)};--w:${(t.porProducto[p.id] / max) * 100}%">
    <span>${esc(p.nombre)}</span><i></i><b>${t.porProducto[p.id]}</b></li>`).join('');
  const deben = r.paradas.map((pa, i) => [pa, totalParada(pa).debe, i]).filter(([, d]) => d > 0);
  return `${cabecera('Resumen del día', { atras: `#/ruta/${r.id}` })}
    <p class="sub-cab">${esc(r.nombre)}, ${fechaLarga(r.fecha)}</p>
    <section class="resumen-grande">
      <div class="rg-pulpas"><b>${num(t.pulpas)}</b><span>pulpas entregadas a ${t.visitados} de ${r.paradas.length} clientes</span></div>
      <dl class="rg-dinero">
        <div><dt>Vendido</dt><dd>${dinero(t.usd)}</dd></div>
        <div><dt>Cobrado en $</dt><dd><span class="dinero"><b>${usd(t.efUsd)}</b></span></dd></div>
        <div><dt>Cobrado en Bs</dt><dd><span class="dinero"><b>${bs(t.efBs + t.pm)}</b>${t.pm ? `<small>pago móvil ${bs(t.pm)}</small>` : ''}</span></dd></div>
        <div class="${t.debe ? 'rojo' : ''}"><dt>Quedó por cobrar</dt><dd>${dinero(t.debe)}</dd></div>
      </dl>
      ${t.sinPrecio ? `<p class="alerta">${t.sinPrecio} pulpas no tienen precio todavía, así que no entran en el monto. Ponles precio en <a href="#/productos">Productos</a>.</p>` : ''}
    </section>
    <section class="bloque"><h2>Pulpas por sabor</h2><ul class="barras">${barras || '<li class="vacio">No se entregaron pulpas.</li>'}</ul></section>
    ${deben.length ? `<section class="bloque"><h2>Quedaron debiendo</h2><ul class="lista-simple">${deben.map(([pa, d]) => `<li><span>${esc(pa.nombre)}</span>${dinero(d)}</li>`).join('')}</ul></section>` : ''}
    <div class="acciones-pie">
      <a class="btn btn-wa btn-grande" href="${enlaceWa(textoResumen(r))}" target="_blank" rel="noopener">${icono('wa')} Compartir por WhatsApp</a>
      <a class="btn btn-suave" href="#/ruta/${r.id}">Ver la ruta cliente por cliente</a>
      <a class="btn btn-texto" href="#/ruta">Volver a Ruta</a></div>`;
}

// ---------- Cambios ----------
function ponerCant(i, pid, n) {
  const r = buscar(rutaId);
  r.paradas[i].cant[pid] = Math.max(0, Math.round(n) || 0);
  if (!r.paradas[i].cant[pid]) delete r.paradas[i].cant[pid];
  if (r.paradas[i].cant[pid]) r.paradas[i].noEstaba = false;
  guardar();
}

function repintar(i, completo = false) {
  const r = buscar(rutaId);
  if (ui.enPlanilla('ruta')) {
    const t = totalParada(r.paradas[i]);
    const set = (k, v) => { const el = document.querySelector(`[data-tot="${k}"]`); if (el) el.textContent = v; };
    set('p' + i, t.pulpas || ''); set('u' + i, t.usd ? usd(t.usd) : ''); set('d' + i, t.debe ? usd(t.debe) : '');
    set('g' + i, t.pagado ? usd(t.pagado) : 'Cobrar');
    const T = totalRuta(r);
    productosPlanilla().forEach((p, k) => set('s' + k, T.porProducto[p.id] || ''));
    set('tp', num(T.pulpas)); set('tu', usd(T.usd)); set('tg', usd(T.pagado)); set('td', usd(T.debe));
  } else {
    const viejo = document.getElementById('parada-' + i);
    if (!viejo) return;
    const tmp = document.createElement('div');
    tmp.innerHTML = tarjeta(r, i);
    const nuevo = tmp.firstElementChild;
    const filasV = viejo.querySelectorAll('.fila-sabor'), filasN = nuevo.querySelectorAll('.fila-sabor');
    if (completo || filasV.length !== filasN.length) { viejo.replaceWith(nuevo); }
    else {
      // Cambio suave: no se reemplazan los botones, así no se pierde el toque ni el foco
      viejo.className = nuevo.className;
      for (const sel of ['.parada-cab', '.parada-total']) { const a = viejo.querySelector(sel), b = nuevo.querySelector(sel); if (a && b) a.replaceWith(b); }
      filasV.forEach((f, k) => {
        const g = filasN[k];
        f.className = g.className;
        const inp = f.querySelector('input'), inpN = g.querySelector('input');
        if (inp && document.activeElement !== inp) inp.value = inpN.value;
        const menos = f.querySelector('[data-d="-1"]');
        if (menos) menos.disabled = g.querySelector('[data-d="-1"]').disabled;
      });
    }
  }
  document.getElementById('ruta-totales').outerHTML = barraTotales(r);
}

let rutaId = null;

function hojaPago(i) {
  const r = buscar(rutaId);
  const pa = r.paradas[i];
  const t = totalParada(pa);
  const t$ = tasa();
  abrirHoja(`Pago de ${pa.nombre}`, `
    <p class="texto-hoja">Lleva ${num(t.pulpas)} pulpas por ${usd(t.usd)}${t$ ? ` (${bs(t.usd * t$)})` : ''}. Ya pagó ${usd(t.pagado)}.</p>
    <fieldset class="metodos"><legend>¿Cómo pagó?</legend>
      ${Object.entries(METODOS).map(([k, v], n) => `<label><input type="radio" name="metodo" value="${k}" ${n === 0 ? 'checked' : ''}><span>${v}</span></label>`).join('')}
    </fieldset>
    <div class="campo"><label for="f-monto">Monto <span data-moneda>en $</span></label>
      <div class="monto-fila"><input id="f-monto" name="monto" inputmode="decimal" required autocomplete="off" placeholder="0">
      <button type="button" class="btn btn-suave" data-todo>Pagó todo</button></div>
      <small class="ayuda" data-equiv></small></div>
    <div class="solo-pm" hidden>${campo('ref', 'Referencia')}${selector('banco', 'Banco', BANCOS)}</div>`, {
    boton: 'Guardar pago',
    enviar: (d) => {
      const monto = leerNumero(d.monto);
      if (!monto) { aviso('Escribe el monto'); return false; }
      if (d.metodo !== 'efectivo_usd' && !tasa()) { aviso('Falta la tasa del día. Escríbela en Inicio.'); return false; }
      pa.pagos = pa.pagos || [];
      pa.pagos.push(armarPago(d.metodo, monto, { ref: d.ref, banco: d.banco, fecha: r.fecha }));
      guardar(); repintar(i, true); aviso('Pago guardado');
    },
  });
  const f = document.querySelector('#hoja form');
  const actualizar = () => {
    const m = f.metodo.value;
    f.querySelector('[data-moneda]').textContent = m === 'efectivo_usd' ? 'en $' : 'en Bs';
    f.querySelector('.solo-pm').hidden = m !== 'pago_movil';
    const v = leerNumero(f.monto.value);
    f.querySelector('[data-equiv]').textContent = v && t$ ? (m === 'efectivo_usd' ? `Son ${bs(v * t$)}` : `Son ${usd(v / t$)}`) : '';
  };
  f.addEventListener('input', actualizar);
  f.querySelector('[data-todo]').addEventListener('click', () => {
    const falta = Math.max(0, t.usd - t.pagado);
    f.monto.value = f.metodo.value === 'efectivo_usd' ? redondear(falta) : redondear(falta * t$);
    actualizar();
  });
}

function terminar(r) {
  r.tasa = tasa();
  for (const pa of r.paradas) {
    const t = totalParada(pa);
    for (const p of pa.pagos || []) if (p.metodo === 'pago_movil') {
      estado.pagosMoviles.push({ id: uid(), fecha: r.fecha, ref: p.ref, banco: p.banco, monto: p.monto, usd: p.usd, quien: pa.nombre, verificado: false, rutaId: r.id });
    }
    if (t.debe > 0) estado.cobros.push({ id: uid(), clienteId: pa.clienteId, nombre: pa.nombre, fecha: r.fecha, rutaId: r.id, montoUsd: t.debe, detalle: `Ruta ${r.nombre}`, abonos: [] });
    // Si pagó de más, se abona a lo que debía de antes
    let sobra = t.aFavor;
    if (sobra > 0) {
      const viejas = estado.cobros.filter((c) => c.clienteId === pa.clienteId && c.rutaId !== r.id && saldoCobro(c) > 0).sort((a, b) => a.fecha.localeCompare(b.fecha));
      for (const c of viejas) {
        if (sobra <= 0) break;
        const ab = Math.min(sobra, saldoCobro(c));
        c.abonos.push({ fecha: r.fecha, usd: redondear(ab), metodo: 'En la ruta', monto: redondear(ab), enRuta: true, rutaId: r.id });
        sobra -= ab;
      }
    }
  }
  r.estado = 'terminada';
  r.terminadaEn = new Date().toISOString();
}

function reabrir(r) {
  estado.cobros = estado.cobros.filter((c) => c.rutaId !== r.id);
  for (const c of estado.cobros) c.abonos = (c.abonos || []).filter((a) => !(a.enRuta && a.rutaId === r.id));
  estado.pagosMoviles = estado.pagosMoviles.filter((p) => p.rutaId !== r.id);
  r.estado = 'abierta';
}

export default {
  render([id, sub]) {
    if (!id) { rutaId = null; abierta = null; return lista(); }
    const r = buscar(id);
    if (!r) return `${cabecera('Ruta', { atras: '#/ruta' })}<p class="vacio">Esa ruta ya no existe.</p>`;
    if (rutaId !== id) { rutaId = id; abierta = null; }
    return sub === 'resumen' ? resumen(r) : vistaRuta(r);
  },
  acciones: {
    nueva() {
      const nombres = [...new Set([RUTA_BASE, ...estado.clientes.map((c) => c.ruta).filter(Boolean), ...estado.rutas.map((r) => r.nombre)])];
      abrirHoja('Nueva ruta', `${selector('nombre', 'Ruta', [...nombres, ['__otra', 'Otra ruta nueva']])}
        <div data-otra hidden>${campo('otra', 'Nombre de la ruta nueva')}</div>
        ${campo('fecha', 'Fecha del despacho', { tipo: 'date', valor: hoy(), req: true })}`, {
        boton: 'Empezar ruta',
        enviar: (d) => {
          const nombre = d.nombre === '__otra' ? (d.otra || '').trim() : d.nombre;
          if (!nombre) { aviso('Escribe el nombre de la ruta'); return false; }
          const cls = estado.clientes.filter((c) => c.ruta === nombre && !c.inactivo).sort((a, b) => a.orden - b.orden);
          const r = { id: uid(), nombre, fecha: d.fecha || hoy(), estado: 'abierta', paradas: cls.map((c) => ({ clienteId: c.id, nombre: c.nombre, cant: {}, pagos: [], noEstaba: false, nota: '' })) };
          estado.rutas.push(r); guardar();
          ir('#/ruta/' + r.id);
        },
      });
      const f = document.querySelector('#hoja form');
      f.nombre.addEventListener('change', () => { f.querySelector('[data-otra]').hidden = f.nombre.value !== '__otra'; });
    },
    abrir(el) { ir(`#/ruta/${el.dataset.id}/resumen`); },
    abrirParada(el) {
      const i = Number(el.dataset.i);
      abierta = abierta === i && el.classList.contains('parada-cab') ? null : i;
      refrescar();
      if (abierta !== null) document.getElementById('parada-' + abierta)?.scrollIntoView({ block: 'start', behavior: 'smooth' });
    },
    cant(el) {
      const i = Number(el.dataset.i), pid = el.dataset.p;
      const r = buscar(rutaId);
      ponerCant(i, pid, (r.paradas[i].cant[pid] || 0) + Number(el.dataset.d));
      repintar(i);
      document.querySelector(`#parada-${i} [data-a="cant"][data-p="${pid}"][data-d="${el.dataset.d}"]`)?.focus({ preventScroll: true });
    },
    pago(el) { hojaPago(Number(el.dataset.i)); },
    quitarPago(el) {
      const r = buscar(rutaId); const i = Number(el.dataset.i);
      r.paradas[i].pagos.splice(Number(el.dataset.k), 1); guardar(); repintar(i, true);
    },
    agregarCliente() {
      const r = buscar(rutaId);
      abrirHoja('Agregar cliente', `${campo('nombre', 'Nombre del cliente', { req: true })}${campo('telefono', 'Teléfono (opcional)', { tipo: 'tel' })}
        <label class="casilla"><input type="checkbox" name="fijo" checked><span>Que salga siempre en la ruta ${esc(r.nombre)}</span></label>`, {
        boton: 'Agregar',
        enviar: (d) => {
          const nombre = d.nombre.trim();
          if (!nombre) return false;
          const c = { id: uid(), nombre, telefono: d.telefono || '', ruta: d.fijo ? r.nombre : '', orden: estado.clientes.length + 1 };
          estado.clientes.push(c);
          r.paradas.push({ clienteId: c.id, nombre, cant: {}, pagos: [], noEstaba: false, nota: '' });
          abierta = r.paradas.length - 1;
          guardar(); refrescar();
          document.getElementById('parada-' + abierta)?.scrollIntoView({ block: 'start' });
        },
      });
    },
    async terminar() {
      const r = buscar(rutaId);
      const t = totalRuta(r);
      if (!(await confirmar(`Vas a cerrar la ruta con ${num(t.pulpas)} pulpas entregadas. Salen del inventario y lo que quedó debiendo pasa a Cobros.`, 'Terminar ruta'))) return;
      terminar(r); await guardar();
      ir(`#/ruta/${r.id}/resumen`);
    },
    async reabrir() {
      const r = buscar(rutaId);
      if (!(await confirmar('La ruta vuelve a quedar abierta para corregirla. Sus deudas salen de Cobros hasta que la termines otra vez.', 'Reabrir'))) return;
      reabrir(r); abierta = null; await guardar(); refrescar();
    },
    async borrarRuta() {
      const r = buscar(rutaId);
      if (!(await confirmar(`Se borra la ruta ${r.nombre} del ${fechaCorta(r.fecha)} con todo lo anotado.`, 'Borrar ruta'))) return;
      estado.rutas = estado.rutas.filter((x) => x !== r); await guardar(); ir('#/ruta');
    },
  },
  cambios: {
    cantTxt(el) { const i = Number(el.dataset.i); ponerCant(i, el.dataset.p, leerNumero(el.value)); repintar(i); },
    noEstaba(el) { const r = buscar(rutaId); const i = Number(el.dataset.i); r.paradas[i].noEstaba = el.checked; guardar(); repintar(i, true); },
    nota(el) { const r = buscar(rutaId); r.paradas[Number(el.dataset.i)].nota = el.value.trim(); guardar(); },
  },
};
