// Dawnlight Angler — one frame, painted back to front: sky, ridges,
// water, cruising shadows, the dock and angler, the line and whatever
// is on its end, foreground reeds, then the interface.

import { SPOTS } from './config.js';
import {
  castPoint, distForX, drawBobber, drawDockAndAngler, drawFish,
  drawForegroundReeds, drawLine, drawMountains, drawParticles,
  drawRipples, drawSky, drawWater,
} from './art.js';
import {
  FONT, drawCatchCard, drawFightMeters, drawHud, drawLogPanel,
  drawPowerMeter, drawShopPanel, drawSummary,
} from './ui.js';
import { clamp } from './utils.js';

export function drawGame(ctx, state, t) {
  const buttons = [];
  const pal = drawSky(ctx, state, t);
  drawMountains(ctx, pal);
  drawWater(ctx, state, pal, t);
  drawShadows(ctx, state, t);
  drawRipples(ctx, state.ripples);

  const tip = drawDockAndAngler(ctx, state, t);
  drawAction(ctx, state, t, tip);
  drawParticles(ctx, state.particles);
  drawForegroundReeds(ctx, t, state.weather);

  drawHud(ctx, state, t, buttons);
  if (state.phase === 'charge') drawPowerMeter(ctx, state);
  if (state.phase === 'fight') drawFightMeters(ctx, state, t);
  if (state.phase === 'caught') drawCatchCard(ctx, state, t);
  if (state.panel === 'log') drawLogPanel(ctx, state, buttons);
  if (state.panel === 'shop') drawShopPanel(ctx, state, buttons);
  if (state.phase === 'summary') drawSummary(ctx, state, buttons);
  return buttons;
}

function drawShadows(ctx, state, t) {
  for (const s of state.shadows) {
    drawFish(ctx, s.x, s.y, s.len, s.species, {
      flip: s.dir < 0, silhouette: true, wag: t * 3.4 + s.p, alpha: 0.5,
    });
  }
}

function drawAction(ctx, state, t, tip) {
  if (state.panel) return;
  switch (state.phase) {
    case 'aim':
    case 'charge': {
      const spot = SPOTS.find((s) => s.id === state.spot);
      const dist = clamp(distForX(state.aimX), spot.castRange[0], spot.castRange[1] + state.upgrades.rod * 3);
      const aim = castPoint(dist);
      // Pulsing target ring on the water.
      const pulse = 1 + Math.sin(t * 4) * 0.12;
      ctx.strokeStyle = state.phase === 'charge' ? '#ffd98a' : 'rgba(255,255,255,0.9)';
      ctx.lineWidth = 2.6;
      ctx.setLineDash([9, 7]);
      ctx.beginPath();
      ctx.ellipse(aim.x, aim.y, 46 * pulse, 15 * pulse, 0, 0, 6.29);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.beginPath();
      ctx.ellipse(aim.x, aim.y, 7, 3, 0, 0, 6.29);
      ctx.stroke();
      ctx.font = `800 18px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffffff';
      ctx.shadowColor = 'rgba(0,0,0,0.6)';
      ctx.shadowBlur = 5;
      ctx.fillText(`${dist.toFixed(0)} m`, aim.x, aim.y - 30);
      ctx.shadowBlur = 0;
      // Dotted flight preview while charging.
      if (state.phase === 'charge') {
        ctx.fillStyle = 'rgba(255,217,138,0.9)';
        for (let i = 1; i < 14; i++) {
          const k = i / 14;
          const x = tip.x + (aim.x - tip.x) * k;
          const y = tip.y + (aim.y - tip.y) * k - Math.sin(k * Math.PI) * (90 + state.power * 130);
          ctx.beginPath(); ctx.arc(x, y, 3.2, 0, 6.29); ctx.fill();
        }
      }
      // Line hangs from the rod tip to the angler's hand-side bobber.
      drawLine(ctx, tip, { x: tip.x - 14, y: tip.y + 64 }, 0.05, t);
      drawBobber(ctx, tip.x - 14, tip.y + 66, 0, t);
      break;
    }
    case 'cast': {
      const a = state.castAnim;
      drawLine(ctx, tip, { x: a.x, y: a.y }, 0.25, t);
      drawBobber(ctx, a.x, a.y, 0, t);
      break;
    }
    case 'wait':
    case 'bite': {
      drawLine(ctx, tip, state.bobber, state.phase === 'bite' ? 0.55 : 0.12, t);
      const bobY = drawBobber(ctx, state.bobber.x, state.bobber.y, state.wait.dip, t);
      if (state.phase === 'bite') {
        const bounce = Math.abs(Math.sin(t * 9)) * 12;
        ctx.font = `900 64px ${FONT}`;
        ctx.textAlign = 'center';
        ctx.fillStyle = '#ffdf6b';
        ctx.strokeStyle = '#8a2a12';
        ctx.lineWidth = 7;
        ctx.strokeText('!', state.bobber.x, bobY - 58 - bounce);
        ctx.fillText('!', state.bobber.x, bobY - 58 - bounce);
        // Shrinking strike ring.
        const remain = clamp((state.biteUntil - t) / (0.62 + state.upgrades.rod * 0.14), 0, 1);
        ctx.strokeStyle = '#ffdf6b';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.arc(state.bobber.x, state.bobber.y, 34, -Math.PI / 2, -Math.PI / 2 + remain * 6.29);
        ctx.stroke();
      } else if (state.wait.dip > 0.15) {
        ctx.font = `800 22px ${FONT}`;
        ctx.textAlign = 'center';
        ctx.fillStyle = 'rgba(255,255,255,0.95)';
        ctx.fillText('nibble…', state.bobber.x, state.bobber.y - 44);
      }
      break;
    }
    case 'fight': {
      const f = state.fight;
      const leapH = Math.sin(clamp(f.leap, 0, 1) * Math.PI) * 118;
      const fishY = f.fishY - leapH;
      const angle = f.leap > 0.05
        ? (f.runDir > 0 ? -0.5 + (1 - f.leap) * 0.9 : 0.5 - (1 - f.leap) * 0.9)
        : Math.sin(t * 2.3) * 0.14;
      drawLine(ctx, tip, { x: f.fishX + (f.runDir > 0 ? 40 : -40), y: fishY - 6 }, f.tension, t);
      if (f.leap <= 0.05) {
        // Under the surface: a dark shape with its back breaking water.
        drawFish(ctx, f.fishX, f.fishY + 20, fishLength(f), f.species, {
          flip: f.runDir < 0, silhouette: true, wag: t * 9, alpha: 0.9,
        });
        ctx.fillStyle = 'rgba(255,255,255,0.85)';
        ctx.beginPath();
        ctx.ellipse(f.fishX, f.fishY + 2, fishLength(f) * 0.34, 7, 0, 0, 6.29);
        ctx.fill();
      }
      drawFish(ctx, f.fishX, fishY, fishLength(f), f.species, {
        flip: f.runDir < 0, angle, wag: t * 11,
        alpha: f.leap > 0.05 ? 1 : 0.96,
      });
      break;
    }
    default:
      break;
  }
}

function fishLength(fight) {
  return clamp(86 + fight.kg * 26, 100, 238);
}
