// Content books: 12 waters, 10 weathers, 8 modes, a 10-rung league ladder.
// Every count the title enumerates is a real array length in these books.
export const WATERS = [
  { id: 'millpond', name: 'Millpond Hollow', unlock: 1, landmark: 'mill', depth: 14,
    sky: ['#f7c873', '#fdeecb'], water: ['#2e7d8c', '#0d3a4a'], hill: '#5d7d5a', sun: '#fff3c4',
    blurb: 'Still water under the old wheel. Forgiving fish, honest ledger.' },
  { id: 'reedmarsh', name: 'Reedmarsh Flats', unlock: 1, landmark: 'reeds', depth: 10,
    sky: ['#a8d8c8', '#eef7dd'], water: ['#3f9a7d', '#123f36'], hill: '#4a7a52', sun: '#ffffff',
    blurb: 'Shallow channels through singing reeds. Nibbles everywhere.' },
  { id: 'harbor', name: 'Lantern Harbor', unlock: 2, landmark: 'lighthouse', depth: 22,
    sky: ['#7fb2d9', '#dceefb'], water: ['#2563a8', '#0a2c52'], hill: '#3c5a78', sun: '#fff8dc',
    blurb: 'Ferry wakes and harbor bruisers. Cast between the buoys.' },
  { id: 'cinder', name: 'Cinder Creek', unlock: 3, landmark: 'chimney', depth: 16,
    sky: ['#e8a37c', '#fbe3c2'], water: ['#7a5a48', '#2c1c14'], hill: '#6b4a3a', sun: '#ffd9a0',
    blurb: 'Warm runoff, feisty creek fish, soot on the ledger page.' },
  { id: 'glacier', name: 'Glacier Mirror', unlock: 4, landmark: 'peak', depth: 30,
    sky: ['#bfe3f2', '#f4fbff'], water: ['#4a90b8', '#123a5c'], hill: '#8fb4c9', sun: '#ffffff',
    blurb: 'Ice-cold and glassy. Slow bites, enormous patience paid back.' },
  { id: 'mangrove', name: 'Mangrove Maze', unlock: 5, landmark: 'mangrove', depth: 18,
    sky: ['#f2b879', '#fde8c8'], water: ['#2f8a6e', '#0c3527'], hill: '#35684c', sun: '#ffe9b0',
    blurb: 'Roots like knuckles. Fish dart for cover the second they feel steel.' },
  { id: 'pagoda', name: 'Pagoda Lake', unlock: 6, landmark: 'pagoda', depth: 24,
    sky: ['#f6a8b8', '#fde3e0'], water: ['#5a7fb8', '#1c2c58'], hill: '#5c6a8a', sun: '#fff0d8',
    blurb: 'Koi-bright water at dusk. The ledger here is kept in vermilion.' },
  { id: 'quarry', name: 'Flooded Quarry', unlock: 7, landmark: 'crane', depth: 38,
    sky: ['#9db8c9', '#e6eef2'], water: ['#2c6e7a', '#0a2e3a'], hill: '#5a6a72', sun: '#f4f8fa',
    blurb: 'Deep blue cuts in the rock. Whatever lives down there is old.' },
  { id: 'saltflat', name: 'Saltflat Shallows', unlock: 8, landmark: 'windmill', depth: 12,
    sky: ['#ffd98a', '#fff6da'], water: ['#57b8b0', '#16555c'], hill: '#c9b183', sun: '#fffbe8',
    blurb: 'A white mirror of brine. Fast fish, faster ledger swings.' },
  { id: 'nightbay', name: 'Nightbay Anchorage', unlock: 9, landmark: 'moon', depth: 26,
    sky: ['#1c2c52', '#3a4a7a'], water: ['#1c4a6e', '#081c30'], hill: '#22304e', sun: '#f2f4ff',
    blurb: 'Anchor lights and black water. The tide writes in silver here.' },
  { id: 'volcano', name: 'Ember Caldera', unlock: 10, landmark: 'volcano', depth: 34,
    sky: ['#e87a5a', '#fbd9b0'], water: ['#8a4a3a', '#30140c'], hill: '#4e2c22', sun: '#ffd28a',
    blurb: 'A warm crater lake that steams at dawn. Handle the ledger gently.' },
  { id: 'ledgerdeep', name: 'The Ledger Deep', unlock: 12, landmark: 'spire', depth: 48,
    sky: ['#2c3a6e', '#7a6aa8'], water: ['#2c5a8a', '#0a1830'], hill: '#2e3454', sun: '#e8e4ff',
    blurb: 'Where the tide keeps its master book. Every page is a boss.' },
];

export const WEATHERS = [
  { id: 'clear', name: 'Clear Ledger', bite: 1.0, tension: 1.0, icon: 'sun', note: 'Textbook conditions.' },
  { id: 'breeze', name: 'Ledger Breeze', bite: 1.1, tension: 1.05, icon: 'wind', note: 'Ripples hide the line.' },
  { id: 'drizzle', name: 'Soft Drizzle', bite: 1.25, tension: 0.95, icon: 'rain', note: 'Fish rise to the patter.' },
  { id: 'downpour', name: 'Ink Downpour', bite: 1.4, tension: 1.15, icon: 'storm', note: 'Frantic bites, wild fights.' },
  { id: 'fog', name: 'Margin Fog', bite: 0.85, tension: 0.9, icon: 'fog', note: 'Slow, heavy, valuable.' },
  { id: 'gale', name: 'Cross Gale', bite: 0.9, tension: 1.3, icon: 'gale', note: 'The wind pulls your line for you.' },
  { id: 'frost', name: 'First Frost', bite: 0.8, tension: 0.85, icon: 'snow', note: 'Sluggish fish, steady needle.' },
  { id: 'heat', name: 'Amber Heat', bite: 1.15, tension: 1.1, icon: 'heat', note: 'Warm water, hot tempers.' },
  { id: 'moon', name: 'Full-Moon Tide', bite: 1.35, tension: 1.0, icon: 'moon', note: 'Legendaries stir tonight.' },
  { id: 'eclipse', name: 'Eclipse Slack', bite: 1.5, tension: 1.2, icon: 'eclipse', note: 'The tide holds its breath.' },
];

export const MODES = [
  { id: 'campaign', name: 'Tide Day', clock: 360, fray: true, boss: 0.02, scoreMul: 1,
    blurb: '360 borrowed minutes. Bank them back in the band.' },
  { id: 'tournament', name: 'Ledger Cup', clock: 180, fray: true, boss: 0.03, scoreMul: 1.5,
    blurb: '180 minutes vs 5 rivals. Beat the table, take the cup.' },
  { id: 'boss', name: 'Boss Hunt', clock: 300, fray: true, boss: 0.35, scoreMul: 2,
    blurb: 'The 12 legendaries are awake. Bring your best rod.' },
  { id: 'daily', name: 'Daily Seed', clock: 360, fray: true, boss: 0.05, scoreMul: 1.25,
    blurb: 'Same water and fish for everyone today.' },
  { id: 'night', name: 'Endless Night', clock: 9999, fray: true, boss: 0.08, scoreMul: 1.1,
    blurb: 'No dawn coming. Fish till the ledger gives out.' },
  { id: 'zen', name: 'Zen Slack', clock: 9999, fray: false, boss: 0.02, scoreMul: 0.8,
    blurb: 'No clock, no fraying. Just water, line, and breathing.' },
  { id: 'ladder', name: 'Challenge Ladder', clock: 240, fray: true, boss: 0.05, scoreMul: 1.4,
    blurb: 'A target score that climbs every rung you clear.' },
  { id: 'free', name: 'Free Cast', clock: 9999, fray: true, boss: 0.02, scoreMul: 1,
    blurb: 'No rules but the ledger. Practice the band.' },
];

export const LEAGUE = [
  'Pond Scribbler', 'Reed Clerk', 'Harbor Bookkeeper', 'Tide Auditor', 'Slack Accountant',
  'Band Keeper', 'Ledger Warden', 'Master of Minutes', 'Tide Chancellor', 'The Final Entry',
];

export const PHASES_OF_DAY = ['First Light', 'Morning', 'High Sun', 'Afternoon', 'Golden Hour', 'Dusk', 'Nightfall', 'Deep Night'];
