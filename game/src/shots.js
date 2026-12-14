// Staged screenshot scenes (?shot=title|fight|catch|log&seed=1): deterministic,
// rich states so the game's own screenshots show water, line, fish, catch and log.
import { startDay, waterlineY, VIEW } from './state.js';
import { SPECIES, BOSSES } from './species.js';
import { startFight } from './fight.js';

export function applyShot(S, shot) {
  S.save.level = Math.max(S.save.level, 9);
  S.save.coins = Math.max(S.save.coins, 2840);
  if (shot === 'title') {
    S.screen = 'title'; S.waterIdx = 6; S.dayPhase = 4;
    S.save.stats.speciesSeen = Math.max(S.save.stats.speciesSeen, 37);
  } else if (shot === 'fight') {
    startDay(S, 'boss', 6);
    S.dayScore = 1840; S.ledgerMul = 2.35; S.dayBanked = 26; S.clock = 214;
    S.bobber = { x: VIEW.w * 0.68, y: waterlineY() - 4, landed: true, bob: 4 };
    const boss = BOSSES[6];
    S.fish = startFight(boss, 14.6, S);
    S.fish.x = VIEW.w * 0.6; S.fish.y = waterlineY() + 84;
    S.fish.tension = 54; S.fish.inBand = true; S.fish.bursting = true;
    S.fish.stamina = S.fish.maxStamina * 0.58; S.fish.distance = 38; S.fish.perfect = true;
    S.phase = 'fight'; S.reeling = true; S.dayPhase = 4; S.demo = true;
    S.message = 'IN THE BAND — banking tide minutes back!'; S.messageT = 99;
  } else if (shot === 'catch') {
    startDay(S, 'campaign', 2);
    S.dayScore = 2615; S.ledgerMul = 2.8; S.dayBanked = 41; S.clock = 168;
    const sp = SPECIES.find((s) => s.waterIdx === 2 && s.rarity === 3) || SPECIES[20];
    S.lastCatch = { species: sp, kg: 6.84, value: 486, score: 637, perfect: true, clean: true };
    S.dayCatches = [S.lastCatch];
    S.bobber = { x: VIEW.w * 0.6, y: waterlineY() - 4, landed: true, bob: 2 };
    S.phase = 'catch'; S.dayPhase = 5; S.message = ''; S.messageT = 0;
    S.particles.confetti(VIEW.w / 2, VIEW.h * 0.3);
  } else if (shot === 'log') {
    startDay(S, 'campaign', 9);
    S.dayScore = 3120; S.clock = 122;
    SPECIES.slice(0, 40).forEach((sp, i) => {
      S.save.log[sp.id] = { count: 1 + (i % 5), bestKg: +(sp.minKg + (i % 7) * 0.4).toFixed(2) };
    });
    BOSSES.slice(0, 3).forEach((sp) => { S.save.log[sp.id] = { count: 1, bestKg: 12.4 }; });
    S.save.stats.speciesSeen = 43; S.save.stats.catches = 128; S.save.stats.bosses = 3;
    S.save.stats.bankedMinutes = 612; S.save.stats.bestKgX10 = 146;
    S.screen = 'log'; S.logScroll = 0; S.dayPhase = 7; S.message = ''; S.messageT = 0;
  }
}
