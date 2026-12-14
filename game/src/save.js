// Persistent save: coins, tackle, catch log, quests, medals stats, settings.
const KEY = 'tideledger-save-v2';
export function defaultSave() {
  return {
    coins: 120, level: 1, xp: 0, leaguePoints: 0,
    rod: 'rod0', rodsOwned: ['rod0'],
    bait: 'worm-0', baitStock: { 'worm-0': 24, 'crumb-0': 12, 'fly-0': 8 },
    charmsOwned: [], charmEquipped: null,
    log: {},           // speciesId -> { count, bestKg }
    questsClaimed: {},
    muted: false, bestDayScore: 0, cupWins: 0, ladderRung: 1,
    stats: {
      catches: 0, perfectHooks: 0, bankedMinutes: 0, speciesSeen: 0, bosses: 0,
      coinsEarned: 0, bestKgX10: 0, casts: 0, rarePlus: 0, cleanFights: 0,
      daysFinished: 0, bandSeconds: 0, escapes: 0, snaps: 0,
    },
  };
}
export function loadSave() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return defaultSave();
    const parsed = JSON.parse(raw);
    const base = defaultSave();
    return { ...base, ...parsed, stats: { ...base.stats, ...(parsed.stats || {}) } };
  } catch { return defaultSave(); }
}
export function storeSave(save) {
  try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* private mode */ }
}
export function xpForLevel(level) { return 80 + (level - 1) * 65; }
