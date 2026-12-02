// Guardado en el teléfono con IndexedDB: un solo "estado" con todo, y las fotos aparte.
import { estadoInicial } from './inicial.js';

const NOMBRE = 'naturandes';
let dbp = null;

function abrir() {
  if (dbp) return dbp;
  dbp = new Promise((ok, mal) => {
    const r = indexedDB.open(NOMBRE, 1);
    r.onupgradeneeded = () => {
      const db = r.result;
      if (!db.objectStoreNames.contains('kv')) db.createObjectStore('kv');
      if (!db.objectStoreNames.contains('fotos')) db.createObjectStore('fotos');
    };
    r.onsuccess = () => ok(r.result);
    r.onerror = () => mal(r.error);
  });
  return dbp;
}

async function tx(store, modo, fn) {
  const db = await abrir();
  return new Promise((ok, mal) => {
    const t = db.transaction(store, modo);
    const s = t.objectStore(store);
    const res = fn(s);
    t.oncomplete = () => ok(res && 'result' in res ? res.result : undefined);
    t.onerror = () => mal(t.error);
  });
}

export let estado = null;

// Completa campos que falten si el estado viene de una versión anterior o de un respaldo viejo
function completar(e) {
  const base = estadoInicial();
  for (const k of Object.keys(base)) if (e[k] === undefined) e[k] = base[k];
  e.config = { ...base.config, ...e.config };
  return e;
}

export async function cargar() {
  const guardado = await tx('kv', 'readonly', (s) => s.get('estado'));
  estado = guardado ? completar(guardado) : estadoInicial();
  if (!guardado) await guardar();
  // Pide al navegador que no borre los datos si el teléfono se queda sin espacio
  try { navigator.storage?.persist?.(); } catch { /* no pasa nada */ }
  return estado;
}

let pendiente = null;
export function guardar() {
  // Se guarda enseguida; si llegan varios cambios seguidos se encolan
  pendiente = (pendiente || Promise.resolve()).then(() => tx('kv', 'readwrite', (s) => s.put(estado, 'estado')));
  return pendiente;
}

export async function reemplazar(nuevo) {
  estado = completar(nuevo);
  await guardar();
}

export const guardarFoto = (id, dataUrl) => tx('fotos', 'readwrite', (s) => s.put(dataUrl, id));
export const leerFoto = (id) => tx('fotos', 'readonly', (s) => s.get(id));
export const borrarFoto = (id) => tx('fotos', 'readwrite', (s) => s.delete(id));

export async function todasLasFotos() {
  const db = await abrir();
  return new Promise((ok, mal) => {
    const out = {};
    const t = db.transaction('fotos', 'readonly');
    const c = t.objectStore('fotos').openCursor();
    c.onsuccess = () => { const cur = c.result; if (cur) { out[cur.key] = cur.value; cur.continue(); } };
    t.oncomplete = () => ok(out);
    t.onerror = () => mal(t.error);
  });
}

export async function borrarTodo() {
  await tx('fotos', 'readwrite', (s) => s.clear());
  estado = estadoInicial();
  await guardar();
}
