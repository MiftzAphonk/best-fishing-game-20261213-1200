// The fight: tension needle, ledger band, line integrity, fish behaviour patterns.
// Hold to reel (tension climbs, distance shrinks), release for slack (tension falls,
// fish recovers a little). Inside the band you bank tide minutes + multiplier.
import { behaviourOf } from './species.js';
import { rodById, charmById } from './gear.js';
import { sfx } from './audio.js';
import { clamp } from './rng.js';
import { waterlineY } from './state.js';

export function bandFor(S) {
  const widen = rodById(S.save.rod).band;
  return { lo: 34 - widen, hi: 70 + widen };
}

export function startFight(species, kg, S) {
  const beh = behaviourOf(species);
  return {
    species, kg, behaviour: beh,
    stamina: species.stamina, maxStamina: species.stamina,
    distance: 62 + species.strength * 14, maxDistance: 62 + species.strength * 14,
    tension: 46, integrity: 100, burstT: 0.6, bursting: false, burstDur: 0,
    x: S.bobber ? S.bobber.x : 700, y: waterlineY() + 90, vx: 0, phase: Math.random() * 9,
    bandTime: 0, bankAcc: 0, clickT: 0, perfect: false, leapT: 0,
  };
}

export function updateFight(S, dt, events) {
  const f = S.fish, sp = f.species, beh = f.behaviour;
  const rod = rodById(S.save.rod);
  const charm = S.save.charmEquipped ? charmById(S.save.charmEquipped) : null;
  const bankMul = charm && charm.apply.bank ? charm.apply.bank : 1;
  const band = bandFor(S);
  f.phase += dt;

  // Behaviour cycle: bursts and rests, shaped by the species pattern.
  f.burstT -= dt;
  if (f.burstT <= 0) {
    f.bursting = !f.bursting;
    f.burstDur = f.bursting ? (0.7 + S.rng() * 0.9) / beh.burst : (0.8 + S.rng() * 1.1) * beh.rest;
    f.burstT = f.burstDur;
    if (f.bursting && beh.id === 'leap' && S.rng() < 0.6) {
      f.leapT = 0.55; sfx.splash(true);
      S.particles.splash(f.x, waterlineY(), true);
    }
    if (f.bursting && beh.id === 'feint' && S.rng() < 0.4) f.burstT *= 0.35;
  }
  const tired = 1 - (f.stamina / f.maxStamina) * 0.45;
  let pull = sp.strength * S.weather.tension * tired *
    (f.bursting ? 26 * beh.burst : 7) *
    (beh.id === 'spiral' ? 1 + Math.sin(f.phase * 3.1) * 0.45 : 1) *
    (beh.id === 'anchor' && !f.bursting ? 1.8 : 1);
  if (f.leapT > 0) { f.leapT -= dt; pull *= 0.25; } // airborne: sudden slack

  if (S.reeling) {
    f.tension += (30 + pull * 0.55) * dt / rod.power;
    const gain = (9.5 * rod.power) * (f.bursting ? 0.32 : 1) * (f.tension > band.hi ? 0.55 : 1);
    f.distance -= gain * dt;
    f.stamina -= (f.tension >= band.lo && f.tension <= band.hi ? 13 : 7) * dt;
    f.clickT -= dt;
    if (f.clickT <= 0) { f.clickT = 0.14; sfx.reelClick(); }
  } else {
    f.tension -= 34 * dt;
    f.tension += pull * 0.32 * dt;
    f.distance += (f.bursting ? 4.6 * sp.strength : 1.1) * dt;
    f.stamina = Math.min(f.maxStamina, f.stamina + (f.tension < 14 ? 6.5 : 2.2) * dt);
  }
  f.tension = clamp(f.tension, 0, 112);
  f.distance = clamp(f.distance, 0, f.maxDistance + 26);

  // The ledger band: bank minutes, grow the multiplier, drain stamina faster.
  const inBand = f.tension >= band.lo && f.tension <= band.hi;
  f.inBand = inBand;
  if (inBand) {
    f.bandTime += dt;
    S.save.stats.bandSeconds += dt;
    f.bankAcc += dt * 0.55 * bankMul;
    S.ledgerMul = Math.min(4, S.ledgerMul + dt * 0.045);
    if (f.bankAcc >= 1) {
      const minutes = Math.floor(f.bankAcc);
      f.bankAcc -= minutes;
      events.onBank(minutes);
      sfx.bank();
      S.particles.sparkle(f.x, waterlineY() - 26, '#ffd24d');
    }
  } else if (f.tension > band.hi + 14) {
    S.ledgerMul = Math.max(1, S.ledgerMul - dt * 0.22);
  }

  // Fraying: red-zone tension eats line integrity (unless Zen).
  if (S.mode.fray && f.tension > 92) {
    const damage = (f.tension - 92) * 1.5 * (1 - rod.frayGuard) * dt;
    f.integrity -= damage;
    S.fightClean = false;
    if (Math.random() < dt * 7) { sfx.fray(); S.shake = Math.max(S.shake, 2.5); }
    if (f.integrity <= 0) { events.onEscape('The line snapped in the red! The ledger tears the page out.'); return; }
  }
  if (f.distance >= f.maxDistance + 24) {
    events.onEscape('It ran to the end of the spool and kept going. Gone.');
    return;
  }

  // Fish position for the renderer: swims toward/away with distance, darts on bursts.
  const targetX = 210 + (f.distance / (f.maxDistance + 26)) * (S.bobber ? S.bobber.x - 120 : 620);
  f.vx += ((targetX - f.x) * 2.4 - f.vx * 2.2) * dt;
  f.x += f.vx * dt + (f.bursting ? Math.sin(f.phase * 9) * 26 * dt : 0);
  const depthY = waterlineY() + 56 + sp.depthBand * 44 + Math.sin(f.phase * 2.2) * 12;
  f.y += (depthY - f.y) * Math.min(1, dt * 2.4);
  if (Math.random() < dt * 2.2) S.particles.bubbles(f.x, f.y - 8);

  if (f.distance <= 1.5 || f.stamina <= 0) events.onCatch();
}
