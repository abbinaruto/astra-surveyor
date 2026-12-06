// ASTRA SURVEYOR — config.js
// One job: every tunable number, name and table the game reads. No logic here,
// so balancing the game means editing this file and nothing else.

export const VIEW_W = 1280;
export const VIEW_H = 800;

// ---- the expedition: three star systems, twelve survey targets ----
export const SYSTEMS = [
  {
    id: 'helia',
    name: 'HELIA',
    sub: 'Home system · G-type star',
    star: { name: 'Helia', radius: 90, color: '#ffd27a', glow: '#ff9d2e' },
    unlock: 0, // surveyed count needed to open the gate here
    planets: [
      { id: 'merrow', name: 'Merrow', kind: 'ocean', radius: 34, orbit: 420, speed: 0.020, color: '#3f8fd2', atmo: '#7ec8f2', desc: 'Ocean world, cloud bands' },
      { id: 'dune', name: 'Dune-9', kind: 'desert', radius: 26, orbit: 640, speed: 0.014, color: '#d9a45b', atmo: '#f0c98a', desc: 'Dust seas, old riverbeds' },
      { id: 'glace', name: 'Glace', kind: 'ice', radius: 30, orbit: 880, speed: 0.010, color: '#bfe8ef', atmo: '#e8f7fa', desc: 'Ice caps, cryo geysers' },
      { id: 'ferros', name: 'Ferros', kind: 'volcanic', radius: 24, orbit: 1080, speed: 0.008, color: '#c65a3a', atmo: '#ff8a5c', desc: 'Lava flows, ash plains' },
    ],
    belts: [{ orbit: 760, count: 46, width: 90 }],
    anomalies: [{ id: 'a1', name: 'Signal Echo', x: 500, y: -620, kind: 'signal' }],
  },
  {
    id: 'veskar',
    name: 'VESKAR',
    sub: 'Red dwarf · ringed giant',
    star: { name: 'Veskar', radius: 70, color: '#ff9d7a', glow: '#d94f2e' },
    unlock: 3,
    planets: [
      { id: 'keth', name: 'Keth', kind: 'ringed', radius: 44, orbit: 460, speed: 0.018, color: '#c9a86a', atmo: '#e8d5a0', ring: true, desc: 'Ringed gas giant' },
      { id: 'mire', name: 'Mire', kind: 'swamp', radius: 28, orbit: 700, speed: 0.012, color: '#6fae5e', atmo: '#a5d68f', desc: 'Swamp continents, spores' },
      { id: 'hollow', name: 'Hollow', kind: 'barren', radius: 22, orbit: 920, speed: 0.009, color: '#9a938a', atmo: '#c9c2b8', desc: 'Cratered, hollow readings' },
      { id: 'spire', name: 'Spire', kind: 'crystal', radius: 26, orbit: 1140, speed: 0.007, color: '#8fd2e8', atmo: '#c2ecf7', desc: 'Crystal spires, resonance' },
      { id: 'ember', name: 'Ember', kind: 'volcanic', radius: 20, orbit: 1330, speed: 0.006, color: '#d96a2e', atmo: '#ffab6e', desc: 'Ember storms, magma lakes' },
    ],
    belts: [{ orbit: 810, count: 60, width: 110 }],
    anomalies: [
      { id: 'a2', name: 'Derelict Beacon', x: -700, y: 420, kind: 'derelict' },
      { id: 'a3', name: 'Void Whisper', x: 900, y: 760, kind: 'signal' },
    ],
  },
  {
    id: 'threnody',
    name: 'THRENODY DEEP',
    sub: 'Blue giant · the far dark',
    star: { name: 'Threnody', radius: 110, color: '#8fb8ff', glow: '#3a6fd8' },
    unlock: 6,
    planets: [
      { id: 'pale', name: 'Pale', kind: 'ice', radius: 30, orbit: 520, speed: 0.016, color: '#dfe9f2', atmo: '#ffffff', desc: 'Pale ice, silent seas' },
      { id: 'choir', name: 'Choir', kind: 'crystal', radius: 32, orbit: 820, speed: 0.011, color: '#b48fe8', atmo: '#d8bff2', desc: 'Singing crystal fields' },
      { id: 'maw', name: 'Maw', kind: 'barren', radius: 40, orbit: 1120, speed: 0.008, color: '#5e5566', atmo: '#8a7f96', desc: 'Dark world, deep signal' },
    ],
    belts: [{ orbit: 660, count: 70, width: 130 }],
    anomalies: [
      { id: 'a4', name: 'The Derelict', x: 0, y: -980, kind: 'derelict' },
      { id: 'a5', name: 'First Light', x: -1050, y: -300, kind: 'artifact' },
    ],
  },
];

// ---- ships: three hulls, one flies at a time ----
export const SHIPS = [
  { id: 'kestrel', name: 'SS KESTREL', desc: 'Balanced surveyor', cost: 0, thrust: 260, turn: 3.4, tank: 100, hull: 100, cargo: 12, color: '#ffd94a', nose: 18 },
  { id: 'mule', name: 'SS MULE', desc: 'Heavy hauler, huge tank', cost: 220, thrust: 190, turn: 2.6, tank: 180, hull: 160, cargo: 24, color: '#7ec8f2', nose: 20 },
  { id: 'dart', name: 'SS DART', desc: 'Fast scout, thin skin', cost: 320, thrust: 380, turn: 4.4, tank: 70, hull: 70, cargo: 8, color: '#ff7a9e', nose: 16 },
];

// ---- upgrades: bought at the station, stack on the current ship ----
export const UPGRADES = [
  { id: 'tank2', name: 'Aux Tank', desc: '+60 max fuel', cost: 90, apply: (s) => { s.tankMax += 60; } },
  { id: 'engine2', name: 'Engine Mk II', desc: '+25% thrust', cost: 140, apply: (s) => { s.thrust *= 1.25; } },
  { id: 'scanner2', name: 'Long Scanner', desc: '+45% scan range, faster scans', cost: 120, apply: (s) => { s.scanRange *= 1.45; s.scanRate *= 1.5; } },
  { id: 'hull2', name: 'Ablative Plating', desc: '+50 max hull', cost: 110, apply: (s) => { s.hullMax += 50; s.hull += 50; } },
  { id: 'scoop', name: 'Ore Scoop', desc: 'Collect ore from asteroids (F)', cost: 100, apply: (s) => { s.scoop = true; } },
  { id: 'engine3', name: 'Engine Mk III', desc: '+30% thrust, -20% fuel burn', cost: 240, apply: (s) => { s.thrust *= 1.3; s.burn *= 0.8; } },
];

// ---- missions: the expedition's checklist, in order ----
export const MISSIONS = [
  { id: 'm1', text: 'Survey 3 planets in Helia', check: (g) => g.surveyedIn('helia') >= 3 },
  { id: 'm2', text: 'Find your first anomaly', check: (g) => g.anomaliesFound >= 1 },
  { id: 'm3', text: 'Collect 5 samples', check: (g) => g.samples >= 5 },
  { id: 'm4', text: 'Earn 400 credits', check: (g) => g.creditsEarned >= 400 },
  { id: 'm5', text: 'Survey 6 planets total', check: (g) => g.surveyedTotal >= 6 },
  { id: 'm6', text: 'Reach Threnody Deep', check: (g) => g.visited.has('threnody') },
  { id: 'm7', text: 'Survey the Derelict', check: (g) => g.surveyedAnomaly('a4') },
  { id: 'm8', text: 'Complete the Grand Survey (12/12)', check: (g) => g.surveyedTotal >= 12 },
];

// ---- tuning ----
export const TUNE = {
  burnPerSec: 6.0,      // fuel burned per second of full thrust
  scanRangeBase: 150,   // px from planet centre to scan
  scanRateBase: 0.45,   // scan progress per second at base rate
  sampleValue: 15,      // credits per sample sold at station
  surveyReward: 40,     // credits per planet surveyed
  anomalyReward: 80,    // credits per anomaly found
  artifactReward: 150,  // credits for the First Light artifact
  refuelPerUnit: 0.6,   // credits per unit of fuel
  repairPerUnit: 0.8,   // credits per unit of hull
  asteroidDamage: 14,   // hull lost per rock hit
  flareDrain: 6,        // hull per second inside a flare zone
  startFuel: 100,
  startCredits: 60,
  worldRadius: 1700,    // soft edge of each system map
};

// Discovery flavours, one line each, shown in the log when a target is surveyed.
export const DISCOVERY_LINES = {
  ocean: ['Liquid water confirmed. Tide charts look… familiar.', 'Plankton bloom the size of a continent.'],
  desert: ['Riverbeds, dry for a million years. Something lived here.', 'Dust storm hid a buried structure.'],
  ice: ['Cryo geysers venting on schedule. Clockwork ice.', 'Under the cap: a black ocean, warmer than it should be.'],
  volcanic: ['Lava flows still moving. The ground is young.', 'Ash plains hide magnetic anomalies.'],
  ringed: ['Rings made of shattered moons. Beautiful debris.', 'Shepherd moons keep the rings razor thin.'],
  swamp: ['Spore clouds drift for kilometres. Do not breathe them.', 'The swamp glows at night. Bioluminescence, probably.'],
  barren: ['Craters inside craters. Old bombardment.', 'Hollow readings: tunnels below the crust.'],
  crystal: ['The spires hum at 432 Hz. The whole field, in tune.', 'Crystal growth follows no geology we know.'],
  signal: ['A signal, repeating, patient. Not natural.', 'The echo answers half a second late. Something is listening.'],
  derelict: ['A ship, dead for centuries, hull intact. No crew.', 'Its log ends mid-sentence. The last word is a coordinate.'],
  artifact: ['First Light: an object older than its star. It is warm.', 'The artifact folds space when scanned. It noticed us.'],
};
