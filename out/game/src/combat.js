// SALT MIRROR — bolts, the parry itself, reflection, grazing, chain scoring, and upgrade effects.

import { ARENA, CHAIN, PARRY, PLAYER, SCORE, SURGE } from './config.js';

export function multiplier(world) {
  return Math.min(CHAIN.max, 1 + Math.floor(world.player.chainFloat));
}

export function addScore(world, base, chainGain, events, x, y, label, source = 'kill') {
  const mult = multiplier(world);
  const mutMul = world.mutator ? world.mutator.scoreMul : 1;
  const gained = Math.round(base * mult * mutMul);
  world.score += gained;
  world.scoreBySource[source] = (world.scoreBySource[source] || 0) + gained;
  const gain = chainGain * (world.surgeT > 0 ? SURGE.chainGainMul : 1);
  world.player.chainFloat = Math.min(CHAIN.max - 0.001, world.player.chainFloat + gain);
  world.player.chainIdle = 0;
  world.player.bestChain = Math.max(world.player.bestChain, multiplier(world));
  if (events && label) events.push({ type: 'floater', x, y, text: label, value: gained });
  return gained;
}

// Three perfect parries in a row ignite PRISM SURGE: chain gains double for 5 seconds.
export function registerPerfect(world, events, x, y) {
  world.stats.perfects++;
  world.player.perfectStreak++;
  if (world.player.perfectStreak >= SURGE.streakNeeded && world.surgeT <= 0) {
    world.surgeT = SURGE.duration;
    world.player.perfectStreak = 0;
    events.push({ type: 'surge', x, y });
    events.push({ type: 'floater', x, y: y - 34, text: 'PRISM SURGE', value: 0 });
  }
}

// Effective player stats after upgrades — one derivation combat, render and the autopilot all read.
export function derivePlayerStats(world) {
  const u = world.upgrades;
  return {
    speed: PLAYER.speed * (1 + 0.12 * (u.swift || 0)),
    grazeRadius: PLAYER.grazeRadius * (1 + 0.4 * (u.graze || 0)),
    perfectWindow: PARRY.perfectWindow + 0.06 * (u.window || 0),
    parryWindow: PARRY.window + 0.06 * (u.window || 0),
    arcHalf: PARRY.arcHalf + 0.21 * (u.wide || 0),
    reflectDamage: 1 + (u.edge || 0),
    perfectDamage: 2 + (u.edge || 0),
    boltSpeedMul: (u.slow ? 1 - 0.18 * u.slow : 1) * (world.mutator ? world.mutator.boltSpeed : 1),
    chainSaver: !!u.saver,
    prismSplit: !!u.split,
  };
}

export function parryWindow(world) {
  const stats = derivePlayerStats(world);
  return { perfect: stats.perfectWindow, total: stats.parryWindow, arcHalf: stats.arcHalf };
}

function angleDiff(a, b) {
  let d = a - b;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return Math.abs(d);
}

function reflect(world, bolt, perfect, events) {
  const player = world.player;
  const win = parryWindow(world);
  let angle;
  if (perfect && bolt.ownerRef && !bolt.ownerRef.dead) {
    angle = Math.atan2(bolt.ownerRef.y - bolt.y, bolt.ownerRef.x - bolt.x);
  } else {
    angle = player.aim;
  }
  const stats = derivePlayerStats(world);
  const dmg = perfect ? stats.perfectDamage : stats.reflectDamage;
  const speed = PARRY.reflectSpeed;
  const mk = (ang) => ({
    x: bolt.x, y: bolt.y,
    vx: Math.cos(ang) * speed, vy: Math.sin(ang) * speed,
    hostile: false, owner: 'PLAYER', ownerRef: null,
    r: 6, grazed: true, splitT: 0, dead: false, dmg,
  });
  world.bolts.push(mk(angle));
  if (world.upgrades.split) {
    world.bolts.push(mk(angle + 0.21));
    world.bolts.push(mk(angle - 0.21));
  }
  bolt.dead = true;
  if (perfect) {
    registerPerfect(world, events, bolt.x, bolt.y);
    addScore(world, SCORE.perfectParry, 0.7, events, bolt.x, bolt.y, 'PERFECT', 'parry');
    events.push({ type: 'perfect', x: bolt.x, y: bolt.y, angle });
    world.hitstop = 0.045;
  } else {
    world.stats.parries++;
    addScore(world, SCORE.parry, 0.35, events, bolt.x, bolt.y, '', 'parry');
    events.push({ type: 'parry', x: bolt.x, y: bolt.y, angle });
  }
  void win;
}

export function stepBolts(world, dt, events) {
  const player = world.player;
  const win = parryWindow(world);
  const parryActive = player.parryT <= win.total;
  const perfectActive = player.parryT <= win.perfect;
  const grazeR = derivePlayerStats(world).grazeRadius;

  for (const bolt of world.bolts) {
    if (bolt.dead) continue;
    bolt.x += bolt.vx * dt;
    bolt.y += bolt.vy * dt;
    if (bolt.x < ARENA.x - 30 || bolt.x > ARENA.x + ARENA.w + 30 || bolt.y < ARENA.y - 30 || bolt.y > ARENA.y + ARENA.h + 30) {
      bolt.dead = true;
      continue;
    }
    if (bolt.splitT > 0) {
      bolt.splitT -= dt;
      if (bolt.splitT <= 0) {
        const base = Math.atan2(bolt.vy, bolt.vx);
        const speed = Math.hypot(bolt.vx, bolt.vy);
        const again = world.mutator && world.mutator.id === 'glass' && !bolt.gen ? 0.4 : 0;
        for (const off of [-0.32, 0.32]) {
          world.bolts.push({
            x: bolt.x, y: bolt.y,
            vx: Math.cos(base + off) * speed, vy: Math.sin(base + off) * speed,
            hostile: true, owner: bolt.owner, ownerRef: bolt.ownerRef,
            r: 6, grazed: false, splitT: again, gen: 1, dead: false,
          });
        }
        bolt.dead = true;
        events.push({ type: 'split', x: bolt.x, y: bolt.y });
        continue;
      }
    }

    if (bolt.hostile) {
      const dx = bolt.x - player.x;
      const dy = bolt.y - player.y;
      const dist = Math.hypot(dx, dy);
      const angToBolt = Math.atan2(dy, dx);
      const inArc = angleDiff(angToBolt, player.aim) <= win.arcHalf;
      const inMirrorBand = dist <= PARRY.mirrorDist + 34 && dist >= 6;
      if (parryActive && inArc && inMirrorBand) {
        reflect(world, bolt, perfectActive, events);
        continue;
      }
      if (!bolt.grazed && dist <= grazeR && dist > PLAYER.radius + bolt.r) {
        bolt.grazed = true;
        world.stats.grazes++;
        const base = SCORE.graze * (world.upgrades.graze ? 2 : 1);
        addScore(world, base, 0.12, events, bolt.x, bolt.y, 'GRAZE', 'graze');
        events.push({ type: 'graze', x: bolt.x, y: bolt.y });
      }
      if (dist <= PLAYER.radius + bolt.r - 2) {
        bolt.dead = true;
        hurtPlayer(world, bolt.owner, events);
        continue;
      }
    } else {
      // Reflected bolt hunts enemies.
      for (const e of world.enemies) {
        if (e.dead || e.spawnT > 0) continue;
        const dist = Math.hypot(e.x - bolt.x, e.y - bolt.y);
        if (dist <= e.r + bolt.r + 2) {
          bolt.dead = true;
          damageEnemy(world, e, bolt.dmg || 1, events);
          break;
        }
      }
    }
  }
  world.bolts = world.bolts.filter((b) => !b.dead);
  stepPickups(world, dt, events);
}

// Heart shards dropped by elites: drift to the player, heal 1 (or pay score at full hearts).
export function stepPickups(world, dt, events) {
  const player = world.player;
  for (const pk of world.pickups) {
    pk.t += dt;
    const dx = player.x - pk.x;
    const dy = player.y - pk.y;
    const dist = Math.hypot(dx, dy) || 1;
    if (dist < 110) {
      pk.x += (dx / dist) * 260 * dt;
      pk.y += (dy / dist) * 260 * dt;
    }
    if (dist < 28) {
      pk.dead = true;
      if (player.hearts < player.maxHearts) {
        player.hearts++;
        events.push({ type: 'floater', x: pk.x, y: pk.y, text: '+1 HEART', value: 0 });
      } else {
        addScore(world, SCORE.heartShard, 0.3, events, pk.x, pk.y, 'HEART SHARD', 'bonus');
      }
      events.push({ type: 'pickup', x: pk.x, y: pk.y });
    }
    if (pk.t > 9) pk.dead = true;
  }
  world.pickups = world.pickups.filter((pk) => !pk.dead);
}

export function damageEnemy(world, enemy, dmg, events) {
  enemy.hp -= dmg;
  enemy.flash = 0.09;
  events.push({ type: 'hit', x: enemy.x, y: enemy.y });
  if (enemy.hp <= 0 && !enemy.dead) {
    enemy.dead = true;
    world.stats.kills++;
    const base = enemy.isBoss ? SCORE.bossKill : (enemyScore(enemy) * (enemy.elite ? 2 : 1));
    addScore(world, base, enemy.isBoss ? 1.2 : 0.5, events, enemy.x, enemy.y, enemy.isBoss ? 'GLAZIER DOWN' : (enemy.elite ? 'ELITE DOWN' : ''));
    events.push({ type: 'kill', x: enemy.x, y: enemy.y, color: enemyColor(enemy), boss: !!enemy.isBoss });
    if (enemy.elite) world.pickups.push({ x: enemy.x, y: enemy.y, t: 0, dead: false });
    if (enemy.isBoss) {
      world.credits++;
      if (world.player.hearts < world.player.maxHearts) world.player.hearts++;
      events.push({ type: 'floater', x: enemy.x, y: enemy.y - 30, text: '+1 SHATTER · +1 HEART', value: 0 });
    }
  }
}

function enemyScore(enemy) {
  const table = { lancer: 100, fanlance: 160, burster: 180, needle: 220, wraith: 260, orbiter: 240, rammer: 280 };
  return table[enemy.kind] || 100;
}

export function enemyColor(enemy) {
  const table = { lancer: '#ff3355', fanlance: '#ff4fd8', burster: '#ff7a29', needle: '#9a6bff', wraith: '#37e0d4', orbiter: '#2ee6a8', rammer: '#ff3355', boss: '#f4f6ff' };
  return table[enemy.kind] || '#ffffff';
}

export function hurtPlayer(world, killerName, events) {
  const player = world.player;
  if (player.invuln > 0 || world.phase !== 'play') return;
  player.hearts--;
  player.invuln = PLAYER.invulnTime;
  player.perfectStreak = 0;
  world.surgeT = 0;
  world.lastKiller = killerName;
  world.waveHit = true;
  if (world.upgrades.saver) player.chainFloat *= 0.5;
  else player.chainFloat = 0;
  events.push({ type: 'hurt', x: player.x, y: player.y, killer: killerName });
  world.shake = Math.max(world.shake, 7);
  if (player.hearts <= 0) {
    world.phase = 'over';
    world.overT = 0;
    events.push({ type: 'gameover', killer: killerName });
  }
}

export function stepPlayer(world, input, dt, events) {
  const player = world.player;
  const speed = derivePlayerStats(world).speed;
  let mx = input.moveX;
  let my = input.moveY;
  const len = Math.hypot(mx, my);
  if (len > 1) { mx /= len; my /= len; }
  player.x += mx * speed * dt;
  player.y += my * speed * dt;
  player.x = Math.max(ARENA.x + PLAYER.radius, Math.min(ARENA.x + ARENA.w - PLAYER.radius, player.x));
  player.y = Math.max(ARENA.y + PLAYER.radius, Math.min(ARENA.y + ARENA.h - PLAYER.radius, player.y));
  player.aim = Math.atan2(input.aimY - player.y, input.aimX - player.x);
  player.moving = len > 0.1;

  if (player.invuln > 0) player.invuln -= dt;
  if (player.parryCd > 0) player.parryCd -= dt;
  player.parryT += dt;
  if (input.parryPressed && player.parryCd <= 0) {
    player.parryT = 0;
    player.parryCd = PARRY.cooldown;
    events.push({ type: 'parrySwing', x: player.x, y: player.y, angle: player.aim });
  }
  if (input.shatterPressed && world.credits > 0) {
    world.credits--;
    for (const bolt of world.bolts) {
      if (bolt.hostile) {
        bolt.dead = true;
        events.push({ type: 'shard', x: bolt.x, y: bolt.y });
      }
    }
    for (const e of [...world.enemies]) {
      if (!e.dead && e.spawnT <= 0) damageEnemy(world, e, e.isBoss ? 4 : 2, events);
    }
    world.shake = Math.max(world.shake, 10);
    events.push({ type: 'shatter', x: player.x, y: player.y });
  }

  // Contact with an enemy body also hurts — unless the mirror parries a RAMMER's charge,
  // which stuns the rammer and pays like a perfect parry.
  const winNow = parryWindow(world);
  const parryActiveNow = player.parryT <= winNow.total;
  for (const e of world.enemies) {
    if (e.dead || e.spawnT > 0) continue;
    const dist = Math.hypot(e.x - player.x, e.y - player.y);
    if (e.kind === 'rammer' && e.chargeState === 'charge' && parryActiveNow && dist < 92) {
      const angTo = Math.atan2(e.y - player.y, e.x - player.x);
      if (angleDiff(angTo, player.aim) <= winNow.arcHalf) {
        e.chargeState = 'stunned';
        e.chargeT = 1.6;
        e.vx = -e.vx * 0.4;
        e.vy = -e.vy * 0.4;
        registerPerfect(world, events, e.x, e.y);
        addScore(world, SCORE.rammerParry, 0.7, events, e.x, e.y, 'CHARGE PARRIED', 'parry');
        events.push({ type: 'perfect', x: e.x, y: e.y, angle: player.aim });
        world.hitstop = 0.045;
        damageEnemy(world, e, 2, events);
        continue;
      }
    }
    if (dist <= e.r + PLAYER.radius - 3) {
      hurtPlayer(world, e.name, events);
      break;
    }
  }

  // Chain decay.
  player.chainIdle += dt;
  if (player.chainIdle > CHAIN.decayTime && player.chainFloat > 0) {
    player.chainFloat = Math.max(0, player.chainFloat - CHAIN.bleedRate * dt);
  }
}

export function applyUpgrade(world, upgrade) {
  world.upgrades[upgrade.id] = (world.upgrades[upgrade.id] || 0) + 1;
  if (upgrade.id === 'heart') {
    world.player.maxHearts = Math.min(PLAYER.maxHearts, world.player.maxHearts + 1);
    world.player.hearts = Math.min(world.player.maxHearts, world.player.hearts + 1);
  }
}
