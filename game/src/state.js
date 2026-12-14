// Game state + core loop logic: the Slack Ledger.
// You borrow tide minutes to fish; holding the tension needle inside the ledger
// band during a fight banks minutes back and grows the value multiplier.
import { WATERS, WEATHERS, MODES, LEAGUE, PHASES_OF_DAY } from './content.js';
import { SPECIES, BOSSES, RARITIES, behaviourOf } from './species.js';
import { baitById, rodById, charmById } from './gear.js';
import { QUESTS, questProgress } from './quests.js';
import { loadSave, storeSave, xpForLevel } from './save.js';
import { Particles } from './particles.js';
import { sfx, setMuted } from './audio.js';
import { mulberry32, clamp, hashStr } from './rng.js';
import { updateFight, startFight } from './fight.js';

export const VIEW = { w: 1280, h: 720 };
export const waterlineY = () => VIEW.h * 0.62;
export const dockX = () => Math.max(90, VIEW.w * 0.13);

export function createState(seed = (Math.random() * 1e9) >>> 0) {
  const save = loadSave();
  setMuted(save.muted);
  const S = {
    save, rng: mulberry32(seed), seed,
    screen: 'title', phase: 'aim', paused: false, demo: false, demoTimer: 0,
    mode: MODES[0], waterIdx: 0, weather: WEATHERS[0], dayPhase: 0,
    clock: 360, dayScore: 0, dayCatches: [], dayBanked: 0, ledgerMul: 1,
    aimPower: 20, aimDir: 1, depthBand: 1,
    bobber: null, biteIn: 0, nibbleIn: 0, hookWindow: 0, biteAge: 0,
    fish: null, reeling: false, lastCatch: null, escapeReason: '',
    particles: new Particles(), toasts: [], buttons: [], hover: null,
    time: 0, shake: 0, hitstop: 0, flash: 0, message: '', messageT: 0,
    cupTable: [], ladderTarget: 0, shopTab: 'baits', logScroll: 0,
    announce: () => {}, castCountToday: 0, fightClean: true,
  };
  rollWeather(S);
  return S;
}

export function water(S) { return WATERS[S.waterIdx]; }
export function rod(S) { return rodById(S.save.rod); }
export function bait(S) { return baitById(S.save.bait); }
export function charm(S) { return S.save.charmEquipped ? charmById(S.save.charmEquipped) : null; }
export function charmMul(S, key) {
  const c = charm(S);
  return c && c.apply[key] ? c.apply[key] : 1;
}
export function leagueName(S) {
  const idx = clamp(Math.floor(S.save.leaguePoints / 400), 0, LEAGUE.length - 1);
  return LEAGUE[idx];
}
export function toast(S, text, color = '#ffe9a8') {
  S.toasts.push({ text, color, t: 3.4 });
  if (S.toasts.length > 5) S.toasts.shift();
  S.announce(text);
}
export function say(S, text, seconds = 2.6) { S.message = text; S.messageT = seconds; S.announce(text); }

function rollWeather(S) {
  if (S.mode.id === 'daily') {
    const day = new Date().toISOString().slice(0, 10);
    const rng = mulberry32(hashStr('tideledger-' + day));
    S.weather = WEATHERS[Math.floor(rng() * WEATHERS.length)];
    S.waterIdx = Math.floor(rng() * Math.min(6, WATERS.length));
    S.rng = mulberry32(hashStr('daily-fish-' + day));
  } else if (S.mode.id === 'night') {
    S.weather = WEATHERS[8];
  } else {
    S.weather = WEATHERS[Math.floor(S.rng() * WEATHERS.length)];
  }
}

export function startDay(S, modeId, waterIdx) {
  S.mode = MODES.find((m) => m.id === modeId) || MODES[0];
  if (waterIdx != null) S.waterIdx = waterIdx;
  rollWeather(S);
  if (S.mode.id === 'night') S.waterIdx = 9;
  S.clock = S.mode.clock;
  S.dayScore = 0; S.dayCatches = []; S.dayBanked = 0; S.ledgerMul = 1;
  S.castCountToday = 0; S.phase = 'aim'; S.fish = null; S.bobber = null; S.lastCatch = null;
  S.screen = 'play'; S.paused = false;
  S.ladderTarget = S.mode.id === 'ladder' ? 1400 + S.save.ladderRung * 650 : 0;
  S.cupTable = S.mode.id === 'tournament'
    ? ['You', 'Reed Clerk', 'Harbor Bookkeeper', 'Tide Auditor', 'Slack Accountant', 'Band Keeper']
        .map((name, i) => ({ name, score: i === 0 ? 0 : Math.round(900 + S.rng() * 2600) }))
    : [];
  say(S, `${S.mode.name} at ${water(S).name}. Weather: ${S.weather.name}. Space to cast!`, 3.6);
  checkQuests(S);
}

export function endDay(S, reason = 'The tide closes the book.') {
  if (S.screen === 'dayend') return;
  S.screen = 'dayend'; S.phase = 'aim'; S.fish = null; S.bobber = null;
  S.save.stats.daysFinished += 1;
  S.save.bestDayScore = Math.max(S.save.bestDayScore, S.dayScore);
  if (S.mode.id === 'tournament') {
    const you = S.cupTable.find((r) => r.name === 'You');
    if (you) you.score = S.dayScore;
    S.cupTable.sort((a, b) => b.score - a.score);
    if (S.cupTable[0] && S.cupTable[0].name === 'You') {
      S.save.cupWins += 1; S.save.leaguePoints += 220;
      toast(S, 'You take the Ledger Cup! +220 league points', '#ffd24d');
    } else S.save.leaguePoints += 60;
  }
  if (S.mode.id === 'ladder' && S.dayScore >= S.ladderTarget) {
    S.save.ladderRung += 1; S.save.leaguePoints += 150;
    toast(S, `Ladder rung cleared! Next target is higher.`, '#7fd8a8');
  }
  say(S, reason, 4);
  persist(S); checkQuests(S);
}

export function persist(S) { storeSave(S.save); }

export function cast(S) {
  if (S.phase !== 'aim' || S.screen !== 'play') return;
  const stock = S.save.baitStock[S.save.bait] || 0;
  if (stock <= 0) {
    // Fall back to any stocked bait so the day never hard-locks.
    const any = Object.keys(S.save.baitStock).find((k) => S.save.baitStock[k] > 0);
    if (!any) { say(S, 'Out of bait! Visit the tackle shop (B).'); S.screen = 'shop'; return; }
    S.save.bait = any; toast(S, `Switched to ${bait(S).name}`);
  }
  S.save.baitStock[S.save.bait] -= 1;
  S.save.stats.casts += 1; S.castCountToday += 1;
  if (S.clock < 9000) S.clock = Math.max(0, S.clock - 2); // every cast borrows 2 minutes
  const power = S.aimPower / 100;
  const targetX = dockX() + 140 + power * (VIEW.w - dockX() - 260);
  S.bobber = { x: dockX() + 46, y: waterlineY() - 150, vx: (targetX - dockX()) / 0.85, vy: -330, targetX, landed: false, bob: 0 };
  S.phase = 'casting';
  sfx.cast(); persist(S);
}

function pickSpecies(S) {
  const bossChance = S.mode.boss * (S.weather.id === 'moon' || S.weather.id === 'eclipse' ? 1.8 : 1);
  if (S.rng() < bossChance) {
    const local = BOSSES.filter((b) => b.waterIdx === S.waterIdx);
    return local.length ? local[0] : BOSSES[Math.floor(S.rng() * BOSSES.length)];
  }
  const pool = SPECIES.filter((sp) => sp.waterIdx === S.waterIdx);
  const b = bait(S);
  const weights = pool.map((sp) => {
    let w = [46, 30, 15, 6.5, 2.5][sp.rarity];
    if (sp.bait === b.family) w *= 1.9 * b.power;
    if (sp.depthBand === S.depthBand) w *= 2.1;
    if (S.weather.id === 'fog' && sp.rarity >= 2) w *= 1.5;
    return w;
  });
  let roll = S.rng() * weights.reduce((a, c) => a + c, 0);
  for (let i = 0; i < pool.length; i++) { roll -= weights[i]; if (roll <= 0) return pool[i]; }
  return pool[pool.length - 1];
}

function scheduleBite(S) {
  const sp = pickSpecies(S);
  const b = bait(S);
  const match = (sp.bait === b.family ? 1.45 : 0.8) * (sp.depthBand === S.depthBand ? 1.3 : 0.75);
  const speed = S.weather.bite * match * b.power * charmMul(S, 'bite');
  S.pendingSpecies = sp;
  S.biteIn = clamp((2.6 + S.rng() * 4.2) / speed, 0.7, 9);
  S.nibbleIn = 0.8 + S.rng() * 1.6;
}

export function hook(S) {
  if (S.phase !== 'bite') return;
  const perfect = S.biteAge <= 0.3;
  const sp = S.pendingSpecies || pickSpecies(S);
  const kg = +(sp.minKg + Math.pow(S.rng(), 1.6) * (sp.maxKg - sp.minKg)).toFixed(2);
  S.fish = startFight(sp, kg, S);
  S.fish.perfect = perfect;
  S.fightClean = true;
  S.phase = 'fight';
  if (perfect) { S.save.stats.perfectHooks += 1; S.ledgerMul = Math.min(4, S.ledgerMul + 0.25); }
  sfx.hook(perfect);
  say(S, perfect ? `PERFECT HOOK! ${sp.name} on — hold the ledger band!` : `${sp.name} on! Hold Space to reel, release for slack.`, 2.8);
  if (S.bobber) S.particles.splash(S.bobber.x, waterlineY(), sp.boss);
  S.shake = Math.max(S.shake, sp.boss ? 9 : 4);
  persist(S);
}

function resolveCatch(S) {
  const f = S.fish, sp = f.species;
  const rarity = RARITIES[sp.rarity];
  const value = Math.round(sp.baseValue * (0.55 + f.kg / sp.maxKg) * Math.sqrt(rarity.mul) *
    S.ledgerMul * S.mode.scoreMul * charmMul(S, 'value') * (f.perfect ? 1.25 : 1));
  const score = Math.round(value + f.kg * 22);
  S.lastCatch = { species: sp, kg: f.kg, value, score, perfect: f.perfect, clean: S.fightClean };
  S.dayCatches.push(S.lastCatch);
  S.dayScore += score;
  S.save.coins += value;
  S.save.stats.catches += 1;
  S.save.stats.coinsEarned += value;
  if (sp.boss) S.save.stats.bosses += 1;
  if (sp.rarity >= 2) S.save.stats.rarePlus += 1;
  if (S.fightClean) S.save.stats.cleanFights += 1;
  S.save.stats.bestKgX10 = Math.max(S.save.stats.bestKgX10, Math.round(f.kg * 10));
  const entry = S.save.log[sp.id] || { count: 0, bestKg: 0 };
  if (entry.count === 0) S.save.stats.speciesSeen += 1;
  entry.count += 1; entry.bestKg = Math.max(entry.bestKg, f.kg);
  S.save.log[sp.id] = entry;
  gainXp(S, Math.round(9 + sp.rarity * 9 + f.kg * 2));
  S.phase = 'catch'; S.fish = null; S.hitstop = 0.09; S.flash = 0.35;
  sfx.catchJingle(sp.rarity); sfx.coin();
  S.particles.confetti(VIEW.w / 2, VIEW.h * 0.34);
  if (S.bobber) S.particles.splash(S.bobber.x, waterlineY(), true);
  say(S, `${sp.name} — ${f.kg} kg, worth ${value} coins!`, 3.4);
  persist(S); checkQuests(S);
}

function resolveEscape(S, reason) {
  S.escapeReason = reason;
  S.phase = 'escaped'; S.fish = null; S.ledgerMul = 1;
  if (reason.includes('snapped')) { S.save.stats.snaps += 1; sfx.snap(); }
  else { S.save.stats.escapes += 1; sfx.escape(); }
  say(S, reason, 3);
  persist(S);
}

export function gainXp(S, amount) {
  S.save.xp += amount;
  while (S.save.xp >= xpForLevel(S.save.level)) {
    S.save.xp -= xpForLevel(S.save.level);
    S.save.level += 1;
    const unlocked = WATERS.filter((w) => w.unlock === S.save.level).map((w) => w.name);
    toast(S, `Level ${S.save.level}!${unlocked.length ? ' Unlocked: ' + unlocked.join(', ') : ''}`, '#7fd8a8');
    sfx.quest();
  }
}

export function checkQuests(S) {
  for (const q of QUESTS) {
    const p = questProgress(S.save, q);
    if (p.done && !p.claimed && !S.questToasted?.[q.id]) {
      S.questToasted = S.questToasted || {};
      S.questToasted[q.id] = true;
      toast(S, `Quest complete: ${q.name} — claim ${q.reward} coins (Q)`, '#a8e6ff');
      sfx.quest();
    }
  }
}

export function claimQuest(S, quest) {
  const p = questProgress(S.save, quest);
  if (!p.done || p.claimed) return false;
  S.save.questsClaimed[quest.id] = true;
  S.save.coins += quest.reward;
  sfx.coin(); persist(S);
  toast(S, `Claimed ${quest.reward} coins`, '#ffd24d');
  return true;
}

export function update(S, dt) {
  S.time += dt;
  S.shake = Math.max(0, S.shake - dt * 26);
  S.flash = Math.max(0, S.flash - dt);
  S.messageT = Math.max(0, S.messageT - dt);
  for (const t of S.toasts) t.t -= dt;
  S.toasts = S.toasts.filter((t) => t.t > 0);
  S.particles.update(dt);
  if (S.paused || S.screen !== 'play') return;

  // Tide clock: 1 real second borrows 2 tide minutes.
  if (S.clock < 9000) {
    S.clock -= dt * 2;
    if (S.clock <= 0) { S.clock = 0; endDay(S); return; }
  }
  const total = S.mode.clock < 9000 ? S.mode.clock : 720;
  const frac = S.clock < 9000 ? 1 - S.clock / total : (S.time % 240) / 240;
  S.dayPhase = clamp(Math.floor(frac * PHASES_OF_DAY.length), 0, PHASES_OF_DAY.length - 1);

  if (S.phase === 'aim') {
    S.aimPower += S.aimDir * dt * 62;
    if (S.aimPower > 100) { S.aimPower = 100; S.aimDir = -1; }
    if (S.aimPower < 4) { S.aimPower = 4; S.aimDir = 1; }
  } else if (S.phase === 'casting' && S.bobber) {
    const b = S.bobber;
    b.vy += 780 * dt; b.x += b.vx * dt; b.y += b.vy * dt;
    if (b.y >= waterlineY() - 4 && b.vy > 0) {
      b.y = waterlineY() - 4; b.landed = true; S.phase = 'wait';
      sfx.splash(false); S.particles.splash(b.x, waterlineY(), false);
      scheduleBite(S);
      say(S, 'Line in the water… watch the bobber. Depth: W/S before the cast.', 2.2);
    }
  } else if (S.phase === 'wait') {
    if (S.bobber) S.bobber.bob = Math.sin(S.time * 2.4) * 3;
    S.biteIn -= dt; S.nibbleIn -= dt;
    if (S.nibbleIn <= 0 && S.biteIn > 0.5) {
      S.nibbleIn = 1 + S.rng() * 2.2;
      sfx.nibble();
      if (S.bobber) S.particles.bubbles(S.bobber.x, waterlineY() + 8);
    }
    if (S.biteIn <= 0) {
      S.phase = 'bite'; S.biteAge = 0; S.hookWindow = 0.9;
      sfx.bite(); S.shake = Math.max(S.shake, 3);
      if (S.bobber) S.particles.splash(S.bobber.x, waterlineY(), false);
      say(S, 'BITE! Strike now — Space!', 1.2);
    }
  } else if (S.phase === 'bite') {
    S.biteAge += dt; S.hookWindow -= dt;
    if (S.bobber) S.bobber.bob = 7 + Math.sin(S.time * 26) * 3;
    if (S.hookWindow <= 0) {
      S.phase = 'aim'; S.bobber = null; S.ledgerMul = 1;
      say(S, 'It spat the hook. The ledger sighs. Cast again.', 2.4);
      sfx.escape();
    }
  } else if (S.phase === 'fight' && S.fish) {
    updateFight(S, dt, {
      onCatch: () => resolveCatch(S),
      onEscape: (reason) => resolveEscape(S, reason),
      onBank: (minutes) => {
        S.dayBanked += minutes;
        S.save.stats.bankedMinutes += minutes;
        if (S.clock < 9000) S.clock += minutes;
      },
    });
  }
}

export function nextCast(S) {
  if (S.phase === 'catch' || S.phase === 'escaped') {
    S.phase = 'aim'; S.bobber = null; S.lastCatch = null;
    if (S.clock <= 0 && S.clock < 9000) endDay(S);
  }
}
