// Species book: 96 resident species (8 per water) + 12 named legendary bosses = 108.
// Each carries a fight behaviour, a depth band, a favourite bait family and a value curve.
import { WATERS } from './content.js';
import { mulberry32, hashStr } from './rng.js';

export const BEHAVIOURS = [
  { id: 'dart', name: 'Darter', burst: 1.5, rest: 0.7, note: 'Short violent runs, long rests.' },
  { id: 'sulk', name: 'Sulker', burst: 0.8, rest: 1.6, note: 'Sits deep and dares you to pull.' },
  { id: 'surge', name: 'Surger', burst: 1.25, rest: 1.0, note: 'Rhythmic power surges.' },
  { id: 'spiral', name: 'Spiraller', burst: 1.1, rest: 0.9, note: 'Circles; tension swings wide.' },
  { id: 'leap', name: 'Leaper', burst: 1.7, rest: 1.2, note: 'Jumps — slack spikes, then a slam.' },
  { id: 'steady', name: 'Steady Puller', burst: 1.0, rest: 1.0, note: 'Honest, even pressure.' },
  { id: 'feint', name: 'Feinter', burst: 1.35, rest: 0.55, note: 'Fake rests, sudden bolts.' },
  { id: 'anchor', name: 'Anchor', burst: 0.65, rest: 2.0, note: 'Barely moves. Outlast it.' },
];
export const BAIT_FAMILIES = ['worm', 'crumb', 'shrimp', 'minnow', 'fly', 'fruit', 'paste', 'glow'];
export const RARITIES = [
  { id: 'common', name: 'Common', mul: 1, color: '#b8c4cc' },
  { id: 'fine', name: 'Fine', mul: 1.8, color: '#7fd8a8' },
  { id: 'rare', name: 'Rare', mul: 3.4, color: '#6ab8f0' },
  { id: 'epic', name: 'Epic', mul: 6.5, color: '#c89af0' },
  { id: 'mythic', name: 'Mythic', mul: 12, color: '#ffb84d' },
];

const EPITHETS = ['Amber', 'Brindle', 'Copper', 'Dusky', 'Ember', 'Frost', 'Gilded', 'Harbor',
  'Ink', 'Jade', 'Kelp', 'Lantern', 'Moss', 'Night', 'Opal', 'Pale', 'Quartz', 'Reed',
  'Sable', 'Tide', 'Umber', 'Velvet', 'Willow', 'Zephyr', 'Brine', 'Cinder', 'Dapple',
  'Fathom', 'Garnet', 'Hollow', 'Ivory', 'Ledger'];
const BASES = ['perch', 'dace', 'bream', 'trout', 'carp', 'pike', 'bass', 'mullet',
  'goby', 'rudd', 'tench', 'chub', 'barbel', 'grayling', 'wrasse', 'blenny',
  'mackerel', 'herring', 'sprat', 'loach', 'gudgeon', 'bleak', 'roach', 'ide'];
const HUES = ['#e8a84d', '#7fb8d8', '#a8d88a', '#e88a9a', '#c8a8e8', '#8ad8c8', '#f0d88a', '#9ab8e8'];

function buildSpecies() {
  const list = [];
  WATERS.forEach((water, wi) => {
    for (let i = 0; i < 8; i++) {
      const idx = wi * 8 + i;
      const rng = mulberry32(hashStr(water.id) + idx * 7919);
      const name = `${EPITHETS[idx % EPITHETS.length]} ${BASES[Math.floor(idx / 4) % BASES.length]}`;
      const rarity = i < 3 ? 0 : i < 5 ? 1 : i < 7 ? 2 : (wi >= 8 ? 4 : 3);
      const depthBand = Math.floor(rng() * 3); // 0 shallow, 1 mid, 2 deep
      const beh = BEHAVIOURS[Math.floor(rng() * BEHAVIOURS.length)];
      const favBait = BAIT_FAMILIES[Math.floor(rng() * BAIT_FAMILIES.length)];
      list.push({
        id: `sp${idx}`, name, water: water.id, waterIdx: wi, rarity,
        behaviour: beh.id,
        bait: favBait,
        depthBand,
        minKg: +(0.2 + rarity * 0.7 + rng() * 1.2).toFixed(2),
        maxKg: +(1.4 + rarity * 3.2 + wi * 0.55 + rng() * 2.4).toFixed(2),
        baseValue: Math.round((6 + rarity * 14 + wi * 2.2) * (0.85 + rng() * 0.4)),
        strength: +(0.55 + rarity * 0.34 + wi * 0.045 + rng() * 0.25).toFixed(2),
        stamina: Math.round(38 + rarity * 26 + wi * 4 + rng() * 22),
        color: HUES[idx % HUES.length],
        boss: false,
        lore: `Keeps to the ${['sunlit shallows', 'middle water', 'cold deep'][depthBand]} of ${water.name}; ` +
          `a ${beh.name.toLowerCase()} by temperament, fond of ${favBait}.`,
      });
    }
  });
  return list;
}

const BOSS_NAMES = [
  ['Old Ledgerback', 'millpond'], ['The Reed Widow', 'reedmarsh'], ['Harborlight', 'harbor'],
  ['Cinderjaw', 'cinder'], ['Mirror Sovereign', 'glacier'], ['Rootmother', 'mangrove'],
  ['Vermilion Abbess', 'pagoda'], ['The Quarry Saint', 'quarry'], ['Saltwhite', 'saltflat'],
  ['Anchorless', 'nightbay'], ['Emberheart', 'volcano'], ['THE FINAL ENTRY', 'ledgerdeep'],
];
function buildBosses() {
  return BOSS_NAMES.map(([name, waterId], i) => {
    const wi = WATERS.findIndex((w) => w.id === waterId);
    return {
      id: `boss${i}`, name, water: waterId, waterIdx: wi, rarity: 4,
      behaviour: BEHAVIOURS[i % BEHAVIOURS.length].id,
      bait: BAIT_FAMILIES[i % BAIT_FAMILIES.length], depthBand: 2,
      minKg: 9 + i * 1.6, maxKg: 16 + i * 2.8, baseValue: 420 + i * 130,
      strength: +(1.7 + i * 0.14).toFixed(2), stamina: 190 + i * 26,
      color: '#ffd24d', boss: true,
      lore: `The named legendary of ${WATERS[wi].name}. The tide underlines its page twice.`,
    };
  });
}

export const SPECIES = buildSpecies();
export const BOSSES = buildBosses();
export const ALL_SPECIES = [...SPECIES, ...BOSSES];
export const speciesById = (id) => ALL_SPECIES.find((s) => s.id === id);
export const behaviourOf = (sp) => BEHAVIOURS.find((b) => b.id === sp.behaviour) || BEHAVIOURS[5];
