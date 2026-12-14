// Keyboard + mouse input. Space is the one-button heart: cast, strike, hold-to-reel.
import { cast, hook, nextCast, startDay, persist } from './state.js';
import { BAITS } from './gear.js';
import { initAudio, setMuted, sfx } from './audio.js';
import { clamp } from './rng.js';

export function attachInput(canvas, S) {
  const toLocal = (e) => {
    const r = canvas.getBoundingClientRect();
    return { x: (e.clientX - r.left) * (canvas.width / r.width) / (window.devicePixelRatio || 1),
             y: (e.clientY - r.top) * (canvas.height / r.height) / (window.devicePixelRatio || 1) };
  };
  canvas.addEventListener('pointermove', (e) => { S.mouse = toLocal(e); });
  canvas.addEventListener('pointerdown', (e) => {
    initAudio();
    S.mouse = toLocal(e);
    const hit = [...S.buttons].reverse().find((b) =>
      S.mouse.x >= b.x && S.mouse.x <= b.x + b.w && S.mouse.y >= b.y && S.mouse.y <= b.y + b.h);
    if (hit) { hit.onClick(); return; }
    pressAction(S, true);
  });
  window.addEventListener('pointerup', () => { S.reeling = false; });
  canvas.addEventListener('wheel', (e) => {
    if (['shop', 'log', 'quests'].includes(S.screen)) {
      S.logScroll = clamp(S.logScroll + Math.sign(e.deltaY), 0, 12);
    }
  }, { passive: true });

  window.addEventListener('keydown', (e) => {
    initAudio();
    const key = e.key.toLowerCase();
    if (key === ' ') { e.preventDefault(); if (!e.repeat) pressAction(S, true); return; }
    if (key === 'm' && S.screen !== 'waters') { S.screen = 'waters'; S.logScroll = 0; }
    else if (key === 'b') { S.screen = 'shop'; S.logScroll = 0; }
    else if (key === 'l') { S.screen = 'log'; S.logScroll = 0; }
    else if (key === 'q') { S.screen = 'quests'; S.logScroll = 0; }
    else if (key === 'h') S.screen = 'help';
    else if (key === 'd') { S.demo = !S.demo; S.demoTimer = 0; }
    else if (key === 'p' && S.screen === 'play') S.paused = !S.paused;
    else if (key === 'r' && (S.screen === 'play' || S.screen === 'dayend')) startDay(S, S.mode.id, S.waterIdx);
    else if (key === 'escape') {
      if (S.screen === 'play') S.paused = !S.paused;
      else S.screen = 'title';
    } else if (key === 'w' || key === 'arrowup') S.depthBand = clamp(S.depthBand - 1, 0, 2);
    else if (key === 's' || key === 'arrowdown') S.depthBand = clamp(S.depthBand + 1, 0, 2);
    else if (key === 'a' || key === 'arrowleft') cycleBait(S, -1);
    else if (key === 'd' && e.shiftKey) cycleBait(S, 1);
    else if (key === 'e') cycleBait(S, 1);
    sfx.ui();
  });
  window.addEventListener('keyup', (e) => {
    if (e.key === ' ') S.reeling = false;
  });
}

export function pressAction(S, fromUser) {
  if (fromUser && S.demo) { S.demo = false; }
  if (S.screen === 'title') { startDay(S, S.mode.id, S.waterIdx); return; }
  if (S.screen !== 'play' || S.paused) return;
  if (S.phase === 'aim') cast(S);
  else if (S.phase === 'bite') hook(S);
  else if (S.phase === 'fight') S.reeling = true;
  else if (S.phase === 'catch' || S.phase === 'escaped') nextCast(S);
}

function cycleBait(S, dir) {
  const stocked = BAITS.filter((b) => (S.save.baitStock[b.id] || 0) > 0);
  if (!stocked.length) return;
  const idx = stocked.findIndex((b) => b.id === S.save.bait);
  const next = stocked[(idx + dir + stocked.length) % stocked.length];
  S.save.bait = next.id; persist(S);
}
export { setMuted };
