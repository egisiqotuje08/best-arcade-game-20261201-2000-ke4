// SALT MIRROR — the autopilot: plays the real rules well enough to stage screenshots and soak-test balance.
// It aims the mirror at the most threatening bolt, parries inside the mirror band, and keeps its distance.

import { ARENA, PARRY, PLAYER } from './config.js';
import { blankIntent } from './input.js';

function angleDiff(a, b) {
  let d = a - b;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return Math.abs(d);
}

export function createAutopilot(skill = 0.9) {
  const intent = blankIntent();
  let strafeDir = 1;
  let strafeT = 0;

  function step(world, dt) {
    const p = world.player;
    intent.parryPressed = false;
    intent.shatterPressed = false;
    intent.pick = -1;
    intent.confirmPressed = false;
    intent.anyPressed = false;

    if (world.phase === 'title' || world.phase === 'over') {
      intent.confirmPressed = true;
      intent.anyPressed = true;
      return intent;
    }
    if (world.phase === 'draft') {
      const priority = ['window', 'wide', 'saver', 'split', 'heart', 'edge', 'graze', 'slow', 'swift'];
      let best = 0;
      let bestRank = 99;
      world.draft.forEach((u, i) => {
        const rank = priority.indexOf(u.id);
        if (rank < bestRank) { bestRank = rank; best = i; }
      });
      intent.pick = best;
      return intent;
    }
    if (world.phase !== 'play') return intent;

    // Find the most threatening hostile bolt: closest approach within the next half second.
    let threat = null;
    let threatScore = Infinity;
    let nearestBolt = null;
    let nearestDist = Infinity;
    for (const b of world.bolts) {
      if (!b.hostile || b.dead) continue;
      const dx = p.x - b.x;
      const dy = p.y - b.y;
      const dist = Math.hypot(dx, dy);
      if (dist < nearestDist) { nearestDist = dist; nearestBolt = b; }
      const speed = Math.hypot(b.vx, b.vy) || 1;
      const toward = (dx * b.vx + dy * b.vy) / (speed * (dist || 1));
      if (toward > 0.55 && dist < 340) {
        const score = dist / toward;
        if (score < threatScore) { threatScore = score; threat = b; }
      }
    }

    // Nearest enemy for aim when no bolt is close.
    let enemy = null;
    let enemyDist = Infinity;
    for (const e of world.enemies) {
      if (e.dead || e.spawnT > 0) continue;
      const d = Math.hypot(e.x - p.x, e.y - p.y);
      if (d < enemyDist) { enemyDist = d; enemy = e; }
    }

    // Aim: face the threat bolt so the mirror covers it; otherwise face the nearest enemy
    // so reflections fly at it.
    const aimTarget = threat && nearestDist < 210 ? threat : (enemy || threat || nearestBolt);
    if (aimTarget) {
      intent.aimX = aimTarget.x;
      intent.aimY = aimTarget.y;
    }

    // Parry when a bolt is about to cross the mirror band inside the arc,
    // or when a RAMMER's charge is about to reach the mirror.
    const aimAngle = Math.atan2(intent.aimY - p.y, intent.aimX - p.x);
    for (const e of world.enemies) {
      if (e.dead || e.kind !== 'rammer' || e.chargeState !== 'charge') continue;
      const dist = Math.hypot(e.x - p.x, e.y - p.y);
      if (dist < 120) {
        intent.aimX = e.x;
        intent.aimY = e.y;
        intent.parryPressed = true;
        intent.parry = true;
      }
    }
    for (const b of world.bolts) {
      if (!b.hostile || b.dead) continue;
      const dx = b.x - p.x;
      const dy = b.y - p.y;
      const dist = Math.hypot(dx, dy);
      const inArc = angleDiff(Math.atan2(dy, dx), aimAngle) < 0.85;
      const closing = (dx * -b.vx + dy * -b.vy) > 0;
      if (inArc && closing && dist < PARRY.mirrorDist + 44 && dist > 10) {
        intent.parryPressed = true;
        intent.parry = true;
        break;
      }
    }
    if (!intent.parryPressed) intent.parry = false;

    // Shatter when swarmed.
    const hostileCount = world.bolts.filter((b) => b.hostile).length;
    if (hostileCount >= 14 && world.credits > 0 && p.hearts <= 2) {
      intent.shatterPressed = true;
    }

    // Movement: dodge predicted bolt paths, keep a fighting distance from enemies.
    strafeT -= dt;
    if (strafeT <= 0) {
      strafeT = 1.6;
      strafeDir = -strafeDir;
    }
    let mx = 0;
    let my = 0;
    for (const b of world.bolts) {
      if (!b.hostile || b.dead) continue;
      const dx = p.x - b.x;
      const dy = p.y - b.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 190) continue;
      const speed = Math.hypot(b.vx, b.vy) || 1;
      const tHit = (dx * b.vx + dy * b.vy) / (speed * speed);
      if (tHit < 0 || tHit > 0.7) continue;
      const cx = b.x + b.vx * tHit;
      const cy = b.y + b.vy * tHit;
      const miss = Math.hypot(p.x - cx, p.y - cy);
      if (miss < 60) {
        const px = -b.vy / speed;
        const py = b.vx / speed;
        const side = (p.x - cx) * px + (p.y - cy) * py >= 0 ? 1 : -1;
        const w = (60 - miss) / 60;
        mx += px * side * w * 2.2;
        my += py * side * w * 2.2;
      }
    }
    if (enemy) {
      const dx = p.x - enemy.x;
      const dy = p.y - enemy.y;
      const d = Math.hypot(dx, dy) || 1;
      const want = 230;
      const radial = (d - want) / 200;
      mx += (dx / d) * Math.max(-1, Math.min(1, radial)) * 0.8;
      my += (dy / d) * Math.max(-1, Math.min(1, radial)) * 0.8;
      mx += (-dy / d) * strafeDir * 0.55;
      my += (dx / d) * strafeDir * 0.55;
    }
    // Stay off the walls.
    const m = 70;
    if (p.x < ARENA.x + m) mx += 0.8;
    if (p.x > ARENA.x + ARENA.w - m) mx -= 0.8;
    if (p.y < ARENA.y + m) my += 0.8;
    if (p.y > ARENA.y + ARENA.h - m) my -= 0.8;
    const len = Math.hypot(mx, my);
    if (len > 1) { mx /= len; my /= len; }
    intent.moveX = mx * (0.55 + skill * 0.45);
    intent.moveY = my * (0.55 + skill * 0.45);
    void PLAYER;
    return intent;
  }

  return { step, intent };
}
