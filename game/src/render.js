// Scene renderer: layered sky, landmark, water, dock, angler, line, fish, weather.
// Everything is drawn with canvas paths — no image assets anywhere.
import { WATERS } from './content.js';
import { VIEW, waterlineY, dockX, water } from './state.js';
import { mulberry32, hashStr, clamp, TAU } from './rng.js';

function grad(ctx, x0, y0, x1, y1, stops) {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  for (const [o, c] of stops) g.addColorStop(o, c);
  return g;
}
export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawSky(ctx, S) {
  const w = water(S), W = VIEW.w, H = VIEW.h, wl = waterlineY();
  const night = S.dayPhase >= 6 || w.id === 'nightbay' || S.mode.id === 'night';
  ctx.fillStyle = grad(ctx, 0, 0, 0, wl, [[0, night ? '#141f3d' : w.sky[0]], [1, night ? '#33477a' : w.sky[1]]]);
  ctx.fillRect(0, 0, W, wl + 2);
  if (night || S.weather.id === 'eclipse') {
    const rng = mulberry32(4242);
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (let i = 0; i < 130; i++) {
      const x = rng() * W, y = rng() * wl * 0.8, r = rng() * 1.6 + 0.4;
      ctx.globalAlpha = 0.35 + 0.65 * Math.abs(Math.sin(S.time * 0.7 + i));
      ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  // Sun / moon travelling with the day phase.
  const frac = clamp(S.dayPhase / 7, 0, 1);
  const sx = W * (0.14 + frac * 0.72), sy = wl * (0.72 - Math.sin(frac * Math.PI) * 0.52);
  const glow = ctx.createRadialGradient(sx, sy, 4, sx, sy, 130);
  glow.addColorStop(0, night ? 'rgba(220,230,255,0.5)' : 'rgba(255,240,190,0.75)');
  glow.addColorStop(1, 'rgba(255,240,190,0)');
  ctx.fillStyle = glow; ctx.fillRect(sx - 140, sy - 140, 280, 280);
  ctx.fillStyle = night ? '#eef2ff' : w.sun;
  ctx.beginPath(); ctx.arc(sx, sy, night ? 26 : 34, 0, TAU); ctx.fill();
  if (night) { ctx.fillStyle = 'rgba(180,195,230,0.5)'; ctx.beginPath(); ctx.arc(sx - 9, sy - 6, 6, 0, TAU); ctx.fill(); }
  if (S.weather.id === 'eclipse') {
    ctx.fillStyle = '#10182e'; ctx.beginPath(); ctx.arc(sx + 16, sy - 8, 32, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(255,220,160,0.9)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(sx, sy, 36, 0, TAU); ctx.stroke();
  }
  // Clouds.
  const rng = mulberry32(hashStr(w.id));
  ctx.fillStyle = night ? 'rgba(40,55,95,0.75)' : 'rgba(255,255,255,0.82)';
  for (let i = 0; i < 7; i++) {
    const cx = ((rng() * W + S.time * (6 + i * 2.4)) % (W + 260)) - 130;
    const cy = 34 + rng() * wl * 0.34, s = 0.7 + rng() * 1.15;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 62 * s, 17 * s, 0, 0, TAU);
    ctx.ellipse(cx - 38 * s, cy + 6 * s, 40 * s, 13 * s, 0, 0, TAU);
    ctx.ellipse(cx + 42 * s, cy + 5 * s, 44 * s, 14 * s, 0, 0, TAU);
    ctx.fill();
  }
  // Far hills, two seeded ridges.
  for (const [layer, alpha, amp] of [[0, 0.45, 0.30], [1, 0.8, 0.20]]) {
    const r2 = mulberry32(hashStr(w.id) + layer * 131);
    ctx.fillStyle = w.hill; ctx.globalAlpha = alpha;
    ctx.beginPath(); ctx.moveTo(0, wl);
    const peaks = 7;
    for (let i = 0; i <= peaks; i++) {
      const x = (W / peaks) * i;
      const y = wl - wl * amp * (0.35 + r2() * 0.85) - layer * 6;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(W, wl); ctx.closePath(); ctx.fill(); ctx.globalAlpha = 1;
  }
  drawLandmark(ctx, S, wl);
}

function drawLandmark(ctx, S, wl) {
  const w = water(S), W = VIEW.w;
  const x = W * 0.86, base = wl + 2;
  ctx.save();
  ctx.fillStyle = 'rgba(24,34,48,0.88)';
  ctx.strokeStyle = 'rgba(24,34,48,0.88)';
  switch (w.landmark) {
    case 'lighthouse': case 'moon': {
      ctx.fillRect(x - 13, base - 150, 26, 150);
      ctx.fillStyle = '#e8eef4'; ctx.fillRect(x - 13, base - 122, 26, 20); ctx.fillRect(x - 13, base - 74, 26, 20);
      ctx.fillStyle = '#ffd24d'; ctx.fillRect(x - 9, base - 168, 18, 18);
      const sweep = Math.sin(S.time * 0.6) * 0.5;
      ctx.fillStyle = 'rgba(255,230,150,0.16)';
      ctx.beginPath(); ctx.moveTo(x, base - 159);
      ctx.lineTo(x - 340, base - 159 + Math.tan(sweep) * 340 - 42);
      ctx.lineTo(x - 340, base - 159 + Math.tan(sweep) * 340 + 42);
      ctx.closePath(); ctx.fill();
      break;
    }
    case 'pagoda': {
      for (let i = 0; i < 4; i++) {
        const tw = 84 - i * 15, ty = base - i * 42;
        ctx.fillRect(x - tw / 2 + 12, ty - 34, tw - 24, 34);
        ctx.beginPath(); ctx.moveTo(x - tw / 2, ty - 32); ctx.lineTo(x, ty - 54); ctx.lineTo(x + tw / 2, ty - 32); ctx.closePath(); ctx.fill();
      }
      ctx.fillRect(x - 2, base - 196, 4, 26);
      break;
    }
    case 'mill': case 'windmill': {
      ctx.beginPath(); ctx.moveTo(x - 30, base); ctx.lineTo(x - 16, base - 118); ctx.lineTo(x + 16, base - 118); ctx.lineTo(x + 30, base); ctx.closePath(); ctx.fill();
      ctx.lineWidth = 7; ctx.lineCap = 'round';
      for (let i = 0; i < 4; i++) {
        const a = S.time * 0.35 + (i * Math.PI) / 2;
        ctx.beginPath(); ctx.moveTo(x, base - 126);
        ctx.lineTo(x + Math.cos(a) * 62, base - 126 + Math.sin(a) * 62); ctx.stroke();
      }
      break;
    }
    case 'crane': case 'chimney': {
      ctx.fillRect(x - 6, base - 170, 12, 170);
      ctx.fillRect(x - 120, base - 170, 190, 10);
      ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x - 96, base - 160); ctx.lineTo(x - 96, base - 96); ctx.stroke();
      ctx.fillRect(x - 112, base - 96, 32, 22);
      break;
    }
    case 'volcano': case 'peak': case 'spire': {
      ctx.beginPath(); ctx.moveTo(x - 150, base); ctx.lineTo(x - 26, base - 190); ctx.lineTo(x + 30, base - 190); ctx.lineTo(x + 150, base); ctx.closePath(); ctx.fill();
      if (w.landmark === 'volcano') {
        ctx.fillStyle = 'rgba(255,120,60,0.85)';
        ctx.beginPath(); ctx.ellipse(x + 2, base - 188, 27, 7, 0, 0, TAU); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.35)';
        for (let i = 0; i < 5; i++) {
          const py = base - 205 - ((S.time * 14 + i * 26) % 110);
          ctx.beginPath(); ctx.arc(x + Math.sin(S.time + i) * 12, py, 9 + i * 3.4, 0, TAU); ctx.fill();
        }
      } else {
        ctx.fillStyle = 'rgba(255,255,255,0.9)';
        ctx.beginPath(); ctx.moveTo(x - 26, base - 190); ctx.lineTo(x + 30, base - 190); ctx.lineTo(x + 8, base - 150); ctx.lineTo(x - 6, base - 162); ctx.closePath(); ctx.fill();
      }
      break;
    }
    case 'mangrove': case 'reeds': {
      ctx.lineWidth = 6; ctx.lineCap = 'round';
      for (let i = -2; i <= 2; i++) {
        const tx = x + i * 44;
        ctx.beginPath(); ctx.moveTo(tx, base); ctx.quadraticCurveTo(tx + 8, base - 70, tx - 4, base - 118); ctx.stroke();
        ctx.fillStyle = 'rgba(30,80,52,0.9)';
        ctx.beginPath(); ctx.ellipse(tx - 4, base - 132, 40, 22, 0, 0, TAU); ctx.fill();
        ctx.fillStyle = 'rgba(24,34,48,0.88)';
      }
      break;
    }
    default: break;
  }
  ctx.restore();
}

function drawWater(ctx, S) {
  const w = water(S), W = VIEW.w, H = VIEW.h, wl = waterlineY();
  ctx.fillStyle = grad(ctx, 0, wl, 0, H, [[0, w.water[0]], [1, w.water[1]]]);
  ctx.fillRect(0, wl, W, H - wl);
  // Light shafts under the surface.
  ctx.save(); ctx.globalAlpha = 0.07; ctx.fillStyle = '#ffffff';
  for (let i = 0; i < 6; i++) {
    const x = ((i * 231 + S.time * 9) % (W + 200)) - 100;
    ctx.beginPath(); ctx.moveTo(x, wl); ctx.lineTo(x + 46, wl); ctx.lineTo(x + 130, H); ctx.lineTo(x + 30, H); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
  // Surface waves + sparkles.
  for (let row = 0; row < 4; row++) {
    ctx.strokeStyle = `rgba(255,255,255,${0.34 - row * 0.07})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let x = 0; x <= W; x += 14) {
      const y = wl + 3 + row * 15 + Math.sin(x * 0.018 + S.time * (1.6 + row * 0.4) + row * 2) * (2.6 - row * 0.4);
      if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  const rng = mulberry32(777);
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  for (let i = 0; i < 42; i++) {
    const x = rng() * W, y = wl + 6 + rng() * (H - wl) * 0.55;
    const tw = Math.abs(Math.sin(S.time * 2.2 + i * 1.7));
    ctx.globalAlpha = tw * 0.65;
    ctx.fillRect(x, y, 9 + tw * 13, 1.8);
  }
  ctx.globalAlpha = 1;
  // Ambient fish shadows cruising below.
  ctx.fillStyle = 'rgba(8,26,40,0.4)';
  for (let i = 0; i < 7; i++) {
    const speed = 14 + i * 5;
    const x = ((S.time * speed + i * 263) % (W + 240)) - 120;
    const y = wl + 60 + (i % 4) * 44 + Math.sin(S.time * 1.3 + i * 2) * 8;
    drawFishShape(ctx, x, y, 15 + (i % 3) * 6, 1, 'rgba(8,26,40,0.4)', S.time * 6 + i);
  }
  // Reeds at the edges.
  ctx.strokeStyle = 'rgba(38,92,58,0.9)'; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
  const r2 = mulberry32(hashStr(w.id) + 9);
  for (let i = 0; i < 26; i++) {
    const side = i < 13 ? 0 : 1;
    const x = side ? W - r2() * 90 : r2() * 60;
    const hgt = 46 + r2() * 66, sway = Math.sin(S.time * 1.4 + i) * 5;
    ctx.beginPath(); ctx.moveTo(x, wl + 16);
    ctx.quadraticCurveTo(x + sway, wl - hgt * 0.6, x + sway * 1.8, wl - hgt); ctx.stroke();
  }
}

export function drawFishShape(ctx, x, y, size, dir, color, wiggle = 0) {
  ctx.save(); ctx.translate(x, y); ctx.scale(dir, 1);
  const tail = Math.sin(wiggle) * size * 0.32;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(0, 0, size, size * 0.46, 0, 0, TAU); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-size * 0.85, 0); ctx.lineTo(-size * 1.5, -size * 0.52 + tail);
  ctx.lineTo(-size * 1.42, tail * 0.4); ctx.lineTo(-size * 1.5, size * 0.52 + tail);
  ctx.closePath(); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-size * 0.1, -size * 0.42); ctx.lineTo(size * 0.28, -size * 0.78); ctx.lineTo(size * 0.5, -size * 0.4);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(10,20,30,0.9)';
  ctx.beginPath(); ctx.arc(size * 0.58, -size * 0.1, Math.max(1.6, size * 0.09), 0, TAU); ctx.fill();
  ctx.restore();
}

function drawDockAndAngler(ctx, S) {
  const wl = waterlineY(), dx = dockX();
  // Dock planks + posts.
  ctx.fillStyle = '#6e4f33';
  ctx.fillRect(0, wl - 16, dx + 96, 13);
  ctx.fillStyle = '#7d5c3c';
  for (let x = 4; x < dx + 92; x += 34) ctx.fillRect(x, wl - 16, 3, 13);
  ctx.fillStyle = '#543c26';
  for (const px of [26, dx - 30, dx + 72]) ctx.fillRect(px, wl - 4, 13, 74);
  // Tackle box + lantern.
  ctx.fillStyle = '#b8452e'; roundRect(ctx, dx - 74, wl - 44, 46, 28, 5); ctx.fill();
  ctx.fillStyle = '#8f3220'; ctx.fillRect(dx - 74, wl - 36, 46, 5);
  const flicker = 0.75 + Math.sin(S.time * 9) * 0.12 + Math.sin(S.time * 23) * 0.06;
  ctx.fillStyle = `rgba(255,205,110,${0.28 * flicker})`;
  ctx.beginPath(); ctx.arc(dx + 66, wl - 52, 42, 0, TAU); ctx.fill();
  ctx.fillStyle = '#2c3542'; ctx.fillRect(dx + 58, wl - 72, 16, 40);
  ctx.fillStyle = '#ffd98a'; ctx.fillRect(dx + 61, wl - 64, 10, 22);

  // Angler: hooded silhouette, rod bends with tension / aim.
  const ax = dx + 18, ay = wl - 16;
  const tension = S.fish ? S.fish.tension : 0;
  const lean = S.phase === 'fight' ? clamp(tension / 100, 0, 1) * 0.16 : Math.sin(S.time * 1.1) * 0.02;
  ctx.save(); ctx.translate(ax, ay); ctx.rotate(-lean);
  ctx.fillStyle = '#22314a';
  ctx.beginPath(); ctx.ellipse(0, -52, 17, 34, 0.08, 0, TAU); ctx.fill();        // coat
  ctx.fillStyle = '#f0c8a0'; ctx.beginPath(); ctx.arc(5, -94, 12.5, 0, TAU); ctx.fill(); // face
  ctx.fillStyle = '#31486b';
  ctx.beginPath(); ctx.arc(3, -98, 14, Math.PI * 0.95, Math.PI * 2.05); ctx.fill(); // hood
  ctx.fillRect(-11, -100, 30, 6);
  ctx.strokeStyle = '#22314a'; ctx.lineWidth = 10; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-2, -22); ctx.lineTo(-9, 0); ctx.stroke();          // legs
  ctx.beginPath(); ctx.moveTo(6, -22); ctx.lineTo(15, 0); ctx.stroke();
  ctx.strokeStyle = '#2c405e'; ctx.lineWidth = 8;
  ctx.beginPath(); ctx.moveTo(6, -72); ctx.lineTo(30, -58); ctx.stroke();         // arm to rod
  ctx.restore();

  // Rod: quadratic bend grows with tension (or aim power).
  const handX = ax + 30, handY = ay - 58;
  const bend = S.phase === 'fight' ? clamp(tension / 100, 0, 1) : S.phase === 'aim' ? S.aimPower / 220 : 0.12;
  const tipX = handX + 128 - bend * 34, tipY = handY - 96 + bend * 58;
  ctx.strokeStyle = '#3a2c1c'; ctx.lineWidth = 4.4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(handX - 16, handY + 12);
  ctx.quadraticCurveTo(handX + 74, handY - 84 + bend * 30, tipX, tipY); ctx.stroke();
  ctx.strokeStyle = 'rgba(230,240,250,0.85)'; ctx.lineWidth = 1.4;
  for (let i = 1; i <= 4; i++) {
    const t = i / 5;
    const gx = (1 - t) * (1 - t) * (handX - 16) + 2 * (1 - t) * t * (handX + 74) + t * t * tipX;
    const gy = (1 - t) * (1 - t) * (handY + 12) + 2 * (1 - t) * t * (handY - 84 + bend * 30) + t * t * tipY;
    ctx.beginPath(); ctx.arc(gx, gy, 3.2, 0, TAU); ctx.stroke();
  }
  return { tipX, tipY };
}

function drawLineAndBobber(ctx, S, tip) {
  const wl = waterlineY();
  let end = null;
  if (S.phase === 'fight' && S.fish) end = { x: S.fish.x, y: S.fish.y - 6 };
  else if (S.bobber) end = { x: S.bobber.x, y: S.bobber.y + (S.bobber.bob || 0) };
  else if (S.phase === 'catch' && S.lastCatch) end = { x: dockX() + 90, y: wl - 120 };
  if (!end) return;
  const slack = S.phase === 'fight' ? clamp(1 - S.fish.tension / 90, 0.05, 1) : 0.55;
  const midX = (tip.tipX + end.x) / 2, midY = Math.max(tip.tipY, end.y) + slack * 54;
  ctx.strokeStyle = S.fish && S.fish.tension > 92 ? 'rgba(255,120,110,0.95)' : 'rgba(240,248,255,0.88)';
  ctx.lineWidth = 1.7;
  ctx.beginPath(); ctx.moveTo(tip.tipX, tip.tipY);
  ctx.quadraticCurveTo(midX, midY, end.x, end.y); ctx.stroke();
  if (S.bobber && S.phase !== 'fight') {
    const by = S.bobber.y + (S.bobber.bob || 0);
    ctx.fillStyle = '#e8452e'; ctx.beginPath(); ctx.arc(S.bobber.x, by, 7.5, Math.PI, TAU); ctx.fill();
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(S.bobber.x, by, 7.5, 0, Math.PI); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 1.6;
    const ripple = 12 + ((S.time * 16) % 26);
    ctx.beginPath(); ctx.ellipse(S.bobber.x, wl + 3, ripple, ripple * 0.24, 0, 0, TAU); ctx.stroke();
    if (S.phase === 'bite') {
      ctx.fillStyle = '#ffd24d';
      ctx.font = '900 44px system-ui, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('!', S.bobber.x, by - 30 + Math.sin(S.time * 18) * 4);
    }
  }
}

function drawFightFish(ctx, S) {
  if (S.phase !== 'fight' || !S.fish) return;
  const f = S.fish, wl = waterlineY();
  const size = clamp(20 + f.kg * 2.1, 22, 58);
  const leap = f.leapT > 0 ? Math.sin((0.55 - f.leapT) / 0.55 * Math.PI) * 92 : 0;
  const dir = f.vx >= 0 ? 1 : -1;
  ctx.save();
  ctx.globalAlpha = 0.96;
  drawFishShape(ctx, f.x, f.y - leap, size, dir, f.species.color, S.time * (f.bursting ? 16 : 7));
  // Stripes + glow for rarities.
  if (f.species.rarity >= 2) {
    ctx.strokeStyle = f.species.boss ? 'rgba(255,210,77,0.85)' : 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.ellipse(f.x, f.y - leap, size * 1.22, size * 0.62, 0, 0, TAU); ctx.stroke();
  }
  ctx.restore();
  if (f.bursting) {
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    ctx.font = '700 13px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(f.behaviour.name.toUpperCase() + ' RUN!', f.x, Math.min(f.y, wl) - size - 16);
  }
}

function drawWeatherFx(ctx, S) {
  const W = VIEW.w, H = VIEW.h, id = S.weather.id;
  if (id === 'drizzle' || id === 'downpour' || id === 'gale') {
    const n = id === 'downpour' ? 190 : 90;
    ctx.strokeStyle = 'rgba(190,220,245,0.55)'; ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (let i = 0; i < n; i++) {
      const x = ((i * 173 + S.time * (id === 'gale' ? 620 : 260)) % (W + 120)) - 60;
      const y = ((i * 311 + S.time * 780) % H);
      ctx.moveTo(x, y); ctx.lineTo(x - (id === 'gale' ? 16 : 5), y + 17);
    }
    ctx.stroke();
  } else if (id === 'frost') {
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    for (let i = 0; i < 110; i++) {
      const x = ((i * 149 + Math.sin(S.time + i) * 26 + S.time * 22) % W);
      const y = ((i * 271 + S.time * 66) % H);
      ctx.beginPath(); ctx.arc(x, y, 1.8 + (i % 3), 0, TAU); ctx.fill();
    }
  } else if (id === 'fog') {
    for (let i = 0; i < 5; i++) {
      const y = VIEW.h * (0.3 + i * 0.13);
      const x = Math.sin(S.time * 0.11 + i * 1.8) * 90;
      ctx.fillStyle = 'rgba(235,242,248,0.20)';
      ctx.beginPath(); ctx.ellipse(W / 2 + x, y, W * 0.62, 40, 0, 0, TAU); ctx.fill();
    }
  } else if (id === 'heat') {
    ctx.fillStyle = 'rgba(255,190,90,0.10)'; ctx.fillRect(0, 0, W, H);
  }
}

export function drawScene(ctx, S) {
  ctx.save();
  if (S.shake > 0) ctx.translate((Math.random() - 0.5) * S.shake, (Math.random() - 0.5) * S.shake);
  drawSky(ctx, S);
  drawWater(ctx, S);
  drawFightFish(ctx, S);
  const tip = drawDockAndAngler(ctx, S);
  drawLineAndBobber(ctx, S, tip);
  // Aim trajectory preview.
  if (S.screen === 'play' && S.phase === 'aim') {
    const wl = waterlineY();
    const targetX = dockX() + 140 + (S.aimPower / 100) * (VIEW.w - dockX() - 260);
    ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 2; ctx.setLineDash([5, 8]);
    ctx.beginPath(); ctx.moveTo(tip.tipX, tip.tipY);
    ctx.quadraticCurveTo((tip.tipX + targetX) / 2, wl - 250, targetX, wl - 4); ctx.stroke();
    ctx.setLineDash([]);
    ctx.strokeStyle = 'rgba(255,210,77,0.9)';
    ctx.beginPath(); ctx.ellipse(targetX, wl + 2, 24, 6, 0, 0, TAU); ctx.stroke();
  }
  S.particles.draw(ctx);
  drawWeatherFx(ctx, S);
  ctx.restore();
  if (S.flash > 0) {
    ctx.fillStyle = `rgba(255,244,200,${S.flash * 0.5})`;
    ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  }
  // Vignette.
  const vg = ctx.createRadialGradient(VIEW.w / 2, VIEW.h / 2, VIEW.h * 0.42, VIEW.w / 2, VIEW.h / 2, VIEW.h * 0.95);
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(4,10,20,0.42)');
  ctx.fillStyle = vg; ctx.fillRect(0, 0, VIEW.w, VIEW.h);
}
export { WATERS };
