// Sección «Clientes felices»: reseñas que la dueña sube desde el panel.
import { esc, enlace } from './datos.js?v=4e2a134a';

export function estrellasHTML(n) {
  const llenas = Math.max(0, Math.min(5, Number(n) || 0));
  return `<span class="estrellas" role="img" aria-label="${llenas} de 5 estrellas">${'★'.repeat(llenas)}<span class="estrellas-vacias">${'★'.repeat(5 - llenas)}</span></span>`;
}

// productos: Map codigo -> producto, para enlazar «Pidió: …»
export function pintarResenas(contenedor, resenas, productos = new Map()) {
  const lista = resenas.filter((r) => r.visible !== false);
  if (!lista.length) { contenedor.innerHTML = ''; return; }
  const promedio = lista.reduce((s, r) => s + r.estrellas, 0) / lista.length;

  contenedor.innerHTML = `
    <div class="resenas-cabecera" data-revelar>
      <div>
        <span class="look-sobre">Lo que dicen</span>
        <h2>Clientes felices</h2>
      </div>
      <div class="resenas-promedio">${estrellasHTML(Math.round(promedio))}<span>${promedio.toFixed(1)} · ${lista.length} ${lista.length === 1 ? 'reseña' : 'reseñas'}</span></div>
    </div>
    <div class="resenas-pista" tabindex="0" aria-label="Reseñas, desliza para ver más">
      ${lista.map((r) => {
        const p = r.producto_codigo && productos.get(r.producto_codigo);
        return `
        <figure class="resena" data-revelar>
          ${r.foto ? `<img src="${esc(r.foto)}" alt="Foto del pedido de ${esc(r.nombre)}" loading="lazy" data-zoom width="320" height="240">` : ''}
          <div class="resena-cuerpo">
            ${estrellasHTML(r.estrellas)}
            <blockquote>«${esc(r.texto)}»</blockquote>
            <figcaption>
              <span class="resena-inicial" aria-hidden="true">${esc((r.nombre || '?').trim().charAt(0).toUpperCase())}</span>
              <span><strong>${esc(r.nombre)}</strong>
              ${p ? `<a href="${enlace('producto.html?c=' + encodeURIComponent(p.codigo))}">Pidió: ${esc(p.nombre)}</a>` : ''}</span>
            </figcaption>
          </div>
        </figure>`;
      }).join('')}
    </div>
    ${lista.length > 1 ? `<div class="resenas-puntos" aria-hidden="true">${lista.map((_, i) => `<span class="${i ? '' : 'activo'}"></span>`).join('')}</div>` : ''}
    ${lista.length > 1 ? `<div class="resenas-flechas">
      <button type="button" data-mover="-1" aria-label="Reseña anterior">‹</button>
      <button type="button" data-mover="1" aria-label="Reseña siguiente">›</button>
    </div>` : ''}`;

  const pista = contenedor.querySelector('.resenas-pista');
  const puntos = [...contenedor.querySelectorAll('.resenas-puntos span')];
  pista.addEventListener('scroll', () => {
    const tarjetas = [...pista.querySelectorAll('.resena')];
    const centro = pista.getBoundingClientRect().left + pista.clientWidth / 2;
    let activa = 0, menor = Infinity;
    tarjetas.forEach((t, i) => {
      const r = t.getBoundingClientRect();
      const d = Math.abs(r.left + r.width / 2 - centro);
      if (d < menor) { menor = d; activa = i; }
    });
    puntos.forEach((p, i) => p.classList.toggle('activo', i === activa));
  }, { passive: true });
  contenedor.querySelectorAll('[data-mover]').forEach((b) => b.addEventListener('click', () => {
    const tarjeta = pista.querySelector('.resena');
    pista.scrollBy({ left: Number(b.dataset.mover) * (tarjeta.offsetWidth + 14), behavior: 'smooth' });
  }));
}
