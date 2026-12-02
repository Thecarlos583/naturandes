// Productos: sabores con su presentación, peso, precio y código de barras.
import { estado, guardar } from '../db.js';
import { esc, uid, usd, leerNumero } from '../util.js';
import { colorDe, producto, existencia } from '../calc.js';
import { cabecera, icono, abrirHoja, aviso, confirmar, campo, selector, planilla, botonModo } from '../ui.js';
import { SABORES } from '../inicial.js';
import { escanear } from '../escaner.js';
import { refrescar, ui } from '../app.js';

const sinPrecio = (p) => p.precio == null || p.precio === '';

function hoja(p) {
  const nuevo = !p;
  abrirHoja(nuevo ? 'Producto nuevo' : p.nombre, `${campo('nombre', 'Nombre', { valor: p?.nombre || '', req: true })}
    ${selector('sabor', 'Fruta (para el color)', Object.entries(SABORES).map(([k, s]) => [k, s.nombre]), p?.sabor || 'parchita')}
    <div class="dos-campos">${selector('presentacion', 'Presentación', ['Pulpa', 'Entera', 'Motas', 'Con pepa'], p?.presentacion || 'Pulpa')}
    ${campo('peso', 'Peso', { valor: p?.peso || '1 kg' })}</div>
    ${campo('precio', 'Precio de venta en $ (vacío si todavía no tiene)', { valor: p && !sinPrecio(p) ? String(p.precio).replace('.', ',') : '', extra: 'inputmode="decimal" placeholder="Sin precio"' })}
    <div class="campo"><label for="f-codigo">Código de barras</label><div class="monto-fila">
      <input id="f-codigo" name="codigo" inputmode="numeric" value="${esc(p?.codigo || '')}" placeholder="Escanéalo de la etiqueta">
      <button type="button" class="btn btn-suave" data-esc>${icono('escaner')} Escanear</button></div></div>
    ${campo('minimo', 'Avisar cuando queden menos de', { valor: String(p?.minimo ?? 10), extra: 'inputmode="numeric"' })}
    <label class="casilla"><input type="checkbox" name="enPlanilla" ${!p || p.enPlanilla ? 'checked' : ''}><span>Sale como columna en la planilla de la ruta</span></label>
    ${nuevo ? '' : '<button type="button" class="btn btn-texto rojo" data-borrar>Borrar producto</button>'}`, {
    enviar: (d) => {
      const codigo = (d.codigo || '').replace(/\D/g, '');
      const otro = codigo && estado.productos.find((x) => x.codigo === codigo && x !== p);
      if (otro) { aviso(`Ese código ya es de ${otro.nombre}`); return false; }
      const datos = { nombre: d.nombre.trim(), sabor: d.sabor, presentacion: d.presentacion, peso: d.peso.trim(), precio: d.precio.trim() ? leerNumero(d.precio) : null, codigo, minimo: Math.round(leerNumero(d.minimo)), enPlanilla: !!d.enPlanilla };
      if (nuevo) estado.productos.push({ id: 'p' + uid(), ...datos }); else Object.assign(p, datos);
      guardar(); refrescar(); aviso('Producto guardado');
    },
  });
  const f = document.querySelector('#hoja form');
  // Para escanear se guarda lo escrito, se lee el código y se vuelve a abrir con todo
  f.querySelector('[data-esc]').addEventListener('click', async () => {
    const borrador = Object.fromEntries(new FormData(f));
    const codigo = await escanear('Escanear etiqueta');
    hoja(p);
    const g = document.querySelector('#hoja form');
    for (const [k, v] of Object.entries(borrador)) { const el = g.elements[k]; if (el && el.type !== 'checkbox') el.value = v; }
    if (codigo) { g.codigo.value = codigo; aviso('Código leído'); }
  });
  f.querySelector('[data-borrar]')?.addEventListener('click', async () => {
    if (existencia()[p.id] > 0) { aviso('No se puede borrar: todavía hay pulpas de este producto'); return; }
    if (!(await confirmar(`Se borra ${p.nombre}.`, 'Borrar'))) return;
    estado.productos = estado.productos.filter((x) => x !== p); guardar(); refrescar();
  });
}

export default {
  render() {
    const pl = ui.enPlanilla('productos');
    const faltan = estado.productos.filter(sinPrecio).length;
    const cuerpo = pl
      ? planilla([{ t: 'Producto' }, { t: 'Presentación' }, { t: 'Peso' }, { t: 'Precio', num: 1 }, { t: 'Código' }, { t: 'En la ruta' }],
        estado.productos.map((p) => ({ attrs: `class="clicable" data-a="editar" data-id="${p.id}"`, celdas: [`<span class="pl-sabor" style="--c:${colorDe(p.id)}">${esc(p.nombre)}</span>`, esc(p.presentacion), esc(p.peso), sinPrecio(p) ? '<span class="gris">sin precio</span>' : usd(p.precio), esc(p.codigo || '–'), p.enPlanilla ? 'Sí' : 'No'] })), null)
      : `<ul class="productos">${estado.productos.map((p) => `<li style="--c:${colorDe(p.id)}"><button data-a="editar" data-id="${p.id}">
          <span><strong>${esc(p.nombre)}</strong><small>${esc(p.presentacion)}, ${esc(p.peso)}${p.codigo ? `, código ${esc(p.codigo)}` : ', sin código'}</small></span>
          <b class="${sinPrecio(p) ? 'gris' : ''}">${sinPrecio(p) ? 'sin precio' : usd(p.precio)}</b></button></li>`).join('')}</ul>`;
    return `${cabecera('Productos', { atras: '#/mas', extra: `<button class="btn btn-suave btn-chico" data-a="escanear">${icono('escaner')} Escanear</button>` })}
      ${faltan ? `<p class="alerta">${faltan} productos no tienen precio todavía. Mientras tanto la app cuenta las pulpas igual. Toca uno para ponerle precio.</p>` : ''}
      <div class="bloque-cab"><h2>Sabores y presentaciones</h2>${botonModo('productos', pl)}</div>${cuerpo}
      <button class="btn btn-suave" data-a="nuevo">${icono('mas1')} Producto nuevo</button>`;
  },
  acciones: {
    editar(el) { hoja(producto(el.dataset.id)); },
    nuevo() { hoja(null); },
    async escanear() {
      const codigo = await escanear('Buscar producto');
      if (!codigo) return;
      const p = estado.productos.find((x) => x.codigo === codigo);
      if (p) { hoja(p); return; }
      abrirHoja('Código nuevo', `<p class="texto-hoja">El código ${esc(codigo)} no es de ningún producto todavía. ¿De cuál es?</p>
        ${selector('prod', 'Producto', estado.productos.map((x) => [x.id, x.nombre + (x.codigo ? ' (ya tiene otro)' : '')]))}`, {
        boton: 'Guardar código',
        enviar: (d) => { const pr = producto(d.prod); pr.codigo = codigo; guardar(); refrescar(); aviso(`Listo: ese código es de ${pr.nombre}`); },
      });
    },
  },
};
