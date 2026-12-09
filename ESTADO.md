# Naturandes (app sencilla) — RETIRADA

Desde el 1-12-2026 esta app solo redirige a https://naturandes-app.web.app/ (repo Thecarlos583/naturandes-app).

**Por qué:** Carlos la vio «muy básica» y la lista de la tía (docs/lista-tia.md en naturandes-app) pide usarla
en la PC y en el celular a la vez, con todo actualizado solo. Eso necesita sincronizar, y la app grande en Firebase
(plan Spark, gratis, sin tarjeta) ya lo hace. Carlos decidió: una sola app, costo $0, «tú decide dónde».

- `index.html` manda a la app nueva y borra lo guardado; `sw.js` se da de baja en los teléfonos que la hayan abierto.
- El código de la versión sencilla quedó en el historial de git (commit «Naturandes: ruta, cobros, inventario...»).

- 9-dic (seguridad 71): .gitignore ampliado. Informe: Paginas_webs/docs/seguridad.md.
