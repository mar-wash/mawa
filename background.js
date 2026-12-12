(function () {
  if (typeof p5 === 'undefined') return;

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const blue = [85, 205, 252];
  const pink = [247, 168, 184];

  new p5(function (p) {
    let particles = [];
    let pointer = { x: -1000, y: -1000, active: false, strength: 0 };
    let frame = 0;
    let particleCount = 8000;

    function colorWithAlpha(color, alpha) {
      return `rgba(${color[0]},${color[1]},${color[2]},${alpha})`;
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
      drawField(ctx, w * (0.17 + 0.065 * p.noise(t, 4)) - shiftX, h * (0.28 + 0.08 * p.noise(8, t)), reach, blue, 0.105);
      drawField(ctx, w * (0.78 + 0.06 * p.noise(t, 12)) + shiftX, h * (0.66 + 0.09 * p.noise(18, t)), reach * 0.92, pink, 0.11);
      drawField(ctx, w * (0.54 + 0.13 * p.noise(t, 24)) + shiftX * 0.45, h * (0.47 + 0.1 * p.noise(31, t)), reach * 0.82, p.noise(t, 30) > 0.5 ? blue : pink, 0.052);
    }

    function resetParticle(particle, randomPosition) {
      particle.x = randomPosition ? p.random(p.width) : (particle.x + p.width) % p.width;
      particle.y = randomPosition ? p.random(p.height) : (particle.y + p.height) % p.height;
      particle.seed = p.random(1000);
      particle.size = p.random(0.65, 1.75);
      particle.speed = p.random(0.75, 1.25);
      particle.along = p.random();
      particle.across = p.random(-1, 1);
      particle.band = Math.floor(p.random(4));
      particle.tint = p.random() < 0.52 ? blue : pink;
    }

    function resizeParticles() {
      const mobile = window.innerWidth < 700;
      particleCount = Math.round(p.constrain((p.width * p.height) / (mobile ? 240 : 200), mobile ? 1500 : 4000, mobile ? 3500 : 10000));
      while (particles.length < particleCount) {
        const particle = {};
        resetParticle(particle, true);
        particles.push(particle);
      }
      particles.length = particleCount;
    }

    function updateParticles(ctx) {
      const w = p.width;
      const h = p.height;
      const time = frame * 0.014;
      const pointerRadius = Math.min(w, h) * 0.34;
      const batches = Array.from({ length: 6 }, () => []);
      for (const particle of particles) {
        const progress = (particle.along + frame * particle.speed * 0.000045) % 1;
        const phase = particle.band * 1.55 + particle.seed * 0.025;
        const across = particle.across;
        const centerY = h * (0.08 + particle.band * 0.28);
        const primaryAngle = progress * Math.PI * 2.1 - time + phase;
        const secondaryAngle = progress * Math.PI * 4.3 + time * 0.62 + phase * 1.4;
        const centerX = progress * w + Math.sin(progress * Math.PI * 2.15 - time * 0.7 + phase) * w * 0.09;
        const ribbonY = centerY
          + Math.sin(primaryAngle) * h * 0.19
          + Math.sin(secondaryAngle) * h * 0.045;
        const slopeX = w + Math.cos(progress * Math.PI * 2.15 - time * 0.7 + phase) * w * 0.09 * Math.PI * 2.15;
        const slopeY = Math.cos(primaryAngle) * h * 0.19 * Math.PI * 2.1
          + Math.cos(secondaryAngle) * h * 0.045 * Math.PI * 4.3;
        const slopeLength = Math.sqrt(slopeX * slopeX + slopeY * slopeY) || 1;
        const ribbonWidth = h * (0.09 + 0.045 * (0.5 + 0.5 * Math.sin(primaryAngle * 0.7)));
        let x = centerX - (slopeY / slopeLength) * across * ribbonWidth;
        let y = ribbonY + (slopeX / slopeLength) * across * ribbonWidth;
        x += Math.cos(time * 0.8 + particle.seed) * w * 0.003;
        y += Math.sin(time + particle.seed * 1.3) * h * 0.004;

        if (pointer.active) {
          const dx = x - pointer.x;
          const dy = y - pointer.y;
          const distance = Math.sqrt(dx * dx + dy * dy);
          if (distance < pointerRadius) {
            const influence = Math.sin((1 - distance / pointerRadius) * Math.PI * 0.5) * pointer.strength;
            const swirl = influence * 0.22;
            x += -dy * swirl;
            y += dx * swirl;
          }
        }

        particle.x = x;
        particle.y = y;
        const density = 1 - Math.abs(across);
        const opacityLevel = density > 0.66 ? 2 : density > 0.33 ? 1 : 0;
        const tintLevel = particle.tint === blue ? 0 : 3;
        batches[tintLevel + opacityLevel].push(particle);
      }

      const opacity = [0.34, 0.52, 0.7];
      for (let batch = 0; batch < batches.length; batch++) {
        const dots = batches[batch];
        const tint = batch < 3 ? blue : pink;
        ctx.beginPath();
        for (const particle of dots) {
          ctx.moveTo(particle.x + particle.size, particle.y);
          ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
        }
        ctx.fillStyle = colorWithAlpha(tint, opacity[batch % 3]);
        ctx.fill();
      }
    }

    function render() {
      const ctx = p.drawingContext;
      ctx.clearRect(0, 0, p.width, p.height);
      drawFields(ctx);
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
