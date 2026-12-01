// Animación de entrada con el logo. Se ve una vez por visita (y se puede saltar tocando).
import { NOMBRE_TIENDA, FRASE_TIENDA } from './config.js?v=c3303c1b';
import { esc, logoGuardado, ajustesGuardados } from './datos.js?v=c3303c1b';
import { iniciarPetalos, resolverEfecto } from './petalos.js?v=c3303c1b';

const CLAVE = 'ross-entrada-vista';

export function mostrarEntrada({ forzar = false } = {}) {
  const reducido = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let vista = false;
  try { vista = sessionStorage.getItem(CLAVE) === '1'; } catch { /* sin almacenamiento */ }
  if ((vista || reducido) && !forzar) return;
  try { sessionStorage.setItem(CLAVE, '1'); } catch { /* sin almacenamiento */ }

  const letras = [...FRASE_TIENDA.toUpperCase()].map((l, i) =>
    `<span style="--i:${i}">${l === ' ' ? '&nbsp;' : esc(l)}</span>`).join('');
  const chispas = Array.from({ length: 14 }, (_, i) => {
    const angulo = (i / 14) * Math.PI * 2;
    const dist = 120 + (i % 3) * 38;
    return `<i style="--x:${Math.cos(angulo) * dist}px;--y:${Math.sin(angulo) * dist}px;--d:${(i % 4) * 60}ms"></i>`;
  }).join('');

  const capa = document.createElement('div');
  capa.className = 'entrada';
  capa.setAttribute('role', 'presentation');
  capa.innerHTML = `
    <canvas class="entrada-petalos" aria-hidden="true"></canvas>
    <div class="entrada-centro">
      <div class="entrada-logo">
        <svg class="entrada-anillo" viewBox="0 0 220 220" aria-hidden="true"><circle cx="110" cy="110" r="104"/></svg>
        <img src="${esc(logoGuardado())}" alt="${esc(NOMBRE_TIENDA)}" data-logo>
        <div class="entrada-chispas" aria-hidden="true">${chispas}</div>
      </div>
      <p class="entrada-frase" aria-label="${esc(FRASE_TIENDA)}">${letras}</p>
    </div>
    <button type="button" class="entrada-saltar">Saltar</button>`;
  document.body.append(capa);
  document.documentElement.classList.add('sin-scroll');

  const tipo = resolverEfecto(ajustesGuardados().efecto);
  const efecto = tipo
    ? iniciarPetalos(capa.querySelector('canvas'), { tipo, petalos: 34, destellos: 22, rafaga: true })
    : { detener() {} };

  let cerrada = false;
  const cerrar = () => {
    if (cerrada) return;
    cerrada = true;
    capa.classList.add('saliendo');
    document.documentElement.classList.remove('sin-scroll');
    setTimeout(() => { efecto.detener(); capa.remove(); }, 750);
  };
  const reloj = setTimeout(cerrar, 3400);
  capa.addEventListener('click', () => { clearTimeout(reloj); cerrar(); });
}
