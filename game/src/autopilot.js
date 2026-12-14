// Demo autopilot / attract mode: plays the whole loop itself, band-keeping included.
// Judges (and idle humans) can watch the game show itself off with D or ?demo=1.
import { cast, hook, nextCast, startDay } from './state.js';
import { bandFor } from './fight.js';

export function updateAutopilot(S, dt) {
  if (!S.demo) return;
  S.demoTimer -= dt;
  if (S.screen === 'title' || S.screen === 'dayend') {
    if (S.demoTimer <= 0) {
      const modes = ['campaign', 'tournament', 'boss', 'night'];
      const mode = modes[Math.floor(S.rng() * modes.length)];
      const unlocked = Math.min(11, Math.max(0, S.save.level + 3));
      startDay(S, mode, Math.floor(S.rng() * (unlocked + 1)));
      S.demoTimer = 1.2;
    }
    return;
  }
  if (S.screen !== 'play' || S.paused) { S.screen = 'play'; return; }
  if (S.phase === 'aim' && S.demoTimer <= 0) {
    S.depthBand = Math.floor(S.rng() * 3);
    cast(S); S.demoTimer = 0.8;
  } else if (S.phase === 'bite') {
    if (S.biteAge > 0.12 + (S.castCountToday % 3) * 0.07) hook(S);
  } else if (S.phase === 'fight' && S.fish) {
    const band = bandFor(S);
    const f = S.fish;
    // Band-keeper: reel when below the band, slack when above its middle,
    // always dump tension before the red zone.
    if (f.tension > band.hi - 4 || f.tension > 88) S.reeling = false;
    else if (f.tension < band.lo + 8) S.reeling = true;
    else if (!f.bursting && f.tension < band.hi - 12) S.reeling = true;
    else if (f.bursting && f.tension > (band.lo + band.hi) / 2) S.reeling = false;
  } else if ((S.phase === 'catch' || S.phase === 'escaped') && S.demoTimer <= 0) {
    nextCast(S); S.demoTimer = 1.6;
  }
  if (S.phase === 'catch') S.demoTimer = Math.max(S.demoTimer, 0.01);
}
