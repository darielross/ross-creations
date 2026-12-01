// Interactividad de la tienda: animaciones, lista de pedido, vista rápida y visor de fotos.
import { WHATSAPP, INSTAGRAM } from './config.js?v=f598481c';
import { esc, precio, enlace, FOTO_VACIA, logoGuardado, ajustesGuardados } from './datos.js?v=f598481c';
import { estadoTienda, htmlAviso } from './horario.js?v=f598481c';

const MOVIMIENTO_REDUCIDO = matchMedia('(prefers-reduced-motion: reduce)').matches;

// =============================================================
// 1. Animación de aparición al bajar
// =============================================================
const observador = 'IntersectionObserver' in window && !MOVIMIENTO_REDUCIDO
  ? new IntersectionObserver((entradas) => {
      entradas.forEach((e) => {
        if (!e.isIntersecting) return;
        e.target.classList.add('revelado');
        observador.unobserve(e.target);
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.05 })
  : null;

// Busca elementos con data-revelar que todavía no se han animado.
export function revelar(raiz = document) {
  const pendientes = raiz.querySelectorAll('[data-revelar]:not(.revelado)');
  pendientes.forEach((el, i) => {
    if (!observador) { el.classList.add('revelado'); return; }
    el.style.setProperty('--retraso', `${Math.min(i % 8, 7) * 55}ms`);
    observador.observe(el);
  });
}

// =============================================================
// Segunda foto: en computadora al pasar el mouse; en celular se alterna sola
// =============================================================
const SIN_HOVER = matchMedia('(hover: none)').matches;
const tarjetasVisibles = new Set();
const observadorFotos = 'IntersectionObserver' in window
  ? new IntersectionObserver((entradas) => entradas.forEach((e) =>
      (e.isIntersecting ? tarjetasVisibles.add(e.target) : tarjetasVisibles.delete(e.target))), { threshold: 0.6 })
  : null;
let relojFotos = null;

export function alternarFotos(raiz = document) {
  if (!SIN_HOVER || MOVIMIENTO_REDUCIDO || !observadorFotos) return;
  raiz.querySelectorAll('.tarjeta-fotos.con-segunda').forEach((t) => observadorFotos.observe(t));
  if (relojFotos) return;
  let turno = 0;
  relojFotos = setInterval(() => {
    if (document.hidden) return;
    turno += 1;
    // alterna en grupos para que no cambien todas a la vez
    [...tarjetasVisibles].forEach((t, i) => { if ((i + turno) % 2 === 0) t.classList.toggle('alterna'); });
  }, 2600);
}

// =============================================================
// Destello donde se toca la pantalla
// =============================================================
function destelloAlTocar(e) {
  if (MOVIMIENTO_REDUCIDO || e.pointerType === 'mouse' && e.button !== 0) return;
  if (e.target.closest('input, textarea, select, .visor')) return;
  const chispa = document.createElement('span');
  chispa.className = 'toque-destello';
  chispa.style.left = `${e.clientX}px`;
  chispa.style.top = `${e.clientY}px`;
  chispa.setAttribute('aria-hidden', 'true');
  chispa.innerHTML = Array.from({ length: 6 }, (_, i) => {
    const a = (i / 6) * Math.PI * 2 + Math.random() * 0.5;
    const d = 18 + Math.random() * 16;
    return `<i style="--x:${(Math.cos(a) * d).toFixed(1)}px;--y:${(Math.sin(a) * d).toFixed(1)}px"></i>`;
  }).join('');
  document.body.append(chispa);
  setTimeout(() => chispa.remove(), 700);
}

// =============================================================
// Transición suave hacia la página del producto
// =============================================================
function prepararTransicion(e) {
  const enlaceProducto = e.target.closest('a[href*="producto.html"]');
  if (!enlaceProducto || e.metaKey || e.ctrlKey || e.shiftKey) return;
  document.querySelectorAll('[style*="view-transition-name"]').forEach((el) => { el.style.viewTransitionName = ''; });
  // la foto que «vuela»: la de la diapositiva, o la que se está viendo en la vista rápida
  let foto = enlaceProducto.querySelector('img');
  const vista = enlaceProducto.closest('.hoja-cuerpo');
  if (vista) {
    const pista = vista.querySelector('.galeria-pista');
    foto = pista?.children[Math.round(pista.scrollLeft / Math.max(pista.clientWidth, 1))] || foto;
  }
  if (foto) foto.style.viewTransitionName = 'foto-producto';
}
// Al volver atrás, quitar el nombre para que no se repita
window.addEventListener('pageshow', () => {
  document.querySelectorAll('[style*="view-transition-name"]').forEach((el) => { el.style.viewTransitionName = ''; });
});

// =============================================================
// Envoltura de regalo antes de abrir WhatsApp
// =============================================================
export function enviarConEnvoltura(url) {
  const escritorio = matchMedia('(hover: hover) and (pointer: fine)').matches;
  // Los celulares solo abren la app de WhatsApp si la persona toca algo en ese momento.
  // Por eso: en celular la animación termina con un botón «Abrir WhatsApp» (o se toca el regalo).
  // En computadora se abre en otra pestaña al instante, mientras se ve la animación.
  if (escritorio) window.open(url, '_blank', 'noopener');
  if (MOVIMIENTO_REDUCIDO && escritorio) return;

  const duracion = escritorio ? 1900 : 5000;
  const capa = document.createElement('div');
  capa.className = 'envoltura';
  capa.setAttribute('role', 'dialog');
  capa.setAttribute('aria-label', 'Enviando tu pedido');
  capa.style.setProperty('--duracion-envoltura', `${MOVIMIENTO_REDUCIDO ? 0 : duracion}ms`);
  capa.innerHTML = `
    <div class="envoltura-escena" aria-hidden="true">
      <svg viewBox="0 0 200 200" class="envoltura-caja">
        <g class="caja-base"><rect x="45" y="95" width="110" height="80" rx="6" fill="#F78BB8"/><rect x="45" y="95" width="110" height="14" fill="#F06FA6"/></g>
        <rect class="caja-cinta" x="93" y="95" width="14" height="80" fill="#111014"/>
        <g class="caja-tapa"><rect x="38" y="78" width="124" height="24" rx="5" fill="#F9A8CB"/><rect x="93" y="78" width="14" height="24" fill="#111014"/></g>
        <g class="caja-lazo">
          <path d="M97 80 L82 112 L90 110 L95 118 L100 82 Z" fill="#D6247A" stroke="#FFFFFF" stroke-width="1.5" stroke-linejoin="round"/>
          <path d="M103 80 L118 112 L110 110 L105 118 L100 82 Z" fill="#D6247A" stroke="#FFFFFF" stroke-width="1.5" stroke-linejoin="round"/>
          <path d="M100 78 C 84 44, 46 46, 56 70 C 62 84, 86 84, 100 78 Z" fill="#E33B8C" stroke="#FFFFFF" stroke-width="2.5" stroke-linejoin="round"/>
          <path d="M100 78 C 116 44, 154 46, 144 70 C 138 84, 114 84, 100 78 Z" fill="#E33B8C" stroke="#FFFFFF" stroke-width="2.5" stroke-linejoin="round"/>
          <path d="M66 62 C 70 54, 80 54, 88 62" fill="none" stroke="#FFC3DD" stroke-width="3" stroke-linecap="round"/>
          <path d="M112 62 C 120 54, 130 54, 134 62" fill="none" stroke="#FFC3DD" stroke-width="3" stroke-linecap="round"/>
          <ellipse cx="100" cy="78" rx="10" ry="9" fill="#F78BB8" stroke="#FFFFFF" stroke-width="2.5"/>
        </g>
      </svg>
      <div class="envoltura-chispas">${Array.from({ length: 12 }, (_, i) => {
        const a = (i / 12) * Math.PI * 2;
        return `<i style="--x:${(Math.cos(a) * 110).toFixed(0)}px;--y:${(Math.sin(a) * 90).toFixed(0)}px"></i>`;
      }).join('')}</div>
    </div>
    <p class="envoltura-texto">Tu pedido va camino a <strong>ROSS CREATIONS</strong> 💌</p>
    ${escritorio
      ? '<p class="envoltura-sub">Te abrimos WhatsApp en otra pestaña</p>'
      : `<p class="envoltura-sub" id="envoltura-sub">Envolviendo tu pedido…</p>
         <div class="envoltura-barra" aria-hidden="true"><span></span></div>
         <a class="boton boton-rosa envoltura-abrir" href="${esc(url)}">${ICONO_WA_BOTON} Abrir WhatsApp</a>
         <button type="button" class="enlace-simple envoltura-cancelar">Volver a la tienda</button>`}`;
  document.body.append(capa);
  document.documentElement.classList.add('sin-scroll');

  const cerrar = () => {
    capa.classList.add('saliendo');
    document.documentElement.classList.remove('sin-scroll');
    setTimeout(() => capa.remove(), 450);
  };

  if (escritorio) { setTimeout(cerrar, duracion); return; }

  const abrir = capa.querySelector('.envoltura-abrir');
  // Al tocar el botón se abre WhatsApp (es un enlace normal: así el celular abre la app)
  abrir.addEventListener('click', () => setTimeout(cerrar, 600));
  // Tocar el regalo también lo abre
  capa.querySelector('.envoltura-escena').addEventListener('click', () => abrir.click());
  capa.querySelector('.envoltura-cancelar').addEventListener('click', cerrar);
  setTimeout(() => {
    capa.classList.add('lista');
    capa.querySelector('#envoltura-sub').textContent = '¡Listo! Toca el botón para enviarlo';
    abrir.focus({ preventScroll: true });
  }, MOVIMIENTO_REDUCIDO ? 0 : duracion);
}

const ICONO_WA_BOTON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8s-.4-.1-.6.1-.7.8-.8 1-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.3-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.7a2.7 2.7 0 0 0 1.8-1.3 2.2 2.2 0 0 0 .1-1.3c0-.1-.2-.2-.4-.3z"/></svg>';

// =============================================================
// 2. Aviso flotante
// =============================================================
let temporizador;
export function aviso(texto) {
  let caja = document.getElementById('aviso-tienda');
  if (!caja) {
    caja = document.createElement('div');
    caja.id = 'aviso-tienda';
    caja.className = 'aviso-tienda';
    caja.setAttribute('role', 'status');
    document.body.append(caja);
  }
  caja.textContent = texto;
  caja.classList.add('visible');
  clearTimeout(temporizador);
  temporizador = setTimeout(() => caja.classList.remove('visible'), 2200);
}

// =============================================================
// 3. Hojas (paneles que suben desde abajo)
// =============================================================
function crearHoja(id, etiqueta) {
  const hoja = document.createElement('dialog');
  hoja.id = id;
  hoja.className = 'hoja';
  hoja.setAttribute('aria-label', etiqueta);
  hoja.innerHTML = `<div class="hoja-asa" aria-hidden="true"></div>
    <button type="button" class="hoja-cerrar" aria-label="Cerrar">✕</button>
    <div class="hoja-cuerpo"></div>`;
  document.body.append(hoja);
  hoja.querySelector('.hoja-cerrar').addEventListener('click', () => cerrarHoja(hoja));
  // Tocar fuera del panel lo cierra
  hoja.addEventListener('click', (e) => { if (e.target === hoja) cerrarHoja(hoja); });
  hoja.addEventListener('cancel', (e) => { e.preventDefault(); cerrarHoja(hoja); });
  return hoja;
}

function abrirHoja(hoja) {
  if (hoja.open) return;
  hoja.showModal();
  document.documentElement.classList.add('sin-scroll');
  requestAnimationFrame(() => hoja.classList.add('abierta'));
}

function cerrarHoja(hoja) {
  if (!hoja.open) return;
  hoja.classList.remove('abierta');
  const terminar = () => {
    hoja.close();
    if (!document.querySelector('dialog.hoja[open]')) document.documentElement.classList.remove('sin-scroll');
  };
  if (MOVIMIENTO_REDUCIDO) terminar(); else setTimeout(terminar, 220);
}

// =============================================================
// 4. Lista de pedido (se guarda en el navegador del cliente)
// =============================================================
const CLAVE = 'ross-pedido';
function leerPedido() {
  try { return JSON.parse(localStorage.getItem(CLAVE)) || []; } catch { return []; }
}
function guardarPedido(lista) {
  try { localStorage.setItem(CLAVE, JSON.stringify(lista)); } catch { /* modo privado: se pierde al cerrar */ }
  pedidoEnMemoria = lista;
  actualizarBoton();
}
let pedidoEnMemoria = leerPedido();

export function agregarAlPedido(producto, personalizacion = '') {
  const lista = [...pedidoEnMemoria];
  const nota = personalizacion.trim();
  const igual = lista.find((x) => x.codigo === producto.codigo && x.nota === nota);
  if (igual) igual.cantidad += 1;
  else lista.push({
    codigo: producto.codigo, nombre: producto.nombre, precio: Number(producto.precio),
    foto: producto.fotos?.[0] || '', nota, cantidad: 1,
  });
  guardarPedido(lista);
  destellarPedido();
  aviso('Agregado a tu pedido');
}

// El botón «Mi pedido» brilla y suelta chispas al agregar algo
function destellarPedido() {
  const boton = document.getElementById('boton-pedido');
  if (!boton) return;
  boton.classList.remove('destello');
  void boton.offsetWidth;            // reinicia la animación si se agrega varias veces seguidas
  boton.classList.add('destello');
  if (MOVIMIENTO_REDUCIDO) return;
  const chispas = document.createElement('span');
  chispas.className = 'pedido-chispas';
  chispas.setAttribute('aria-hidden', 'true');
  chispas.innerHTML = Array.from({ length: 10 }, (_, i) => {
    const a = (i / 10) * Math.PI * 2;
    return `<i style="--x:${Math.cos(a) * 58}px;--y:${Math.sin(a) * 40}px;--d:${(i % 3) * 40}ms"></i>`;
  }).join('');
  boton.append(chispas);
  setTimeout(() => chispas.remove(), 1100);
}

function totalPedido(lista) {
  return lista.reduce((s, x) => s + x.precio * x.cantidad, 0);
}

function actualizarBoton() {
  const boton = document.getElementById('boton-pedido');
  if (!boton) return;
  const n = pedidoEnMemoria.reduce((s, x) => s + x.cantidad, 0);
  boton.querySelector('.cantidad').textContent = n;
  boton.classList.toggle('oculto', n === 0);
  boton.setAttribute('aria-label', `Ver mi pedido (${n} ${n === 1 ? 'producto' : 'productos'})`);
}

let hojaPedido;
function pintarPedido() {
  const cuerpo = hojaPedido.querySelector('.hoja-cuerpo');
  const lista = pedidoEnMemoria;
  if (!lista.length) {
    cuerpo.innerHTML = `<h2>Mi pedido</h2><p class="vacio">Tu pedido está vacío.<br>Toca «Agregar a mi pedido» en los productos que te gusten.</p>`;
    return;
  }
  cuerpo.innerHTML = `
    <h2>Mi pedido</h2>
    <ul class="lista-pedido">
      ${lista.map((x, i) => `
        <li class="item-pedido">
          <img src="${esc(x.foto || FOTO_VACIA)}" alt="" width="64" height="64">
          <div class="item-datos">
            <strong>${esc(x.nombre)}</strong>
            ${x.nota ? `<small>«${esc(x.nota)}»</small>` : ''}
            <span class="precio">${precio(x.precio * x.cantidad)}</span>
          </div>
          <div class="contador" role="group" aria-label="Cantidad">
            <button type="button" data-i="${i}" data-cambio="-1" aria-label="${x.cantidad === 1 ? 'Quitar' : 'Uno menos'}">${x.cantidad === 1 ? '🗑' : '−'}</button>
            <span>${x.cantidad}</span>
            <button type="button" data-i="${i}" data-cambio="1" aria-label="Uno más">+</button>
          </div>
        </li>`).join('')}
    </ul>
    <div class="total-pedido"><span>Total</span><strong>${precio(totalPedido(lista))}</strong></div>
    ${htmlAviso(estadoTienda(ajustesGuardados().horario))}
    <a class="boton boton-ancho" id="enviar-pedido" target="_blank" rel="noopener">Enviar pedido por WhatsApp</a>
    <button type="button" class="enlace-simple" id="vaciar-pedido">Vaciar pedido</button>`;

  let texto = 'Hola, quiero hacer este pedido:\n';
  lista.forEach((x, i) => {
    texto += `\n${i + 1}) ${x.codigo} · ${x.nombre} × ${x.cantidad} — ${precio(x.precio * x.cantidad)}`;
    if (x.nota) texto += `\n   Personalización: ${x.nota}`;
  });
  texto += `\n\nTotal: ${precio(totalPedido(lista))}`;
  const enviar = cuerpo.querySelector('#enviar-pedido');
  enviar.href = `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(texto)}`;
  enviar.addEventListener('click', (e) => {
    e.preventDefault();
    cerrarHoja(hojaPedido);
    enviarConEnvoltura(enviar.href);
  });
}

function montarPedido() {
  hojaPedido = crearHoja('hoja-pedido', 'Mi pedido');
  hojaPedido.addEventListener('click', (e) => {
    const cambio = e.target.closest('[data-cambio]');
    if (cambio) {
      const lista = [...pedidoEnMemoria];
      const item = lista[Number(cambio.dataset.i)];
      item.cantidad += Number(cambio.dataset.cambio);
      if (item.cantidad <= 0) lista.splice(Number(cambio.dataset.i), 1);
      guardarPedido(lista);
      pintarPedido();
    }
    if (e.target.closest('#vaciar-pedido') && confirm('¿Vaciar todo el pedido?')) {
      guardarPedido([]);
      pintarPedido();
    }
  });

  // Columna flotante: «Mi pedido» arriba, WhatsApp e Instagram debajo
  const flotantes = document.createElement('div');
  flotantes.className = 'flotantes';
  flotantes.innerHTML = `
    <button type="button" id="boton-pedido" class="boton-pedido oculto">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 7h12l-1 13H7L6 7z"/><path d="M9 7a3 3 0 0 1 6 0"/></svg>
      <span>Mi pedido</span><span class="cantidad">0</span>
    </button>
    <a class="flotante flotante-whatsapp" href="https://wa.me/${WHATSAPP}" target="_blank" rel="noopener" aria-label="Escríbenos por WhatsApp">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8s-.4-.1-.6.1-.7.8-.8 1-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.3-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.7a2.7 2.7 0 0 0 1.8-1.3 2.2 2.2 0 0 0 .1-1.3c0-.1-.2-.2-.4-.3z"/></svg>
    </a>
    <a class="flotante flotante-instagram" href="${INSTAGRAM}" target="_blank" rel="noopener" aria-label="Síguenos en Instagram">
      <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="17.5" cy="6.5" r="1.3" fill="currentColor"/></svg>
    </a>`;
  document.body.append(flotantes);
  const boton = flotantes.querySelector('#boton-pedido');
  boton.addEventListener('click', () => { pintarPedido(); abrirHoja(hojaPedido); });
  actualizarBoton();

  // Si el pedido cambia en otra pestaña
  window.addEventListener('storage', (e) => { if (e.key === CLAVE) { pedidoEnMemoria = leerPedido(); actualizarBoton(); } });
}

// =============================================================
// Tarjeta de dedicatoria: muestra el mensaje como quedará escrito
// =============================================================
export function htmlTarjetaDedicatoria() {
  return `<figure class="dedicatoria" aria-live="polite">
    <span class="dedicatoria-lazo" aria-hidden="true"></span>
    <figcaption class="dedicatoria-titulo">Así se verá tu tarjeta</figcaption>
    <p class="dedicatoria-texto vacia">Tu mensaje aparecerá aquí…</p>
    <div class="dedicatoria-firma"><img src="${esc(logoGuardado())}" alt="" width="22" height="22" data-logo> ROSS CREATIONS</div>
  </figure>`;
}

export function conectarDedicatoria(campo, tarjeta) {
  const texto = tarjeta.querySelector('.dedicatoria-texto');
  let pausa;
  const actualizar = () => {
    const valor = campo.value.trim();
    texto.textContent = valor || 'Tu mensaje aparecerá aquí…';
    texto.classList.toggle('vacia', !valor);
    // la letra se achica si el mensaje es largo, para que quepa en la tarjeta
    texto.style.fontSize = valor.length > 140 ? '1.25rem' : valor.length > 70 ? '1.5rem' : '1.85rem';
    tarjeta.classList.add('escribiendo');
    clearTimeout(pausa);
    pausa = setTimeout(() => tarjeta.classList.remove('escribiendo'), 250);
  };
  campo.addEventListener('input', actualizar);
  actualizar();
}

// =============================================================
// 5. Visor de fotos con zoom
// =============================================================
let visor;
function montarVisor() {
  visor = document.createElement('dialog');
  visor.className = 'visor';
  visor.setAttribute('aria-label', 'Foto ampliada');
  visor.innerHTML = `<button type="button" class="visor-cerrar" aria-label="Cerrar">✕</button>
    <div class="visor-marco"><img alt=""></div>
    <p class="visor-ayuda">Toca la foto para acercar</p>`;
  document.body.append(visor);
  const marco = visor.querySelector('.visor-marco');
  const img = visor.querySelector('img');
  visor.querySelector('.visor-cerrar').addEventListener('click', () => visor.close());
  visor.addEventListener('close', () => {
    marco.classList.remove('ampliada');
    if (!document.querySelector('dialog.hoja[open]')) document.documentElement.classList.remove('sin-scroll');
  });
  img.addEventListener('click', (e) => {
    const ampliar = !marco.classList.contains('ampliada');
    // Recordar dónde se tocó para centrar el zoom ahí
    const r = img.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
    marco.classList.toggle('ampliada', ampliar);
    if (ampliar) requestAnimationFrame(() => {
      marco.scrollLeft = img.offsetWidth * px - marco.clientWidth / 2;
      marco.scrollTop = img.offsetHeight * py - marco.clientHeight / 2;
    });
  });
}

export function abrirVisor(src, alt = '') {
  if (!visor) montarVisor();
  const img = visor.querySelector('img');
  img.src = src.replace(/([?&])w=\d+/, '$1w=1600').replace(/([?&])h=\d+/, '$1h=1600');
  img.alt = alt;
  visor.showModal();
  document.documentElement.classList.add('sin-scroll');
}

// =============================================================
// 6. Vista rápida
// =============================================================
const productos = new Map();
export function registrarProductos(lista) {
  lista.forEach((p) => productos.set(p.codigo, p));
}

let hojaVista;
export function abrirVistaRapida(p) {
  if (!hojaVista) hojaVista = crearHoja('hoja-vista', 'Vista rápida');
  const fotos = p.fotos?.length ? p.fotos : [FOTO_VACIA];
  const cuerpo = hojaVista.querySelector('.hoja-cuerpo');
  cuerpo.innerHTML = `
    <div class="vista-galeria">
      <div class="galeria-pista">${fotos.map((f, i) =>
        `<img src="${esc(f)}" alt="${esc(p.nombre)} · foto ${i + 1}" data-zoom width="600" height="600">`).join('')}</div>
      ${fotos.length > 1 ? `<span class="vista-contador">1 / ${fotos.length}</span>` : ''}
      <span class="vista-lupa" aria-hidden="true">⤢</span>
    </div>
    <h2>${esc(p.nombre)}</h2>
    <div class="precio-grande">${precio(p.precio)}</div>
    ${p.descripcion ? `<p class="descripcion">${esc(p.descripcion)}</p>` : ''}
    ${p.personalizable ? `<div class="campo"><label for="vista-nota">Mensaje o personalización</label>
      <textarea id="vista-nota" maxlength="200" rows="2" placeholder="Ej.: Feliz cumpleaños, mamá. Te quiero mucho."></textarea></div>
      ${htmlTarjetaDedicatoria()}` : ''}
    <div class="vista-botones">
      <button type="button" class="boton boton-ancho" id="vista-agregar">Agregar a mi pedido</button>
      <a class="boton boton-claro boton-ancho" href="${enlace('producto.html?c=' + encodeURIComponent(p.codigo))}">Ver todos los detalles</a>
    </div>`;

  const pista = cuerpo.querySelector('.galeria-pista');
  const contador = cuerpo.querySelector('.vista-contador');
  pista.addEventListener('scroll', () => {
    if (contador) contador.textContent = `${Math.round(pista.scrollLeft / pista.clientWidth) + 1} / ${fotos.length}`;
  }, { passive: true });
  const nota = cuerpo.querySelector('#vista-nota');
  if (nota) conectarDedicatoria(nota, cuerpo.querySelector('.dedicatoria'));
  cuerpo.querySelector('#vista-agregar').addEventListener('click', () => {
    agregarAlPedido(p, cuerpo.querySelector('#vista-nota')?.value || '');
    cerrarHoja(hojaVista);
  });
  abrirHoja(hojaVista);
  hojaVista.querySelector('.hoja-cuerpo').scrollTop = 0;
}

// =============================================================
// Arranque
// =============================================================
export function iniciarInteraccion() {
  montarPedido();
  document.addEventListener('pointerdown', destelloAlTocar, { passive: true });
  document.addEventListener('click', prepararTransicion, true);

  document.addEventListener('click', (e) => {
    // Fotos ampliables
    const foto = e.target.closest('img[data-zoom]');
    if (foto) { abrirVisor(foto.currentSrc || foto.src, foto.alt); return; }

    // Tarjetas: abrir vista rápida (con Ctrl/Cmd o clic medio se abre la página normal)
    const tarjeta = e.target.closest('a.tarjeta[data-codigo]');
    if (!tarjeta || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    const p = productos.get(tarjeta.dataset.codigo);
    if (!p) return;
    e.preventDefault();
    abrirVistaRapida(p);
  });
}
