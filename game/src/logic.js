// Dawnlight Angler - pure game logic (no DOM), shared by the browser game and Node tests.

export const SPOTS = [
  { id: 'pier', name: 'Sunrise Pier', depth: 'shallow', hue: 199, blurb: 'Warm planks, gulls, easy dawn fish.' },
  { id: 'mangrove', name: 'Mangrove Bend', depth: 'mid', hue: 174, blurb: 'Roots and shade hide heavier fish.' },
  { id: 'deep', name: 'Moonlit Deep', depth: 'deep', hue: 232, blurb: 'Cold dark water. Rare things rise here.' },
];

export const PHASES = [
  { id: 'dawn', name: 'Dawn', sky: ['#2b3a67', '#f7b267'], sun: 0.18 },
  { id: 'day', name: 'Day', sky: ['#3a86c8', '#bfe8ff'], sun: 0.85 },
  { id: 'dusk', name: 'Dusk', sky: ['#43305e', '#f4845f'], sun: 0.25 },
  { id: 'night', name: 'Night', sky: ['#0b1026', '#27436e'], sun: 0.05 },
];

export const WEATHERS = ['Calm', 'Breezy', 'Rain', 'Golden calm'];

// 18 original species. weight = base spawn weight, value = coins per kg, fight = stamina/power.
export const SPECIES = [
  { id: 'dawn-minnow', name: 'Dawn Minnow', rarity: 'common', spots: [0, 1], minKg: 0.1, maxKg: 0.6, value: 18, fight: 0.35, color: '#ffd166', belly: '#fff3c4', pattern: 'stripe' },
  { id: 'pier-perch', name: 'Pier Perch', rarity: 'common', spots: [0], minKg: 0.3, maxKg: 1.4, value: 26, fight: 0.5, color: '#f4a261', belly: '#ffe8d6', pattern: 'bars' },
  { id: 'gullfin', name: 'Gullfin Bream', rarity: 'common', spots: [0, 2], minKg: 0.4, maxKg: 1.8, value: 30, fight: 0.55, color: '#e9edc9', belly: '#ffffff', pattern: 'spots' },
  { id: 'coral-darter', name: 'Coral Darter', rarity: 'uncommon', spots: [0], minKg: 0.2, maxKg: 0.9, value: 64, fight: 0.7, color: '#ef476f', belly: '#ffd6e0', pattern: 'stripe' },
  { id: 'sunscale', name: 'Sunscale Trout', rarity: 'uncommon', spots: [0, 1], minKg: 0.8, maxKg: 3.2, value: 58, fight: 0.85, color: '#ffb703', belly: '#fff0b3', pattern: 'spots' },
  { id: 'mangrove-cat', name: 'Mangrove Catfish', rarity: 'common', spots: [1], minKg: 0.9, maxKg: 4.5, value: 34, fight: 0.9, color: '#6a994e', belly: '#d8f3dc', pattern: 'plain' },
  { id: 'root-eel', name: 'Root Eel', rarity: 'uncommon', spots: [1, 2], minKg: 0.6, maxKg: 3.8, value: 72, fight: 1.05, color: '#386641', belly: '#a7c957', pattern: 'stripe' },
  { id: 'mudskipper-king', name: 'Mudskipper King', rarity: 'rare', spots: [1], minKg: 0.5, maxKg: 1.6, value: 160, fight: 1.0, color: '#bc6c25', belly: '#faedcd', pattern: 'spots' },
  { id: 'jade-snapper', name: 'Jade Snapper', rarity: 'uncommon', spots: [1], minKg: 1.0, maxKg: 5.0, value: 66, fight: 1.1, color: '#2a9d8f', belly: '#caf0f8', pattern: 'bars' },
  { id: 'amber-koi', name: 'Amber Koi', rarity: 'rare', spots: [0, 1], minKg: 1.2, maxKg: 6.0, value: 150, fight: 1.15, color: '#fb8500', belly: '#ffe5b4', pattern: 'spots' },
  { id: 'deep-lantern', name: 'Lanternfish', rarity: 'common', spots: [2], minKg: 0.3, maxKg: 1.5, value: 44, fight: 0.65, color: '#4361ee', belly: '#b8f7ff', pattern: 'glow' },
  { id: 'moon-mackerel', name: 'Moon Mackerel', rarity: 'uncommon', spots: [2, 0], minKg: 0.7, maxKg: 3.4, value: 70, fight: 1.2, color: '#90e0ef', belly: '#ffffff', pattern: 'bars' },
  { id: 'abyss-ray', name: 'Abyss Ray', rarity: 'rare', spots: [2], minKg: 4.0, maxKg: 14.0, value: 120, fight: 1.7, color: '#5e548e', belly: '#e0aaff', pattern: 'spots' },
  { id: 'glass-eel', name: 'Glass Eel', rarity: 'rare', spots: [2, 1], minKg: 0.4, maxKg: 2.0, value: 190, fight: 1.25, color: '#caf0f8', belly: '#ffffff', pattern: 'glow' },
  { id: 'ember-bass', name: 'Ember Bass', rarity: 'uncommon', spots: [1, 0], minKg: 1.0, maxKg: 4.2, value: 62, fight: 1.05, color: '#d62828', belly: '#ffb4a2', pattern: 'bars' },
  { id: 'tide-dancer', name: 'Tide Dancer', rarity: 'rare', spots: [0, 2], minKg: 0.8, maxKg: 2.8, value: 175, fight: 1.45, color: '#ff70a6', belly: '#ffd670', pattern: 'stripe' },
  { id: 'old-sunfather', name: 'Old Sunfather', rarity: 'legendary', spots: [2], minKg: 8.0, maxKg: 22.0, value: 320, fight: 2.3, color: '#ffba08', belly: '#fff3b0', pattern: 'glow' },
  { id: 'first-light-leviathan', name: 'First-Light Leviathan', rarity: 'legendary', spots: [2, 1], minKg: 10.0, maxKg: 30.0, value: 420, fight: 2.6, color: '#ff8fab', belly: '#ffe5ec', pattern: 'glow' },
];

export const RARITY_WEIGHT = { common: 100, uncommon: 42, rare: 13, legendary: 2.2 };

export const BAITS = [
  { id: 'crumb', name: 'Bread Crumb', cost: 0, rarityBoost: 1, biteSpeed: 1 },
  { id: 'worm', name: 'Glow Worm', cost: 6, rarityBoost: 1.6, biteSpeed: 1.35 },
  { id: 'shrimp', name: 'Golden Shrimp', cost: 16, rarityBoost: 2.6, biteSpeed: 1.7 },
];

export const UPGRADES = {
  rod: [
    { name: 'Bamboo Rod', power: 1, cost: 0 },
    { name: 'Cedar Rod', power: 1.35, cost: 180 },
    { name: 'Dawncarbon Rod', power: 1.8, cost: 520 },
  ],
  line: [
    { name: 'Twine Line', strength: 1, cost: 0 },
    { name: 'Braided Line', strength: 1.45, cost: 160 },
    { name: 'Moonwire Line', strength: 2.0, cost: 480 },
  ],
};

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function pickSpecies(rng, spotIdx, baitIdx = 0, phaseIdx = 0) {
  const bait = BAITS[baitIdx] || BAITS[0];
  const pool = SPECIES.filter((s) => s.spots.includes(spotIdx));
  let total = 0;
  const weights = pool.map((s) => {
    let w = RARITY_WEIGHT[s.rarity];
    if (s.rarity !== 'common') w *= bait.rarityBoost;
    if (phaseIdx === 3 && s.pattern === 'glow') w *= 2.4; // glowing fish rise at night
    if (phaseIdx === 0 && (s.id === 'sunscale' || s.id === 'old-sunfather')) w *= 2;
    total += w;
    return w;
  });
  let roll = rng() * total;
  for (let i = 0; i < pool.length; i++) {
    roll -= weights[i];
    if (roll <= 0) return pool[i];
  }
  return pool[pool.length - 1];
}

export function makeCatch(rng, species) {
  const t = Math.pow(rng(), 1.6); // big fish are rarer
  const kg = +(species.minKg + (species.maxKg - species.minKg) * t).toFixed(2);
  const cm = Math.round(12 + Math.cbrt(kg) * 26 + rng() * 6);
  const coins = Math.max(3, Math.round(kg * species.value * (0.9 + rng() * 0.35)));
  return { speciesId: species.id, name: species.name, rarity: species.rarity, kg, cm, coins };
}

// Seconds the player has to hook after the "!" appears.
export function biteWindowSeconds(species, baitIdx = 0) {
  const base = species.rarity === 'legendary' ? 0.55 : species.rarity === 'rare' ? 0.75 : 1.0;
  return base * (1 + baitIdx * 0.12);
}

export function waitForBiteSeconds(rng, baitIdx = 0, weather = 'Calm') {
  const bait = BAITS[baitIdx] || BAITS[0];
  let s = 1.6 + rng() * 3.4;
  s /= bait.biteSpeed;
  if (weather === 'Rain') s *= 0.75;
  if (weather === 'Golden calm') s *= 0.85;
  return s;
}

// Fight simulation step. state: {tension 0..1.2, distance 0..1 (1=far), stamina 0..1, slackTime}
// reeling=true while the player holds. Returns new state plus outcome flags.
export function fightStep(state, dt, reeling, fish, gear = { rod: 0, line: 0 }, rng = Math.random) {
  const rod = UPGRADES.rod[gear.rod] || UPGRADES.rod[0];
  const line = UPGRADES.line[gear.line] || UPGRADES.line[0];
  const s = { ...state };
  // Fish surges in bursts; stamina drains when it fights against a taut line.
  s.surge = Math.max(0, (s.surge || 0) - dt);
  if (s.surge <= 0 && rng() < dt * 0.55 * fish.fight) s.surge = 0.5 + rng() * 0.9;
  const surging = s.surge > 0.25;
  const fishPull = fish.fight * (surging ? 0.34 : 0.13) * (0.45 + s.stamina * 0.75);
  if (reeling) {
    s.tension += dt * (0.55 * rod.power + fishPull);
    s.distance -= dt * 0.16 * rod.power * (s.tension > 0.25 ? 1 : 0.35);
    s.stamina -= dt * 0.055 * (0.6 + s.tension);
  } else {
    s.tension -= dt * 0.62;
    s.distance += dt * (surging ? 0.075 * fish.fight : 0.012);
    s.stamina = Math.min(1, s.stamina + dt * 0.012);
  }
  s.tension = Math.max(0, Math.min(1.25, s.tension));
  s.distance = Math.max(0, Math.min(1.05, s.distance));
  s.stamina = Math.max(0, s.stamina);
  s.slackTime = s.tension < 0.08 ? (s.slackTime || 0) + dt : 0;
  const snapLimit = 0.98 * line.strength > 1.18 ? 1.18 : 0.82 + 0.16 * line.strength;
  return {
    state: s,
    surging,
    snapped: s.tension >= snapLimit,
    escaped: s.slackTime > 1.6 || s.distance >= 1.04,
    landed: s.distance <= 0.02,
    inGreen: s.tension >= 0.3 && s.tension <= 0.78,
  };
}

export function dayGoal(day) {
  return 120 + (day - 1) * 90;
}

export function dailyQuest(day) {
  const quests = [
    { text: 'Catch 5 fish today', kind: 'count', target: 5, reward: 60 },
    { text: 'Earn 250 coins today', kind: 'coins', target: 250, reward: 80 },
    { text: 'Catch a rare or better fish', kind: 'rare', target: 1, reward: 120 },
    { text: 'Catch 3 fish at Mangrove Bend', kind: 'spot1', target: 3, reward: 90 },
    { text: 'Land a fish over 4 kg', kind: 'big', target: 1, reward: 110 },
  ];
  return quests[(day - 1) % quests.length];
}

export function questProgress(quest, catchesToday) {
  if (quest.kind === 'count') return catchesToday.length;
  if (quest.kind === 'coins') return catchesToday.reduce((a, c) => a + c.coins, 0);
  if (quest.kind === 'rare') return catchesToday.filter((c) => c.rarity === 'rare' || c.rarity === 'legendary').length;
  if (quest.kind === 'spot1') return catchesToday.filter((c) => c.spot === 1).length;
  if (quest.kind === 'big') return catchesToday.filter((c) => c.kg > 4).length;
  return 0;
}

// Buy next tier of rod/line, or a bait pack. Returns {ok, coins, gear/baitStock, message}.
export function buyUpgrade(coins, gear, kind) {
  const tiers = UPGRADES[kind];
  const next = gear[kind] + 1;
  if (!tiers || next >= tiers.length) return { ok: false, coins, gear, message: 'Already the best.' };
  const cost = tiers[next].cost;
  if (coins < cost) return { ok: false, coins, gear, message: `Need ${cost} coins.` };
  return { ok: true, coins: coins - cost, gear: { ...gear, [kind]: next }, message: `Bought ${tiers[next].name}!` };
}

export function castDistance(power, aim) {
  // power 0..1, aim -1..1 (left/right). Returns landing offset in "water units".
  return { dist: 0.25 + power * 0.7, side: aim * (0.3 + power * 0.5) };
}
