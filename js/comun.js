// Partes que se repiten en todas las páginas: encabezado, menú inferior, pie y tarjetas.
import { NOMBRE_TIENDA, WHATSAPP, CATEGORIAS, INSTAGRAM, INSTAGRAM_USUARIO } from './config.js?v=4e2a134a';
import { esc, precio, enlace, FOTO_VACIA, ajustesGuardados, obtenerAjustes, aplicarLogo } from './datos.js?v=4e2a134a';
import { pintarFranja } from './franja.js?v=4e2a134a';
import { estadoTienda, htmlAviso, htmlEstadoCorto } from './horario.js?v=4e2a134a';
import { iniciarInteraccion, revelar, registrarProductos, alternarFotos } from './interaccion.js?v=4e2a134a';
export { revelar, registrarProductos };

const ICONOS = {
  inicio: '<svg viewBox="0 0 24 24"><path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/></svg>',
  flores: '<svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="3"/><path d="M12 5a3 3 0 0 1 3-3M12 11v10M12 16c-3 0-5-2-5-4M12 18c3 0 5-2 5-4"/></svg>',
  detalles: '<svg viewBox="0 0 24 24"><rect x="3" y="9" width="18" height="12" rx="2"/><path d="M12 9v12M3 13h18M12 9c-2-4-6-4-6-1s4 1 6 1c2 0 6 2 6-1s-4-3-6 1"/></svg>',
  accesorios: '<svg viewBox="0 0 24 24"><path d="M5 4c0 6 3 10 7 10s7-4 7-10"/><circle cx="12" cy="17" r="3"/></svg>',
  buscar: '<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg>',
};

export const ICONO_INSTAGRAM =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="17.5" cy="6.5" r="1.3"/></svg>';

export const ICONO_WHATSAPP =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8s-.4-.1-.6.1-.7.8-.8 1-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.3-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.7a2.7 2.7 0 0 0 1.8-1.3 2.2 2.2 0 0 0 .1-1.3c0-.1-.2-.2-.4-.3z"/></svg>';

// pagina: 'inicio' | 'flores' | 'detalles' | 'accesorios' | 'buscar' | ''
export function montarMarco(pagina) {
  const actual = (clave) => (clave === pagina ? ' aria-current="page"' : '');
  const enlaces = [
    { clave: 'inicio', texto: 'Inicio', href: 'index.html' },
    ...CATEGORIAS.map((c) => ({ clave: c.slug, texto: c.nombre, href: `categoria.html?c=${c.slug}` })),
    { clave: 'buscar', texto: 'Buscar', href: 'categoria.html?c=todos&buscar=1' },
  ];

  const guardados = ajustesGuardados();
  document.body.insertAdjacentHTML('afterbegin', `
    <div id="franja"></div>
    <div id="aviso-horario"></div>
    <header class="encabezado">
      <div class="contenedor">
        <a class="marca" href="${enlace('index.html')}">
          <img src="${esc(guardados.logo)}" alt="" width="36" height="36" data-logo>
          <span>${esc(NOMBRE_TIENDA)}</span>
        </a>
        <nav class="menu-escritorio" aria-label="Menú principal">
          ${enlaces.map((e) => `<a href="${enlace(e.href)}"${actual(e.clave)}>${e.texto}</a>`).join('')}
        </nav>
      </div>
    </header>`);

  document.body.insertAdjacentHTML('beforeend', `
    <footer class="pie">
      <div class="contenedor">
        <img class="pie-logo" src="${esc(guardados.logo)}" alt="${esc(NOMBRE_TIENDA)}" width="88" height="88" data-logo loading="lazy">
        <div class="pie-redes">
          <a href="https://wa.me/${WHATSAPP}" target="_blank" rel="noopener">${ICONO_WHATSAPP}<span>WhatsApp</span></a>
          <a href="${INSTAGRAM}" target="_blank" rel="noopener">${ICONO_INSTAGRAM}<span>${esc(INSTAGRAM_USUARIO)}</span></a>
        </div>
        <div id="estado-tienda"></div>
        <a class="acceso" href="admin.html">Acceso</a>
      </div>
    </footer>
    <nav class="nav-inferior" aria-label="Menú">
      ${enlaces.map((e) => `<a href="${enlace(e.href)}"${actual(e.clave)}>${ICONOS[e.clave]}<span>${e.texto}</span></a>`).join('')}
    </nav>`);

  // Franja y logo: primero lo último que se vio (instantáneo), luego lo actual de Supabase
  const franja = document.getElementById('franja');
  pintarFranja(franja, guardados.franja);
  let horario = guardados.horario;
  const pintarHorario = () => {
    const estado = estadoTienda(horario);
    document.getElementById('aviso-horario').innerHTML = htmlAviso(estado);
    document.getElementById('estado-tienda').innerHTML = htmlEstadoCorto(estado);
  };
  pintarHorario();
  setInterval(pintarHorario, 60000);   // se actualiza solo al abrir o cerrar
  obtenerAjustes().then((a) => {
    if (JSON.stringify(a.franja) !== JSON.stringify(guardados.franja)) pintarFranja(franja, a.franja);
    horario = a.horario;
    pintarHorario();
    aplicarLogo(a.logo);
    document.dispatchEvent(new CustomEvent('ajustes', { detail: a }));
  });

  iniciarInteraccion();
}

export function tarjetaProducto(p) {
  const foto = p.fotos?.[0] || FOTO_VACIA;
  return `
    <a class="tarjeta" data-revelar data-codigo="${esc(p.codigo)}" href="${enlace('producto.html?c=' + encodeURIComponent(p.codigo))}">
      <div class="tarjeta-fotos${p.fotos?.[1] ? ' con-segunda' : ''}">
        <img src="${esc(foto)}" alt="${esc(p.nombre)}" loading="lazy" width="400" height="400">
        ${p.fotos?.[1] ? `<img class="foto-2" src="${esc(p.fotos[1])}" alt="" loading="lazy" width="400" height="400">` : ''}
      </div>
      ${p.etiqueta ? `<span class="etiqueta" data-tipo="${esc(p.etiqueta)}">${esc(p.etiqueta)}</span>` : ''}
      <div class="info">
        <span class="nombre">${esc(p.nombre)}</span>
        <span class="precio">${precio(p.precio)}</span>
      </div>
    </a>`;
}

// Envuelve cada tarjeta con su botón "Editar" cuando la dueña tiene la sesión iniciada.
export function cuadricula(productos, esAdmin = false) {
  return productos.map((p) => {
    if (!esAdmin) return tarjetaProducto(p);
    return `<div class="tarjeta-admin">${tarjetaProducto(p)}
      <a class="boton-editar" href="admin.html#editar=${encodeURIComponent(p.codigo)}">Editar</a></div>`;
  }).join('');
}

// Pinta la cuadrícula, deja lista la vista rápida y anima la aparición.
export function pintarCuadricula(contenedor, productos, esAdmin = false, textoVacio = '') {
  contenedor.innerHTML = productos.length ? cuadricula(productos, esAdmin) : `<p class="vacio">${textoVacio}</p>`;
  registrarProductos(productos);
  revelar(contenedor);
  alternarFotos(contenedor);
}

export function mensajeError(contenedor, error) {
  console.error(error);
  contenedor.innerHTML = '<p class="vacio">No se pudieron cargar los productos. Revisa tu conexión y vuelve a intentarlo.</p>';
}
