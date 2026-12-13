import assert from 'node:assert/strict';
import {
  SPECIES, SPOTS, BAITS, mulberry32, pickSpecies, makeCatch, biteWindowSeconds,
  waitForBiteSeconds, fightStep, dayGoal, dailyQuest, questProgress, buyUpgrade, castDistance,
} from '../game/src/logic.js';

let passed = 0;
const check = (name, fn) => { fn(); passed++; console.log('ok -', name); };

check('18 species, every spot has fish, rarities present', () => {
  assert.equal(SPECIES.length, 18);
  assert.equal(new Set(SPECIES.map((s) => s.id)).size, 18);
  for (let spot = 0; spot < 3; spot++) assert.ok(SPECIES.some((s) => s.spots.includes(spot)), SPOTS[spot].name);
  for (const r of ['common', 'uncommon', 'rare', 'legendary']) assert.ok(SPECIES.some((s) => s.rarity === r));
  for (const s of SPECIES) { assert.ok(s.maxKg > s.minKg); assert.ok(s.value > 0); assert.ok(s.fight > 0); }
});

check('pickSpecies respects spot and is deterministic with a seed', () => {
  const a = mulberry32(42), b = mulberry32(42);
  for (let i = 0; i < 200; i++) {
    const s1 = pickSpecies(a, 2, 1, 3), s2 = pickSpecies(b, 2, 1, 3);
    assert.equal(s1.id, s2.id);
    assert.ok(s1.spots.includes(2));
  }
});

check('better bait raises rare share', () => {
  const share = (bait) => {
    const rng = mulberry32(9); let rare = 0;
    for (let i = 0; i < 4000; i++) { const s = pickSpecies(rng, 2, bait, 1); if (s.rarity !== 'common') rare++; }
    return rare / 4000;
  };
  assert.ok(share(2) > share(0) + 0.05, `${share(0)} -> ${share(2)}`);
});

check('makeCatch stays in species bounds and pays coins', () => {
  const rng = mulberry32(3);
  for (const sp of SPECIES) for (let i = 0; i < 50; i++) {
    const c = makeCatch(rng, sp);
    assert.ok(c.kg >= sp.minKg && c.kg <= sp.maxKg, `${sp.name} ${c.kg}`);
    assert.ok(c.coins >= 3 && c.cm > 10);
  }
});

check('bite window: legendary is tighter, bait helps; rain bites sooner', () => {
  const leg = SPECIES.find((s) => s.rarity === 'legendary');
  const com = SPECIES.find((s) => s.rarity === 'common');
  assert.ok(biteWindowSeconds(leg) < biteWindowSeconds(com));
  assert.ok(biteWindowSeconds(com, 2) > biteWindowSeconds(com, 0));
  const rng = mulberry32(5);
  assert.ok(waitForBiteSeconds(rng, 2, 'Rain') < 3);
});

check('fight: reeling in the green lands a fish; slack escapes; over-tension snaps', () => {
  const fish = SPECIES.find((s) => s.id === 'pier-perch');
  // sensible play: reel until tension 0.72, ease until 0.38
  let st = { tension: 0.42, distance: 0.92, stamina: 1, slackTime: 0, surge: 0 };
  const rng = mulberry32(11); let landed = false;
  for (let t = 0; t < 90 && !landed; t += 1 / 60) {
    const r = fightStep(st, 1 / 60, st.tension < 0.72, fish, { rod: 0, line: 0 }, rng);
    st = r.state; landed = r.landed;
    assert.ok(!r.snapped, 'sensible play must not snap');
  }
  assert.ok(landed, 'fish should be landed');
  // never reel -> slack escape
  st = { tension: 0.4, distance: 0.9, stamina: 1, slackTime: 0, surge: 0 };
  let escaped = false;
  for (let t = 0; t < 10 && !escaped; t += 1 / 60) { const r = fightStep(st, 1 / 60, false, fish, { rod: 0, line: 0 }, rng); st = r.state; escaped = r.escaped; }
  assert.ok(escaped);
  // always reel against a legendary -> snap
  const leg = SPECIES.find((s) => s.rarity === 'legendary');
  st = { tension: 0.42, distance: 0.92, stamina: 1, slackTime: 0, surge: 0 };
  let snapped = false;
  for (let t = 0; t < 10 && !snapped; t += 1 / 60) { const r = fightStep(st, 1 / 60, true, leg, { rod: 0, line: 0 }, rng); st = r.state; snapped = r.snapped; }
  assert.ok(snapped);
  // better line raises the snap limit (same tension survives)
  const hot = { tension: 1.0, distance: 0.5, stamina: 0.5, slackTime: 0, surge: 0 };
  assert.ok(fightStep(hot, 0.001, false, fish, { rod: 0, line: 0 }, rng).snapped);
  assert.ok(!fightStep(hot, 0.001, false, fish, { rod: 0, line: 2 }, rng).snapped);
});

check('economy: goals grow, quests progress, upgrades cost and cap', () => {
  assert.ok(dayGoal(3) > dayGoal(1));
  const q = dailyQuest(1);
  assert.equal(questProgress(q, [{ coins: 10 }, { coins: 20 }]), 2);
  const poor = buyUpgrade(10, { rod: 0, line: 0 }, 'rod');
  assert.equal(poor.ok, false); assert.equal(poor.coins, 10);
  const rich = buyUpgrade(1000, { rod: 0, line: 0 }, 'rod');
  assert.equal(rich.ok, true); assert.equal(rich.gear.rod, 1); assert.ok(rich.coins < 1000);
  assert.equal(buyUpgrade(9999, { rod: 2, line: 0 }, 'rod').ok, false);
  assert.ok(BAITS[2].cost > BAITS[0].cost);
});

check('cast distance grows with power', () => {
  assert.ok(castDistance(1, 0).dist > castDistance(0.2, 0).dist);
  assert.ok(castDistance(0.8, 1).side > 0 && castDistance(0.8, -1).side < 0);
});

console.log(`\n${passed} tests passed`);
