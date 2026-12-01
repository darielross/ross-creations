// Pétalos que caen y destellos que brillan, dibujados en un <canvas>.
// Uso: const efecto = iniciarPetalos(canvas, { petalos: 26, destellos: 18 }); efecto.detener();

const COLORES_PETALO = ['#F78BB8', '#F9A8CB', '#FBC4DC', '#F06FA6', '#FFFFFF'];

function azar(min, max) { return min + Math.random() * (max - min); }

function nuevoPetalo(ancho, alto, desdeArriba) {
  return {
    x: azar(0, ancho),
    y: desdeArriba ? azar(-alto * 0.3, -20) : azar(-20, alto),
    tam: azar(7, 15),
    vy: azar(0.35, 1.0),          // velocidad de caída
    vaiven: azar(0.6, 1.6),       // amplitud del balanceo
    fase: azar(0, Math.PI * 2),
    giro: azar(0, Math.PI * 2),
    vgiro: azar(-0.02, 0.02),
    volteo: azar(0, Math.PI * 2),  // simula que el pétalo da vueltas en el aire
    color: COLORES_PETALO[Math.floor(Math.random() * COLORES_PETALO.length)],
    alfa: azar(0.55, 0.95),
  };
}

function nuevoDestello(ancho, alto) {
  return { x: azar(0, ancho), y: azar(0, alto), tam: azar(2, 5), fase: azar(0, Math.PI * 2), vel: azar(0.02, 0.05) };
}

function dibujarPetalo(ctx, p) {
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(p.giro);
  ctx.scale(1, Math.max(0.25, Math.abs(Math.cos(p.volteo))));
  ctx.globalAlpha = p.alfa;
  ctx.fillStyle = p.color;
  const t = p.tam;
  ctx.beginPath();
  ctx.moveTo(0, -t);
  ctx.bezierCurveTo(t * 0.9, -t * 0.7, t * 0.75, t * 0.6, 0, t);
  ctx.bezierCurveTo(-t * 0.75, t * 0.6, -t * 0.9, -t * 0.7, 0, -t);
  ctx.fill();
  // vena central
  ctx.globalAlpha = p.alfa * 0.35;
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 0.8;
  ctx.beginPath(); ctx.moveTo(0, -t * 0.7); ctx.lineTo(0, t * 0.7); ctx.stroke();
  ctx.restore();
}

function dibujarDestello(ctx, d) {
  const brillo = (Math.sin(d.fase) + 1) / 2;
  if (brillo < 0.05) return;
  const t = d.tam * (0.5 + brillo);
  ctx.save();
  ctx.translate(d.x, d.y);
  ctx.globalAlpha = brillo;
  ctx.fillStyle = '#FFF4FA';
  ctx.shadowColor = '#F78BB8';
  ctx.shadowBlur = 8;
  ctx.beginPath();
  // estrella de cuatro puntas
  ctx.moveTo(0, -t * 2); ctx.quadraticCurveTo(0, 0, t * 2, 0);
  ctx.quadraticCurveTo(0, 0, 0, t * 2); ctx.quadraticCurveTo(0, 0, -t * 2, 0);
  ctx.quadraticCurveTo(0, 0, 0, -t * 2);
  ctx.fill();
  ctx.restore();
}

export function iniciarPetalos(canvas, { petalos = 24, destellos = 16, rafaga = false } = {}) {
  const reducido = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ctx = canvas.getContext('2d');
  let ancho = 0, alto = 0, cuadro = 0, visible = true, vivo = true;
  let listaP = [], listaD = [];

  function medir() {
    const r = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    ancho = r.width; alto = r.height;
    canvas.width = Math.round(ancho * dpr);
    canvas.height = Math.round(alto * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  medir();
  listaP = Array.from({ length: reducido ? Math.min(petalos, 8) : petalos }, () => nuevoPetalo(ancho, alto, rafaga));
  listaD = Array.from({ length: destellos }, () => nuevoDestello(ancho, alto));

  function paso() {
    if (!vivo) return;
    ctx.clearRect(0, 0, ancho, alto);
    for (const d of listaD) { d.fase += d.vel; dibujarDestello(ctx, d); }
    for (const p of listaP) {
      p.fase += 0.02;
      p.y += p.vy;
      p.x += Math.sin(p.fase) * p.vaiven * 0.6;
      p.giro += p.vgiro;
      p.volteo += 0.03;
      if (p.y > alto + 20 || p.x < -30 || p.x > ancho + 30) Object.assign(p, nuevoPetalo(ancho, alto, true));
      dibujarPetalo(ctx, p);
    }
    if (visible) cuadro = requestAnimationFrame(paso);
  }

  if (reducido) {
    // Sin movimiento: un solo cuadro quieto
    for (const d of listaD) dibujarDestello(ctx, d);
    for (const p of listaP) dibujarPetalo(ctx, p);
  } else {
    cuadro = requestAnimationFrame(paso);
  }

  // Ahorra batería: pausa cuando no se ve
  const observador = new IntersectionObserver(([e]) => {
    const antes = visible;
    visible = e.isIntersecting && !document.hidden;
    if (visible && !antes && !reducido) cuadro = requestAnimationFrame(paso);
  });
  observador.observe(canvas);
  const alCambiarPestana = () => {
    const antes = visible;
    visible = !document.hidden;
    if (visible && !antes && !reducido) cuadro = requestAnimationFrame(paso);
  };
  document.addEventListener('visibilitychange', alCambiarPestana);
  const alRedimensionar = () => medir();
  window.addEventListener('resize', alRedimensionar);

  return {
    detener() {
      vivo = false;
      cancelAnimationFrame(cuadro);
      observador.disconnect();
      document.removeEventListener('visibilitychange', alCambiarPestana);
      window.removeEventListener('resize', alRedimensionar);
    },
  };
}
