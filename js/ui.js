// Piezas de pantalla que se repiten: montos en $ y Bs, planillas, selector de mes, hojas y avisos.
import { esc, usd, bs, nombreMes, leerNumero } from './util.js';
import { aBs, tasa } from './calc.js';

export const ICONOS = {
  inicio: '<path d="M3 11.5 12 4l9 7.5M5.5 9.8V20h13V9.8"/>',
  ruta: '<path d="M6 19c3-7 9-3 12-12"/><circle cx="6" cy="19" r="2"/><circle cx="18" cy="7" r="2"/>',
  cobros: '<rect x="3" y="6" width="18" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/><path d="M6.5 9.5h.01M17.5 14.5h.01"/>',
  inventario: '<path d="M4 4h16v16H4zM4 10h16M4 15h16M9 4v16"/>',
  mas: '<circle cx="6" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="18" cy="12" r="1.6"/>',
  planilla: '<path d="M3 5h18v14H3zM3 10h18M3 14.5h18M9 5v14M15 5v14"/>',
  tarjetas: '<rect x="3" y="4" width="18" height="7" rx="1.5"/><rect x="3" y="13" width="18" height="7" rx="1.5"/>',
  wa: '<path d="M4 20l1.3-4A8 8 0 1 1 8 18.7Z"/><path d="M9 9.5c.4 2 2 3.6 4 4.3l1.2-1.2 2 .8c-.2 1.2-1.3 2-2.5 1.8-3-.6-5.4-3-6-6-.2-1.2.6-2.3 1.8-2.5l.8 2Z"/>',
  ojo: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',
  ojoNo: '<path d="M3 3l18 18M10.6 5.1A10 10 0 0 1 12 5c6.4 0 10 7 10 7a17 17 0 0 1-3.2 4M6.6 6.6C3.7 8.4 2 12 2 12s3.6 7 10 7c1.6 0 3-.4 4.3-1"/>',
  camara: '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
  escaner: '<path d="M4 8V5h3M17 5h3v3M20 16v3h-3M7 19H4v-3M7 9v6M10 9v6M13 9v6M16.5 9v6"/>',
  atras: '<path d="M15 5l-7 7 7 7"/>',
  mas1: '<path d="M12 5v14M5 12h14"/>',
  menos1: '<path d="M5 12h14"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  basura: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
  compartir: '<path d="M12 15V3M7 8l5-5 5 5M5 13v7h14v-7"/>',
};
export const icono = (n, clase = '') => `<svg class="ico ${clase}" viewBox="0 0 24 24" aria-hidden="true">${ICONOS[n] || ''}</svg>`;

// Línea de montaña de la etiqueta
export const MONTANA = '<svg class="montana" viewBox="0 0 240 28" aria-hidden="true"><path d="M2 26 L52 20 L84 6 L104 16 L122 9 L150 22 L178 14 L238 26" /><path d="M78 12 L92 16 L100 13" /></svg>';

let oculto = false;
export const setOculto = (v) => { oculto = v; };
export const estaOculto = () => oculto;

// Monto en dólares con su equivalente en bolívares debajo
export function dinero(u, { clase = '', soloUsd = false, ocultable = false } = {}) {
  if (ocultable && oculto) return `<span class="dinero ${clase}"><b>$ ••••</b></span>`;
  const b = tasa() && !soloUsd ? `<small>${bs(aBs(u))}</small>` : '';
  return `<span class="dinero ${clase}"><b>${usd(u)}</b>${b}</span>`;
}
export const dineroTxt = (u) => (tasa() ? `${usd(u)} (${bs(aBs(u))})` : usd(u));

export function selectorMes(mes, seccion) {
  return `<div class="selector-mes" role="group" aria-label="Mes">
    <button class="btn-redondo" data-a="mes" data-sec="${seccion}" data-d="-1" aria-label="Mes anterior">‹</button>
    <strong>${nombreMes(mes)}</strong>
    <button class="btn-redondo" data-a="mes" data-sec="${seccion}" data-d="1" aria-label="Mes siguiente">›</button>
  </div>`;
}

export function botonModo(seccion, enPlanilla) {
  return `<button class="btn-modo" data-a="modo" data-sec="${seccion}" aria-pressed="${enPlanilla}">
    ${icono(enPlanilla ? 'tarjetas' : 'planilla')}<span>${enPlanilla ? 'Ver como tarjetas' : 'Ver como planilla'}</span></button>`;
}

// Planilla tipo Excel: columnas, filas y fila de totales abajo
// col: { t: título, color?, num?: true, vertical?: true }
export function planilla(cols, filas, totales, { clase = '', vacio = 'Todavía no hay nada aquí.' } = {}) {
  if (!filas.length) return `<p class="vacio">${vacio}</p>`;
  const th = cols.map((c) => `<th class="${c.num ? 'n' : ''} ${c.vertical ? 'v' : ''}" ${c.color ? `style="--c:${c.color}"` : ''}><span>${esc(c.t)}</span></th>`).join('');
  const celda = (v, c) => `<td class="${c.num ? 'n' : ''}">${v ?? ''}</td>`;
  const tr = filas.map((f) => `<tr ${f.attrs || ''}>${(f.celdas || f).map((v, i) => celda(v, cols[i])).join('')}</tr>`).join('');
  const tf = totales ? `<tfoot><tr>${totales.map((v, i) => `<td class="${cols[i].num ? 'n' : ''}">${v ?? ''}</td>`).join('')}</tr></tfoot>` : '';
  return `<div class="planilla-marco ${clase}"><table class="planilla"><thead><tr>${th}</tr></thead><tbody>${tr}</tbody>${tf}</table></div>`;
}

export function cabecera(titulo, { atras = '', extra = '' } = {}) {
  return `<header class="cab-vista">
    ${atras ? `<a class="btn-redondo" href="${atras}" aria-label="Volver">${icono('atras')}</a>` : ''}
    <h1>${esc(titulo)}</h1>${extra}</header>`;
}

// Campo de monto con botones $ / Bs
export function campoMonto(nombre, { etiqueta = 'Monto', valor = '', moneda = 'usd', requerido = true } = {}) {
  return `<div class="campo"><label for="f-${nombre}">${etiqueta}</label>
    <div class="monto-fila">
      <input id="f-${nombre}" name="${nombre}" inputmode="decimal" autocomplete="off" value="${esc(valor)}" ${requerido ? 'required' : ''} placeholder="0">
      <div class="moneda" role="radiogroup" aria-label="Moneda">
        <label><input type="radio" name="${nombre}_moneda" value="usd" ${moneda === 'usd' ? 'checked' : ''}><span>$</span></label>
        <label><input type="radio" name="${nombre}_moneda" value="bs" ${moneda === 'bs' ? 'checked' : ''}><span>Bs</span></label>
      </div></div></div>`;
}

export const campo = (nombre, etiqueta, { tipo = 'text', valor = '', req = false, extra = '' } = {}) =>
  `<div class="campo"><label for="f-${nombre}">${etiqueta}</label><input id="f-${nombre}" name="${nombre}" type="${tipo}" value="${esc(valor)}" ${req ? 'required' : ''} ${extra}></div>`;

export const selector = (nombre, etiqueta, opciones, valor = '') =>
  `<div class="campo"><label for="f-${nombre}">${etiqueta}</label><select id="f-${nombre}" name="${nombre}">${opciones.map((o) => {
    const [v, t] = Array.isArray(o) ? o : [o, o];
    return `<option value="${esc(v)}" ${v === valor ? 'selected' : ''}>${esc(t)}</option>`;
  }).join('')}</select></div>`;

// Hoja que sube desde abajo, con formulario
const hojaEl = () => document.getElementById('hoja');
let alEnviar = null;
export function abrirHoja(titulo, cuerpo, { boton = 'Guardar', enviar = null, peligro = '' } = {}) {
  const d = hojaEl();
  if (d.open) d.close();
  alEnviar = enviar;
  d.innerHTML = `<form class="hoja-form" method="dialog" novalidate>
    <div class="hoja-cab"><h2>${esc(titulo)}</h2><button type="button" class="btn-x" data-cerrar aria-label="Cerrar">×</button></div>
    <div class="hoja-cuerpo">${cuerpo}</div>
    ${enviar ? `<div class="hoja-pie">${peligro}<button class="btn btn-primario" type="submit">${esc(boton)}</button></div>` : ''}
  </form>`;
  d.showModal();
  const f = d.querySelector('form');
  f.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    if (!f.checkValidity()) { f.reportValidity(); return; }
    const datos = Object.fromEntries(new FormData(f));
    const r = alEnviar ? await alEnviar(datos, f) : true;
    if (r !== false) cerrarHoja();
  });
  d.querySelector('[data-cerrar]').addEventListener('click', cerrarHoja);
  setTimeout(() => d.querySelector('input:not([type=radio]):not([type=checkbox]):not([type=file]), textarea')?.focus({ preventScroll: true }), 60);
  return d;
}
export function cerrarHoja() { const d = hojaEl(); if (d.open) d.close(); d.innerHTML = ''; }

// Avisa cuando se cierra ESTA hoja (ignora el aviso tardío de una hoja anterior que se cerró justo antes)
export function alCerrar(d, fn) {
  const h = () => { if (d.open) return; d.removeEventListener('close', h); fn(); };
  d.addEventListener('close', h);
}

export function confirmar(texto, boton = 'Sí, seguir') {
  return new Promise((ok) => {
    let res = false;
    const d = abrirHoja('¿Seguro?', `<p class="texto-hoja">${esc(texto)}</p>`, { boton, enviar: () => { res = true; } });
    alCerrar(d, () => ok(res));
  });
}

let tAviso;
export function aviso(texto) {
  const el = document.getElementById('aviso');
  el.textContent = texto;
  el.classList.add('ver');
  clearTimeout(tAviso);
  tAviso = setTimeout(() => el.classList.remove('ver'), 2600);
}

// Achica la foto antes de guardarla (lado mayor 1280 px, JPEG)
export function achicarFoto(archivo, max = 1280) {
  return new Promise((ok, mal) => {
    const url = URL.createObjectURL(archivo);
    const img = new Image();
    img.onload = () => {
      const k = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement('canvas');
      c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      ok(c.toDataURL('image/jpeg', 0.72));
    };
    img.onerror = () => { URL.revokeObjectURL(url); mal(new Error('No se pudo leer la foto')); };
    img.src = url;
  });
}

export const campoFotos = (nombre = 'fotos') => `<div class="campo"><label for="f-${nombre}">Foto de la factura (opcional)</label>
  <label class="btn btn-suave btn-foto">${icono('camara')}<span>Tomar o elegir foto</span>
  <input id="f-${nombre}" name="${nombre}" type="file" accept="image/*" multiple hidden></label><div class="fotos-previa" data-previa></div></div>`;

// Achica las fotos apenas se eligen y las deja en form._fotos (data URLs) con su miniatura
export function prepararFotos(form) {
  form._fotos = [];
  const input = form.querySelector('input[type=file]');
  const previa = form.querySelector('[data-previa]');
  const pintar = () => {
    previa.innerHTML = form._fotos.map((f, k) => `<span class="mini-foto"><img src="${f}" alt="Foto ${k + 1}"><button type="button" data-quitar="${k}" aria-label="Quitar foto">×</button></span>`).join('');
  };
  input?.addEventListener('change', async () => {
    for (const a of input.files) {
      try { form._fotos.push(await achicarFoto(a)); } catch { aviso('Una foto no se pudo leer'); }
    }
    input.value = '';
    pintar();
  });
  previa?.addEventListener('click', (e) => {
    const b = e.target.closest('[data-quitar]');
    if (b) { form._fotos.splice(Number(b.dataset.quitar), 1); pintar(); }
  });
}

// Monto leído de un formulario con su moneda
export function montoForm(datos, nombre) {
  return { monto: leerNumero(datos[nombre]), moneda: datos[nombre + '_moneda'] || 'usd' };
}

export const vacio = (texto, boton = '') => `<div class="vacio">${texto}${boton}</div>`;
