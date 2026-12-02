// SALT MIRROR — the six bolt-slinging enemy kinds, their firing patterns, wave composition, and the boss.

import { ARENA, BOSS, isBossWave, planForWave } from './config.js';

export const KINDS = {
  lancer: { name: 'LANCER', hp: 2, r: 16, speed: 46, fireEvery: 2.4, boltSpeed: 300, score: 100, color: '#ff3355' },
  fanlance: { name: 'FANLANCE', hp: 3, r: 18, speed: 34, fireEvery: 3.2, boltSpeed: 285, score: 160, color: '#ff4fd8' },
  burster: { name: 'BURSTER', hp: 3, r: 17, speed: 40, fireEvery: 3.6, boltSpeed: 320, score: 180, color: '#ff7a29' },
  needle: { name: 'NEEDLE', hp: 2, r: 13, speed: 30, fireEvery: 4.2, boltSpeed: 560, score: 220, color: '#9a6bff' },
  wraith: { name: 'PRISM WRAITH', hp: 4, r: 19, speed: 52, fireEvery: 3.8, boltSpeed: 300, score: 260, color: '#37e0d4' },
  orbiter: { name: 'ORBITER', hp: 3, r: 15, speed: 120, fireEvery: 2.8, boltSpeed: 310, score: 240, color: '#2ee6a8' },
  rammer: { name: 'RAMMER', hp: 4, r: 17, speed: 70, fireEvery: 999, boltSpeed: 0, score: 280, color: '#ff3355' },
};

function edgePoint(rng) {
  const side = rng.int(0, 3);
  const m = 46;
  if (side === 0) return { x: rng.range(ARENA.x + m, ARENA.x + ARENA.w - m), y: ARENA.y + m };
  if (side === 1) return { x: rng.range(ARENA.x + m, ARENA.x + ARENA.w - m), y: ARENA.y + ARENA.h - m };
  if (side === 2) return { x: ARENA.x + m, y: rng.range(ARENA.y + m, ARENA.y + ARENA.h - m) };
  return { x: ARENA.x + ARENA.w - m, y: rng.range(ARENA.y + m, ARENA.y + ARENA.h - m) };
}

export function makeEnemy(kind, x, y, rng, wave) {
  const base = KINDS[kind];
  const hpBonus = Math.floor(wave / 6);
  const enemy = {
    kind,
    name: base.name,
    x, y,
    vx: 0, vy: 0,
    hp: base.hp + hpBonus,
    maxHp: base.hp + hpBonus,
    r: base.r,
    fireT: rng.range(0.9, base.fireEvery),
    burstLeft: 0,
    burstT: 0,
    telegraph: 0,
    spawnT: 0.75,
    strafeDir: rng.chance(0.5) ? 1 : -1,
    orbitDir: rng.chance(0.5) ? 1 : -1,
    seed: rng.range(0, Math.PI * 2),
    flash: 0,
    dead: false,
    elite: wave >= 4 && rng.chance(0.12),
    chargeState: 'stalk', // rammer: stalk -> crouch -> charge -> stunned
    chargeT: 0,
    chargeAngle: 0,
  };
  if (enemy.elite) {
    enemy.hp *= 2;
    enemy.maxHp *= 2;
  }
  return enemy;
}

function pickWeightedKind(weights, rng) {
  let roll = rng.next();
  for (const [kind, w] of Object.entries(weights)) {
    roll -= w;
    if (roll <= 0) return kind;
  }
  return 'lancer';
}

// One firing pattern per kind, named so the outline reads like the design.
export function fireLancer(world, e, player) {
  fireBolt(world, e, aimAngle(e, player), KINDS.lancer.boltSpeed, e.name);
}

export function fireFanlance(world, e, player) {
  const a = aimAngle(e, player);
  for (let i = -2; i <= 2; i++) fireBolt(world, e, a + i * 0.17, KINDS.fanlance.boltSpeed, e.name);
}

export function fireBurster(world, e) {
  e.burstLeft = 3;
  e.burstT = 0;
}

export function fireNeedle(world, e, player) {
  fireBolt(world, e, aimAngle(e, player), KINDS.needle.boltSpeed, e.name);
}

export function fireWraith(world, e, player) {
  fireBolt(world, e, aimAngle(e, player), KINDS.wraith.boltSpeed, e.name, { split: true });
}

export function fireOrbiter(world, e, player) {
  const a = aimAngle(e, player);
  fireBolt(world, e, a, KINDS.orbiter.boltSpeed, e.name);
  fireBolt(world, e, a + 0.3, KINDS.orbiter.boltSpeed * 0.92, e.name);
}

const FIRE_PATTERNS = {
  lancer: fireLancer,
  fanlance: fireFanlance,
  burster: fireBurster,
  needle: fireNeedle,
  wraith: fireWraith,
  orbiter: fireOrbiter,
};

export function spawnWave(world) {
  const { rng, wave } = world;
  const plan = planForWave(wave);
  const spawnMul = world.mutator ? world.mutator.spawnMul : 1;
  const count = Math.min(Math.round((6 + wave * 2) * spawnMul), 30);
  const formation = rng.pick(['ring', 'pincer', 'arc', 'scatter']);
  for (let i = 0; i < count; i++) {
    const kind = pickWeightedKind(plan.weights, rng);
    let p;
    if (formation === 'ring') {
      const a = (i / count) * Math.PI * 2 + rng.range(-0.15, 0.15);
      const d = rng.range(300, 430);
      p = { x: 640 + Math.cos(a) * d * 1.35, y: 416 + Math.sin(a) * d * 0.72 };
    } else if (formation === 'pincer') {
      const left = i % 2 === 0;
      p = { x: left ? ARENA.x + 70 : ARENA.x + ARENA.w - 70, y: rng.range(ARENA.y + 70, ARENA.y + ARENA.h - 70) };
    } else if (formation === 'arc') {
      const a = Math.PI * (0.15 + 0.7 * (i / Math.max(1, count - 1)));
      p = { x: 640 + Math.cos(a) * 520, y: ARENA.y + 60 + Math.sin(a) * 120 };
    } else {
      p = edgePoint(rng);
    }
    p.x = Math.max(ARENA.x + 34, Math.min(ARENA.x + ARENA.w - 34, p.x));
    p.y = Math.max(ARENA.y + 34, Math.min(ARENA.y + ARENA.h - 34, p.y));
    const e = makeEnemy(kind, p.x, p.y, rng, wave);
    e.spawnT = 0.6 + i * 0.12;
    world.enemies.push(e);
  }
  if (isBossWave(wave)) {
    world.boss = makeBoss(wave);
    world.enemies.push(world.boss);
  }
}

export function makeBoss(wave) {
  const hp = 34 + wave * 5;
  return {
    kind: 'boss',
    name: 'THE GLAZIER',
    x: 640, y: ARENA.y + 110,
    vx: 0, vy: 0,
    hp, maxHp: hp,
    r: 44,
    fireT: 2.2,
    beat: 0,
    beatT: 0,
    telegraph: 0,
    spawnT: 1.2,
    strafeDir: 1,
    orbitDir: 1,
    seed: 0,
    flash: 0,
    dead: false,
    isBoss: true,
  };
}

function aimAngle(from, to) {
  return Math.atan2(to.y - from.y, to.x - from.x);
}

export function fireBolt(world, from, angle, speed, owner, opts = {}) {
  const slow = world.upgrades.slow ? 1 - 0.18 * world.upgrades.slow : 1;
  const mut = world.mutator ? world.mutator.boltSpeed : 1;
  world.bolts.push({
    x: from.x + Math.cos(angle) * (from.r + 4),
    y: from.y + Math.sin(angle) * (from.r + 4),
    vx: Math.cos(angle) * speed * slow * mut,
    vy: Math.sin(angle) * speed * slow * mut,
    hostile: true,
    owner,
    ownerRef: from,
    r: 6,
    grazed: false,
    splitT: opts.split ? 0.55 : 0,
    dead: false,
  });
}

export function stepEnemies(world, dt, events) {
  const player = world.player;
  const t = world.time;
  for (const e of world.enemies) {
    if (e.dead) continue;
    if (e.flash > 0) e.flash -= dt;
    if (e.spawnT > 0) {
      e.spawnT -= dt;
      continue;
    }
    const base = KINDS[e.kind] || KINDS.lancer;
    const dx = player.x - e.x;
    const dy = player.y - e.y;
    const dist = Math.hypot(dx, dy) || 1;
    const ux = dx / dist;
    const uy = dy / dist;

    if (e.isBoss) {
      stepBoss(world, e, dt, events);
      continue;
    }

    if (e.kind === 'rammer') {
      stepRammer(world, e, dt, events);
      continue;
    }

    // Movement: hold a preferred range, strafe slowly; orbiters circle the player.
    if (e.kind === 'orbiter') {
      const want = 240;
      const radial = (dist - want) * 1.4;
      e.vx = ux * radial + -uy * e.orbitDir * base.speed;
      e.vy = uy * radial + ux * e.orbitDir * base.speed;
    } else {
      const want = e.kind === 'needle' ? 420 : 300;
      const radial = Math.max(-1, Math.min(1, (dist - want) / 120)) * base.speed;
      const strafe = Math.sin(t * 0.7 + e.seed) * base.speed * 0.55 * e.strafeDir;
      e.vx = ux * radial + -uy * strafe;
      e.vy = uy * radial + ux * strafe;
    }
    e.x += e.vx * dt;
    e.y += e.vy * dt;
    e.x = Math.max(ARENA.x + e.r, Math.min(ARENA.x + ARENA.w - e.r, e.x));
    e.y = Math.max(ARENA.y + e.r, Math.min(ARENA.y + ARENA.h - e.r, e.y));

    // Firing with a visible telegraph before each volley.
    if (e.burstLeft > 0) {
      e.burstT -= dt;
      if (e.burstT <= 0) {
        fireBolt(world, e, aimAngle(e, player), base.boltSpeed, e.name);
        e.burstLeft--;
        e.burstT = 0.16;
        events.push({ type: 'shot', x: e.x, y: e.y });
      }
      continue;
    }
    e.fireT -= dt;
    e.telegraph = e.fireT < 0.45 ? 1 - e.fireT / 0.45 : 0;
    if (e.fireT <= 0) {
      e.fireT = base.fireEvery * world.rng.range(0.85, 1.2);
      e.telegraph = 0;
      const pattern = FIRE_PATTERNS[e.kind];
      if (pattern) pattern(world, e, player);
      events.push({ type: 'shot', x: e.x, y: e.y });
    }
  }
  world.enemies = world.enemies.filter((e) => !e.dead);
  if (world.boss && world.boss.dead) world.boss = null;
}

// The RAMMER: stalks, crouches with a long telegraph, then charges in a locked line.
// Parrying the charge itself stuns it — the mirror answers bodies, not just bolts.
function stepRammer(world, e, dt, events) {
  const player = world.player;
  const dx = player.x - e.x;
  const dy = player.y - e.y;
  const dist = Math.hypot(dx, dy) || 1;
  e.chargeT -= dt;
  if (e.chargeState === 'stalk') {
    e.telegraph = 0;
    e.vx = (dx / dist) * 78;
    e.vy = (dy / dist) * 78;
    if (dist < 310 && e.chargeT <= 0) {
      e.chargeState = 'crouch';
      e.chargeT = 0.55;
      e.chargeAngle = Math.atan2(dy, dx);
      events.push({ type: 'shot', x: e.x, y: e.y });
    }
  } else if (e.chargeState === 'crouch') {
    e.vx = 0;
    e.vy = 0;
    e.telegraph = 1 - Math.max(0, e.chargeT) / 0.55;
    e.chargeAngle = Math.atan2(dy, dx);
    if (e.chargeT <= 0) {
      e.chargeState = 'charge';
      e.chargeT = 0.75;
    }
  } else if (e.chargeState === 'charge') {
    e.telegraph = 0;
    e.vx = Math.cos(e.chargeAngle) * 540;
    e.vy = Math.sin(e.chargeAngle) * 540;
    if (e.chargeT <= 0) {
      e.chargeState = 'stunned';
      e.chargeT = 1.3;
    }
  } else {
    e.vx = 0;
    e.vy = 0;
    if (e.chargeT <= 0) {
      e.chargeState = 'stalk';
      e.chargeT = 0.8;
    }
  }
  e.x += e.vx * dt;
  e.y += e.vy * dt;
  e.x = Math.max(ARENA.x + e.r, Math.min(ARENA.x + ARENA.w - e.r, e.x));
  e.y = Math.max(ARENA.y + e.r, Math.min(ARENA.y + ARENA.h - e.r, e.y));
}

function stepBoss(world, boss, dt, events) {
  const player = world.player;
  const enraged = boss.hp <= boss.maxHp * BOSS.enrageAt;
  boss.enraged = enraged;
  const speedMul = enraged ? BOSS.enrageSpeedMul : 1;
  boss.x = 640 + Math.sin(world.time * 0.35 * speedMul) * 260;
  boss.y = ARENA.y + 110 + Math.sin(world.time * 0.9 * speedMul) * 26;
  boss.beatT -= dt * speedMul;
  boss.telegraph = boss.beatT < 0.6 ? 1 - boss.beatT / 0.6 : 0;
  if (boss.beatT > 0) return;
  const a = aimAngle(boss, player);
  if (boss.beat === 0) {
    // Beat 1: wide fan.
    for (let i = -4; i <= 4; i++) fireBolt(world, boss, a + i * BOSS.fanSpread, BOSS.fanSpeed, boss.name);
    boss.beatT = 2.4;
  } else if (boss.beat === 1) {
    // Beat 2: full ring burst with one safe gap toward the bottom (narrower when enraged).
    const gap = Math.PI / 2;
    const gapHalf = enraged ? BOSS.ringGap * 0.6 : BOSS.ringGap;
    for (let i = 0; i < BOSS.ringBolts; i++) {
      const ang = (i / BOSS.ringBolts) * Math.PI * 2;
      if (Math.abs(((ang - gap + Math.PI * 3) % (Math.PI * 2)) - Math.PI) < gapHalf) continue;
      fireBolt(world, boss, ang, BOSS.ringSpeed, boss.name);
    }
    boss.beatT = 2.8;
  } else {
    // Beat 3: three aimed triples.
    for (let i = -1; i <= 1; i++) fireBolt(world, boss, a + i * 0.09, BOSS.tripleSpeed, boss.name);
    boss.beatT = 1.1;
    boss.triples = (boss.triples || 0) + 1;
    if (boss.triples < 3) {
      events.push({ type: 'shot', x: boss.x, y: boss.y });
      return;
    }
    boss.triples = 0;
    boss.beatT = 2.2;
  }
  boss.beat = (boss.beat + 1) % 3;
  events.push({ type: 'shot', x: boss.x, y: boss.y });
}
