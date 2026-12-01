// Franja de anuncios que se mueve arriba del todo.
// Los emojis forman un patrón suave de fondo; cada mensaje lleva su propio fondo para que el patrón no tape las letras.
import { esc } from './datos.js?v=f598481c';

const VELOCIDADES = { lenta: 70, normal: 45, rapida: 28 }; // segundos por vuelta (para unos 3 mensajes)

// Separa un texto en emojis/caracteres visibles (respeta emojis compuestos como 👩‍👧).
export function separarEmojis(texto) {
  const t = String(texto || '').replace(/\s+/g, '');
  if (!t) return [];
  if ('Segmenter' in Intl) return [...new Intl.Segmenter('es', { granularity: 'grapheme' }).segment(t)].map((s) => s.segment);
  return [...t];
}

// Patrón de fondo: una imagen SVG con los emojis repetidos y medio transparentes.
function patron(emojis) {
  const lista = separarEmojis(emojis).slice(0, 6);
  if (!lista.length) return 'none';
  const celdas = lista.map((e, i) =>
    `<text x="${18 + i * 34}" y="${i % 2 ? 30 : 16}" font-size="13" opacity=".38">${e}</text>`).join('');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${lista.length * 34 + 4}" height="40">${celdas}</svg>`;
  return `url("data:image/svg+xml;utf8,${encodeURIComponent(svg)}")`;
}

export function htmlFranja(config) {
  const c = config || {};
  const mensajes = (c.mensajes || []).map((m) => String(m).trim()).filter(Boolean);
  if (!c.activa || !mensajes.length) return '';
  const separador = separarEmojis(c.emojis)[0] || '✦';
  const vuelta = mensajes.map((m) =>
    `<span class="franja-msj">${esc(m)}</span><span class="franja-sep" aria-hidden="true">${esc(separador)}</span>`).join('');
  // Se repite el contenido para que el movimiento no tenga cortes
  const repeticiones = Math.max(2, Math.ceil(6 / mensajes.length));
  const bloque = Array.from({ length: repeticiones }, () => vuelta).join('');
  const segundos = (VELOCIDADES[c.velocidad] || VELOCIDADES.normal) * Math.max(1, (mensajes.join(' ').length * repeticiones) / 120);
  return `
    <div class="franja" role="region" aria-label="Anuncios"
      style="--franja-fondo:${esc(c.fondo || '#111014')};--franja-texto:${esc(c.texto || '#F78BB8')};--franja-patron:${patron(c.emojis)};--franja-duracion:${segundos.toFixed(1)}s">
      <p class="sr-only">${mensajes.map(esc).join(' · ')}</p>
      <div class="franja-pista" aria-hidden="true">
        <div class="franja-bloque">${bloque}</div>
        <div class="franja-bloque">${bloque}</div>
      </div>
    </div>`;
}

export function pintarFranja(contenedor, config) {
  contenedor.innerHTML = htmlFranja(config);
  // La franja queda fija arriba; el encabezado y los filtros se acomodan debajo
  document.documentElement.style.setProperty('--alto-franja', contenedor.firstElementChild ? '36px' : '0px');
}
