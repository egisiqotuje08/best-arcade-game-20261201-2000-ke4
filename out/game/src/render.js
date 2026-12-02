// SALT MIRROR — arena rendering: field, enemy sprites, bolts, the player and mirror, pickups, effects.
// HUD lives in ui.js; title / draft / game-over screens live in screens.js.

import { ARENA, PALETTE, PARRY, PLAYER, VIEW } from './config.js';
import { parryWindow } from './combat.js';
import { drawHud, text } from './ui.js';
import { drawDraft, drawOver, drawPaused, drawTitle } from './screens.js';

function poly(ctx, x, y, r, sides, rot) {
  ctx.beginPath();
  for (let i = 0; i < sides; i++) {
    const a = rot + (i / sides) * Math.PI * 2;
    const px = x + Math.cos(a) * r;
    const py = y + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

function drawArena(ctx, world) {
  ctx.fillStyle = PALETTE.bg;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  // Salt grid.
  ctx.strokeStyle = PALETTE.grid;
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = ARENA.x; x <= ARENA.x + ARENA.w; x += 60) {
    ctx.moveTo(x, ARENA.y);
    ctx.lineTo(x, ARENA.y + ARENA.h);
  }
  for (let y = ARENA.y; y <= ARENA.y + ARENA.h; y += 60) {
    ctx.moveTo(ARENA.x, y);
    ctx.lineTo(ARENA.x + ARENA.w, y);
  }
  ctx.stroke();
  // Faint salt crystals scattered deterministically.
  ctx.fillStyle = 'rgba(244,246,255,0.10)';
  for (let i = 0; i < 42; i++) {
    const x = ARENA.x + ((i * 173) % ARENA.w);
    const y = ARENA.y + ((i * 271) % ARENA.h);
    ctx.fillRect(x, y, 3, 3);
  }
  // Vignette.
  const grad = ctx.createRadialGradient(640, 416, 320, 640, 416, 820);
  grad.addColorStop(0, 'rgba(0,0,0,0)');
  grad.addColorStop(1, 'rgba(0,0,0,0.42)');
  ctx.fillStyle = grad;
  ctx.fillRect(ARENA.x, ARENA.y, ARENA.w, ARENA.h);
  // Frame.
  ctx.strokeStyle = PALETTE.frame;
  ctx.lineWidth = 3;
  ctx.strokeRect(ARENA.x, ARENA.y, ARENA.w, ARENA.h);
  void world;
}

function drawEnemy(ctx, e, world) {
  const t = world.time;
  if (e.spawnT > 0) {
    // Spawn telegraph: salt X mark closing in.
    const p = 1 - e.spawnT / 0.75;
    ctx.strokeStyle = `rgba(244,246,255,${0.25 + p * 0.55})`;
    ctx.lineWidth = 2;
    const r = 26 - p * 12;
    ctx.beginPath();
    ctx.moveTo(e.x - r, e.y - r);
    ctx.lineTo(e.x + r, e.y + r);
    ctx.moveTo(e.x + r, e.y - r);
    ctx.lineTo(e.x - r, e.y + r);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(e.x, e.y, r + 6, 0, Math.PI * 2);
    ctx.stroke();
    return;
  }
  const flash = e.flash > 0;
  const rot = t * 0.8 + e.seed;
  ctx.save();
  ctx.translate(e.x, e.y);
  ctx.shadowBlur = 14;

  if (e.isBoss) {
    ctx.shadowColor = e.enraged ? PALETTE.crimson : PALETTE.salt;
    poly(ctx, 0, 0, e.r, 8, rot * 0.4);
    ctx.fillStyle = flash ? '#ffffff' : e.enraged ? '#33101c' : '#1b2138';
    ctx.fill();
    ctx.strokeStyle = e.enraged ? PALETTE.crimson : PALETTE.salt;
    ctx.lineWidth = 3;
    ctx.stroke();
    poly(ctx, 0, 0, e.r * 0.62, 8, -rot * 0.7);
    ctx.strokeStyle = e.enraged ? PALETTE.crimson : PALETTE.amber;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, 11, 0, Math.PI * 2);
    ctx.fillStyle = e.telegraph > 0 ? PALETTE.bolt : PALETTE.amber;
    ctx.fill();
    // Beat pips.
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.arc(-18 + i * 18, e.r + 16, 5, 0, Math.PI * 2);
      ctx.fillStyle = i === e.beat ? PALETTE.amberHot : 'rgba(255,176,46,0.3)';
      ctx.fill();
    }
  } else if (e.kind === 'lancer') {
    ctx.shadowColor = PALETTE.crimson;
    const a = Math.atan2(world.player.y - e.y, world.player.x - e.x);
    ctx.rotate(a);
    ctx.beginPath();
    ctx.moveTo(20, 0);
    ctx.lineTo(-13, 12);
    ctx.lineTo(-7, 0);
    ctx.lineTo(-13, -12);
    ctx.closePath();
    ctx.fillStyle = flash ? '#ffffff' : '#3a0f1e';
    ctx.fill();
    ctx.strokeStyle = PALETTE.crimson;
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(2, 0, 4, 0, Math.PI * 2);
    ctx.fillStyle = e.telegraph > 0 ? '#ffffff' : PALETTE.crimson;
    ctx.fill();
  } else if (e.kind === 'fanlance') {
    ctx.shadowColor = PALETTE.magenta;
    poly(ctx, 0, 0, e.r, 5, rot);
    ctx.fillStyle = flash ? '#ffffff' : '#33102b';
    ctx.fill();
    ctx.strokeStyle = PALETTE.magenta;
    ctx.lineWidth = 2.5;
    ctx.stroke();
    poly(ctx, 0, 0, e.r * 0.5, 5, -rot);
    ctx.strokeStyle = 'rgba(255,79,216,0.6)';
    ctx.stroke();
  } else if (e.kind === 'burster') {
    ctx.shadowColor = PALETTE.orange;
    poly(ctx, 0, 0, e.r, 4, rot);
    ctx.fillStyle = flash ? '#ffffff' : '#331a0c';
    ctx.fill();
    ctx.strokeStyle = PALETTE.orange;
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, 5, 0, Math.PI * 2);
    ctx.fillStyle = PALETTE.orange;
    ctx.fill();
  } else if (e.kind === 'needle') {
    ctx.shadowColor = PALETTE.violet;
    const a = Math.atan2(world.player.y - e.y, world.player.x - e.x);
    ctx.rotate(a);
    ctx.beginPath();
    ctx.moveTo(24, 0);
    ctx.lineTo(0, 6);
    ctx.lineTo(-16, 0);
    ctx.lineTo(0, -6);
    ctx.closePath();
    ctx.fillStyle = flash ? '#ffffff' : '#1d1233';
    ctx.fill();
    ctx.strokeStyle = PALETTE.violet;
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.restore();
    // Aim telegraph line.
    if (e.telegraph > 0) {
      ctx.save();
      ctx.strokeStyle = `rgba(154,107,255,${0.25 + e.telegraph * 0.5})`;
      ctx.setLineDash([8, 8]);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(e.x, e.y);
      ctx.lineTo(world.player.x, world.player.y);
      ctx.stroke();
      ctx.restore();
    }
    drawHpPips(ctx, e);
    return;
  } else if (e.kind === 'wraith') {
    ctx.shadowColor = PALETTE.cyan;
    poly(ctx, 0, 0, e.r, 6, rot);
    ctx.fillStyle = flash ? '#ffffff' : '#0c2a2e';
    ctx.fill();
    ctx.strokeStyle = PALETTE.cyan;
    ctx.lineWidth = 2.5;
    ctx.stroke();
    poly(ctx, 0, 0, e.r * 0.55, 3, -rot * 1.4);
    ctx.strokeStyle = 'rgba(55,224,212,0.75)';
    ctx.stroke();
  } else if (e.kind === 'rammer') {
    ctx.shadowColor = PALETTE.crimson;
    const a = e.chargeState === 'charge' || e.chargeState === 'crouch'
      ? e.chargeAngle
      : Math.atan2(world.player.y - e.y, world.player.x - e.x);
    ctx.rotate(a);
    const squash = e.chargeState === 'crouch' ? 0.8 : 1;
    ctx.scale(1.15 * squash, squash);
    ctx.beginPath();
    ctx.moveTo(22, 0);
    ctx.lineTo(6, 13);
    ctx.lineTo(-14, 10);
    ctx.lineTo(-18, 0);
    ctx.lineTo(-14, -10);
    ctx.lineTo(6, -13);
    ctx.closePath();
    ctx.fillStyle = flash ? '#ffffff' : e.chargeState === 'stunned' ? '#2a2f45' : '#3a0f1e';
    ctx.fill();
    ctx.strokeStyle = e.chargeState === 'stunned' ? PALETTE.saltDim : PALETTE.crimson;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(22, 0);
    ctx.lineTo(10, 5);
    ctx.lineTo(10, -5);
    ctx.closePath();
    ctx.fillStyle = PALETTE.salt;
    ctx.fill();
    if (e.chargeState === 'stunned') {
      ctx.rotate(-a);
      text(ctx, '✦', 0, -e.r - 10, 16, PALETTE.amberHot);
    }
  } else if (e.kind === 'orbiter') {
    ctx.shadowColor = PALETTE.teal;
    ctx.beginPath();
    ctx.arc(0, 0, e.r, 0, Math.PI * 2);
    ctx.fillStyle = flash ? '#ffffff' : '#0b2b20';
    ctx.fill();
    ctx.strokeStyle = PALETTE.teal;
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, e.r * 0.55, rot, rot + 4.2);
    ctx.strokeStyle = PALETTE.teal;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, 3.5, 0, Math.PI * 2);
    ctx.fillStyle = PALETTE.teal;
    ctx.fill();
  }
  ctx.restore();
  if (e.elite) {
    ctx.save();
    ctx.strokeStyle = PALETTE.amberHot;
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 5]);
    ctx.beginPath();
    ctx.arc(e.x, e.y, e.r + 10, world.time * 1.5, world.time * 1.5 + Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
  if (e.telegraph > 0 && !e.isBoss) {
    ctx.save();
    ctx.strokeStyle = `rgba(255,51,85,${e.telegraph * 0.8})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(e.x, e.y, e.r + 7 + e.telegraph * 3, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
  drawHpPips(ctx, e);
}

function drawHpPips(ctx, e) {
  if (e.isBoss || e.maxHp <= 1 || e.hp >= e.maxHp) return;
  const w = e.r * 1.6;
  const x = e.x - w / 2;
  const y = e.y - e.r - 12;
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(x, y, w, 4);
  ctx.fillStyle = PALETTE.salt;
  ctx.fillRect(x, y, (w * e.hp) / e.maxHp, 4);
}

function drawBolt(ctx, b) {
  const a = Math.atan2(b.vy, b.vx);
  ctx.save();
  ctx.translate(b.x, b.y);
  ctx.rotate(a);
  if (b.hostile) {
    ctx.shadowColor = PALETTE.bolt;
    ctx.shadowBlur = 12;
    ctx.fillStyle = 'rgba(255,51,85,0.35)';
    ctx.beginPath();
    ctx.ellipse(-9, 0, 13, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.bolt;
    ctx.beginPath();
    ctx.ellipse(0, 0, 9, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.boltCore;
    ctx.beginPath();
    ctx.ellipse(2, 0, 4.5, 2.6, 0, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.shadowColor = PALETTE.reflected;
    ctx.shadowBlur = 14;
    ctx.fillStyle = 'rgba(255,197,61,0.4)';
    ctx.beginPath();
    ctx.ellipse(-10, 0, 14, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.reflected;
    ctx.beginPath();
    ctx.ellipse(0, 0, 10, 5.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff7e0';
    ctx.beginPath();
    ctx.ellipse(3, 0, 5, 2.8, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawPlayer(ctx, world) {
  const p = world.player;
  const win = parryWindow(world);
  const parryActive = p.parryT <= win.total;
  const perfectActive = p.parryT <= win.perfect;
  const blink = p.invuln > 0 && Math.floor(world.time * 14) % 2 === 0;
  ctx.save();
  ctx.translate(p.x, p.y);
  if (blink) ctx.globalAlpha = 0.35;

  // Mirror crescent on the aim side.
  const flashAmt = parryActive ? 1 - p.parryT / win.total : 0;
  ctx.save();
  ctx.rotate(p.aim);
  ctx.shadowColor = PALETTE.amber;
  ctx.shadowBlur = parryActive ? 22 : 8;
  ctx.strokeStyle = perfectActive ? '#fff3c4' : PALETTE.amber;
  ctx.lineWidth = parryActive ? 7 : 5;
  ctx.beginPath();
  ctx.arc(0, 0, PARRY.mirrorDist, -win.arcHalf, win.arcHalf);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,209,102,0.45)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, PARRY.mirrorDist + 6, -win.arcHalf, win.arcHalf);
  ctx.stroke();
  if (parryActive) {
    ctx.fillStyle = `rgba(255,209,102,${0.10 + flashAmt * 0.16})`;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, PARRY.mirrorDist + 8, -win.arcHalf, win.arcHalf);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Body: salt-white prism knight. During PRISM SURGE the prism burns white-gold.
  const surging = world.surgeT > 0;
  ctx.shadowColor = surging ? PALETTE.amberHot : PALETTE.salt;
  ctx.shadowBlur = surging ? 26 : 12;
  poly(ctx, 0, 0, PLAYER.radius + 3, 6, world.time * 0.6);
  ctx.fillStyle = surging ? '#3a2c10' : '#141a2e';
  ctx.fill();
  ctx.strokeStyle = surging ? PALETTE.amberHot : PALETTE.salt;
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, 6.5, 0, Math.PI * 2);
  ctx.fillStyle = PALETTE.salt;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(Math.cos(p.aim) * 4, Math.sin(p.aim) * 4, 2.6, 0, Math.PI * 2);
  ctx.fillStyle = PALETTE.amber;
  ctx.fill();
  ctx.restore();

  // Parry cooldown ring.
  if (p.parryCd > 0) {
    ctx.save();
    ctx.strokeStyle = 'rgba(170,180,212,0.5)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(p.x, p.y, PLAYER.radius + 9, -Math.PI / 2, -Math.PI / 2 + (1 - p.parryCd / PARRY.cooldown) * Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

function drawFx(ctx, fx) {
  for (const w of fx.wedges) {
    const p = w.t / w.life;
    const spread = (w.big ? 0.85 : 0.6) * (0.4 + p * 0.9);
    const len = (w.big ? 190 : 130) * (0.35 + p * 0.85);
    ctx.save();
    ctx.globalAlpha = (1 - p) * 0.72;
    ctx.fillStyle = w.color;
    ctx.beginPath();
    ctx.moveTo(w.x, w.y);
    ctx.lineTo(w.x + Math.cos(w.angle - spread) * len, w.y + Math.sin(w.angle - spread) * len);
    ctx.lineTo(w.x + Math.cos(w.angle + spread) * len, w.y + Math.sin(w.angle + spread) * len);
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = (1 - p) * 0.8;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.restore();
  }
  for (const r of fx.rings) {
    const p = r.t / r.life;
    ctx.save();
    ctx.globalAlpha = (1 - p) * 0.7;
    ctx.strokeStyle = r.color;
    ctx.lineWidth = 3 * (1 - p) + 1;
    ctx.beginPath();
    ctx.arc(r.x, r.y, 8 + p * r.maxR, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
  for (const p of fx.particles) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
    ctx.restore();
  }
  for (const f of fx.floaters) {
    const label = f.value > 0 ? `${f.text} +${f.value}` : f.text;
    ctx.save();
    ctx.globalAlpha = 1 - f.t / f.life;
    text(ctx, label, f.x, f.y, f.text === 'PERFECT' ? 24 : 17, f.text === 'PERFECT' ? PALETTE.amberHot : PALETTE.salt);
    ctx.restore();
  }
  if (fx.flash > 0) {
    ctx.fillStyle = `rgba(255,243,196,${fx.flash * 0.18})`;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  }
  if (fx.hurtFlash > 0) {
    ctx.fillStyle = `rgba(255,51,85,${fx.hurtFlash * 0.22})`;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  }
}

export function render(ctx, world, fx) {
  ctx.save();
  if (world.shake > 0) {
    const s = world.shake;
    ctx.translate((Math.random() - 0.5) * s, (Math.random() - 0.5) * s);
  }
  if (world.phase === 'title') {
    drawTitle(ctx, world, drawArena);
    ctx.restore();
    return;
  }
  drawArena(ctx, world);
  for (const e of world.enemies) drawEnemy(ctx, e, world);
  drawPickups(ctx, world);
  for (const b of world.bolts) drawBolt(ctx, b);
  if (world.phase !== 'over') drawPlayer(ctx, world);
  drawFx(ctx, fx);
  drawHud(ctx, world);
  if (world.phase === 'draft' && world.draft) drawDraft(ctx, world);
  if (world.phase === 'paused') drawPaused(ctx);
  if (world.phase === 'over') drawOver(ctx, world);
  ctx.restore();
}

function drawPickups(ctx, world) {
  for (const pk of world.pickups) {
    const pulse = 1 + Math.sin(world.time * 6 + pk.x) * 0.15;
    ctx.save();
    ctx.translate(pk.x, pk.y);
    ctx.scale(pulse, pulse);
    ctx.shadowColor = '#ff3355';
    ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.moveTo(0, 7);
    ctx.bezierCurveTo(-12, -5, -7, -14, 0, -7);
    ctx.bezierCurveTo(7, -14, 12, -5, 0, 7);
    ctx.closePath();
    ctx.fillStyle = '#ff3355';
    ctx.fill();
    ctx.strokeStyle = '#ffb3c1';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.restore();
  }
}
