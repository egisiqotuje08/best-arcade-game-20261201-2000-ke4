// SALT MIRROR — browser entry: fixed-step loop, best-score storage, and deterministic screenshot staging.

import { STEP } from './config.js';
import { createInput, blankIntent } from './input.js';
import { createWorld, startGame, stepWorld, visibleThreats } from './world.js';
import { spawnWave, makeEnemy, makeBoss, fireBolt } from './enemies.js';
import { createFx, reactToEvents, stepFx, stepTrails } from './fx.js';
import { createAudio } from './audio.js';
import { createAutopilot } from './autopilot.js';
import { render } from './render.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const shot = params.get('shot');

const world = createWorld(20261202);
world.best = Number(localStorage.getItem('salt-mirror-best') || 0) || 0;
const fx = createFx();

function runSteps(n, pilot) {
  for (let i = 0; i < n; i++) {
    const intent = pilot.step(world, STEP);
    const events = [];
    stepWorld(world, intent, STEP, events);
    reactToEvents(fx, events);
    stepTrails(fx, world, STEP);
    stepFx(fx, STEP);
    intent.endFrame();
  }
}

function stageShot(name) {
  const pilot = createAutopilot(0.92);
  void pilot;
  if (name === 'cover') {
    startGame(world);
    world.wave = 6;
    world.enemies = [];
    world.bolts = [];
    world.boss = null;
    world.score = 24380;
    world.player.chainFloat = 7.2;
    world.player.bestChain = 8;
    world.surgeT = 3.4;
    world.mutator = { id: 'dense', name: 'DENSE SKY', desc: '40% more enemies, score x1.5', boltSpeed: 1, spawnMul: 1.4, scoreMul: 1.5 };
    world.waveBannerT = 0;
    world.player.x = 600;
    world.player.y = 470;
    world.player.aim = -0.5;
    const spots = [
      ['lancer', 170, 210], ['fanlance', 320, 170], ['needle', 520, 180], ['wraith', 760, 190],
      ['burster', 980, 180], ['lancer', 1120, 260], ['orbiter', 1080, 470], ['fanlance', 150, 470],
      ['wraith', 260, 620], ['needle', 1080, 640], ['burster', 880, 630], ['lancer', 430, 650],
      ['orbiter', 190, 330], ['wraith', 1020, 350], ['rammer', 820, 520],
    ];
    for (const [kind, x, y] of spots) {
      const e = makeEnemy(kind, x, y, world.rng, 6);
      e.spawnT = 0;
      e.telegraph = kind === 'needle' ? 0.8 : 0;
      if (kind === 'rammer') { e.chargeState = 'crouch'; e.chargeT = 0.3; e.telegraph = 0.6; e.chargeAngle = Math.atan2(world.player.y - y, world.player.x - x); }
      world.enemies.push(e);
    }
    world.enemies[3].elite = true;
    world.enemies[10].elite = true;
    world.pickups.push({ x: 470, y: 560, t: 0, dead: false });
    // Bolts in flight: a fan from the fanlance, singles converging, one about to be parried.
    const p = world.player;
    const fan = world.enemies[1];
    for (let i = -2; i <= 2; i++) fireBolt(world, fan, Math.atan2(p.y - fan.y, p.x - fan.x) + i * 0.17, 285, 'FANLANCE');
    for (const idx of [0, 2, 4, 7, 10, 12]) {
      const e = world.enemies[idx];
      fireBolt(world, e, Math.atan2(p.y - e.y, p.x - e.x), 310, e.name);
    }
    for (const b of world.bolts) { b.x += b.vx * 0.55; b.y += b.vy * 0.55; }
    // A reflected pair already flying back.
    world.bolts.push({ x: 700, y: 360, vx: 430, vy: -560, hostile: false, owner: 'PLAYER', ownerRef: null, r: 6, grazed: true, splitT: 0, dead: false, dmg: 2 });
    world.bolts.push({ x: 520, y: 330, vx: -380, vy: -600, hostile: false, owner: 'PLAYER', ownerRef: null, r: 6, grazed: true, splitT: 0, dead: false, dmg: 2 });
    // The parry moment: wedge + floater + mirror flash.
    world.player.parryT = 0.03;
    reactToEvents(fx, [
      { type: 'perfect', x: p.x + 30, y: p.y - 18, angle: -0.5 },
      { type: 'floater', x: p.x + 60, y: p.y - 52, text: 'PERFECT', value: 960 },
    ]);
    runSteps(3, { step: () => blankIntent() });
    world.player.parryT = 0.03;
  } else if (name === 'boss') {
    startGame(world);
    world.wave = 5;
    world.enemies = [];
    world.bolts = [];
    world.score = 18760;
    world.player.chainFloat = 5.1;
    world.waveBannerT = 0;
    world.player.x = 640;
    world.player.y = 560;
    world.player.aim = -Math.PI / 2;
    world.player.hearts = 2;
    const boss = makeBoss(5);
    boss.x = 640;
    boss.y = 310;
    boss.hp = Math.round(boss.maxHp * 0.62);
    boss.spawnT = 0;
    boss.beat = 1;
    world.boss = boss;
    world.enemies.push(boss);
    for (const [kind, x, y] of [['fanlance', 180, 300], ['lancer', 1100, 320], ['burster', 240, 600], ['orbiter', 1050, 600], ['needle', 420, 200], ['lancer', 880, 190]]) {
      const e = makeEnemy(kind, x, y, world.rng, 5);
      e.spawnT = 0;
      world.enemies.push(e);
    }
    // Ring burst in flight with the safe gap at the bottom, plus adds firing.
    for (let i = 0; i < 22; i++) {
      const ang = (i / 22) * Math.PI * 2;
      if (Math.abs(((ang - Math.PI / 2 + Math.PI * 3) % (Math.PI * 2)) - Math.PI) < 0.34) continue;
      fireBolt(world, boss, ang, 250, boss.name);
    }
    for (const b of world.bolts) { b.x += b.vx * 0.8; b.y += b.vy * 0.8; }
    for (const idx of [1, 2, 4]) {
      const e = world.enemies[idx];
      fireBolt(world, e, Math.atan2(world.player.y - e.y, world.player.x - e.x), 300, e.name);
    }
    world.bolts.push({ x: 640, y: 430, vx: 0, vy: -700, hostile: false, owner: 'PLAYER', ownerRef: null, r: 6, grazed: true, splitT: 0, dead: false, dmg: 2 });
    world.player.parryT = 0.04;
    reactToEvents(fx, [{ type: 'perfect', x: 640, y: 500, angle: -Math.PI / 2 }]);
    runSteps(3, { step: () => blankIntent() });
    world.player.parryT = 0.04;
    boss.y = 320;
  } else if (name === 'draft') {
    startGame(world);
    world.wave = 6;
    world.enemies = [];
    world.bolts = [];
    world.score = 26930;
    world.waveHit = false;
    world.upgrades = { window: 1, wide: 1 };
    const events = [];
    stepWorld(world, blankIntent(), STEP, events);
    reactToEvents(fx, events);
    world.draft = [
      { id: 'split', name: 'PRISM SPLIT', desc: 'Reflected bolts split in two' },
      { id: 'saver', name: 'CHAIN SAVER', desc: 'A hit keeps half your chain' },
      { id: 'heart', name: 'SECOND HEART', desc: '+1 max heart, heal 1' },
    ];
    world.phase = 'draft';
    fx.floaters = [];
    fx.particles = [];
  } else if (name === 'over') {
    startGame(world);
    world.wave = 8;
    world.enemies = [];
    world.bolts = [];
    world.score = 31470;
    world.best = 28900;
    world.newBest = true;
    world.lastKiller = 'NEEDLE';
    world.stats = { kills: 96, parries: 141, perfects: 57, grazes: 88 };
    world.scoreBySource = { parry: 14220, kill: 11840, graze: 2310, bonus: 3100 };
    world.player.bestChain = 8;
    world.player.hearts = 0;
    world.phase = 'over';
    world.overT = 1;
  }
  render(ctx, world, fx);
  window.__shotReady = true;
  document.title = 'SHOT READY ' + name;
}

if (shot) {
  stageShot(shot);
} else {
  const input = createInput(canvas);
  const audio = createAudio();
  canvas.addEventListener('pointerdown', () => audio.startMusic(), { once: true });
  window.addEventListener('keydown', () => audio.startMusic(), { once: true });
  let last = performance.now();
  let acc = 0;
  let savedBest = world.best;
  function frame(now) {
    acc += Math.min(0.1, (now - last) / 1000);
    last = now;
    input.poll();
    while (acc >= STEP) {
      const events = [];
      stepWorld(world, input, STEP, events);
      reactToEvents(fx, events);
      audio.react(events);
      stepTrails(fx, world, STEP);
      stepFx(fx, STEP);
      acc -= STEP;
    }
    if (input.mutePressed) audio.toggleMute();
    if (world.best > savedBest) {
      savedBest = world.best;
      localStorage.setItem('salt-mirror-best', String(savedBest));
    }
    render(ctx, world, fx);
    input.endFrame();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
