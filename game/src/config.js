// Dawnlight Angler — species, spots, weather, bait and shop data.
// Every fish has a home water, a favourite sky and a temperament, so where
// and when you cast matters as much as how well you reel.

export const SPECIES = [
  {
    id: 'dace', name: 'Silver Dace', latin: 'Leuciscus dawnlighti',
    body: '#cfe6ef', belly: '#f4fbff', fin: '#7fb6c9', stripe: '#8fc7d9',
    pattern: 'plain', kg: [0.08, 0.45], price: 14, fight: 0.35, rarity: 1,
    spots: { reeds: 5, jetty: 3, deep: 1 }, weather: { clear: 1.2, breeze: 1, rain: 0.8, mist: 0.9 },
    hours: [6, 19], baits: { worm: 1.4, spinner: 0.8, glow: 0.6 },
    blurb: 'A bright little schooling fish that flashes like dropped coins.',
  },
  {
    id: 'perch', name: 'Ember Perch', latin: 'Perca emberis',
    body: '#e8913a', belly: '#ffd9a0', fin: '#c2541f', stripe: '#8a3b12',
    pattern: 'bars', kg: [0.2, 1.1], price: 26, fight: 0.55, rarity: 1,
    spots: { reeds: 5, jetty: 4, deep: 1 }, weather: { clear: 1.3, breeze: 1.1, rain: 0.7, mist: 0.8 },
    hours: [6, 17], baits: { worm: 1.2, spinner: 1.3, glow: 0.5 },
    blurb: 'Striped orange and brave — it hits a spinner hard at first light.',
  },
  {
    id: 'carp', name: 'Reed Carp', latin: 'Cyprinus harundinis',
    body: '#b98a4e', belly: '#ecd3a3', fin: '#8a5f2c', stripe: '#97703a',
    pattern: 'scales', kg: [0.8, 4.2], price: 18, fight: 0.8, rarity: 2,
    spots: { reeds: 5, jetty: 2, deep: 2 }, weather: { clear: 0.9, breeze: 1, rain: 1.5, mist: 1.1 },
    hours: [6, 19], baits: { worm: 1.6, spinner: 0.4, glow: 0.7 },
    blurb: 'Slow, heavy and stubborn. Rain wakes the big ones in the reeds.',
  },
  {
    id: 'bass', name: 'Jetty Bass', latin: 'Micropterus pontis',
    body: '#5d8a5a', belly: '#e6efc8', fin: '#3c5f3a', stripe: '#2f4d2c',
    pattern: 'stripe', kg: [0.5, 2.8], price: 34, fight: 0.95, rarity: 2,
    spots: { reeds: 2, jetty: 6, deep: 2 }, weather: { clear: 1, breeze: 1.4, rain: 0.9, mist: 0.7 },
    hours: [7, 18], baits: { worm: 0.7, spinner: 1.7, glow: 0.8 },
    blurb: 'Lurks under the sunken jetty and ambushes anything that glitters.',
  },
  {
    id: 'trout', name: 'Mist Trout', latin: 'Salmo nebulae',
    body: '#7d9bb3', belly: '#f2e8e4', fin: '#c97b84', stripe: '#e8a0a8',
    pattern: 'spots', kg: [0.4, 2.2], price: 44, fight: 1.05, rarity: 3,
    spots: { reeds: 1, jetty: 4, deep: 4 }, weather: { clear: 0.7, breeze: 1, rain: 1.2, mist: 1.8 },
    hours: [6, 11], baits: { worm: 0.9, spinner: 1.2, glow: 1.1 },
    blurb: 'Only rises while the mist still sits on the water. Handle gently.',
  },
  {
    id: 'pike', name: 'Deep Pike', latin: 'Esox profundus',
    body: '#4a6b4f', belly: '#d8e4b8', fin: '#33503a', stripe: '#cfe0a0',
    pattern: 'pike', kg: [1.5, 6.5], price: 40, fight: 1.35, rarity: 3,
    spots: { reeds: 0, jetty: 2, deep: 6 }, weather: { clear: 0.8, breeze: 1.2, rain: 1.1, mist: 1 },
    hours: [8, 19], baits: { worm: 0.3, spinner: 1.5, glow: 1 },
    blurb: 'A green torpedo from the deep mirror. It runs first and asks later.',
  },
  {
    id: 'catfish', name: 'Moon Catfish', latin: 'Silurus lunae',
    body: '#4c4a72', belly: '#b9b4d6', fin: '#35335a', stripe: '#8f8ac0',
    pattern: 'whiskers', kg: [1.2, 5.5], price: 52, fight: 1.2, rarity: 4,
    spots: { reeds: 1, jetty: 3, deep: 5 }, weather: { clear: 0.6, breeze: 0.8, rain: 1.3, mist: 1.4 },
    hours: [16, 19], baits: { worm: 1.1, spinner: 0.5, glow: 1.8 },
    blurb: 'Whiskers tasting the dusk. A glow grub after four o’clock is irresistible.',
  },
  {
    id: 'koi', name: 'Lantern Koi', latin: 'Cyprinus lucerna',
    body: '#f2f0e6', belly: '#ffffff', fin: '#e4572e', stripe: '#e4572e',
    pattern: 'koi', kg: [0.9, 3.6], price: 160, fight: 1.15, rarity: 5,
    spots: { reeds: 1, jetty: 1, deep: 4 }, weather: { clear: 1.1, breeze: 0.7, rain: 0.6, mist: 1.6 },
    hours: [6, 9], baits: { worm: 0.4, spinner: 0.4, glow: 2.2 },
    blurb: 'The lake’s living lantern. Photograph it, admire it, let it go rich.',
  },
];

export const SPOTS = [
  {
    id: 'reeds', name: 'Reed Shallows', key: '1', depth: '0.6 m', castRange: [10, 26],
    note: 'Warm, weedy, generous. Carp and perch feed here all morning.',
  },
  {
    id: 'jetty', name: 'Sunken Jetty', key: '2', depth: '2.4 m', castRange: [14, 34],
    note: 'Old posts, deep shade. Bass ambush spinners from the timbers.',
  },
  {
    id: 'deep', name: 'The Deep Mirror', key: '3', depth: '7 m', castRange: [20, 44],
    note: 'Still, dark and honest. Pike, catfish — and something that glows.',
  },
];

export const WEATHERS = [
  { id: 'clear', name: 'Clear dawn', icon: '☀', bite: 1.0, note: 'Sight-feeders are bold.' },
  { id: 'breeze', name: 'Breeze', icon: '≋', bite: 1.15, note: 'A ripple hides your line.' },
  { id: 'rain', name: 'Soft rain', icon: '☂', bite: 1.25, note: 'Rain rings wake the carp.' },
  { id: 'mist', name: 'Lake mist', icon: '☁', bite: 0.95, note: 'Trout and koi love the mist.' },
];

export const BAITS = [
  { id: 'worm', name: 'Garden Worm', icon: '🪱', cost: 0, note: 'Free and honest. Carp approve.' },
  { id: 'spinner', name: 'Copper Spinner', icon: '✦', cost: 6, note: 'Glitter for bass, perch and pike.' },
  { id: 'glow', name: 'Glow Grub', icon: '✧', cost: 14, note: 'A lantern in the dark water.' },
];

export const UPGRADES = [
  {
    id: 'rod', name: 'Willow Rod', icon: '🎣', max: 3, prices: [60, 140, 280],
    note: 'Wider strike window, longer casts, softer hands on the line.',
  },
  {
    id: 'line', name: 'Braided Line', icon: '🧵', max: 3, prices: [50, 120, 240],
    note: 'Holds more tension before it sings — and before it snaps.',
  },
  {
    id: 'reel', name: 'Brass Reel', icon: '⚙', max: 3, prices: [55, 130, 260],
    note: 'Reels faster and tires a running fish sooner.',
  },
  {
    id: 'lantern', name: 'Dock Lantern', icon: '🏮', max: 2, prices: [80, 200],
    note: 'Dusk bites come quicker and rarer fish drift into the light.',
  },
];

export const QUEST_POOL = [
  { id: 'q-reeds', text: 'Land 3 in Reed Shallows', goal: 3, reward: 45, test: (c) => c.spot === 'reeds' },
  { id: 'q-heavy', text: 'Land a fish over 2 kg', goal: 1, reward: 60, test: (c) => c.kg > 2 },
  { id: 'q-spinner', text: 'Catch 2 on Copper Spinner', goal: 2, reward: 50, test: (c) => c.bait === 'spinner' },
  { id: 'q-rare', text: 'Catch a rarity ★★★ fish or better', goal: 1, reward: 80, test: (c) => c.rarity >= 3 },
  { id: 'q-value', text: 'Fill the log with 120c of fish', goal: 120, reward: 55, test: null },
  { id: 'q-deep', text: 'Land 2 fish from the Deep Mirror', goal: 2, reward: 70, test: (c) => c.spot === 'deep' },
];

export const DAY_START = 6;      // 06:00, first light
export const DAY_END = 19;       // 19:00, last light
export const CAST_MINUTES = 35;  // each cast moves the sun along
