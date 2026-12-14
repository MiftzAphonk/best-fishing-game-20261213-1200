// Tiny particle pool: splashes, sparkles, bubbles, ledger motes, confetti.
export class Particles {
  constructor() { this.list = []; }
  spawn(x, y, opts = {}) {
    const { n = 12, color = '#ffffff', speed = 160, gravity = 420, life = 0.7, size = 3, spread = Math.PI * 2, dir = -Math.PI / 2 } = opts;
    for (let i = 0; i < n; i++) {
      const a = dir + (Math.random() - 0.5) * spread;
      const v = speed * (0.35 + Math.random() * 0.85);
      this.list.push({
        x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v,
        life: life * (0.5 + Math.random() * 0.8), maxLife: life,
        color: Array.isArray(color) ? color[i % color.length] : color,
        size: size * (0.5 + Math.random()), gravity,
      });
    }
    if (this.list.length > 900) this.list.splice(0, this.list.length - 900);
  }
  splash(x, y, big = false) {
    this.spawn(x, y, { n: big ? 46 : 22, color: ['#eaf7ff', '#bfe6ff', '#ffffff'], speed: big ? 300 : 200, gravity: 640, life: 0.75, size: 3.4, spread: 1.5 });
    this.spawn(x, y, { n: 8, color: '#9fd4ef', speed: 70, gravity: 60, life: 1.1, size: 5, spread: Math.PI });
  }
  sparkle(x, y, color = '#ffd24d') {
    this.spawn(x, y, { n: 26, color: [color, '#ffffff', '#ffe9a8'], speed: 190, gravity: -60, life: 0.9, size: 3 });
  }
  bubbles(x, y) {
    this.spawn(x, y, { n: 3, color: 'rgba(220,245,255,0.85)', speed: 26, gravity: -130, life: 1.3, size: 2.6, dir: -Math.PI / 2, spread: 0.8 });
  }
  confetti(x, y) {
    this.spawn(x, y, { n: 70, color: ['#ffd24d', '#7fd8a8', '#6ab8f0', '#f08ab8', '#ffffff'], speed: 340, gravity: 380, life: 1.5, size: 4, spread: 2.2 });
  }
  update(dt) {
    for (const p of this.list) {
      p.life -= dt; p.vy += p.gravity * dt; p.x += p.vx * dt; p.y += p.vy * dt;
    }
    this.list = this.list.filter((p) => p.life > 0);
  }
  draw(ctx) {
    for (const p of this.list) {
      ctx.globalAlpha = Math.max(0, Math.min(1, p.life / p.maxLife));
      ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
}
