// Lookbook «Así se lucen»: fotos con modelo y puntos tocables sobre cada pieza.
// Los looks se crean y editan desde el panel (pestaña «Lookbook»).
// x / y de cada pieza = posición del punto en porcentaje de la foto.
import { esc, precio } from './datos.js?v=4e2a134a';
import { abrirVistaRapida } from './interaccion.js?v=4e2a134a';

// productos: Map codigo -> producto (solo se muestran los puntos de piezas disponibles)
export function pintarLookbook(contenedor, productos, looks = []) {
  const lista = looks
    .filter((look) => look.visible !== false && look.foto)
    .map((look) => ({ ...look, piezas: (look.piezas || []).filter((p) => productos.has(p.codigo)) }))
    .filter((look) => look.piezas.length);
  if (!lista.length) { contenedor.innerHTML = ''; return; }

  contenedor.innerHTML = lista.map((look) => `
    <article class="look" data-revelar>
      <div class="look-foto">
        <img src="${esc(look.foto)}" alt="${esc(look.titulo || 'Foto con modelo')}" loading="lazy">
        ${look.piezas.map((pz, i) => {
          const p = productos.get(pz.codigo);
          const lado = pz.x > 60 ? 'izquierda' : 'derecha';
          const arriba = pz.y > 80 ? ' arriba' : '';
          return `<button type="button" class="punto" style="left:${Number(pz.x)}%;top:${Number(pz.y)}%;--i:${i}"
              data-codigo="${esc(p.codigo)}" aria-label="Ver ${esc(p.nombre)}, ${precio(p.precio)}">
              <span class="punto-etiqueta ${lado}${arriba}">${esc(p.nombre)}<b>${precio(p.precio)}</b></span>
            </button>`;
        }).join('')}
      </div>
      <div class="look-texto">
        <span class="look-sobre">Así se lucen</span>
        ${look.titulo ? `<h2>${esc(look.titulo)}</h2>` : ''}
        ${look.texto ? `<p>${esc(look.texto)}</p>` : ''}
        <ul class="look-piezas">
          ${[...new Set(look.piezas.map((pz) => pz.codigo))].map((codigo) => {
            const p = productos.get(codigo);
            return `<li><button type="button" data-codigo="${esc(p.codigo)}">
              <img src="${esc(p.fotos?.[0] || '')}" alt="" width="56" height="56" loading="lazy">
              <span><strong>${esc(p.nombre)}</strong>${precio(p.precio)}</span><i aria-hidden="true">→</i>
            </button></li>`;
          }).join('')}
        </ul>
      </div>
    </article>`).join('');

  if (!contenedor.dataset.escuchando) {
    contenedor.dataset.escuchando = '1';
    contenedor.addEventListener('click', (e) => {
      const boton = e.target.closest('[data-codigo]');
      if (!boton) return;
      const p = productos.get(boton.dataset.codigo);
      if (p) abrirVistaRapida(p);
    });
  }
}
