// SALT MIRROR — world state and the phase machine: title, play, upgrade draft, pause, game over.

import { MUTATORS, PLAYER, SCORE, UPGRADES, isBossWave } from './config.js';
import { createRandom } from './rng.js';
import { spawnWave, stepEnemies } from './enemies.js';
import { addScore, applyUpgrade, stepBolts, stepPlayer } from './combat.js';

export function createWorld(seed = 20261202) {
  return {
    rng: createRandom(seed),
    phase: 'title',
    time: 0,
    wave: 1,
    score: 0,
    best: 0,
    credits: 1,
    enemies: [],
    bolts: [],
    pickups: [],
    mutator: null,
    surgeT: 0,
    boss: null,
    upgrades: {},
    draft: null,
    waveHit: false,
    waveBannerT: 0,
    lastKiller: '',
    shake: 0,
    hitstop: 0,
    overT: 0,
    newBest: false,
    stats: { kills: 0, parries: 0, perfects: 0, grazes: 0 },
    scoreBySource: { parry: 0, graze: 0, kill: 0, bonus: 0 },
    player: freshPlayer(),
  };
}

function freshPlayer() {
  return {
    x: 640, y: 470,
    aim: -Math.PI / 2,
    hearts: PLAYER.hearts,
    maxHearts: PLAYER.hearts,
    invuln: 0,
    parryT: 99,
    parryCd: 0,
    chainFloat: 0,
    chainIdle: 0,
    perfectStreak: 0,
    bestChain: 1,
    moving: false,
  };
}

export function startGame(world) {
  const best = world.best;
  const seed = world.rng.int(1, 999999999);
  Object.assign(world, createWorld(seed));
  world.best = best;
  world.phase = 'play';
  world.wave = 1;
  rollMutator(world);
  spawnWave(world);
  world.waveBannerT = 1.6;
}

// Every 3rd wave rolls a mutator; the banner announces it before the first bolt flies.
export function rollMutator(world) {
  world.mutator = world.wave % 3 === 0 ? world.rng.pick(MUTATORS) : null;
  return world.mutator;
}

function rollDraft(world) {
  const pool = UPGRADES.filter((u) => (world.upgrades[u.id] || 0) < u.max);
  const picks = [];
  const copy = [...pool];
  while (picks.length < 3 && copy.length > 0) {
    const i = Math.floor(world.rng.next() * copy.length);
    picks.push(copy.splice(i, 1)[0]);
  }
  return picks;
}

export function stepWorld(world, input, dt, events) {
  world.time += dt;
  if (world.shake > 0) world.shake = Math.max(0, world.shake - dt * 26);
  if (world.waveBannerT > 0) world.waveBannerT -= dt;

  if (world.phase === 'title') {
    if (input.confirmPressed || input.anyPressed) startGame(world);
    return;
  }
  if (world.phase === 'over') {
    world.overT += dt;
    if (world.score > world.best) {
      world.best = world.score;
      world.newBest = true;
    }
    if (world.overT > 0.5 && (input.restartPressed || input.confirmPressed)) startGame(world);
    return;
  }
  if (world.phase === 'paused') {
    if (input.pausePressed) world.phase = 'play';
    return;
  }
  if (world.phase === 'draft') {
    let pick = input.pick;
    if (pick < 0 && input.anyPressed && input.aimX) {
      // Mouse pick: three cards centred on screen.
      const cards = draftCardRects();
      for (let i = 0; i < cards.length; i++) {
        const c = cards[i];
        if (input.aimX >= c.x && input.aimX <= c.x + c.w && input.aimY >= c.y && input.aimY <= c.y + c.h) pick = i;
      }
    }
    if (pick >= 0 && world.draft && world.draft[pick]) {
      applyUpgrade(world, world.draft[pick]);
      events.push({ type: 'upgrade', name: world.draft[pick].name });
      world.draft = null;
      world.wave++;
      world.waveHit = false;
      world.phase = 'play';
      rollMutator(world);
      spawnWave(world);
      world.waveBannerT = 1.6;
      events.push({ type: 'wave', wave: world.wave, boss: isBossWave(world.wave) });
    }
    return;
  }

  // phase === 'play'
  if (input.pausePressed) {
    world.phase = 'paused';
    return;
  }
  if (world.hitstop > 0) {
    world.hitstop -= dt;
    dt *= 0.25;
  }
  stepPlayer(world, input, dt, events);
  stepEnemies(world, dt, events);
  stepBolts(world, dt, events);
  if (world.surgeT > 0) world.surgeT -= dt;

  if (world.phase === 'play' && world.enemies.length === 0) {
    if (!world.waveHit) {
      addScore(world, SCORE.perfectWave, 0.4, events, 640, 300, 'PERFECT WAVE', 'bonus');
    }
    events.push({ type: 'waveclear', wave: world.wave });
    world.bolts = world.bolts.filter((b) => !b.hostile);
    world.draft = rollDraft(world);
    world.phase = 'draft';
  }
}

export function draftCardRects() {
  const w = 300;
  const h = 190;
  const gap = 28;
  const total = w * 3 + gap * 2;
  const x0 = 640 - total / 2;
  const y = 330;
  return [0, 1, 2].map((i) => ({ x: x0 + i * (w + gap), y, w, h }));
}

export function visibleThreats(world) {
  const hostile = world.bolts.filter((b) => b.hostile && !b.dead).length;
  const active = world.enemies.filter((e) => !e.dead && e.spawnT <= 0).length;
  return { hostile, active, total: hostile + active };
}
