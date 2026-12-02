# Naturandes (app sencilla) — estado

App web personal de la tía (pulpas Naturandes, La Azulita). HTML, CSS y JS sin build, igual que Mi Rutina.
Los datos viven en el teléfono (IndexedDB); en el repo no hay ningún dato de ella.

- Enlace: https://thecarlos583.github.io/naturandes/
- Repo público `Thecarlos583/naturandes` (Carlos lo aprobó el 1-12: Pages gratis exige público; no lleva datos de ella).
- Prompt: `prompt-52-naturandes-app (3).md` (versión sencilla). La versión grande con Firebase es otro proyecto: `naturandes-app`.

## Hecho (1-12-2026, versión 52-20261201-2210, caché naturandes-v2)
- Barra: Inicio, Ruta, Cobros, Inventario, Más (Ganado, Mis finanzas, Facturas, Agenda, Clientes, Productos, Ajustes). En computadora la barra va a la izquierda.
- Ruta: ruta «Mérida – Mucuchíes» con sus 13 clientes en orden (leídos de la planilla; la fila tachada era «El Arare»). Tarjeta por cliente con menos/más o número escrito, pagos (Efectivo $, Efectivo Bs, Pago móvil con referencia y banco), «no estaba o cerrado», nota, agregar cliente en el camino. Planilla editable tipo Excel con totales por sabor. Terminar ruta: saca del inventario, pasa deudas a Cobros (si pagó de más, abona a deudas viejas), resumen del día y Compartir por WhatsApp. Historial y «Reabrir para corregir».
- Cobros: deudores (la deuda más vieja primero), abono (se descuenta de lo más viejo), WhatsApp con mensaje amable, pagos móviles con casilla Verificado, «Lo que debo» con abonos.
- Inventario: congelador por sabor con aviso de pocas, «Contar» para cuadrar, producción («Hoy hice»), compras con «Agregar otro» y foto achicada, ganancia por pulpa (costo = compras del mes / pulpas hechas del mes).
- Facturas (compras y ventas, fotos, pagada/pendiente, buscador, filtro y mes), Ganado (cochinos y pollos, venta por kilo), Mis finanzas (ojo para ocultar, ahorros en dólares con tasa), Agenda (los de hoy salen en Inicio).
- Tasa BCV automática desde ve.dolarapi.com; sin internet usa la última y se puede escribir a mano. Montos en $ y Bs.
- Escáner: BarcodeDetector o ZXing guardado en `js/lib`. Guanábana 1 kg trae el código 7558694781286; los demás los asigna ella.
- Respaldo: Guardar (comparte el archivo por WhatsApp o lo descarga) e Importar; aviso a los 7 días.
- Vista planilla en Ruta, Cobros, Inventario, Compras, Ganado y Mis finanzas (en computadora abre así). Selector de mes en Inicio, Inventario, Compras, Ganado y Mis finanzas.
- Probado a 390 px y 1440 px con Playwright: ruta de 3 clientes, resumen, abono, producción, compra con foto, factura con foto, planillas; sin internet y criterios de instalación. Los datos de prueba quedaron solo en navegadores de prueba descartados.

## Falta
- Que la tía ponga los precios (mientras tanto la app cuenta pulpas y dice «sin precio»).
- Que escanee las etiquetas de los demás sabores para asignar códigos.
- Teléfonos de los clientes para el botón de cobrar por WhatsApp (hoy abre WhatsApp sin número).
- Probar el escáner con la cámara real de su teléfono.

## Publicar
Cambiar archivos → subir `VERSION` en `sw.js` y la marca `build` en `index.html` → commit y push a `main`. GitHub Pages publica solo.
