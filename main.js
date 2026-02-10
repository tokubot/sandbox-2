(() => {
  const canvas = document.getElementById('canvas');
  const ctx = canvas.getContext('2d');

  let width, height, particles, mouse, dpr;

  const CONFIG = {
    particleCount: 800,
    baseSpeed: 0.15,
    mouseRadius: 180,
    mouseForce: 0.08,
    connectionDist: 120,
    colors: [
      [100, 140, 255],  // blue
      [160, 100, 255],  // purple
      [80, 200, 255],   // cyan
      [255, 100, 180],  // pink
      [255, 180, 80],   // amber
    ],
    trailAlpha: 0.06,
    pulseSpeed: 0.002,
  };

  mouse = { x: -1000, y: -1000, active: false };

  function resize() {
    dpr = window.devicePixelRatio || 1;
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    canvas.style.width = width + 'px';
    canvas.style.height = height + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  class Particle {
    constructor() {
      this.reset();
    }

    reset() {
      // Spawn in a disc shape from center
      const angle = Math.random() * Math.PI * 2;
      const radius = Math.random() * Math.min(width, height) * 0.45;
      this.x = width / 2 + Math.cos(angle) * radius;
      this.y = height / 2 + Math.sin(angle) * radius;

      // Orbital velocity (tangent to center)
      const speed = CONFIG.baseSpeed * (0.5 + Math.random());
      this.vx = -Math.sin(angle) * speed + (Math.random() - 0.5) * 0.3;
      this.vy = Math.cos(angle) * speed + (Math.random() - 0.5) * 0.3;

      this.baseSize = 1 + Math.random() * 2.5;
      this.size = this.baseSize;
      this.color = CONFIG.colors[Math.floor(Math.random() * CONFIG.colors.length)];
      this.alpha = 0.3 + Math.random() * 0.7;
      this.phase = Math.random() * Math.PI * 2;
      this.life = 1;
    }

    update(time) {
      // Gentle orbital pull toward center
      const dx = width / 2 - this.x;
      const dy = height / 2 - this.y;
      const distCenter = Math.sqrt(dx * dx + dy * dy);
      if (distCenter > 1) {
        this.vx += dx / distCenter * 0.003;
        this.vy += dy / distCenter * 0.003;
      }

      // Mouse interaction
      if (mouse.active) {
        const mx = this.x - mouse.x;
        const my = this.y - mouse.y;
        const mDist = Math.sqrt(mx * mx + my * my);
        if (mDist < CONFIG.mouseRadius && mDist > 1) {
          const force = (1 - mDist / CONFIG.mouseRadius) * CONFIG.mouseForce;
          // Swirl effect (tangent + repel)
          this.vx += (-my / mDist * force * 0.6) + (mx / mDist * force * 0.4);
          this.vy += (mx / mDist * force * 0.6) + (my / mDist * force * 0.4);
        }
      }

      // Damping
      this.vx *= 0.998;
      this.vy *= 0.998;

      this.x += this.vx;
      this.y += this.vy;

      // Pulse size
      this.size = this.baseSize * (0.8 + 0.4 * Math.sin(time * CONFIG.pulseSpeed + this.phase));

      // Wrap edges with margin
      const margin = 50;
      if (this.x < -margin) this.x = width + margin;
      if (this.x > width + margin) this.x = -margin;
      if (this.y < -margin) this.y = height + margin;
      if (this.y > height + margin) this.y = -margin;
    }

    draw() {
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${this.color[0]}, ${this.color[1]}, ${this.color[2]}, ${this.alpha})`;
      ctx.fill();

      // Glow
      if (this.size > 1.5) {
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size * 3, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${this.color[0]}, ${this.color[1]}, ${this.color[2]}, ${this.alpha * 0.08})`;
        ctx.fill();
      }
    }
  }

  function drawConnections() {
    const maxDist = CONFIG.connectionDist;
    const maxDistSq = maxDist * maxDist;

    for (let i = 0; i < particles.length; i++) {
      const a = particles[i];
      for (let j = i + 1; j < particles.length; j++) {
        const b = particles[j];
        const dx = a.x - b.x;
        const dy = a.y - b.y;
        const distSq = dx * dx + dy * dy;

        if (distSq < maxDistSq) {
          const dist = Math.sqrt(distSq);
          const alpha = (1 - dist / maxDist) * 0.15;
          const r = (a.color[0] + b.color[0]) >> 1;
          const g = (a.color[1] + b.color[1]) >> 1;
          const bl = (a.color[2] + b.color[2]) >> 1;

          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.strokeStyle = `rgba(${r}, ${g}, ${bl}, ${alpha})`;
          ctx.lineWidth = 0.5;
          ctx.stroke();
        }
      }
    }
  }

  function init() {
    resize();
    particles = [];
    for (let i = 0; i < CONFIG.particleCount; i++) {
      particles.push(new Particle());
    }
  }

  let time = 0;
  function animate() {
    // Trail effect
    ctx.fillStyle = `rgba(0, 0, 0, ${CONFIG.trailAlpha})`;
    ctx.fillRect(0, 0, width, height);

    time++;

    for (const p of particles) {
      p.update(time);
      p.draw();
    }

    drawConnections();

    requestAnimationFrame(animate);
  }

  // Events
  window.addEventListener('resize', () => {
    resize();
  });

  window.addEventListener('mousemove', (e) => {
    mouse.x = e.clientX;
    mouse.y = e.clientY;
    mouse.active = true;
  });

  window.addEventListener('mouseleave', () => {
    mouse.active = false;
  });

  window.addEventListener('touchmove', (e) => {
    e.preventDefault();
    mouse.x = e.touches[0].clientX;
    mouse.y = e.touches[0].clientY;
    mouse.active = true;
  }, { passive: false });

  window.addEventListener('touchend', () => {
    mouse.active = false;
  });

  init();
  animate();
})();
