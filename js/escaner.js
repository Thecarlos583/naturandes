// Escáner de código de barras con la cámara. Usa BarcodeDetector si el teléfono lo trae;
// si no, carga la librería ZXing guardada en js/lib (funciona sin internet).
import { abrirHoja, cerrarHoja, aviso, alCerrar } from './ui.js';

let cargandoZxing = null;
function cargarZxing() {
  if (window.ZXing) return Promise.resolve(window.ZXing);
  cargandoZxing ||= new Promise((ok, mal) => {
    const s = document.createElement('script');
    s.src = './js/lib/zxing.min.js';
    s.onload = () => ok(window.ZXing);
    s.onerror = () => mal(new Error('No se pudo cargar el lector'));
    document.head.appendChild(s);
  });
  return cargandoZxing;
}

// Abre la cámara y devuelve el código leído (o null si se cierra)
export function escanear(titulo = 'Escanear') {
  return new Promise((ok) => {
    let listo = false, stream = null, parar = () => {};
    const d = abrirHoja(titulo, `<div class="escaner"><video playsinline muted></video><div class="mira"></div></div>
      <p class="texto-hoja centro" data-msg>Apunta al código de barras de la etiqueta.</p>
      <details class="a-mano"><summary>Escribir el código a mano</summary>
        <div class="monto-fila"><input name="codigo" inputmode="numeric" autocomplete="off" placeholder="7558694781286"><button type="button" class="btn btn-verde" data-usar>Usar</button></div></details>`);
    const video = d.querySelector('video');
    const msg = d.querySelector('[data-msg]');
    const terminar = (codigo) => {
      if (listo) return; listo = true;
      parar();
      stream?.getTracks().forEach((t) => t.stop());
      if (codigo && navigator.vibrate) navigator.vibrate(80);
      cerrarHoja();
      ok(codigo || null);
    };
    alCerrar(d, () => terminar(null));
    d.querySelector('[data-usar]').addEventListener('click', () => {
      const v = d.querySelector('[name=codigo]').value.replace(/\D/g, '');
      if (v) terminar(v);
    });

    (async () => {
      try {
        if (!navigator.mediaDevices?.getUserMedia) throw new Error('Este navegador no deja usar la cámara.');
        if ('BarcodeDetector' in window) {
          const det = new window.BarcodeDetector({ formats: ['ean_13', 'ean_8', 'upc_a', 'upc_e', 'code_128', 'code_39', 'qr_code'] });
          stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
          video.srcObject = stream; await video.play();
          let vivo = true; parar = () => { vivo = false; };
          const ciclo = async () => {
            if (!vivo) return;
            try { const r = await det.detect(video); if (r[0]?.rawValue) return terminar(r[0].rawValue); } catch { /* sigue intentando */ }
            setTimeout(ciclo, 180);
          };
          ciclo();
        } else {
          msg.textContent = 'Abriendo la cámara...';
          const Z = await cargarZxing();
          const lector = new Z.BrowserMultiFormatReader();
          parar = () => lector.reset();
          msg.textContent = 'Apunta al código de barras de la etiqueta.';
          await lector.decodeFromConstraints({ video: { facingMode: 'environment' } }, video, (res) => { if (res) terminar(res.getText()); });
        }
      } catch (e) {
        msg.textContent = (e.name === 'NotAllowedError' ? 'La cámara no tiene permiso. Actívalo en el navegador o escribe el código a mano.' : e.message || 'No se pudo abrir la cámara.');
        d.querySelector('details').open = true;
        aviso('No se pudo usar la cámara');
      }
    })();
  });
}
