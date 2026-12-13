// Dawnlight Angler — the painted lake. Everything is drawn with canvas
// paths at 1280x720: a sky that travels from dawn gold to dusk violet,
// layered mountains and pines, glittering water, a wooden dock, the
// angler, and eight fish species each with its own silhouette and pattern.

import { clamp, lerp, makeRng, mixColor } from './utils.js';

export const W = 1280;
export const H = 720;
export const HORIZON = 428;

// Fixed decoration, seeded once so the lake is the same lake every frame.
const decor = (() => {
  const rng = makeRng(20261213);
  const stars = Array.from({ length: 90 }, () => ({ x: rng() * W, y: rng() * 260, r: 0.6 + rng() * 1.5, p: rng() * 6.28 }));
  const pinesFar = Array.from({ length: 70 }, (_, i) => ({ x: i * 19 + rng() * 10, h: 26 + rng() * 44 }));
  const pinesNear = Array.from({ length: 46 }, (_, i) => ({ x: i * 29 + rng() * 14, h: 40 + rng() * 66 }));
  const reeds = Array.from({ length: 64 }, () => ({
    x: rng() * W, h: 46 + rng() * 92, lean: (rng() - 0.5) * 22, p: rng() * 6.28, head: rng() > 0.55,
  }));
  const sparkles = Array.from({ length: 130 }, () => ({ x: rng(), y: rng(), p: rng() * 6.28, w: 6 + rng() * 26 }));
  const clouds = Array.from({ length: 9 }, () => ({ x: rng() * W, y: 36 + rng() * 170, s: 0.6 + rng() * 1.1, v: 2 + rng() * 5 }));
  const lilies = Array.from({ length: 16 }, () => ({ x: 380 + rng() * 860, y: 500 + rng() * 190, r: 12 + rng() * 26, flower: rng() > 0.6 }));
  return { stars, pinesFar, pinesNear, reeds, sparkles, clouds, lilies };
})();

// The day's palette: [skyTop, skyMid, skyLow, waterTop, waterDeep, hill, sun]
const PALETTES = [
  { at: 6, sky: ['#2e3a67', '#7a5a8c', '#f2a65a'], water: ['#cf8262', '#1d4258'], hill: '#3a4470', sun: '#ffd98a' },
  { at: 8, sky: ['#4a7fb5', '#8fc3dd', '#f7d9a0'], water: ['#7fb8c9', '#1f4d5e'], hill: '#46617a', sun: '#fff3c4' },
  { at: 12, sky: ['#3d8bc2', '#a5d8e8', '#eaf6ef'], water: ['#6fc3cf', '#155263'], hill: '#3f6b5e', sun: '#ffffff' },
  { at: 16, sky: ['#4a7fb5', '#c9a86a', '#f7c873'], water: ['#d9a05f', '#234f5e'], hill: '#42566b', sun: '#ffe9a8' },
  { at: 19, sky: ['#241f4e', '#6b3a6e', '#e4572e'], water: ['#9c5a62', '#16283f'], hill: '#2c2a52', sun: '#ff9a5a' },
];

export function paletteFor(hour) {
  let a = PALETTES[0];
  let b = PALETTES[PALETTES.length - 1];
  for (let i = 0; i < PALETTES.length - 1; i++) {
    if (hour >= PALETTES[i].at && hour <= PALETTES[i + 1].at) { a = PALETTES[i]; b = PALETTES[i + 1]; break; }
  }
  const t = clamp((hour - a.at) / Math.max(0.001, b.at - a.at), 0, 1);
  return {
    sky: a.sky.map((c, i) => mixColor(c, b.sky[i], t)),
    water: a.water.map((c, i) => mixColor(c, b.water[i], t)),
    hill: mixColor(a.hill, b.hill, t),
    sun: mixColor(a.sun, b.sun, t),
    dusk: clamp((hour - 16.5) / 2.5, 0, 1) + clamp((7 - hour) / 1.2, 0, 1) * 0.7,
  };
}

// Where a cast of `dist` metres lands on screen: farther is right and up.
export function castPoint(dist) {
  return { x: 330 + dist * 19.2, y: 608 - dist * 3.55 };
}
export function distForX(x) {
  return clamp((x - 330) / 19.2, 6, 46);
}

export function drawSky(ctx, state, t) {
  const pal = paletteFor(state.hour);
  const grad = ctx.createLinearGradient(0, 0, 0, HORIZON + 30);
  grad.addColorStop(0, pal.sky[0]);
  grad.addColorStop(0.55, pal.sky[1]);
  grad.addColorStop(1, pal.sky[2]);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, HORIZON + 30);

  // Stars fade in at the day's two dark ends.
  if (pal.dusk > 0.15) {
    ctx.fillStyle = '#ffffff';
    for (const s of decor.stars) {
      ctx.globalAlpha = clamp(pal.dusk, 0, 1) * (0.35 + 0.65 * Math.abs(Math.sin(t * 0.7 + s.p)));
      ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, 6.29); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  // The sun rides an arc from the left reeds to the right pines.
  const sunT = clamp((state.hour - 6) / 13, 0, 1);
  const sunX = lerp(210, 1080, sunT);
  const sunY = HORIZON - 26 - Math.sin(sunT * Math.PI) * 265;
  const glow = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 190);
  glow.addColorStop(0, pal.sun);
  glow.addColorStop(0.18, 'rgba(255,190,110,0.55)');
  glow.addColorStop(1, 'rgba(255,170,90,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(sunX - 200, sunY - 200, 400, 400);
  ctx.fillStyle = pal.sun;
  ctx.beginPath(); ctx.arc(sunX, sunY, 30, 0, 6.29); ctx.fill();
  state._sun = { x: sunX, y: sunY };

  // Drifting clouds, tinted by the hour.
  for (const c of decor.clouds) {
    const cx = ((c.x + t * c.v) % (W + 320)) - 160;
    ctx.fillStyle = state.weather === 'rain' ? 'rgba(70,80,105,0.75)' : 'rgba(255,244,230,0.52)';
    blob(ctx, cx, c.y, 52 * c.s, 17 * c.s);
    blob(ctx, cx + 42 * c.s, c.y + 6 * c.s, 38 * c.s, 14 * c.s);
    blob(ctx, cx - 44 * c.s, c.y + 8 * c.s, 34 * c.s, 12 * c.s);
  }

  // Birds crossing at dawn and dusk.
  if (state.hour < 9 || state.hour > 16.5) {
    ctx.strokeStyle = 'rgba(30,34,60,0.75)';
    ctx.lineWidth = 2.2;
    for (let i = 0; i < 5; i++) {
      const bx = ((t * 26 + i * 150) % (W + 200)) - 100;
      const by = 92 + i * 26 + Math.sin(t * 1.3 + i) * 7;
      const flap = Math.sin(t * 7 + i * 1.7) * 5;
      ctx.beginPath();
      ctx.moveTo(bx - 11, by + flap);
      ctx.quadraticCurveTo(bx - 3, by - 4, bx, by);
      ctx.quadraticCurveTo(bx + 3, by - 4, bx + 11, by + flap);
      ctx.stroke();
    }
  }
  return pal;
}

function blob(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, 6.29);
  ctx.fill();
}

export function drawMountains(ctx, pal) {
  // Two ridge lines, snow on the far one, then pine silhouettes.
  ridge(ctx, [[0, 350], [150, 238], [300, 322], [470, 205], [640, 318], [800, 228], [960, 330], [1120, 242], [1280, 336]], mixColor('#5a6b96', '#23234a', pal.dusk * 0.6));
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for (const [x, y] of [[470, 205], [800, 228], [150, 238]]) {
    ctx.beginPath();
    ctx.moveTo(x - 26, y + 30); ctx.lineTo(x, y); ctx.lineTo(x + 26, y + 30);
    ctx.lineTo(x + 9, y + 22); ctx.lineTo(x, y + 32); ctx.lineTo(x - 10, y + 21);
    ctx.closePath(); ctx.fill();
  }
  ridge(ctx, [[0, 408], [190, 318], [380, 392], [580, 306], [780, 398], [980, 322], [1280, 402]], pal.hill);
  ctx.fillStyle = mixColor('#2e4d43', '#1a2440', pal.dusk * 0.55);
  for (const p of decor.pinesFar) pine(ctx, p.x, HORIZON + 4, p.h);
  ctx.fillStyle = mixColor('#1f3d33', '#121c33', pal.dusk * 0.55);
  for (const p of decor.pinesNear) pine(ctx, p.x, HORIZON + 12, p.h);
}

function ridge(ctx, points, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, HORIZON + 14);
  for (const [x, y] of points) ctx.lineTo(x, y);
  ctx.lineTo(W, HORIZON + 14);
  ctx.closePath();
  ctx.fill();
}

function pine(ctx, x, baseY, h) {
  const w = h * 0.34;
  ctx.beginPath();
  ctx.moveTo(x, baseY - h);
  ctx.lineTo(x + w * 0.55, baseY - h * 0.55);
  ctx.lineTo(x + w * 0.32, baseY - h * 0.55);
  ctx.lineTo(x + w * 0.72, baseY - h * 0.18);
  ctx.lineTo(x + w * 0.2, baseY - h * 0.18);
  ctx.lineTo(x + w * 0.2, baseY);
  ctx.lineTo(x - w * 0.2, baseY);
  ctx.lineTo(x - w * 0.2, baseY - h * 0.18);
  ctx.lineTo(x - w * 0.72, baseY - h * 0.18);
  ctx.lineTo(x - w * 0.32, baseY - h * 0.55);
  ctx.lineTo(x - w * 0.55, baseY - h * 0.55);
  ctx.closePath();
  ctx.fill();
}

export function drawWater(ctx, state, pal, t) {
  const grad = ctx.createLinearGradient(0, HORIZON, 0, H);
  grad.addColorStop(0, pal.water[0]);
  grad.addColorStop(0.3, mixColor(pal.water[0], pal.water[1], 0.78));
  grad.addColorStop(1, pal.water[1]);
  ctx.fillStyle = grad;
  ctx.fillRect(0, HORIZON, W, H - HORIZON);

  // Sun glitter path under the sun.
  const sun = state._sun || { x: 640, y: 200 };
  for (const s of decor.sparkles) {
    const y = HORIZON + 8 + s.y * (H - HORIZON - 20);
    const spread = 40 + (y - HORIZON) * 0.55;
    const x = sun.x + (s.x - 0.5) * 2 * spread + Math.sin(t * 1.6 + s.p) * 7;
    const tw = 0.25 + 0.75 * Math.abs(Math.sin(t * 2.1 + s.p));
    ctx.globalAlpha = 0.5 * tw;
    ctx.fillStyle = pal.sun;
    const wdt = s.w * (0.4 + (y - HORIZON) / (H - HORIZON));
    ctx.fillRect(x - wdt / 2, y, wdt, 2.4);
  }
  ctx.globalAlpha = 1;

  // Gentle wave strokes across the whole lake.
  ctx.strokeStyle = 'rgba(255,255,255,0.16)';
  ctx.lineWidth = 1.6;
  for (let row = 0; row < 9; row++) {
    const y = HORIZON + 26 + row * 32;
    ctx.beginPath();
    for (let x = 0; x <= W; x += 32) {
      const yy = y + Math.sin(x * 0.02 + t * (0.9 + row * 0.12) + row * 2.1) * 2.6;
      if (x === 0) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }

  // Lily pads near the reeds.
  if (state.spot === 'reeds') {
    for (const l of decor.lilies) {
      ctx.fillStyle = 'rgba(46,110,72,0.85)';
      ctx.beginPath();
      ctx.ellipse(l.x, l.y, l.r, l.r * 0.34, 0, 0.35, 5.95);
      ctx.lineTo(l.x, l.y);
      ctx.closePath(); ctx.fill();
      if (l.flower) {
        ctx.fillStyle = '#f7b8c8';
        for (let p = 0; p < 5; p++) {
          const a = (p / 5) * 6.28;
          blob(ctx, l.x + Math.cos(a) * 6, l.y - 4 + Math.sin(a) * 3, 6, 4);
        }
        ctx.fillStyle = '#ffd98a';
        ctx.beginPath(); ctx.arc(l.x, l.y - 4, 3.4, 0, 6.29); ctx.fill();
      }
    }
  }

  // The sunken jetty's posts when that spot is chosen.
  if (state.spot === 'jetty') {
    ctx.fillStyle = 'rgba(74,54,38,0.92)';
    for (const [x, h] of [[700, 52], [790, 68], [885, 46], [975, 60]]) {
      ctx.fillRect(x, 540 - h, 15, h + 26);
      ctx.fillRect(x - 4, 540 - h, 23, 9);
    }
    ctx.save();
    ctx.translate(838, 498);
    ctx.rotate(0.045);
    ctx.fillRect(-190, -8, 380, 13);
    ctx.restore();
  }

  // Weather dressing: rain rings, breeze streaks, mist bands.
  if (state.weather === 'rain') {
    ctx.strokeStyle = 'rgba(220,240,255,0.55)';
    ctx.lineWidth = 1.4;
    const rng = makeRng(Math.floor(t * 7) + 99);
    for (let i = 0; i < 46; i++) {
      const x = rng() * W;
      const y = HORIZON + 20 + rng() * (H - HORIZON - 40);
      const r = 3 + rng() * 9;
      ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.32, 0, 0, 6.29); ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(210,230,250,0.4)';
    ctx.beginPath();
    const rng2 = makeRng(Math.floor(t * 24) + 7);
    for (let i = 0; i < 90; i++) {
      const x = rng2() * W;
      const y = rng2() * H;
      ctx.moveTo(x, y); ctx.lineTo(x - 5, y + 17);
    }
    ctx.stroke();
  }
  if (state.weather === 'mist') {
    for (let i = 0; i < 5; i++) {
      const y = HORIZON - 16 + i * 34;
      const off = Math.sin(t * 0.16 + i * 1.8) * 60;
      const g = ctx.createLinearGradient(0, y - 22, 0, y + 22);
      g.addColorStop(0, 'rgba(240,246,250,0)');
      g.addColorStop(0.5, 'rgba(240,246,250,0.42)');
      g.addColorStop(1, 'rgba(240,246,250,0)');
      ctx.fillStyle = g;
      ctx.fillRect(off - 80, y - 22, W + 160, 44);
    }
  }
}

export function drawRipples(ctx, ripples) {
  for (const r of ripples) {
    ctx.globalAlpha = clamp(1 - r.age / r.life, 0, 1) * 0.75;
    ctx.strokeStyle = r.color || '#ffffff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(r.x, r.y, r.r, r.r * 0.3, 0, 0, 6.29);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

export function drawParticles(ctx, particles) {
  for (const p of particles) {
    ctx.globalAlpha = clamp(1 - p.age / p.life, 0, 1);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, 6.29);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

// A fish, drawn facing right, centred at (x, y), `len` pixels nose to tail.
export function drawFish(ctx, x, y, len, species, opts = {}) {
  const { angle = 0, flip = false, alpha = 1, wag = 0, silhouette = false } = opts;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  if (flip) ctx.scale(-1, 1);
  ctx.globalAlpha = alpha;
  const L = len;
  const bodyH = species.pattern === 'pike' ? L * 0.17 : L * 0.3;
  const tailWag = Math.sin(wag) * L * 0.07;
  const body = silhouette ? 'rgba(16,42,54,0.55)' : species.body;
  const belly = silhouette ? 'rgba(16,42,54,0.4)' : species.belly;
  const fin = silhouette ? 'rgba(16,42,54,0.5)' : species.fin;

  // Tail fin, wagging.
  ctx.fillStyle = fin;
  ctx.beginPath();
  ctx.moveTo(-L * 0.38, 0);
  ctx.lineTo(-L * 0.56, -bodyH * 0.95 + tailWag);
  ctx.lineTo(-L * 0.5, tailWag * 0.6);
  ctx.lineTo(-L * 0.56, bodyH * 0.95 + tailWag);
  ctx.closePath(); ctx.fill();

  // Dorsal fin.
  ctx.beginPath();
  ctx.moveTo(-L * 0.16, -bodyH * 0.72);
  ctx.quadraticCurveTo(L * 0.02, -bodyH * 1.45, L * 0.2, -bodyH * 0.66);
  ctx.quadraticCurveTo(L * 0.02, -bodyH * 0.86, -L * 0.16, -bodyH * 0.72);
  ctx.fill();

  // Body: a tapered teardrop, longer and lower for the pike.
  const grad = ctx.createLinearGradient(0, -bodyH, 0, bodyH);
  grad.addColorStop(0, body);
  grad.addColorStop(0.62, body);
  grad.addColorStop(1, belly);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(L * 0.5, 0);
  ctx.quadraticCurveTo(L * 0.34, -bodyH, L * 0.02, -bodyH * 0.94);
  ctx.quadraticCurveTo(-L * 0.3, -bodyH * 0.8, -L * 0.42, 0);
  ctx.quadraticCurveTo(-L * 0.3, bodyH * 0.8, L * 0.02, bodyH * 0.94);
  ctx.quadraticCurveTo(L * 0.34, bodyH, L * 0.5, 0);
  ctx.fill();

  if (!silhouette) drawPattern(ctx, species, L, bodyH);

  // Pectoral fin.
  ctx.fillStyle = fin;
  ctx.globalAlpha = alpha * 0.9;
  ctx.beginPath();
  ctx.moveTo(L * 0.16, bodyH * 0.28);
  ctx.quadraticCurveTo(L * 0.02, bodyH * 1.05, -L * 0.1, bodyH * 0.9);
  ctx.quadraticCurveTo(L * 0.04, bodyH * 0.45, L * 0.16, bodyH * 0.28);
  ctx.fill();
  ctx.globalAlpha = alpha;

  // Gill curve and eye.
  ctx.strokeStyle = 'rgba(20,30,40,0.35)';
  ctx.lineWidth = Math.max(1.4, L * 0.016);
  ctx.beginPath();
  ctx.arc(L * 0.24, 0, bodyH * 0.78, -1.15, 1.15);
  ctx.stroke();
  if (!silhouette) {
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(L * 0.36, -bodyH * 0.28, L * 0.045, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#16222e';
    ctx.beginPath(); ctx.arc(L * 0.375, -bodyH * 0.28, L * 0.026, 0, 6.29); ctx.fill();
    // Mouth.
    ctx.strokeStyle = 'rgba(20,30,40,0.5)';
    ctx.beginPath();
    ctx.arc(L * 0.46, bodyH * 0.12, L * 0.045, 0.4, 2.2);
    ctx.stroke();
  }
  ctx.restore();
}

function drawPattern(ctx, species, L, bodyH) {
  ctx.save();
  // Clip to the body so markings never spill into the water.
  ctx.beginPath();
  ctx.moveTo(L * 0.5, 0);
  ctx.quadraticCurveTo(L * 0.34, -bodyH, L * 0.02, -bodyH * 0.94);
  ctx.quadraticCurveTo(-L * 0.3, -bodyH * 0.8, -L * 0.42, 0);
  ctx.quadraticCurveTo(-L * 0.3, bodyH * 0.8, L * 0.02, bodyH * 0.94);
  ctx.quadraticCurveTo(L * 0.34, bodyH, L * 0.5, 0);
  ctx.clip();
  ctx.fillStyle = species.stripe;
  switch (species.pattern) {
    case 'bars':
      ctx.globalAlpha = 0.75;
      for (let i = 0; i < 5; i++) ctx.fillRect(L * (0.22 - i * 0.13), -bodyH, L * 0.055, bodyH * 2);
      break;
    case 'stripe':
      ctx.globalAlpha = 0.8;
      ctx.beginPath();
      ctx.ellipse(0, 0, L * 0.46, bodyH * 0.3, 0, 0, 6.29);
      ctx.fill();
      break;
    case 'spots': {
      const rng = makeRng(777);
      ctx.globalAlpha = 0.75;
      for (let i = 0; i < 42; i++) {
        ctx.beginPath();
        ctx.arc((rng() - 0.45) * L * 0.85, (rng() - 0.5) * bodyH * 1.7, L * (0.014 + rng() * 0.02), 0, 6.29);
        ctx.fill();
      }
      ctx.globalAlpha = 0.55;
      ctx.fillRect(-L * 0.45, -bodyH * 0.14, L * 0.95, bodyH * 0.28);
      break;
    }
    case 'scales': {
      ctx.strokeStyle = species.stripe;
      ctx.globalAlpha = 0.5;
      ctx.lineWidth = Math.max(1.2, L * 0.012);
      for (let row = -2; row <= 2; row++) {
        for (let i = 0; i < 7; i++) {
          ctx.beginPath();
          ctx.arc(L * (0.3 - i * 0.11) + (row % 2) * L * 0.05, row * bodyH * 0.38, L * 0.055, 0.15, Math.PI - 0.15);
          ctx.stroke();
        }
      }
      break;
    }
    case 'koi': {
      ctx.globalAlpha = 0.95;
      blob(ctx, L * 0.18, -bodyH * 0.35, L * 0.17, bodyH * 0.62);
      blob(ctx, -L * 0.14, bodyH * 0.3, L * 0.15, bodyH * 0.58);
      blob(ctx, -L * 0.34, -bodyH * 0.25, L * 0.1, bodyH * 0.45);
      blob(ctx, L * 0.4, bodyH * 0.3, L * 0.08, bodyH * 0.4);
      // The lantern glow.
      const g = ctx.createRadialGradient(0, 0, 2, 0, 0, L * 0.55);
      g.addColorStop(0, 'rgba(255,170,80,0.4)');
      g.addColorStop(1, 'rgba(255,170,80,0)');
      ctx.fillStyle = g;
      ctx.fillRect(-L * 0.6, -bodyH * 1.4, L * 1.2, bodyH * 2.8);
      break;
    }
    case 'whiskers':
      ctx.globalAlpha = 0.35;
      blob(ctx, -L * 0.05, -bodyH * 0.4, L * 0.3, bodyH * 0.5);
      break;
    case 'pike': {
      const rng = makeRng(4242);
      ctx.globalAlpha = 0.8;
      for (let i = 0; i < 26; i++) {
        ctx.beginPath();
        ctx.ellipse((rng() - 0.45) * L * 0.88, (rng() - 0.5) * bodyH * 1.5, L * 0.035, bodyH * 0.16, 0, 0, 6.29);
        ctx.fill();
      }
      break;
    }
    default:
      ctx.globalAlpha = 0.45;
      ctx.fillRect(-L * 0.45, -bodyH * 0.1, L * 0.95, bodyH * 0.2);
  }
  ctx.restore();

  if (species.pattern === 'whiskers') {
    ctx.strokeStyle = species.belly;
    ctx.lineWidth = Math.max(1.6, L * 0.018);
    ctx.lineCap = 'round';
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(L * 0.47, bodyH * 0.1);
      ctx.quadraticCurveTo(L * 0.62, bodyH * (0.1 + 0.35 * s), L * 0.58, bodyH * (0.35 + 0.75 * s));
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(L * 0.45, bodyH * 0.22);
      ctx.quadraticCurveTo(L * 0.56, bodyH * (0.4 + 0.4 * s), L * 0.5, bodyH * (0.7 + 0.7 * s));
      ctx.stroke();
    }
  }
}

// The dock, the angler and the bending rod. Returns the rod tip so the
// caller can draw the line from exactly the right place.
export function drawDockAndAngler(ctx, state, t) {
  // Dock planks reaching in from the left bank.
  ctx.fillStyle = '#6b4a2f';
  ctx.beginPath();
  ctx.moveTo(0, 592); ctx.lineTo(318, 566); ctx.lineTo(318, 592); ctx.lineTo(0, 640);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(40,24,12,0.55)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 7; i++) {
    const x = 18 + i * 44;
    ctx.beginPath();
    ctx.moveTo(x, 590 - i * 3.4);
    ctx.lineTo(x, 634 - i * 5.4);
    ctx.stroke();
  }
  ctx.fillStyle = '#54381f';
  ctx.fillRect(286, 566, 17, 96);
  ctx.fillRect(96, 584, 17, 92);
  // A bucket and a tackle box keeping the angler company.
  ctx.fillStyle = '#b5524a';
  ctx.beginPath();
  ctx.moveTo(150, 560); ctx.lineTo(186, 560); ctx.lineTo(181, 590); ctx.lineTo(155, 590);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#7c352f';
  ctx.beginPath(); ctx.arc(168, 560, 18, Math.PI, 0); ctx.stroke();
  ctx.fillStyle = '#2e6b62';
  ctx.fillRect(96, 552, 46, 26);
  ctx.fillStyle = '#f2c14e';
  ctx.fillRect(112, 552, 13, 8);

  // Dock lantern, lit when owned or when dusk falls.
  const lit = state.upgrades.lantern > 0 || state.hour > 16.8 || state.hour < 6.8;
  ctx.fillStyle = '#3a2c1c';
  ctx.fillRect(300, 492, 7, 76);
  ctx.fillRect(288, 484, 31, 8);
  if (lit) {
    const g = ctx.createRadialGradient(303, 508, 2, 303, 508, 86);
    g.addColorStop(0, 'rgba(255,196,96,0.85)');
    g.addColorStop(1, 'rgba(255,170,80,0)');
    ctx.fillStyle = g;
    ctx.fillRect(210, 415, 190, 190);
  }
  ctx.fillStyle = lit ? '#ffd98a' : '#8a94a4';
  ctx.fillRect(292, 494, 23, 28);
  ctx.strokeStyle = '#3a2c1c';
  ctx.lineWidth = 2.4;
  ctx.strokeRect(292, 494, 23, 28);

  // The angler: teal jacket, orange scarf, wide hat, leaning into the fight.
  const lean = state.phase === 'fight' ? clamp(state.fight.tension, 0, 1) * 0.16
    : state.phase === 'charge' ? -0.1 - state.power * 0.12
    : Math.sin(t * 0.8) * 0.015;
  const hipX = 238;
  const hipY = 512;
  ctx.save();
  ctx.translate(hipX, hipY);
  ctx.rotate(lean);
  // Legs and boots.
  ctx.strokeStyle = '#33415e';
  ctx.lineWidth = 13;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-13, 52); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(2, 0); ctx.lineTo(17, 50); ctx.stroke();
  ctx.fillStyle = '#4a3220';
  ctx.fillRect(-26, 50, 24, 9);
  ctx.fillRect(10, 48, 25, 9);
  // Jacket.
  ctx.fillStyle = '#1f7a6d';
  ctx.beginPath();
  ctx.moveTo(-17, 6);
  ctx.quadraticCurveTo(-20, -44, -6, -58);
  ctx.lineTo(15, -58);
  ctx.quadraticCurveTo(24, -30, 18, 6);
  ctx.quadraticCurveTo(0, 13, -17, 6);
  ctx.fill();
  ctx.fillStyle = '#17635a';
  ctx.fillRect(-3, -58, 5, 66);
  // Scarf, fluttering a little.
  ctx.fillStyle = '#e4572e';
  ctx.beginPath();
  ctx.ellipse(4, -56, 15, 7, 0.15, 0, 6.29);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-8, -54);
  ctx.quadraticCurveTo(-30, -46 + Math.sin(t * 3.1) * 4, -38, -30 + Math.sin(t * 3.1 + 1) * 5);
  ctx.lineTo(-24, -26);
  ctx.quadraticCurveTo(-18, -40, -2, -46);
  ctx.closePath(); ctx.fill();
  // Head and hat.
  ctx.fillStyle = '#f0c49c';
  ctx.beginPath(); ctx.arc(5, -74, 15, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#c98f3d';
  ctx.beginPath(); ctx.ellipse(5, -84, 27, 7.5, -0.06, 0, 6.29); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-12, -84);
  ctx.quadraticCurveTo(5, -106, 22, -84);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#a86f24';
  ctx.fillRect(-12, -88, 34, 5);
  // Eye, looking out at the water.
  ctx.fillStyle = '#26303c';
  ctx.beginPath(); ctx.arc(14, -73, 2.1, 0, 6.29); ctx.fill();
  ctx.restore();

  // Arms and rod: the rod bends with charge power and fight tension.
  const bend = state.phase === 'charge' ? state.power * 46
    : state.phase === 'fight' ? 26 + state.fight.tension * 64
    : state.phase === 'cast' ? -30
    : 12 + Math.sin(t * 1.1) * 2.5;
  const handX = hipX + 34 + lean * 90;
  const handY = hipY - 40;
  const rodLen = 252;
  const rodAngle = state.phase === 'charge' ? -0.92 - state.power * 0.34
    : state.phase === 'cast' ? -0.24
    : -0.62;
  const tipX = handX + Math.cos(rodAngle) * rodLen;
  const tipY = handY + Math.sin(rodAngle) * rodLen + bend * 0.55;
  const ctrlX = handX + Math.cos(rodAngle) * rodLen * 0.55;
  const ctrlY = handY + Math.sin(rodAngle) * rodLen * 0.55 + bend * 0.16;

  ctx.strokeStyle = '#f0c49c';
  ctx.lineWidth = 10;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(hipX + 8, hipY - 48); ctx.lineTo(handX - 6, handY + 8); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(hipX + 4, hipY - 44); ctx.lineTo(handX + 20, handY - 4); ctx.stroke();

  // Reel under the handle.
  ctx.fillStyle = '#c9a227';
  ctx.beginPath(); ctx.arc(handX + 4, handY + 13, 9, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#8a6d14';
  ctx.beginPath(); ctx.arc(handX + 4, handY + 13, 4, 0, 6.29); ctx.fill();

  const rodGrad = ctx.createLinearGradient(handX, handY, tipX, tipY);
  rodGrad.addColorStop(0, '#7a4a26');
  rodGrad.addColorStop(1, '#3d5a4a');
  ctx.strokeStyle = rodGrad;
  ctx.lineWidth = 5.5;
  ctx.beginPath();
  ctx.moveTo(handX - 22, handY + 12);
  ctx.quadraticCurveTo(ctrlX, ctrlY, tipX, tipY);
  ctx.stroke();
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(lerp(ctrlX, tipX, 0.45), lerp(ctrlY, tipY, 0.45));
  ctx.quadraticCurveTo(lerp(ctrlX, tipX, 0.78), lerp(ctrlY, tipY, 0.78) + bend * 0.1, tipX, tipY);
  ctx.stroke();
  // Line guides.
  ctx.fillStyle = '#d8dee6';
  for (const f of [0.35, 0.58, 0.8, 1]) {
    const gx = lerp(lerp(handX, ctrlX, f), lerp(ctrlX, tipX, f), f);
    const gy = lerp(lerp(handY, ctrlY, f), lerp(ctrlY, tipY, f), f);
    ctx.beginPath(); ctx.arc(gx, gy + 3, 3, 0, 6.29); ctx.fill();
  }
  return { x: tipX, y: tipY };
}

export function drawLine(ctx, tip, target, tension, t) {
  const sag = lerp(46, 2, clamp(tension, 0, 1));
  const midX = (tip.x + target.x) / 2;
  const midY = (tip.y + target.y) / 2 + sag + Math.sin(t * 2.2) * (1 - tension) * 3;
  ctx.strokeStyle = tension > 0.82 ? 'rgba(255,120,90,0.95)' : 'rgba(245,250,255,0.9)';
  ctx.lineWidth = tension > 0.82 ? 2.2 : 1.6;
  ctx.beginPath();
  ctx.moveTo(tip.x, tip.y);
  ctx.quadraticCurveTo(midX, midY, target.x, target.y);
  ctx.stroke();
}

export function drawBobber(ctx, x, y, dip, t) {
  const bobY = y + Math.sin(t * 2.4) * 2.2 + dip * 13;
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.ellipse(x, y + 3, 15 + dip * 9, 4.5 + dip * 2.6, 0, 0, 6.29); ctx.stroke();
  // Stem and the classic red-and-white float.
  ctx.strokeStyle = '#e4572e';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(x, bobY - 17); ctx.lineTo(x, bobY + 2); ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(x, bobY, 8.5, 0, Math.PI); ctx.fill();
  ctx.fillStyle = '#e4572e';
  ctx.beginPath(); ctx.arc(x, bobY, 8.5, Math.PI, 6.29); ctx.fill();
  ctx.fillStyle = '#ffd98a';
  ctx.beginPath(); ctx.arc(x, bobY - 18, 3.6, 0, 6.29); ctx.fill();
  return bobY;
}

export function drawForegroundReeds(ctx, t, weather) {
  const sway = weather === 'breeze' ? 9 : weather === 'rain' ? 5 : 3.5;
  for (const r of decor.reeds) {
    if (r.x > 330 && r.x < 1130 && r.h > 96) continue; // keep the casting lane clear
    const baseY = H + 6;
    const tipX = r.x + r.lean + Math.sin(t * 1.15 + r.p) * sway;
    ctx.strokeStyle = 'rgba(34,84,58,0.92)';
    ctx.lineWidth = 3.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(r.x, baseY);
    ctx.quadraticCurveTo(r.x + r.lean * 0.4, baseY - r.h * 0.6, tipX, baseY - r.h);
    ctx.stroke();
    if (r.head) {
      ctx.fillStyle = '#7a4a26';
      ctx.beginPath();
      ctx.ellipse(tipX, baseY - r.h - 9, 4.6, 13, (tipX - r.x) * 0.01, 0, 6.29);
      ctx.fill();
    }
  }
}
