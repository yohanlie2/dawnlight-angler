// Dawnlight Angler - canvas fishing game. All art is drawn in code; no assets, no network.
import {
  SPOTS, PHASES, WEATHERS, SPECIES, BAITS, UPGRADES,
  mulberry32, pickSpecies, makeCatch, biteWindowSeconds, waitForBiteSeconds,
  fightStep, dayGoal, dailyQuest, questProgress, buyUpgrade, castDistance,
} from './logic.js';

const cv = document.getElementById('game');
const ctx = cv.getContext('2d');
const W = 1280, H = 800;
const params = new URLSearchParams(location.search);
const shot = params.get('shot');
const rng = mulberry32(Number(params.get('seed') || 7));

const G = {
  mode: 'idle', // idle | charging | flying | waiting | bite | fight | card
  spot: 0, bait: 1, coins: 240, day: 1, hour: 6.2, weather: 'Golden calm',
  gear: { rod: 0, line: 0 },
  power: 0, powerDir: 1, aim: 0.25,
  bobber: null, flyT: 0, flyFrom: null, flyTo: null,
  waitT: 0, biteT: 0, species: null, fight: null, reeling: false,
  catches: [], today: [], collection: new Set(), questDone: false, goalDone: false,
  panel: null, // 'log' | 'shop' | 'both'
  message: 'Hold Space or mouse to charge your cast. Release to throw!',
  msgT: 0, muted: false, time: 0, splash: [], ripples: [], buttons: [],
  lastCatch: null, shadowFish: [],
};
for (let i = 0; i < 7; i++) {
  G.shadowFish.push({ x: 480 + rng() * 720, y: 520 + rng() * 210, v: (rng() - 0.5) * 26, s: 0.7 + rng() * 0.9, ph: rng() * 9 });
}

// ---------- audio (tiny WebAudio synth) ----------
let AC = null;
function tone(freq, dur, type = 'sine', vol = 0.12, slide = 0) {
  if (G.muted) return;
  try {
    AC = AC || new (window.AudioContext || window.webkitAudioContext)();
    const o = AC.createOscillator(), g = AC.createGain();
    o.type = type; o.frequency.value = freq;
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), AC.currentTime + dur);
    g.gain.setValueAtTime(vol, AC.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, AC.currentTime + dur);
    o.connect(g).connect(AC.destination); o.start(); o.stop(AC.currentTime + dur);
  } catch (e) { /* audio is optional */ }
}
const sfx = {
  cast: () => tone(620, 0.18, 'sine', 0.08, -380),
  splash: () => { tone(240, 0.22, 'triangle', 0.14, -140); tone(480, 0.12, 'sine', 0.06, -200); },
  bite: () => { tone(880, 0.12, 'square', 0.07); setTimeout(() => tone(1174, 0.16, 'square', 0.07), 110); },
  hook: () => tone(520, 0.2, 'sawtooth', 0.06, 500),
  reel: () => tone(1400 + Math.random() * 300, 0.05, 'square', 0.025),
  snap: () => tone(900, 0.3, 'sawtooth', 0.1, -760),
  catch: () => [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.22, 'triangle', 0.12), i * 110)),
  coin: () => tone(1568, 0.14, 'square', 0.05),
};

function phaseIdx() {
  const h = G.hour % 24;
  if (h < 8.5) return 0;
  if (h < 16.5) return 1;
  if (h < 19.5) return 2;
  return 3;
}
function clockText() {
  const h = Math.floor(G.hour % 24), m = Math.floor((G.hour % 1) * 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}
function say(text, secs = 3.5) { G.message = text; G.msgT = secs; }
function rodTip() {
  const bend = G.mode === 'fight' ? G.fight.tension * 46 : G.mode === 'charging' ? -G.power * 26 : 8;
  return { x: 452 - bend * 0.5, y: 338 + bend };
}
function advanceClock(hours) {
  G.hour += hours;
  if (G.hour >= 22) { // day ends, sleep to dawn
    const earned = G.today.reduce((a, c) => a + c.coins, 0);
    G.day += 1; G.hour = 6.2; G.today = []; G.questDone = false; G.goalDone = false;
    G.weather = WEATHERS[Math.floor(rng() * WEATHERS.length)];
    say(`Day ${G.day} dawns. Yesterday you earned ${earned} coins. New goal: ${dayGoal(G.day)} coins.`, 6);
  }
}

// ---------- gameplay ----------
function startCharge() {
  if (G.mode === 'bite') return hookFish();
  if (G.mode === 'card') { G.mode = 'idle'; say('Cast again, or open the Log (L) / Shop (S).'); return; }
  if (G.mode !== 'idle') return;
  const bait = BAITS[G.bait];
  if (G.coins < bait.cost) { G.bait = 0; say('Not enough coins for that bait, switched to Bread Crumb.'); }
  G.mode = 'charging'; G.power = 0; G.powerDir = 1;
}
function releaseCast() {
  if (G.mode === 'fight') { G.reeling = false; return; }
  if (G.mode !== 'charging') return;
  G.coins -= BAITS[G.bait].cost;
  const land = castDistance(G.power, G.aim);
  G.flyFrom = rodTip();
  G.flyTo = { x: 540 + land.dist * 600, y: 505 + land.dist * 185 + land.side * 40 };
  G.flyT = 0; G.mode = 'flying'; sfx.cast();
  advanceClock(0.35);
}
function landBobber() {
  G.bobber = { ...G.flyTo };
  G.mode = 'waiting';
  G.species = pickSpecies(rng, G.spot, G.bait, phaseIdx());
  G.waitT = waitForBiteSeconds(rng, G.bait, G.weather);
  addSplash(G.bobber.x, G.bobber.y, 14);
  sfx.splash();
  say('Bobber down. Watch the shadows... press on the ! to hook.');
}
function hookFish() {
  G.mode = 'fight';
  G.fight = { tension: 0.42, distance: 0.92, stamina: 1, slackTime: 0, surge: 0 };
  sfx.hook();
  say(`Hooked a ${G.species.name}! Hold to reel, ease off when tension runs red.`);
}
function loseFish(why) {
  G.mode = 'idle'; G.bobber = null; G.fight = null;
  if (why === 'snap') sfx.snap();
  say(why === 'snap' ? 'The line snapped! Ease off before tension hits the top.'
    : why === 'slack' ? 'Too slack, the fish shook the hook free.'
    : 'It ran too far and escaped.', 4);
}
function landFish() {
  const c = makeCatch(rng, G.species);
  c.spot = G.spot; c.n = G.catches.length + 1;
  G.catches.push(c); G.today.push(c); G.collection.add(c.speciesId);
  G.coins += c.coins; G.lastCatch = c;
  G.mode = 'card'; G.bobber = null; G.fight = null;
  sfx.catch(); setTimeout(sfx.coin, 480);
  const q = dailyQuest(G.day);
  if (!G.questDone && questProgress(q, G.today) >= q.target) {
    G.questDone = true; G.coins += q.reward;
    say(`Quest complete: ${q.text} (+${q.reward} coins)`, 6);
  }
  const earned = G.today.reduce((a, x) => a + x.coins, 0);
  if (!G.goalDone && earned >= dayGoal(G.day)) {
    G.goalDone = true; G.coins += 100;
    say(`Daily goal reached! +100 coin bonus.`, 6);
  }
}
function addSplash(x, y, n) {
  for (let i = 0; i < n; i++) G.splash.push({ x, y, vx: (rng() - 0.5) * 130, vy: -60 - rng() * 130, life: 0.55 });
  G.ripples.push({ x, y, r: 6, life: 1.4 });
}

function update(dt) {
  G.time += dt;
  if (G.msgT > 0) G.msgT -= dt;
  for (const f of G.shadowFish) {
    let tx = null;
    if (G.mode === 'waiting' && G.bobber) tx = G.bobber.x;
    if (tx !== null && Math.abs(f.x - tx) < 260) f.x += Math.sign(tx - f.x) * dt * 34;
    else { f.x += f.v * dt; if (f.x < 430 || f.x > 1240) f.v *= -1; }
    f.y += Math.sin(G.time * 1.7 + f.ph) * dt * 7;
    f.y = Math.max(490, Math.min(745, f.y));
  }
  G.splash = G.splash.filter((p) => (p.life -= dt) > 0);
  for (const p of G.splash) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 420 * dt; }
  G.ripples = G.ripples.filter((r) => (r.life -= dt) > 0);
  for (const r of G.ripples) r.r += dt * 46;
  if (G.mode === 'waiting' && rng() < dt * 0.8) G.ripples.push({ x: G.bobber.x, y: G.bobber.y, r: 4, life: 1.2 });

  if (G.mode === 'charging') {
    G.power += G.powerDir * dt * 0.85;
    if (G.power >= 1) { G.power = 1; G.powerDir = -1; }
    if (G.power <= 0) { G.power = 0; G.powerDir = 1; }
  } else if (G.mode === 'flying') {
    G.flyT += dt * 1.7;
    if (G.flyT >= 1) landBobber();
  } else if (G.mode === 'waiting') {
    G.waitT -= dt;
    if (G.waitT <= 0) {
      G.mode = 'bite'; G.biteT = biteWindowSeconds(G.species, G.bait);
      addSplash(G.bobber.x, G.bobber.y, 10); sfx.bite();
    }
  } else if (G.mode === 'bite') {
    G.biteT -= dt;
    if (G.biteT <= 0) { G.mode = 'idle'; G.bobber = null; say('Too slow, it took the bait and left.'); }
  } else if (G.mode === 'fight') {
    const r = fightStep(G.fight, dt, G.reeling, G.species, G.gear, rng);
    G.fight = r.state;
    if (G.reeling && rng() < dt * 9) sfx.reel();
    if (r.surging && rng() < dt * 2.2) {
      const p = fightFishPos(); addSplash(p.x, Math.min(p.y + 30, 640), 8);
    }
    if (r.snapped) loseFish('snap');
    else if (r.escaped) loseFish(G.fight.slackTime > 1.6 ? 'slack' : 'ran');
    else if (r.landed) landFish();
  }
}
function fightFishPos() {
  const d = G.fight ? G.fight.distance : 0.8;
  const x = 430 + d * 640;
  const jump = Math.max(0, Math.sin(G.time * 3.1)) ** 2;
  const y = 585 - jump * 120 + Math.sin(G.time * 7) * 5;
  return { x, y, jump };
}

// ---------- drawing helpers ----------
function rr(x, y, w, h, r, fill, stroke) {
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 2; ctx.stroke(); }
}
function text(str, x, y, size = 18, color = '#fff', align = 'left', bold = true) {
  ctx.font = `${bold ? '700 ' : ''}${size}px "Segoe UI", system-ui, sans-serif`;
  ctx.textAlign = align; ctx.textBaseline = 'middle';
  if (['#fff', '#ffd166', '#bcd6ff', '#8bf0b8', '#ffb4a2', '#dbe7ff', '#7d93bd'].includes(color)) {
    ctx.fillStyle = 'rgba(8,14,30,0.5)';
    ctx.fillText(str, x + 1.5, y + 1.5);
  }
  ctx.fillStyle = color; ctx.fillText(str, x, y);
}
function drawFish(x, y, len, sp, flip = 1, alpha = 1) {
  ctx.save(); ctx.translate(x, y); ctx.scale(flip, 1); ctx.globalAlpha = alpha;
  const h = len * 0.42, wag = Math.sin(G.time * 9 + x * 0.02) * len * 0.08;
  ctx.fillStyle = sp.color;
  ctx.beginPath(); // tail
  ctx.moveTo(-len * 0.42, 0); ctx.lineTo(-len * 0.72, -h * 0.62 + wag); ctx.lineTo(-len * 0.72, h * 0.62 + wag);
  ctx.closePath(); ctx.fill();
  const grad = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
  grad.addColorStop(0, sp.color); grad.addColorStop(1, sp.belly);
  ctx.fillStyle = grad;
  ctx.beginPath(); ctx.ellipse(0, 0, len / 2, h / 2, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = sp.color; // dorsal fin
  ctx.beginPath(); ctx.moveTo(-len * 0.12, -h * 0.42); ctx.lineTo(len * 0.08, -h * 0.85); ctx.lineTo(len * 0.24, -h * 0.4); ctx.closePath(); ctx.fill();
  ctx.save();
  ctx.beginPath(); ctx.ellipse(0, 0, len / 2, h / 2, 0, 0, Math.PI * 2); ctx.clip();
  if (sp.pattern === 'bars') { ctx.fillStyle = 'rgba(20,30,60,0.35)'; for (let i = -1; i < 3; i++) ctx.fillRect(i * len * 0.18, -h / 2, len * 0.07, h); }
  if (sp.pattern === 'stripe') { ctx.fillStyle = 'rgba(255,255,255,0.65)'; ctx.fillRect(-len / 2, -h * 0.09, len, h * 0.18); }
  if (sp.pattern === 'spots') { ctx.fillStyle = 'rgba(20,30,60,0.4)'; for (let i = 0; i < 7; i++) { ctx.beginPath(); ctx.arc(-len * 0.3 + i * len * 0.1, Math.sin(i * 2.4) * h * 0.22, len * 0.035, 0, 7); ctx.fill(); } }
  if (sp.pattern === 'glow') { ctx.fillStyle = '#fff7ae'; for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.arc(-len * 0.3 + i * len * 0.15, h * 0.22, len * 0.045, 0, 7); ctx.fill(); } }
  ctx.restore();
  ctx.fillStyle = '#12203a'; ctx.beginPath(); ctx.arc(len * 0.32, -h * 0.12, Math.max(2.5, len * 0.045), 0, 7); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(len * 0.335, -h * 0.16, Math.max(1, len * 0.016), 0, 7); ctx.fill();
  ctx.restore();
}

function drawScene() {
  const ph = PHASES[phaseIdx()];
  const sky = ctx.createLinearGradient(0, 0, 0, 440);
  sky.addColorStop(0, ph.sky[0]); sky.addColorStop(1, ph.sky[1]);
  ctx.fillStyle = sky; ctx.fillRect(0, 0, W, 445);
  // sun / moon
  const sunX = 980, sunY = 430 - ph.sun * 300;
  const glow = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, 190);
  glow.addColorStop(0, phaseIdx() === 3 ? 'rgba(220,232,255,0.85)' : 'rgba(255,209,102,0.95)');
  glow.addColorStop(0.25, phaseIdx() === 3 ? 'rgba(160,190,255,0.28)' : 'rgba(255,170,80,0.4)');
  glow.addColorStop(1, 'rgba(255,170,80,0)');
  ctx.fillStyle = glow; ctx.fillRect(sunX - 200, sunY - 200, 400, 400);
  ctx.fillStyle = phaseIdx() === 3 ? '#eef3ff' : '#ffd166';
  ctx.beginPath(); ctx.arc(sunX, sunY, phaseIdx() === 3 ? 34 : 48, 0, 7); ctx.fill();
  if (phaseIdx() === 3) { ctx.fillStyle = '#c9d6f2'; for (let i = 0; i < 60; i++) { const sx = (i * 173) % W, sy = (i * 97) % 300; ctx.fillRect(sx, sy, 2.4, 2.4); } }
  // clouds + distant hills + birds
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  for (const [cx, cy, s] of [[700, 165, 0.85], [1085, 135, 0.65], [150, 205, 0.6]]) {
    const drift = Math.sin(G.time * 0.05 + cx) * 14;
    for (const [ox, oy, r] of [[0, 0, 42], [44, 6, 32], [-46, 8, 30]]) { ctx.beginPath(); ctx.arc(cx + drift + ox * s, cy + oy * s, r * s, 0, 7); ctx.fill(); }
  }
  ctx.fillStyle = phaseIdx() === 3 ? '#16294d' : '#4a7c59';
  ctx.beginPath(); ctx.moveTo(0, 445);
  for (let x = 0; x <= W; x += 80) ctx.lineTo(x, 392 - Math.sin(x * 0.006 + G.spot * 2) * 34 - (x > 700 ? 16 : 0));
  ctx.lineTo(W, 445); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(20,35,60,0.8)'; ctx.lineWidth = 2.4;
  for (let i = 0; i < 4; i++) {
    const bx = 520 + i * 90 + Math.sin(G.time * 0.4 + i) * 18, by = 130 + i * 26 + Math.cos(G.time * 2 + i) * 4;
    ctx.beginPath(); ctx.moveTo(bx - 13, by); ctx.quadraticCurveTo(bx - 4, by - 8, bx, by); ctx.quadraticCurveTo(bx + 4, by - 8, bx + 13, by); ctx.stroke();
  }
  // water
  const spot = SPOTS[G.spot];
  const water = ctx.createLinearGradient(0, 440, 0, H);
  const light = [46, 33, 30][G.spot];
  water.addColorStop(0, `hsl(${spot.hue} 68% ${phaseIdx() === 3 ? 20 : light}%)`);
  water.addColorStop(1, `hsl(${spot.hue} 74% ${phaseIdx() === 3 ? 9 : light - 16}%)`);
  ctx.fillStyle = water; ctx.fillRect(0, 440, W, H - 440);
  // sun glitter path
  ctx.fillStyle = phaseIdx() === 3 ? 'rgba(210,228,255,0.3)' : 'rgba(255,220,130,0.38)';
  for (let i = 0; i < 30; i++) {
    const y = 454 + i * 11.5, wdt = (18 + i * 2.6) * (0.55 + Math.abs(Math.sin(i * 7.3 + G.time * 1.4)) * 0.7);
    ctx.fillRect(sunX - wdt / 2 + Math.sin(i * 12.9) * 30, y, wdt, 2.6);
  }
  // waves
  ctx.strokeStyle = 'rgba(255,255,255,0.4)'; ctx.lineWidth = 2;
  for (let row = 0; row < 7; row++) {
    ctx.beginPath();
    for (let x = 0; x <= W; x += 26) {
      const y = 466 + row * 46 + Math.sin(x * 0.02 + G.time * 1.8 + row * 1.4) * 4;
      x === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  if (G.weather === 'Rain') {
    ctx.strokeStyle = 'rgba(200,225,255,0.55)'; ctx.lineWidth = 1.6;
    for (let i = 0; i < 90; i++) {
      const x = (i * 149 + G.time * 260) % W, y = (i * 211 + G.time * 520) % H;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 5, y + 17); ctx.stroke();
    }
  }
  // shadow fish under the surface
  const shadowSp = { color: '#0d2b45', belly: '#0d2b45', pattern: 'plain' };
  for (const f of G.shadowFish) drawFish(f.x, f.y, 64 * f.s, shadowSp, f.v >= 0 ? 1 : -1, 0.4);
  // mangrove roots / deep rocks per spot
  if (G.spot === 1) {
    ctx.strokeStyle = '#3d2b1f'; ctx.lineWidth = 13; ctx.lineCap = 'round';
    for (const rx of [1180, 1225, 1135]) { ctx.beginPath(); ctx.moveTo(rx, 330); ctx.quadraticCurveTo(rx - 26, 470, rx - 8, 610); ctx.stroke(); }
    ctx.fillStyle = '#2d6a4f';
    for (const [lx, ly] of [[1180, 300], [1120, 330], [1245, 335]]) { ctx.beginPath(); ctx.ellipse(lx, ly, 95, 52, 0, 0, 7); ctx.fill(); }
  }
  if (G.spot === 2) {
    ctx.fillStyle = '#1b2a4a';
    for (const [rx, ry, rw] of [[1090, 735, 210, 90], [760, 770, 160, 70]]) { ctx.beginPath(); ctx.ellipse(rx, ry, rw / 2, rw / 4, 0, 0, 7); ctx.fill(); }
  }
  drawPierAndAngler();
  // ripples + splashes
  for (const r of G.ripples) {
    ctx.strokeStyle = `rgba(255,255,255,${Math.max(0, r.life * 0.55)})`; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.ellipse(r.x, r.y, r.r, r.r * 0.32, 0, 0, 7); ctx.stroke();
  }
  ctx.fillStyle = 'rgba(235,248,255,0.95)';
  for (const p of G.splash) { ctx.beginPath(); ctx.arc(p.x, p.y, 3.2, 0, 7); ctx.fill(); }
}

function drawPierAndAngler() {
  // pier deck + posts + lantern + bucket
  ctx.fillStyle = '#7a5230'; ctx.fillRect(0, 522, 392, 20);
  ctx.fillStyle = '#96683d';
  for (let x = 4; x < 392; x += 46) ctx.fillRect(x, 522, 40, 7);
  ctx.fillStyle = '#5d3d22';
  for (const px of [36, 170, 330]) ctx.fillRect(px, 540, 18, 150);
  ctx.fillStyle = '#ffd166'; ctx.beginPath(); ctx.arc(64, 470, 13, 0, 7); ctx.fill();
  ctx.strokeStyle = '#3d2b1f'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(64, 522); ctx.lineTo(64, 458); ctx.stroke();
  const lg = ctx.createRadialGradient(64, 470, 4, 64, 470, 95);
  lg.addColorStop(0, 'rgba(255,209,102,0.55)'); lg.addColorStop(1, 'rgba(255,209,102,0)');
  ctx.fillStyle = lg; ctx.fillRect(-40, 370, 210, 210);
  ctx.fillStyle = '#e63946'; ctx.fillRect(352, 488, 36, 34);
  ctx.fillStyle = '#f1fa8c'; ctx.fillRect(352, 488, 36, 7);
  text(`${G.catches.length}`, 370, 506, 19, '#fff', 'center');
  // angler (side view, sunrise cap + teal jacket)
  const ax = 292, ay = 522;
  ctx.strokeStyle = '#264653'; ctx.lineWidth = 15; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(ax, ay - 78); ctx.lineTo(ax - 14, ay - 4); ctx.stroke(); // legs
  ctx.beginPath(); ctx.moveTo(ax, ay - 78); ctx.lineTo(ax + 22, ay - 4); ctx.stroke();
  ctx.fillStyle = '#2a9d8f'; rr(ax - 21, ay - 148, 46, 78, 15, '#2a9d8f');
  ctx.fillStyle = '#f2c29b'; ctx.beginPath(); ctx.arc(ax + 4, ay - 168, 21, 0, 7); ctx.fill();
  ctx.fillStyle = '#ffd166'; ctx.beginPath(); ctx.arc(ax + 4, ay - 180, 22, Math.PI, Math.PI * 2); ctx.fill(); // cap
  ctx.fillRect(ax + 8, ay - 184, 34, 7);
  ctx.fillStyle = '#12203a'; ctx.beginPath(); ctx.arc(ax + 15, ay - 166, 2.8, 0, 7); ctx.fill();
  // arms to rod grip
  ctx.strokeStyle = '#2a9d8f'; ctx.lineWidth = 13;
  ctx.beginPath(); ctx.moveTo(ax + 14, ay - 128); ctx.lineTo(ax + 58, ay - 108); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(ax + 10, ay - 112); ctx.lineTo(ax + 76, ay - 122); ctx.stroke();
  ctx.fillStyle = '#f2c29b';
  ctx.beginPath(); ctx.arc(ax + 58, ay - 108, 8, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.arc(ax + 76, ay - 122, 8, 0, 7); ctx.fill();
  // rod
  const tip = rodTip();
  ctx.strokeStyle = '#4a2f1d'; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(ax + 40, ay - 96);
  ctx.quadraticCurveTo(400, 392, tip.x, tip.y); ctx.stroke();
  ctx.strokeStyle = '#8a5a33'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(382, 404); ctx.quadraticCurveTo(424, 366, tip.x, tip.y); ctx.stroke();
  ctx.fillStyle = '#e9c46a'; ctx.beginPath(); ctx.arc(ax + 62, ay - 98, 11, 0, 7); ctx.fill(); // reel
}

function drawLineAndBobber() {
  const tip = rodTip();
  let target = null;
  if (G.mode === 'flying') {
    const t = Math.min(1, G.flyT);
    target = {
      x: G.flyFrom.x + (G.flyTo.x - G.flyFrom.x) * t,
      y: G.flyFrom.y + (G.flyTo.y - G.flyFrom.y) * t - Math.sin(t * Math.PI) * 190,
    };
  } else if (G.bobber && (G.mode === 'waiting' || G.mode === 'bite')) {
    target = { x: G.bobber.x, y: G.bobber.y + Math.sin(G.time * 3.2) * 4 + (G.mode === 'bite' ? 9 : 0) };
  } else if (G.mode === 'fight') {
    const p = fightFishPos();
    target = { x: p.x - 80, y: p.y - 4 };
    // the hooked fish, leaping at the surface
    drawFish(p.x, p.y, 118 + G.species.fight * 42, G.species, -1);
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (let i = 0; i < 8; i++) { ctx.beginPath(); ctx.arc(p.x - 60 + i * 16, Math.min(p.y + 52, 628) + Math.sin(G.time * 8 + i) * 4, 3.4, 0, 7); ctx.fill(); }
  }
  if (!target) { // dangling lure while idle/charging
    target = { x: tip.x + 14, y: tip.y + 66 + Math.sin(G.time * 2.4) * 5 };
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.92)'; ctx.lineWidth = 2.2;
  ctx.beginPath(); ctx.moveTo(tip.x, tip.y);
  const sag = G.mode === 'fight' ? 12 : 74;
  ctx.quadraticCurveTo((tip.x + target.x) / 2, Math.max(tip.y, target.y) + sag, target.x, target.y);
  ctx.stroke();
  if (G.mode !== 'fight') { // red-white bobber
    ctx.fillStyle = '#e63946'; ctx.beginPath(); ctx.arc(target.x, target.y, 11, Math.PI, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(target.x, target.y, 11, 0, Math.PI); ctx.fill();
    ctx.strokeStyle = '#7a1020'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(target.x, target.y, 11, 0, 7); ctx.stroke();
  }
  if (G.mode === 'bite' && G.bobber) {
    const pulse = 1 + Math.sin(G.time * 16) * 0.14;
    ctx.save(); ctx.translate(G.bobber.x, G.bobber.y - 86); ctx.scale(pulse, pulse);
    ctx.fillStyle = '#ffd166'; ctx.beginPath(); ctx.arc(0, 0, 34, 0, 7); ctx.fill();
    ctx.strokeStyle = '#b3541e'; ctx.lineWidth = 4; ctx.stroke();
    text('!', 0, 2, 52, '#7a2d12', 'center');
    ctx.restore();
    text('HOOK IT!  [Space]', G.bobber.x, G.bobber.y - 138, 27, '#ffd166', 'center');
  }
}

function drawHUD() {
  rr(14, 12, 1252, 64, 14, 'rgba(13,24,48,0.82)', 'rgba(255,209,102,0.5)');
  text('DAWNLIGHT ANGLER', 34, 44, 27, '#ffd166');
  const earned = G.today.reduce((a, c) => a + c.coins, 0);
  const q = dailyQuest(G.day);
  text(`Day ${G.day} · ${clockText()} ${PHASES[phaseIdx()].name}`, 392, 32, 19, '#fff');
  text(`${SPOTS[G.spot].name} · ${G.weather}`, 392, 58, 16, '#bcd6ff', 'left', false);
  text(`${G.coins} coins`, 700, 32, 22, '#ffd166');
  text(`Goal ${earned}/${dayGoal(G.day)} · Quest: ${q.text} (${Math.min(questProgress(q, G.today), q.target)}/${q.target})`, 700, 58, 15, '#bcd6ff', 'left', false);
  text(`Caught ${G.catches.length} · Species ${G.collection.size}/18`, 1036, 32, 17, '#fff');
  text(`Bait: ${BAITS[G.bait].name} [B]`, 1036, 58, 15, '#bcd6ff', 'left', false);
  // spot tabs
  SPOTS.forEach((s, i) => {
    const x = 16 + i * 196;
    rr(x, 86, 186, 40, 10, i === G.spot ? 'rgba(255,183,3,0.92)' : 'rgba(13,24,48,0.72)');
    text(`${i + 1} ${s.name}`, x + 93, 107, 17, i === G.spot ? '#3a2403' : '#dbe7ff', 'center');
    G.buttons.push({ x, y: 86, w: 186, h: 40, act: () => setSpot(i) });
  });
  // message banner
  if (G.message) {
    rr(240, 738, 800, 46, 12, 'rgba(13,24,48,0.85)', 'rgba(255,209,102,0.45)');
    text(G.message, 640, 762, 19, '#fff', 'center');
  }
  // cast power meter
  if ((G.mode === 'charging' || G.mode === 'idle') && !G.panel) {
    rr(34, 640, 300, 74, 12, 'rgba(13,24,48,0.82)');
    text(G.mode === 'charging' ? 'CAST POWER - release to throw!' : 'Hold Space / mouse to cast', 184, 660, 16, '#ffd166', 'center');
    rr(52, 682, 264, 18, 8, '#24365e');
    const grad = ctx.createLinearGradient(52, 0, 316, 0);
    grad.addColorStop(0, '#2a9d8f'); grad.addColorStop(0.65, '#ffd166'); grad.addColorStop(1, '#e63946');
    rr(52, 682, 264 * (G.mode === 'charging' ? G.power : 0), 18, 8, grad);
    text(`Aim ${G.aim < -0.2 ? 'left' : G.aim > 0.45 ? 'far right' : 'centre'} (A/D)`, 184, 712 - 6, 13, '#bcd6ff', 'center', false);
  }
  // fight tension meter
  if (G.mode === 'fight') {
    const x = 390, y = 646, w = 500;
    rr(x - 18, y - 44, w + 36, 118, 14, 'rgba(13,24,48,0.88)', 'rgba(255,209,102,0.55)');
    text(`FIGHT: ${G.species.name} - ${G.reeling ? 'REELING...' : 'hold Space / mouse to reel'}`, x + w / 2, y - 22, 20, '#ffd166', 'center');
    rr(x, y, w, 24, 10, '#5b2333');
    rr(x + w * 0.3, y, w * 0.48, 24, 6, '#2fbf71'); // green zone
    rr(x + w * 0.82, y, w * 0.18, 24, 6, '#e63946');
    const tx = x + Math.min(1, G.fight.tension) * w;
    ctx.fillStyle = '#fff'; ctx.fillRect(tx - 3, y - 6, 6, 36);
    text('slack = escape', x + 4, y + 40, 14, '#ffb4a2');
    text('GREEN = safe', x + w / 2, y + 40, 15, '#8bf0b8', 'center');
    text('snap!', x + w - 4, y + 40, 14, '#ffb4a2', 'right');
    rr(x, y + 52, w, 16, 7, '#24365e');
    rr(x, y + 52, w * (1 - G.fight.distance), 16, 7, '#ffd166');
    text(`reel progress · fish stamina ${Math.round(G.fight.stamina * 100)}%`, x + w / 2, y + 60, 13, '#fff', 'center');
  }
}

function drawCatchCard() {
  const c = G.lastCatch;
  if (!c) return;
  const sp = SPECIES.find((s) => s.id === c.speciesId);
  ctx.fillStyle = 'rgba(6,12,28,0.45)'; ctx.fillRect(0, 0, W, H);
  rr(390, 170, 500, 430, 22, 'rgba(255,251,235,0.97)', '#ffb703');
  text('CATCH COUNTED!', 640, 214, 36, '#b3541e', 'center');
  text(`#${c.n} in your log`, 640, 250, 19, '#6b705c', 'center', false);
  drawFish(640, 356, 262, sp, 1);
  text(c.name, 640, 438, 38, '#12203a', 'center');
  const rarityColor = { common: '#6b705c', uncommon: '#2a9d8f', rare: '#7b2cbf', legendary: '#e07a00' }[c.rarity];
  text(c.rarity.toUpperCase(), 640, 466, 20, rarityColor, 'center');
  text(`${c.kg} kg · ${c.cm} cm · sold for ${c.coins} coins`, 640, 502, 24, '#264653', 'center');
  const earned = G.today.reduce((a, x) => a + x.coins, 0);
  text(`Today: ${G.today.length} fish · ${earned}/${dayGoal(G.day)} goal coins`, 640, 538, 19, '#6b705c', 'center', false);
  text('Press Space to cast again · L log · S shop', 640, 574, 17, '#b3541e', 'center');
}

function drawLog(x, y, w, h) {
  rr(x, y, w, h, 16, 'rgba(13,24,48,0.94)', 'rgba(255,209,102,0.6)');
  text(`FISH LOG - ${G.catches.length} counted · ${G.collection.size}/18 species`, x + w / 2, y + 30, 22, '#ffd166', 'center');
  SPECIES.forEach((sp, i) => {
    const col = i % 3, row = Math.floor(i / 3);
    const cx = x + 18 + col * ((w - 36) / 3), cy = y + 58 + row * 62;
    const got = G.collection.has(sp.id);
    rr(cx, cy, (w - 48) / 3, 54, 9, got ? 'rgba(255,251,235,0.95)' : 'rgba(36,54,94,0.8)');
    drawFish(cx + 52, cy + 27, 62, got ? sp : { color: '#101c33', belly: '#101c33', pattern: 'plain' }, 1, got ? 1 : 0.85);
    text(got ? sp.name : '???', cx + 92, cy + 20, 14, got ? '#12203a' : '#7d93bd');
    text(got ? sp.rarity : 'not caught', cx + 92, cy + 39, 12, got ? '#b3541e' : '#5d739c', 'left', false);
  });
  const recent = G.catches.slice(-3).reverse();
  text('Recent: ' + (recent.length ? recent.map((c) => `#${c.n} ${c.name} +${c.coins}`).join('  ·  ') : 'nothing yet, cast!'),
    x + w / 2, y + h - 24, 15, '#bcd6ff', 'center', false);
}

function drawShop(x, y, w, h) {
  rr(x, y, w, h, 16, 'rgba(13,24,48,0.94)', 'rgba(255,209,102,0.6)');
  text(`TACKLE SHOP - ${G.coins} coins`, x + w / 2, y + 30, 22, '#ffd166', 'center');
  const rows = [
    ['rod', `Rod: ${UPGRADES.rod[G.gear.rod].name}`, G.gear.rod + 1 < 3 ? `Upgrade to ${UPGRADES.rod[G.gear.rod + 1].name} - ${UPGRADES.rod[G.gear.rod + 1].cost} coins [U]` : 'Best rod owned'],
    ['line', `Line: ${UPGRADES.line[G.gear.line].name}`, G.gear.line + 1 < 3 ? `Upgrade to ${UPGRADES.line[G.gear.line + 1].name} - ${UPGRADES.line[G.gear.line + 1].cost} coins [I]` : 'Best line owned'],
  ];
  rows.forEach(([kind, title, sub], i) => {
    const ry = y + 62 + i * 104;
    rr(x + 20, ry, w - 40, 92, 12, 'rgba(255,251,235,0.95)');
    text(title, x + 40, ry + 28, 20, '#12203a');
    text(sub, x + 40, ry + 58, 16, '#b3541e', 'left', false);
    G.buttons.push({ x: x + 20, y: ry, w: w - 40, h: 92, act: () => shopBuy(kind) });
  });
  text('Bait (press B to switch, paid per cast):', x + 24, y + 292, 17, '#ffd166');
  BAITS.forEach((b, i) => {
    const ry = y + 318 + i * 52;
    rr(x + 20, ry, w - 40, 44, 10, i === G.bait ? 'rgba(255,183,3,0.95)' : 'rgba(36,54,94,0.85)');
    text(`${b.name} - ${b.cost} coins/cast${i === G.bait ? '  (selected)' : ''}`, x + 40, ry + 23, 17, i === G.bait ? '#3a2403' : '#dbe7ff');
    G.buttons.push({ x: x + 20, y: ry, w: w - 40, h: 44, act: () => { G.bait = i; say(`Bait: ${b.name}`); } });
  });
  text('Sell fish automatically on catch. Better gear lands bigger fish.', x + w / 2, y + h - 24, 14, '#bcd6ff', 'center', false);
}
function shopBuy(kind) {
  const r = buyUpgrade(G.coins, G.gear, kind);
  G.coins = r.coins; G.gear = r.gear; say(r.message);
  if (r.ok) sfx.coin();
}
function setSpot(i) {
  if (G.mode === 'fight' || G.mode === 'waiting' || G.mode === 'bite') { say('Finish this cast before moving spots.'); return; }
  G.spot = i; G.mode = 'idle'; G.bobber = null;
  say(`${SPOTS[i].name}: ${SPOTS[i].blurb}`);
}

function draw() {
  G.buttons = [];
  drawScene();
  drawLineAndBobber();
  drawHUD();
  if (G.mode === 'card') drawCatchCard();
  if (G.panel === 'log') drawLog(190, 140, 900, 520);
  if (G.panel === 'shop') drawShop(340, 130, 600, 540);
  if (G.panel === 'both') { drawLog(24, 140, 760, 520); drawShop(800, 140, 456, 520); }
}

// ---------- staged screenshots (deterministic renders of this same game) ----------
function stageShot(n) {
  G.muted = true;
  if (n === '1') {
    G.spot = 0; G.hour = 6.4; G.weather = 'Golden calm'; G.mode = 'waiting';
    G.bobber = { x: 880, y: 598 }; G.coins = 240;
    G.catches = [{ n: 1 }, { n: 2 }, { n: 3 }]; G.today = [{ coins: 45 }, { coins: 35 }];
    G.collection = new Set(['dawn-minnow', 'pier-perch', 'sunscale']);
    say('Sunrise Pier at dawn: line out, bobber down, shadows circling...');
  } else if (n === '2') {
    G.spot = 1; G.hour = 17.8; G.weather = 'Breezy'; G.mode = 'fight'; G.reeling = true;
    G.species = SPECIES.find((s) => s.id === 'jade-snapper');
    G.fight = { tension: 0.62, distance: 0.45, stamina: 0.58, slackTime: 0, surge: 0 };
    G.coins = 386; G.catches = [{ n: 1 }, { n: 2 }, { n: 3 }, { n: 4 }, { n: 5 }];
    G.today = [{ coins: 22 }, { coins: 18 }, { coins: 25 }, { coins: 14 }, { coins: 16 }];
    G.collection = new Set(['dawn-minnow', 'pier-perch', 'sunscale', 'mangrove-cat']);
    G.time = 0.52; // fish mid-leap
    say('Fish on! Keep the tension needle in the green.');
  } else if (n === '3') {
    G.spot = 2; G.hour = 20.4; G.weather = 'Calm'; G.mode = 'card';
    const sp = SPECIES.find((s) => s.id === 'old-sunfather');
    G.lastCatch = { speciesId: sp.id, name: sp.name, rarity: sp.rarity, kg: 14.2, cm: 96, coins: 5120, n: 7, spot: 2 };
    G.catches = Array.from({ length: 7 }, (_, i) => ({ n: i + 1 }));
    G.today = [{ coins: 5120 }, { coins: 180 }];
    G.coins = 5740;
    G.collection = new Set(['dawn-minnow', 'pier-perch', 'sunscale', 'mangrove-cat', 'jade-snapper', 'deep-lantern', 'old-sunfather']);
    say('A legendary catch, counted in the log.');
  } else if (n === '4') {
    G.spot = 0; G.hour = 10.5; G.weather = 'Calm'; G.mode = 'idle'; G.panel = 'both';
    G.coins = 640; G.gear = { rod: 1, line: 0 }; G.bait = 1;
    const got = ['dawn-minnow', 'pier-perch', 'gullfin', 'coral-darter', 'sunscale', 'mangrove-cat', 'jade-snapper', 'amber-koi', 'deep-lantern', 'moon-mackerel', 'ember-bass'];
    G.collection = new Set(got);
    G.catches = got.map((id, i) => {
      const sp = SPECIES.find((s) => s.id === id);
      return { n: i + 1, speciesId: id, name: sp.name, rarity: sp.rarity, kg: 1.4, coins: 88, spot: 0 };
    });
    G.today = [{ coins: 24 }, { coins: 18 }, { coins: 21 }, { coins: 16 }, { coins: 19 }];
    say('Log and tackle shop: what the day was worth.');
  }
}

// ---------- input ----------
let held = false;
function press() {
  if (G.panel) return;
  held = true;
  if (G.mode === 'fight') { G.reeling = true; return; }
  startCharge();
}
function release() {
  held = false;
  if (G.mode === 'fight') { G.reeling = false; return; }
  releaseCast();
}
addEventListener('keydown', (e) => {
  if (e.repeat) return;
  const k = e.key.toLowerCase();
  if (k === ' ' || k === 'enter') { e.preventDefault(); press(); }
  else if (k === '1' || k === '2' || k === '3') setSpot(Number(k) - 1);
  else if (k === 'a' || k === 'arrowleft') G.aim = Math.max(-1, G.aim - 0.3);
  else if (k === 'd' || k === 'arrowright') G.aim = Math.min(1, G.aim + 0.3);
  else if (k === 'b') { G.bait = (G.bait + 1) % BAITS.length; say(`Bait: ${BAITS[G.bait].name} (${BAITS[G.bait].cost} coins/cast)`); }
  else if (k === 'l') G.panel = G.panel === 'log' ? null : 'log';
  else if (k === 's') G.panel = G.panel === 'shop' ? null : 'shop';
  else if (k === 'u') shopBuy('rod');
  else if (k === 'i') shopBuy('line');
  else if (k === 'm') { G.muted = !G.muted; say(G.muted ? 'Sound off.' : 'Sound on.'); }
  else if (k === 'escape') G.panel = null;
});
addEventListener('keyup', (e) => { if (e.key === ' ' || e.key === 'Enter') release(); });
cv.addEventListener('pointerdown', (e) => {
  const r = cv.getBoundingClientRect();
  const x = (e.clientX - r.left) * (W / r.width), y = (e.clientY - r.top) * (H / r.height);
  const btn = [...G.buttons].reverse().find((b) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h);
  if (btn) { btn.act(); return; }
  if (G.panel) { G.panel = null; return; }
  G.aim = Math.max(-1, Math.min(1, (x - 800) / 420));
  press();
});
addEventListener('pointerup', () => { if (held) release(); });

if (shot) stageShot(shot);
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!shot) update(dt);
  else { G.time += dt * 0.25; } // gentle water motion in staged shots
  draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
// exposed for headless playtests
window.__angler = { G, press, release, setSpot };
