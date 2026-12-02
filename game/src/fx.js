// SALT MIRROR — visual effects state: particles, stained-glass reflection wedges, score floaters, shockwaves.

import { createRandom } from './rng.js';

export function createFx() {
  return {
    particles: [],
    wedges: [],
    floaters: [],
    rings: [],
    rng: createRandom(777),
    flash: 0,
    hurtFlash: 0,
  };
}

const GLASS = ['#ffb02e', '#37e0d4', '#ff4fd8', '#9a6bff', '#ffd166'];

function burst(fx, x, y, color, count, speed, life, size) {
  for (let i = 0; i < count; i++) {
    const a = fx.rng.range(0, Math.PI * 2);
    const s = fx.rng.range(speed * 0.25, speed);
    fx.particles.push({
      x, y,
      vx: Math.cos(a) * s,
      vy: Math.sin(a) * s,
      life: fx.rng.range(life * 0.5, life),
      maxLife: life,
      size: fx.rng.range(size * 0.5, size),
      color,
    });
  }
}

export function reactToEvents(fx, events) {
  for (const ev of events) {
    if (ev.type === 'parry') {
      fx.wedges.push({ x: ev.x, y: ev.y, angle: ev.angle, t: 0, life: 0.32, color: GLASS[fx.rng.int(0, GLASS.length - 1)], big: false });
      burst(fx, ev.x, ev.y, '#ffd166', 8, 240, 0.35, 3);
    } else if (ev.type === 'perfect') {
      fx.wedges.push({ x: ev.x, y: ev.y, angle: ev.angle, t: 0, life: 0.45, color: '#ffd166', big: true });
      fx.rings.push({ x: ev.x, y: ev.y, t: 0, life: 0.3, color: '#ffd166', maxR: 90 });
      burst(fx, ev.x, ev.y, '#ffd166', 18, 340, 0.5, 4);
      fx.flash = Math.max(fx.flash, 0.25);
    } else if (ev.type === 'kill') {
      burst(fx, ev.x, ev.y, ev.color, ev.boss ? 60 : 20, ev.boss ? 380 : 280, 0.7, 4);
      fx.rings.push({ x: ev.x, y: ev.y, t: 0, life: 0.35, color: ev.color, maxR: ev.boss ? 200 : 70 });
      if (ev.boss) fx.flash = Math.max(fx.flash, 0.5);
    } else if (ev.type === 'hit') {
      burst(fx, ev.x, ev.y, '#ffffff', 4, 180, 0.25, 3);
    } else if (ev.type === 'hurt') {
      burst(fx, ev.x, ev.y, '#ff3355', 22, 320, 0.6, 4);
      fx.hurtFlash = 0.55;
    } else if (ev.type === 'graze') {
      burst(fx, ev.x, ev.y, '#aab4d4', 3, 120, 0.3, 2);
    } else if (ev.type === 'shatter') {
      fx.rings.push({ x: ev.x, y: ev.y, t: 0, life: 0.5, color: '#f4f6ff', maxR: 520 });
      fx.flash = Math.max(fx.flash, 0.6);
    } else if (ev.type === 'shard') {
      burst(fx, ev.x, ev.y, '#ff3355', 3, 160, 0.3, 2);
    } else if (ev.type === 'split') {
      burst(fx, ev.x, ev.y, '#37e0d4', 6, 160, 0.3, 3);
    } else if (ev.type === 'surge') {
      fx.rings.push({ x: ev.x, y: ev.y, t: 0, life: 0.5, color: '#ffd166', maxR: 160 });
      burst(fx, ev.x, ev.y, '#ffd166', 26, 380, 0.6, 4);
      fx.flash = Math.max(fx.flash, 0.45);
    } else if (ev.type === 'pickup') {
      burst(fx, ev.x, ev.y, '#ff3355', 12, 220, 0.45, 3);
      fx.rings.push({ x: ev.x, y: ev.y, t: 0, life: 0.3, color: '#ff3355', maxR: 60 });
    } else if (ev.type === 'floater' && ev.text) {
      fx.floaters.push({ x: ev.x, y: ev.y, text: ev.text, value: ev.value, t: 0, life: 1.1 });
    } else if (ev.type === 'gameover') {
      fx.hurtFlash = 0.8;
    }
  }
}

// Bolt trails: short-lived streaks behind reflected bolts and charging rammers,
// fed once per step from the main loop so motion reads at screenshot scale.
export function stepTrails(fx, world, dt) {
  for (const b of world.bolts) {
    if (b.hostile) continue;
    fx.particles.push({
      x: b.x, y: b.y, vx: -b.vx * 0.05, vy: -b.vy * 0.05,
      life: 0.22, maxLife: 0.22, size: 4, color: '#ffc53d',
    });
  }
  for (const e of world.enemies) {
    if (e.kind === 'rammer' && e.chargeState === 'charge') {
      fx.particles.push({
        x: e.x, y: e.y, vx: -e.vx * 0.08, vy: -e.vy * 0.08,
        life: 0.3, maxLife: 0.3, size: 6, color: '#ff3355',
      });
    }
  }
  void dt;
}

export function stepFx(fx, dt) {
  for (const p of fx.particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= 0.92;
    p.vy *= 0.92;
    p.life -= dt;
  }
  fx.particles = fx.particles.filter((p) => p.life > 0);
  for (const w of fx.wedges) w.t += dt;
  fx.wedges = fx.wedges.filter((w) => w.t < w.life);
  for (const f of fx.floaters) {
    f.t += dt;
    f.y -= 34 * dt;
  }
  fx.floaters = fx.floaters.filter((f) => f.t < f.life);
  for (const r of fx.rings) r.t += dt;
  fx.rings = fx.rings.filter((r) => r.t < r.life);
  if (fx.flash > 0) fx.flash = Math.max(0, fx.flash - dt * 2.2);
  if (fx.hurtFlash > 0) fx.hurtFlash = Math.max(0, fx.hurtFlash - dt * 1.8);
}
