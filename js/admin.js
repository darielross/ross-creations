// Panel de administración: inicio de sesión y edición de productos.
// Con ?demo funciona con datos de ejemplo en memoria (nada se guarda).
import { CATEGORIAS, LOGO_ORIGINAL } from './config.js?v=4e2a134a';
import { MODO_DEMO, cliente, esc, precio, FOTO_VACIA, enlace, obtenerAjustes, guardarAjuste, FRANJA_PREDETERMINADA, obtenerResenas, HORARIO_PREDETERMINADO, obtenerLooks } from './datos.js?v=4e2a134a';
import { htmlFranja, separarEmojis } from './franja.js?v=4e2a134a';
import { estrellasHTML } from './resenas.js?v=4e2a134a';
import { iniciarPetalos, resolverEfecto, efectoDeHoy, EFECTOS } from './petalos.js?v=4e2a134a';
import { estadoTienda, NOMBRES_DIAS } from './horario.js?v=4e2a134a';

// Hay que leer la dirección ANTES de crear el cliente de Supabase, porque él la limpia.
const HASH_INICIAL = location.hash;
const VIENE_A_ELEGIR_CLAVE = /type=(invite|recovery)/.test(HASH_INICIAL);
const EDITAR_INICIAL = decodeURIComponent((HASH_INICIAL.match(/editar=([^&]+)/) || [])[1] || '');

const $ = (id) => document.getElementById(id);
const vistas = ['vista-cargando', 'vista-login', 'vista-clave', 'vista-sin-permiso', 'vista-panel', 'vista-form', 'vista-tienda', 'vista-resenas', 'vista-resena-form', 'vista-looks', 'vista-look-form'];
function mostrar(vista) {
  vistas.forEach((v) => $(v).classList.toggle('oculto', v !== vista));
  const conPestanas = ['vista-panel', 'vista-tienda', 'vista-resenas', 'vista-looks'].includes(vista);
  $('pestanas').classList.toggle('oculto', !conPestanas);
  $('pestanas').querySelectorAll('button').forEach((b) => b.setAttribute('aria-current', String(b.dataset.vista === vista)));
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
    const { data, error } = await sb.from('productos').select('*').order('orden').order('creado', { ascending: false });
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
  async guardarOrden(cambios) {
    const sb = await cliente();
    const resultados = await Promise.all(cambios.map(({ id, orden }) => sb.from('productos').update({ orden }).eq('id', id)));
    const fallo = resultados.find((r) => r.error);
    if (fallo) throw fallo.error;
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
  async subirArchivo(blob, ruta) {
    const sb = await cliente();
    const { error } = await sb.storage.from(BUCKET).upload(ruta, blob, { contentType: blob.type, cacheControl: '31536000' });
    if (error) throw error;
    return sb.storage.from(BUCKET).getPublicUrl(ruta).data.publicUrl;
  },
  ajustes: () => obtenerAjustes(),
  guardarAjuste: (clave, valor) => guardarAjuste(clave, valor),
  resenas: () => obtenerResenas(),
  looks: () => obtenerLooks(),
  async guardarLook(datos, id) {
    const sb = await cliente();
    const consulta = id ? sb.from('looks').update(datos).eq('id', id) : sb.from('looks').insert(datos);
    const { data, error } = await consulta.select().single();
    if (error) throw error;
    return data;
  },
  async borrarLook(id) {
    const sb = await cliente();
    const { error } = await sb.from('looks').delete().eq('id', id);
    if (error) throw error;
  },
  async guardarResena(datos, id) {
    const sb = await cliente();
    const consulta = id ? sb.from('resenas').update(datos).eq('id', id) : sb.from('resenas').insert(datos);
    const { data, error } = await consulta.select().single();
    if (error) throw error;
    return data;
  },
  async borrarResena(id) {
    const sb = await cliente();
    const { error } = await sb.from('resenas').delete().eq('id', id);
    if (error) throw error;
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
  const { PRODUCTOS_DEMO, CATEGORIAS_DEMO, RESENAS_DEMO, LOOKS_DEMO } = await import('./demo.js?v=4e2a134a');
  const looksDemo = LOOKS_DEMO.map((l) => ({ ...l }));
  const resenasDemo = RESENAS_DEMO.map((r) => ({ ...r }));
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
    async guardarOrden(cambios) { cambios.forEach(({ id, orden }) => { productos.find((p) => p.id === id).orden = orden; }); },
    async borrar(id) { productos.splice(productos.findIndex((p) => p.id === id), 1); },
    async subirFoto(blob) {
      return new Promise((ok) => { const r = new FileReader(); r.onload = () => ok(r.result); r.readAsDataURL(blob); });
    },
    async borrarFotos() {},
    async subirArchivo(blob) { return this.subirFoto(blob); },
    ajustes: () => obtenerAjustes(),
    async guardarAjuste() {},
    resenas: async () => resenasDemo.map((r) => ({ ...r })),
    looks: async () => looksDemo.map((l) => ({ ...l, piezas: l.piezas.map((p) => ({ ...p })) })),
    async guardarLook(datos, id) {
      if (id) { Object.assign(looksDemo.find((l) => l.id === id), datos); return { ...datos, id }; }
      const nuevo = { ...datos, id: Date.now() }; looksDemo.unshift(nuevo); return { ...nuevo };
    },
    async borrarLook(id) { looksDemo.splice(looksDemo.findIndex((l) => l.id === id), 1); },
    async guardarResena(datos, id) {
      if (id) { Object.assign(resenasDemo.find((r) => r.id === id), datos); return { ...datos, id }; }
      const nueva = { ...datos, id: Date.now(), creado: new Date().toISOString() };
      resenasDemo.unshift(nueva); return { ...nueva };
    },
    async borrarResena(id) { resenasDemo.splice(resenasDemo.findIndex((r) => r.id === id), 1); },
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
  api.ajustes().then(cargarAjustesTienda).catch(console.error);
  cargarResenas();
  cargarLooks();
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
  if (ordenando) return pintarListaOrden();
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

// ----- Ordenar productos -----
let ordenando = false;
function pintarListaOrden() {
  $('lista').innerHTML = productos.map((p, i) => `
    <li class="fila-producto fila-orden ${p.disponible ? '' : 'apagado'}" data-id="${p.id}">
      <img src="${esc(p.fotos?.[0] || FOTO_VACIA)}" alt="" loading="lazy">
      <div class="datos"><strong>${i + 1}. ${esc(p.nombre)}</strong><small>${esc(p.codigo)}</small></div>
      <div class="flechas-orden">
        <button type="button" data-mover="-1" aria-label="Subir ${esc(p.nombre)}" ${i === 0 ? 'disabled' : ''}>↑</button>
        <button type="button" data-mover="1" aria-label="Bajar ${esc(p.nombre)}" ${i === productos.length - 1 ? 'disabled' : ''}>↓</button>
      </div>
    </li>`).join('');
}

$('modo-ordenar').addEventListener('click', () => {
  ordenando = !ordenando;
  $('modo-ordenar').setAttribute('aria-pressed', String(ordenando));
  $('modo-ordenar').textContent = ordenando ? '✓ Listo' : '↕ Ordenar productos';
  $('ayuda-ordenar').classList.toggle('oculto', !ordenando);
  document.querySelector('.panel-filtros').classList.toggle('oculto', ordenando);
  pintarLista();
});

let guardandoOrden = Promise.resolve();
$('lista').addEventListener('click', (e) => {
  const flecha = e.target.closest('[data-mover]');
  if (!flecha || !ordenando) return;
  const i = productos.findIndex((p) => String(p.id) === flecha.closest('[data-id]').dataset.id);
  const j = i + Number(flecha.dataset.mover);
  if (j < 0 || j >= productos.length) return;
  [productos[i], productos[j]] = [productos[j], productos[i]];
  // Renumerar de 10 en 10 y guardar solo los que cambiaron
  const cambios = [];
  productos.forEach((p, k) => { const orden = (k + 1) * 10; if (p.orden !== orden) { p.orden = orden; cambios.push({ id: p.id, orden }); } });
  pintarLista();
  $('lista').querySelector(`[data-id="${productos[j].id}"] [data-mover="${flecha.dataset.mover}"]`)?.focus();
  guardandoOrden = guardandoOrden.then(() => api.guardarOrden(cambios)).catch((fallo) => {
    console.error(fallo);
    aviso('No se pudo guardar el orden. Recarga la página.');
  });
}, true);

['buscar', 'filtro-categoria', 'filtro-estado'].forEach((id) =>
  $(id).addEventListener(id === 'buscar' ? 'input' : 'change', pintarLista));

$('lista').addEventListener('click', async (e) => {
  if (ordenando) return;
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
  $('duplicar').classList.toggle('oculto', !p);
  $('form-error').textContent = '';
  pintarFotos();
  mostrar('vista-form');
}

$('nuevo').addEventListener('click', () => abrirFormulario());

function siguienteCodigo(prefijo) {
  const usados = productos.map((p) => p.codigo).filter((c) => c.startsWith(prefijo + '-'))
    .map((c) => parseInt(c.split('-')[1], 10)).filter(Number.isFinite);
  return `${prefijo}-${String((usados.length ? Math.max(...usados) : 0) + 1).padStart(3, '0')}`;
}

$('duplicar').addEventListener('click', () => {
  if (!editando) return;
  const original = editando;
  const sub = subPorId(original.subcategoria_id);
  const cat = CATEGORIAS.find((c) => c.nombre === sub?.categoria);
  abrirFormulario({ ...original, id: undefined, nombre: `${original.nombre} (copia)`, codigo: cat ? siguienteCodigo(cat.prefijo) : '' });
  editando = null;                       // se guardará como producto nuevo
  $('form-titulo').textContent = 'Copia de producto';
  $('borrar').classList.add('oculto');
  $('duplicar').classList.add('oculto');
  aviso('Copia lista: cambia lo que quieras y toca «Guardar».');
});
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

// Fotos que siguen en uso en otro lado (una copia de producto comparte las fotos del original)
function fotosEnUso(exceptoProductoId) {
  const enUso = new Set();
  productos.forEach((p) => { if (p.id !== exceptoProductoId) (p.fotos || []).forEach((u) => enUso.add(u)); });
  (typeof resenas !== 'undefined' ? resenas : []).forEach((r) => r.foto && enUso.add(r.foto));
  (typeof looks !== 'undefined' ? looks : []).forEach((l) => l.foto && enUso.add(l.foto));
  return enUso;
}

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
    if (fotosQuitadas.length) {
      const enUso = fotosEnUso(editando?.id);
      const sobrantes = fotosQuitadas.filter((u) => !enUso.has(u) && !enlaces.includes(u));
      if (sobrantes.length) await api.borrarFotos(sobrantes).catch(console.error);
    }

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
    const enUso = fotosEnUso(editando.id);
    await api.borrarFotos((editando.fotos || []).filter((u) => !enUso.has(u))).catch(console.error);
    productos = productos.filter((p) => p.id !== editando.id);
    pintarLista();
    mostrar('vista-panel');
    aviso('Producto borrado.');
  } catch (fallo) {
    console.error(fallo);
    aviso('No se pudo borrar el producto.');
  }
});

// =============================================================
// Pestañas, logo y franja
// =============================================================
$('pestanas').addEventListener('click', (e) => {
  const b = e.target.closest('[data-vista]');
  if (!b) return;
  mostrar(b.dataset.vista);
  if (b.dataset.vista === 'vista-tienda') {
    const actual = $('opciones-efecto').querySelector('[aria-checked="true"]')?.dataset.efecto || 'auto';
    mostrarEfecto(actual);
  }
});

let logoActual = '';
let franjaGuardada = FRANJA_PREDETERMINADA;

function cargarAjustesTienda(ajustes) {
  logoActual = ajustes.logo === LOGO_ORIGINAL ? '' : ajustes.logo;
  $('logo-vista').src = ajustes.logo;
  franjaGuardada = ajustes.franja;
  llenarFranja(ajustes.franja);
  mostrarEfecto(ajustes.efecto || 'auto');
  llenarHorario(ajustes.horario || HORARIO_PREDETERMINADO);
}

// ----- Horario -----
const ORDEN_DIAS = ['lun', 'mar', 'mie', 'jue', 'vie', 'sab', 'dom'];
$('tabla-horario').innerHTML = ORDEN_DIAS.map((d) => `
  <div class="fila-dia" data-dia="${d}">
    <label class="interruptor chico"><input type="checkbox" data-campo="abierto"><span>${NOMBRES_DIAS[d]}</span></label>
    <input type="time" data-campo="desde" aria-label="${NOMBRES_DIAS[d]}: abre">
    <span aria-hidden="true">a</span>
    <input type="time" data-campo="hasta" aria-label="${NOMBRES_DIAS[d]}: cierra">
  </div>`).join('');

function llenarHorario(h) {
  $('horario-activo').checked = !!h.activo;
  ORDEN_DIAS.forEach((d) => {
    const fila = $('tabla-horario').querySelector(`[data-dia="${d}"]`);
    const dia = h.dias?.[d] || { abierto: false, desde: '09:00', hasta: '18:00' };
    fila.querySelector('[data-campo="abierto"]').checked = !!dia.abierto;
    fila.querySelector('[data-campo="desde"]').value = dia.desde;
    fila.querySelector('[data-campo="hasta"]').value = dia.hasta;
  });
  $('horario-mensaje').value = h.mensajeCerrado || '';
  $('vacaciones-activa').checked = !!h.vacaciones?.activa;
  $('vacaciones-hasta').value = h.vacaciones?.hasta || '';
  $('vacaciones-mensaje').value = h.vacaciones?.mensaje || '';
  previaHorario();
}

function horarioDelFormulario() {
  const dias = {};
  ORDEN_DIAS.forEach((d) => {
    const fila = $('tabla-horario').querySelector(`[data-dia="${d}"]`);
    dias[d] = {
      abierto: fila.querySelector('[data-campo="abierto"]').checked,
      desde: fila.querySelector('[data-campo="desde"]').value || '09:00',
      hasta: fila.querySelector('[data-campo="hasta"]').value || '18:00',
    };
  });
  return {
    activo: $('horario-activo').checked,
    dias,
    mensajeCerrado: $('horario-mensaje').value.trim(),
    vacaciones: { activa: $('vacaciones-activa').checked, hasta: $('vacaciones-hasta').value, mensaje: $('vacaciones-mensaje').value.trim() },
  };
}

function previaHorario() {
  const h = horarioDelFormulario();
  $('tabla-horario').querySelectorAll('.fila-dia').forEach((f) =>
    f.classList.toggle('cerrado', !f.querySelector('[data-campo="abierto"]').checked));
  const estado = estadoTienda(h);
  $('horario-previa').textContent = estado ? `Así se ve ahora: ${estado.texto}` : 'El horario está apagado: la tienda no muestra avisos.';
}
$('form-horario').addEventListener('input', previaHorario);
$('form-horario').addEventListener('change', previaHorario);

$('form-horario').addEventListener('submit', async (e) => {
  e.preventDefault();
  const h = horarioDelFormulario();
  const error = $('horario-error');
  const malo = ORDEN_DIAS.find((d) => h.dias[d].abierto && h.dias[d].desde >= h.dias[d].hasta);
  if (malo) { error.textContent = `${NOMBRES_DIAS[malo]}: la hora de cierre debe ser después de la de apertura.`; return; }
  if (h.vacaciones.activa && !h.vacaciones.mensaje) { error.textContent = 'Escribe un mensaje para las vacaciones.'; return; }
  error.textContent = '';
  const boton = $('horario-guardar');
  boton.disabled = true; boton.textContent = 'Guardando…';
  try {
    await api.guardarAjuste('horario', h);
    aviso(MODO_DEMO ? 'Modo prueba: el horario no se guardó.' : 'Horario guardado.');
  } catch (fallo) {
    console.error(fallo);
    error.textContent = 'No se pudo guardar. Revisa tu conexión e inténtalo de nuevo.';
  } finally {
    boton.disabled = false; boton.textContent = 'Guardar horario';
  }
});

// ----- Efecto de la portada -----
let efectoPrevio = null;
function mostrarEfecto(valor) {
  $('opciones-efecto').querySelectorAll('button').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.efecto === valor)));
  efectoPrevio?.detener();
  const tipo = resolverEfecto(valor);
  efectoPrevio = tipo ? iniciarPetalos($('efecto-lienzo'), { tipo, petalos: 16, destellos: 10 }) : null;
  $('efecto-etiqueta').textContent = valor === 'auto'
    ? `Hoy se ve: ${EFECTOS[efectoDeHoy()].nombre.toLowerCase()}`
    : (tipo ? EFECTOS[tipo].nombre : 'Sin efecto');
}

$('opciones-efecto').addEventListener('click', async (e) => {
  const b = e.target.closest('[data-efecto]');
  if (!b) return;
  mostrarEfecto(b.dataset.efecto);
  try {
    await api.guardarAjuste('efecto', b.dataset.efecto);
    aviso(MODO_DEMO ? 'Modo prueba: el efecto no se guardó.' : 'Efecto guardado. Ya se ve en la portada.');
  } catch (fallo) {
    console.error(fallo);
    aviso('No se pudo guardar el efecto.');
  }
});

// ----- Logo -----
async function comprimirLogo(archivo) {
  const imagen = await createImageBitmap(archivo);
  const lado = Math.min(imagen.width, imagen.height);
  const lienzo = document.createElement('canvas');
  lienzo.width = lienzo.height = 512;
  lienzo.getContext('2d').drawImage(imagen, (imagen.width - lado) / 2, (imagen.height - lado) / 2, lado, lado, 0, 0, 512, 512);
  imagen.close?.();
  const aBlob = (tipo) => new Promise((ok) => lienzo.toBlob(ok, tipo, 0.9));
  let blob = await aBlob('image/webp');
  if (!blob || blob.type !== 'image/webp') blob = await aBlob('image/png');  // png conserva la transparencia
  return blob;
}

$('input-logo').addEventListener('change', async (e) => {
  const archivo = e.target.files[0];
  e.target.value = '';
  if (!archivo) return;
  aviso('Subiendo el logo…');
  try {
    const blob = await comprimirLogo(archivo);
    const url = await api.subirArchivo(blob, `marca/logo-${Date.now()}.${blob.type === 'image/webp' ? 'webp' : 'png'}`);
    await api.guardarAjuste('logo', url);
    if (logoActual) api.borrarFotos([logoActual]).catch(console.error);
    logoActual = url;
    $('logo-vista').src = url;
    aviso(MODO_DEMO ? 'Modo prueba: el logo no se guardó.' : 'Logo actualizado. Ya se ve en la tienda.');
  } catch (fallo) {
    console.error(fallo);
    aviso('No se pudo subir el logo.');
  }
});

$('logo-original').addEventListener('click', async () => {
  if (!logoActual) { aviso('Ya estás usando el logo original.'); return; }
  if (!confirm('¿Volver al logo original de la web?')) return;
  try {
    await api.guardarAjuste('logo', '');
    api.borrarFotos([logoActual]).catch(console.error);
    logoActual = '';
    $('logo-vista').src = LOGO_ORIGINAL;
    aviso('Listo, volviste al logo original.');
  } catch (fallo) {
    console.error(fallo);
    aviso('No se pudo cambiar el logo.');
  }
});

// ----- Franja -----
const PLANTILLAS = [
  { nombre: 'ROSS (original)', ...FRANJA_PREDETERMINADA,
    mensajes: ['Pide por WhatsApp al 829-352-9902', 'Síguenos en Instagram @ross_.creations', 'Creamos para ti'] },
  { nombre: 'Black Friday', fondo: '#000000', texto: '#F78BB8', emojis: '🖤🛍️💸',
    mensajes: ['BLACK FRIDAY: descuentos en toda la tienda', 'Solo por tiempo limitado', 'Pide por WhatsApp'] },
  { nombre: 'Navidad', fondo: '#A50F1C', texto: '#FFFFFF', emojis: '🎄🎁❄️✨',
    mensajes: ['Feliz Navidad: arreglos y regalos navideños', 'Reserva tu pedido con tiempo', 'Creamos para ti'] },
  { nombre: 'San Valentín', fondo: '#F78BB8', texto: '#111014', emojis: '💖🌹💌',
    mensajes: ['Especial de San Valentín', 'Rosas, detalles y sorpresas para tu persona favorita'] },
  { nombre: 'Día de las Madres', fondo: '#FFEAF3', texto: '#B5286A', emojis: '🌸💐🌷',
    mensajes: ['Feliz Día de las Madres', 'Flores y detalles para mamá'] },
];

$('franja-plantillas').innerHTML = PLANTILLAS.map((p, i) =>
  `<button type="button" class="chip" data-plantilla="${i}">${esc(p.nombre)}</button>`).join('');
$('franja-plantillas').addEventListener('click', (e) => {
  const b = e.target.closest('[data-plantilla]');
  if (!b) return;
  const { nombre, ...p } = PLANTILLAS[Number(b.dataset.plantilla)];
  llenarFranja({ ...franjaDelFormulario(), ...p, activa: true });
  aviso(`Plantilla «${nombre}» aplicada. Toca «Guardar franja» para publicarla.`);
});

function llenarFranja(f) {
  $('franja-activa').checked = !!f.activa;
  $('franja-mensajes').value = (f.mensajes || []).join('\n');
  $('franja-emojis').value = f.emojis || '';
  $('franja-fondo').value = f.fondo || '#111014';
  $('franja-texto').value = f.texto || '#F78BB8';
  $('franja-velocidad').value = f.velocidad || 'normal';
  previaFranja();
}

function franjaDelFormulario() {
  return {
    activa: $('franja-activa').checked,
    mensajes: $('franja-mensajes').value.split('\n').map((m) => m.trim()).filter(Boolean),
    emojis: separarEmojis($('franja-emojis').value).slice(0, 6).join(''),
    fondo: $('franja-fondo').value,
    texto: $('franja-texto').value,
    velocidad: $('franja-velocidad').value,
  };
}

function luminancia(hex) {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((x) => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}
function contraste(a, b) {
  const [x, y] = [luminancia(a), luminancia(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
}

function previaFranja() {
  const f = franjaDelFormulario();
  $('franja-previa').innerHTML = htmlFranja({ ...f, activa: true }) ||
    '<p class="ayuda">Escribe al menos un mensaje para ver la franja.</p>';
  const c = contraste(f.fondo, f.texto);
  $('franja-contraste').textContent = c < 3
    ? '⚠️ Esos colores se parecen mucho: las letras costarán leerse. Prueba un fondo más oscuro o letras más claras.'
    : (f.activa ? '' : 'La franja está apagada: no se mostrará en la tienda.');
}
['franja-activa', 'franja-mensajes', 'franja-emojis', 'franja-fondo', 'franja-texto', 'franja-velocidad']
  .forEach((id) => $(id).addEventListener('input', previaFranja));

$('form-franja').addEventListener('submit', async (e) => {
  e.preventDefault();
  const f = franjaDelFormulario();
  const error = $('franja-error');
  if (f.activa && !f.mensajes.length) { error.textContent = 'Escribe al menos un mensaje, o apaga la franja.'; return; }
  error.textContent = '';
  const boton = $('franja-guardar');
  boton.disabled = true; boton.textContent = 'Guardando…';
  try {
    await api.guardarAjuste('franja', f);
    franjaGuardada = f;
    aviso(MODO_DEMO ? 'Modo prueba: la franja no se guardó.' : 'Franja guardada. Ya se ve en la tienda.');
  } catch (fallo) {
    console.error(fallo);
    error.textContent = 'No se pudo guardar. Revisa tu conexión e inténtalo de nuevo.';
  } finally {
    boton.disabled = false; boton.textContent = 'Guardar franja';
  }
});

// =============================================================
// Reseñas
// =============================================================
let resenas = [];
let resenaEditando = null;
let resenaFoto = { url: '', blob: null };   // foto elegida en el formulario
let resenaFotoQuitada = '';                 // foto ya subida que hay que borrar al guardar
let estrellasElegidas = 5;

async function cargarResenas() {
  try { resenas = await api.resenas(); } catch (e) { console.error(e); resenas = []; }
  pintarResenasAdmin();
}

function pintarResenasAdmin() {
  $('conteo-resenas').textContent = `(${resenas.length})`;
  $('lista-resenas').innerHTML = resenas.length ? resenas.map((r) => `
    <li class="fila-producto ${r.visible ? '' : 'apagado'}" data-id="${r.id}">
      ${r.foto ? `<img src="${esc(r.foto)}" alt="" loading="lazy">` : `<span class="resena-inicial-admin">${esc((r.nombre || '?').charAt(0).toUpperCase())}</span>`}
      <div class="datos">
        <strong>${esc(r.nombre)}</strong>
        <small>${esc(r.texto)}</small>
        ${estrellasHTML(r.estrellas)}
      </div>
      <div class="controles">
        <button type="button" class="mini" data-resena-visible aria-pressed="${r.visible}">${r.visible ? 'Visible' : 'Oculta'}</button>
        <button type="button" class="boton boton-claro boton-chico" data-resena-editar>Editar</button>
      </div>
    </li>`).join('') : '<li class="vacio">Todavía no hay reseñas. Cuando un cliente te escriba algo bonito, toca «+ Nueva» y súbelo.</li>';
}

$('lista-resenas').addEventListener('click', async (e) => {
  const fila = e.target.closest('[data-id]');
  if (!fila) return;
  const r = resenas.find((x) => String(x.id) === fila.dataset.id);
  if (e.target.closest('[data-resena-editar]')) return abrirResena(r);
  if (e.target.closest('[data-resena-visible]')) {
    try {
      await api.guardarResena({ visible: !r.visible }, r.id);
      r.visible = !r.visible;
      pintarResenasAdmin();
      aviso(r.visible ? 'La reseña se ve en la tienda.' : 'Reseña oculta.');
    } catch (fallo) { console.error(fallo); aviso('No se pudo guardar el cambio.'); }
  }
});

function pintarEstrellasSelector() {
  $('r-estrellas').querySelectorAll('button').forEach((b) => {
    const activa = Number(b.dataset.n) <= estrellasElegidas;
    b.classList.toggle('activa', activa);
    b.setAttribute('aria-checked', String(Number(b.dataset.n) === estrellasElegidas));
  });
}
$('r-estrellas').addEventListener('click', (e) => {
  const b = e.target.closest('[data-n]');
  if (!b) return;
  estrellasElegidas = Number(b.dataset.n);
  pintarEstrellasSelector();
});

function pintarFotoResena() {
  const tiene = !!resenaFoto.url;
  $('r-foto-vista').classList.toggle('oculto', !tiene);
  if (tiene) $('r-foto-vista').src = resenaFoto.url;
  $('r-foto-quitar').classList.toggle('oculto', !tiene);
  $('r-foto-texto').textContent = tiene ? 'Cambiar foto' : 'Agregar foto';
}

function abrirResena(r = null) {
  resenaEditando = r;
  if (resenaFoto.blob) URL.revokeObjectURL(resenaFoto.url);
  resenaFoto = { url: r?.foto || '', blob: null };
  resenaFotoQuitada = '';
  estrellasElegidas = r?.estrellas || 5;
  $('resena-titulo').textContent = r ? 'Editar reseña' : 'Nueva reseña';
  $('r-nombre').value = r?.nombre || '';
  $('r-texto').value = r?.texto || '';
  $('r-visible').checked = r ? r.visible : true;
  $('r-producto').innerHTML = '<option value="">Ninguno</option>' + productos
    .map((p) => `<option value="${esc(p.codigo)}">${esc(p.nombre)} (${esc(p.codigo)})</option>`).join('');
  $('r-producto').value = r?.producto_codigo || '';
  $('borrar-resena').classList.toggle('oculto', !r);
  $('resena-error').textContent = '';
  pintarEstrellasSelector();
  pintarFotoResena();
  mostrar('vista-resena-form');
}

$('nueva-resena').addEventListener('click', () => abrirResena());
$('volver-resena').addEventListener('click', () => mostrar('vista-resenas'));

$('r-foto').addEventListener('change', async (e) => {
  const archivo = e.target.files[0];
  e.target.value = '';
  if (!archivo) return;
  try {
    const blob = await comprimir(archivo);
    if (resenaFoto.blob) URL.revokeObjectURL(resenaFoto.url);
    else if (resenaFoto.url) resenaFotoQuitada = resenaFoto.url;
    resenaFoto = { url: URL.createObjectURL(blob), blob };
    pintarFotoResena();
  } catch (fallo) { console.error(fallo); aviso('No se pudo leer la foto.'); }
});

$('r-foto-quitar').addEventListener('click', () => {
  if (resenaFoto.blob) URL.revokeObjectURL(resenaFoto.url);
  else if (resenaFoto.url) resenaFotoQuitada = resenaFoto.url;
  resenaFoto = { url: '', blob: null };
  pintarFotoResena();
});

$('form-resena').addEventListener('submit', async (e) => {
  e.preventDefault();
  const error = $('resena-error');
  const datos = {
    nombre: $('r-nombre').value.trim(),
    texto: $('r-texto').value.trim(),
    estrellas: estrellasElegidas,
    producto_codigo: $('r-producto').value || null,
    visible: $('r-visible').checked,
  };
  if (!datos.nombre) return (error.textContent = 'Falta el nombre del cliente.');
  if (!datos.texto) return (error.textContent = 'Falta el comentario.');
  error.textContent = '';
  const boton = $('guardar-resena');
  boton.disabled = true; boton.textContent = 'Guardando…';
  try {
    if (resenaFoto.blob) {
      boton.textContent = 'Subiendo foto…';
      datos.foto = await api.subirArchivo(resenaFoto.blob, `resenas/${Date.now()}.${resenaFoto.blob.type === 'image/webp' ? 'webp' : 'jpg'}`);
    } else datos.foto = resenaFoto.url;
    const guardada = await api.guardarResena(datos, resenaEditando?.id);
    if (resenaFotoQuitada) api.borrarFotos([resenaFotoQuitada]).catch(console.error);
    if (resenaEditando) Object.assign(resenaEditando, guardada);
    else resenas.unshift(guardada);
    pintarResenasAdmin();
    mostrar('vista-resenas');
    aviso(resenaEditando ? 'Reseña actualizada.' : 'Reseña publicada. ¡Gracias, cliente feliz!');
  } catch (fallo) {
    console.error(fallo);
    error.textContent = 'No se pudo guardar. Revisa tu conexión e inténtalo de nuevo.';
  } finally {
    boton.disabled = false; boton.textContent = 'Guardar reseña';
  }
});

$('borrar-resena').addEventListener('click', async () => {
  if (!resenaEditando || !confirm(`¿Borrar la reseña de ${resenaEditando.nombre}? Si solo quieres esconderla, apaga «Mostrar en la tienda».`)) return;
  try {
    await api.borrarResena(resenaEditando.id);
    if (resenaEditando.foto) api.borrarFotos([resenaEditando.foto]).catch(console.error);
    resenas = resenas.filter((r) => r.id !== resenaEditando.id);
    pintarResenasAdmin();
    mostrar('vista-resenas');
    aviso('Reseña borrada.');
  } catch (fallo) { console.error(fallo); aviso('No se pudo borrar la reseña.'); }
});

// =============================================================
// Lookbook
// =============================================================
let looks = [];
let lookEditando = null;
let lookFoto = { url: '', blob: null };
let lookFotoAnterior = '';
let puntos = [];   // [{ codigo, x, y }]

async function cargarLooks() {
  try { looks = await api.looks(); } catch (e) { console.error(e); looks = []; }
  pintarLooksAdmin();
}

function pintarLooksAdmin() {
  $('conteo-looks').textContent = `(${looks.length})`;
  $('lista-looks').innerHTML = looks.length ? looks.map((l) => `
    <li class="fila-producto ${l.visible ? '' : 'apagado'}" data-id="${l.id}">
      <img src="${esc(l.foto)}" alt="" loading="lazy">
      <div class="datos">
        <strong>${esc(l.titulo || 'Look sin título')}</strong>
        <small>${(l.piezas || []).length} ${(l.piezas || []).length === 1 ? 'pieza marcada' : 'piezas marcadas'}</small>
      </div>
      <div class="controles">
        <button type="button" class="mini" data-look-visible aria-pressed="${l.visible}">${l.visible ? 'Visible' : 'Oculto'}</button>
        <button type="button" class="boton boton-claro boton-chico" data-look-editar>Editar</button>
      </div>
    </li>`).join('') : '<li class="vacio">Todavía no hay looks. Toca «+ Nuevo» y sube una foto con modelo.</li>';
}

$('lista-looks').addEventListener('click', async (e) => {
  const fila = e.target.closest('[data-id]');
  if (!fila) return;
  const l = looks.find((x) => String(x.id) === fila.dataset.id);
  if (e.target.closest('[data-look-editar]')) return abrirLook(l);
  if (e.target.closest('[data-look-visible]')) {
    try {
      await api.guardarLook({ visible: !l.visible }, l.id);
      l.visible = !l.visible;
      pintarLooksAdmin();
      aviso(l.visible ? 'El look se ve en la tienda.' : 'Look oculto.');
    } catch (fallo) { console.error(fallo); aviso('No se pudo guardar el cambio.'); }
  }
});

function abrirLook(l = null) {
  lookEditando = l;
  if (lookFoto.blob) URL.revokeObjectURL(lookFoto.url);
  lookFoto = { url: l?.foto || '', blob: null };
  lookFotoAnterior = '';
  puntos = (l?.piezas || []).map((p) => ({ ...p }));
  $('look-titulo-form').textContent = l ? 'Editar look' : 'Nuevo look';
  $('look-titulo').value = l?.titulo || '';
  $('look-texto').value = l?.texto || '';
  $('look-visible').checked = l ? l.visible : true;
  $('borrar-look').classList.toggle('oculto', !l);
  $('look-error').textContent = '';
  pintarEditorLook();
  mostrar('vista-look-form');
}

$('nuevo-look').addEventListener('click', () => abrirLook());
$('volver-look').addEventListener('click', () => mostrar('vista-looks'));

const opcionesProductos = () => '<option value="">Elige el producto…</option>' + productos
  .map((p) => `<option value="${esc(p.codigo)}">${esc(p.nombre)} (${esc(p.codigo)})</option>`).join('');

function pintarEditorLook() {
  const hayFoto = !!lookFoto.url;
  $('editor-look').classList.toggle('oculto', !hayFoto);
  $('look-foto-texto').textContent = hayFoto ? 'Cambiar foto' : 'Elegir foto';
  $('look-instrucciones').textContent = hayFoto
    ? 'Toca la foto donde está cada pieza para poner un punto. Arrastra un punto para moverlo.'
    : 'Primero elige una foto.';
  if (hayFoto && $('look-imagen').getAttribute('src') !== lookFoto.url) $('look-imagen').src = lookFoto.url;
  $('editor-look').querySelectorAll('.punto-editor').forEach((el) => el.remove());
  puntos.forEach((p, i) => $('editor-look').insertAdjacentHTML('beforeend',
    `<button type="button" class="punto-editor" data-i="${i}" style="left:${p.x}%;top:${p.y}%" aria-label="Punto ${i + 1}">${i + 1}</button>`));
  $('lista-puntos').innerHTML = puntos.map((p, i) => `
    <li data-i="${i}">
      <span class="numero-punto">${i + 1}</span>
      <select data-i="${i}" aria-label="Producto del punto ${i + 1}">${opcionesProductos()}</select>
      <button type="button" class="enlace-simple" data-quitar-punto="${i}">Quitar</button>
    </li>`).join('');
  $('lista-puntos').querySelectorAll('select').forEach((sel) => { sel.value = puntos[Number(sel.dataset.i)].codigo || ''; });
}

$('lista-puntos').addEventListener('change', (e) => {
  const sel = e.target.closest('select');
  if (sel) puntos[Number(sel.dataset.i)].codigo = sel.value;
});
$('lista-puntos').addEventListener('click', (e) => {
  const q = e.target.closest('[data-quitar-punto]');
  if (!q) return;
  puntos.splice(Number(q.dataset.quitarPunto), 1);
  pintarEditorLook();
});

// Tocar la foto agrega un punto; arrastrar un punto lo mueve
(() => {
  const editor = $('editor-look');
  let arrastrando = null;
  const posicion = (e) => {
    const r = $('look-imagen').getBoundingClientRect();
    return {
      x: Math.round(Math.min(98, Math.max(2, ((e.clientX - r.left) / r.width) * 100)) * 10) / 10,
      y: Math.round(Math.min(98, Math.max(2, ((e.clientY - r.top) / r.height) * 100)) * 10) / 10,
    };
  };
  editor.addEventListener('pointerdown', (e) => {
    const punto = e.target.closest('.punto-editor');
    if (punto) {
      arrastrando = { i: Number(punto.dataset.i), el: punto, inicio: [e.clientX, e.clientY], movio: false };
      punto.setPointerCapture(e.pointerId);
      e.preventDefault();
      return;
    }
    if (e.target !== $('look-imagen')) return;
    const { x, y } = posicion(e);
    puntos.push({ codigo: '', x, y });
    pintarEditorLook();
    const ultimo = $('lista-puntos').querySelector(`select[data-i="${puntos.length - 1}"]`);
    ultimo?.focus();
    ultimo?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  });
  editor.addEventListener('pointermove', (e) => {
    if (!arrastrando) return;
    if (Math.hypot(e.clientX - arrastrando.inicio[0], e.clientY - arrastrando.inicio[1]) > 4) arrastrando.movio = true;
    const { x, y } = posicion(e);
    Object.assign(puntos[arrastrando.i], { x, y });
    arrastrando.el.style.left = `${x}%`;
    arrastrando.el.style.top = `${y}%`;
  });
  const soltar = () => {
    if (!arrastrando) return;
    if (!arrastrando.movio) $('lista-puntos').querySelector(`select[data-i="${arrastrando.i}"]`)?.focus();
    arrastrando = null;
  };
  editor.addEventListener('pointerup', soltar);
  editor.addEventListener('pointercancel', soltar);
})();

$('look-foto').addEventListener('change', async (e) => {
  const archivo = e.target.files[0];
  e.target.value = '';
  if (!archivo) return;
  try {
    const blob = await comprimir(archivo);
    if (lookFoto.blob) URL.revokeObjectURL(lookFoto.url);
    else if (lookFoto.url) lookFotoAnterior = lookFoto.url;
    lookFoto = { url: URL.createObjectURL(blob), blob };
    if (puntos.length) aviso('Foto cambiada: revisa que los puntos sigan en su sitio.');
    pintarEditorLook();
  } catch (fallo) { console.error(fallo); aviso('No se pudo leer la foto.'); }
});

$('form-look').addEventListener('submit', async (e) => {
  e.preventDefault();
  const error = $('look-error');
  if (!lookFoto.url) return (error.textContent = 'Elige una foto con modelo.');
  const piezas = puntos.filter((p) => p.codigo);
  if (!piezas.length) return (error.textContent = 'Pon al menos un punto y elige su producto.');
  if (piezas.length < puntos.length) return (error.textContent = 'Hay puntos sin producto: elige uno o quítalos.');
  error.textContent = '';
  const boton = $('guardar-look');
  boton.disabled = true; boton.textContent = 'Guardando…';
  try {
    const datos = { titulo: $('look-titulo').value.trim(), texto: $('look-texto').value.trim(), visible: $('look-visible').checked, piezas };
    if (lookFoto.blob) {
      boton.textContent = 'Subiendo foto…';
      datos.foto = await api.subirArchivo(lookFoto.blob, `lookbook/${Date.now()}.${lookFoto.blob.type === 'image/webp' ? 'webp' : 'jpg'}`);
    } else datos.foto = lookFoto.url;
    const guardado = await api.guardarLook(datos, lookEditando?.id);
    if (lookFotoAnterior && !fotosEnUso().has(lookFotoAnterior)) api.borrarFotos([lookFotoAnterior]).catch(console.error);
    if (lookEditando) Object.assign(lookEditando, guardado);
    else looks.unshift(guardado);
    pintarLooksAdmin();
    mostrar('vista-looks');
    aviso(lookEditando ? 'Look actualizado.' : 'Look publicado.');
  } catch (fallo) {
    console.error(fallo);
    error.textContent = 'No se pudo guardar. Revisa tu conexión e inténtalo de nuevo.';
  } finally {
    boton.disabled = false; boton.textContent = 'Guardar look';
  }
});

$('borrar-look').addEventListener('click', async () => {
  if (!lookEditando || !confirm('¿Borrar este look? Si solo quieres esconderlo, apaga «Mostrar en la tienda».')) return;
  try {
    await api.borrarLook(lookEditando.id);
    looks = looks.filter((l) => l.id !== lookEditando.id);
    if (lookEditando.foto && !fotosEnUso().has(lookEditando.foto)) api.borrarFotos([lookEditando.foto]).catch(console.error);
    pintarLooksAdmin();
    mostrar('vista-looks');
    aviso('Look borrado.');
  } catch (fallo) { console.error(fallo); aviso('No se pudo borrar el look.'); }
});

arrancar().catch((fallo) => {
  console.error(fallo);
  $('vista-cargando').innerHTML = '<p class="vacio">No se pudo conectar. Revisa tu internet y recarga la página.</p>';
  mostrar('vista-cargando');
});
