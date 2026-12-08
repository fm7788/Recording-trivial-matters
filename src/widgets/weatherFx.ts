// 全屏天气特效层：雨/雪/夜晚，由天气组件调用 weatherFx.set(code, sunset)
// 平时对画布性能无影响（无特效时 rAF 停止）

class WeatherFx {
  private canvas: HTMLCanvasElement | null = null;
  private ctx: CanvasRenderingContext2D | null = null;
  private particles: any[] = [];
  private raf = 0;
  private mode: 'rain' | 'snow' | 'night' | 'none' = 'none';

  set(code: number, localHour: number | null) {
    // Open-Meteo weathercode: 雨系 51-67, 80-82, 95-99；雪系 71-77, 85-86
    let next: 'rain' | 'snow' | 'night' | 'none' = 'none';
    if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82) || code >= 95) next = 'rain';
    else if ((code >= 71 && code <= 77) || code === 85 || code === 86) next = 'snow';
    if (next === 'none' && localHour !== null && (localHour >= 19 || localHour < 6)) next = 'night';
    this.start(next);
  }

  clear() { this.start('none'); }

  private start(next: 'rain' | 'snow' | 'night' | 'none') {
    if (next === this.mode) return;
    this.mode = next;
    if (next === 'none') {
      cancelAnimationFrame(this.raf);
      if (this.canvas) this.canvas.remove();
      this.canvas = null;
      return;
    }
    this.canvas = document.createElement('canvas');
    this.canvas.id = 'weather-fx';
    Object.assign(this.canvas.style, {
      position: 'fixed', inset: '0', width: '100%', height: '100%',
      pointerEvents: 'none', zIndex: '5',
    });
    document.body.appendChild(this.canvas);
    this.ctx = this.canvas.getContext('2d')!;
    this.resize();
    window.addEventListener('resize', this.resize);
    this.particles = [];
    const count = next === 'rain' ? 140 : next === 'snow' ? 90 : 0;
    for (let i = 0; i < count; i++) this.particles.push(this.spawn());
    cancelAnimationFrame(this.raf);
    const loop = () => {
      this.draw();
      this.raf = requestAnimationFrame(loop);
    };
    this.raf = requestAnimationFrame(loop);
    // 夜晚模式：一次性覆盖暗色层
    if (next === 'night') this.draw();
  }

  private resize = () => {
    if (!this.canvas) return;
    this.canvas.width = window.innerWidth;
    this.canvas.height = window.innerHeight;
  };

  private spawn() {
    if (this.mode === 'rain') {
      return { x: Math.random() * window.innerWidth, y: Math.random() * window.innerHeight,
        len: 12 + Math.random() * 18, speed: 9 + Math.random() * 7, drift: 1 + Math.random() * 1.5 };
    }
    return { x: Math.random() * window.innerWidth, y: Math.random() * window.innerHeight,
      r: 1.5 + Math.random() * 2.5, speed: 0.5 + Math.random() * 1.2,
      drift: Math.random() * 1.2 - 0.6, phase: Math.random() * Math.PI * 2 };
  }

  private draw() {
    const ctx = this.ctx!;
    const W = this.canvas!.width, H = this.canvas!.height;
    ctx.clearRect(0, 0, W, H);
    if (this.mode === 'night') {
      const g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, 'rgba(15, 23, 42, .38)');
      g.addColorStop(1, 'rgba(30, 41, 89, .30)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
      // 星星
      if (this.particles.length === 0) {
        for (let i = 0; i < 80; i++) this.particles.push({
          x: Math.random() * W, y: Math.random() * H * 0.65,
          r: 0.6 + Math.random() * 1.1, tw: Math.random() * Math.PI * 2 });
      }
      const t = Date.now() / 1000;
      for (const s of this.particles) {
        const a = 0.35 + 0.45 * Math.abs(Math.sin(t * 1.2 + s.tw));
        ctx.globalAlpha = a;
        ctx.fillStyle = '#fff';
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      return;
    }
    for (const p of this.particles) {
      if (this.mode === 'rain') {
        ctx.strokeStyle = 'rgba(100, 150, 220, .45)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x + p.drift * 2, p.y + p.len);
        ctx.stroke();
        p.y += p.speed; p.x += p.drift;
        if (p.y > H) { Object.assign(p, this.spawn()); p.y = -p.len; }
      } else {
        ctx.fillStyle = 'rgba(255, 255, 255, .8)';
        ctx.beginPath();
        ctx.arc(p.x + Math.sin((p.y + p.phase * 100) / 40) * 8, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
        p.y += p.speed; p.phase += 0.01;
        if (p.y > H) { Object.assign(p, this.spawn()); p.y = -p.r; }
      }
    }
  }
}

export const weatherFx = new WeatherFx();
