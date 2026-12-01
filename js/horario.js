// Horario de la tienda: dice si está abierta, cuándo abre y si está de vacaciones.
// Siempre usa la hora de República Dominicana, esté donde esté el cliente.
import { esc } from './datos.js?v=50d7b88a';

export const DIAS = ['dom', 'lun', 'mar', 'mie', 'jue', 'vie', 'sab'];
export const NOMBRES_DIAS = { lun: 'Lunes', mar: 'Martes', mie: 'Miércoles', jue: 'Jueves', vie: 'Viernes', sab: 'Sábado', dom: 'Domingo' };
const ZONA = 'America/Santo_Domingo';

export function ahoraEnRD(fecha = new Date()) {
  const partes = Object.fromEntries(new Intl.DateTimeFormat('en-US', {
    timeZone: ZONA, year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', hour12: false, weekday: 'short',
  }).formatToParts(fecha).map((p) => [p.type, p.value]));
  const dias = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
  return {
    dia: dias[partes.weekday],
    minutos: (Number(partes.hour) % 24) * 60 + Number(partes.minute),
    fecha: `${partes.year}-${partes.month}-${partes.day}`,
  };
}

const aMinutos = (hhmm) => { const [h, m] = String(hhmm || '0:0').split(':').map(Number); return h * 60 + (m || 0); };

export function hora12(hhmm) {
  const [h, m] = String(hhmm).split(':').map(Number);
  const sufijo = h >= 12 ? 'p. m.' : 'a. m.';
  return `${((h + 11) % 12) + 1}:${String(m || 0).padStart(2, '0')} ${sufijo}`;
}

function fechaBonita(iso) {
  if (!iso) return '';
  const [a, m, d] = iso.split('-').map(Number);
  return new Intl.DateTimeFormat('es-DO', { day: 'numeric', month: 'long', timeZone: 'UTC' }).format(Date.UTC(a, m - 1, d));
}

// Devuelve null si no hay que mostrar nada, o { tipo: 'abierto' | 'cerrado' | 'vacaciones', texto, mensaje }
export function estadoTienda(horario, fecha = new Date()) {
  if (!horario) return null;
  const ahora = ahoraEnRD(fecha);
  const vac = horario.vacaciones || {};
  if (vac.activa && (!vac.hasta || ahora.fecha <= vac.hasta)) {
    return {
      tipo: 'vacaciones',
      texto: vac.hasta ? `Volvemos después del ${fechaBonita(vac.hasta)}` : 'Volvemos pronto',
      mensaje: vac.mensaje || 'Estamos de vacaciones.',
    };
  }
  if (!horario.activo) return null;

  const dias = horario.dias || {};
  const hoy = dias[DIAS[ahora.dia]];
  if (hoy?.abierto && ahora.minutos >= aMinutos(hoy.desde) && ahora.minutos < aMinutos(hoy.hasta)) {
    return { tipo: 'abierto', texto: `Abierto ahora · cerramos a las ${hora12(hoy.hasta)}`, mensaje: '' };
  }
  // Buscar la próxima apertura
  let cuando = '';
  if (hoy?.abierto && ahora.minutos < aMinutos(hoy.desde)) {
    cuando = `hoy a las ${hora12(hoy.desde)}`;
  } else {
    for (let i = 1; i <= 7; i++) {
      const clave = DIAS[(ahora.dia + i) % 7];
      const d = dias[clave];
      if (d?.abierto) {
        cuando = `${i === 1 ? 'mañana' : `el ${NOMBRES_DIAS[clave].toLowerCase()}`} a las ${hora12(d.desde)}`;
        break;
      }
    }
  }
  return {
    tipo: 'cerrado',
    texto: cuando ? `Cerrado ahora · abrimos ${cuando}` : 'Cerrado ahora',
    mensaje: horario.mensajeCerrado || '',
  };
}

// Aviso completo (para la parte de arriba y antes de enviar un pedido)
export function htmlAviso(estado) {
  if (!estado || estado.tipo === 'abierto') return '';
  const icono = estado.tipo === 'vacaciones' ? '🌴' : '🌙';
  return `<div class="aviso-horario aviso-${estado.tipo}" role="status">
    <span aria-hidden="true">${icono}</span>
    <div><strong>${esc(estado.mensaje || estado.texto)}</strong>${estado.mensaje ? `<small>${esc(estado.texto)}</small>` : ''}</div>
  </div>`;
}

// Indicador corto (para el pie de página)
export function htmlEstadoCorto(estado) {
  if (!estado) return '';
  return `<span class="estado-tienda estado-${estado.tipo}"><i aria-hidden="true"></i>${esc(estado.texto)}</span>`;
}
