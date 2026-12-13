// Dawnlight Angler — interface drawn over the lake: the day clock and
// weather, spot tabs, bait pouch, tension and power meters, the catch
// log with the day's worth, and the little dockside shop.

import { BAITS, SPOTS, UPGRADES, WEATHERS } from './config.js';
import { drawFish } from './art.js';
import { clamp, formatClock, roundedRect, stars } from './utils.js';

export const FONT = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';

export function panel(ctx, x, y, w, h, fill = 'rgba(16,34,48,0.88)') {
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.35)';
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 5;
  roundedRect(ctx, x, y, w, h, 16);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.restore();
  roundedRect(ctx, x, y, w, h, 16);
  ctx.strokeStyle = 'rgba(255,217,138,0.5)';
  ctx.lineWidth = 1.6;
  ctx.stroke();
}

export function button(ctx, buttons, id, x, y, w, h, label, opts = {}) {
  const { active = false, disabled = false, fontSize = 17, fill = null } = opts;
  roundedRect(ctx, x, y, w, h, 11);
  ctx.fillStyle = disabled ? 'rgba(90,100,112,0.55)'
    : fill || (active ? '#e4572e' : 'rgba(23,52,72,0.88)');
  ctx.fill();
  ctx.strokeStyle = active ? '#ffd98a' : 'rgba(255,255,255,0.35)';
  ctx.lineWidth = active ? 2.2 : 1.3;
  ctx.stroke();
  ctx.fillStyle = disabled ? 'rgba(255,255,255,0.55)' : '#ffffff';
  ctx.font = `700 ${fontSize}px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + w / 2, y + h / 2 + 1);
  if (!disabled) buttons.push({ id, x, y, w, h });
}

export function drawHud(ctx, state, t, buttons) {
  // Top bar: title, day, clock, weather, coins, catch count.
  panel(ctx, 14, 12, 1252, 58);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffd98a';
  ctx.font = `800 27px ${FONT}`;
  ctx.fillText('🌅 Dawnlight Angler', 30, 42);
  ctx.font = `700 19px ${FONT}`;
  ctx.fillStyle = '#ffffff';
  const weather = WEATHERS.find((w) => w.id === state.weather);
  ctx.fillText(`Day ${state.day}`, 348, 42);
  ctx.fillText(`🕕 ${formatClock(state.hour)}`, 438, 42);
  ctx.fillText(`${weather.icon} ${weather.name}`, 548, 42);
  ctx.fillStyle = '#ffd98a';
  ctx.fillText(`🪙 ${state.coins}c`, 770, 42);
  ctx.fillStyle = '#ffffff';
  const dayValue = state.catches.filter((c) => c.day === state.day).reduce((s, c) => s + c.value, 0);
  ctx.fillText(`🎣 Caught ${state.totalCaught}  ·  today ${state.catches.filter((c) => c.day === state.day).length} fish (${dayValue}c)`, 866, 42);

  // Spot tabs under the bar.
  SPOTS.forEach((spot, i) => {
    button(ctx, buttons, `spot:${spot.id}`, 14 + i * 218, 80, 206, 42,
      `${spot.key}  ${spot.name}`, { active: state.spot === spot.id, fontSize: 17 });
  });
  // Bait pouch.
  const bait = BAITS.find((b) => b.id === state.bait);
  const stock = state.bait === 'worm' ? '∞' : state.baitStock[state.bait];
  button(ctx, buttons, 'bait', 680, 80, 252, 42, `Q  ${bait.icon} ${bait.name} ×${stock}`, { fontSize: 16 });
  button(ctx, buttons, 'panel:log', 944, 80, 150, 42, '📖 Catch Log', { active: state.panel === 'log', fontSize: 16 });
  button(ctx, buttons, 'panel:shop', 1106, 80, 160, 42, '🏪 Dock Shop', { active: state.panel === 'shop', fontSize: 16 });

  // The chosen spot's character, small under its tab.
  ctx.textAlign = 'left';
  ctx.font = `italic 600 15.5px ${FONT}`;
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.shadowColor = 'rgba(0,0,0,0.55)';
  ctx.shadowBlur = 5;
  const spot = SPOTS.find((s) => s.id === state.spot);
  ctx.fillText(`${spot.note}  Depth ${spot.depth}.`, 18, 142);
  ctx.shadowBlur = 0;

  drawQuests(ctx, state);
  drawHint(ctx, state, t);
  if (state.message && state.messageUntil > t) drawMessage(ctx, state);
}

function drawQuests(ctx, state) {
  if (!state.quests.length) return;
  const x = 948;
  const y = 134;
  panel(ctx, x, y, 318, 34 + state.quests.length * 30, 'rgba(16,34,48,0.72)');
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd98a';
  ctx.font = `800 16px ${FONT}`;
  ctx.fillText('⭐ Today’s quests', x + 16, y + 20);
  state.quests.forEach((q, i) => {
    const yy = y + 48 + i * 30;
    ctx.font = `600 14.5px ${FONT}`;
    ctx.fillStyle = q.done ? '#9fe8b0' : '#ffffff';
    ctx.fillText(`${q.done ? '✓' : '•'} ${q.text}`, x + 16, yy);
    ctx.textAlign = 'right';
    ctx.fillStyle = q.done ? '#9fe8b0' : '#ffd98a';
    ctx.fillText(q.done ? `+${q.reward}c` : `${Math.min(q.progress, q.goal)}/${q.goal}`, x + 302, yy);
    ctx.textAlign = 'left';
  });
}

function drawHint(ctx, state, t) {
  const hints = {
    aim: 'Move the mouse to aim · HOLD mouse / SPACE to charge the cast, release to throw',
    charge: 'Release in the golden zone for a perfect cast!',
    cast: '…',
    wait: 'Watch the bobber. Little dips are nibbles — wait for the plunge!',
    bite: 'STRIKE! Press SPACE or click NOW!',
    fight: 'HOLD to reel · release when it RUNS · steer with A / D against its pull',
    caught: 'Click or press SPACE to cast again',
    summary: 'The light is gone. Count the day, then sleep.',
  };
  const text = hints[state.phase] || '';
  ctx.font = `700 19px ${FONT}`;
  const w = ctx.measureText(text).width + 44;
  const pulse = state.phase === 'bite' ? 1 + Math.sin(t * 16) * 0.03 : 1;
  ctx.save();
  ctx.translate(640, 690);
  ctx.scale(pulse, pulse);
  panel(ctx, -w / 2, -24, w, 44, state.phase === 'bite' ? 'rgba(180,52,32,0.92)' : 'rgba(16,34,48,0.82)');
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 0, 0);
  ctx.restore();
}

function drawMessage(ctx, state) {
  ctx.font = `800 30px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const w = ctx.measureText(state.message).width + 56;
  panel(ctx, 640 - w / 2, 176, w, 54, 'rgba(23,52,72,0.9)');
  ctx.fillStyle = '#ffd98a';
  ctx.fillText(state.message, 640, 204);
}

// Charge meter with the golden perfect-cast zone.
export function drawPowerMeter(ctx, state) {
  const x = 440;
  const y = 606;
  const w = 400;
  panel(ctx, x - 16, y - 40, w + 32, 76);
  ctx.fillStyle = '#ffffff';
  ctx.font = `800 17px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillText('CAST POWER', x, y - 20);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#ffd98a';
  ctx.fillText(`${Math.round(state.power * 100)}%`, x + w, y - 20);
  roundedRect(ctx, x, y - 6, w, 20, 10);
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.fill();
  // Golden zone 68–86%.
  ctx.fillStyle = 'rgba(255,201,60,0.75)';
  ctx.fillRect(x + w * 0.68, y - 6, w * 0.18, 20);
  const grad = ctx.createLinearGradient(x, 0, x + w, 0);
  grad.addColorStop(0, '#57b8a2');
  grad.addColorStop(0.7, '#ffd98a');
  grad.addColorStop(1, '#e4572e');
  roundedRect(ctx, x, y - 6, Math.max(14, w * state.power), 20, 10);
  ctx.fillStyle = grad;
  ctx.fill();
}

// Tension, distance and fish stamina while a fish is on.
export function drawFightMeters(ctx, state, t) {
  const f = state.fight;
  const x = 372;
  const y = 560;
  const w = 536;
  panel(ctx, x - 18, y - 58, w + 36, 118);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffd98a';
  ctx.font = `800 20px ${FONT}`;
  ctx.fillText(`🐟 ${f.species.name} on the line!`, x, y - 36);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(`${f.dist.toFixed(1)} m`, x + w, y - 36);

  // Tension bar with green / amber / red bands.
  ctx.textAlign = 'left';
  ctx.font = `700 15px ${FONT}`;
  ctx.fillStyle = '#cfe6ef';
  ctx.fillText('LINE TENSION', x, y - 8);
  const ty = y + 2;
  roundedRect(ctx, x, ty, w, 18, 9);
  ctx.fillStyle = '#2e7d4f'; ctx.fillRect(x, ty, w * 0.55, 18);
  ctx.fillStyle = '#d9a441'; ctx.fillRect(x + w * 0.55, ty, w * 0.27, 18);
  ctx.fillStyle = '#c23b2a'; ctx.fillRect(x + w * 0.82, ty, w * 0.18, 18);
  const tx = x + w * clamp(f.tension, 0, 1);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(tx, ty - 7); ctx.lineTo(tx - 8, ty - 18); ctx.lineTo(tx + 8, ty - 18);
  ctx.closePath(); ctx.fill();
  ctx.fillRect(tx - 2, ty - 2, 4, 22);
  if (f.snapRisk > 0.03) {
    ctx.fillStyle = `rgba(255,90,70,${0.55 + 0.45 * Math.sin(t * 14)})`;
    ctx.font = `800 16px ${FONT}`;
    ctx.textAlign = 'right';
    ctx.fillText('⚠ LINE ABOUT TO SNAP — RELEASE!', x + w, y - 8);
  }

  // Fish stamina.
  ctx.textAlign = 'left';
  ctx.font = `700 15px ${FONT}`;
  ctx.fillStyle = '#cfe6ef';
  ctx.fillText('FISH STAMINA', x, y + 36);
  roundedRect(ctx, x + 118, y + 27, w - 118, 15, 8);
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.fill();
  roundedRect(ctx, x + 118, y + 27, Math.max(10, (w - 118) * clamp(f.stamina, 0, 1)), 15, 8);
  ctx.fillStyle = f.stamina > 0.45 ? '#57b8a2' : '#ffd98a';
  ctx.fill();

  if (f.running) {
    ctx.fillStyle = `rgba(255,160,90,${0.7 + 0.3 * Math.sin(t * 12)})`;
    ctx.font = `900 34px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(f.runDir < 0 ? '◀◀ IT RUNS LEFT — RELEASE!' : 'IT RUNS RIGHT — RELEASE! ▶▶', 640, 238);
  } else if (f.tired) {
    ctx.fillStyle = '#9fe8b0';
    ctx.font = `900 30px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('IT’S TIRED — REEL NOW!', 640, 238);
  }
}

// The catch card: species portrait, weight, value and the day's running total.
export function drawCatchCard(ctx, state, t) {
  const c = state.caughtCard;
  if (!c) return;
  const scale = clamp((t - c.at) * 3.2, 0, 1);
  const bounce = 1 + Math.sin(scale * Math.PI) * 0.05;
  ctx.save();
  ctx.translate(640, 330);
  ctx.scale(bounce, bounce);
  panel(ctx, -300, -168, 600, 336, 'rgba(18,40,56,0.94)');
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd98a';
  ctx.font = `900 34px ${FONT}`;
  ctx.fillText(c.species.rarity >= 4 ? '✨ A LEGEND OF THE LAKE! ✨' : '🎉 Fish landed!', 0, -128);
  // Portrait water.
  const g = ctx.createLinearGradient(0, -104, 0, 26);
  g.addColorStop(0, '#7fb8c9');
  g.addColorStop(1, '#1f4d5e');
  roundedRect(ctx, -262, -104, 524, 132, 14);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.stroke();
  drawFish(ctx, 0, -38, 248, c.species, { wag: t * 6 });
  ctx.fillStyle = '#ffffff';
  ctx.font = `900 36px ${FONT}`;
  ctx.fillText(`${c.species.name}`, 0, 66);
  ctx.font = `italic 600 17px ${FONT}`;
  ctx.fillStyle = '#cfe6ef';
  ctx.fillText(c.species.latin, 0, 92);
  ctx.font = `800 23px ${FONT}`;
  ctx.fillStyle = '#ffd98a';
  ctx.fillText(`${stars(c.species.rarity)}   ${c.kg.toFixed(2)} kg   worth ${c.value}c`, 0, 126);
  ctx.font = `600 16.5px ${FONT}`;
  ctx.fillStyle = '#ffffff';
  ctx.fillText(c.species.blurb, 0, 152);
  ctx.restore();
}

// Catch log: every fish, what the day was worth, and the sell button.
export function drawLogPanel(ctx, state, buttons) {
  panel(ctx, 330, 92, 620, 520, 'rgba(15,33,47,0.95)');
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffd98a';
  ctx.font = `900 30px ${FONT}`;
  ctx.fillText('📖 Catch Log', 366, 132);
  const today = state.catches.filter((c) => c.day === state.day);
  const todayValue = today.reduce((s, c) => s + c.value, 0);
  const unsold = state.catches.filter((c) => !c.sold);
  const unsoldValue = unsold.reduce((s, c) => s + c.value, 0);
  ctx.font = `700 18px ${FONT}`;
  ctx.fillStyle = '#ffffff';
  ctx.fillText(`Day ${state.day}: ${today.length} fish · ${todayValue}c of fish · purse ${state.coins}c`, 366, 168);

  const rows = [...state.catches].slice(-9).reverse();
  if (!rows.length) {
    ctx.font = `600 19px ${FONT}`;
    ctx.fillStyle = '#cfe6ef';
    ctx.fillText('No fish yet. The lake is waiting — cast into the golden light.', 366, 226);
  }
  rows.forEach((c, i) => {
    const y = 206 + i * 40;
    roundedRect(ctx, 358, y - 17, 564, 35, 9);
    ctx.fillStyle = i % 2 ? 'rgba(255,255,255,0.05)' : 'rgba(255,255,255,0.1)';
    ctx.fill();
    drawFish(ctx, 402, y, 62, c.species, {});
    ctx.font = `700 17.5px ${FONT}`;
    ctx.fillStyle = '#ffffff';
    ctx.fillText(c.species.name, 446, y);
    ctx.font = `600 15.5px ${FONT}`;
    ctx.fillStyle = '#ffd98a';
    ctx.fillText(stars(c.species.rarity), 592, y);
    ctx.fillStyle = '#cfe6ef';
    ctx.fillText(`${c.kg.toFixed(2)} kg`, 692, y);
    ctx.fillText({ reeds: 'Reeds', jetty: 'Jetty', deep: 'Deep' }[c.spot] || c.spotName, 786, y);
    ctx.textAlign = 'right';
    ctx.fillStyle = c.sold ? '#8fa8b5' : '#9fe8b0';
    ctx.fillText(c.sold ? `${c.value}c ✓` : `${c.value}c`, 906, y);
    ctx.textAlign = 'left';
  });

  button(ctx, buttons, 'sell', 366, 540, 330, 48,
    unsold.length ? `Sell ${unsold.length} fish for ${unsoldValue}c` : 'Nothing to sell',
    { disabled: !unsold.length, fill: '#2e7d4f', fontSize: 18 });
  button(ctx, buttons, 'panel:close', 716, 540, 206, 48, 'Back to the lake', { fontSize: 17 });
}

// Dock shop: bait and gear that changes how the cast and fight feel.
export function drawShopPanel(ctx, state, buttons) {
  panel(ctx, 300, 92, 680, 520, 'rgba(15,33,47,0.95)');
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffd98a';
  ctx.font = `900 30px ${FONT}`;
  ctx.fillText('🏪 Dock Shop', 336, 132);
  ctx.font = `700 18px ${FONT}`;
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'right';
  ctx.fillText(`Purse: 🪙 ${state.coins}c`, 944, 132);
  ctx.textAlign = 'left';

  let y = 176;
  ctx.font = `800 18px ${FONT}`;
  ctx.fillStyle = '#9fe8b0';
  ctx.fillText('BAIT  (Q to switch while fishing)', 336, y);
  y += 14;
  for (const bait of BAITS) {
    y += 40;
    const stock = bait.id === 'worm' ? '∞' : state.baitStock[bait.id];
    ctx.font = `700 18px ${FONT}`;
    ctx.fillStyle = '#ffffff';
    ctx.fillText(`${bait.icon} ${bait.name}  ×${stock}`, 336, y);
    ctx.font = `600 15px ${FONT}`;
    ctx.fillStyle = '#cfe6ef';
    ctx.fillText(bait.note, 336, y + 19);
    if (bait.cost > 0) {
      button(ctx, buttons, `buy-bait:${bait.id}`, 806, y - 16, 138, 40,
        `Buy 5 · ${bait.cost * 5}c`, { disabled: state.coins < bait.cost * 5, fontSize: 16 });
    } else {
      ctx.textAlign = 'right';
      ctx.fillStyle = '#9fe8b0';
      ctx.font = `700 16px ${FONT}`;
      ctx.fillText('always free', 944, y);
      ctx.textAlign = 'left';
    }
    y += 22;
  }

  y += 16;
  ctx.font = `800 18px ${FONT}`;
  ctx.fillStyle = '#9fe8b0';
  ctx.fillText('GEAR  (permanent upgrades)', 336, y);
  for (const up of UPGRADES) {
    y += 52;
    const level = state.upgrades[up.id];
    ctx.font = `700 18px ${FONT}`;
    ctx.fillStyle = '#ffffff';
    ctx.fillText(`${up.icon} ${up.name}  ${'●'.repeat(level)}${'○'.repeat(up.max - level)}`, 336, y);
    ctx.font = `600 15px ${FONT}`;
    ctx.fillStyle = '#cfe6ef';
    ctx.fillText(up.note, 336, y + 19);
    if (level < up.max) {
      const price = up.prices[level];
      button(ctx, buttons, `buy-up:${up.id}`, 806, y - 16, 138, 40,
        `Upgrade · ${price}c`, { disabled: state.coins < price, fontSize: 16 });
    } else {
      ctx.textAlign = 'right';
      ctx.fillStyle = '#ffd98a';
      ctx.font = `800 16px ${FONT}`;
      ctx.fillText('MAX', 944, y);
      ctx.textAlign = 'left';
    }
    y += 8;
  }
  button(ctx, buttons, 'panel:close', 737, 540, 207, 48, 'Back to the lake', { fontSize: 17 });
}

// End-of-day summary: what the day was worth.
export function drawSummary(ctx, state, buttons) {
  const today = state.catches.filter((c) => c.day === state.day);
  const value = today.reduce((s, c) => s + c.value, 0);
  const best = today.reduce((m, c) => (!m || c.kg > m.kg ? c : m), null);
  panel(ctx, 360, 150, 560, 400, 'rgba(15,33,47,0.95)');
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffd98a';
  ctx.font = `900 36px ${FONT}`;
  ctx.fillText(`🌇 Day ${state.day} on the lake`, 640, 204);
  ctx.font = `700 22px ${FONT}`;
  ctx.fillStyle = '#ffffff';
  ctx.fillText(`${today.length} fish landed · ${value}c of fish · purse ${state.coins}c`, 640, 254);
  if (best) {
    drawFish(ctx, 640, 330, 300, best.species, {});
    ctx.font = `800 24px ${FONT}`;
    ctx.fillText(`Best catch: ${best.species.name}, ${best.kg.toFixed(2)} kg`, 640, 404);
    ctx.font = `600 18px ${FONT}`;
    ctx.fillStyle = '#ffd98a';
    ctx.fillText(stars(best.species.rarity), 640, 434);
  } else {
    ctx.font = `600 20px ${FONT}`;
    ctx.fillStyle = '#cfe6ef';
    ctx.fillText('An empty creel today. Tomorrow the mist may be kinder.', 640, 330);
  }
  button(ctx, buttons, 'next-day', 500, 472, 280, 54, '🌅 Sleep → next dawn', { fill: '#e4572e', fontSize: 19 });
}
