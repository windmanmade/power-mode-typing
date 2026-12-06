(function initPowerModeParticles(global) {
  'use strict';

  const ns = (global.__PowerModeExt = global.__PowerModeExt || {});

  const MAX_PARTICLES = 800;

  const VOLCANO_COLORS = [
    '#FF3B5C',
    '#FF5E7E',
    '#FF6B00',
    '#FF9E00',
    '#FFD166',
    '#FF2A54',
    '#F472B6',
    '#FFF1A8',
  ];

  function randomRange(min, max) {
    return min + Math.random() * (max - min);
  }

  function pickColor(theme, combo, aps) {
    if (theme === 'rainbow') {
      const hue = (combo * 13 + randomRange(-22, 22) + 360) % 360;
      return `hsl(${Math.round(hue)}, 92%, 62%)`;
    }

    const palettes = ns.defaults.PARTICLE_PALETTES;
    const base = palettes.haruki;
    const vibrant = palettes.harukiVibrant;
    const safeAps = Number.isFinite(aps) ? aps : 0;

    if (safeAps >= 3.0 && vibrant && vibrant.length > 0) {
      // Smoothly increase vibrant red/pink/purple/yellow/gold ratio from 60% at 3 APS up to 85% at 6+ APS
      const vibrantRatio = Math.min(0.85, 0.6 + ((safeAps - 3.0) / 3.0) * 0.25);
      if (Math.random() < vibrantRatio) {
        return vibrant[Math.floor(Math.random() * vibrant.length)];
      }
    }

    return base[Math.floor(Math.random() * base.length)];
  }

  /**
   * Compute APS-driven burst dynamics:
   * - aps <= 1.0 : sparse, gentle 2-3 small hearts
   * - 1.0 < aps < 5.0 : smooth quadratic ramp
   * - aps >= 5.0 : abundant overdrive burst of hearts, streaks & stars
   */
  function computeApsProfile(aps, baseCount, baseSize, isCommit) {
    const safeAps = Number.isFinite(aps) ? Math.max(0, aps) : 1;
    let count;
    let sizeScale;
    let speedScale;
    let sparkChance;
    let starChance;

    if (safeAps <= 1.0) {
      count = Math.max(2, Math.min(4, Math.round(baseCount * 0.2)));
      sizeScale = 0.65;
      speedScale = 0.62;
      sparkChance = 0.06;
      starChance = 0;
    } else if (safeAps < 5.0) {
      const t = (safeAps - 1.0) / 4.0;
      const eased = Math.pow(t, 1.3);
      const lowCount = Math.max(3, Math.round(baseCount * 0.27));
      const highCount = Math.round(baseCount * 1.25);
      count = Math.round(lowCount + (highCount - lowCount) * eased);
      sizeScale = 0.72 + 0.36 * eased;
      speedScale = 0.7 + 0.45 * eased;
      sparkChance = 0.1 + 0.2 * eased;
      starChance = t > 0.7 ? 0.05 : 0;
    } else {
      const overdrive = Math.min(1.0, (safeAps - 5.0) / 5.0);
      count = Math.round(baseCount * (1.35 + overdrive * 1.05));
      sizeScale = 1.08 + overdrive * 0.22;
      speedScale = 1.18 + overdrive * 0.3;
      sparkChance = 0.3 + overdrive * 0.12;
      starChance = 0.08 + overdrive * 0.07;
    }

    if (isCommit) {
      count += safeAps <= 1.0 ? 2 : 5;
      starChance = Math.max(starChance, 0.12);
    }

    return {
      count: Math.max(2, Math.min(44, count)),
      size: Math.max(2.0, baseSize * sizeScale),
      speedScale,
      sparkChance,
      starChance,
    };
  }

  class ParticleSystem {
    constructor(shadowRoot) {
      this.shadowRoot = shadowRoot;
      this.canvas = document.createElement('canvas');
      this.canvas.setAttribute('aria-hidden', 'true');
      this.canvas.style.cssText =
        'position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:2147483646;';
      this.shadowRoot.appendChild(this.canvas);

      this.ctx = this.canvas.getContext('2d', { alpha: true });
      this.particles = [];
      this.rafId = 0;
      this.lastFrameTime = 0;
      this.dpr = 1;
      this.width = 0;
      this.height = 0;

      this._onResize = this.resize.bind(this);
      this._tick = this.tick.bind(this);

      this.resize();
      window.addEventListener('resize', this._onResize, { passive: true });
    }

    resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
      const w = window.innerWidth;
      const h = window.innerHeight;
      if (w === this.width && h === this.height && dpr === this.dpr) return;

      this.dpr = dpr;
      this.width = w;
      this.height = h;
      this.canvas.width = Math.max(1, Math.floor(w * dpr));
      this.canvas.height = Math.max(1, Math.floor(h * dpr));
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    _ensureRunning() {
      if (this.particles.length > MAX_PARTICLES) {
        this.particles.splice(0, this.particles.length - MAX_PARTICLES);
      }
      if (!this.rafId && this.particles.length > 0) {
        this.lastFrameTime = performance.now();
        this.rafId = window.requestAnimationFrame(this._tick);
      }
    }

    spawn(x, y, options) {
      if (!Number.isFinite(x) || !Number.isFinite(y)) return;
      this.resize();

      const baseCount = options.count || 4;
      const baseSize = options.size || 3.5;
      const theme = options.theme || 'haruki';
      const combo = options.combo || 1;
      const aps = options.aps !== undefined ? options.aps : 2.5;
      const isCommit = Boolean(options.isCommit);

      const prof = computeApsProfile(aps, baseCount, baseSize, isCommit);

      for (let i = 0; i < prof.count; i++) {
        const isStar = Math.random() < prof.starChance;
        const isSpark = !isStar && Math.random() < prof.sparkChance;
        const spread = prof.speedScale * (isSpark ? 1.3 : 1.0);
        const vx = randomRange(-3.1, 3.1) * spread;
        const vy = randomRange(-6.0, -1.2) * spread;
        const radius = isSpark
          ? randomRange(prof.size * 0.45, prof.size * 0.8)
          : randomRange(prof.size * 0.85, prof.size * 1.45);

        this.particles.push({
          x: x + randomRange(-2, 2),
          y: y + randomRange(-3, 3),
          vx,
          vy,
          gravity: isSpark ? 0.16 : 0.2,
          drag: isSpark ? 0.988 : 0.984,
          radius,
          rotation: randomRange(-0.55, 0.55),
          vRot: randomRange(-0.07, 0.07),
          alpha: 1,
          decay: randomRange(0.015, 0.03),
          color: pickColor(theme, combo, aps),
          shape: isStar ? 'star' : isSpark ? 'spark' : 'heart',
        });
      }

      this._ensureRunning();
      return prof.count;
    }

    /**
     * Volcanic fountain burst erupting hearts, molten sparks & finale stars
     * upward from the Combo HUD crater.
     */
    spawnVolcanoBurst(x, y, options) {
      if (!Number.isFinite(x) || !Number.isFinite(y)) return;
      this.resize();

      const opts = options || {};
      const power = Math.max(1, Math.min(5, opts.power || 1));
      const isFinale = Boolean(opts.isFinale);
      const count = isFinale ? 30 : Math.min(20, Math.round(5 + power * 3));
      const headroom = Math.max(40, y - 16);
      const vyScale = Math.max(0.45, Math.min(1.18, headroom / 170));
      const biasX = x > this.width - 130 ? -0.9 : x < 130 ? 0.9 : 0;

      for (let i = 0; i < count; i++) {
        const useThemeColor = opts.theme && Math.random() < 0.34;
        const color = useThemeColor
          ? pickColor(opts.theme, (opts.combo || 20) + i, 6)
          : VOLCANO_COLORS[Math.floor(Math.random() * VOLCANO_COLORS.length)];

        const isStar = isFinale && i % 6 === 0;
        const isSpark = !isStar && Math.random() < (isFinale ? 0.32 : 0.28);
        const shape = isStar ? 'star' : isSpark ? 'spark' : 'heart';

        // Focused upward volcano plume that fans gracefully outward near apex
        const vx = randomRange(-2.7, 2.7) * (isFinale ? 1.7 : 1.15) + biasX;
        const vy = randomRange(-8.8, -4.0) * vyScale * (isFinale ? 1.15 : 1.0);
        const radius = isSpark
          ? randomRange(1.8, 3.2)
          : randomRange(3.6, isFinale ? 7.2 : 6.0);

        this.particles.push({
          x: x + randomRange(-8, 8),
          y: y + randomRange(-2, 2),
          vx,
          vy,
          gravity: 0.22,
          drag: 0.989,
          radius,
          rotation: randomRange(-0.6, 0.6),
          vRot: randomRange(-0.08, 0.08),
          alpha: 1,
          decay: randomRange(0.011, 0.021),
          color,
          shape,
        });
      }

      this._ensureRunning();
    }

    tick(now) {
      const elapsed = now - this.lastFrameTime;
      this.lastFrameTime = now;
      // Delta normalized to 60fps so 120Hz ProMotion and 60Hz displays feel identical
      const dt = Math.max(0.2, Math.min(2.5, elapsed / 16.6667));

      const ctx = this.ctx;
      ctx.clearRect(0, 0, this.width, this.height);

      let writeIdx = 0;
      const list = this.particles;

      for (let i = 0; i < list.length; i++) {
        const p = list[i];

        const dragPow = Math.pow(p.drag, dt);
        p.vx *= dragPow;
        p.vy = p.vy * dragPow + p.gravity * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.rotation += p.vRot * dt;
        p.alpha -= p.decay * dt;
        p.radius *= Math.pow(0.994, dt);

        if (
          p.alpha <= 0.02 ||
          p.radius <= 0.4 ||
          p.y > this.height + 50 ||
          p.x < -50 ||
          p.x > this.width + 50
        ) {
          continue;
        }

        ctx.globalAlpha = Math.max(0, Math.min(1, p.alpha));

        if (p.shape === 'star') {
          this._drawFourPointStar(ctx, p.x, p.y, p.radius * 1.9, p.color);
        } else if (p.shape === 'spark') {
          ctx.strokeStyle = p.color;
          ctx.lineWidth = Math.max(1.2, p.radius * 0.95);
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(p.x - p.vx * 2.2, p.y - p.vy * 2.2);
          ctx.stroke();
        } else {
          this._drawHeart(ctx, p.x, p.y, p.radius * 1.35, p.color, p.rotation, p.alpha);
        }

        list[writeIdx++] = p;
      }

      list.length = writeIdx;
      ctx.globalAlpha = 1;

      if (list.length > 0) {
        this.rafId = window.requestAnimationFrame(this._tick);
      } else {
        this.rafId = 0;
      }
    }

    _drawHeart(ctx, x, y, size, color, rotation, alpha) {
      ctx.save();
      ctx.translate(x, y);
      if (rotation) ctx.rotate(rotation);
      const s = size;

      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(0, s * 0.85);
      ctx.bezierCurveTo(-s * 1.18, s * 0.14, -s * 1.18, -s * 0.88, 0, -s * 0.28);
      ctx.bezierCurveTo(s * 1.18, -s * 0.88, s * 1.18, s * 0.14, 0, s * 0.85);
      ctx.closePath();
      ctx.fill();

      // Subtle crisp glossy highlight on larger hearts
      if (s > 4.2 && alpha > 0.4) {
        ctx.globalAlpha = alpha * 0.45;
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.ellipse(-s * 0.34, -s * 0.24, s * 0.17, s * 0.11, -0.55, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    _drawFourPointStar(ctx, x, y, r, color) {
      ctx.fillStyle = color;
      ctx.beginPath();
      const inner = r * 0.32;
      for (let i = 0; i < 8; i++) {
        const angle = (i * Math.PI) / 4;
        const rad = i % 2 === 0 ? r : inner;
        const px = x + Math.cos(angle) * rad;
        const py = y + Math.sin(angle) * rad;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
    }

    clear() {
      this.particles.length = 0;
      if (this.rafId) {
        window.cancelAnimationFrame(this.rafId);
        this.rafId = 0;
      }
      this.ctx.clearRect(0, 0, this.width, this.height);
    }

    destroy() {
      this.clear();
      window.removeEventListener('resize', this._onResize);
      if (this.canvas.parentNode) {
        this.canvas.parentNode.removeChild(this.canvas);
      }
    }
  }

  ns.ParticleSystem = ParticleSystem;
  ns.computeApsProfile = computeApsProfile;
})(globalThis);
