// Ganado: cochinos y pollos, aparte de las pulpas. Gastos, ventas y lo que quedó.
import { estado, guardar } from '../db.js';
import { esc, uid, hoy, fechaCorta, usd, num, redondear, leerNumero, mesDe, suma } from '../util.js';
import { usdDe, tasa } from '../calc.js';
import { cabecera, dinero, icono, planilla, botonModo, selectorMes, abrirHoja, aviso, confirmar, campo, campoMonto, selector, montoForm } from '../ui.js';
import { CATEGORIAS_GANADO } from '../inicial.js';
import { refrescar, ui } from '../app.js';

let especie = 'todo';
const ESPECIES = { cochinos: 'Cochinos', pollos: 'Pollos' };

export default {
  render() {
    const mes = ui.mesDe('ganado');
    const lista = estado.ganado.filter((g) => mesDe(g.fecha) === mes && (especie === 'todo' || g.especie === especie)).sort((a, b) => b.fecha.localeCompare(a.fecha));
    const gastos = suma(lista.filter((g) => g.tipo !== 'Venta'), (g) => g.usd);
    const ventas = suma(lista.filter((g) => g.tipo === 'Venta'), (g) => g.usd);
    const gan = ventas - gastos;
    const pl = ui.enPlanilla('ganado');
    const cuerpo = pl
      ? planilla([{ t: 'Fecha' }, { t: 'Animal' }, { t: 'Qué' }, { t: 'Detalle' }, { t: 'Kilos', num: 1 }, { t: 'Gasto', num: 1 }, { t: 'Venta', num: 1 }, { t: '' }],
        lista.map((g) => [fechaCorta(g.fecha), ESPECIES[g.especie], esc(g.tipo), esc(g.detalle || ''), g.kilos ? num(g.kilos) : '', g.tipo === 'Venta' ? '' : usd(g.usd), g.tipo === 'Venta' ? usd(g.usd) : '', `<button class="link" data-a="borrar" data-id="${g.id}">Borrar</button>`]),
        ['Total', '', '', '', num(suma(lista, (g) => g.kilos || 0)), usd(gastos), usd(ventas), ''], { vacio: 'Nada anotado este mes.' })
      : lista.length ? `<ul class="movs">${lista.map((g) => `<li class="${g.tipo === 'Venta' ? 'entra' : 'sale'}">
          <span><strong>${esc(g.tipo)}${g.detalle ? `: ${esc(g.detalle)}` : ''}</strong><small>${ESPECIES[g.especie]}, ${fechaCorta(g.fecha)}${g.kilos ? `, ${num(g.kilos)} kg` : ''}</small></span>
          <b>${g.tipo === 'Venta' ? '+' : '−'}${usd(g.usd)}</b><button class="btn-x" data-a="borrar" data-id="${g.id}" aria-label="Borrar">×</button></li>`).join('')}</ul>`
        : '<p class="vacio">Nada anotado este mes. Anota lo que gastas en los animales y lo que vendes.</p>';
    return `${cabecera('Ganado', { atras: '#/mas' })}
      <div class="pestanas" role="tablist">${[['todo', 'Todo'], ['cochinos', 'Cochinos'], ['pollos', 'Pollos']].map(([k, t]) => `<button role="tab" aria-selected="${especie === k}" data-a="especie" data-p="${k}">${t}</button>`).join('')}</div>
      ${selectorMes(mes, 'ganado')}
      <section class="tres-cifras">
        <div><span>Gastado</span>${dinero(gastos)}</div>
        <div><span>Vendido</span>${dinero(ventas)}</div>
        <div class="${gan < 0 ? 'rojo' : 'verde'}"><span>${gan < 0 ? 'Perdió' : 'Ganó'}</span>${dinero(Math.abs(gan))}</div>
      </section>
      <div class="dos-botones"><button class="btn btn-suave" data-a="nuevo" data-t="gasto">${icono('mas1')} Gasto</button><button class="btn btn-verde" data-a="nuevo" data-t="venta">${icono('mas1')} Venta</button></div>
      <div class="bloque-cab"><h2>Movimientos</h2>${botonModo('ganado', pl)}</div>${cuerpo}`;
  },
  acciones: {
    especie(el) { especie = el.dataset.p; refrescar(); },
    nuevo(el) {
      const venta = el.dataset.t === 'venta';
      const esp = especie === 'todo' ? 'cochinos' : especie;
      abrirHoja(venta ? 'Venta de ganado' : 'Gasto de ganado', `
        <fieldset class="metodos"><legend>Animal</legend>${Object.entries(ESPECIES).map(([k, v]) => `<label><input type="radio" name="especie" value="${k}" ${k === esp ? 'checked' : ''}><span>${v}</span></label>`).join('')}</fieldset>
        ${venta ? '' : selector('tipo', 'En qué', CATEGORIAS_GANADO)}
        ${campo('detalle', venta ? 'Qué vendiste' : 'Detalle (opcional)', { extra: `placeholder="${venta ? 'Ej.: despresado, costillas' : 'Ej.: 2 sacos de alimento'}"` })}
        ${venta ? `<div class="dos-campos">${campo('kilos', 'Kilos', { extra: 'inputmode="decimal"' })}${campo('pkilo', 'Precio por kilo $', { extra: 'inputmode="decimal"' })}</div><p class="ayuda" data-calc></p>` : ''}
        ${campoMonto('monto', { etiqueta: venta ? 'Total de la venta' : 'Monto', requerido: false })}
        ${campo('fecha', 'Fecha', { tipo: 'date', valor: hoy() })}`, {
        enviar: (d) => {
          let { monto, moneda } = montoForm(d, 'monto');
          const kilos = leerNumero(d.kilos), pk = leerNumero(d.pkilo);
          if (!monto && kilos && pk) { monto = kilos * pk; moneda = 'usd'; }
          const u = usdDe(monto, moneda);
          if (!u) { aviso(moneda === 'bs' && !tasa() ? 'Falta la tasa del día' : 'Escribe el monto'); return false; }
          estado.ganado.push({ id: uid(), fecha: d.fecha || hoy(), especie: d.especie, tipo: venta ? 'Venta' : d.tipo, detalle: (d.detalle || '').trim(), kilos: kilos || 0, usd: redondear(u), monto, moneda });
          guardar(); refrescar(); aviso('Guardado');
        },
      });
      if (venta) {
        const f = document.querySelector('#hoja form');
        f.addEventListener('input', () => {
          const k = leerNumero(f.kilos.value), p = leerNumero(f.pkilo.value);
          f.querySelector('[data-calc]').textContent = k && p ? `${num(k)} kg a ${usd(p)} son ${usd(k * p)}` : '';
          if (k && p && document.activeElement !== f.monto) { f.monto.value = String(redondear(k * p)).replace('.', ','); f.querySelector('[name=monto_moneda][value=usd]').checked = true; }
        });
      }
    },
    async borrar(el) {
      const g = estado.ganado.find((x) => x.id === el.dataset.id);
      if (!(await confirmar(`Se borra «${g.tipo}» del ${fechaCorta(g.fecha)}.`, 'Borrar'))) return;
      estado.ganado = estado.ganado.filter((x) => x !== g); guardar(); refrescar();
    },
  },
};
