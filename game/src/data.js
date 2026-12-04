// Voidfarer — the galaxy itself: 12 named star systems, 36 visitable bodies,
// 12 missions, 4 ship upgrades and the travel events. All names, flavour and
// numbers are original. A body's `res` lists what can be mined there (units
// of yield); `kind` decides how it is drawn and what it can hold.
export const RESOURCE_NAMES = {
  he3: 'Helium-3', titanium: 'Titanium', xeno: 'Xenocrystal', ice: 'Water Ice', relic: 'Relic',
};
export const RESOURCE_COLORS = {
  he3: '#7fe7ff', titanium: '#c8ccd4', xeno: '#c07bff', ice: '#9fd8ff', relic: '#ffd76a',
};

// kind: 'ocean' | 'desert' | 'ice' | 'rocky' | 'gas' | 'volcanic' | 'verdant'
//       | 'asteroid' | 'anomaly' | 'derelict' | 'station' | 'relic'
export const SYSTEMS = [
  {
    id: 'hearthgate', name: 'Hearthgate', x: 180, y: 330, star: 'G2V Hearth', starColor: '#ffd76a',
    flavor: 'Home. The warm yellow star every surveyor launches from.',
    bodies: [
      { id: 'hearth', name: 'Hearth', kind: 'ocean', orbit: 190, size: 26, res: { ice: 6 }, yield: 8,
        flavor: 'Blue oceans, white cloud bands. Home, and the market that buys everything.' },
      { id: 'brine', name: 'Brine', kind: 'ice', orbit: 300, size: 15, res: { ice: 10, he3: 2 }, yield: 10,
        flavor: 'A frozen moon. Cracked ice plains hide helium-3 seeps.' },
      { id: 'cinder', name: 'Cinder', kind: 'volcanic', orbit: 420, size: 18, res: { titanium: 8 }, yield: 9,
        flavor: 'A scorched rock that rains glass. Titanium veins run under the lava flows.' },
      { id: 'hearthgate-station', name: 'Hearthgate Station', kind: 'station', orbit: 520, size: 20, res: {}, yield: 0,
        flavor: 'Home port. Fuel, repairs, upgrades, and the mission board where it all starts.' },
    ],
  },
  {
    id: 'veyl', name: 'Veyl Reach', x: 330, y: 170, star: 'K4V Veyl', starColor: '#ffb37a',
    flavor: 'An orange dwarf with a desert world and a weeping ice moon.',
    bodies: [
      { id: 'veyl-prime', name: 'Veyl Prime', kind: 'desert', orbit: 200, size: 24, res: { titanium: 8, ice: 2 }, yield: 10,
        flavor: 'Dune seas under a copper sky. Old survey beacons still blink in the sand.' },
      { id: 'veyls-tear', name: "Veyl's Tear", kind: 'ice', orbit: 320, size: 14, res: { ice: 12 }, yield: 11,
        flavor: 'A moon of pure glacier. Its meltwater is the cheapest ice in the Reach.' },
      { id: 'shards', name: 'The Shards', kind: 'asteroid', orbit: 440, size: 22, res: { titanium: 10, he3: 4 }, yield: 12,
        flavor: 'A shattered planet, still falling apart. Rich ore, bad temper.' },
    ],
  },
  {
    id: 'kharos', name: 'Kharos Deep', x: 520, y: 110, star: 'B8V Kharos', starColor: '#9fc4ff',
    flavor: 'A hot blue star. Something out here broadcasts on no known band.',
    bodies: [
      { id: 'kharos', name: 'Kharos', kind: 'gas', orbit: 210, size: 34, res: { he3: 14 }, yield: 14,
        flavor: 'A banded giant. Scoop helium-3 straight out of its storms.' },
      { id: 'kharos-minor', name: 'Kharos Minor', kind: 'rocky', orbit: 330, size: 15, res: { titanium: 6 }, yield: 7,
        flavor: 'A cratered rock in the giant’s shadow. Quiet, except for the signal.' },
      { id: 'quiet-signal', name: 'The Quiet Signal', kind: 'anomaly', orbit: 450, size: 16, res: {}, yield: 0,
        flavor: 'A repeating pulse, too regular for nature, too faint for a beacon. Scan it.' },
    ],
  },
  {
    id: 'sable', name: 'Sable March', x: 700, y: 190, star: 'M2V Sable', starColor: '#ff8a6a',
    flavor: 'A dim red star, a dark world, and the Anchorage that keeps the lights on.',
    bodies: [
      { id: 'sable', name: 'Sable', kind: 'desert', orbit: 200, size: 23, res: { titanium: 7, ice: 3 }, yield: 9,
        flavor: 'Rust-red dunes. Prospectors come for the ore and stay for the quiet.' },
      { id: 'umbra', name: 'Umbra', kind: 'rocky', orbit: 310, size: 16, res: { xeno: 3, titanium: 4 }, yield: 8,
        flavor: 'A world that never sees its sun. Xenocrystal glints in the dark.' },
      { id: 'sable-anchorage', name: 'Sable Anchorage', kind: 'station', orbit: 430, size: 20, res: {}, yield: 0,
        flavor: 'A refuelling ring run by ex-miners. Fuel, repairs, upgrades, work.' },
    ],
  },
  {
    id: 'tressa', name: 'Tressa Belt', x: 830, y: 350, star: 'G8V Tressa', starColor: '#ffe9a8',
    flavor: 'A belt of broken worlds and the Foundry that smelts them.',
    bodies: [
      { id: 'tressa-a', name: 'Tressa Alpha', kind: 'asteroid', orbit: 200, size: 20, res: { titanium: 12 }, yield: 13,
        flavor: 'The belt’s biggest rock, hollowed by a century of drills.' },
      { id: 'tressa-b', name: 'Tressa Beta', kind: 'asteroid', orbit: 310, size: 17, res: { he3: 6, titanium: 6 }, yield: 11,
        flavor: 'Spins fast, pays well. Mind the loose rubble.' },
      { id: 'tressa-foundry', name: 'Tressa Foundry', kind: 'station', orbit: 430, size: 20, res: {}, yield: 0,
        flavor: 'Smelters glow day and night. They pay top credit for titanium.' },
    ],
  },
  {
    id: 'ildris', name: 'Ildris', x: 760, y: 510, star: 'K1V Ildris', starColor: '#ffc98a',
    flavor: 'A green-blue world with a dead ship in high orbit.',
    bodies: [
      { id: 'ildris', name: 'Ildris', kind: 'verdant', orbit: 210, size: 27, res: { ice: 8, xeno: 2 }, yield: 10,
        flavor: 'Rainforests from pole to pole. Something alive down there sings at dusk.' },
      { id: 'ildris-ii', name: 'Ildris II', kind: 'ocean', orbit: 330, size: 21, res: { ice: 9 }, yield: 9,
        flavor: 'A shallow world-ocean. Its tides are strong enough to tow a ship.' },
      { id: 'meridian', name: 'SS Meridian', kind: 'derelict', orbit: 440, size: 15, res: { relic: 1 }, yield: 1,
        flavor: 'A survey ship, silent for forty years. Her log ends mid-sentence.' },
    ],
  },
  {
    id: 'nyx', name: 'Nyx Hollow', x: 560, y: 520, star: 'A0V Nyx', starColor: '#cfe4ff',
    flavor: 'A white star over a hollow dark. The Veil drifts here.',
    bodies: [
      { id: 'nyx', name: 'Nyx', kind: 'gas', orbit: 200, size: 32, res: { he3: 12 }, yield: 13,
        flavor: 'An ice giant with rings of frozen methane. Cold enough to crack steel.' },
      { id: 'nyx-veil', name: "Nyx's Veil", kind: 'anomaly', orbit: 320, size: 16, res: {}, yield: 0,
        flavor: 'A cloud that is not a cloud. It bends starlight into letters nobody can read.' },
      { id: 'hollow-rock', name: 'Hollow Rock', kind: 'rocky', orbit: 440, size: 14, res: { titanium: 5, xeno: 3 }, yield: 8,
        flavor: 'A hollowed asteroid, honeycombed with tunnels. Something nested here once.' },
    ],
  },
  {
    id: 'aurelia', name: 'Aurelia', x: 360, y: 480, star: 'F7V Aurelia', starColor: '#fff3c4',
    flavor: 'A bright star, a garden world, and the Ring that orbits it.',
    bodies: [
      { id: 'aurelia-prime', name: 'Aurelia Prime', kind: 'verdant', orbit: 210, size: 26, res: { ice: 6, xeno: 3 }, yield: 10,
        flavor: 'Meadows and rivers under two moons. The prettiest world in the survey.' },
      { id: 'aurelia-crown', name: "Aurelia's Crown", kind: 'gas', orbit: 330, size: 30, res: { he3: 10 }, yield: 12,
        flavor: 'A crowned giant, ringed in gold dust. Helium-3 by the hold-full.' },
      { id: 'aurelia-ring', name: 'Aurelia Ring', kind: 'station', orbit: 440, size: 20, res: {}, yield: 0,
        flavor: 'A garden station: hydroponics, workshops, and the best charts in the sector.' },
    ],
  },
  {
    id: 'kessik', name: 'Kessik Drift', x: 180, y: 540, star: 'M4V Kessik', starColor: '#ff9a7a',
    flavor: 'A red dwarf, a volcano world, and a field of tumbling iron.',
    bodies: [
      { id: 'kessik', name: 'Kessik', kind: 'volcanic', orbit: 200, size: 22, res: { titanium: 9 }, yield: 10,
        flavor: 'Lava rivers under a red sun. The ground itself is warm to the touch.' },
      { id: 'kessik-minor', name: 'Kessik Minor', kind: 'rocky', orbit: 310, size: 14, res: { xeno: 4 }, yield: 7,
        flavor: 'A shard of a dead moon. Xenocrystal grows here like frost.' },
      { id: 'iron-field', name: 'Iron Field', kind: 'asteroid', orbit: 430, size: 20, res: { titanium: 11, he3: 3 }, yield: 12,
        flavor: 'A slow river of iron. The drills never stop, and neither do the rocks.' },
    ],
  },
  {
    id: 'ostram', name: 'Ostram Verge', x: 120, y: 120, star: 'B5V Ostram', starColor: '#a8c8ff',
    flavor: 'The far blue edge. The Choir sings here, on a frequency no ear hears.',
    bodies: [
      { id: 'ostram', name: 'Ostram', kind: 'ice', orbit: 210, size: 24, res: { ice: 11, he3: 3 }, yield: 11,
        flavor: 'A glacier world. Under the ice, the ocean is warm and lit from below.' },
      { id: 'ostram-dune', name: 'Ostram Dune', kind: 'desert', orbit: 320, size: 17, res: { titanium: 6 }, yield: 8,
        flavor: 'Black sand dunes. The wind here carves stone into flutes.' },
      { id: 'choir', name: 'The Choir', kind: 'anomaly', orbit: 440, size: 16, res: {}, yield: 0,
        flavor: 'Seven tones, harmonised, from empty space. Scan it and hear it yourself.' },
    ],
  },
  {
    id: 'pallad', name: 'Pallad', x: 880, y: 90, star: 'G0V Pallad', starColor: '#ffe9a8',
    flavor: 'A bright star with a giant, two moons, and a monolith older than the survey.',
    bodies: [
      { id: 'pallad', name: 'Pallad', kind: 'gas', orbit: 210, size: 33, res: { he3: 12 }, yield: 13,
        flavor: 'A striped giant. Its storms have outlived every ship that named them.' },
      { id: 'pallad-a', name: 'Pallad A', kind: 'rocky', orbit: 320, size: 15, res: { titanium: 7, xeno: 2 }, yield: 9,
        flavor: 'A moon of pale stone. Its craters are arranged too neatly to be chance.' },
      { id: 'monolith', name: 'Pallad Monolith', kind: 'relic', orbit: 440, size: 16, res: { relic: 1 }, yield: 1,
        flavor: 'A black slab, ten kilometres tall, older than Hearthgate itself. It hums.' },
    ],
  },
  {
    id: 'farlight', name: 'The Farlight', x: 940, y: 540, star: 'O9V Farlight', starColor: '#bcd6ff',
    flavor: 'The last star on the charts. A beacon burns here, lit by no one alive.',
    bodies: [
      { id: 'farlight', name: 'Farlight', kind: 'gas', orbit: 210, size: 31, res: { he3: 13 }, yield: 13,
        flavor: 'A blue giant at the edge of everything. Its light takes years to reach home.' },
      { id: 'beacon', name: 'Farlight Beacon', kind: 'relic', orbit: 330, size: 15, res: { relic: 1 }, yield: 1,
        flavor: 'A beacon, still burning, built by hands that never came home. The last discovery.' },
      { id: 'farlight-ice', name: 'Farlight Ice', kind: 'ice', orbit: 440, size: 16, res: { ice: 10 }, yield: 10,
        flavor: 'The coldest world on the charts. Its ice remembers the first star.' },
    ],
  },
];

export function systemById(id) { return SYSTEMS.find((s) => s.id === id); }
export function bodyById(id) {
  for (const s of SYSTEMS) {
    const b = s.bodies.find((x) => x.id === id);
    if (b) return { system: s, body: b };
  }
  return null;
}
export function allBodies() {
  return SYSTEMS.flatMap((s) => s.bodies.map((b) => ({ system: s, body: b })));
}
export function totalBodies() { return allBodies().length; }

// ---- missions: id, title, blurb, reward, and what completes them ----
// kind: 'surveyN' | 'mine' | 'deliver' | 'scan' | 'rescue' | 'chartSystem' | 'surveyAll' | 'grand'
export const MISSIONS = [
  { id: 'm-first-light', title: 'First Light', kind: 'surveyN', n: 3, reward: 150,
    blurb: 'Scan any 3 bodies. The survey starts with a single ping.' },
  { id: 'm-ice-run', title: 'Ice Run', kind: 'deliver', res: 'ice', n: 6, station: 'hearthgate', reward: 200,
    blurb: 'Deliver 6 Water Ice to Hearthgate. The homeworld is thirsty.' },
  { id: 'm-helium', title: 'Helium Harvest', kind: 'mine', res: 'he3', n: 8, reward: 250,
    blurb: 'Mine 8 Helium-3 from any gas giant or ice moon.' },
  { id: 'm-titanium', title: 'Titanium Contract', kind: 'deliver', res: 'titanium', n: 10, station: 'tressa', reward: 300,
    blurb: 'Deliver 10 Titanium to the Tressa Foundry. They pay in full, on the spot.' },
  { id: 'm-quiet-signal', title: 'The Quiet Signal', kind: 'scan', body: 'quiet-signal', reward: 350,
    blurb: 'Scan the anomaly in Kharos Deep. Find out what is broadcasting.' },
  { id: 'm-rescue', title: 'Rescue at Ildris', kind: 'rescue', body: 'meridian', reward: 400,
    blurb: 'A pilot is stranded aboard the derelict SS Meridian. Reach Ildris and bring them home.' },
  { id: 'm-xeno', title: 'Xenocrystal Rush', kind: 'mine', res: 'xeno', n: 5, reward: 450,
    blurb: 'Mine 5 Xenocrystal. It only grows in the dark places.' },
  { id: 'm-chart-veyl', title: 'Chart Veyl Reach', kind: 'chartSystem', system: 'veyl', reward: 400,
    blurb: 'Survey every body in Veyl Reach. A complete chart is worth more than a quick look.' },
  { id: 'm-choir', title: 'The Choir', kind: 'scan', body: 'choir', reward: 500,
    blurb: 'Scan the Choir at Ostram Verge. Seven tones from empty space.' },
  { id: 'm-monolith', title: 'The Monolith', kind: 'relic', body: 'monolith', reward: 600,
    blurb: 'Scan the Pallad Monolith — and bring back what it is hiding.' },
  { id: 'm-cartographer', title: 'Cartographer', kind: 'surveyN', n: 20, reward: 500,
    blurb: 'Scan 20 bodies anywhere in the galaxy. The charts will carry your name.' },
  { id: 'm-grand', title: 'The Grand Survey', kind: 'grand', reward: 1000,
    blurb: 'Chart all 12 systems. Finish this, and the galaxy is yours. Completing it wins the game.' },
];

// ---- travel events: a jump can interrupt the voyage with a choice ----
export const TRAVEL_EVENTS = [
  { id: 'pirates', weight: 3, title: 'Pirate Ambush',
    text: 'A patched-together raider drops out of the dark and trains its guns on your cargo hold.',
    choices: [
      { label: 'Fight them off', hint: 'Shields help', effect: 'fight' },
      { label: 'Burn fuel to escape', hint: '-12 fuel', effect: 'flee' },
      { label: 'Pay them off', hint: '-80 credits', effect: 'pay' },
    ] },
  { id: 'flare', weight: 2, title: 'Solar Flare',
    text: 'The star flares without warning. Radiation sleets across your hull.',
    choices: [
      { label: 'Ride it out', hint: 'Shields absorb it', effect: 'ride' },
      { label: 'Dive behind a rock', hint: '-1 day', effect: 'hide' },
    ] },
  { id: 'derelict', weight: 2, title: 'Drifting Derelict',
    text: 'A dead freighter tumbles past, its cargo bay split open and glittering.',
    choices: [
      { label: 'Salvage it', hint: '+credits, +1 day', effect: 'salvage' },
      { label: 'Leave it drifting', hint: 'No risk', effect: 'leave' },
    ] },
  { id: 'trader', weight: 2, title: 'Wandering Trader',
    text: 'A trader hails you: “Fuel, friend? Cheap today, dear tomorrow.”',
    choices: [
      { label: 'Buy 30 fuel', hint: '-45 credits', effect: 'buyFuel' },
      { label: 'Wave them on', hint: 'Nothing lost', effect: 'leave' },
    ] },
  { id: 'anomaly-ping', weight: 2, title: 'Anomaly Ping',
    text: 'Your scanner catches a whisper from deep space — a signal with a pattern.',
    choices: [
      { label: 'Follow the ping', hint: '+1 discovery', effect: 'follow' },
      { label: 'Log it and move on', hint: '+50 score', effect: 'log' },
    ] },
  { id: 'shower', weight: 2, title: 'Micrometeorite Shower',
    text: 'A spray of fast rock peppers your flight path. No time to dodge them all.',
    choices: [
      { label: 'Push through', hint: 'Hull takes a hit', effect: 'push' },
      { label: 'Slow down and weave', hint: '-1 day', effect: 'weave' },
    ] },
];
