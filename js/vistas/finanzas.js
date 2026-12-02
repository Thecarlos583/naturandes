// Mis finanzas: lo personal de ella, aparte del negocio. Ingresos, gastos, ocio y ahorros en dólares.
import { estado, guardar } from '../db.js';
import { esc, uid, hoy, fechaCorta, usd, bs, redondear, leerNumero, mesDe, suma } from '../util.js';
import { usdDe, tasa } from '../calc.js';
import { cabecera, dinero, icono, planilla, botonModo, selectorMes, abrirHoja, aviso, confirmar, campo, campoMonto, montoForm, setOculto, estaOculto } from '../ui.js';
import { refrescar, ui } from '../app.js';

let pestana = 'mes';
const TIPOS = { ingreso: 'Ingreso', gasto: 'Gasto', ocio: 'Ocio' };
const oc = (u) => dinero(u, { ocultable: true });
const ocTxt = (t) => (estaOculto() ? '••••' : t);

function vistaMes(mes) {
  const lista = estado.finanzas.filter((f) => mesDe(f.fecha) === mes).sort((a, b) => b.fecha.localeCompare(a.fecha));
  const ing = suma(lista.filter((f) => f.tipo === 'ingreso'), (f) => f.usd);
  const gas = suma(lista.filter((f) => f.tipo === 'gasto'), (f) => f.usd);
  const ocio = suma(lista.filter((f) => f.tipo === 'ocio'), (f) => f.usd);
  const queda = ing - gas - ocio;
  const pl = ui.enPlanilla('finanzas');
  const cuerpo = pl
    ? planilla([{ t: 'Fecha' }, { t: 'Tipo' }, { t: 'Detalle' }, { t: 'Entra', num: 1 }, { t: 'Sale', num: 1 }, { t: '' }],
      lista.map((f) => [fechaCorta(f.fecha), TIPOS[f.tipo], esc(f.detalle), f.tipo === 'ingreso' ? ocTxt(usd(f.usd)) : '', f.tipo !== 'ingreso' ? ocTxt(usd(f.usd)) : '', `<button class="link" data-a="borrar" data-id="${f.id}">Borrar</button>`]),
      ['Total', '', '', ocTxt(usd(ing)), ocTxt(usd(gas + ocio)), ''], { vacio: 'Nada anotado este mes.' })
    : lista.length ? `<ul class="movs">${lista.map((f) => `<li class="${f.tipo === 'ingreso' ? 'entra' : 'sale'} ${f.tipo}">
        <span><strong>${esc(f.detalle || TIPOS[f.tipo])}</strong><small>${TIPOS[f.tipo]}, ${fechaCorta(f.fecha)}</small></span>
        <b>${estaOculto() ? '••••' : (f.tipo === 'ingreso' ? '+' : '−') + usd(f.usd)}</b><button class="btn-x" data-a="borrar" data-id="${f.id}" aria-label="Borrar">×</button></li>`).join('')}</ul>`
      : '<p class="vacio">Nada anotado este mes.</p>';
  return `<section class="tres-cifras cuatro">
      <div><span>Ingresos</span>${oc(ing)}</div><div><span>Gastos</span>${oc(gas)}</div>
      <div><span>Ocio</span>${oc(ocio)}</div><div class="${queda < 0 ? 'rojo' : 'verde'}"><span>${queda < 0 ? 'Faltó' : 'Quedó'}</span>${oc(Math.abs(queda))}</div></section>
    <div class="tres-botones">${Object.entries(TIPOS).map(([k, t]) => `<button class="btn ${k === 'ingreso' ? 'btn-verde' : 'btn-suave'}" data-a="nuevo" data-t="${k}">${icono('mas1')} ${t}</button>`).join('')}</div>
    <div class="bloque-cab"><h2>Detalle del mes</h2>${botonModo('finanzas', pl)}</div>${cuerpo}`;
}

function vistaAhorros(mes) {
  const todos = [...estado.ahorros].sort((a, b) => b.fecha.localeCompare(a.fecha));
  const lista = todos.filter((a) => mesDe(a.fecha) === mes);
  const totUsd = suma(todos, (a) => a.usd), totBs = suma(todos, (a) => a.bs);
  const pl = ui.enPlanilla('ahorros');
  const cuerpo = pl
    ? planilla([{ t: 'Fecha' }, { t: 'Bs pagados', num: 1 }, { t: '$ recibidos', num: 1 }, { t: 'Tasa', num: 1 }, { t: '' }],
      lista.map((a) => [fechaCorta(a.fecha), ocTxt(bs(a.bs)), ocTxt(usd(a.usd)), bs(a.bs / a.usd), `<button class="link" data-a="borrarAhorro" data-id="${a.id}">Borrar</button>`]),
      ['Total del mes', ocTxt(bs(suma(lista, (a) => a.bs))), ocTxt(usd(suma(lista, (a) => a.usd))), '', ''], { vacio: 'No compraste dólares este mes.' })
    : lista.length ? `<ul class="movs">${lista.map((a) => `<li class="entra"><span><strong>${ocTxt(usd(a.usd))}</strong><small>${fechaCorta(a.fecha)}, pagaste ${ocTxt(bs(a.bs))} a ${bs(a.bs / a.usd)}</small></span>
        <button class="btn-x" data-a="borrarAhorro" data-id="${a.id}" aria-label="Borrar">×</button></li>`).join('')}</ul>` : '<p class="vacio">No compraste dólares este mes.</p>';
  return `<section class="tres-cifras">
      <div class="verde"><span>Ahorrado en total</span><b class="grande">${ocTxt(usd(totUsd))}</b></div>
      <div><span>Pagaste en total</span><b>${ocTxt(bs(totBs))}</b></div>
      <div><span>Tasa promedio</span><b>${totUsd ? bs(totBs / totUsd) : '–'}</b></div></section>
    <button class="btn btn-verde btn-grande" data-a="ahorro">${icono('mas1')} Compré dólares</button>
    <div class="bloque-cab"><h2>Compras de dólares del mes</h2>${botonModo('ahorros', pl)}</div>${cuerpo}`;
}

export default {
  render() {
    const mes = ui.mesDe('finanzas');
    return `${cabecera('Mis finanzas', { atras: '#/mas', extra: `<button class="btn-redondo" data-a="ojo" aria-label="${estaOculto() ? 'Mostrar montos' : 'Ocultar montos'}" aria-pressed="${estaOculto()}">${icono(estaOculto() ? 'ojoNo' : 'ojo')}</button>` })}
      <div class="pestanas" role="tablist">${[['mes', 'Ingresos y gastos'], ['ahorros', 'Ahorros']].map(([k, t]) => `<button role="tab" aria-selected="${pestana === k}" data-a="pestana" data-p="${k}">${t}</button>`).join('')}</div>
      ${selectorMes(mes, 'finanzas')}
      ${pestana === 'mes' ? vistaMes(mes) : vistaAhorros(mes)}`;
  },
  acciones: {
    ojo() { setOculto(!estaOculto()); refrescar(); },
    pestana(el) { pestana = el.dataset.p; refrescar(); },
    nuevo(el) {
      const t = el.dataset.t;
      abrirHoja(TIPOS[t], `${campo('detalle', 'Qué fue', { req: true, extra: `placeholder="${t === 'ingreso' ? 'Ej.: venta de pulpas, sueldo' : t === 'ocio' ? 'Ej.: salida a comer' : 'Ej.: mercado, luz de la casa'}"` })}
        ${campoMonto('monto')}${campo('fecha', 'Fecha', { tipo: 'date', valor: hoy() })}`, {
        enviar: (d) => {
          const { monto, moneda } = montoForm(d, 'monto');
          const u = usdDe(monto, moneda);
          if (!u) { aviso(moneda === 'bs' && !tasa() ? 'Falta la tasa del día' : 'Escribe el monto'); return false; }
          estado.finanzas.push({ id: uid(), fecha: d.fecha || hoy(), tipo: t, detalle: d.detalle.trim(), usd: redondear(u), monto, moneda });
          guardar(); refrescar();
        },
      });
    },
    ahorro() {
      abrirHoja('Compré dólares', `${campo('bs', 'Bolívares que pagaste', { req: true, extra: 'inputmode="decimal"' })}
        ${campo('usd', 'Dólares que recibiste', { req: true, extra: 'inputmode="decimal"' })}<p class="ayuda" data-tasa></p>
        ${campo('fecha', 'Fecha', { tipo: 'date', valor: hoy() })}`, {
        enviar: (d) => {
          const b = leerNumero(d.bs), u = leerNumero(d.usd);
          if (!b || !u) { aviso('Pon los bolívares y los dólares'); return false; }
          estado.ahorros.push({ id: uid(), fecha: d.fecha || hoy(), bs: b, usd: u });
          guardar(); refrescar();
        },
      });
      const f = document.querySelector('#hoja form');
      f.addEventListener('input', () => { const b = leerNumero(f.bs.value), u = leerNumero(f.usd.value); f.querySelector('[data-tasa]').textContent = b && u ? `Te salió a ${bs(b / u)} por dólar` : ''; });
    },
    async borrar(el) {
      const x = estado.finanzas.find((f) => f.id === el.dataset.id);
      if (!(await confirmar(`Se borra «${x.detalle}».`, 'Borrar'))) return;
      estado.finanzas = estado.finanzas.filter((f) => f !== x); guardar(); refrescar();
    },
    async borrarAhorro(el) {
      if (!(await confirmar('Se borra esta compra de dólares.', 'Borrar'))) return;
      estado.ahorros = estado.ahorros.filter((f) => f.id !== el.dataset.id); guardar(); refrescar();
    },
  },
};
