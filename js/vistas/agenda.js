// Agenda: notas del día y recordatorios con fecha. Los de hoy salen en Inicio.
import { estado, guardar } from '../db.js';
import { esc, uid, hoy, fechaLarga } from '../util.js';
import { cabecera, icono, abrirHoja, aviso, campo } from '../ui.js';
import { refrescar } from '../app.js';

let verHechos = false;

export default {
  render() {
    const pend = estado.agenda.filter((a) => !a.hecho).sort((a, b) => (a.fecha || '9').localeCompare(b.fecha || '9'));
    const hechos = estado.agenda.filter((a) => a.hecho).sort((a, b) => (b.fecha || '').localeCompare(a.fecha || ''));
    const grupos = {};
    for (const a of pend) (grupos[a.fecha || ''] ||= []).push(a);
    const item = (a) => `<li class="${a.hecho ? 'hecho' : ''}">
      <button class="check" data-a="hecho" data-id="${a.id}" aria-label="${a.hecho ? 'Marcar pendiente' : 'Marcar hecho'}" aria-pressed="${!!a.hecho}">${icono('check')}</button>
      <span>${esc(a.texto)}</span><button class="btn-x" data-a="borrar" data-id="${a.id}" aria-label="Borrar">×</button></li>`;
    return `${cabecera('Agenda', { atras: '#/mas' })}
      <button class="btn btn-primario btn-grande" data-a="nueva">${icono('mas1')} Anotar</button>
      ${pend.length ? Object.entries(grupos).map(([f, l]) => `<section class="bloque dia ${f && f < hoy() ? 'atrasado' : ''} ${f === hoy() ? 'es-hoy' : ''}">
        <h2>${f ? (f === hoy() ? 'Hoy' : fechaLarga(f)) : 'Sin fecha'}</h2><ul class="agenda">${l.map(item).join('')}</ul></section>`).join('')
        : '<p class="vacio">No tienes nada pendiente. Anota una nota o un recordatorio con fecha.</p>'}
      ${hechos.length ? `<button class="btn btn-texto" data-a="verHechos">${verHechos ? 'Ocultar' : 'Ver'} lo ya hecho (${hechos.length})</button>
        ${verHechos ? `<ul class="agenda">${hechos.map(item).join('')}</ul>` : ''}` : ''}`;
  },
  acciones: {
    nueva() {
      abrirHoja('Anotar', `<div class="campo"><label for="f-texto">Qué hay que hacer o recordar</label><textarea id="f-texto" name="texto" rows="3" required></textarea></div>
        ${campo('fecha', 'Para cuándo (déjalo vacío si es solo una nota)', { tipo: 'date', valor: hoy() })}`, {
        enviar: (d) => {
          if (!d.texto.trim()) { aviso('Escribe la nota'); return false; }
          estado.agenda.push({ id: uid(), texto: d.texto.trim(), fecha: d.fecha || '', hecho: false });
          guardar(); refrescar();
        },
      });
    },
    hecho(el) { const a = estado.agenda.find((x) => x.id === el.dataset.id); a.hecho = !a.hecho; guardar(); refrescar(); },
    borrar(el) { estado.agenda = estado.agenda.filter((x) => x.id !== el.dataset.id); guardar(); refrescar(); aviso('Borrado'); },
    verHechos() { verHechos = !verHechos; refrescar(); },
  },
};
