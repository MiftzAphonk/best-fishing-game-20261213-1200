// Tackle books: 24 baits, 18 rods, 36 charms. All counts are real array lengths.
import { BAIT_FAMILIES } from './species.js';

const BAIT_VARIANTS = [
  { suffix: 'Classic', power: 1.0, price: 4 },
  { suffix: 'Spiced', power: 1.35, price: 11 },
  { suffix: 'Gilded', power: 1.8, price: 26 },
];
const FAMILY_NAMES = {
  worm: 'Earthworm', crumb: 'Ledger Crumb', shrimp: 'Brine Shrimp', minnow: 'Silver Minnow',
  fly: 'Dusk Fly', fruit: 'Orchard Fruit', paste: 'Tide Paste', glow: 'Glow Lure',
};
export const BAITS = BAIT_FAMILIES.flatMap((family) =>
  BAIT_VARIANTS.map((v, vi) => ({
    id: `${family}-${vi}`, family, tier: vi,
    name: `${FAMILY_NAMES[family]} ${v.suffix}`,
    power: v.power, price: v.price,
    note: vi === 0 ? 'Reliable. Fish know it.' : vi === 1 ? 'Faster bites, pickier fish.' : 'Legendaries notice this.',
  })));

const ROD_MATERIALS = ['Willow', 'Bamboo', 'Cedar', 'Ashwood', 'Graphite', 'Carbon', 'Titanium', 'Ledgerwood', 'Starmetal'];
const ROD_STYLES = ['Wand', 'Ledger Rod'];
export const RODS = ROD_MATERIALS.flatMap((mat, mi) =>
  ROD_STYLES.map((style, si) => {
    const tier = mi * 2 + si;
    return {
      id: `rod${tier}`, tier, name: `${mat} ${style}`,
      power: +(1 + tier * 0.14).toFixed(2),          // reel strength
      band: Math.round(tier * 0.9),                   // ledger band widening (tension points)
      frayGuard: +(tier * 0.035).toFixed(3),          // line integrity protection
      price: tier === 0 ? 0 : Math.round(45 * Math.pow(1.62, tier - 1)),
      note: tier === 0 ? 'Your first rod. It has opinions.' :
        tier < 6 ? 'A steadier needle, a wider band.' :
        tier < 12 ? 'Boss-grade backbone.' : 'The tide itself approves.',
    };
  }));

const CHARM_NOUNS = ['Hook', 'Float', 'Spool', 'Knot', 'Bead', 'Bell', 'Coin', 'Feather', 'Shell', 'Anchor', 'Compass', 'Quill'];
const CHARM_ADJ = ['Patient', 'Lucky', 'Steady'];
const CHARM_EFFECTS = [
  { key: 'bite', label: '+12% bite speed', apply: { bite: 1.12 } },
  { key: 'value', label: '+15% catch value', apply: { value: 1.15 } },
  { key: 'bank', label: '+25% minutes banked', apply: { bank: 1.25 } },
];
export const CHARMS = CHARM_ADJ.flatMap((adj, ai) =>
  CHARM_NOUNS.map((noun, ni) => {
    const eff = CHARM_EFFECTS[(ai + ni) % CHARM_EFFECTS.length];
    return {
      id: `charm${ai * 12 + ni}`, name: `${adj} ${noun}`, effect: eff.key,
      label: eff.label, apply: eff.apply, price: 60 + ai * 55 + ni * 7,
    };
  }));

export const baitById = (id) => BAITS.find((b) => b.id === id) || BAITS[0];
export const rodById = (id) => RODS.find((r) => r.id === id) || RODS[0];
export const charmById = (id) => CHARMS.find((c) => c.id === id);
