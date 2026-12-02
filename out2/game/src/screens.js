// SALT MIRROR — full screens: title, upgrade draft, pause, and game over with the final score.

import { PALETTE, SYNERGY, VIEW } from './config.js';
import { text } from './ui.js';
import { draftCardRects } from './world.js';

export function drawTitle(ctx, world, drawArena) {
  drawArena(ctx, world);
  text(ctx, 'SALT MIRROR', 640, 210, 92, PALETTE.salt);
  text(ctx, 'YOU HAVE NO GUN. REFLECT EVERY BOLT.', 640, 268, 24, PALETTE.amberHot);
  text(ctx, 'Parry inside 120ms for PERFECT x2 · 3 perfects ignite PRISM SURGE · chain to x8', 640, 300, 18, PALETTE.saltDim, 'center', 500);

  const rows = [
    ['WASD / ARROWS', 'move'],
    ['MOUSE', 'aim the mirror'],
    ['SPACE / CLICK', 'parry — reflect bolts, stun charging rammers'],
    ['X / RIGHT-CLICK', 'shatterwave (costs 1 credit)'],
    ['P', 'pause      M mute      R instant restart'],
  ];
  let y = 356;
  for (const [k, v] of rows) {
    text(ctx, k, 560, y, 19, PALETTE.amber, 'right');
    text(ctx, v, 584, y, 19, PALETTE.text, 'left', 500);
    y += 32;
  }
  const kinds = [
    ['LANCER', PALETTE.crimson], ['FANLANCE', PALETTE.magenta], ['BURSTER', PALETTE.orange],
    ['NEEDLE', PALETTE.violet], ['WRAITH', PALETTE.cyan], ['ORBITER', PALETTE.teal], ['RAMMER', '#ff3355'],
  ];
  let x = 640 - (kinds.length * 152) / 2;
  for (const [name, color] of kinds) {
    ctx.save();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x + 10, 556, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    text(ctx, name, x + 24, 556, 15, PALETTE.saltDim, 'left', 600);
    x += 152;
  }
  text(ctx, 'BOSS EVERY 5 WAVES · MUTATOR EVERY 3RD WAVE · DRAFT AN UPGRADE AFTER EVERY WAVE', 640, 596, 16, PALETTE.dim, 'center', 600);
  const pulse = 0.65 + Math.sin(world.time * 3) * 0.35;
  ctx.save();
  ctx.globalAlpha = pulse;
  text(ctx, '— PRESS ENTER OR CLICK TO START —', 640, 656, 26, PALETTE.text);
  ctx.restore();
  if (world.best > 0) text(ctx, `BEST ${String(world.best).padStart(6, '0')}`, 640, 700, 16, PALETTE.dim, 'center', 600);
}

export function drawDraft(ctx, world) {
  text(ctx, `WAVE ${world.wave} CLEAR`, 640, 210, 48, PALETTE.salt);
  text(ctx, world.waveHit ? 'CHOOSE AN UPGRADE — KEYS 1 · 2 · 3 OR CLICK' : 'PERFECT WAVE +500 · CHOOSE AN UPGRADE — KEYS 1 · 2 · 3 OR CLICK', 640, 252, 19, PALETTE.amberHot, 'center', 600);
  const rects = draftCardRects();
  world.draft.forEach((u, i) => {
    const c = rects[i];
    const owned = world.upgrades[u.id] || 0;
    ctx.fillStyle = 'rgba(20,26,46,0.92)';
    ctx.fillRect(c.x, c.y, c.w, c.h);
    ctx.strokeStyle = PALETTE.amber;
    ctx.lineWidth = 2;
    ctx.strokeRect(c.x, c.y, c.w, c.h);
    text(ctx, String(i + 1), c.x + c.w / 2, c.y + 34, 26, PALETTE.amberHot);
    text(ctx, u.name, c.x + c.w / 2, c.y + 76, 24, PALETTE.text);
    text(ctx, u.desc, c.x + c.w / 2, c.y + 108, 16, PALETTE.saltDim, 'center', 500);
    text(ctx, SYNERGY[u.id] || '', c.x + c.w / 2, c.y + 132, 13, PALETTE.cyan, 'center', 600);
    text(ctx, owned > 0 ? `OWNED x${owned}` : 'NEW', c.x + c.w / 2, c.y + 158, 14, PALETTE.dim, 'center', 600);
  });
  text(ctx, `SCORE ${String(world.score).padStart(6, '0')} · LIVES ${world.player.hearts}/${world.player.maxHearts} · SHATTER x${world.credits}`, 640, 580, 17, PALETTE.dim, 'center', 600);
}

export function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(7,8,15,0.6)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  text(ctx, 'PAUSED', 640, 380, 54, PALETTE.salt);
  text(ctx, 'P TO RESUME · R TO RESTART', 640, 430, 19, PALETTE.saltDim, 'center', 600);
}

export function drawOver(ctx, world) {
  ctx.fillStyle = 'rgba(7,8,15,0.72)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  text(ctx, 'GAME OVER', 640, 240, 72, PALETTE.bolt);
  text(ctx, 'FINAL SCORE', 640, 306, 19, PALETTE.dim, 'center', 600);
  text(ctx, String(world.score).padStart(6, '0'), 640, 352, 64, PALETTE.text);
  if (world.newBest) text(ctx, '★ NEW BEST ★', 640, 398, 22, PALETTE.amberHot);
  text(ctx, `SHATTERED BY ${world.lastKiller || 'THE SALT'}`, 640, 436, 20, PALETTE.saltDim, 'center', 600);
  const s = world.stats;
  text(ctx, `WAVE ${world.wave} REACHED · ${s.kills} KILLS · ${s.perfects} PERFECT PARRIES · BEST CHAIN x${world.player.bestChain}`, 640, 472, 18, PALETTE.saltDim, 'center', 500);
  const src = world.scoreBySource || { parry: 0, graze: 0, kill: 0, bonus: 0 };
  text(ctx, `SCORE FROM — PARRY ${src.parry} · KILLS ${src.kill} · GRAZE ${src.graze} · BONUS ${src.bonus}`, 640, 500, 15, PALETTE.dim, 'center', 600);
  text(ctx, `${s.parries} PARRIES · ${s.grazes} GRAZES`, 640, 526, 16, PALETTE.dim, 'center', 500);
  const pulse = 0.65 + Math.sin(world.time * 3) * 0.35;
  ctx.save();
  ctx.globalAlpha = pulse;
  text(ctx, 'PRESS R OR ENTER TO RETRY', 640, 582, 24, PALETTE.text);
  ctx.restore();
}
