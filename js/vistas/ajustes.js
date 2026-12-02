// Ajustes: respaldo (guardar e importar), tasa, cómo instalar y borrar todo.
import { estado, guardar, todasLasFotos, guardarFoto, reemplazar, borrarTodo } from '../db.js';
import { hoy, diasEntre, bs } from '../util.js';
import { cabecera, icono, aviso, confirmar } from '../ui.js';
import { refrescar, actualizarTasa } from '../app.js';

const VERSION = document.querySelector('meta[name=build]')?.content || '';

async function guardarRespaldo() {
  const fotos = await todasLasFotos();
  const datos = { app: 'naturandes', creado: new Date().toISOString(), estado, fotos };
  const nombre = `naturandes-respaldo-${hoy()}.json`;
  const archivo = new File([JSON.stringify(datos)], nombre, { type: 'application/json' });
  let compartido = false;
  if (navigator.canShare?.({ files: [archivo] })) {
    try { await navigator.share({ files: [archivo], title: 'Respaldo de Naturandes', text: 'Respaldo de Naturandes' }); compartido = true; }
    catch (e) { if (e.name === 'AbortError') return; }
  }
  if (!compartido) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(archivo); a.download = nombre;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }
  estado.config.ultimoRespaldo = new Date().toISOString();
  await guardar(); refrescar();
  aviso('Respaldo guardado');
}

async function importar(archivo) {
  let datos;
  try { datos = JSON.parse(await archivo.text()); } catch { aviso('Ese archivo no es un respaldo de Naturandes'); return; }
  if (datos?.app !== 'naturandes' || !datos.estado) { aviso('Ese archivo no es un respaldo de Naturandes'); return; }
  const fecha = (datos.creado || '').slice(0, 10);
  if (!(await confirmar(`Se cambian todos los datos de este teléfono por los del respaldo${fecha ? ` del ${fecha}` : ''}. Lo que no esté en ese respaldo se pierde.`, 'Importar respaldo'))) return;
  for (const [id, url] of Object.entries(datos.fotos || {})) await guardarFoto(id, url);
  await reemplazar(datos.estado);
  refrescar(); aviso('Respaldo importado');
}

export default {
  render() {
    const ult = estado.config.ultimoRespaldo;
    const dias = ult ? diasEntre(ult.slice(0, 10), hoy()) : null;
    const t = estado.tasa;
    return `${cabecera('Ajustes', { atras: '#/mas' })}
      <section class="bloque tarjeta-ajuste">
        <h2>Respaldo</h2>
        <p>Tus datos viven solo en este teléfono. Guarda un respaldo cada semana y mándatelo por WhatsApp: si cambias de teléfono o lo pierdes, con ese archivo lo recuperas todo. También sirve para abrir tus datos en la computadora.</p>
        <p class="${dias === null || dias >= 7 ? 'rojo' : 'verde'}"><b>${ult ? (dias === 0 ? 'Último respaldo: hoy' : `Último respaldo: hace ${dias} ${dias === 1 ? 'día' : 'días'}`) : 'Todavía no has guardado ningún respaldo'}</b></p>
        <button class="btn btn-primario btn-grande" data-a="respaldo">${icono('compartir')} Guardar respaldo</button>
        <label class="btn btn-suave">Importar respaldo<input type="file" accept="application/json,.json" data-c="importar" hidden></label>
      </section>
      <section class="bloque tarjeta-ajuste">
        <h2>Tasa del dólar</h2>
        <p>${t.valor ? `${bs(t.valor)} por dólar (${t.fuente === 'manual' ? 'escrita a mano' : 'BCV'}, ${t.fecha}).` : 'Todavía no hay tasa.'} La app la busca sola cada día cuando hay internet.</p>
        <button class="btn btn-suave" data-a="tasa">Buscarla ahora</button>
      </section>
      <section class="bloque tarjeta-ajuste">
        <h2>Instalarla en el teléfono</h2>
        <ol class="pasos-instalar">
          <li>Abre este enlace en Chrome (Android) o Safari (iPhone).</li>
          <li>Toca los tres puntos de arriba (en iPhone, el botón Compartir de abajo).</li>
          <li>Elige «Agregar a la pantalla de inicio» o «Instalar app».</li>
        </ol>
      </section>
      <section class="bloque tarjeta-ajuste">
        <h2>Empezar de cero</h2>
        <p>Borra todo lo anotado en este teléfono. Guarda un respaldo antes.</p>
        <button class="btn btn-texto rojo" data-a="borrarTodo">Borrar todos los datos</button>
      </section>
      <p class="version">Naturandes ${VERSION.replace(/^\d+-/, 'versión ')}</p>`;
  },
  acciones: {
    respaldo() { return guardarRespaldo(); },
    async tasa() { if (await actualizarTasa({ silencio: false })) refrescar(); },
    async borrarTodo() {
      if (!(await confirmar('Se borra todo: rutas, cobros, inventario, facturas y fotos. No se puede deshacer.', 'Borrar todo'))) return;
      await borrarTodo(); refrescar(); aviso('Datos borrados');
    },
  },
  cambios: {
    importar(el) { const a = el.files[0]; el.value = ''; if (a) return importar(a); },
  },
};
