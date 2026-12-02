// Clientes: nombre, teléfono, ruta y orden en que se visitan.
import { estado, guardar } from '../db.js';
import { esc, uid } from '../util.js';
import { saldoCobro } from '../calc.js';
import { cabecera, icono, abrirHoja, aviso, confirmar, campo, selector, dinero } from '../ui.js';
import { RUTA_BASE } from '../inicial.js';
import { refrescar } from '../app.js';

const rutas = () => [...new Set([RUTA_BASE, ...estado.clientes.map((c) => c.ruta).filter(Boolean)])];
const deuda = (id) => estado.cobros.filter((c) => c.clienteId === id).reduce((t, c) => t + Math.max(0, saldoCobro(c)), 0);

function hoja(c) {
  const nuevo = !c;
  abrirHoja(nuevo ? 'Cliente nuevo' : c.nombre, `${campo('nombre', 'Nombre', { valor: c?.nombre || '', req: true })}
    ${campo('telefono', 'Teléfono de WhatsApp', { tipo: 'tel', valor: c?.telefono || '', extra: 'placeholder="0414 123 4567"' })}
    ${selector('ruta', 'Ruta', [...rutas(), ['', 'Ninguna (cliente suelto)']], c ? c.ruta : RUTA_BASE)}
    ${nuevo ? '' : `<label class="casilla"><input type="checkbox" name="inactivo" ${c.inactivo ? 'checked' : ''}><span>Ya no le vendo (no sale en rutas nuevas)</span></label>
      <button type="button" class="btn btn-texto rojo" data-borrar>Borrar cliente</button>`}`, {
    enviar: (d) => {
      const nombre = d.nombre.trim();
      if (!nombre) return false;
      if (nuevo) estado.clientes.push({ id: uid(), nombre, telefono: d.telefono.trim(), ruta: d.ruta, orden: estado.clientes.length + 1 });
      else Object.assign(c, { nombre, telefono: d.telefono.trim(), ruta: d.ruta, inactivo: !!d.inactivo });
      guardar(); refrescar(); aviso('Cliente guardado');
    },
  });
  document.querySelector('#hoja [data-borrar]')?.addEventListener('click', async () => {
    if (deuda(c.id) > 0) { aviso('No se puede borrar: todavía debe'); return; }
    if (!(await confirmar(`Se borra a ${c.nombre}. Las rutas viejas lo siguen mostrando.`, 'Borrar'))) return;
    estado.clientes = estado.clientes.filter((x) => x !== c); guardar(); refrescar();
  });
}

export default {
  render() {
    return `${cabecera('Clientes', { atras: '#/mas' })}
      <button class="btn btn-primario btn-grande" data-a="nuevo">${icono('mas1')} Cliente nuevo</button>
      ${rutas().concat('').map((r) => {
        const cs = estado.clientes.filter((c) => (c.ruta || '') === r).sort((a, b) => a.orden - b.orden);
        if (!cs.length) return '';
        return `<section class="bloque"><h2>${r ? `Ruta ${esc(r)}` : 'Clientes sueltos'}</h2>
          <p class="ayuda">${r ? 'En este orden salen en la ruta. Usa las flechas para cambiarlo.' : ''}</p>
          <ol class="clientes">${cs.map((c, k) => `<li class="${c.inactivo ? 'inactivo' : ''}">
            <button class="cli" data-a="editar" data-id="${c.id}"><strong>${esc(c.nombre)}</strong><small>${c.telefono ? esc(c.telefono) : 'Sin teléfono'}${c.inactivo ? ', ya no le vende' : ''}</small>${deuda(c.id) > 0 ? dinero(deuda(c.id), { clase: 'der rojo', soloUsd: true }) : ''}</button>
            ${r ? `<span class="orden-btns"><button class="btn-redondo" data-a="subir" data-id="${c.id}" ${k ? '' : 'disabled'} aria-label="Subir">↑</button><button class="btn-redondo" data-a="bajar" data-id="${c.id}" ${k < cs.length - 1 ? '' : 'disabled'} aria-label="Bajar">↓</button></span>` : ''}
          </li>`).join('')}</ol></section>`;
      }).join('')}`;
  },
  acciones: {
    nuevo() { hoja(null); },
    editar(el) { hoja(estado.clientes.find((c) => c.id === el.dataset.id)); },
    subir(el) { mover(el.dataset.id, -1); },
    bajar(el) { mover(el.dataset.id, 1); },
  },
};

function mover(id, d) {
  const c = estado.clientes.find((x) => x.id === id);
  const grupo = estado.clientes.filter((x) => x.ruta === c.ruta).sort((a, b) => a.orden - b.orden);
  const i = grupo.indexOf(c), j = i + d;
  if (j < 0 || j >= grupo.length) return;
  [grupo[i], grupo[j]] = [grupo[j], grupo[i]];
  grupo.forEach((x, k) => { x.orden = k + 1; });
  guardar(); refrescar();
}
