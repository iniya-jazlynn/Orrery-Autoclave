import { COLORS, withAlpha } from '../utils/colors.js';

/**
 * Renders foreground visual feedback effects: acoustic sound waves,
 * autoclave steam puffs, alignment lock pulses, and completion bursts.
 */
export class EffectsRenderer {
  constructor() {
    this.soundWaves = [];
    this.particles = [];
    this.lockRings = [];
    this.steamCooldown = 0;
  }

  reset() {
    this.soundWaves.length = 0;
    this.particles.length = 0;
    this.lockRings.length = 0;
    this.steamCooldown = 0;
  }

  spawnSoundWave(x, y, strength = 0.6) {
    if (this.soundWaves.length >= 16) {
      this.soundWaves.shift();
    }
    this.soundWaves.push({
      x,
      y,
      radius: 26,
      maxRadius: 150 + strength * 230,
      speed: 170 + strength * 90,
      alpha: 0.45 + strength * 0.3,
      color: strength > 0.68 ? COLORS.danger : strength > 0.4 ? COLORS.warn : COLORS.brassBright,
    });
  }

  spawnAlignmentPulse(x, y) {
    if (this.lockRings.length >= 10) {
      this.lockRings.shift();
    }
    this.lockRings.push({
      x,
      y,
      radius: 10,
      maxRadius: 48,
      alpha: 0.85,
      color: COLORS.safe,
    });
  }

  spawnSteamBurst(x, y, count = 8, color = COLORS.celestial) {
    for (let i = 0; i < count; i += 1) {
      if (this.particles.length >= 80) {
        this.particles.shift();
      }
      const angle = -Math.PI / 2 + (Math.random() - 0.5) * 1.9;
      const speed = 18 + Math.random() * 34;
      this.particles.push({
        x: x + (Math.random() - 0.5) * 14,
        y: y + (Math.random() - 0.5) * 10,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 10,
        radius: 3 + Math.random() * 4,
        life: 0.55 + Math.random() * 0.45,
        maxLife: 1.0,
        color,
      });
    }
  }

  update(dt, activeSterilizingChambers = []) {
    // Periodic gentle steam vapor from actively sterilizing chambers
    if (activeSterilizingChambers.length > 0) {
      this.steamCooldown -= dt;
      if (this.steamCooldown <= 0) {
        this.steamCooldown = 0.28;
        for (const chamber of activeSterilizingChambers) {
          this.spawnSteamBurst(chamber.x, chamber.y - 12, 2, COLORS.celestial);
        }
      }
    }

    for (let i = this.soundWaves.length - 1; i >= 0; i -= 1) {
      const wave = this.soundWaves[i];
      wave.radius += wave.speed * dt;
      const progress = wave.radius / wave.maxRadius;
      wave.currentAlpha = wave.alpha * (1 - progress);
      if (wave.radius >= wave.maxRadius) {
        this.soundWaves.splice(i, 1);
      }
    }

    for (let i = this.lockRings.length - 1; i >= 0; i -= 1) {
      const ring = this.lockRings[i];
      ring.radius += 110 * dt;
      ring.alpha = Math.max(0, ring.alpha - 2.1 * dt);
      if (ring.radius >= ring.maxRadius || ring.alpha <= 0) {
        this.lockRings.splice(i, 1);
      }
    }

    for (let i = this.particles.length - 1; i >= 0; i -= 1) {
      const p = this.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.radius += 5.5 * dt;
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
      }
    }
  }

  render(ctx) {
    ctx.save();

    // Expanding acoustic ripples
    for (const wave of this.soundWaves) {
      const a = Math.max(0, wave.currentAlpha ?? wave.alpha);
      ctx.strokeStyle = withAlpha(wave.color, a);
      ctx.lineWidth = 2;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.arc(wave.x, wave.y, wave.radius, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.setLineDash([]);

    // Alignment lock pulse rings
    for (const ring of this.lockRings) {
      ctx.strokeStyle = withAlpha(ring.color, ring.alpha);
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(ring.x, ring.y, ring.radius, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Steam and completion particles
    for (const p of this.particles) {
      const alpha = Math.max(0, (p.life / p.maxLife) * 0.45);
      ctx.fillStyle = withAlpha(p.color, alpha);
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }
}
