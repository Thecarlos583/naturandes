// Inicio: tasa del día, lo vendido y cobrado del mes, lo que le deben, el congelador y lo de hoy en la agenda.
import { estado, guardar } from '../db.js';
import { esc, hoy, fechaLarga, num, bs, diasEntre, leerNumero, mesActual } from '../util.js';
import { vendidoMes, cobradoMes, totalPorCobrar, existencia, colorDe, cobrosAbiertos, tasa } from '../calc.js';
import { dinero, selectorMes, abrirHoja, aviso, campo, icono, MONTANA } from '../ui.js';
import { ui, refrescar, actualizarTasa } from '../app.js';

export default {
  render() {
    const mes = ui.mesDe('inicio');
    const esteMes = mes === mesActual();
    const v = vendidoMes(mes), c = cobradoMes(mes), deuda = totalPorCobrar();
    const ex = existencia();
    const prods = estado.productos.filter((p) => p.enPlanilla || ex[p.id]);
    const max = Math.max(20, ...prods.map((p) => ex[p.id] || 0));
    const hoyNotas = estado.agenda.filter((a) => !a.hecho && a.fecha && a.fecha <= hoy()).sort((a, b) => a.fecha.localeCompare(b.fecha));
    const sinResp = estado.config.ultimoRespaldo ? diasEntre(estado.config.ultimoRespaldo.slice(0, 10), hoy()) : diasEntre(estado.config.creada.slice(0, 10), hoy());
    const enCurso = estado.rutas.find((r) => r.estado !== 'terminada');
    const t = estado.tasa;

    return `<header class="portada">
        <div class="marca" aria-label="Naturandes"><span class="m-n">N</span><span class="m-resto">ATURANDES</span></div>${MONTANA}
        <p class="saludo">${fechaLarga(hoy())}</p>
      </header>
      ${sinResp >= 7 ? `<a class="aviso-respaldo" href="#/ajustes">Hace ${sinResp} días que no guardas un respaldo. Tócalo para guardarlo ahora: es un minuto.</a>` : ''}
      ${enCurso ? `<a class="ruta-en-curso mini" href="#/ruta/${enCurso.id}"><span class="etq-viva">En camino</span><strong>${esc(enCurso.nombre)}</strong><span class="btn btn-primario">Seguir con la ruta</span></a>` : ''}

      <button class="tasa" data-a="tasa" aria-label="Cambiar la tasa del día">
        <span>Tasa del día</span>
        <b>${t.valor ? bs(t.valor) : 'Sin tasa'}</b>
        <small>${t.valor ? (t.fuente === 'manual' ? `Escrita a mano, ${t.fecha}` : `BCV, ${t.fecha}`) : 'Toca para escribirla'}</small>
      </button>

      ${hoyNotas.length ? `<section class="bloque recordatorios"><h2>Para hoy</h2><ul>${hoyNotas.map((a) => `<li>
        <button class="check" data-a="hecho" data-id="${a.id}" aria-label="Marcar hecho">${icono('check')}</button>
        <span>${esc(a.texto)}${a.fecha < hoy() ? `<small class="rojo">Quedó del ${a.fecha.slice(8)}/${a.fecha.slice(5, 7)}</small>` : ''}</span></li>`).join('')}</ul></section>` : ''}

      <section class="bloque">
        <div class="bloque-cab"><h2>${esteMes ? 'Este mes' : 'Ese mes'}</h2>${selectorMes(mes, 'inicio')}</div>
        <div class="cifras-mes">
          <div><span>Vendido</span>${dinero(v.usd)}<small>${num(v.pulpas)} pulpas</small></div>
          <div><span>Cobrado</span>${dinero(c)}</div>
          <a href="#/cobros" class="${deuda ? 'rojo' : ''}"><span>Por cobrar hoy</span>${dinero(deuda)}<small>${cobrosAbiertos().length} cuentas</small></a>
        </div>
      </section>

      <section class="bloque">
        <div class="bloque-cab"><h2>En el congelador</h2><a class="btn-texto" href="#/inventario">Ver inventario</a></div>
        <ul class="barras congelador">${prods.map((p) => {
          const n = ex[p.id] || 0;
          const poco = n <= (p.minimo ?? 10);
          return `<li style="--c:${colorDe(p.id)};--w:${Math.max(0, (n / max) * 100)}%" class="${poco ? 'poco' : ''}">
            <span>${esc(p.nombre)}</span><i></i><b>${num(n)}</b></li>`;
        }).join('')}</ul>
      </section>`;
  },
  acciones: {
    tasa() {
      abrirHoja('Tasa del día', `<p class="texto-hoja">La app la busca sola en el BCV cuando hay internet. Si no hay, escríbela tú.</p>
        ${campo('valor', 'Bolívares por dólar', { valor: tasa() ? String(tasa()).replace('.', ',') : '', req: true, extra: 'inputmode="decimal"' })}
        <button type="button" class="btn btn-suave" data-buscar>Buscarla en internet</button>`, {
        boton: 'Guardar tasa',
        enviar: async (d) => {
          const v = leerNumero(d.valor);
          if (!v) { aviso('Escribe la tasa'); return false; }
          estado.tasa = { valor: v, fecha: hoy(), fuente: 'manual' };
          await guardar(); refrescar();
        },
      });
      document.querySelector('#hoja [data-buscar]').addEventListener('click', async () => {
        const ok = await actualizarTasa({ silencio: false });
        if (ok) { document.getElementById('hoja').close(); refrescar(); }
      });
    },
    hecho(el) {
      const a = estado.agenda.find((x) => x.id === el.dataset.id);
      if (a) { a.hecho = true; guardar(); refrescar(); }
    },
  },
};
