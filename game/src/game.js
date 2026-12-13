// Dawnlight Angler — the game itself: aim and charge a cast, read the
// nibbles, strike on the plunge, then fight the fish on line tension —
// reel while it rests, release while it runs, steer against its pull.
// Spots, weather, hour and bait together decide what is down there.

import { BAITS, CAST_MINUTES, DAY_END, DAY_START, QUEST_POOL, SPOTS, SPECIES, UPGRADES, WEATHERS } from './config.js';
import { castPoint, distForX } from './art.js';
import { sfx } from './audio.js';
import { clamp, easeInOut, lerp, makeRng, pickWeighted } from './utils.js';

export function createState(seed = 1) {
  const state = {
    rng: makeRng(seed * 7919 + 13),
    day: 1,
    hour: DAY_START + 0.25,
    weather: 'clear',
    spot: 'reeds',
    bait: 'worm',
    baitStock: { spinner: 5, glow: 2 },
    upgrades: { rod: 0, line: 0, reel: 0, lantern: 0 },
    coins: 40,
    catches: [],
    totalCaught: 0,
    phase: 'aim',
    panel: null,
    aimX: 820,
    power: 0,
    powerDir: 1,
    bobber: null,
    castAnim: null,
    wait: null,
    fight: null,
    caughtCard: null,
    quests: [],
    particles: [],
    ripples: [],
    shadows: [],
    message: '',
    messageUntil: 0,
    holding: false,
    steer: 0,
    clickFlash: 0,
  };
  rollQuests(state);
  seedShadows(state);
  return state;
}

export function say(state, text, t, seconds = 2.4) {
  state.message = text;
  state.messageUntil = t + seconds;
}

function rollQuests(state) {
  const pool = [...QUEST_POOL];
  state.quests = [];
  for (let i = 0; i < 3 && pool.length; i++) {
    const idx = Math.floor(state.rng() * pool.length);
    const q = pool.splice(idx, 1)[0];
    state.quests.push({ ...q, progress: 0, done: false });
  }
}

// Ambient fish shadows cruising under the surface near the chosen spot.
export function seedShadows(state) {
  state.shadows = Array.from({ length: 6 }, () => ({
    x: 430 + state.rng() * 760,
    y: 500 + state.rng() * 150,
    len: 42 + state.rng() * 58,
    dir: state.rng() > 0.5 ? 1 : -1,
    speed: 9 + state.rng() * 20,
    species: SPECIES[Math.floor(state.rng() * SPECIES.length)],
    p: state.rng() * 6.28,
  }));
}

// What is down there? Spot, weather, hour and bait all vote.
export function speciesWeight(state, species) {
  const spotW = species.spots[state.spot] || 0;
  if (spotW <= 0) return 0;
  const weatherW = species.weather[state.weather] ?? 1;
  const baitW = species.baits[state.bait] ?? 0.6;
  const [h0, h1] = species.hours;
  const hourW = state.hour >= h0 && state.hour <= h1 ? 1 : 0.12;
  const lanternW = state.upgrades.lantern > 0 && state.hour > 16 && species.rarity >= 3 ? 1.5 : 1;
  return spotW * weatherW * baitW * hourW * lanternW;
}

export function chooseFish(state) {
  const species = pickWeighted(state.rng, SPECIES, (s) => speciesWeight(state, s));
  // Size skews small; a perfect cast and the right bait tempt the elders.
  const roll = Math.pow(state.rng(), 1.55);
  const kg = lerp(species.kg[0], species.kg[1], roll);
  return { species, kg };
}

function splash(state, x, y, n = 16, color = '#eaf6ff', power = 1) {
  for (let i = 0; i < n; i++) {
    const a = -Math.PI / 2 + (state.rng() - 0.5) * 1.7;
    const v = (60 + state.rng() * 150) * power;
    state.particles.push({
      x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v,
      r: 1.6 + state.rng() * 3.2, age: 0, life: 0.45 + state.rng() * 0.5, color,
    });
  }
  state.ripples.push({ x, y: y + 4, r: 8, age: 0, life: 1.15 });
  state.ripples.push({ x, y: y + 4, r: 3, age: -0.22, life: 1.3 });
}

export function setSpot(state, spotId, t) {
  if (state.phase !== 'aim' && state.phase !== 'caught') return;
  state.spot = spotId;
  state.phase = 'aim';
  state.caughtCard = null;
  seedShadows(state);
  const spot = SPOTS.find((s) => s.id === spotId);
  say(state, `${spot.name} — ${spot.depth} deep`, t, 1.8);
  sfx.ui();
}

export function cycleBait(state, t) {
  const order = BAITS.map((b) => b.id);
  let idx = order.indexOf(state.bait);
  for (let step = 0; step < order.length; step++) {
    idx = (idx + 1) % order.length;
    const candidate = order[idx];
    if (candidate === 'worm' || state.baitStock[candidate] > 0) {
      state.bait = candidate;
      const bait = BAITS.find((b) => b.id === candidate);
      say(state, `${bait.icon} ${bait.name} on the hook`, t, 1.6);
      sfx.ui();
      return;
    }
  }
}

export function startCharge(state) {
  if (state.phase === 'caught') {
    state.phase = 'aim';
    state.caughtCard = null;
    return;
  }
  if (state.phase !== 'aim' || state.panel) return;
  if (state.bait !== 'worm' && state.baitStock[state.bait] <= 0) {
    state.bait = 'worm';
  }
  state.phase = 'charge';
  state.power = 0;
  state.powerDir = 1;
  sfx.castCharge();
}

export function releaseCast(state, t) {
  if (state.phase !== 'charge') return;
  const spot = SPOTS.find((s) => s.id === state.spot);
  const [minD, maxD] = spot.castRange;
  const rodBonus = state.upgrades.rod * 3;
  const aimDist = clamp(distForX(state.aimX), minD, maxD + rodBonus);
  const perfect = state.power >= 0.68 && state.power <= 0.86;
  // Power scales the throw around the aim point; the golden zone is exact.
  const thrown = perfect ? aimDist : clamp(aimDist * (0.45 + state.power * 0.85), 7, 46);
  const target = castPoint(thrown);
  state.castAnim = {
    t0: t, dur: 0.85, perfect, dist: thrown,
    from: { x: 520, y: 330 }, to: target,
    x: 520, y: 330,
  };
  state.phase = 'cast';
  if (state.bait !== 'worm') state.baitStock[state.bait] -= 1;
  sfx.castWhoosh();
  if (perfect) say(state, '✨ Perfect cast!', t, 1.6);
}

function beginWait(state, t) {
  const { species, kg } = chooseFish(state);
  const weather = WEATHERS.find((w) => w.id === state.weather);
  const lanternBonus = state.upgrades.lantern > 0 && state.hour > 16 ? 0.72 : 1;
  const waitSecs = clamp((2.2 + state.rng() * 4.6) / weather.bite * lanternBonus, 1.4, 8);
  state.wait = {
    species, kg, biteAt: t + waitSecs,
    nibbles: Array.from({ length: 2 + Math.floor(state.rng() * 3) },
      () => t + waitSecs * (0.25 + state.rng() * 0.6)).sort((a, b) => a - b),
    dip: 0, dipUntil: 0,
  };
  state.phase = 'wait';
}

export function strike(state, t) {
  if (state.phase === 'wait') {
    // Struck at a nibble: the fish spooks and the cast is spent.
    splash(state, state.bobber.x, state.bobber.y, 12);
    say(state, 'Too soon! It was only nibbling…', t, 2.2);
    sfx.splash();
    endCast(state, t);
    return;
  }
  if (state.phase !== 'bite') return;
  const { species, kg } = state.wait;
  const dist = state.castAnim.dist;
  state.fight = {
    species, kg,
    dist, startDist: dist,
    stamina: clamp(0.55 + kg * 0.14 + species.fight * 0.22, 0.6, 1.6),
    maxStamina: 0,
    tension: 0.35,
    snapRisk: 0,
    running: false, runDir: 1, runUntil: 0,
    nextRunAt: t + 1.6 + state.rng() * 2.2,
    tired: false,
    fishX: state.bobber.x, fishY: state.bobber.y,
    leap: 0, leapAt: t + 0.4,
    reelClickAt: 0,
  };
  state.fight.maxStamina = state.fight.stamina;
  state.phase = 'fight';
  splash(state, state.bobber.x, state.bobber.y, 30, '#eaf6ff', 1.5);
  say(state, `🐟 ${species.name} on!`, t, 1.8);
  sfx.hook();
  sfx.splash(true);
}

function endCast(state, t) {
  state.bobber = null;
  state.wait = null;
  state.fight = null;
  advanceTime(state, t);
  if (state.phase !== 'summary') state.phase = 'aim';
}

export function advanceTime(state, t) {
  state.hour += CAST_MINUTES / 60;
  // The sky changes its mind between casts.
  if (state.rng() < 0.42) {
    const next = WEATHERS[Math.floor(state.rng() * WEATHERS.length)];
    if (next.id !== state.weather) {
      state.weather = next.id;
      say(state, `${next.icon} ${next.name} — ${next.note}`, t, 2.6);
    }
  }
  if (state.hour >= DAY_END) {
    state.hour = DAY_END;
    state.phase = 'summary';
    state.panel = null;
  }
}

function landFish(state, t) {
  const f = state.fight;
  const value = Math.max(2, Math.round(f.kg * f.species.price * (0.85 + f.species.rarity * 0.12)));
  const spot = SPOTS.find((s) => s.id === state.spot);
  const entry = {
    species: f.species, kg: f.kg, value, rarity: f.species.rarity,
    spot: state.spot, spotName: spot.name, bait: state.bait,
    day: state.day, hour: state.hour, sold: false,
  };
  state.catches.push(entry);
  state.totalCaught += 1;
  state.caughtCard = { ...entry, at: t };
  state.phase = 'caught';
  state.fight = null;
  state.bobber = null;
  splash(state, 392, 556, 36, '#fff3d6', 1.4);
  sfx.caught(f.species.rarity);
  for (const q of state.quests) {
    if (q.done) continue;
    if (q.id === 'q-value') {
      q.progress = state.catches.filter((c) => c.day === state.day).reduce((s, c) => s + c.value, 0);
    } else if (q.test && q.test(entry)) {
      q.progress += 1;
    }
    if (q.progress >= q.goal) {
      q.done = true;
      state.coins += q.reward;
      say(state, `⭐ Quest complete: +${q.reward}c`, t, 3);
      sfx.quest();
    }
  }
  advanceTime(state, t);
  if (state.phase === 'summary') state.caughtCard = null;
}

function loseFish(state, t, reason) {
  splash(state, state.fight.fishX, state.fight.fishY, 26, '#eaf6ff', 1.3);
  say(state, reason, t, 2.6);
  sfx.snap();
  endCast(state, t);
}

export function update(state, dt, t) {
  // Particles and ripples always drift.
  for (const p of state.particles) {
    p.age += dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 420 * dt;
  }
  state.particles = state.particles.filter((p) => p.age < p.life);
  for (const r of state.ripples) {
    r.age += dt;
    if (r.age > 0) r.r += dt * 46;
  }
  state.ripples = state.ripples.filter((r) => r.age < r.life);

  // Cruising shadows.
  for (const s of state.shadows) {
    s.x += s.dir * s.speed * dt;
    if (s.x > 1240) s.dir = -1;
    if (s.x < 380) s.dir = 1;
    s.y += Math.sin(t * 0.7 + s.p) * dt * 4;
  }

  if (state.panel || state.phase === 'summary') return;

  switch (state.phase) {
    case 'charge': {
      state.power += state.powerDir * dt * 0.95;
      if (state.power >= 1) { state.power = 1; state.powerDir = -1; }
      if (state.power <= 0) { state.power = 0; state.powerDir = 1; }
      break;
    }
    case 'cast': {
      const a = state.castAnim;
      const k = clamp((t - a.t0) / a.dur, 0, 1);
      a.x = lerp(a.from.x, a.to.x, easeInOut(k));
      a.y = lerp(a.from.y, a.to.y, k) - Math.sin(k * Math.PI) * 190;
      if (k >= 1) {
        state.bobber = { x: a.to.x, y: a.to.y };
        splash(state, a.to.x, a.to.y, 14);
        sfx.plop();
        beginWait(state, t);
      }
      break;
    }
    case 'wait': {
      const w = state.wait;
      // The chosen fish's shadow glides in under the bobber.
      const target = state.shadows[0];
      target.x = lerp(target.x, state.bobber.x - 30, dt * 0.8);
      target.y = lerp(target.y, state.bobber.y + 42, dt * 0.8);
      target.species = w.species;
      if (w.nibbles.length && t >= w.nibbles[0]) {
        w.nibbles.shift();
        w.dipUntil = t + 0.32;
        state.ripples.push({ x: state.bobber.x, y: state.bobber.y + 4, r: 6, age: 0, life: 0.9 });
        sfx.nibble();
      }
      w.dip = t < w.dipUntil ? Math.sin(clamp((w.dipUntil - t) / 0.32, 0, 1) * Math.PI) * 0.55 : 0;
      if (t >= w.biteAt) {
        state.phase = 'bite';
        state.biteUntil = t + 0.62 + state.upgrades.rod * 0.14;
        splash(state, state.bobber.x, state.bobber.y, 18, '#ffffff', 1.1);
        sfx.bite();
      }
      break;
    }
    case 'bite': {
      state.wait.dip = 1;
      if (t > state.biteUntil) {
        say(state, 'It spat the hook… strike on the plunge!', t, 2.4);
        splash(state, state.bobber.x, state.bobber.y, 12);
        endCast(state, t);
      }
      break;
    }
    case 'fight': {
      updateFight(state, dt, t);
      break;
    }
    default:
      break;
  }
}

function updateFight(state, dt, t) {
  const f = state.fight;
  const strength = f.species.fight * (0.7 + f.kg * 0.16);
  const lineBonus = 1 + state.upgrades.line * 0.22;
  const reelBonus = 1 + state.upgrades.reel * 0.24;

  // Runs: telegraphed surges where reeling is punished and releasing
  // (while keeping some tension) tires the fish fastest.
  if (!f.running && t >= f.nextRunAt && f.stamina > 0.12) {
    f.running = true;
    f.runDir = state.rng() > 0.5 ? 1 : -1;
    f.runUntil = t + 1.1 + state.rng() * 1.1;
    splash(state, f.fishX, f.fishY, 20, '#ffffff', 1.25);
    sfx.run();
    sfx.splash();
  }
  if (f.running && t >= f.runUntil) {
    f.running = false;
    f.nextRunAt = t + 2.1 + state.rng() * 2.6 - f.species.fight * 0.5;
  }
  f.tired = f.stamina < 0.22;

  const steeringWell = f.running && state.steer === -f.runDir;
  let tensionTarget;
  if (state.holding) {
    tensionTarget = f.running
      ? 0.8 + strength * 0.38 - (steeringWell ? 0.26 : 0)
      : 0.44 + strength * 0.22;
  } else {
    tensionTarget = f.running ? 0.5 + strength * 0.12 : 0.14;
  }
  f.tension = lerp(f.tension, clamp(tensionTarget / lineBonus, 0.05, 1.12), dt * 5.5);

  // Distance: reeling closes it, runs and slack give it back.
  if (state.holding) {
    const rate = (f.tired ? 4.6 : 2.7) * reelBonus * (f.running ? 0.22 : 1);
    f.dist -= rate * dt;
    if (t >= f.reelClickAt) { sfx.reelClick(); f.reelClickAt = t + 0.09; }
  } else if (f.running) {
    f.dist += (1.5 + strength) * dt;
  } else {
    f.dist += 0.35 * dt;
  }
  f.dist = clamp(f.dist, 0, 52);

  // Stamina drains when the line is worked in the green band.
  const inGreen = f.tension > 0.3 && f.tension < 0.8;
  if (inGreen) f.stamina -= dt * (f.running ? 0.085 : 0.055) * reelBonus;
  else if (state.holding && !f.running) f.stamina -= dt * 0.03;
  f.stamina = Math.max(0, f.stamina);

  // Snap risk builds in the red, bleeds away below it.
  if (f.tension > 0.86) f.snapRisk += dt * (f.tension - 0.82) * 2.6;
  else f.snapRisk = Math.max(0, f.snapRisk - dt * 0.7);

  // The fish's screen place follows its distance, darting sideways on runs.
  const base = castPoint(clamp(f.dist, 4, 46));
  const dart = f.running ? f.runDir * Math.min(150, (f.runUntil - t) * 130) : Math.sin(t * 1.7) * 26;
  f.fishX = lerp(f.fishX, base.x + dart, dt * 3.4);
  f.fishY = lerp(f.fishY, base.y + 16, dt * 3.4);

  // Leaps: the money moment, more often as it tires.
  if (t >= f.leapAt) {
    f.leap = 1;
    f.leapAt = t + 1.5 + state.rng() * 2.4;
    splash(state, f.fishX, f.fishY, 18, '#ffffff', 1.2);
    sfx.splash();
  }
  f.leap = Math.max(0, f.leap - dt * 1.5);
  if (state.rng() < dt * 2.2) {
    state.ripples.push({ x: f.fishX, y: f.fishY + 6, r: 10, age: 0, life: 1 });
  }

  if (f.snapRisk >= 1) {
    loseFish(state, t, '💥 The line snapped! Release during its runs.');
  } else if (f.dist > 50) {
    loseFish(state, t, 'It reached the deep and shook free…');
  } else if (f.dist <= 2.2) {
    landFish(state, t);
  }
}

export function sellAll(state, t) {
  const unsold = state.catches.filter((c) => !c.sold);
  if (!unsold.length) return;
  const total = unsold.reduce((s, c) => s + c.value, 0);
  unsold.forEach((c) => { c.sold = true; });
  state.coins += total;
  say(state, `🪙 Sold ${unsold.length} fish for ${total}c`, t, 2.6);
  sfx.coin();
}

export function buyBait(state, baitId, t) {
  const bait = BAITS.find((b) => b.id === baitId);
  const cost = bait.cost * 5;
  if (state.coins < cost) { sfx.denied(); return; }
  state.coins -= cost;
  state.baitStock[baitId] += 5;
  say(state, `${bait.icon} +5 ${bait.name}`, t, 1.8);
  sfx.buy();
}

export function buyUpgrade(state, upgradeId, t) {
  const up = UPGRADES.find((u) => u.id === upgradeId);
  const level = state.upgrades[upgradeId];
  if (level >= up.max || state.coins < up.prices[level]) { sfx.denied(); return; }
  state.coins -= up.prices[level];
  state.upgrades[upgradeId] += 1;
  say(state, `${up.icon} ${up.name} upgraded to ${level + 1}!`, t, 2.4);
  sfx.buy();
}

export function nextDay(state, t) {
  state.day += 1;
  state.hour = DAY_START + 0.25;
  state.weather = WEATHERS[Math.floor(state.rng() * WEATHERS.length)].id;
  state.phase = 'aim';
  state.panel = null;
  state.caughtCard = null;
  rollQuests(state);
  seedShadows(state);
  say(state, `🌅 Day ${state.day} — first light on the lake`, t, 3);
  sfx.quest();
}
