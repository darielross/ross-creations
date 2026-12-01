// Datos de ejemplo para probar la web sin Supabase (se usan solo con ?demo).

function dibujo(fondo, figura) {
  return 'data:image/svg+xml;utf8,' + encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400"><rect width="400" height="400" fill="${fondo}"/>${figura}</svg>`
  );
}

const ramo = (c1, c2) => `<g><path d="M200 380 L170 230 L230 230 Z" fill="#C9789A"/>
  <circle cx="160" cy="180" r="48" fill="${c1}"/><circle cx="240" cy="180" r="48" fill="${c2}"/>
  <circle cx="200" cy="130" r="52" fill="${c1}" opacity=".9"/><circle cx="200" cy="200" r="40" fill="#F3C6D6"/>
  <circle cx="200" cy="200" r="16" fill="#2D2A32" opacity=".25"/></g>`;
const caja = (c) => `<rect x="90" y="190" width="220" height="150" rx="12" fill="#2D2A32" opacity=".85"/>
  <circle cx="150" cy="180" r="40" fill="${c}"/><circle cx="210" cy="170" r="44" fill="#AD1457"/><circle cx="265" cy="185" r="36" fill="${c}"/>`;
const bandeja = `<ellipse cx="200" cy="260" rx="150" ry="60" fill="#C9789A"/><ellipse cx="200" cy="250" rx="130" ry="48" fill="#FFF7FA"/>
  <circle cx="150" cy="240" r="26" fill="#AD1457"/><rect x="190" y="215" width="60" height="40" rx="6" fill="#F8BBD0"/><circle cx="270" cy="250" r="18" fill="#EC407A"/>`;
const regalo = (c) => `<rect x="110" y="170" width="180" height="160" rx="10" fill="${c}"/><rect x="190" y="170" width="20" height="160" fill="#FFF7FA"/>
  <rect x="100" y="150" width="200" height="34" rx="8" fill="${c}"/><path d="M200 150 C160 100 130 130 200 150 C270 130 240 100 200 150" fill="#AD1457"/>`;
const cadena = (c) => `<path d="M90 110 Q200 330 310 110" fill="none" stroke="#2D2A32" stroke-width="6"/><circle cx="200" cy="232" r="26" fill="${c}"/>`;
const pulsera = (c) => `<ellipse cx="200" cy="210" rx="120" ry="80" fill="none" stroke="#2D2A32" stroke-width="10"/>
  <circle cx="200" cy="290" r="18" fill="${c}"/><circle cx="110" cy="250" r="12" fill="${c}"/><circle cx="290" cy="250" r="12" fill="${c}"/>`;

export const CATEGORIAS_DEMO = [
  { id: 1, categoria: 'Flores', nombre: 'Arreglos florales', orden: 1, visible: true },
  { id: 2, categoria: 'Flores', nombre: 'Ramos', orden: 2, visible: true },
  { id: 3, categoria: 'Flores', nombre: 'Cajas con flores', orden: 3, visible: true },
  { id: 4, categoria: 'Flores', nombre: 'Fechas especiales', orden: 4, visible: true },
  { id: 5, categoria: 'Detalles', nombre: 'Bandejas y desayunos sorpresa', orden: 1, visible: true },
  { id: 6, categoria: 'Detalles', nombre: 'Regalos personalizados', orden: 2, visible: true },
  { id: 7, categoria: 'Detalles', nombre: 'Globos y complementos', orden: 3, visible: true },
  { id: 8, categoria: 'Accesorios', nombre: 'Cadenas', orden: 1, visible: true },
  { id: 9, categoria: 'Accesorios', nombre: 'Pulseras', orden: 2, visible: true },
  { id: 10, categoria: 'Accesorios', nombre: 'Aretes', orden: 3, visible: true },
  { id: 11, categoria: 'Accesorios', nombre: 'Temporada', orden: 4, visible: true },
];

const p = (codigo, nombre, subcategoria_id, precio, fotos, extra = {}) => ({
  codigo, nombre, subcategoria_id, precio, fotos,
  descripcion: 'Producto de ejemplo para ver cómo se verá el catálogo.',
  personalizable: false, etiqueta: null, disponible: true, destacado: false,
  creado: '2026-11-30', ...extra,
});

export const PRODUCTOS_DEMO = [
  p('FL-001', 'Ramo de 12 rosas', 2, 2500, [dibujo('#FFF7FA', ramo('#EC407A', '#AD1457')), dibujo('#FCE4EC', ramo('#EC407A', '#F8BBD0'))],
    { destacado: true, etiqueta: 'Más vendido', personalizable: true, descripcion: 'Doce rosas con papel kraft y tarjeta con tu mensaje.' }),
  p('FL-002', 'Arreglo melocotón y suculentas', 1, 3200, [dibujo('#FCE4EC', ramo('#F8BBD0', '#F3C6D6'))], { destacado: true, etiqueta: 'Nuevo' }),
  p('FL-003', 'Caja de flores mixtas', 3, 2800, [dibujo('#FFF7FA', caja('#F8BBD0'))], { personalizable: true }),
  p('FL-004', 'Ramo de graduación', 4, 1900, [dibujo('#F8BBD0', ramo('#FFF7FA', '#EC407A'))], { etiqueta: 'Temporada' }),
  p('DE-001', 'Desayuno sorpresa', 5, 2200, [dibujo('#FCE4EC', bandeja)], { destacado: true, personalizable: true }),
  p('DE-002', 'Caja de regalo con nombre', 6, 1500, [dibujo('#FFF7FA', regalo('#F3C6D6'))], { personalizable: true, etiqueta: 'Nuevo' }),
  p('DE-003', 'Set de globos', 7, 900, [dibujo('#F8BBD0', regalo('#EC407A'))]),
  p('AC-001', 'Cadena con dije de corazón', 8, 850, [dibujo('#FFF7FA', cadena('#EC407A'))], { destacado: true }),
  p('AC-002', 'Pulsera de perlas', 9, 650, [dibujo('#FCE4EC', pulsera('#FFF7FA'))]),
  p('AC-004', 'Collar triple de perlas de colores', 8, 1200, ['img/lookbook/collar-1.webp', 'img/lookbook/collar-2.webp'], { etiqueta: 'Nuevo', destacado: true }),
  p('AC-005', 'Pulsera de cadena dorada', 9, 650, ['img/lookbook/pulsera-1.webp', 'img/lookbook/modelo-1.webp']),
  p('AC-003', 'Pulsera navideña', 11, 700, [dibujo('#F3C6D6', pulsera('#EC407A'))], { etiqueta: 'Temporada' }),
];

// Reseñas de EJEMPLO (solo se ven con ?demo; las reales las sube la dueña desde el panel)
export const RESENAS_DEMO = [
  { id: 1, nombre: 'Clienta de ejemplo', texto: 'Así se verá una reseña con foto. Aquí va lo que la clienta escribió sobre su pedido.', estrellas: 5, foto: dibujo('#FFEAF3', ramo('#F78BB8', '#B5286A')), producto_codigo: 'FL-001', visible: true, creado: '2026-11-28' },
  { id: 2, nombre: 'Cliente de ejemplo', texto: 'Una reseña sin foto se ve así: solo el comentario, las estrellas y el nombre.', estrellas: 5, foto: '', producto_codigo: 'DE-001', visible: true, creado: '2026-11-27' },
  { id: 3, nombre: 'Otra clienta de ejemplo', texto: 'Las reseñas se deslizan de lado y se pueden ocultar desde el panel sin borrarlas.', estrellas: 4, foto: dibujo('#111014', cadena('#F78BB8')), producto_codigo: 'AC-001', visible: true, creado: '2026-11-25' },
];

export const LOOKS_DEMO = [
  { id: 1, foto: 'img/lookbook/modelo-1.webp', titulo: 'Color que se nota', texto: 'Perlas en vino, coral y crema con un toque dorado.',
    piezas: [{ codigo: 'AC-004', x: 31, y: 43 }, { codigo: 'AC-005', x: 84, y: 96 }], visible: true, orden: 0 },
];
