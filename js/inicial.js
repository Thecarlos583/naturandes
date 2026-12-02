// Lo que trae la app la primera vez que se abre: productos, clientes de la ruta y la ruta base.
// No hay datos de ventas aquí: todo eso lo carga ella en su teléfono.

// Color de cada fruta (barras, columnas de la planilla y filas de las tarjetas)
export const SABORES = {
  parchita: { nombre: 'Parchita', color: '#D8B21E' },
  durazno: { nombre: 'Durazno', color: '#EE8A3A' },
  mora: { nombre: 'Mora', color: '#5E2A5C' },
  guanabana: { nombre: 'Guanábana', color: '#7FAE58' },
  mango: { nombre: 'Mango', color: '#F2A922' },
  tamarindo: { nombre: 'Tamarindo', color: '#8A5631' },
  guayaba: { nombre: 'Guayaba', color: '#E06A86' },
  fresa: { nombre: 'Fresa', color: '#D4283C' },
};

const p = (id, sabor, nombre, presentacion, enPlanilla, codigo = '') =>
  ({ id, sabor, nombre, presentacion, peso: '1 kg', precio: null, codigo, enPlanilla, minimo: 10 });

export const PRODUCTOS = [
  p('parchita', 'parchita', 'Parchita', 'Pulpa', true),
  p('durazno', 'durazno', 'Durazno', 'Pulpa', true),
  p('mora', 'mora', 'Mora', 'Pulpa', true),
  p('guanabana', 'guanabana', 'Guanábana', 'Pulpa', true, '7558694781286'),
  p('mango', 'mango', 'Mango', 'Pulpa', true),
  p('tamarindo', 'tamarindo', 'Tamarindo', 'Pulpa', true),
  p('guayaba', 'guayaba', 'Guayaba', 'Pulpa', true),
  p('fresa', 'fresa', 'Fresa', 'Pulpa', true),
  p('fresa-entera', 'fresa', 'Fresa entera', 'Entera', true),
  p('guanabana-motas', 'guanabana', 'Guanábana en motas', 'Motas', false),
  p('parchita-pepa', 'parchita', 'Parchita con pepa', 'Con pepa', false),
];

export const RUTA_BASE = 'Mérida – Mucuchíes';

export const CLIENTES = [
  'Los Tabay', 'Dol. Tabay', 'Cielo', 'El Castillo', 'Planet', 'Chapos Café', 'El Rincón de Giorgio',
  'El Kiosko Azul (Yagira)', 'El Kiosko Azul (Ismenia)', 'Sr. Ramón', "Tony's Bike", 'Terminal', 'Ángel Prof.',
];

export const CATEGORIAS_COMPRA = ['Fruta', 'Bolsas', 'Etiquetas', 'Químicos', 'Luz', 'Empleados', 'Gasoil y transporte', 'Otro'];
export const CATEGORIAS_GANADO = ['Compra del animal', 'Alimento', 'Medicina', 'Empleados', 'Otro gasto'];
export const BANCOS = ['Venezuela', 'Banesco', 'Mercantil', 'Provincial', 'BNC', 'Bancamiga', 'Tesoro', 'Bicentenario', 'Otro'];

export function estadoInicial() {
  const clientes = CLIENTES.map((nombre, i) => ({ id: 'c' + (i + 1), nombre, telefono: '', ruta: RUTA_BASE, orden: i + 1 }));
  return {
    version: 1,
    productos: PRODUCTOS.map((x) => ({ ...x })),
    clientes,
    rutas: [],
    cobros: [],
    pagosMoviles: [],
    deudas: [],
    producciones: [],
    ajustesInv: [],
    compras: [],
    facturas: [],
    ganado: [],
    finanzas: [],
    ahorros: [],
    agenda: [],
    tasa: { valor: 0, fecha: '', fuente: '' },
    config: { ultimoRespaldo: '', creada: new Date().toISOString() },
  };
}
