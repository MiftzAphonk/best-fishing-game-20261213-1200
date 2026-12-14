// HUD + screens: title, waters, tackle shop, catch log, quests, help, day summary.
// Buttons register into S.buttons each frame; input.js dispatches clicks to them.
import { WATERS, MODES, PHASES_OF_DAY } from './content.js';
import { ALL_SPECIES, RARITIES, behaviourOf } from './species.js';
import { BAITS, RODS, CHARMS, baitById } from './gear.js';
import { QUESTS, MEDALS, questProgress, medalEarned } from './quests.js';
import { VIEW, water, rod, bait, leagueName, startDay, cast, hook, nextCast, claimQuest, persist, toast, say } from './state.js';
import { bandFor } from './fight.js';
import { roundRect, drawFishShape } from './render.js';
import { sfx, setMuted } from './audio.js';
import { clamp, fmt } from './rng.js';

const INK = '#f4f8fc', DIM = 'rgba(220,235,248,0.78)', GOLD = '#ffd24d';
function text(ctx, str, x, y, size = 16, color = INK, align = 'left', weight = 600) {
  ctx.fillStyle = color; ctx.font = `${weight} ${size}px system-ui, sans-serif`;
  ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}
function panel(ctx, x, y, w, h, alpha = 0.78) {
  ctx.fillStyle = `rgba(10,24,40,${alpha})`;
  roundRect(ctx, x, y, w, h, 16); ctx.fill();
  ctx.strokeStyle = 'rgba(160,205,240,0.35)'; ctx.lineWidth = 1.6;
  roundRect(ctx, x, y, w, h, 16); ctx.stroke();
}
export function button(ctx, S, x, y, w, h, label, onClick, opts = {}) {
  const hover = S.mouse && S.mouse.x >= x && S.mouse.x <= x + w && S.mouse.y >= y && S.mouse.y <= y + h;
  ctx.fillStyle = opts.disabled ? 'rgba(70,85,100,0.55)' :
    opts.primary ? (hover ? '#ffdf7a' : GOLD) : hover ? 'rgba(70,120,170,0.92)' : 'rgba(24,48,74,0.88)';
  roundRect(ctx, x, y, w, h, 11); ctx.fill();
  ctx.strokeStyle = opts.primary ? 'rgba(120,84,10,0.7)' : 'rgba(160,205,240,0.45)';
  ctx.lineWidth = 1.4; roundRect(ctx, x, y, w, h, 11); ctx.stroke();
  text(ctx, label, x + w / 2, y + h / 2 + 1, opts.size || 16,
    opts.primary ? '#33270a' : opts.disabled ? 'rgba(220,230,240,0.55)' : INK, 'center', 800);
  if (!opts.disabled) S.buttons.push({ x, y, w, h, onClick });
  return hover;
}
function bar(ctx, x, y, w, h, frac, color, bg = 'rgba(255,255,255,0.16)') {
  ctx.fillStyle = bg; roundRect(ctx, x, y, w, h, h / 2); ctx.fill();
  ctx.fillStyle = color;
  if (frac > 0.01) { roundRect(ctx, x, y, Math.max(h, w * clamp(frac, 0, 1)), h, h / 2); ctx.fill(); }
}

export function drawTopBar(ctx, S) {
  const W = VIEW.w;
  panel(ctx, 12, 10, W - 24, 52, 0.66);
  text(ctx, 'TIDELEDGER', 28, 37, 21, GOLD, 'left', 900);
  const clockTxt = S.clock >= 9000 ? '∞ tide' : `${Math.max(0, Math.ceil(S.clock))} min`;
  const items = [
    [`◷ ${clockTxt}`, S.clock < 60 && S.clock < 9000 ? '#ff9a8a' : INK],
    [`Score ${fmt(S.dayScore)}`, INK],
    [`×${S.ledgerMul.toFixed(2)} ledger`, GOLD],
    [`${fmt(S.save.coins)} coins`, '#ffe9a8'],
    [`Lv ${S.save.level} · ${leagueName(S)}`, DIM],
    [`${water(S).name} · ${S.weather.name}`, DIM],
  ];
  let x = 196;
  for (const [label, color] of items) {
    text(ctx, label, x, 37, 15.5, color, 'left', 750);
    x += ctx.measureText(label).width + 30;
    if (x > W - 240) break;
  }
  button(ctx, S, W - 196, 19, 84, 34, S.save.muted ? '🔇 Muted' : '🔊 Sound', () => {
    S.save.muted = !S.save.muted; setMuted(S.save.muted); persist(S);
  }, { size: 13.5 });
  button(ctx, S, W - 102, 19, 84, 34, S.demo ? '■ Demo' : '▶ Demo', () => {
    S.demo = !S.demo; S.demoTimer = 0; toast(S, S.demo ? 'Demo autopilot ON — sit back' : 'Demo autopilot off');
  }, { size: 13.5 });
}

function drawToasts(ctx, S) {
  let y = 76;
  for (const t of S.toasts) {
    ctx.font = '700 15px system-ui, sans-serif';
    const w = ctx.measureText(t.text).width + 34;
    ctx.globalAlpha = clamp(t.t, 0, 1);
    panel(ctx, VIEW.w - w - 16, y, w, 34, 0.85);
    text(ctx, t.text, VIEW.w - 32, y + 17, 15, t.color, 'right', 700);
    ctx.globalAlpha = 1; y += 42;
  }
  if (S.messageT > 0 && S.message) {
    ctx.font = '800 19px system-ui, sans-serif';
    const w = ctx.measureText(S.message).width + 44;
    panel(ctx, VIEW.w / 2 - w / 2, 74, w, 42, 0.82);
    text(ctx, S.message, VIEW.w / 2, 96, 19, INK, 'center', 800);
  }
}

export function drawTitle(ctx, S) {
  const W = VIEW.w, H = VIEW.h;
  ctx.fillStyle = 'rgba(6,16,30,0.34)'; ctx.fillRect(0, 0, W, H);
  text(ctx, 'TIDELEDGER', W / 2, H * 0.155, 84, GOLD, 'center', 900);
  text(ctx, 'the slack-ledger fishing game — borrow tide minutes, bank them back in the band', W / 2, H * 0.155 + 58, 20, INK, 'center', 700);
  text(ctx, '108 species · 12 waters · 24 baits · 18 rods · 36 charms · 60 quests · 48 medals · 8 modes · 10 weathers · 12 legendaries',
    W / 2, H * 0.155 + 92, 16.5, '#a8e6ff', 'center', 750);
  // Mode cards.
  const cols = 4, cw = Math.min(272, (W - 120) / cols), ch = 104;
  const x0 = W / 2 - (cols * cw + (cols - 1) * 14) / 2, y0 = H * 0.36;
  MODES.forEach((mode, i) => {
    const x = x0 + (i % cols) * (cw + 14), y = y0 + Math.floor(i / cols) * (ch + 14);
    panel(ctx, x, y, cw, ch, 0.82);
    text(ctx, mode.name, x + 16, y + 24, 19, GOLD, 'left', 850);
    wrapText(ctx, mode.blurb, x + 16, y + 50, cw - 32, 13.5, DIM, 17);
    button(ctx, S, x + cw - 104, y + ch - 40, 90, 30, 'Fish ▶', () => { sfx.ui(); startDay(S, mode.id); }, { primary: i === 0, size: 14 });
  });
  const by = y0 + 2 * (ch + 14) + 16;
  const nav = [
    ['🗺 Waters (M)', () => { S.screen = 'waters'; }],
    ['🎣 Tackle Shop (B)', () => { S.screen = 'shop'; }],
    ['📖 Catch Log (L)', () => { S.screen = 'log'; }],
    ['🏅 Quests (Q)', () => { S.screen = 'quests'; }],
    ['? How to Play (H)', () => { S.screen = 'help'; }],
  ];
  const bw = 196;
  nav.forEach(([label, fn], i) => {
    button(ctx, S, W / 2 - (nav.length * bw + (nav.length - 1) * 12) / 2 + i * (bw + 12), by, bw, 46, label,
      () => { sfx.ui(); fn(); }, { size: 15.5 });
  });
  text(ctx, `Best day ${fmt(S.save.bestDayScore)} · Cup wins ${S.save.cupWins} · Species logged ${S.save.stats.speciesSeen}/108 · Space casts, hooks & reels — hold to reel, release for slack`,
    W / 2, by + 76, 15, DIM, 'center', 650);
}

function wrapText(ctx, str, x, y, maxW, size, color, lineH) {
  ctx.font = `600 ${size}px system-ui, sans-serif`;
  const words = str.split(' ');
  let line = '', yy = y;
  for (const word of words) {
    if (ctx.measureText(line + word).width > maxW && line) {
      text(ctx, line.trim(), x, yy, size, color, 'left', 600); line = ''; yy += lineH;
    }
    line += word + ' ';
  }
  if (line.trim()) text(ctx, line.trim(), x, yy, size, color, 'left', 600);
  return yy;
}

export function drawWaters(ctx, S) {
  const W = VIEW.w, H = VIEW.h;
  ctx.fillStyle = 'rgba(6,16,30,0.55)'; ctx.fillRect(0, 0, W, H);
  text(ctx, 'Choose your water', W / 2, 96, 36, GOLD, 'center', 900);
  text(ctx, `Level ${S.save.level} — waters unlock as you level. Each holds 8 resident species and 1 named legendary.`, W / 2, 130, 16, DIM, 'center', 650);
  const cols = 4, cw = Math.min(292, (W - 110) / cols), ch = 148;
  const x0 = W / 2 - (cols * cw + (cols - 1) * 14) / 2, y0 = 158;
  WATERS.forEach((w, i) => {
    const x = x0 + (i % cols) * (cw + 14), y = y0 + Math.floor(i / cols) * (ch + 14);
    const locked = S.save.level < w.unlock;
    panel(ctx, x, y, cw, ch, locked ? 0.6 : 0.86);
    const g = ctx.createLinearGradient(x, y, x, y + 44);
    g.addColorStop(0, w.sky[0]); g.addColorStop(1, w.water[0]);
    ctx.fillStyle = g; roundRect(ctx, x + 8, y + 8, cw - 16, 40, 9); ctx.fill();
    text(ctx, locked ? `🔒 ${w.name}` : w.name, x + 16, y + 66, 18, locked ? DIM : GOLD, 'left', 850);
    text(ctx, locked ? `Unlocks at level ${w.unlock}` : `Depth ${w.depth} m · 8 species + legendary`, x + 16, y + 90, 13.5, DIM, 'left', 650);
    wrapText(ctx, w.blurb, x + 16, y + 110, cw - 120, 12.5, DIM, 15);
    if (!locked) button(ctx, S, x + cw - 96, y + ch - 42, 82, 30, S.waterIdx === i ? 'Fish ▶' : 'Go ▶',
      () => { sfx.ui(); startDay(S, S.mode.id, i); }, { primary: S.waterIdx === i, size: 14 });
  });
  button(ctx, S, W / 2 - 90, H - 62, 180, 44, '← Back (Esc)', () => { S.screen = 'title'; });
}

export function drawShop(ctx, S) {
  const W = VIEW.w, H = VIEW.h;
  ctx.fillStyle = 'rgba(6,16,30,0.62)'; ctx.fillRect(0, 0, W, H);
  text(ctx, 'Tackle Shop — what the day was worth', W / 2, 94, 34, GOLD, 'center', 900);
  text(ctx, `${fmt(S.save.coins)} coins · rod: ${rod(S).name} · bait: ${bait(S).name} ×${S.save.baitStock[S.save.bait] || 0}`, W / 2, 126, 16, DIM, 'center', 700);
  const tabs = [['baits', 'Baits ×24'], ['rods', 'Rods ×18'], ['charms', 'Charms ×36']];
  tabs.forEach(([id, label], i) => {
    button(ctx, S, W / 2 - 330 + i * 226, 146, 210, 42, label,
      () => { S.shopTab = id; S.logScroll = 0; }, { primary: S.shopTab === id });
  });
  const items = S.shopTab === 'baits' ? BAITS : S.shopTab === 'rods' ? RODS : CHARMS;
  const perPage = 12, page = clamp(Math.floor(S.logScroll), 0, Math.ceil(items.length / perPage) - 1);
  const cols = 4, cw = Math.min(292, (W - 110) / cols), ch = 118;
  const x0 = W / 2 - (cols * cw + (cols - 1) * 14) / 2, y0 = 204;
  items.slice(page * perPage, page * perPage + perPage).forEach((item, i) => {
    const x = x0 + (i % cols) * (cw + 14), y = y0 + Math.floor(i / cols) * (ch + 12);
    panel(ctx, x, y, cw, ch, 0.86);
    text(ctx, item.name, x + 14, y + 22, 16, INK, 'left', 800);
    if (S.shopTab === 'baits') {
      text(ctx, `${item.family} · bite power ×${item.power} · stock ${S.save.baitStock[item.id] || 0}`, x + 14, y + 46, 13, DIM, 'left', 650);
      wrapText(ctx, item.note, x + 14, y + 66, cw - 28, 12.5, DIM, 15);
      button(ctx, S, x + 14, y + ch - 38, 118, 28, `Buy ×10 · ${item.price * 10}`, () => buyBait(S, item),
        { size: 13, disabled: S.save.coins < item.price * 10 });
      button(ctx, S, x + cw - 104, y + ch - 38, 90, 28, S.save.bait === item.id ? 'Equipped' : 'Equip',
        () => { S.save.bait = item.id; persist(S); sfx.ui(); }, { size: 13, primary: S.save.bait === item.id });
    } else if (S.shopTab === 'rods') {
      text(ctx, `Reel ×${item.power} · band +${item.band} · fray guard ${Math.round(item.frayGuard * 100)}%`, x + 14, y + 46, 13, DIM, 'left', 650);
      wrapText(ctx, item.note, x + 14, y + 66, cw - 28, 12.5, DIM, 15);
      const owned = S.save.rodsOwned.includes(item.id);
      button(ctx, S, x + cw - 150, y + ch - 38, 136, 28,
        owned ? (S.save.rod === item.id ? 'Equipped' : 'Equip') : `Buy · ${fmt(item.price)}`,
        () => buyRod(S, item),
        { size: 13, primary: S.save.rod === item.id, disabled: !owned && S.save.coins < item.price });
    } else {
      text(ctx, item.label, x + 14, y + 46, 14, '#a8e6ff', 'left', 750);
      const owned = S.save.charmsOwned.includes(item.id);
      button(ctx, S, x + cw - 150, y + ch - 38, 136, 28,
        owned ? (S.save.charmEquipped === item.id ? 'Equipped' : 'Equip') : `Buy · ${item.price}`,
        () => buyCharm(S, item),
        { size: 13, primary: S.save.charmEquipped === item.id, disabled: !owned && S.save.coins < item.price });
    }
  });
  const pages = Math.ceil(items.length / perPage);
  if (pages > 1) {
    button(ctx, S, W / 2 - 190, H - 64, 120, 42, '← Prev', () => { S.logScroll = Math.max(0, page - 1); });
    text(ctx, `Page ${page + 1}/${pages}`, W / 2, H - 43, 15, DIM, 'center', 700);
    button(ctx, S, W / 2 + 70, H - 64, 120, 42, 'Next →', () => { S.logScroll = Math.min(pages - 1, page + 1); });
  }
  button(ctx, S, 24, H - 64, 170, 42, '← Back (Esc)', () => { S.screen = S.dayScore || S.phase !== 'aim' ? 'play' : 'title'; });
}
function buyBait(S, item) {
  if (S.save.coins < item.price * 10) return;
  S.save.coins -= item.price * 10;
  S.save.baitStock[item.id] = (S.save.baitStock[item.id] || 0) + 10;
  S.save.bait = item.id; sfx.coin(); persist(S);
  toast(S, `Bought 10 × ${item.name}`);
}
function buyRod(S, item) {
  if (!S.save.rodsOwned.includes(item.id)) {
    if (S.save.coins < item.price) return;
    S.save.coins -= item.price; S.save.rodsOwned.push(item.id); sfx.coin();
    toast(S, `${item.name} is yours — wider ledger band!`, GOLD);
  }
  S.save.rod = item.id; persist(S);
}
function buyCharm(S, item) {
  if (!S.save.charmsOwned.includes(item.id)) {
    if (S.save.coins < item.price) return;
    S.save.coins -= item.price; S.save.charmsOwned.push(item.id); sfx.coin();
  }
  S.save.charmEquipped = S.save.charmEquipped === item.id ? null : item.id;
  persist(S);
}

export function drawLog(ctx, S) {
  const W = VIEW.w, H = VIEW.h;
  ctx.fillStyle = 'rgba(6,16,30,0.66)'; ctx.fillRect(0, 0, W, H);
  text(ctx, `Catch Log — ${S.save.stats.speciesSeen}/108 species`, W / 2, 92, 34, GOLD, 'center', 900);
  text(ctx, `${fmt(S.save.stats.catches)} catches · ${S.save.stats.bosses}/12 legendaries · best ${S.save.stats.bestKgX10 / 10} kg · ${fmt(S.save.stats.bankedMinutes)} minutes banked`, W / 2, 124, 16, DIM, 'center', 700);
  const perPage = 24, page = clamp(Math.floor(S.logScroll), 0, Math.ceil(ALL_SPECIES.length / perPage) - 1);
  const cols = 6, cw = Math.min(196, (W - 100) / cols), ch = 108;
  const x0 = W / 2 - (cols * cw + (cols - 1) * 12) / 2, y0 = 146;
  ALL_SPECIES.slice(page * perPage, page * perPage + perPage).forEach((sp, i) => {
    const x = x0 + (i % cols) * (cw + 12), y = y0 + Math.floor(i / cols) * (ch + 12);
    const entry = S.save.log[sp.id];
    panel(ctx, x, y, cw, ch, entry ? 0.88 : 0.55);
    drawFishShape(ctx, x + cw / 2, y + 34, sp.boss ? 30 : 24, 1, entry ? sp.color : 'rgba(120,140,160,0.5)', S.time * 5 + i);
    text(ctx, entry ? sp.name : '???', x + cw / 2, y + 66, 13.5, entry ? INK : DIM, 'center', 800);
    text(ctx, entry ? `${RARITIES[sp.rarity].name} · ×${entry.count} · best ${entry.bestKg} kg` : `${WATERS[sp.waterIdx].name}`,
      x + cw / 2, y + 88, 12, entry ? RARITIES[sp.rarity].color : DIM, 'center', 700);
  });
  const pages = Math.ceil(ALL_SPECIES.length / perPage);
  button(ctx, S, W / 2 - 190, H - 62, 120, 42, '← Prev', () => { S.logScroll = Math.max(0, page - 1); });
  text(ctx, `Page ${page + 1}/${pages}`, W / 2, H - 41, 15, DIM, 'center', 700);
  button(ctx, S, W / 2 + 70, H - 62, 120, 42, 'Next →', () => { S.logScroll = Math.min(pages - 1, page + 1); });
  button(ctx, S, 24, H - 62, 170, 42, '← Back (Esc)', () => { S.screen = 'title'; });
}

export function drawQuests(ctx, S) {
  const W = VIEW.w, H = VIEW.h;
  ctx.fillStyle = 'rgba(6,16,30,0.66)'; ctx.fillRect(0, 0, W, H);
  const medals = MEDALS.filter((m) => medalEarned(S.save, m)).length;
  text(ctx, `Quests & Medals — ${medals}/48 medals`, W / 2, 92, 34, GOLD, 'center', 900);
  const sorted = [...QUESTS].sort((a, b) => {
    const pa = questProgress(S.save, a), pb = questProgress(S.save, b);
    return (pb.done && !pb.claimed) - (pa.done && !pa.claimed) || pa.claimed - pb.claimed;
  });
  const perPage = 10, page = clamp(Math.floor(S.logScroll), 0, Math.ceil(sorted.length / perPage) - 1);
  const x0 = W / 2 - 470, y0 = 132, rowH = 52;
  sorted.slice(page * perPage, page * perPage + perPage).forEach((q, i) => {
    const y = y0 + i * (rowH + 8), p = questProgress(S.save, q);
    panel(ctx, x0, y, 940, rowH, p.claimed ? 0.5 : 0.86);
    text(ctx, `${'★'.repeat(q.tier)} ${q.name}`, x0 + 18, y + rowH / 2, 16.5, p.claimed ? DIM : INK, 'left', 750);
    bar(ctx, x0 + 520, y + rowH / 2 - 7, 190, 14, p.value / q.target, p.done ? '#7fd8a8' : '#6ab8f0');
    text(ctx, `${fmt(Math.min(p.value, q.target))}/${fmt(q.target)}`, x0 + 724, y + rowH / 2, 14, DIM, 'left', 700);
    if (p.done && !p.claimed) button(ctx, S, x0 + 796, y + 9, 128, 34, `Claim ${q.reward}`, () => claimQuest(S, q), { primary: true, size: 14 });
    else text(ctx, p.claimed ? 'Claimed ✓' : `${q.reward} coins`, x0 + 922, y + rowH / 2, 14, DIM, 'right', 700);
  });
  const pages = Math.ceil(sorted.length / perPage);
  button(ctx, S, W / 2 - 190, H - 60, 120, 42, '← Prev', () => { S.logScroll = Math.max(0, page - 1); });
  text(ctx, `Page ${page + 1}/${pages}`, W / 2, H - 39, 15, DIM, 'center', 700);
  button(ctx, S, W / 2 + 70, H - 60, 120, 42, 'Next →', () => { S.logScroll = Math.min(pages - 1, page + 1); });
  button(ctx, S, 24, H - 60, 170, 42, '← Back (Esc)', () => { S.screen = 'title'; });
}

export function drawHelp(ctx, S) {
  const W = VIEW.w, H = VIEW.h;
  ctx.fillStyle = 'rgba(6,16,30,0.72)'; ctx.fillRect(0, 0, W, H);
  panel(ctx, W / 2 - 460, 92, 920, H - 170, 0.92);
  text(ctx, 'How the Slack Ledger works', W / 2, 132, 32, GOLD, 'center', 900);
  const lines = [
    ['1 · BORROW', 'Every cast borrows 2 tide minutes from the day clock. The tide always collects.'],
    ['2 · CAST', 'Space (or click) casts at the swinging power marker. W/S sets depth: shallow / mid / deep.'],
    ['3 · STRIKE', 'When the bobber plunges and “!” flashes, strike fast — under 0.3 s is a PERFECT HOOK (+multiplier).'],
    ['4 · THE BAND', 'Hold Space to reel, release to give slack. Keep the tension needle inside the golden ledger band:'],
    ['', 'inside it you BANK tide minutes back, grow the ×value multiplier, and drain the fish faster.'],
    ['5 · THE RED', 'Above 92 tension the line frays; at zero integrity it snaps. Full slack lets the fish recover.'],
    ['6 · READ THE FISH', 'Darters bolt, Sulkers sit, Leapers jump (sudden slack!), Anchors barely move. Match bait family'],
    ['', 'and depth band to a species for faster bites and rarer rolls. Moon/eclipse weather wakes legendaries.'],
    ['KEYS', 'Space cast/hook/reel · W/S depth · A/E bait · M waters · B shop · L log · Q quests · D demo · P pause · R restart day'],
  ];
  let y = 186;
  for (const [head, body] of lines) {
    if (head) text(ctx, head, W / 2 - 420, y, 16, GOLD, 'left', 850);
    text(ctx, body, W / 2 - 250, y, 16, INK, 'left', 600);
    y += 38;
  }
  button(ctx, S, W / 2 - 100, H - 128, 200, 46, '← Back (Esc)', () => { S.screen = 'title'; }, { primary: true });
}

export function drawPlayHud(ctx, S) {
  const W = VIEW.w, H = VIEW.h;
  // Bottom-left tackle card.
  panel(ctx, 14, H - 118, 330, 104, 0.78);
  text(ctx, `🎣 ${rod(S).name}`, 30, H - 92, 15.5, INK, 'left', 800);
  text(ctx, `Bait ${bait(S).name} ×${S.save.baitStock[S.save.bait] || 0}  (A/E)`, 30, H - 66, 14.5, DIM, 'left', 700);
  const depths = ['Shallow', 'Mid-water', 'Deep'];
  text(ctx, `Depth ${depths[S.depthBand]}  (W/S) · banked +${S.dayBanked} min`, 30, H - 40, 14.5, '#a8e6ff', 'left', 700);

  if (S.phase === 'aim') {
    const bw = 430, x = W / 2 - bw / 2, y = H - 96;
    panel(ctx, x - 18, y - 40, bw + 36, 92, 0.8);
    text(ctx, 'CAST POWER — Space to cast', W / 2, y - 18, 15, GOLD, 'center', 850);
    bar(ctx, x, y, bw, 20, S.aimPower / 100, S.aimPower > 82 ? '#ffb84d' : '#7fd8a8');
    text(ctx, 'farther casts reach deeper, rarer water', W / 2, y + 34, 13, DIM, 'center', 650);
  }
  if (S.phase === 'wait') {
    text(ctx, '…watch the bobber…', W / 2, H - 64, 17, DIM, 'center', 700);
  }
  if (S.phase === 'bite') {
    const frac = clamp(S.hookWindow / 0.9, 0, 1);
    panel(ctx, W / 2 - 190, H - 122, 380, 84, 0.88);
    text(ctx, S.biteAge <= 0.3 ? 'STRIKE NOW — PERFECT WINDOW!' : 'STRIKE! Space!', W / 2, H - 96, 20, GOLD, 'center', 900);
    bar(ctx, W / 2 - 160, H - 68, 320, 16, frac, frac > 0.66 ? '#7fd8a8' : '#ffb84d');
  }
  if (S.phase === 'fight' && S.fish) drawFightHud(ctx, S);
  if (S.phase === 'catch' && S.lastCatch) drawCatchCard(ctx, S);
  if (S.phase === 'escaped') {
    panel(ctx, W / 2 - 280, H * 0.3, 560, 150, 0.9);
    text(ctx, '💨 Gone', W / 2, H * 0.3 + 42, 30, '#ff9a8a', 'center', 900);
    wrapText(ctx, S.escapeReason, W / 2 - 240, H * 0.3 + 82, 480, 16, INK, 21);
    button(ctx, S, W / 2 - 110, H * 0.3 + 104, 220, 38, 'Cast again (Space)', () => nextCast(S), { primary: true });
  }
  if (S.paused) {
    ctx.fillStyle = 'rgba(6,16,30,0.6)'; ctx.fillRect(0, 0, W, H);
    text(ctx, '⏸ Paused', W / 2, H * 0.4, 44, GOLD, 'center', 900);
    button(ctx, S, W / 2 - 120, H * 0.4 + 52, 240, 48, 'Resume (P)', () => { S.paused = false; }, { primary: true });
    button(ctx, S, W / 2 - 120, H * 0.4 + 112, 240, 48, 'Quit to title', () => { S.paused = false; S.screen = 'title'; });
  }
}

function drawFightHud(ctx, S) {
  const W = VIEW.w, H = VIEW.h, f = S.fish, band = bandFor(S);
  const bw = Math.min(680, W - 420), x = W / 2 - bw / 2 + 60, y = H - 118;
  panel(ctx, x - 22, y - 58, bw + 44, 158, 0.86);
  text(ctx, `${f.species.boss ? '👑 ' : ''}${f.species.name} · ${f.kg} kg · ${f.behaviour.name}`, x, y - 34, 17,
    f.species.boss ? GOLD : INK, 'left', 850);
  text(ctx, f.inBand ? 'IN THE BAND — banking minutes!' : S.reeling ? 'Reeling…' : 'Slack…',
    x + bw, y - 34, 15.5, f.inBand ? '#7fd8a8' : DIM, 'right', 850);
  // Tension track with ledger band + red zone.
  const ty = y - 8, th = 26;
  ctx.fillStyle = 'rgba(255,255,255,0.14)'; roundRect(ctx, x, ty, bw, th, 8); ctx.fill();
  ctx.fillStyle = 'rgba(255,210,77,0.5)';
  ctx.fillRect(x + bw * band.lo / 112, ty, bw * (band.hi - band.lo) / 112, th);
  ctx.fillStyle = 'rgba(255,90,80,0.55)';
  ctx.fillRect(x + bw * 92 / 112, ty, bw * 20 / 112, th);
  text(ctx, 'LEDGER BAND', x + bw * (band.lo + band.hi) / 224, ty + th / 2, 12, '#33270a', 'center', 900);
  const nx = x + bw * clamp(f.tension, 0, 112) / 112;
  ctx.fillStyle = f.tension > 92 ? '#ff5a50' : f.inBand ? '#7fd8a8' : '#ffffff';
  ctx.beginPath(); ctx.moveTo(nx, ty - 9); ctx.lineTo(nx - 9, ty - 24); ctx.lineTo(nx + 9, ty - 24); ctx.closePath(); ctx.fill();
  ctx.fillRect(nx - 2.4, ty - 6, 4.8, th + 12);
  // Integrity / stamina / distance.
  text(ctx, 'Line', x, y + 44, 13, DIM, 'left', 750);
  bar(ctx, x + 44, y + 37, bw * 0.36, 13, f.integrity / 100, f.integrity < 32 ? '#ff5a50' : '#a8e6ff');
  text(ctx, 'Fish', x + bw * 0.47, y + 44, 13, DIM, 'left', 750);
  bar(ctx, x + bw * 0.47 + 44, y + 37, bw * 0.36, 13, f.stamina / f.maxStamina, '#ffb84d');
  text(ctx, `Distance ${Math.max(0, f.distance).toFixed(0)} m · hold Space to reel, release for slack`, x, y + 72, 13.5, DIM, 'left', 700);
}

function drawCatchCard(ctx, S) {
  const W = VIEW.w, H = VIEW.h, c = S.lastCatch, sp = c.species;
  const cw = 560, ch = 330, x = W / 2 - cw / 2, y = H * 0.2;
  panel(ctx, x, y, cw, ch, 0.93);
  text(ctx, sp.boss ? '👑 LEGENDARY LANDED!' : c.perfect ? '✦ PERFECT CATCH ✦' : 'Caught!', W / 2, y + 38, 28, GOLD, 'center', 900);
  drawFishShape(ctx, W / 2, y + 112, clamp(34 + c.kg * 2.4, 38, 72), 1, sp.color, S.time * 8);
  text(ctx, sp.name, W / 2, y + 176, 27, INK, 'center', 900);
  text(ctx, `${RARITIES[sp.rarity].name} · ${c.kg} kg · ${behaviourOf(sp).name} · ${WATERS[sp.waterIdx].name}`, W / 2, y + 206, 15.5, RARITIES[sp.rarity].color, 'center', 800);
  wrapText(ctx, sp.lore, x + 46, y + 234, cw - 92, 13.5, DIM, 17);
  text(ctx, `+${c.value} coins · +${c.score} score · ledger ×${S.ledgerMul.toFixed(2)}${c.clean ? ' · clean fight ✓' : ''}`,
    W / 2, y + ch - 58, 17, '#ffe9a8', 'center', 850);
  button(ctx, S, W / 2 - 120, y + ch - 44, 240, 38, 'Next cast (Space)', () => nextCast(S), { primary: true });
}

export function drawDayEnd(ctx, S) {
  const W = VIEW.w, H = VIEW.h;
  ctx.fillStyle = 'rgba(6,16,30,0.58)'; ctx.fillRect(0, 0, W, H);
  const cw = 720, x = W / 2 - cw / 2, y = 104;
  panel(ctx, x, y, cw, H - 190, 0.93);
  text(ctx, '📒 The tide closes the book', W / 2, y + 42, 32, GOLD, 'center', 900);
  text(ctx, `${S.mode.name} at ${water(S).name} · ${S.weather.name}`, W / 2, y + 76, 16, DIM, 'center', 700);
  const stats = [
    ['Day score', fmt(S.dayScore)], ['Fish landed', `${S.dayCatches.length}`],
    ['Minutes banked in the band', `+${S.dayBanked}`], ['Casts made', `${S.castCountToday}`],
    ['Best day ever', fmt(S.save.bestDayScore)], ['Coins', fmt(S.save.coins)],
  ];
  stats.forEach(([k, v], i) => {
    const sx = x + 60 + (i % 3) * 220, sy = y + 126 + Math.floor(i / 3) * 62;
    text(ctx, k, sx, sy, 13.5, DIM, 'left', 700);
    text(ctx, v, sx, sy + 26, 24, INK, 'left', 900);
  });
  let ly = y + 272;
  if (S.mode.id === 'tournament' && S.cupTable.length) {
    text(ctx, 'Ledger Cup table', x + 60, ly, 17, GOLD, 'left', 850); ly += 28;
    S.cupTable.forEach((row, i) => {
      text(ctx, `${i + 1}. ${row.name}`, x + 60, ly, 15.5, row.name === 'You' ? GOLD : INK, 'left', 750);
      text(ctx, fmt(row.score), x + cw - 60, ly, 15.5, INK, 'right', 800);
      ly += 24;
    });
  } else if (S.dayCatches.length) {
    text(ctx, 'Today’s ledger', x + 60, ly, 17, GOLD, 'left', 850); ly += 28;
    [...S.dayCatches].sort((a, b) => b.score - a.score).slice(0, 6).forEach((c) => {
      text(ctx, `${c.species.boss ? '👑 ' : ''}${c.species.name} — ${c.kg} kg`, x + 60, ly, 15.5, INK, 'left', 700);
      text(ctx, `${c.value} coins`, x + cw - 60, ly, 15.5, '#ffe9a8', 'right', 800);
      ly += 24;
    });
  } else {
    text(ctx, 'An empty page. The fish keep their secrets — this time.', W / 2, ly + 16, 16, DIM, 'center', 700);
  }
  const by = y + (H - 190) - 66;
  button(ctx, S, W / 2 - 340, by, 210, 46, 'Fish again (R)', () => startDay(S, S.mode.id, S.waterIdx), { primary: true });
  button(ctx, S, W / 2 - 105, by, 210, 46, 'Tackle shop (B)', () => { S.screen = 'shop'; });
  button(ctx, S, W / 2 + 130, by, 210, 46, 'Title (Esc)', () => { S.screen = 'title'; });
}

export function drawHud(ctx, S) {
  S.buttons = [];
  if (S.screen === 'title') drawTitle(ctx, S);
  else if (S.screen === 'waters') drawWaters(ctx, S);
  else if (S.screen === 'shop') drawShop(ctx, S);
  else if (S.screen === 'log') drawLog(ctx, S);
  else if (S.screen === 'quests') drawQuests(ctx, S);
  else if (S.screen === 'help') drawHelp(ctx, S);
  else if (S.screen === 'play') drawPlayHud(ctx, S);
  else if (S.screen === 'dayend') drawDayEnd(ctx, S);
  drawTopBar(ctx, S);
  drawToasts(ctx, S);
}
export { say };
