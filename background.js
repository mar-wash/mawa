(function () {
  if (typeof p5 === 'undefined') return;

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const blue = [85, 205, 252];
  const pink = [247, 168, 184];

  new p5(function (p) {
    let particles = [];
    let pointer = { x: -1000, y: -1000, active: false, strength: 0 };
    let frame = 0;
    let particleCount = 420;

    function colorWithAlpha(color, alpha) {
      return `rgba(${color[0]},${color[1]},${color[2]},${alpha})`;
    }

    function resetParticle(particle, randomPosition) {
      particle.x = randomPosition ? p.random(p.width) : (particle.x + p.width) % p.width;
      particle.y = randomPosition ? p.random(p.height) : (particle.y + p.height) % p.height;
      particle.seed = p.random(1000);
      particle.size = p.random(0.7, 1.8);
      particle.speed = p.random(0.45, 1.15);
      particle.tint = p.random() < 0.52 ? blue : pink;
    }

    function resizeParticles() {
      const mobile = window.innerWidth < 700;
      particleCount = Math.round(p.constrain((p.width * p.height) / (mobile ? 3500 : 1900), mobile ? 150 : 360, mobile ? 260 : 700));
      while (particles.length < particleCount) {
        const particle = {};
        resetParticle(particle, true);
        particles.push(particle);
      }
      particles.length = particleCount;
    }

    function drawField(ctx, x, y, radius, color, alpha) {
      const gradient = ctx.createRadialGradient(x, y, radius * 0.04, x, y, radius);
      gradient.addColorStop(0, colorWithAlpha(color, alpha));
      gradient.addColorStop(0.42, colorWithAlpha(color, alpha * 0.48));
      gradient.addColorStop(1, colorWithAlpha(color, 0));
      ctx.fillStyle = gradient;
      ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
    }

    function drawFields(ctx) {
      const t = frame * 0.0013;
      const w = p.width;
      const h = p.height;
      const reach = Math.max(w, h) * 0.64;
      const influence = pointer.active ? pointer.strength : 0;
      const shiftX = (pointer.x - w * 0.5) * influence * 0.045;
      const shiftY = (pointer.y - h * 0.5) * influence * 0.045;
      drawField(ctx, w * (0.17 + 0.065 * p.noise(t, 4)) - shiftX, h * (0.28 + 0.08 * p.noise(8, t)), reach, blue, 0.105);
      drawField(ctx, w * (0.78 + 0.06 * p.noise(t, 12)) + shiftX, h * (0.66 + 0.09 * p.noise(18, t)), reach * 0.92, pink, 0.11);
      drawField(ctx, w * (0.54 + 0.13 * p.noise(t, 24)) + shiftX * 0.45, h * (0.47 + 0.1 * p.noise(31, t)), reach * 0.82, p.noise(t, 30) > 0.5 ? blue : pink, 0.052);
    }

    function drawRibbons(ctx) {
      const w = p.width;
      const h = p.height;
      const t = frame * 0.00075;
      const mobile = w < 700;
      ctx.save();
      ctx.globalCompositeOperation = 'source-over';
      ctx.filter = mobile ? 'blur(12px)' : 'blur(19px)';

      for (let ribbon = 0; ribbon < 8; ribbon++) {
        const color = ribbon % 2 === 0 ? blue : pink;
        const phase = ribbon * 11.37;
        const baseY = h * (-0.02 + ribbon * 0.15);
        const width = h * (0.055 + (ribbon % 3) * 0.026);
        const points = [];
        ctx.beginPath();
        for (let point = 0; point <= 24; point++) {
          const progress = point / 24;
          const noise = p.noise(progress * 1.55 + phase, t + phase);
          const detail = p.noise(progress * 4.1 + phase, t * 1.7 + phase + 30);
          let x = -w * 0.08 + progress * w * 1.16 + (noise - 0.5) * w * 0.12;
          let y = baseY + progress * h * ((ribbon % 2 === 0) ? 0.2 : -0.16) + (noise - 0.5) * h * 0.49 + (detail - 0.5) * h * 0.13;

          const eddyX = w * (0.5 + 0.13 * Math.sin(t * 0.8 + phase));
          const eddyY = h * (0.5 + 0.16 * Math.cos(t * 0.65 + phase));
          const dx = x - eddyX;
          const dy = y - eddyY;
          const eddyStrength = Math.exp(-(dx * dx + dy * dy) / (Math.min(w, h) ** 2 * 0.12)) * 0.42;
          x += (-dy) * eddyStrength;
          y += dx * eddyStrength;

          if (pointer.active) {
            const pointerDx = x - pointer.x;
            const pointerDy = y - pointer.y;
            const distance = Math.sqrt(pointerDx * pointerDx + pointerDy * pointerDy);
            const radius = Math.min(w, h) * 0.36;
            if (distance < radius) {
              const force = Math.sin(distance / radius * Math.PI) * pointer.strength * 0.1;
              x += -pointerDy * force;
              y += pointerDx * force;
            }
          }
          points.push({ x, y });
        }
        ctx.moveTo(points[0].x, points[0].y);
        for (let point = 1; point < points.length - 1; point++) {
          const midpointX = (points[point].x + points[point + 1].x) * 0.5;
          const midpointY = (points[point].y + points[point + 1].y) * 0.5;
          ctx.quadraticCurveTo(points[point].x, points[point].y, midpointX, midpointY);
        }
        ctx.lineTo(points[points.length - 1].x, points[points.length - 1].y);
        ctx.strokeStyle = colorWithAlpha(color, 0.105 + (ribbon % 3) * 0.014);
        ctx.lineWidth = width;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.stroke();

        ctx.filter = 'none';
        ctx.strokeStyle = colorWithAlpha(color, 0.055);
        ctx.lineWidth = width * 0.28;
        ctx.stroke();
        ctx.filter = mobile ? 'blur(12px)' : 'blur(19px)';
      }

      ctx.restore();
    }

    function updateParticles(ctx) {
      const w = p.width;
      const h = p.height;
      for (const particle of particles) {
        const angle = p.noise(particle.x * 0.0018, particle.y * 0.0018, frame * 0.0015 + particle.seed) * Math.PI * 4;
        let vx = Math.cos(angle) * particle.speed;
        let vy = Math.sin(angle) * particle.speed;

        if (pointer.active) {
          const dx = particle.x - pointer.x;
          const dy = particle.y - pointer.y;
          const distanceSq = dx * dx + dy * dy;
          const radius = Math.min(w, h) * 0.28;
          if (distanceSq < radius * radius && distanceSq > 1) {
            const force = (1 - Math.sqrt(distanceSq) / radius) * pointer.strength * 0.9;
            vx += (-dy / Math.sqrt(distanceSq)) * force;
            vy += (dx / Math.sqrt(distanceSq)) * force;
          }
        }

        particle.x = (particle.x + vx + w) % w;
        particle.y = (particle.y + vy + h) % h;
        ctx.beginPath();
        ctx.arc(particle.x, particle.y, particle.size * 0.8, 0, Math.PI * 2);
        ctx.fillStyle = colorWithAlpha(particle.tint, 0.22 + particle.size * 0.035);
        ctx.fill();
      }
    }

    function render() {
      const ctx = p.drawingContext;
      ctx.clearRect(0, 0, p.width, p.height);
      drawFields(ctx);
      drawRibbons(ctx);
      ctx.save();
      ctx.filter = 'none';
      updateParticles(ctx);
      ctx.restore();
      pointer.strength *= 0.985;
      frame += 1;
    }

    function setPointer(event) {
      pointer.x = event.clientX;
      pointer.y = event.clientY;
      pointer.active = true;
      pointer.strength = Math.min(1, pointer.strength + 0.16);
    }

    p.setup = function () {
      p.pixelDensity(1);
      const canvas = p.createCanvas(window.innerWidth, window.innerHeight);
      canvas.id('fluid-background');
      resizeParticles();
      p.frameRate(reducedMotion.matches ? 1 : 35);
      if (reducedMotion.matches) {
        render();
        p.noLoop();
      }
    };

    p.draw = render;
    p.windowResized = function () {
      p.resizeCanvas(window.innerWidth, window.innerHeight);
      resizeParticles();
      if (reducedMotion.matches) render();
    };

    window.addEventListener('pointermove', setPointer, { passive: true });
    window.addEventListener('pointerleave', function () { pointer.active = false; });
    document.addEventListener('visibilitychange', function () {
      if (document.hidden || reducedMotion.matches) p.noLoop();
      else p.loop();
    });
    reducedMotion.addEventListener('change', function (event) {
      p.frameRate(event.matches ? 1 : 35);
      if (event.matches) {
        render();
        p.noLoop();
      } else {
        p.loop();
      }
    });
  });
}());
