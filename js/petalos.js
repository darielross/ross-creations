// Efectos que caen en la portada y en la entrada: pétalos, nieve, corazones o flores, con destellos.
// Uso: const efecto = iniciarPetalos(canvas, { tipo: 'nieve', petalos: 26, destellos: 18 }); efecto.detener();

function azar(min, max) { return min + Math.random() * (max - min); }
function elegir(lista) { return lista[Math.floor(Math.random() * lista.length)]; }

export const EFECTOS = {
  petalos:   { nombre: 'Pétalos',    colores: ['#F78BB8', '#F9A8CB', '#FBC4DC', '#F06FA6', '#FFFFFF'], destello: '#F78BB8' },
  nieve:     { nombre: 'Nieve',      colores: ['#FFFFFF', '#F4F7FF', '#E8EEFF', '#FFF4FA'],            destello: '#F5D48A' },
  corazones: { nombre: 'Corazones',  colores: ['#F78BB8', '#F06FA6', '#E0315F', '#FBC4DC', '#FFFFFF'], destello: '#F78BB8' },
  flores:    { nombre: 'Flores',     colores: ['#F78BB8', '#FBC4DC', '#FFFFFF', '#F9D27A', '#C9A7F0'], destello: '#F9D27A' },
};

// Día de las Madres en República Dominicana: último domingo de mayo
function ultimoDomingoDeMayo(anio) {
  const d = new Date(anio, 4, 31);
  d.setDate(31 - d.getDay());
  return d;
}

// Elige el efecto según la fecha (modo automático)
export function efectoDeHoy(fecha = new Date()) {
  const m = fecha.getMonth() + 1, dia = fecha.getDate();
  if (m === 12 || (m === 1 && dia <= 6)) return 'nieve';          // Navidad hasta el Día de Reyes
  if (m === 2 && dia <= 14) return 'corazones';                    // San Valentín
  if (m === 5 && fecha <= ultimoDomingoDeMayo(fecha.getFullYear())) return 'flores'; // Día de las Madres
  return 'petalos';
}

// Convierte el ajuste del panel ('auto', 'ninguno', 'nieve'…) en el efecto a dibujar (o null)
export function resolverEfecto(ajuste) {
  if (ajuste === 'ninguno') return null;
  if (EFECTOS[ajuste]) return ajuste;
  return efectoDeHoy();
}

function nuevaParticula(tipo, ancho, alto, desdeArriba) {
  const nieve = tipo === 'nieve';
  return {
    x: azar(0, ancho),
    y: desdeArriba ? azar(-alto * 0.3, -20) : azar(-20, alto),
    tam: nieve ? azar(2.5, 7) : azar(7, 15),
    vy: nieve ? azar(0.3, 0.9) : azar(0.35, 1.0),
    vaiven: azar(0.6, 1.6),
    fase: azar(0, Math.PI * 2),
    giro: azar(0, Math.PI * 2),
    vgiro: azar(-0.02, 0.02),
    volteo: azar(0, Math.PI * 2),
    color: elegir(EFECTOS[tipo].colores),
    alfa: nieve ? azar(0.6, 1) : azar(0.55, 0.95),
    copo: nieve && Math.random() < 0.3,   // algunos copos con forma, el resto bolitas
  };
}

function dibujarPetalo(ctx, p) {
  const t = p.tam;
  ctx.scale(1, Math.max(0.25, Math.abs(Math.cos(p.volteo))));
  ctx.beginPath();
  ctx.moveTo(0, -t);
  ctx.bezierCurveTo(t * 0.9, -t * 0.7, t * 0.75, t * 0.6, 0, t);
  ctx.bezierCurveTo(-t * 0.75, t * 0.6, -t * 0.9, -t * 0.7, 0, -t);
  ctx.fill();
  ctx.globalAlpha *= 0.35;
  ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 0.8;
  ctx.beginPath(); ctx.moveTo(0, -t * 0.7); ctx.lineTo(0, t * 0.7); ctx.stroke();
}

function dibujarNieve(ctx, p) {
  ctx.shadowColor = 'rgba(255,255,255,0.8)'; ctx.shadowBlur = 6;
  if (!p.copo) { ctx.beginPath(); ctx.arc(0, 0, p.tam * 0.6, 0, Math.PI * 2); ctx.fill(); return; }
  ctx.strokeStyle = p.color; ctx.lineWidth = 1.2; ctx.lineCap = 'round';
  const t = p.tam * 1.6;
  for (let i = 0; i < 6; i++) {
    ctx.rotate(Math.PI / 3);
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -t);
    ctx.moveTo(0, -t * 0.55); ctx.lineTo(t * 0.25, -t * 0.75);
    ctx.moveTo(0, -t * 0.55); ctx.lineTo(-t * 0.25, -t * 0.75);
    ctx.stroke();
  }
}

function dibujarCorazon(ctx, p) {
  const t = p.tam * 0.9;
  ctx.scale(Math.max(0.35, Math.abs(Math.cos(p.volteo))), 1);
  ctx.beginPath();
  ctx.moveTo(0, t * 0.9);
  ctx.bezierCurveTo(-t * 1.4, -t * 0.1, -t * 0.6, -t * 1.2, 0, -t * 0.45);
  ctx.bezierCurveTo(t * 0.6, -t * 1.2, t * 1.4, -t * 0.1, 0, t * 0.9);
  ctx.fill();
}

function dibujarFlor(ctx, p) {
  const t = p.tam * 0.75;
  for (let i = 0; i < 5; i++) {
    ctx.rotate((Math.PI * 2) / 5);
    ctx.beginPath(); ctx.ellipse(0, -t * 0.62, t * 0.42, t * 0.62, 0, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = '#F9D27A';
  ctx.beginPath(); ctx.arc(0, 0, t * 0.3, 0, Math.PI * 2); ctx.fill();
}

const DIBUJAR = { petalos: dibujarPetalo, nieve: dibujarNieve, corazones: dibujarCorazon, flores: dibujarFlor };

function dibujarParticula(ctx, tipo, p) {
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(p.giro);
  ctx.globalAlpha = p.alfa;
  ctx.fillStyle = p.color;
  DIBUJAR[tipo](ctx, p);
  ctx.restore();
}

function nuevoDestello(ancho, alto) {
  return { x: azar(0, ancho), y: azar(0, alto), tam: azar(2, 5), fase: azar(0, Math.PI * 2), vel: azar(0.02, 0.05) };
}

function dibujarDestello(ctx, d, color) {
  const brillo = (Math.sin(d.fase) + 1) / 2;
  if (brillo < 0.05) return;
  const t = d.tam * (0.5 + brillo);
  ctx.save();
  ctx.translate(d.x, d.y);
  ctx.globalAlpha = brillo;
  ctx.fillStyle = '#FFF8FB';
  ctx.shadowColor = color;
  ctx.shadowBlur = 8;
  ctx.beginPath();
  ctx.moveTo(0, -t * 2); ctx.quadraticCurveTo(0, 0, t * 2, 0);
  ctx.quadraticCurveTo(0, 0, 0, t * 2); ctx.quadraticCurveTo(0, 0, -t * 2, 0);
  ctx.quadraticCurveTo(0, 0, 0, -t * 2);
  ctx.fill();
  ctx.restore();
}

export function iniciarPetalos(canvas, { tipo = 'petalos', petalos = 24, destellos = 16, rafaga = false } = {}) {
  if (!EFECTOS[tipo]) tipo = 'petalos';
  const reducido = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ctx = canvas.getContext('2d');
  const cantidad = tipo === 'nieve' ? Math.round(petalos * 1.8) : petalos;
  let ancho = 0, alto = 0, cuadro = 0, visible = true, vivo = true;

  function medir() {
    const r = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    ancho = r.width; alto = r.height;
    canvas.width = Math.round(ancho * dpr);
    canvas.height = Math.round(alto * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  medir();
  const listaP = Array.from({ length: reducido ? Math.min(cantidad, 8) : cantidad }, () => nuevaParticula(tipo, ancho, alto, rafaga));
  const listaD = Array.from({ length: destellos }, () => nuevoDestello(ancho, alto));
  const colorDestello = EFECTOS[tipo].destello;

  function paso() {
    if (!vivo) return;
    ctx.clearRect(0, 0, ancho, alto);
    for (const d of listaD) { d.fase += d.vel; dibujarDestello(ctx, d, colorDestello); }
    for (const p of listaP) {
      p.fase += 0.02;
      p.y += p.vy;
      p.x += Math.sin(p.fase) * p.vaiven * 0.6;
      p.giro += p.vgiro;
      p.volteo += 0.03;
      if (p.y > alto + 20 || p.x < -30 || p.x > ancho + 30) Object.assign(p, nuevaParticula(tipo, ancho, alto, true));
      dibujarParticula(ctx, tipo, p);
    }
    if (visible) cuadro = requestAnimationFrame(paso);
  }

  if (reducido) {
    for (const d of listaD) dibujarDestello(ctx, d, colorDestello);
    for (const p of listaP) dibujarParticula(ctx, tipo, p);
  } else {
    cuadro = requestAnimationFrame(paso);
  }

  const observador = new IntersectionObserver(([e]) => {
    const antes = visible;
    visible = e.isIntersecting && !document.hidden;
    if (visible && !antes && !reducido && vivo) cuadro = requestAnimationFrame(paso);
  });
  observador.observe(canvas);
  const alCambiarPestana = () => {
    const antes = visible;
    visible = !document.hidden;
    if (visible && !antes && !reducido && vivo) cuadro = requestAnimationFrame(paso);
  };
  document.addEventListener('visibilitychange', alCambiarPestana);
  window.addEventListener('resize', medir);

  return {
    detener() {
      vivo = false;
      cancelAnimationFrame(cuadro);
      observador.disconnect();
      document.removeEventListener('visibilitychange', alCambiarPestana);
      window.removeEventListener('resize', medir);
      ctx.clearRect(0, 0, ancho, alto);
    },
  };
}
