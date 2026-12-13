// Dawnlight Angler — deterministic staging for the entry screenshots.
// Each scene sets the real game state (phase, fish, log, hour, weather)
// and lets the normal renderer paint it: no mock-ups, just the game
// caught at its best moments. Open game/?shot=fight|bite|log|dusk.

import { SPECIES, SPOTS } from './config.js';
import { castPoint } from './art.js';
import { seedShadows } from './game.js';

const byId = (id) => SPECIES.find((s) => s.id === id);

function entry(state, speciesId, kg, spotId, bait, sold) {
  const species = byId(speciesId);
  const spot = SPOTS.find((s) => s.id === spotId);
  return {
    species, kg, rarity: species.rarity, spot: spotId, spotName: spot.name,
    bait, day: state.day, hour: state.hour, sold,
    value: Math.max(2, Math.round(kg * species.price * (0.85 + species.rarity * 0.12))),
  };
}

function stockTheLog(state) {
  state.catches = [
    entry(state, 'dace', 0.31, 'reeds', 'worm', true),
    entry(state, 'perch', 0.84, 'reeds', 'spinner', true),
    entry(state, 'carp', 2.46, 'reeds', 'worm', false),
    entry(state, 'bass', 1.72, 'jetty', 'spinner', false),
    entry(state, 'trout', 1.18, 'jetty', 'worm', false),
    entry(state, 'perch', 0.62, 'jetty', 'spinner', false),
    entry(state, 'pike', 3.84, 'deep', 'spinner', false),
  ];
  state.totalCaught = 11;
  state.coins = 186;
  state.quests[0].progress = 2;
  state.quests[1].progress = 1;
  state.quests[1].done = true;
}

export function stageShot(state, name, t) {
  stockTheLog(state);
  if (name === 'fight') {
    // Cover: dawn, a jetty bass leaping on a tight line.
    state.hour = 6.7;
    state.weather = 'clear';
    state.spot = 'jetty';
    state.bait = 'spinner';
    state.phase = 'fight';
    const p = castPoint(17);
    state.fight = {
      species: byId('bass'), kg: 2.14, dist: 14.2, startDist: 26,
      stamina: 0.42, maxStamina: 1.05, tension: 0.68, snapRisk: 0,
      running: false, runDir: 1, runUntil: 0, nextRunAt: t + 99,
      tired: false, fishX: p.x + 108, fishY: p.y + 10,
      leap: 0.86, leapAt: t + 99, reelClickAt: 0,
    };
    state.message = '🐟 Jetty Bass on!';
    state.messageUntil = t + 99;
  } else if (name === 'bite') {
    // Mist on the jetty, bobber plunging, strike ring draining.
    state.hour = 7.4;
    state.weather = 'mist';
    state.spot = 'jetty';
    state.bait = 'worm';
    state.phase = 'bite';
    state.bobber = castPoint(25);
    state.wait = { species: byId('trout'), kg: 1.4, dip: 1, nibbles: [] };
    state.biteUntil = t + 0.46;
    state.castAnim = { dist: 25 };
    state.shadows[0].x = state.bobber.x - 26;
    state.shadows[0].y = state.bobber.y + 44;
    state.shadows[0].species = byId('trout');
    state.shadows[0].len = 118;
  } else if (name === 'log') {
    // Afternoon breeze over the deep mirror, log open: the day's worth.
    state.hour = 15.8;
    state.weather = 'breeze';
    state.spot = 'deep';
    state.bait = 'glow';
    state.phase = 'aim';
    state.panel = 'log';
    state.aimX = 980;
  } else if (name === 'dusk') {
    // Last light and the lake's lantern in the net.
    state.hour = 18.25;
    state.weather = 'clear';
    state.spot = 'deep';
    state.bait = 'glow';
    state.upgrades.lantern = 1;
    state.phase = 'caught';
    const koi = entry(state, 'koi', 2.38, 'deep', 'glow', false);
    state.catches.push(koi);
    state.totalCaught = 12;
    state.caughtCard = { ...koi, at: t - 0.6 };
  }
  seedShadows(state);
  if (name === 'bite') {
    state.shadows[0].x = state.bobber.x - 26;
    state.shadows[0].y = state.bobber.y + 44;
    state.shadows[0].species = byId('trout');
    state.shadows[0].len = 118;
  }
  return state;
}
