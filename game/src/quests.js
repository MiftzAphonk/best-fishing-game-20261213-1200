// Progression books: 60 quests and 48 medals, all tracked from real play statistics.
const QUEST_DEFS = [
  { stat: 'catches', verb: 'Land', noun: 'fish', steps: [1, 5, 15, 40, 100] },
  { stat: 'perfectHooks', verb: 'Strike', noun: 'perfect hooks', steps: [1, 5, 15, 35, 80] },
  { stat: 'bankedMinutes', verb: 'Bank', noun: 'tide minutes in the band', steps: [10, 60, 200, 600, 1500] },
  { stat: 'speciesSeen', verb: 'Log', noun: 'different species', steps: [3, 10, 25, 50, 90] },
  { stat: 'bosses', verb: 'Defeat', noun: 'named legendaries', steps: [1, 2, 4, 8, 12] },
  { stat: 'coinsEarned', verb: 'Earn', noun: 'coins from catches', steps: [100, 600, 2500, 9000, 30000] },
  { stat: 'bestKgX10', verb: 'Land a fish of', noun: 'kg (×0.1 tracked)', steps: [20, 50, 90, 150, 240] },
  { stat: 'casts', verb: 'Make', noun: 'casts', steps: [10, 50, 150, 400, 1000] },
  { stat: 'rarePlus', verb: 'Land', noun: 'rare-or-better fish', steps: [1, 5, 15, 40, 90] },
  { stat: 'cleanFights', verb: 'Win', noun: 'fights with no fray damage', steps: [1, 5, 15, 40, 90] },
  { stat: 'daysFinished', verb: 'Finish', noun: 'tide days', steps: [1, 3, 8, 20, 50] },
  { stat: 'bandSeconds', verb: 'Hold the band for', noun: 'seconds total', steps: [30, 180, 600, 1800, 4500] },
];
export const QUESTS = QUEST_DEFS.flatMap((def, di) =>
  def.steps.map((target, si) => ({
    id: `q${di}-${si}`, stat: def.stat, target, tier: si + 1,
    name: `${def.verb} ${def.stat === 'bestKgX10' ? (target / 10).toFixed(1) : target} ${def.noun}`,
    reward: Math.round(30 * Math.pow(2.4, si) * (1 + di * 0.06)),
  })));

const MEDAL_THEMES = ['First Cast', 'Band Keeper', 'Slack Saint', 'Tension Poet', 'Dawn Auditor',
  'Night Clerk', 'Boss Witness', 'Ledger Hand', 'Tide Borrower', 'Minute Banker',
  'Perfect Striker', 'Deep Reader', 'Reed Walker', 'Harbor Friend', 'Frost Patient', 'Storm Fisher'];
const MEDAL_TIERS = ['Bronze', 'Silver', 'Gold'];
export const MEDALS = MEDAL_THEMES.flatMap((theme, ti) =>
  MEDAL_TIERS.map((tier, si) => ({
    id: `m${ti}-${si}`, name: `${theme} — ${tier}`, tier: si,
    stat: ['catches', 'bandSeconds', 'cleanFights', 'perfectHooks', 'daysFinished', 'bosses',
      'bosses', 'bankedMinutes', 'bankedMinutes', 'bankedMinutes', 'perfectHooks', 'speciesSeen',
      'casts', 'coinsEarned', 'catches', 'rarePlus'][ti],
    target: [5, 60, 3, 3, 1, 1, 1, 50, 50, 50, 3, 8, 25, 300, 10, 3][ti] * [1, 6, 30][si],
  })));

export function questProgress(save, quest) {
  const value = save.stats[quest.stat] || 0;
  return { value, done: value >= quest.target, claimed: !!save.questsClaimed[quest.id] };
}
export function medalEarned(save, medal) {
  return (save.stats[medal.stat] || 0) >= medal.target;
}
