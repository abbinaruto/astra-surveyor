// ASTRA SURVEYOR — render.js
// One job: draw everything — the sky, the star, the planets, the ship, the
// HUD, the log, the minimap and every screen. It never changes game state.

import { VIEW_W, VIEW_H } from './config.js';
import { planetPos, stationPos } from './world.js';

export function drawWorld(ctx, game) {
  const world = game.world;
  const ship = game.ship;
  const camX = ship.x - VIEW_W / 2;
  const camY = ship.y - VIEW_H / 2;
  ctx.fillStyle = '#04060f';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  // Nebulae: big soft washes, drawn in screen space, slow parallax.
  for (const n of world.nebulae) {
    const sx = n.x - camX * 0.25;
    const sy = n.y - camY * 0.25;
    const g = ctx.createRadialGradient(sx, sy, 0, sx, sy, n.r);
    g.addColorStop(0, `hsla(${n.hue}, 70%, 45%, 0.20)`);
    g.addColorStop(1, 'hsla(0, 0%, 0%, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(sx - n.r, sy - n.r, n.r * 2, n.r * 2);
  }
  // Background stars with a slow twinkle.
  for (const s of world.stars) {
    const sx = s.x - camX * 0.5;
    const sy = s.y - camY * 0.5;
    const wx = ((sx % 2600) + 2600) % 2600 - 660;
    const wy = ((sy % 2200) + 2200) % 2200 - 700;
    const a = 0.35 + 0.4 * Math.abs(Math.sin(world.time * 0.7 + s.tw));
    ctx.fillStyle = s.warm ? `rgba(255, 225, 170, ${a})` : `rgba(210, 230, 255, ${a})`;
    ctx.beginPath();
    ctx.arc(wx, wy, s.r, 0, Math.PI * 2);
    ctx.fill();
  }

  // The star, with a glow and a flare-danger ring.
  const star = world.def.star;
  const sg = ctx.createRadialGradient(0 - camX, 0 - camY, 0, 0 - camX, 0 - camY, star.radius * 3.2);
  sg.addColorStop(0, star.glow);
  sg.addColorStop(0.35, star.glow + '55');
  sg.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = sg;
  ctx.fillRect(-camX - star.radius * 3.2, -camY - star.radius * 3.2, star.radius * 6.4, star.radius * 6.4);
  ctx.fillStyle = star.color;
  ctx.beginPath();
  ctx.arc(-camX, -camY, star.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 120, 60, 0.35)';
  ctx.setLineDash([6, 10]);
  ctx.beginPath();
  ctx.arc(-camX, -camY, star.radius + 130, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  label(ctx, star.name.toUpperCase(), -camX, -camY - star.radius - 14, '#ffd27a', 13);

  // Orbit guides, faint, so routes read at a glance.
  ctx.strokeStyle = 'rgba(140, 170, 220, 0.10)';
  for (const p of world.planets) {
    ctx.beginPath();
    ctx.arc(-camX, -camY, p.orbit, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Asteroid belt.
  for (const a of world.asteroids) {
    if (a.taken) continue;
    const sx = a.x - camX;
    const sy = a.y - camY;
    if (sx < -30 || sx > VIEW_W + 30 || sy < -30 || sy > VIEW_H + 30) continue;
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(a.rot);
    ctx.fillStyle = a.ore ? '#8a7a5e' : '#5e5a66';
    ctx.beginPath();
    for (let i = 0; i < 7; i++) {
      const ang = (i / 7) * Math.PI * 2;
      const rr = a.r * (0.75 + 0.25 * Math.sin(i * 2.7));
      ctx[i === 0 ? 'moveTo' : 'lineTo'](Math.cos(ang) * rr, Math.sin(ang) * rr);
    }
    ctx.closePath();
    ctx.fill();
    if (a.ore) {
      ctx.fillStyle = '#ffd94a';
      ctx.beginPath();
      ctx.arc(-a.r * 0.3, a.r * 0.2, 2.2, 0, Math.PI * 2);
      ctx.arc(a.r * 0.35, -a.r * 0.25, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Planets.
  for (const p of world.planets) drawPlanet(ctx, p, camX, camY, world.time);

  // Anomalies: pulsing markers, unmistakable.
  for (const a of world.anomalies) {
    if (a.found) continue;
    const sx = a.x - camX;
    const sy = a.y - camY;
    const pulse = 1 + 0.25 * Math.sin(world.time * 3);
    ctx.strokeStyle = '#c9a0ff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(sx, sy, 16 * pulse, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#c9a0ff';
    ctx.font = 'bold 15px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('?', sx, sy + 5);
    label(ctx, 'UNKNOWN SIGNAL', sx, sy - 26, '#c9a0ff', 11);
    if (a.scan > 0) drawScanRing(ctx, sx, sy, 26, a.scan);
  }

  // Station (Helia only).
  if (world.station) {
    const sp = stationPos(world);
    const sx = sp.x - camX;
    const sy = sp.y - camY;
    ctx.strokeStyle = '#7ec8f2';
    ctx.lineWidth = 3;
    ctx.strokeRect(sx - 24, sy - 10, 48, 20);
    ctx.beginPath();
    ctx.moveTo(sx - 34, sy);
    ctx.lineTo(sx - 24, sy);
    ctx.moveTo(sx + 24, sy);
    ctx.lineTo(sx + 34, sy);
    ctx.stroke();
    ctx.fillStyle = '#7ec8f2';
    ctx.beginPath();
    ctx.arc(sx, sy - 16, 4, 0, Math.PI * 2);
    ctx.fill();
    label(ctx, 'HELIA STATION — DOCK [E]', sx, sy - 34, '#7ec8f2', 12);
  }

  // Jump gate.
  const gx = world.gate.x - camX;
  const gy = world.gate.y - camY;
  const gateOpen = game.gateOpen;
  ctx.strokeStyle = gateOpen ? '#5eff9d' : '#5e6a80';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(gx, gy, world.gate.radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.save();
  ctx.translate(gx, gy);
  ctx.rotate(world.time * 0.8);
  ctx.strokeStyle = gateOpen ? '#5eff9d' : '#5e6a80';
  ctx.beginPath();
  for (let i = 0; i < 3; i++) {
    ctx.rotate((Math.PI * 2) / 3);
    ctx.moveTo(0, -world.gate.radius);
    ctx.lineTo(0, -world.gate.radius + 12);
  }
  ctx.stroke();
  ctx.restore();
  label(ctx, gateOpen ? 'JUMP GATE — PRESS [J]' : 'JUMP GATE — LOCKED', gx, gy - world.gate.radius - 12, gateOpen ? '#5eff9d' : '#8a94a8', 12);

  // The ship, with thrust flame and drift trail.
  drawShip(ctx, ship, camX, camY, game);

  // Scan ring on the current target.
  if (game.scanTarget) {
    const t = game.scanTarget;
    const pos = t.kind === 'planet' ? planetPos(t.obj) : { x: t.obj.x, y: t.obj.y };
    drawScanRing(ctx, pos.x - camX, pos.y - camY, (t.obj.radius || 20) + 16, t.obj.scan);
  }
}

// One planet, drawn by kind so each world reads as a place.
export function drawPlanet(ctx, p, camX, camY, time) {
  const pos = planetPos(p);
  const sx = pos.x - camX;
  const sy = pos.y - camY;
  if (sx < -160 || sx > VIEW_W + 160 || sy < -160 || sy > VIEW_H + 160) return;
  // Atmosphere halo.
  const g = ctx.createRadialGradient(sx, sy, p.radius * 0.8, sx, sy, p.radius * 1.6);
  g.addColorStop(0, p.atmo + '44');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(sx, sy, p.radius * 1.6, 0, Math.PI * 2);
  ctx.fill();
  // Body.
  ctx.fillStyle = p.color;
  ctx.beginPath();
  ctx.arc(sx, sy, p.radius, 0, Math.PI * 2);
  ctx.fill();
  // Surface marks by kind.
  ctx.save();
  ctx.beginPath();
  ctx.arc(sx, sy, p.radius, 0, Math.PI * 2);
  ctx.clip();
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  if (p.kind === 'ocean') {
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.ellipse(sx - p.radius * 0.4 + i * 12, sy - p.radius * 0.5 + i * 16, p.radius * 0.7, 5, 0.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(20,60,40,0.35)';
    ctx.beginPath();
    ctx.ellipse(sx + 8, sy + 10, 14, 8, 0.6, 0, Math.PI * 2);
    ctx.fill();
  } else if (p.kind === 'ice') {
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.beginPath();
    ctx.ellipse(sx, sy - p.radius * 0.75, p.radius * 0.9, 7, 0, 0, Math.PI * 2);
    ctx.ellipse(sx, sy + p.radius * 0.75, p.radius * 0.85, 6, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (p.kind === 'volcanic' || p.kind === 'barren') {
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.arc(sx - p.radius * 0.5 + i * 11, sy - p.radius * 0.3 + (i % 2) * 14, 4 + (i % 3), 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (p.kind === 'crystal') {
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.moveTo(sx - p.radius * 0.6 + i * 12, sy + p.radius * 0.5);
      ctx.lineTo(sx - p.radius * 0.6 + i * 12 + 4, sy - p.radius * 0.4 - (i % 2) * 6);
      ctx.lineTo(sx - p.radius * 0.6 + i * 12 + 9, sy + p.radius * 0.5);
      ctx.closePath();
      ctx.fill();
    }
  } else if (p.kind === 'desert') {
    ctx.fillStyle = 'rgba(120,70,20,0.3)';
    ctx.beginPath();
    ctx.ellipse(sx, sy + 4, p.radius * 0.9, 6, 0.4, 0, Math.PI * 2);
    ctx.fill();
  } else if (p.kind === 'swamp') {
    ctx.fillStyle = 'rgba(20,80,30,0.4)';
    ctx.beginPath();
    ctx.ellipse(sx - 6, sy + 8, 16, 8, 0.3, 0, Math.PI * 2);
    ctx.ellipse(sx + 10, sy - 8, 12, 6, -0.4, 0, Math.PI * 2);
    ctx.fill();
  }
  // Terminator shadow: night side.
  const grad = ctx.createLinearGradient(sx - p.radius, sy, sx + p.radius, sy);
  grad.addColorStop(0, 'rgba(0,0,0,0.35)');
  grad.addColorStop(0.55, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(sx - p.radius, sy - p.radius, p.radius * 2, p.radius * 2);
  ctx.restore();
  // Rings for the ringed giant.
  if (p.ring) {
    ctx.strokeStyle = 'rgba(232, 213, 160, 0.75)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.ellipse(sx, sy, p.radius * 1.9, p.radius * 0.45, -0.35, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(232, 213, 160, 0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(sx, sy, p.radius * 2.25, p.radius * 0.55, -0.35, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Surveyed checkmark + name.
  label(ctx, p.name.toUpperCase(), sx, sy - p.radius - 14, p.surveyed ? '#5eff9d' : '#dfe8f5', 12);
  if (p.surveyed) {
    ctx.fillStyle = '#5eff9d';
    ctx.font = 'bold 13px monospace';
    ctx.textAlign = 'left';
    ctx.fillText('✓ SURVEYED', sx + p.radius + 8, sy - p.radius - 8);
  }
  if (p.scan > 0 && !p.surveyed) drawScanRing(ctx, sx, sy, p.radius + 14, p.scan);
}

function drawScanRing(ctx, x, y, r, progress) {
  ctx.strokeStyle = 'rgba(94, 255, 157, 0.25)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = '#5eff9d';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(x, y, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * progress);
  ctx.stroke();
  ctx.fillStyle = '#5eff9d';
  ctx.font = 'bold 13px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(`SCANNING ${Math.floor(progress * 100)}%`, x, y + r + 20);
}

function drawShip(ctx, ship, camX, camY, game) {
  const sx = ship.x - camX;
  const sy = ship.y - camY;
  // Drift trail: the last positions, fading.
  const trail = game.trail || [];
  for (let i = 0; i < trail.length; i++) {
    const t = trail[i];
    ctx.fillStyle = `rgba(255, 217, 74, ${(i / trail.length) * 0.25})`;
    ctx.beginPath();
    ctx.arc(t.x - camX, t.y - camY, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(ship.angle);
  if (ship.thrusting) {
    const fl = 16 + 6 * Math.sin(game.world.time * 31); // deterministic flicker
    ctx.fillStyle = '#ff9d2e';
    ctx.beginPath();
    ctx.moveTo(-12, -5);
    ctx.lineTo(-12 - fl, 0);
    ctx.lineTo(-12, 5);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffe9a8';
    ctx.beginPath();
    ctx.moveTo(-12, -2.5);
    ctx.lineTo(-12 - fl * 0.55, 0);
    ctx.lineTo(-12, 2.5);
    ctx.closePath();
    ctx.fill();
  }
  // Hull: a dart silhouette you know at a glance.
  ctx.fillStyle = ship.def.color;
  ctx.beginPath();
  ctx.moveTo(ship.def.nose, 0);
  ctx.lineTo(-12, -9);
  ctx.lineTo(-7, 0);
  ctx.lineTo(-12, 9);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#0a1020';
  ctx.beginPath();
  ctx.arc(4, 0, 3.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#bfe8ff';
  ctx.beginPath();
  ctx.arc(5, 0, 1.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // Low-fuel / low-hull blink.
  if (ship.fuel < 20 || ship.hull < 30) {
    const blink = Math.sin(game.world.time * 6) > 0;
    if (blink) {
      ctx.fillStyle = ship.fuel < 20 ? '#ff5a5a' : '#ffb02e';
      ctx.font = 'bold 13px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(ship.fuel < 20 ? '⚠ LOW FUEL — RETURN TO STATION' : '⚠ HULL CRITICAL', sx, sy - 30);
    }
  }
}

function label(ctx, text, x, y, color, size) {
  ctx.fillStyle = color;
  ctx.font = `bold ${size}px monospace`;
  ctx.textAlign = 'center';
  ctx.fillText(text, x, y);
}

// ---- HUD ----
export function drawHUD(ctx, game) {
  const ship = game.ship;
  ctx.textAlign = 'left';
  panel(ctx, 14, 14, 300, 108, 'rgba(4, 10, 24, 0.72)');
  ctx.fillStyle = '#ffd94a';
  ctx.font = 'bold 15px monospace';
  ctx.fillText(`${ship.def.name}`, 26, 36);
  ctx.fillStyle = '#8a94a8';
  ctx.font = '12px monospace';
  ctx.fillText(`${game.world.def.name} · ${game.world.def.sub}`, 26, 54);
  bar(ctx, 26, 64, 180, 10, ship.fuel / ship.tankMax, '#5eff9d', 'FUEL');
  bar(ctx, 26, 82, 180, 10, ship.hull / ship.hullMax, '#ff7a6e', 'HULL');
  ctx.fillStyle = '#dfe8f5';
  ctx.font = 'bold 14px monospace';
  ctx.fillText(`◈ ${game.credits} cr`, 26, 112);
  ctx.fillText(`⬡ ${game.samples}/${ship.cargoMax} samples`, 140, 112);

  // Top right: clock + survey progress.
  panel(ctx, VIEW_W - 314, 14, 300, 108, 'rgba(4, 10, 24, 0.72)');
  ctx.fillStyle = '#8a94a8';
  ctx.font = '12px monospace';
  ctx.fillText('MISSION CLOCK', VIEW_W - 302, 36);
  ctx.fillStyle = '#dfe8f5';
  ctx.font = 'bold 16px monospace';
  ctx.fillText(clock(game.elapsed), VIEW_W - 302, 58);
  ctx.fillStyle = '#8a94a8';
  ctx.font = '12px monospace';
  ctx.fillText('GRAND SURVEY', VIEW_W - 302, 80);
  ctx.fillStyle = '#5eff9d';
  ctx.font = 'bold 16px monospace';
  ctx.fillText(`${game.surveyedTotal}/12 surveyed  ·  ${game.anomaliesFound} anomalies`, VIEW_W - 302, 102);

  // Current mission, bottom left above the log.
  const m = game.currentMission;
  if (m) {
    panel(ctx, 14, VIEW_H - 178, 380, 34, 'rgba(4, 10, 24, 0.72)');
    ctx.fillStyle = '#ffd94a';
    ctx.font = 'bold 13px monospace';
    ctx.fillText(`◆ ${m.text}`, 26, VIEW_H - 156);
  }

  // Discovery log, bottom left.
  panel(ctx, 14, VIEW_H - 134, 380, 120, 'rgba(4, 10, 24, 0.72)');
  ctx.fillStyle = '#8a94a8';
  ctx.font = 'bold 11px monospace';
  ctx.fillText('— DISCOVERY LOG —', 26, VIEW_H - 114);
  ctx.font = '12px monospace';
  const lines = game.log.slice(-4);
  lines.forEach((entry, i) => {
    ctx.fillStyle = entry.kind === 'discover' ? '#5eff9d' : entry.kind === 'warn' ? '#ff7a6e' : '#c8d4e8';
    ctx.fillText(truncate(entry.text, 46), 26, VIEW_H - 94 + i * 20);
  });

  // Context prompt, bottom centre.
  if (game.prompt) {
    ctx.fillStyle = '#0a1020';
    const w = ctx.measureText(game.prompt).width + 36;
    ctx.fillStyle = 'rgba(255, 217, 74, 0.92)';
    roundRect(ctx, (VIEW_W - w) / 2, VIEW_H - 52, w, 30, 6);
    ctx.fill();
    ctx.fillStyle = '#0a1020';
    ctx.font = 'bold 13px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(game.prompt, VIEW_W / 2, VIEW_H - 32);
    ctx.textAlign = 'left';
  }

  drawMinimap(ctx, game);
  if (game.banner) {
    ctx.fillStyle = 'rgba(4, 10, 24, 0.8)';
    ctx.fillRect(0, 130, VIEW_W, 64);
    ctx.fillStyle = game.banner.color || '#5eff9d';
    ctx.font = 'bold 30px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(game.banner.title, VIEW_W / 2, 168);
    ctx.fillStyle = '#dfe8f5';
    ctx.font = '15px monospace';
    ctx.fillText(game.banner.sub || '', VIEW_W / 2, 190);
    ctx.textAlign = 'left';
  }
}

function drawMinimap(ctx, game) {
  const S = 150;
  const x0 = VIEW_W - S - 16;
  const y0 = VIEW_H - S - 16;
  panel(ctx, x0 - 6, y0 - 6, S + 12, S + 12, 'rgba(4, 10, 24, 0.72)');
  const scale = S / (1700 * 2);
  const cx = x0 + S / 2;
  const cy = y0 + S / 2;
  ctx.fillStyle = '#ffd27a';
  ctx.beginPath();
  ctx.arc(cx, cy, 5, 0, Math.PI * 2);
  ctx.fill();
  for (const p of game.world.planets) {
    const pos = planetPos(p);
    ctx.fillStyle = p.surveyed ? '#5eff9d' : p.color;
    ctx.beginPath();
    ctx.arc(cx + pos.x * scale, cy + pos.y * scale, p.surveyed ? 4 : 3, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const a of game.world.anomalies) {
    if (a.found) continue;
    ctx.fillStyle = '#c9a0ff';
    ctx.font = 'bold 10px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('?', cx + a.x * scale, cy + a.y * scale + 3);
  }
  ctx.fillStyle = '#ffd94a';
  ctx.beginPath();
  ctx.arc(cx + game.ship.x * scale, cy + game.ship.y * scale, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffd94a';
  ctx.strokeRect(cx + game.ship.x * scale - 6, cy + game.ship.y * scale - 6, 12, 12);
  ctx.fillStyle = '#8a94a8';
  ctx.font = '10px monospace';
  ctx.textAlign = 'left';
  ctx.fillText(game.world.def.name, x0, y0 - 10);
}

function panel(ctx, x, y, w, h, fill) {
  ctx.fillStyle = fill;
  roundRect(ctx, x, y, w, h, 8);
  ctx.fill();
  ctx.strokeStyle = 'rgba(140, 170, 220, 0.25)';
  ctx.lineWidth = 1;
  roundRect(ctx, x, y, w, h, 8);
  ctx.stroke();
}

function bar(ctx, x, y, w, h, frac, color, name) {
  ctx.fillStyle = '#1a2438';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w * Math.max(0, Math.min(1, frac)), h);
  ctx.fillStyle = '#dfe8f5';
  ctx.font = '10px monospace';
  ctx.fillText(`${name} ${Math.ceil(frac * 100)}%`, x + w + 8, y + h - 1);
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function clock(sec) {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function truncate(text, n) {
  return text.length > n ? text.slice(0, n - 1) + '…' : text;
}

// ---- screens ----
export function drawTitle(ctx, game) {
  ctx.fillStyle = '#04060f';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  for (let i = 0; i < 160; i++) {
    const x = (i * 137.5) % VIEW_W;
    const y = (i * 89.3) % VIEW_H;
    ctx.fillStyle = `rgba(210, 230, 255, ${0.25 + (i % 5) * 0.12})`;
    ctx.beginPath();
    ctx.arc(x, y, 1 + (i % 3) * 0.7, 0, Math.PI * 2);
    ctx.fill();
  }
  // A big ringed planet on the title.
  ctx.save();
  ctx.translate(VIEW_W - 260, 220);
  ctx.fillStyle = '#c9a86a';
  ctx.beginPath();
  ctx.arc(0, 0, 110, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.2)';
  ctx.beginPath();
  ctx.arc(-30, -20, 60, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(232, 213, 160, 0.8)';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.ellipse(0, 0, 210, 48, -0.35, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
  // A little ship crossing the title.
  ctx.save();
  ctx.translate(180 + ((game.titleT * 40) % 300), 620);
  ctx.rotate(0.12);
  ctx.fillStyle = '#ffd94a';
  ctx.beginPath();
  ctx.moveTo(18, 0);
  ctx.lineTo(-12, -9);
  ctx.lineTo(-7, 0);
  ctx.lineTo(-12, 9);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd94a';
  ctx.font = 'bold 64px monospace';
  ctx.fillText('ASTRA SURVEYOR', VIEW_W / 2 - 120, 200);
  ctx.fillStyle = '#7ec8f2';
  ctx.font = 'bold 22px monospace';
  ctx.fillText('D E E P   F I E L D   E X P E D I T I O N', VIEW_W / 2 - 120, 240);
  ctx.fillStyle = '#dfe8f5';
  ctx.font = '16px monospace';
  ctx.fillText('Pilot the SS Kestrel across three star systems.', VIEW_W / 2 - 120, 300);
  ctx.fillText('Scan 12 worlds. Find 5 anomalies. Mind your fuel.', VIEW_W / 2 - 120, 326);
  ctx.fillStyle = '#8a94a8';
  ctx.font = '14px monospace';
  ctx.fillText('W / ↑ thrust · A D steer · S brake · E scan / dock · F scoop · J jump', VIEW_W / 2 - 120, 380);
  ctx.fillText('M mute · P pause · R restart', VIEW_W / 2 - 120, 404);
  ctx.fillStyle = '#5eff9d';
  ctx.font = 'bold 20px monospace';
  const blink = Math.sin(game.titleT * 3) > -0.2;
  if (blink) ctx.fillText('— PRESS ENTER TO BEGIN THE EXPEDITION —', VIEW_W / 2 - 120, 470);
  ctx.fillStyle = '#8a94a8';
  ctx.font = '13px monospace';
  ctx.fillText('A complete original game · no network · keyboard + mouse', VIEW_W / 2 - 120, 740);
  ctx.textAlign = 'left';
}

export function drawBriefing(ctx, game) {
  ctx.fillStyle = '#04060f';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = '#ffd94a';
  ctx.font = 'bold 34px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('EXPEDITION BRIEFING', VIEW_W / 2, 80);
  ctx.fillStyle = '#dfe8f5';
  ctx.font = '15px monospace';
  ctx.fillText('Three systems. Twelve worlds. Five anomalies. One ship, one tank of fuel at a time.', VIEW_W / 2, 116);
  // Systems column.
  ctx.textAlign = 'left';
  let y = 170;
  ctx.fillStyle = '#7ec8f2';
  ctx.font = 'bold 16px monospace';
  ctx.fillText('STAR SYSTEMS', 90, y);
  y += 34;
  for (const s of game.systemsPreview) {
    ctx.fillStyle = '#dfe8f5';
    ctx.font = 'bold 16px monospace';
    ctx.fillText(`${s.name}`, 110, y);
    ctx.fillStyle = '#8a94a8';
    ctx.font = '13px monospace';
    ctx.fillText(`${s.sub} — ${s.planets} worlds, ${s.anomalies} anomalies`, 110, y + 20);
    ctx.fillStyle = s.locked ? '#ff7a6e' : '#5eff9d';
    ctx.font = 'bold 13px monospace';
    ctx.fillText(s.locked ? `LOCKED — survey ${s.unlock} worlds first` : 'OPEN — jump gate ready', 110, y + 40);
    y += 78;
  }
  // Missions column.
  y = 170;
  ctx.fillStyle = '#7ec8f2';
  ctx.font = 'bold 16px monospace';
  ctx.fillText('MISSIONS', 720, y);
  y += 34;
  for (const m of game.missionList) {
    ctx.fillStyle = m.done ? '#5eff9d' : '#dfe8f5';
    ctx.font = '14px monospace';
    ctx.fillText(`${m.done ? '✓' : '○'} ${m.text}`, 740, y);
    y += 28;
  }
  ctx.fillStyle = '#5eff9d';
  ctx.font = 'bold 20px monospace';
  ctx.textAlign = 'center';
  const blink = Math.sin(game.titleT * 3) > -0.2;
  if (blink) ctx.fillText('— PRESS ENTER TO LAUNCH —', VIEW_W / 2, 700);
  ctx.textAlign = 'left';
}

export function drawStation(ctx, game) {
  drawWorld(ctx, game);
  ctx.fillStyle = 'rgba(2, 5, 14, 0.78)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = '#7ec8f2';
  ctx.font = 'bold 30px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('HELIA STATION — DOCKED', VIEW_W / 2, 70);
  ctx.fillStyle = '#dfe8f5';
  ctx.font = '15px monospace';
  ctx.fillText(`Credits: ${game.credits} cr · Samples aboard: ${game.samples} · Fuel ${Math.ceil(game.ship.fuel)}/${game.ship.tankMax} · Hull ${Math.ceil(game.ship.hull)}/${game.ship.hullMax}`, VIEW_W / 2, 100);
  ctx.textAlign = 'left';
  // Services.
  let y = 150;
  ctx.fillStyle = '#ffd94a';
  ctx.font = 'bold 16px monospace';
  ctx.fillText('SERVICES  [1] refuel · [2] repair · [3] sell samples', 90, y);
  y += 30;
  ctx.fillStyle = '#dfe8f5';
  ctx.font = '14px monospace';
  ctx.fillText(`Refuel to full — ${game.refuelCost} cr`, 110, y);
  ctx.fillText(`Repair hull to full — ${game.repairCost} cr`, 110, y + 22);
  ctx.fillText(`Sell ${game.samples} samples — ${game.samples * 15} cr`, 110, y + 44);
  // Upgrades.
  y += 110;
  ctx.fillStyle = '#ffd94a';
  ctx.font = 'bold 16px monospace';
  ctx.fillText('UPGRADES  (click to buy)', 90, y);
  y += 30;
  game.shop.upgrades.forEach((u, i) => {
    const rowY = y + i * 30;
    ctx.fillStyle = u.owned ? '#5eff9d' : u.afford ? '#dfe8f5' : '#5e6a80';
    ctx.font = '14px monospace';
    ctx.fillText(`${u.owned ? '✓' : '○'} ${u.name} — ${u.desc} — ${u.cost} cr`, 110, rowY);
  });
  // Ships.
  y += game.shop.upgrades.length * 30 + 40;
  ctx.fillStyle = '#ffd94a';
  ctx.font = 'bold 16px monospace';
  ctx.fillText('SHIPS  (click to buy / switch)', 90, y);
  y += 30;
  game.shop.ships.forEach((s, i) => {
    const rowY = y + i * 30;
    ctx.fillStyle = s.current ? '#5eff9d' : s.owned ? '#dfe8f5' : s.afford ? '#dfe8f5' : '#5e6a80';
    ctx.font = '14px monospace';
    const tag = s.current ? 'FLYING' : s.owned ? 'OWNED' : `${s.cost} cr`;
    ctx.fillText(`${s.current ? '►' : '○'} ${s.name} — ${s.desc} — tank ${s.tank} · thrust ${s.thrust} — ${tag}`, 110, rowY);
  });
  ctx.fillStyle = '#8a94a8';
  ctx.font = '13px monospace';
  ctx.fillText('Press E or ESC to undock and fly on.', 90, VIEW_H - 40);
}

export function drawComplete(ctx, game) {
  ctx.fillStyle = '#04060f';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#5eff9d';
  ctx.font = 'bold 44px monospace';
  ctx.fillText('GRAND SURVEY COMPLETE', VIEW_W / 2, 200);
  ctx.fillStyle = '#dfe8f5';
  ctx.font = '18px monospace';
  ctx.fillText('Twelve worlds mapped. Five anomalies logged. The deep field is charted.', VIEW_W / 2, 250);
  ctx.font = '16px monospace';
  ctx.fillText(`Time ${clock(game.elapsed)} · Credits earned ${game.creditsEarned} · Samples ${game.samplesTotal}`, VIEW_W / 2, 320);
  ctx.fillText(`Missions ${game.missionsDoneCount}/8 · Hull ${Math.ceil(game.ship.hull)}% · Fuel ${Math.ceil(game.ship.fuel)}%`, VIEW_W / 2, 350);
  ctx.fillStyle = '#ffd94a';
  ctx.font = 'bold 18px monospace';
  ctx.fillText('The Kestrel flies on — press R to start a new expedition.', VIEW_W / 2, 430);
  ctx.textAlign = 'left';
}
