// Voidfarer v2 — the galaxy itself: 24 named star systems, 73 visitable
// bodies, 24 missions (including two multi-step chains), 6 ship upgrades,
// 12 travel-event kinds and a 3-faction reputation track. All names,
// flavour and numbers are original. A body's `res` lists what can be mined
// there (units of yield); `kind` decides how it is drawn and what it can hold.
export const RESOURCE_NAMES = {
  he3: 'Helium-3', titanium: 'Titanium', xeno: 'Xenocrystal', ice: 'Water Ice',
  relic: 'Relic', dark: 'Dark Matter', alloy: 'Alien Alloy',
};
export const RESOURCE_COLORS = {
  he3: '#7fe7ff', titanium: '#c8ccd4', xeno: '#c07bff', ice: '#9fd8ff',
  relic: '#ffd76a', dark: '#b06cff', alloy: '#8affc1',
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
  // ---- v2: twelve new systems, doubling the map ----
  {
    id: 'velkarn', name: 'Velkarn Deep', x: 60, y: 440, star: 'M5V Velkarn', starColor: '#ff9a7a',
    flavor: 'A red dwarf in the deep dark. The Vex whisper here, and something answers.',
    bodies: [
      { id: 'velkarn-prime', name: 'Velkarn Prime', kind: 'rocky', orbit: 200, size: 22, res: { titanium: 8, alloy: 3 }, yield: 11,
        flavor: 'A rusted world of split stone. Alien alloy veins run through its canyons.' },
      { id: 'vex-heart', name: 'The Vex Heart', kind: 'relic', orbit: 330, size: 16, res: { relic: 1 }, yield: 1,
        flavor: 'A black heart of old machinery, beating once a century. It is listening.' },
      { id: 'velkarn-wreck', name: 'Wreck of the Halcyon', kind: 'derelict', orbit: 440, size: 15, res: { relic: 1 }, yield: 1,
        flavor: 'The Halcyon went silent mid-survey. Her crew is still aboard, waiting.' },
    ],
  },
  {
    id: 'solmar', name: 'Solmar', x: 250, y: 55, star: 'G5V Solmar', starColor: '#ffe9a8',
    flavor: 'A warm star with a lantern moon and a belt that pays for itself.',
    bodies: [
      { id: 'solmar-prime', name: 'Solmar Prime', kind: 'verdant', orbit: 210, size: 26, res: { ice: 6, xeno: 2 }, yield: 10,
        flavor: 'Terraced green valleys under a gentle sun. The surveyors call it the second garden.' },
      { id: 'solmar-lantern', name: "Solmar's Lantern", kind: 'ice', orbit: 320, size: 14, res: { ice: 12 }, yield: 11,
        flavor: 'A bright ice moon that catches the star like a lantern in the dark.' },
      { id: 'lantern-belt', name: 'The Lantern Belt', kind: 'asteroid', orbit: 430, size: 20, res: { titanium: 9, alloy: 4 }, yield: 12,
        flavor: 'A slow belt of nickel-iron and strange green metal. The drills sing here.' },
    ],
  },
  {
    id: 'thessa', name: 'Thessa Rise', x: 640, y: 55, star: 'K2V Thessa', starColor: '#ffc98a',
    flavor: 'A rising star over a desert that hides dark matter in its dunes.',
    bodies: [
      { id: 'thessa-prime', name: 'Thessa Prime', kind: 'desert', orbit: 200, size: 24, res: { titanium: 6, dark: 4 }, yield: 10,
        flavor: 'Black dunes under a pale sun. The sand itself is faintly warm to the touch.' },
      { id: 'thessa-minor', name: 'Thessa Minor', kind: 'rocky', orbit: 310, size: 15, res: { alloy: 5, titanium: 4 }, yield: 8,
        flavor: 'A cracked moon of pale alloy. Something mined it once, long ago.' },
      { id: 'thessa-veil', name: "Thessa's Veil", kind: 'anomaly', orbit: 430, size: 16, res: {}, yield: 0,
        flavor: 'A veil of light that hangs over the desert and never moves. Scan it.' },
    ],
  },
  {
    id: 'quarrel', name: 'Quarrel Gate', x: 960, y: 200, star: 'B7V Quarrel', starColor: '#a8c8ff',
    flavor: 'A blue gate at the edge of the map. The gate itself is the mystery.',
    bodies: [
      { id: 'quarrel-prime', name: 'Quarrel Prime', kind: 'gas', orbit: 210, size: 33, res: { he3: 11, dark: 4 }, yield: 13,
        flavor: 'A storm giant with a dark heart. Its clouds hide more than weather.' },
      { id: 'quarrel-rock', name: 'Quarrel Rock', kind: 'rocky', orbit: 320, size: 15, res: { titanium: 7, alloy: 3 }, yield: 9,
        flavor: 'A lone rock at the gate. Old docking clamps rust on its far side.' },
      { id: 'quarrel-gate', name: 'The Quarrel Gate', kind: 'anomaly', orbit: 440, size: 16, res: {}, yield: 0,
        flavor: 'A ring of bent starlight, wide as a moon. Nothing has ever passed through it.' },
    ],
  },
  {
    id: 'dusk', name: 'Duskmere', x: 60, y: 230, star: 'M3V Duskmere', starColor: '#ff8a6a',
    flavor: 'A dim red star over a dusk ocean. The Vex whisper starts here.',
    bodies: [
      { id: 'dusk-prime', name: 'Duskmere', kind: 'ocean', orbit: 200, size: 25, res: { ice: 8 }, yield: 9,
        flavor: 'An ocean that never sees noon. Its waves glow faintly at dusk.' },
      { id: 'vex-whisper', name: 'The Vex Whisper', kind: 'anomaly', orbit: 320, size: 16, res: {}, yield: 0,
        flavor: 'A whisper on the survey band, in a voice that sounds almost human.' },
      { id: 'dusk-field', name: 'Dusk Field', kind: 'asteroid', orbit: 430, size: 19, res: { titanium: 10, he3: 3 }, yield: 12,
        flavor: 'A dark field of tumbling rock. The ore here is easy; the dark is not.' },
    ],
  },
  {
    id: 'halcyon', name: 'Halcyon Reach', x: 430, y: 300, star: 'F5V Halcyon', starColor: '#fff3c4',
    flavor: 'A bright star at the middle of the map, and the Ring that anchors it.',
    bodies: [
      { id: 'halcyon-prime', name: 'Halcyon Prime', kind: 'verdant', orbit: 210, size: 26, res: { ice: 6, xeno: 3 }, yield: 10,
        flavor: 'Meadows and rivers under a high white sun. A second home, if the survey allows.' },
      { id: 'halcyon-ring', name: 'Halcyon Ring', kind: 'station', orbit: 330, size: 20, res: {}, yield: 0,
        flavor: 'A ring station at the crossroads of the galaxy. Fuel, repairs, upgrades, work.' },
      { id: 'halcyon-minor', name: 'Halcyon Minor', kind: 'ice', orbit: 440, size: 15, res: { ice: 9, dark: 3 }, yield: 11,
        flavor: 'A cold moon with dark seams. Its ice burns blue in the dark.' },
    ],
  },
  {
    id: 'bracken', name: 'Bracken Verge', x: 620, y: 360, star: 'K6V Bracken', starColor: '#ffb37a',
    flavor: 'A tired orange star over a volcano world and the Vex echo.',
    bodies: [
      { id: 'bracken-prime', name: 'Bracken Prime', kind: 'volcanic', orbit: 200, size: 22, res: { titanium: 9, alloy: 2 }, yield: 10,
        flavor: 'Lava rivers under an orange sky. The ground hums when the echo sounds.' },
      { id: 'vex-echo', name: 'The Vex Echo', kind: 'anomaly', orbit: 320, size: 16, res: {}, yield: 0,
        flavor: 'An echo of the whisper, louder and closer. It knows your ship’s name.' },
      { id: 'bracken-belt', name: 'Bracken Belt', kind: 'asteroid', orbit: 430, size: 20, res: { titanium: 11, alloy: 4 }, yield: 12,
        flavor: 'A belt of broken worlds, rich in ore and in old, broken things.' },
    ],
  },
  {
    id: 'lowtide', name: 'Lowtide', x: 300, y: 590, star: 'M6V Lowtide', starColor: '#ff9a7a',
    flavor: 'A red dwarf at the bottom of the charts, where the tide never comes back in.',
    bodies: [
      { id: 'lowtide-prime', name: 'Lowtide', kind: 'ice', orbit: 210, size: 24, res: { ice: 12, he3: 2 }, yield: 11,
        flavor: 'A glacier world. The ice here is old enough to remember the first star.' },
      { id: 'lowtide-moon', name: 'Lowtide Moon', kind: 'rocky', orbit: 320, size: 15, res: { xeno: 4, alloy: 2 }, yield: 7,
        flavor: 'A small moon where xenocrystal grows like frost on the dark side.' },
      { id: 'lowtide-deep', name: 'Lowtide Deep', kind: 'ocean', orbit: 440, size: 22, res: { ice: 8, dark: 3 }, yield: 10,
        flavor: 'A deep ocean under black ice. Something down there makes the dark matter.' },
    ],
  },
  {
    id: 'ember', name: 'Ember Hollow', x: 700, y: 430, star: 'M1V Ember', starColor: '#ff8a6a',
    flavor: 'A red star over a hollow dark. The Ember Choir sings here, low and slow.',
    bodies: [
      { id: 'ember-prime', name: 'Ember Prime', kind: 'volcanic', orbit: 200, size: 23, res: { titanium: 6, dark: 4 }, yield: 10,
        flavor: 'A volcano world gone quiet. Its lava tubes run with dark, cold light.' },
      { id: 'ember-ash', name: 'Ember Ash', kind: 'desert', orbit: 310, size: 17, res: { titanium: 6, alloy: 3 }, yield: 8,
        flavor: 'Grey ash dunes. The wind sifts alloy out of the ash like gold from a pan.' },
      { id: 'ember-choir', name: 'The Ember Choir', kind: 'anomaly', orbit: 430, size: 16, res: {}, yield: 0,
        flavor: 'A low chord from the hollow dark, three notes that never resolve.' },
    ],
  },
  {
    id: 'rook', name: "Rook's Perch", x: 850, y: 260, star: 'G3V Rook', starColor: '#ffe9a8',
    flavor: 'A bright star with a perch above the belt and a cache below it.',
    bodies: [
      { id: 'rook-prime', name: "Rook's Perch", kind: 'rocky', orbit: 210, size: 23, res: { titanium: 8, alloy: 4 }, yield: 10,
        flavor: 'A high rock with a view of the whole belt. Prospectors perch here and watch.' },
      { id: 'rook-gas', name: 'Rook Gas', kind: 'gas', orbit: 320, size: 30, res: { he3: 9, dark: 3 }, yield: 12,
        flavor: 'A pale giant with dark bands. Its storms carry more than helium.' },
      { id: 'rook-cache', name: "The Rook's Cache", kind: 'derelict', orbit: 440, size: 15, res: { relic: 1 }, yield: 1,
        flavor: 'A smuggler’s cache ship, sealed tight and drifting. Her manifest is a riddle.' },
    ],
  },
  {
    id: 'galen', name: "Galen's Rest", x: 420, y: 580, star: 'K3V Galen', starColor: '#ffc98a',
    flavor: 'A quiet star where the survey’s first captain is buried — in orbit.',
    bodies: [
      { id: 'galen-prime', name: "Galen's Rest", kind: 'verdant', orbit: 210, size: 26, res: { ice: 7, xeno: 3 }, yield: 10,
        flavor: 'A garden world kept wild by decree. Captain Galen’s memorial stands in its hills.' },
      { id: 'galen-throne', name: 'The Silent Throne', kind: 'relic', orbit: 330, size: 16, res: { relic: 1 }, yield: 1,
        flavor: 'A throne of black stone in high orbit, built for a king who never came.' },
      { id: 'galen-ice', name: "Galen's Ice", kind: 'ice', orbit: 440, size: 15, res: { ice: 10 }, yield: 10,
        flavor: 'A bright ice moon. The survey’s first flag still flies on its far side.' },
    ],
  },
  {
    id: 'ostara', name: 'Ostara Drift', x: 700, y: 590, star: 'F8V Ostara', starColor: '#fff3c4',
    flavor: 'A bright star at the far south, and the last station before the edge.',
    bodies: [
      { id: 'ostara-prime', name: 'Ostara Prime', kind: 'ocean', orbit: 210, size: 25, res: { ice: 8, he3: 2 }, yield: 9,
        flavor: 'A warm ocean world. Its tides are gentle, its sunsets endless.' },
      { id: 'ostara-station', name: 'Ostara Station', kind: 'station', orbit: 330, size: 20, res: {}, yield: 0,
        flavor: 'The last station before the edge. Fuel, repairs, upgrades, work — and a view.' },
      { id: 'ostara-minor', name: 'Ostara Minor', kind: 'asteroid', orbit: 440, size: 19, res: { alloy: 6, titanium: 5 }, yield: 11,
        flavor: 'A rich rock of green alloy. The miners out here never want for work.' },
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

// ---- factions: standing grows with completed missions, and standing pays ----
// survey: The Survey Office — chart and scan jobs. Standing 3+: scans 25% faster.
// miners: The Free Miners — mine and deliver jobs. Standing 3+: fuel 1 cr a unit.
// choir:  The Choir Keepers — anomaly and relic jobs. Standing 3+: relic/anomaly
//         scans pay +250 score.
export const FACTIONS = [
  { id: 'survey', name: 'The Survey Office', blurb: 'Chart the galaxy, one system at a time.',
    perk: 'Standing 3+: scans 25% faster.' },
  { id: 'miners', name: 'The Free Miners', blurb: 'Dig it out, haul it in, get paid.',
    perk: 'Standing 3+: fuel costs 1 credit a unit.' },
  { id: 'choir', name: 'The Choir Keepers', blurb: 'Listen to what the dark is saying.',
    perk: 'Standing 3+: relic and anomaly scans pay +250 score.' },
];
export function factionById(id) { return FACTIONS.find((f) => f.id === id); }

// ---- missions: id, title, blurb, reward, faction, and what completes them ----
// kind: 'surveyN' | 'mine' | 'deliver' | 'scan' | 'rescue' | 'chartSystem' | 'surveyAll' | 'grand'
// `requires` names a mission that must be done first (a chain step).
// `needsStanding` names a faction standing (e.g. { choir: 2 }) the captain
// must hold before the board offers the job.
export const MISSIONS = [
  { id: 'm-first-light', title: 'First Light', kind: 'surveyN', n: 3, reward: 150, faction: 'survey',
    blurb: 'Scan any 3 bodies. The survey starts with a single ping.' },
  { id: 'm-ice-run', title: 'Ice Run', kind: 'deliver', res: 'ice', n: 6, station: 'hearthgate', reward: 200, faction: 'miners',
    blurb: 'Deliver 6 Water Ice to Hearthgate. The homeworld is thirsty.' },
  { id: 'm-helium', title: 'Helium Harvest', kind: 'mine', res: 'he3', n: 8, reward: 250, faction: 'miners',
    blurb: 'Mine 8 Helium-3 from any gas giant or ice moon.' },
  { id: 'm-titanium', title: 'Titanium Contract', kind: 'deliver', res: 'titanium', n: 10, station: 'tressa', reward: 300, faction: 'miners',
    blurb: 'Deliver 10 Titanium to the Tressa Foundry. They pay in full, on the spot.' },
  { id: 'm-quiet-signal', title: 'The Quiet Signal', kind: 'scan', body: 'quiet-signal', reward: 350, faction: 'choir',
    blurb: 'Scan the anomaly in Kharos Deep. Find out what is broadcasting.' },
  { id: 'm-rescue', title: 'Rescue at Ildris', kind: 'rescue', body: 'meridian', reward: 400, faction: 'survey',
    blurb: 'A pilot is stranded aboard the derelict SS Meridian. Reach Ildris and bring them home.' },
  { id: 'm-xeno', title: 'Xenocrystal Rush', kind: 'mine', res: 'xeno', n: 5, reward: 450, faction: 'miners',
    blurb: 'Mine 5 Xenocrystal. It only grows in the dark places.' },
  { id: 'm-chart-veyl', title: 'Chart Veyl Reach', kind: 'chartSystem', system: 'veyl', reward: 400, faction: 'survey',
    blurb: 'Survey every body in Veyl Reach. A complete chart is worth more than a quick look.' },
  { id: 'm-choir', title: 'The Choir', kind: 'scan', body: 'choir', reward: 500, faction: 'choir',
    blurb: 'Scan the Choir at Ostram Verge. Seven tones from empty space.' },
  { id: 'm-monolith', title: 'The Monolith', kind: 'relic', body: 'monolith', reward: 600, faction: 'choir',
    blurb: 'Scan the Pallad Monolith — and bring back what it is hiding.' },
  { id: 'm-cartographer', title: 'Cartographer', kind: 'surveyN', n: 20, reward: 500, faction: 'survey',
    blurb: 'Scan 20 bodies anywhere in the galaxy. The charts will carry your name.' },
  { id: 'm-grand', title: 'The Grand Survey', kind: 'grand', reward: 1000, faction: 'survey',
    blurb: 'Chart all 24 systems. Finish this, and the galaxy is yours. Completing it wins the game.' },
  // ---- v2: twelve more missions, including two chains ----
  { id: 'm-vex-1', title: 'Whispers in the Dark', kind: 'scan', body: 'vex-whisper', reward: 400, faction: 'choir',
    blurb: 'Scan the Vex Whisper in Duskmere. Chain 1 of 3: the Vex Protocol.' },
  { id: 'm-vex-2', title: 'Echoes of the Vex', kind: 'scan', body: 'vex-echo', reward: 500, faction: 'choir',
    requires: 'm-vex-1',
    blurb: 'Scan the Vex Echo in Bracken Verge. Chain 2 of 3: it knows your ship’s name.' },
  { id: 'm-vex-3', title: 'The Vex Answer', kind: 'scan', body: 'vex-heart', reward: 800, faction: 'choir',
    requires: 'm-vex-2', needsStanding: { choir: 2 },
    blurb: 'Scan the Vex Heart in Velkarn Deep. Chain 3 of 3: find out what is listening.' },
  { id: 'm-haul-1', title: 'Ice for the Foundry', kind: 'deliver', res: 'ice', n: 8, station: 'tressa', reward: 350, faction: 'miners',
    blurb: 'Deliver 8 Water Ice to the Tressa Foundry. Chain 1 of 2: the Long Haul.' },
  { id: 'm-haul-2', title: 'Alloy for the Ring', kind: 'deliver', res: 'alloy', n: 6, station: 'aurelia', reward: 600, faction: 'miners',
    requires: 'm-haul-1',
    blurb: 'Deliver 6 Alien Alloy to the Aurelia Ring. Chain 2 of 2: the Foundry keeps its word.' },
  { id: 'm-dark', title: 'Dark Harvest', kind: 'mine', res: 'dark', n: 4, reward: 450, faction: 'miners',
    blurb: 'Mine 4 Dark Matter. It hides in the dark seams of the far systems.' },
  { id: 'm-alloy', title: 'Alloy Rush', kind: 'mine', res: 'alloy', n: 6, reward: 450, faction: 'miners',
    blurb: 'Mine 6 Alien Alloy. Green metal, strange and strong, worth a fortune.' },
  { id: 'm-chart-halcyon', title: 'Chart Halcyon Reach', kind: 'chartSystem', system: 'halcyon', reward: 400, faction: 'survey',
    blurb: 'Survey every body in Halcyon Reach, the crossroads of the galaxy.' },
  { id: 'm-chart-ostara', title: 'Chart Ostara Drift', kind: 'chartSystem', system: 'ostara', reward: 400, faction: 'survey',
    blurb: 'Survey every body in Ostara Drift, the last station before the edge.' },
  { id: 'm-survey-40', title: 'Master Cartographer', kind: 'surveyN', n: 40, reward: 600, faction: 'survey',
    blurb: 'Scan 40 bodies anywhere in the galaxy. Only the greats reach this far.' },
  { id: 'm-rescue-velkarn', title: 'Rescue at Velkarn', kind: 'rescue', body: 'velkarn-wreck', reward: 500, faction: 'survey',
    blurb: 'A crew is stranded aboard the wreck of the Halcyon in Velkarn Deep. Bring them home.' },
  { id: 'm-throne', title: 'The Silent Throne', kind: 'relic', body: 'galen-throne', reward: 700, faction: 'choir',
    blurb: 'Scan the Silent Throne at Galen’s Rest — a throne built for a king who never came.' },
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
  // ---- v2: six more kinds of trouble (and luck) on the road ----
  { id: 'stowaway', weight: 2, title: 'Stowaway',
    text: 'A stowaway crawls out of the cargo bay, hungry and scared: a runaway miner fleeing a bad contract.',
    choices: [
      { label: 'Give them a berth', hint: 'Free Miners +1 standing', effect: 'harbour' },
      { label: 'Report them at the next port', hint: '+80 credits, Survey +1', effect: 'report' },
      { label: 'Set them adrift', hint: 'Nothing gained', effect: 'leave' },
    ] },
  { id: 'derelict-ai', weight: 2, title: 'Derelict Intelligence',
    text: 'A dead ship’s computer wakes as you pass: “CREW GONE. CARGO INTACT. WILL YOU TRADE, CAPTAIN?”',
    choices: [
      { label: 'Wake the AI and listen', hint: '+1 discovery', effect: 'wake' },
      { label: 'Strip its memory core', hint: '+120 credits', effect: 'core' },
      { label: 'Leave it sleeping', hint: 'No risk', effect: 'leave' },
    ] },
  { id: 'black-market', weight: 2, title: 'Black-Market Trader',
    text: 'A trader with no transponder hails you: “No questions, captain. Dark matter. Alien alloy. Cash.”',
    choices: [
      { label: 'Buy 3 Dark Matter', hint: '-150 credits', effect: 'buyDark' },
      { label: 'Buy 3 Alien Alloy', hint: '-120 credits', effect: 'buyAlloy' },
      { label: 'Walk away', hint: 'Nothing lost', effect: 'leave' },
    ] },
  { id: 'wormhole', weight: 2, title: 'Wormhole',
    text: 'Space folds in front of you: a wormhole, uncharted, humming, wide enough for the Kestrel.',
    choices: [
      { label: 'Ride it', hint: 'Free jump somewhere far', effect: 'rideHole' },
      { label: 'Steer clear', hint: 'Stay the course', effect: 'leave' },
    ] },
  { id: 'distress', weight: 2, title: 'Distress Beacon',
    text: 'A distress beacon pulses from a drifting lifepod: one survivor, low on air, out of time.',
    choices: [
      { label: 'Answer the beacon', hint: '-10 fuel, +150 credits, Survey +1', effect: 'answer' },
      { label: 'Ignore it', hint: 'Nothing gained', effect: 'leave' },
    ] },
  { id: 'comet', weight: 2, title: 'Comet',
    text: 'A bright comet crosses your path, its tail glittering with frozen water and dust.',
    choices: [
      { label: 'Harvest the coma', hint: '+3 Water Ice', effect: 'harvest' },
      { label: 'Ride its tail', hint: '+40 score', effect: 'rideTail' },
      { label: 'Let it pass', hint: 'Nothing gained', effect: 'leave' },
    ] },
];
