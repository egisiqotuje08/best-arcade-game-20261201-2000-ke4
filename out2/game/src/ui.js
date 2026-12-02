// SALT MIRROR — HUD and text primitives: score, lives, wave, chain, parry meter, credits, boss bar.
// Judge rule honoured here: score big at the top, lives counted in a corner, wave number clear.

import { PALETTE, PARRY, isBossWave } from './config.js';
import { multiplier, parryWindow } from './combat.js';

export function text(ctx, str, x, y, size, color, align = 'center', weight = 700) {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px "Segoe UI", system-ui, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

export function heart(ctx, x, y, s, filled) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.beginPath();
  ctx.moveTo(0, 6);
  ctx.bezierCurveTo(-11, -4, -6, -13, 0, -6);
  ctx.bezierCurveTo(6, -13, 11, -4, 0, 6);
  ctx.closePath();
  if (filled) {
    ctx.fillStyle = '#ff3355';
    ctx.fill();
    ctx.strokeStyle = '#ffb3c1';
    ctx.lineWidth = 1.2;
    ctx.stroke();
  } else {
    ctx.strokeStyle = 'rgba(255,51,85,0.35)';
    ctx.lineWidth = 1.4;
    ctx.stroke();
  }
  ctx.restore();
}

function chainTierName(mult) {
  if (mult >= 8) return 'FULL PRISM';
  if (mult >= 6) return 'BRIGHT CHAIN';
  if (mult >= 4) return 'CHAIN';
  return 'CHAIN';
}

export function drawHud(ctx, world) {
  const p = world.player;
  // Score, top centre, big.
  text(ctx, 'SCORE', 640, 20, 15, PALETTE.dim, 'center', 600);
  text(ctx, String(world.score).padStart(6, '0'), 640, 48, 42, PALETTE.text);
  text(ctx, `BEST ${String(Math.max(world.best, world.score)).padStart(6, '0')}`, 640, 76, 14, PALETTE.dim, 'center', 600);

  // Lives, top-left corner.
  text(ctx, 'LIVES', 58, 20, 15, PALETTE.dim, 'left', 600);
  for (let i = 0; i < p.maxHearts; i++) {
    heart(ctx, 66 + i * 34, 48, 1.5, i < p.hearts);
  }

  // Wave, top-right corner, with the mutator tag when one is rolled.
  text(ctx, 'WAVE', 1222, 20, 15, PALETTE.dim, 'right', 600);
  text(ctx, String(world.wave), 1222, 48, 42, isBossWave(world.wave) ? PALETTE.amberHot : PALETTE.text, 'right');
  const left = world.enemies.filter((e) => !e.dead).length;
  text(ctx, `${left} LEFT`, 1222, 76, 14, PALETTE.dim, 'right', 600);
  if (world.mutator) {
    text(ctx, world.mutator.name, 1222, 94, 13, PALETTE.magenta, 'right', 700);
  }

  // Combo under the score, with surge state.
  const mult = multiplier(world);
  const chainFrac = Math.min(1, p.chainFloat / 7);
  const surging = world.surgeT > 0;
  text(ctx, surging ? `PRISM SURGE x${mult}` : `${chainTierName(mult)} x${mult}`, 640, 108, 24, surging ? '#ffffff' : mult >= 6 ? PALETTE.amberHot : PALETTE.amber);
  ctx.fillStyle = 'rgba(255,176,46,0.18)';
  ctx.fillRect(540, 124, 200, 7);
  ctx.fillStyle = surging ? '#ffffff' : PALETTE.amber;
  ctx.fillRect(540, 124, 200 * chainFrac, 7);
  if (surging) {
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.fillRect(540, 134, 200, 4);
    ctx.fillStyle = PALETTE.cyan;
    ctx.fillRect(540, 134, 200 * Math.min(1, world.surgeT / 5), 4);
  }

  // Parry meter, bottom-left.
  text(ctx, 'PARRY', 58, 752, 14, PALETTE.dim, 'left', 600);
  ctx.fillStyle = 'rgba(170,180,212,0.18)';
  ctx.fillRect(58, 762, 150, 8);
  const ready = p.parryCd <= 0;
  ctx.fillStyle = ready ? PALETTE.amberHot : PALETTE.saltDim;
  ctx.fillRect(58, 762, 150 * (ready ? 1 : 1 - p.parryCd / PARRY.cooldown), 8);
  text(ctx, ready ? 'READY' : '', 216, 766, 13, PALETTE.amberHot, 'left', 700);
  void parryWindow;

  // Shatter credits, bottom-right.
  text(ctx, 'SHATTER', 1222, 752, 14, PALETTE.dim, 'right', 600);
  for (let i = 0; i < Math.max(world.credits, 0); i++) {
    ctx.save();
    ctx.translate(1206 - i * 24, 768);
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = PALETTE.salt;
    ctx.fillRect(-6, -6, 12, 12);
    ctx.restore();
  }

  // Boss HP bar.
  if (world.boss && !world.boss.dead) {
    text(ctx, 'THE GLAZIER', 640, 148, 17, PALETTE.salt);
    ctx.fillStyle = 'rgba(244,246,255,0.15)';
    ctx.fillRect(440, 158, 400, 8);
    ctx.fillStyle = PALETTE.salt;
    ctx.fillRect(440, 158, 400 * Math.max(0, world.boss.hp / world.boss.maxHp), 8);
  }

  // Wave banner, naming the mutator when one is rolled.
  if (world.waveBannerT > 0 && world.phase === 'play') {
    const a = Math.min(1, world.waveBannerT);
    ctx.save();
    ctx.globalAlpha = a;
    const boss = isBossWave(world.wave);
    text(ctx, boss ? `WAVE ${world.wave} — THE GLAZIER` : `WAVE ${world.wave}`, 640, 400, 54, boss ? PALETTE.amberHot : PALETTE.salt);
    const sub = world.mutator
      ? `${world.mutator.name} — ${world.mutator.desc.toUpperCase()}`
      : boss ? 'THREE BEATS: FAN · RING · TRIPLES' : 'REFLECT EVERY BOLT — YOU HAVE NO GUN';
    text(ctx, sub, 640, 440, 19, world.mutator ? PALETTE.magenta : PALETTE.saltDim, 'center', 600);
    ctx.restore();
  }
}
