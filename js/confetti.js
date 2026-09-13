/* ==========================================================================
   Confeti suave en <canvas>. Sin destellos ni parpadeos: las piezas caen
   con gravedad y se desvanecen. Con "reducir movimiento" se limita mucho.
   ========================================================================== */

const Confetti = (() => {
  const canvas = document.getElementById('confetti');
  const ctx = canvas ? canvas.getContext('2d') : null;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const COLORS = ['#ff9a8b', '#ffd766', '#a8e6c1', '#8ed0ff', '#d9ccff', '#ffb3d9'];

  let pieces = [];
  let raf = null;
  let width = 0;
  let height = 0;

  function resize() {
    if (!canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    canvas.style.width = width + 'px';
    canvas.style.height = height + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  if (canvas) {
    window.addEventListener('resize', resize);
    resize();
  }

  function burst(count = 90) {
    if (!ctx) return;
    if (reduced) count = Math.min(count, 12);
    for (let i = 0; i < count; i++) {
      pieces.push({
        x: width / 2 + (Math.random() - 0.5) * width * 0.6,
        y: height * 0.35,
        vx: (Math.random() - 0.5) * 9,
        vy: -Math.random() * 10 - 4,
        w: 8 + Math.random() * 6,
        h: 6 + Math.random() * 6,
        rot: Math.random() * Math.PI,
        vr: (Math.random() - 0.5) * 0.25,
        color: COLORS[i % COLORS.length],
        life: 1,
        shape: Math.random() < 0.3 ? 'circle' : 'rect',
      });
    }
    if (!raf) raf = requestAnimationFrame(frame);
  }

  function frame() {
    ctx.clearRect(0, 0, width, height);
    pieces = pieces.filter((p) => p.life > 0 && p.y < height + 30);
    for (const p of pieces) {
      p.vy += 0.28;
      p.vx *= 0.99;
      p.x += p.vx;
      p.y += p.vy;
      p.rot += p.vr;
      p.life -= 0.006;
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, p.life * 1.5));
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      if (p.shape === 'circle') {
        ctx.beginPath();
        ctx.arc(0, 0, p.w / 2, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      }
      ctx.restore();
    }
    if (pieces.length) {
      raf = requestAnimationFrame(frame);
    } else {
      raf = null;
      ctx.clearRect(0, 0, width, height);
    }
  }

  return { burst };
})();
