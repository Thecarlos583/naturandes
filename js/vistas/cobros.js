// Cobros: quién le debe (la deuda más vieja primero), abonos, pagos móviles por verificar y lo que ella debe.
import { estado, guardar } from '../db.js';
import { esc, uid, hoy, fechaCorta, diasEntre, usd, bs, redondear, leerNumero, enlaceWa, suma } from '../util.js';
import { saldoCobro, saldoDeuda, armarPago, METODOS, tasa, usdDe } from '../calc.js';
import { cabecera, dinero, dineroTxt, icono, planilla, botonModo, abrirHoja, aviso, confirmar, campo, campoMonto, selector, montoForm } from '../ui.js';
import { BANCOS } from '../inicial.js';
import { refrescar, ui } from '../app.js';

let pestana = 'deben';
let abierto = null;

// Agrupa las cuentas abiertas por cliente
function deudores() {
  const g = new Map();
  for (const c of estado.cobros) {
    const s = saldoCobro(c);
    if (s <= 0.009) continue;
    const k = c.clienteId || 'n:' + c.nombre;
    if (!g.has(k)) g.set(k, { k, clienteId: c.clienteId, nombre: c.nombre, cuentas: [], saldo: 0, desde: c.fecha });
    const d = g.get(k);
    d.cuentas.push(c); d.saldo = redondear(d.saldo + s);
    if (c.fecha < d.desde) d.desde = c.fecha;
  }
  return [...g.values()].sort((a, b) => a.desde.localeCompare(b.desde));
}

const telDe = (clienteId) => estado.clientes.find((c) => c.id === clienteId)?.telefono || '';

function msjCobro(d) {
  return `Buenas, ${d.nombre}. Le escribe Naturandes. Le recuerdo con cariño que tiene pendiente ${dineroTxt(d.saldo)} de las pulpas${d.cuentas.length === 1 ? ` del ${fechaCorta(d.desde)}` : ''}. Cuando pueda nos avisa. ¡Muchas gracias!`;
}

function vistaDeben() {
  const ds = deudores();
  const pl = ui.enPlanilla('cobros');
  const total = suma(ds, (d) => d.saldo);
  const cuerpo = pl
    ? planilla([{ t: 'Cliente' }, { t: 'Desde' }, { t: 'Días', num: 1 }, { t: 'Debe $', num: 1 }, { t: 'Debe Bs', num: 1 }, { t: '' }],
      ds.map((d) => [esc(d.nombre), fechaCorta(d.desde), diasEntre(d.desde, hoy()), usd(d.saldo), tasa() ? bs(d.saldo * tasa()) : '', `<button class="link" data-a="abonar" data-k="${esc(d.k)}">Abonar</button>`]),
      ['Total', '', '', usd(total), tasa() ? bs(total * tasa()) : '', ''], { vacio: 'Nadie te debe. Cuando una ruta termine con deudas, salen aquí.' })
    : ds.length ? `<ul class="deudores">${ds.map((d) => {
      const dias = diasEntre(d.desde, hoy());
      const abre = abierto === d.k;
      return `<li class="${dias > 15 ? 'vieja' : ''}">
        <button class="deudor-cab" data-a="abrir" data-k="${esc(d.k)}" aria-expanded="${abre}">
          <span><strong>${esc(d.nombre)}</strong><small>${dias === 0 ? 'Desde hoy' : `Desde el ${fechaCorta(d.desde)}, hace ${dias} ${dias === 1 ? 'día' : 'días'}`}</small></span>
          ${dinero(d.saldo, { clase: 'der' })}</button>
        ${abre ? `<ul class="cuentas">${d.cuentas.map((c) => `<li><span>${fechaCorta(c.fecha)} · ${esc(c.detalle || '')}</span><span>${usd(c.montoUsd)}${c.abonos?.length ? `, abonó ${usd(suma(c.abonos, (a) => a.usd))}` : ''}</span></li>`).join('')}</ul>` : ''}
        <div class="deudor-acc">
          <button class="btn btn-verde" data-a="abonar" data-k="${esc(d.k)}">Registrar abono</button>
          <a class="btn btn-wa" href="${enlaceWa(msjCobro(d), telDe(d.clienteId))}" target="_blank" rel="noopener">${icono('wa')} Cobrar</a>
        </div></li>`;
    }).join('')}</ul>` : '<p class="vacio">Nadie te debe. Cuando una ruta termine con deudas, salen aquí.</p>';
  return `<div class="total-seccion"><span>Te deben en total</span>${dinero(total)}</div>
    <div class="bloque-cab"><h2>Clientes que deben</h2>${botonModo('cobros', pl)}</div>${cuerpo}
    <button class="btn btn-suave" data-a="nuevaDeuda">${icono('mas1')} Anotar una deuda vieja</button>`;
}

function vistaPM() {
  const lista = [...estado.pagosMoviles].sort((a, b) => b.fecha.localeCompare(a.fecha));
  const pl = ui.enPlanilla('pm');
  const sinVer = lista.filter((p) => !p.verificado);
  const chk = (p) => `<label class="casilla verif"><input type="checkbox" data-c="verificar" data-id="${p.id}" ${p.verificado ? 'checked' : ''}><span>Verificado</span></label>`;
  const cuerpo = pl
    ? planilla([{ t: 'Fecha' }, { t: 'De' }, { t: 'Referencia' }, { t: 'Banco' }, { t: 'Monto Bs', num: 1 }, { t: '$', num: 1 }, { t: 'Verificado' }],
      lista.map((p) => [fechaCorta(p.fecha), esc(p.quien), esc(p.ref), esc(p.banco), bs(p.monto), usd(p.usd), chk(p)]),
      ['Total', '', '', '', bs(suma(lista, (p) => p.monto)), usd(suma(lista, (p) => p.usd)), `${sinVer.length} sin ver`], { vacio: 'Los pagos móviles que anotes en la ruta o en un abono salen aquí.' })
    : lista.length ? `<ul class="pms">${lista.map((p) => `<li class="${p.verificado ? 'ok' : ''}">
        <div><strong>${bs(p.monto)}</strong><small>${esc(p.quien)}, ${fechaCorta(p.fecha)}</small><small>Ref. ${esc(p.ref || 'sin referencia')}${p.banco ? `, ${esc(p.banco)}` : ''}</small></div>${chk(p)}</li>`).join('')}</ul>`
      : '<p class="vacio">Los pagos móviles que anotes en la ruta o en un abono salen aquí.</p>';
  return `<div class="total-seccion"><span>Por verificar en el banco</span><b class="grande">${sinVer.length}</b><small>${bs(suma(sinVer, (p) => p.monto))}</small></div>
    <div class="bloque-cab"><h2>Pagos móviles recibidos</h2>${botonModo('pm', pl)}</div>${cuerpo}
    <button class="btn btn-suave" data-a="nuevoPM">${icono('mas1')} Anotar un pago móvil</button>`;
}

function vistaDebo() {
  const ds = [...estado.deudas].sort((a, b) => (saldoDeuda(b) > 0) - (saldoDeuda(a) > 0) || a.fecha.localeCompare(b.fecha));
  const pl = ui.enPlanilla('debo');
  const total = suma(ds, saldoDeuda);
  const cuerpo = pl
    ? planilla([{ t: 'Fecha' }, { t: 'A quién' }, { t: 'Por qué' }, { t: 'Monto', num: 1 }, { t: 'Abonado', num: 1 }, { t: 'Falta', num: 1 }, { t: '' }],
      ds.map((d) => [fechaCorta(d.fecha), esc(d.quien), esc(d.concepto), usd(d.montoUsd), usd(suma(d.abonos, (a) => a.usd)), usd(saldoDeuda(d)), saldoDeuda(d) > 0 ? `<button class="link" data-a="abonarMia" data-id="${d.id}">Abonar</button>` : 'Pagada']),
      ['Total', '', '', usd(suma(ds, (d) => d.montoUsd)), usd(suma(ds, (d) => suma(d.abonos, (a) => a.usd))), usd(total), ''], { vacio: 'Anota aquí lo que le debes a proveedores o empleados.' })
    : ds.length ? `<ul class="deudores">${ds.map((d) => {
      const s = saldoDeuda(d);
      return `<li class="${s > 0 ? '' : 'pagada'}"><div class="deudor-cab"><span><strong>${esc(d.quien)}</strong><small>${esc(d.concepto || '')}, ${fechaCorta(d.fecha)}</small>
        ${d.abonos.length ? `<small>Abonado ${usd(suma(d.abonos, (a) => a.usd))} de ${usd(d.montoUsd)}</small>` : ''}</span>${s > 0 ? dinero(s, { clase: 'der' }) : '<b class="verde">Pagada</b>'}</div>
        <div class="deudor-acc">${s > 0 ? `<button class="btn btn-verde" data-a="abonarMia" data-id="${d.id}">Abonar</button>` : ''}<button class="btn btn-texto" data-a="borrarMia" data-id="${d.id}">Borrar</button></div></li>`;
    }).join('')}</ul>` : '<p class="vacio">Anota aquí lo que le debes a proveedores o empleados.</p>';
  return `<div class="total-seccion"><span>Debes en total</span>${dinero(total)}</div>
    <div class="bloque-cab"><h2>Lo que debo</h2>${botonModo('debo', pl)}</div>${cuerpo}
    <button class="btn btn-suave" data-a="nuevaMia">${icono('mas1')} Anotar lo que debo</button>`;
}

function camposPago(conRef = true) {
  return `<fieldset class="metodos"><legend>¿Cómo pagó?</legend>
    ${Object.entries(METODOS).map(([k, v], n) => `<label><input type="radio" name="metodo" value="${k}" ${n === 0 ? 'checked' : ''}><span>${v}</span></label>`).join('')}</fieldset>
    <div class="campo"><label for="f-monto">Monto <span data-moneda>en $</span></label><input id="f-monto" name="monto" inputmode="decimal" required autocomplete="off" placeholder="0"><small class="ayuda" data-equiv></small></div>
    ${conRef ? `<div class="solo-pm" hidden>${campo('ref', 'Referencia')}${selector('banco', 'Banco', BANCOS)}</div>` : ''}`;
}
function vivoPago(f) {
  const act = () => {
    const m = f.metodo.value, v = leerNumero(f.monto.value), t = tasa();
    f.querySelector('[data-moneda]').textContent = m === 'efectivo_usd' ? 'en $' : 'en Bs';
    const pm = f.querySelector('.solo-pm'); if (pm) pm.hidden = m !== 'pago_movil';
    f.querySelector('[data-equiv]').textContent = v && t ? (m === 'efectivo_usd' ? `Son ${bs(v * t)}` : `Son ${usd(v / t)}`) : '';
  };
  f.addEventListener('input', act); act();
}

export default {
  render() {
    const tabs = [['deben', 'Me deben'], ['pm', 'Pagos móviles'], ['debo', 'Lo que debo']];
    return `${cabecera('Cobros')}
      <div class="pestanas" role="tablist">${tabs.map(([k, t]) => `<button role="tab" aria-selected="${pestana === k}" data-a="pestana" data-p="${k}">${t}</button>`).join('')}</div>
      ${pestana === 'deben' ? vistaDeben() : pestana === 'pm' ? vistaPM() : vistaDebo()}`;
  },
  acciones: {
    pestana(el) { pestana = el.dataset.p; refrescar({ arriba: true }); },
    abrir(el) { abierto = abierto === el.dataset.k ? null : el.dataset.k; refrescar(); },
    abonar(el) {
      const d = deudores().find((x) => x.k === el.dataset.k);
      if (!d) return;
      abrirHoja(`Abono de ${d.nombre}`, `<p class="texto-hoja">Debe ${dineroTxt(d.saldo)}. El abono se descuenta de la deuda más vieja primero.</p>${camposPago()}`, {
        boton: 'Guardar abono',
        enviar: (f) => {
          const monto = leerNumero(f.monto);
          if (!monto) { aviso('Escribe el monto'); return false; }
          if (f.metodo !== 'efectivo_usd' && !tasa()) { aviso('Falta la tasa del día. Escríbela en Inicio.'); return false; }
          const pago = armarPago(f.metodo, monto, { ref: f.ref, banco: f.banco });
          let resta = pago.usd;
          for (const c of [...d.cuentas].sort((a, b) => a.fecha.localeCompare(b.fecha))) {
            if (resta <= 0.009) break;
            const ab = Math.min(resta, saldoCobro(c));
            c.abonos.push({ ...pago, usd: redondear(ab), monto: pago.metodo === 'efectivo_usd' ? redondear(ab) : redondear(ab * (pago.tasa || 0)) });
            resta -= ab;
          }
          if (pago.metodo === 'pago_movil') estado.pagosMoviles.push({ id: uid(), fecha: hoy(), ref: pago.ref, banco: pago.banco, monto: pago.monto, usd: pago.usd, quien: d.nombre, verificado: false });
          guardar(); refrescar();
          aviso(resta > 0.01 ? `Abono guardado. Sobraron ${usd(resta)}` : 'Abono guardado');
        },
      });
      vivoPago(document.querySelector('#hoja form'));
    },
    nuevaDeuda() {
      abrirHoja('Anotar una deuda', `${selector('cliente', 'Cliente', estado.clientes.map((c) => [c.id, c.nombre]))}
        ${campoMonto('monto', { etiqueta: 'Cuánto debe' })}${campo('fecha', 'Desde cuándo', { tipo: 'date', valor: hoy() })}${campo('detalle', 'Detalle (opcional)')}`, {
        enviar: (d) => {
          const { monto, moneda } = montoForm(d, 'monto');
          const u = usdDe(monto, moneda);
          if (!u) { aviso('Escribe el monto'); return false; }
          const c = estado.clientes.find((x) => x.id === d.cliente);
          estado.cobros.push({ id: uid(), clienteId: c.id, nombre: c.nombre, fecha: d.fecha || hoy(), montoUsd: redondear(u), detalle: d.detalle || 'Deuda anotada', abonos: [] });
          guardar(); refrescar(); aviso('Deuda anotada');
        },
      });
    },
    nuevoPM() {
      abrirHoja('Pago móvil recibido', `${campo('quien', 'De quién', { req: true })}${campo('ref', 'Referencia')}${selector('banco', 'Banco', BANCOS)}
        ${campo('monto', 'Monto en Bs', { req: true, extra: 'inputmode="decimal"' })}${campo('fecha', 'Fecha', { tipo: 'date', valor: hoy() })}`, {
        enviar: (d) => {
          const m = leerNumero(d.monto);
          if (!m) { aviso('Escribe el monto'); return false; }
          estado.pagosMoviles.push({ id: uid(), fecha: d.fecha || hoy(), ref: d.ref, banco: d.banco, monto: m, usd: tasa() ? redondear(m / tasa()) : 0, quien: d.quien, verificado: false });
          guardar(); refrescar();
        },
      });
    },
    nuevaMia() {
      abrirHoja('Lo que debo', `${campo('quien', 'A quién', { req: true })}${campo('concepto', 'Por qué (fruta, sueldo...)')}
        ${campoMonto('monto')}${campo('fecha', 'Fecha', { tipo: 'date', valor: hoy() })}`, {
        enviar: (d) => {
          const { monto, moneda } = montoForm(d, 'monto');
          const u = usdDe(monto, moneda);
          if (!u) { aviso('Escribe el monto'); return false; }
          estado.deudas.push({ id: uid(), quien: d.quien.trim(), concepto: d.concepto, fecha: d.fecha || hoy(), montoUsd: redondear(u), abonos: [] });
          guardar(); refrescar();
        },
      });
    },
    abonarMia(el) {
      const d = estado.deudas.find((x) => x.id === el.dataset.id);
      abrirHoja(`Abono a ${d.quien}`, `<p class="texto-hoja">Falta ${dineroTxt(saldoDeuda(d))}.</p>${campoMonto('monto')}${campo('fecha', 'Fecha', { tipo: 'date', valor: hoy() })}`, {
        boton: 'Guardar abono',
        enviar: (f) => {
          const { monto, moneda } = montoForm(f, 'monto');
          const u = usdDe(monto, moneda);
          if (!u) { aviso('Escribe el monto'); return false; }
          d.abonos.push({ fecha: f.fecha || hoy(), usd: redondear(u), monto, moneda });
          guardar(); refrescar();
        },
      });
    },
    async borrarMia(el) {
      const d = estado.deudas.find((x) => x.id === el.dataset.id);
      if (!(await confirmar(`Se borra lo que le debías a ${d.quien}.`, 'Borrar'))) return;
      estado.deudas = estado.deudas.filter((x) => x !== d); guardar(); refrescar();
    },
  },
  cambios: {
    verificar(el) {
      const p = estado.pagosMoviles.find((x) => x.id === el.dataset.id);
      if (p) { p.verificado = el.checked; guardar(); refrescar(); }
    },
  },
};
