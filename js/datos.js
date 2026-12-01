// Acceso a los datos: productos, categorías y sesión.
// Con ?demo en la dirección usa productos de ejemplo (sirve para probar sin Supabase).
import { SUPABASE_URL, SUPABASE_KEY, CATEGORIAS, LOGO_ORIGINAL } from './config.js?v=c3303c1b';

export const MODO_DEMO = new URLSearchParams(location.search).has('demo');

let clientePromesa = null;
export function cliente() {
  if (!clientePromesa) {
    clientePromesa = import('https://esm.sh/@supabase/supabase-js@2').then(({ createClient }) =>
      createClient(SUPABASE_URL, SUPABASE_KEY)
    );
  }
  return clientePromesa;
}

async function demo() {
  return import('./demo.js?v=c3303c1b');
}

// ---------- Lectura pública ----------

export async function obtenerCategorias() {
  if (MODO_DEMO) return (await demo()).CATEGORIAS_DEMO;
  const sb = await cliente();
  const { data, error } = await sb.from('categorias').select('*').order('orden');
  if (error) throw error;
  return data;
}

export async function obtenerProductos() {
  if (MODO_DEMO) return (await demo()).PRODUCTOS_DEMO;
  const sb = await cliente();
  const { data, error } = await sb
    .from('productos')
    .select('*')
    .order('orden', { ascending: true })
    .order('creado', { ascending: false });
  if (error) throw error;
  return data;
}

export async function obtenerProducto(codigo) {
  if (MODO_DEMO) return (await demo()).PRODUCTOS_DEMO.find((p) => p.codigo === codigo) || null;
  const sb = await cliente();
  const { data, error } = await sb.from('productos').select('*').eq('codigo', codigo).maybeSingle();
  if (error) throw error;
  return data;
}

// ---------- Ajustes de la tienda (logo y franja) ----------

const CLAVE_AJUSTES = 'ross-ajustes';
export const FRANJA_PREDETERMINADA = {
  activa: true,
  mensajes: ['Pide por WhatsApp', 'Creamos para ti'],
  fondo: '#111014', texto: '#F78BB8', emojis: '🌸✨', velocidad: 'normal',
};

export const HORARIO_PREDETERMINADO = {
  activo: false,
  dias: Object.fromEntries(['lun', 'mar', 'mie', 'jue', 'vie', 'sab', 'dom']
    .map((d) => [d, { abierto: d !== 'dom', desde: '09:00', hasta: '19:00' }])),
  mensajeCerrado: 'Ahora estamos cerrados. Puedes enviar tu pedido y te respondemos al abrir.',
  vacaciones: { activa: false, hasta: '', mensaje: 'Estamos de vacaciones. Volvemos pronto.' },
};

function leerJSON(texto, respaldo) {
  try { return { ...respaldo, ...JSON.parse(texto) }; } catch { return respaldo; }
}

function armarAjustes(filas) {
  const mapa = Object.fromEntries((filas || []).map((f) => [f.clave, f.valor]));
  return {
    logo: mapa.logo || LOGO_ORIGINAL,
    franja: mapa.franja ? leerJSON(mapa.franja, FRANJA_PREDETERMINADA) : FRANJA_PREDETERMINADA,
    efecto: mapa.efecto || 'auto',
    horario: mapa.horario ? leerJSON(mapa.horario, HORARIO_PREDETERMINADO) : HORARIO_PREDETERMINADO,
  };
}

// Lo último que se vio (para pintar al instante, sin parpadeo).
export function ajustesGuardados() {
  try {
    const t = localStorage.getItem(CLAVE_AJUSTES);
    if (t) return { logo: LOGO_ORIGINAL, franja: FRANJA_PREDETERMINADA, efecto: 'auto', horario: HORARIO_PREDETERMINADO, ...JSON.parse(t) };
  } catch { /* sin almacenamiento */ }
  return { logo: LOGO_ORIGINAL, franja: FRANJA_PREDETERMINADA, efecto: 'auto', horario: HORARIO_PREDETERMINADO };
}

export function logoGuardado() { return ajustesGuardados().logo; }

export async function obtenerAjustes() {
  if (MODO_DEMO) return armarAjustes([]);
  try {
    const sb = await cliente();
    const { data, error } = await sb.from('ajustes').select('clave, valor');
    if (error) throw error;
    const ajustes = armarAjustes(data);
    try { localStorage.setItem(CLAVE_AJUSTES, JSON.stringify(ajustes)); } catch { /* sin almacenamiento */ }
    return ajustes;
  } catch {
    return ajustesGuardados();
  }
}

export async function guardarAjuste(clave, valor) {
  const sb = await cliente();
  const { error } = await sb.from('ajustes')
    .upsert({ clave, valor: typeof valor === 'string' ? valor : JSON.stringify(valor), actualizado: new Date().toISOString() });
  if (error) throw error;
}

// Cambia todas las imágenes marcadas con data-logo y el ícono de la pestaña.
export function aplicarLogo(url) {
  document.querySelectorAll('img[data-logo]').forEach((img) => { if (img.getAttribute('src') !== url) img.src = url; });
  document.querySelectorAll('link[rel="icon"]').forEach((l) => { l.href = url; });
}

// ---------- Lookbook ----------

export async function obtenerLooks() {
  if (MODO_DEMO) return (await demo()).LOOKS_DEMO;
  const sb = await cliente();
  const { data, error } = await sb.from('looks').select('*').order('orden').order('creado', { ascending: false });
  if (error) throw error;
  return data;
}

// ---------- Reseñas ----------

export async function obtenerResenas() {
  if (MODO_DEMO) return (await demo()).RESENAS_DEMO;
  const sb = await cliente();
  const { data, error } = await sb.from('resenas').select('*').order('creado', { ascending: false });
  if (error) throw error;
  return data;
}

// ---------- Sesión ----------

export async function sesionAdmin() {
  if (MODO_DEMO) return null;
  const sb = await cliente();
  const { data } = await sb.auth.getSession();
  const usuario = data.session?.user;
  if (!usuario) return null;
  const { data: fila } = await sb.from('admins').select('user_id').eq('user_id', usuario.id).maybeSingle();
  return fila ? usuario : null;
}

// ---------- Utilidades ----------

export function categoriaPorSlug(slug) {
  return CATEGORIAS.find((c) => c.slug === slug) || null;
}

export function categoriaPorNombre(nombre) {
  return CATEGORIAS.find((c) => c.nombre === nombre) || null;
}

const formato = new Intl.NumberFormat('es-DO', { maximumFractionDigits: 0 });
export function precio(valor) {
  return 'RD$ ' + formato.format(Number(valor) || 0);
}

export function esc(texto) {
  return String(texto ?? '').replace(/[&<>"']/g, (c) => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
  ));
}

// Mantiene ?demo al navegar entre páginas en modo de prueba.
export function enlace(ruta) {
  if (!MODO_DEMO) return ruta;
  return ruta + (ruta.includes('?') ? '&' : '?') + 'demo';
}

export const FOTO_VACIA =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400"><rect width="400" height="400" fill="#FCE4EC"/>' +
      '<g fill="none" stroke="#C9789A" stroke-width="10" stroke-linecap="round"><circle cx="200" cy="170" r="46"/>' +
      '<path d="M200 216v90M200 270c-30-6-48-24-56-44M200 260c30-6 48-24 56-44"/></g></svg>'
  );
