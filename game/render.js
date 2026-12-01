// Starfall Courier — render.js
// Every pixel is drawn on one canvas: a gradient night sky, twinkling
// backdrop stars, the courier ship and its trail, star shards, jagged
// meteors, the golden comet, particles, floating score text, the HUD
// (score top-center, lives top-left, wave top-right) and the title,
// pause and game-over screens. No images, no fonts from the network.

import { VIEW, SHIP, COLORS } from './config.js';
import { STATES, multiplierOf } from './world.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawSky(ctx, world) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  g.addColorStop(0, COLORS.skyTop);
  g.addColorStop(0.55, COLORS.skyMid);
  g.addColorStop(1, COLORS.skyBottom);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  // Two soft nebula glows, fixed in the sky.
  const nebula = (x, y, r, color) => {
    const rg = ctx.createRadialGradient(x, y, 0, x, y, r);
    rg.addColorStop(0, color);
    rg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = rg;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  };
  nebula(170, 130, 220, 'rgba(88, 60, 180, 0.35)');
  nebula(800, 420, 260, 'rgba(190, 60, 120, 0.22)');
  // A pale moon in the corner.
  ctx.fillStyle = '#f2ead8';
  ctx.beginPath();
  ctx.arc(846, 84, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(203, 192, 168, 0.8)';
  ctx.beginPath();
  ctx.arc(834, 76, 7, 0, Math.PI * 2);
  ctx.arc(858, 94, 5, 0, Math.PI * 2);
  ctx.fill();
  // Twinkling backdrop stars.
  for (const star of world.backdrop) {
    const alpha = 0.35 + 0.65 * Math.abs(Math.sin(world.time * star.speed + star.phase));
    ctx.globalAlpha = alpha;
    ctx.fillStyle = '#dfe9ff';
    ctx.fillRect(star.x, star.y, star.size, star.size);
  }
  ctx.globalAlpha = 1;
}

function drawStarShape(ctx, x, y, r, rot, color, core) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const angle = (i / 8) * Math.PI * 2;
    const rad = i % 2 === 0 ? r : r * 0.38;
    const px = Math.cos(angle) * rad;
    const py = Math.sin(angle) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = core;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.22, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawShard(ctx, shard) {
  ctx.save();
  ctx.shadowColor = COLORS.shard;
  ctx.shadowBlur = 14;
  drawStarShape(ctx, shard.x, shard.y, shard.r, shard.rot, COLORS.shard, COLORS.shardCore);
  ctx.restore();
}

function drawMeteor(ctx, meteor) {
  ctx.save();
  ctx.translate(meteor.x, meteor.y);
  ctx.rotate(meteor.rot);
  ctx.fillStyle = COLORS.meteor;
  ctx.strokeStyle = '#5d5560';
  ctx.lineWidth = 2;
  ctx.beginPath();
  meteor.points.forEach((p, i) => {
    const px = Math.cos(p.angle) * p.radius * meteor.r;
    const py = Math.sin(p.angle) * p.radius * meteor.r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  });
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Glowing cracks so the threat reads at a glance.
  ctx.strokeStyle = COLORS.meteorCrack;
  ctx.lineWidth = 2;
  ctx.shadowColor = COLORS.meteorCrack;
  ctx.shadowBlur = 8;
  ctx.beginPath();
  ctx.moveTo(-meteor.r * 0.5, -meteor.r * 0.2);
  ctx.lineTo(0, meteor.r * 0.1);
  ctx.lineTo(meteor.r * 0.45, -meteor.r * 0.35);
  ctx.moveTo(-meteor.r * 0.1, meteor.r * 0.5);
  ctx.lineTo(meteor.r * 0.2, meteor.r * 0.15);
  ctx.stroke();
  ctx.restore();
}

function drawComet(ctx, comet) {
  ctx.save();
  const tailLen = 150;
  const nx = -Math.sign(comet.vx);
  const ny = -comet.vy / Math.abs(comet.vx);
  const g = ctx.createLinearGradient(comet.x, comet.y, comet.x + nx * tailLen, comet.y + ny * tailLen);
  g.addColorStop(0, 'rgba(255, 217, 74, 0.9)');
  g.addColorStop(1, 'rgba(255, 157, 46, 0)');
  ctx.strokeStyle = g;
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(comet.x, comet.y);
  ctx.lineTo(comet.x + nx * tailLen, comet.y + ny * tailLen);
  ctx.stroke();
  ctx.shadowColor = COLORS.comet;
  ctx.shadowBlur = 20;
  drawStarShape(ctx, comet.x, comet.y, comet.r + 4, comet.x * 0.02, COLORS.comet, '#fff7d6');
  ctx.restore();
}

function drawShip(ctx, world) {
  const ship = world.ship;
  const x = ship.x;
  const y = VIEW.groundY;
  ctx.save();
  // Exhaust trail: fading dots behind the ship.
  ship.trail.forEach((p, i) => {
    const alpha = (1 - i / ship.trail.length) * 0.5;
    ctx.globalAlpha = alpha;
    ctx.fillStyle = COLORS.shipGlow;
    ctx.beginPath();
    ctx.arc(p.x, p.y + 14 + i * 1.4, 5 - i * 0.28, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.globalAlpha = 1;
  // Shield bubble.
  if (world.time < world.shieldUntil) {
    ctx.strokeStyle = 'rgba(111, 216, 255, 0.85)';
    ctx.lineWidth = 2.5;
    ctx.shadowColor = COLORS.shipGlow;
    ctx.shadowBlur = 16;
    ctx.beginPath();
    ctx.arc(x, y, 46 + Math.sin(world.time * 5) * 2, 0, Math.PI * 2);
    ctx.stroke();
    ctx.shadowBlur = 0;
  }
  // Invulnerability blink.
  if (world.time < world.invulnUntil && Math.floor(world.time * 12) % 2 === 0) {
    ctx.globalAlpha = 0.35;
  }
  ctx.translate(x, y);
  ctx.rotate(ship.tilt);
  ctx.shadowColor = COLORS.shipGlow;
  ctx.shadowBlur = 18;
  // Hull: a sleek dart with a glowing trim line.
  ctx.fillStyle = COLORS.shipHull;
  ctx.beginPath();
  ctx.moveTo(0, -20);
  ctx.lineTo(16, 10);
  ctx.lineTo(30, 16);
  ctx.lineTo(10, 14);
  ctx.lineTo(0, 18);
  ctx.lineTo(-10, 14);
  ctx.lineTo(-30, 16);
  ctx.lineTo(-16, 10);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = COLORS.shipTrim;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-14, 8);
  ctx.lineTo(0, -16);
  ctx.lineTo(14, 8);
  ctx.stroke();
  // Cockpit.
  ctx.fillStyle = '#123a5e';
  ctx.beginPath();
  ctx.arc(0, -4, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#bfe9ff';
  ctx.beginPath();
  ctx.arc(-2, -6, 2.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawParticles(ctx, world) {
  for (const p of world.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawFloaters(ctx, world) {
  ctx.textAlign = 'center';
  ctx.font = 'bold 17px "Trebuchet MS", Verdana, sans-serif';
  for (const f of world.floaters) {
    ctx.globalAlpha = Math.max(0, Math.min(1, f.life / f.maxLife));
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;
}

function drawHeart(ctx, x, y, size, filled) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / 16, size / 16);
  ctx.beginPath();
  ctx.moveTo(0, 5);
  ctx.bezierCurveTo(-9, -3, -6, -11, 0, -5);
  ctx.bezierCurveTo(6, -11, 9, -3, 0, 5);
  ctx.closePath();
  ctx.fillStyle = filled ? '#ff5d6c' : 'rgba(255, 93, 108, 0.22)';
  ctx.shadowColor = filled ? '#ff5d6c' : 'transparent';
  ctx.shadowBlur = filled ? 10 : 0;
  ctx.fill();
  ctx.restore();
}

function drawHud(ctx, world) {
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  // Score, top center, big.
  ctx.font = 'bold 34px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = COLORS.hudText;
  ctx.shadowColor = 'rgba(0,0,0,0.55)';
  ctx.shadowBlur = 6;
  ctx.fillText(String(world.score).padStart(6, '0'), VIEW.width / 2, 44);
  ctx.shadowBlur = 0;
  ctx.font = 'bold 12px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = COLORS.hudDim;
  ctx.fillText('SCORE', VIEW.width / 2, 62);
  // Combo multiplier, right under the score when it pays.
  const mult = multiplierOf(world);
  if (world.combo >= 2) {
    ctx.font = 'bold 20px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillStyle = mult >= 3 ? COLORS.gold : COLORS.shard;
    ctx.fillText(`COMBO x${mult}  (${world.combo})`, VIEW.width / 2, 92);
  }
  // Lives, top left.
  ctx.textAlign = 'left';
  ctx.font = 'bold 13px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = COLORS.hudDim;
  ctx.fillText('LIVES', 20, 30);
  for (let i = 0; i < 3; i++) {
    drawHeart(ctx, 34 + i * 30, 50, 20, i < world.lives);
  }
  if (world.time < world.shieldUntil) {
    ctx.fillStyle = COLORS.shipGlow;
    ctx.font = 'bold 13px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText(`SHIELD ${Math.ceil(world.shieldUntil - world.time)}s`, 20, 84);
  }
  // Wave, top right.
  ctx.textAlign = 'right';
  ctx.fillStyle = COLORS.hudDim;
  ctx.font = 'bold 13px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('WAVE', VIEW.width - 20, 30);
  ctx.fillStyle = COLORS.hudText;
  ctx.font = 'bold 30px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText(String(world.wave), VIEW.width - 20, 62);
  ctx.textAlign = 'center';
}

function drawCenterPanel(ctx, lines) {
  const panelW = 560;
  const panelH = 96 + lines.length * 34;
  const x = (VIEW.width - panelW) / 2;
  const y = (VIEW.height - panelH) / 2;
  ctx.fillStyle = 'rgba(8, 12, 34, 0.72)';
  roundRect(ctx, x, y, panelW, panelH, 18);
  ctx.fill();
  ctx.strokeStyle = 'rgba(142, 241, 255, 0.4)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  return { x, y, w: panelW, h: panelH };
}

function drawTitle(ctx, world) {
  ctx.fillStyle = 'rgba(6, 9, 26, 0.45)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.gold;
  ctx.font = 'bold 15px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('— A COMET COURIER ARCADE —', VIEW.width / 2, 128);
  ctx.fillStyle = COLORS.hudText;
  ctx.font = 'bold 64px "Trebuchet MS", Verdana, sans-serif';
  ctx.shadowColor = COLORS.shipGlow;
  ctx.shadowBlur = 24;
  ctx.fillText('STARFALL', VIEW.width / 2, 196);
  ctx.fillText('COURIER', VIEW.width / 2, 262);
  ctx.shadowBlur = 0;
  ctx.fillStyle = COLORS.shard;
  ctx.font = 'bold 20px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('星 隕 信 使', VIEW.width / 2, 300);
  ctx.fillStyle = COLORS.hudText;
  ctx.font = '16px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('Catch falling star shards. Dodge the void meteors.', VIEW.width / 2, 348);
  ctx.fillText('Chain catches to raise your combo. Golden comets grant a shield.', VIEW.width / 2, 374);
  ctx.fillStyle = COLORS.hudDim;
  ctx.font = '15px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('← → or mouse to fly  •  P pause  •  M mute', VIEW.width / 2, 414);
  const blink = 0.55 + 0.45 * Math.sin(world.time * 4);
  ctx.globalAlpha = blink;
  ctx.fillStyle = COLORS.gold;
  ctx.font = 'bold 22px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('PRESS ENTER OR CLICK TO FLY', VIEW.width / 2, 470);
  ctx.globalAlpha = 1;
}

function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(6, 9, 26, 0.6)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const panel = drawCenterPanel(ctx, ['PAUSED', 'Press P to keep flying']);
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.hudText;
  ctx.font = 'bold 40px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('PAUSED', VIEW.width / 2, panel.y + 62);
  ctx.fillStyle = COLORS.hudDim;
  ctx.font = '16px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('Press P to keep flying', VIEW.width / 2, panel.y + 100);
}

function drawGameOver(ctx, world) {
  ctx.fillStyle = 'rgba(6, 9, 26, 0.66)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const panel = drawCenterPanel(ctx, ['GAME OVER', 'reason', 'score label', 'score', 'combo line', 'restart']);
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.danger;
  ctx.font = 'bold 46px "Trebuchet MS", Verdana, sans-serif';
  ctx.shadowColor = COLORS.danger;
  ctx.shadowBlur = 18;
  ctx.fillText('GAME OVER', VIEW.width / 2, panel.y + 62);
  ctx.shadowBlur = 0;
  ctx.fillStyle = COLORS.hudDim;
  ctx.font = '15px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText(world.overReason || 'The night shift is over.', VIEW.width / 2, panel.y + 92);
  ctx.fillStyle = COLORS.hudText;
  ctx.font = 'bold 15px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('FINAL SCORE', VIEW.width / 2, panel.y + 130);
  ctx.fillStyle = COLORS.gold;
  ctx.font = 'bold 44px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText(String(world.score), VIEW.width / 2, panel.y + 176);
  ctx.fillStyle = COLORS.hudText;
  ctx.font = '17px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText(`Best combo  x${Math.min(1 + Math.floor(world.bestCombo / 4), 8)}  (${world.bestCombo} catches)    •    Reached wave ${world.wave}`, VIEW.width / 2, panel.y + 210);
  ctx.fillText(`Shards delivered: ${world.caught}    •    Meteors dodged: ${world.dodged}`, VIEW.width / 2, panel.y + 236);
  const blink = 0.55 + 0.45 * Math.sin(world.time * 4);
  ctx.globalAlpha = blink;
  ctx.fillStyle = COLORS.gold;
  ctx.font = 'bold 20px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('PRESS R TO FLY AGAIN', VIEW.width / 2, panel.y + 278);
  ctx.globalAlpha = 1;
}

export function drawScene(ctx, world) {
  ctx.save();
  if (world.shake > 0) {
    ctx.translate((Math.random() - 0.5) * world.shake, (Math.random() - 0.5) * world.shake);
  }
  drawSky(ctx, world);
  for (const shard of world.shards) drawShard(ctx, shard);
  for (const meteor of world.meteors) drawMeteor(ctx, meteor);
  for (const comet of world.comets) drawComet(ctx, comet);
  if (world.state !== STATES.TITLE) drawShip(ctx, world);
  drawParticles(ctx, world);
  drawFloaters(ctx, world);
  ctx.restore();
  if (world.state === STATES.TITLE) {
    drawTitle(ctx, world);
  } else {
    drawHud(ctx, world);
    if (world.state === STATES.PAUSED) drawPaused(ctx);
    if (world.state === STATES.OVER) drawGameOver(ctx, world);
  }
}
