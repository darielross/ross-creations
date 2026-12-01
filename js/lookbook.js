// Lookbook «Así se lucen»: fotos con modelo y puntos tocables sobre cada pieza.
// Para agregar otra foto: súbela a img/lookbook/ y añade un elemento a LOOKS.
// x / y = posición del punto en porcentaje de la foto (0 = izquierda/arriba, 100 = derecha/abajo).
import { esc, precio } from './datos.js?v=0ee61b91';
import { abrirVistaRapida } from './interaccion.js?v=0ee61b91';

export const LOOKS = [
  {
    foto: 'img/lookbook/modelo-1.webp',
    alt: 'Modelo con collar triple de perlas y pulsera dorada',
    titulo: 'Color que se nota',
    texto: 'Perlas en vino, coral y crema con un toque dorado.',
    piezas: [
      { codigo: 'AC-004', x: 31, y: 43 },
      { codigo: 'AC-005', x: 84, y: 96 },
    ],
  },
];

// productos: Map codigo -> producto (solo se muestran los puntos de piezas disponibles)
export function pintarLookbook(contenedor, productos) {
  const looks = LOOKS.map((look) => ({ ...look, piezas: look.piezas.filter((p) => productos.has(p.codigo)) }))
    .filter((look) => look.piezas.length);
  if (!looks.length) { contenedor.innerHTML = ''; return; }

  contenedor.innerHTML = looks.map((look, li) => `
    <article class="look" data-revelar>
      <div class="look-foto">
        <img src="${esc(look.foto)}" alt="${esc(look.alt)}" loading="lazy" width="900" height="1634">
        ${look.piezas.map((pz, i) => {
          const p = productos.get(pz.codigo);
          const lado = pz.x > 60 ? 'izquierda' : 'derecha';
          const arriba = pz.y > 80 ? ' arriba' : '';
          return `<button type="button" class="punto" style="left:${pz.x}%;top:${pz.y}%;--i:${i}"
              data-look="${li}" data-codigo="${esc(p.codigo)}" aria-label="Ver ${esc(p.nombre)}, ${precio(p.precio)}">
              <span class="punto-etiqueta ${lado}${arriba}">${esc(p.nombre)}<b>${precio(p.precio)}</b></span>
            </button>`;
        }).join('')}
      </div>
      <div class="look-texto">
        <span class="look-sobre">Así se lucen</span>
        <h2>${esc(look.titulo)}</h2>
        <p>${esc(look.texto)}</p>
        <ul class="look-piezas">
          ${look.piezas.map((pz) => {
            const p = productos.get(pz.codigo);
            return `<li><button type="button" data-codigo="${esc(p.codigo)}">
              <img src="${esc(p.fotos?.[0] || '')}" alt="" width="56" height="56" loading="lazy">
              <span><strong>${esc(p.nombre)}</strong>${precio(p.precio)}</span><i aria-hidden="true">→</i>
            </button></li>`;
          }).join('')}
        </ul>
      </div>
    </article>`).join('');

  contenedor.addEventListener('click', (e) => {
    const boton = e.target.closest('[data-codigo]');
    if (!boton) return;
    const p = productos.get(boton.dataset.codigo);
    if (p) abrirVistaRapida(p);
  });
}
