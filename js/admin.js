// Panel de administración: inicio de sesión y edición de productos.
// Con ?demo funciona con datos de ejemplo en memoria (nada se guarda).
import { CATEGORIAS } from './config.js';
import { MODO_DEMO, cliente, esc, precio, FOTO_VACIA, enlace } from './datos.js';

// Hay que leer la dirección ANTES de crear el cliente de Supabase, porque él la limpia.
const HASH_INICIAL = location.hash;
const VIENE_A_ELEGIR_CLAVE = /type=(invite|recovery)/.test(HASH_INICIAL);
const EDITAR_INICIAL = decodeURIComponent((HASH_INICIAL.match(/editar=([^&]+)/) || [])[1] || '');

const $ = (id) => document.getElementById(id);
const vistas = ['vista-cargando', 'vista-login', 'vista-clave', 'vista-sin-permiso', 'vista-panel', 'vista-form'];
function mostrar(vista) {
  vistas.forEach((v) => $(v).classList.toggle('oculto', v !== vista));
  window.scrollTo(0, 0);
}

let temporizadorAviso;
function aviso(texto) {
  const caja = $('aviso');
  caja.textContent = texto;
  caja.classList.add('visible');
  clearTimeout(temporizadorAviso);
  temporizadorAviso = setTimeout(() => caja.classList.remove('visible'), 2800);
}

// =============================================================
// Acceso a datos (real con Supabase o de ejemplo)
// =============================================================
const BUCKET = 'fotos';

const apiReal = {
  async listar() {
    const sb = await cliente();
    const { data, error } = await sb.from('productos').select('*').order('creado', { ascending: false });
    if (error) throw error;
    return data;
  },
  async categorias() {
    const sb = await cliente();
    const { data, error } = await sb.from('categorias').select('*').order('orden');
    if (error) throw error;
    return data;
  },
  async guardar(datos, id) {
    const sb = await cliente();
    const consulta = id
      ? sb.from('productos').update(datos).eq('id', id)
      : sb.from('productos').insert(datos);
    const { data, error } = await consulta.select().single();
    if (error) throw error;
    return data;
  },
  async cambiar(id, campos) {
    const sb = await cliente();
    const { error } = await sb.from('productos').update(campos).eq('id', id);
    if (error) throw error;
  },
  async borrar(id) {
    const sb = await cliente();
    const { error } = await sb.from('productos').delete().eq('id', id);
    if (error) throw error;
  },
  async subirFoto(blob, codigo) {
    const sb = await cliente();
    const ext = blob.type === 'image/webp' ? 'webp' : 'jpg';
    const ruta = `${codigo.replace(/[^A-Za-z0-9-]/g, '')}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
    const { error } = await sb.storage.from(BUCKET).upload(ruta, blob, { contentType: blob.type, cacheControl: '31536000' });
    if (error) throw error;
    return sb.storage.from(BUCKET).getPublicUrl(ruta).data.publicUrl;
  },
  async borrarFotos(urls) {
    const marca = `/object/public/${BUCKET}/`;
    const rutas = urls.filter((u) => u.includes(marca)).map((u) => decodeURIComponent(u.split(marca)[1]));
    if (!rutas.length) return;
    const sb = await cliente();
    await sb.storage.from(BUCKET).remove(rutas);
  },
};

async function crearApiDemo() {
  const { PRODUCTOS_DEMO, CATEGORIAS_DEMO } = await import('./demo.js');
  let siguiente = 1;
  const productos = PRODUCTOS_DEMO.map((p) => ({ ...p, id: siguiente++ }));
  return {
    async listar() { return productos.map((p) => ({ ...p })); },
    async categorias() { return CATEGORIAS_DEMO; },
    async guardar(datos, id) {
      if (productos.some((p) => p.codigo === datos.codigo && p.id !== id)) throw { code: '23505' };
      if (id) { Object.assign(productos.find((p) => p.id === id), datos); return { ...datos, id }; }
      const nuevo = { ...datos, id: siguiente++, creado: new Date().toISOString() };
      productos.unshift(nuevo);
      return nuevo;
    },
    async cambiar(id, campos) { Object.assign(productos.find((p) => p.id === id), campos); },
    async borrar(id) { productos.splice(productos.findIndex((p) => p.id === id), 1); },
    async subirFoto(blob) {
      return new Promise((ok) => { const r = new FileReader(); r.onload = () => ok(r.result); r.readAsDataURL(blob); });
    },
    async borrarFotos() {},
  };
}

const api = MODO_DEMO ? await crearApiDemo() : apiReal;

// =============================================================
// Sesión
// =============================================================
async function esAdmin(usuario) {
  const sb = await cliente();
  const { data } = await sb.from('admins').select('user_id').eq('user_id', usuario.id).maybeSingle();
  return !!data;
}

async function arrancar() {
  if (MODO_DEMO) {
    $('ver-tienda').href = enlace('index.html');
    return entrarAlPanel();
  }

  const sb = await cliente();
  sb.auth.onAuthStateChange((evento) => {
    if (evento === 'PASSWORD_RECOVERY') mostrar('vista-clave');
  });

  const { data } = await sb.auth.getSession();
  const usuario = data.session?.user;
  if (!usuario) return mostrar('vista-login');
  $('salir').classList.remove('oculto');
  if (VIENE_A_ELEGIR_CLAVE) return mostrar('vista-clave');
  if (!(await esAdmin(usuario))) return mostrar('vista-sin-permiso');
  entrarAlPanel();
}

$('form-login').addEventListener('submit', async (e) => {
  e.preventDefault();
  const correo = $('login-correo').value.trim();
  const clave = $('login-clave').value;
  const error = $('login-error');
  if (!correo || !clave) { error.textContent = 'Escribe tu correo y tu clave.'; return; }
  error.textContent = '';
  const boton = e.submitter; boton.disabled = true; boton.textContent = 'Entrando…';
  try {
    const sb = await cliente();
    const { data, error: fallo } = await sb.auth.signInWithPassword({ email: correo, password: clave });
    if (fallo) throw fallo;
    $('salir').classList.remove('oculto');
    if (!(await esAdmin(data.user))) return mostrar('vista-sin-permiso');
    entrarAlPanel();
  } catch (fallo) {
    console.error(fallo);
    error.textContent = /invalid/i.test(fallo.message || '')
      ? 'El correo o la clave no son correctos.'
      : 'No se pudo entrar. Revisa tu conexión e inténtalo de nuevo.';
  } finally {
    boton.disabled = false; boton.textContent = 'Entrar';
  }
});

$('olvide').addEventListener('click', async () => {
  const correo = $('login-correo').value.trim();
  const error = $('login-error');
  if (!correo) { error.textContent = 'Escribe tu correo arriba y vuelve a tocar «¿Olvidaste tu clave?».'; return; }
  const sb = await cliente();
  const { error: fallo } = await sb.auth.resetPasswordForEmail(correo, { redirectTo: location.origin + location.pathname });
  error.textContent = '';
  aviso(fallo ? 'No se pudo enviar el correo. Inténtalo más tarde.' : 'Te enviamos un correo para cambiar la clave.');
});

$('form-clave').addEventListener('submit', async (e) => {
  e.preventDefault();
  const nueva = $('clave-nueva').value;
  const error = $('clave-error');
  if (nueva.length < 8) { error.textContent = 'La clave debe tener al menos 8 caracteres.'; return; }
  if (nueva !== $('clave-repetir').value) { error.textContent = 'Las dos claves no coinciden.'; return; }
  const sb = await cliente();
  const { data, error: fallo } = await sb.auth.updateUser({ password: nueva });
  if (fallo) { error.textContent = 'No se pudo guardar la clave. Inténtalo de nuevo.'; return; }
  history.replaceState(null, '', location.pathname);
  aviso('Clave guardada.');
  if (!(await esAdmin(data.user))) return mostrar('vista-sin-permiso');
  entrarAlPanel();
});

async function salir() {
  if (!MODO_DEMO) await (await cliente()).auth.signOut();
  location.href = 'index.html';
}
$('salir').addEventListener('click', salir);
$('salir-sin-permiso').addEventListener('click', salir);

// =============================================================
// Lista de productos
// =============================================================
let productos = [];
let categorias = [];

async function entrarAlPanel() {
  mostrar('vista-cargando');
  try {
    [productos, categorias] = await Promise.all([api.listar(), api.categorias()]);
  } catch (e) {
    console.error(e);
    $('vista-cargando').innerHTML = '<p class="vacio">No se pudieron cargar los productos. Recarga la página.</p>';
    return;
  }
  llenarSelects();
  pintarLista();
  mostrar('vista-panel');
  if (EDITAR_INICIAL) {
    const p = productos.find((x) => x.codigo === EDITAR_INICIAL);
    if (p) abrirFormulario(p);
    history.replaceState(null, '', location.pathname + location.search);
  }
}

const subPorId = (id) => categorias.find((c) => c.id === id);

function llenarSelects() {
  $('filtro-categoria').innerHTML = '<option value="">Todas las categorías</option>' +
    CATEGORIAS.map((c) => `<option value="${esc(c.nombre)}">${esc(c.nombre)}</option>`).join('');
  $('f-sub').innerHTML = '<option value="">Elige una subcategoría</option>' + CATEGORIAS.map((c) => `
    <optgroup label="${esc(c.nombre)}">
      ${categorias.filter((s) => s.categoria === c.nombre)
        .map((s) => `<option value="${s.id}">${esc(s.nombre)}${s.visible ? '' : ' (oculta)'}</option>`).join('')}
    </optgroup>`).join('');
}

function pintarLista() {
  const q = $('buscar').value.trim().toLowerCase();
  const cat = $('filtro-categoria').value;
  const estado = $('filtro-estado').value;
  const vista = productos.filter((p) => {
    const sub = subPorId(p.subcategoria_id);
    if (cat && sub?.categoria !== cat) return false;
    if (estado === 'disponible' && !p.disponible) return false;
    if (estado === 'oculto' && p.disponible) return false;
    if (estado === 'destacado' && !p.destacado) return false;
    return !q || (p.nombre + ' ' + p.codigo).toLowerCase().includes(q);
  });

  $('conteo').textContent = `(${productos.length})`;
  $('lista').innerHTML = vista.length ? vista.map((p) => {
    const sub = subPorId(p.subcategoria_id);
    return `
      <li class="fila-producto ${p.disponible ? '' : 'apagado'}" data-id="${p.id}">
        <img src="${esc(p.fotos?.[0] || FOTO_VACIA)}" alt="" loading="lazy">
        <div class="datos">
          <strong>${esc(p.nombre)}</strong>
          <small>${esc(p.codigo)} · ${esc(sub?.nombre || 'Sin subcategoría')}</small>
          <span class="precio">${precio(p.precio)}</span>
        </div>
        <div class="controles">
          <div class="mini-interruptores">
            <button type="button" class="mini" data-campo="disponible" aria-pressed="${p.disponible}" title="Mostrar u ocultar en la tienda">${p.disponible ? 'Visible' : 'Oculto'}</button>
            <button type="button" class="mini destacar" data-campo="destacado" aria-pressed="${p.destacado}" title="Destacar en la portada">★</button>
          </div>
          <button type="button" class="boton boton-claro boton-chico" data-accion="editar">Editar</button>
        </div>
      </li>`;
  }).join('') : `<li class="vacio">${productos.length ? 'Ningún producto coincide con el filtro.' : 'Todavía no hay productos. Toca «+ Nuevo» para agregar el primero.'}</li>`;
}

['buscar', 'filtro-categoria', 'filtro-estado'].forEach((id) =>
  $(id).addEventListener(id === 'buscar' ? 'input' : 'change', pintarLista));

$('lista').addEventListener('click', async (e) => {
  const fila = e.target.closest('.fila-producto');
  if (!fila) return;
  const p = productos.find((x) => x.id === Number(fila.dataset.id));
  if (e.target.closest('[data-accion="editar"]')) return abrirFormulario(p);
  const boton = e.target.closest('[data-campo]');
  if (!boton) return;
  const campo = boton.dataset.campo;
  const valor = !p[campo];
  boton.disabled = true;
  try {
    await api.cambiar(p.id, { [campo]: valor });
    p[campo] = valor;
    pintarLista();
    aviso(campo === 'disponible'
      ? (valor ? 'Ahora se ve en la tienda.' : 'Oculto de la tienda.')
      : (valor ? 'Destacado en la portada.' : 'Ya no está destacado.'));
  } catch (fallo) {
    console.error(fallo);
    aviso('No se pudo guardar el cambio.');
    boton.disabled = false;
  }
});

// =============================================================
// Formulario
// =============================================================
let editando = null;      // producto que se edita (null = nuevo)
let fotos = [];           // [{ url, blob? }] en el orden en que se verán
let fotosQuitadas = [];   // enlaces ya subidos que hay que borrar al guardar

function abrirFormulario(p = null) {
  editando = p;
  fotos = (p?.fotos || []).map((url) => ({ url }));
  fotosQuitadas = [];
  $('form-titulo').textContent = p ? 'Editar producto' : 'Nuevo producto';
  $('f-nombre').value = p?.nombre || '';
  $('f-sub').value = p?.subcategoria_id || '';
  $('f-precio').value = p ? Number(p.precio) : '';
  $('f-codigo').value = p?.codigo || '';
  $('f-descripcion').value = p?.descripcion || '';
  $('f-etiqueta').value = p?.etiqueta || '';
  $('f-disponible').checked = p ? p.disponible : true;
  $('f-destacado').checked = !!p?.destacado;
  $('f-personalizable').checked = !!p?.personalizable;
  $('borrar').classList.toggle('oculto', !p);
  $('form-error').textContent = '';
  pintarFotos();
  mostrar('vista-form');
}

$('nuevo').addEventListener('click', () => abrirFormulario());
$('volver').addEventListener('click', () => { liberarVistasPrevias(); mostrar('vista-panel'); });

// Código automático según la categoría: FL-001, FL-002…
$('f-sub').addEventListener('change', () => {
  if (editando || $('f-codigo').value.trim()) return;
  const sub = subPorId(Number($('f-sub').value));
  const cat = CATEGORIAS.find((c) => c.nombre === sub?.categoria);
  if (!cat) return;
  const usados = productos.map((p) => p.codigo).filter((c) => c.startsWith(cat.prefijo + '-'))
    .map((c) => parseInt(c.split('-')[1], 10)).filter(Number.isFinite);
  const n = (usados.length ? Math.max(...usados) : 0) + 1;
  $('f-codigo').value = `${cat.prefijo}-${String(n).padStart(3, '0')}`;
});

function pintarFotos() {
  $('fotos').innerHTML = fotos.map((f, i) => `
    <div class="foto-item">
      <img src="${esc(f.url)}" alt="Foto ${i + 1}">
      ${i === 0 ? '<span class="portada-marca">Portada</span>' : ''}
      <div class="botones">
        <button type="button" data-mover="-1" data-i="${i}" aria-label="Mover a la izquierda" ${i === 0 ? 'disabled' : ''}>‹</button>
        <button type="button" class="quitar" data-quitar="${i}" aria-label="Quitar foto">✕</button>
        <button type="button" data-mover="1" data-i="${i}" aria-label="Mover a la derecha" ${i === fotos.length - 1 ? 'disabled' : ''}>›</button>
      </div>
    </div>`).join('');
}

$('fotos').addEventListener('click', (e) => {
  const quitar = e.target.closest('[data-quitar]');
  const mover = e.target.closest('[data-mover]');
  if (quitar) {
    const [f] = fotos.splice(Number(quitar.dataset.quitar), 1);
    if (f.blob) URL.revokeObjectURL(f.url); else fotosQuitadas.push(f.url);
  } else if (mover) {
    const i = Number(mover.dataset.i), j = i + Number(mover.dataset.mover);
    [fotos[i], fotos[j]] = [fotos[j], fotos[i]];
  } else return;
  pintarFotos();
});

// Reduce la foto a máximo 1200 px y la convierte a WebP (o JPG si el celular no puede).
async function comprimir(archivo) {
  const imagen = await createImageBitmap(archivo);
  const escala = Math.min(1, 1200 / Math.max(imagen.width, imagen.height));
  const lienzo = document.createElement('canvas');
  lienzo.width = Math.round(imagen.width * escala);
  lienzo.height = Math.round(imagen.height * escala);
  lienzo.getContext('2d').drawImage(imagen, 0, 0, lienzo.width, lienzo.height);
  imagen.close?.();
  const aBlob = (tipo) => new Promise((ok) => lienzo.toBlob(ok, tipo, 0.82));
  let blob = await aBlob('image/webp');
  if (!blob || blob.type !== 'image/webp') blob = await aBlob('image/jpeg');
  return blob;
}

$('input-fotos').addEventListener('change', async (e) => {
  const archivos = [...e.target.files];
  e.target.value = '';
  if (!archivos.length) return;
  aviso(archivos.length > 1 ? `Preparando ${archivos.length} fotos…` : 'Preparando la foto…');
  for (const archivo of archivos) {
    try {
      const blob = await comprimir(archivo);
      fotos.push({ url: URL.createObjectURL(blob), blob });
    } catch (fallo) {
      console.error(fallo);
      aviso(`No se pudo leer «${archivo.name}».`);
    }
  }
  pintarFotos();
});

function liberarVistasPrevias() {
  fotos.filter((f) => f.blob).forEach((f) => URL.revokeObjectURL(f.url));
}

$('form-producto').addEventListener('submit', async (e) => {
  e.preventDefault();
  const error = $('form-error');
  const datos = {
    nombre: $('f-nombre').value.trim(),
    subcategoria_id: Number($('f-sub').value) || null,
    precio: Number($('f-precio').value),
    codigo: $('f-codigo').value.trim().toUpperCase(),
    descripcion: $('f-descripcion').value.trim(),
    etiqueta: $('f-etiqueta').value || null,
    disponible: $('f-disponible').checked,
    destacado: $('f-destacado').checked,
    personalizable: $('f-personalizable').checked,
  };
  if (!datos.nombre) return (error.textContent = 'Falta el nombre.');
  if (!datos.subcategoria_id) return (error.textContent = 'Elige una subcategoría.');
  if ($('f-precio').value === '' || !(datos.precio >= 0)) return (error.textContent = 'Escribe un precio válido.');
  if (!datos.codigo) return (error.textContent = 'Falta el código.');
  error.textContent = '';

  const boton = $('guardar');
  boton.disabled = true; boton.textContent = 'Guardando…';
  try {
    // 1. Subir las fotos nuevas, en orden
    const enlaces = [];
    for (const [i, f] of fotos.entries()) {
      if (f.blob) {
        boton.textContent = `Subiendo foto ${i + 1} de ${fotos.length}…`;
        enlaces.push(await api.subirFoto(f.blob, datos.codigo));
      } else enlaces.push(f.url);
    }
    datos.fotos = enlaces;

    // 2. Guardar el producto
    boton.textContent = 'Guardando…';
    const guardado = await api.guardar(datos, editando?.id);

    // 3. Borrar del almacenamiento las fotos que se quitaron
    if (fotosQuitadas.length) await api.borrarFotos(fotosQuitadas).catch(console.error);

    liberarVistasPrevias();
    if (editando) Object.assign(editando, guardado);
    else productos.unshift(guardado);
    pintarLista();
    mostrar('vista-panel');
    aviso(editando ? 'Cambios guardados.' : 'Producto agregado.');
  } catch (fallo) {
    console.error(fallo);
    error.textContent = fallo?.code === '23505'
      ? `Ya existe otro producto con el código ${datos.codigo}.`
      : 'No se pudo guardar. Revisa tu conexión e inténtalo de nuevo.';
  } finally {
    boton.disabled = false; boton.textContent = 'Guardar';
  }
});

$('borrar').addEventListener('click', async () => {
  if (!editando) return;
  if (!confirm(`¿Borrar «${editando.nombre}»? Esto no se puede deshacer.\n\nSi solo está agotado, mejor apaga «Disponible».`)) return;
  try {
    await api.borrar(editando.id);
    await api.borrarFotos(editando.fotos || []).catch(console.error);
    productos = productos.filter((p) => p.id !== editando.id);
    pintarLista();
    mostrar('vista-panel');
    aviso('Producto borrado.');
  } catch (fallo) {
    console.error(fallo);
    aviso('No se pudo borrar el producto.');
  }
});

arrancar().catch((fallo) => {
  console.error(fallo);
  $('vista-cargando').innerHTML = '<p class="vacio">No se pudo conectar. Revisa tu internet y recarga la página.</p>';
  mostrar('vista-cargando');
});
