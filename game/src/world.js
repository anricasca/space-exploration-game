// Voidfarer v2 — the simulation: one pure state machine. No DOM here, so the
// same file runs in the browser and in a Node test. The world advances in
// fixed 1/60 s steps; travel, scanning, mining, trade, missions, events,
// pirates, ranks and faction standing all live here. Rendering only reads `state`.
import {
  BOLT_COOLDOWN, BOLT_SPEED, CARGO_MAX, CARGO_PER_LEVEL, DAYS_PER_100,
  EVENT_CHANCE, FUEL_MAX, FUEL_PER_100, FUEL_PRICE, HULL_MAX, HULL_PER_LEVEL,
  MINE_RANGE, MINE_TIME, PIRATE_BOUNTY, PIRATE_HULL_HIT, PRICES, RANK_AT,
  RANKS, SCORE, SCAN_BASE_RANGE, SCAN_RANGE_PER_LEVEL, SCAN_TIME, SHIP, UPGRADES,
} from './config.js';
import {
  FACTIONS, MISSIONS, RESOURCE_NAMES, SYSTEMS, TRAVEL_EVENTS, bodyById,
  factionById, systemById, totalBodies,
} from './data.js';

export const SCREENS = ['title', 'map', 'system', 'station', 'over', 'win'];

function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
function dist(ax, ay, bx, by) { return Math.hypot(ax - bx, ay - by); }

export function createWorld(rng) {
  const world = {
    rng,
    state: null,
    // Runtime-only (never in the save): pirates, bolts, rocks, orbit angles.
    pirates: [],
    bolts: [],
    rocks: [],
    pirateTimer: 0,
    fireCooldown: 0,
    strandedTimer: 0,
  };

  function freshState() {
    const systems = {};
    for (const s of SYSTEMS) {
      systems[s.id] = {
        visited: false,
        bodies: Object.fromEntries(s.bodies.map((b, i) => [b.id, {
          scanned: false, remaining: b.yield, angle: (i * 2.1 + 0.7) % (Math.PI * 2),
        }])),
      };
    }
    return {
      screen: 'title',
      day: 1,
      credits: 150,
      fuel: FUEL_MAX,
      hull: HULL_MAX,
      hullMax: HULL_MAX,
      cargo: { he3: 0, titanium: 0, xeno: 0, ice: 0, relic: 0, dark: 0, alloy: 0 },
      cargoMax: CARGO_MAX,
      upgrades: { engine: 1, shields: 1, cargo: 1, scanner: 1, mining: 1, hull: 1 },
      rep: { survey: 0, miners: 0, choir: 0 },
      systemId: 'hearthgate',
      ship: { x: 560, y: 0, vx: 0, vy: 0, angle: -Math.PI / 2 },
      systems,
      discoveries: 0,
      systemsCharted: 0,
      score: 0,
      missions: Object.fromEntries(MISSIONS.map((m) => [m.id, 'available'])),
      mined: { he3: 0, titanium: 0, xeno: 0, ice: 0, relic: 0, dark: 0, alloy: 0 },
      log: [],
      message: 'Welcome aboard the Kestrel, Captain.',
      scan: null,      // { bodyId, progress }
      mine: null,      // { bodyId, progress }
      event: null,     // travel event awaiting a choice
      pendingTravel: null,
      selectedSystem: 'veyl',
      hoverSystem: null,
      dockedStation: null,
      kills: 0,
      gameOverReason: '',
      best: 0,
    };
  }

  function log(text) {
    const s = world.state;
    s.log.unshift({ day: s.day, text });
    if (s.log.length > 120) s.log.length = 120;
  }

  function say(text) { world.state.message = text; }

  function cargoUsed() {
    const c = world.state.cargo;
    return c.he3 + c.titanium + c.xeno + c.ice + c.relic + c.dark + c.alloy;
  }

  // Free Miners standing 3+ halves the fuel price at every station.
  function fuelPrice() {
    return world.state.rep.miners >= 3 ? 1 : FUEL_PRICE;
  }

  // Survey Office standing 3+ makes scans 25% faster.
  function scanRate() {
    const s = world.state;
    const base = 1 + 0.5 * (s.upgrades.scanner - 1);
    return s.rep.survey >= 3 ? base * 1.25 : base;
  }

  // Mining Rig levels mine faster; Mk III pulls a second unit per cycle.
  function mineRate() {
    return 1 + 0.5 * (world.state.upgrades.mining - 1);
  }

  function fuelCost(fromId, toId) {
    const a = systemById(fromId), b = systemById(toId);
    const d = dist(a.x, a.y, b.x, b.y);
    const engine = world.state.upgrades.engine;
    return Math.ceil((d / 100) * FUEL_PER_100 * (engine === 3 ? 0.6 : engine === 2 ? 0.8 : 1));
  }

  function travelDays(fromId, toId) {
    const a = systemById(fromId), b = systemById(toId);
    return (dist(a.x, a.y, b.x, b.y) / 100) * DAYS_PER_100;
  }

  function scanRange() {
    return SCAN_BASE_RANGE + SCAN_RANGE_PER_LEVEL * (world.state.upgrades.scanner - 1);
  }

  function bodyPos(bodyId) {
    const found = bodyById(bodyId);
    if (!found) return null;
    const st = world.state.systems[found.system.id].bodies[bodyId];
    const angle = st.angle + world.state.day * 0.02 * (found.body.orbit < 300 ? 1 : 0.6);
    return {
      x: Math.cos(angle) * found.body.orbit,
      y: Math.sin(angle) * found.body.orbit,
      body: found.body, system: found.system,
    };
  }

  function nearestBody(maxDist) {
    const s = world.state;
    let best = null, bestD = maxDist;
    for (const b of systemById(s.systemId).bodies) {
      const p = bodyPos(b.id);
      const d = dist(s.ship.x, s.ship.y, p.x, p.y) - b.size;
      if (d < bestD) { bestD = d; best = { body: b, pos: p, d }; }
    }
    return best;
  }

  function rankIndex() {
    let r = 0;
    for (let i = 0; i < RANK_AT.length; i += 1) if (world.state.discoveries >= RANK_AT[i]) r = i;
    return r;
  }

  function checkRank() {
    const s = world.state;
    const r = rankIndex();
    if (r > (s.rankShown ?? 0)) {
      s.rankShown = r;
      log(`Promotion: you are now ${RANKS[r]} of the survey.`);
      say(`Promoted to ${RANKS[r]}!`);
    }
  }

  function isSystemCharted(systemId) {
    return systemById(systemId).bodies.every((b) => world.state.systems[systemId].bodies[b.id].scanned);
  }

  function missionById(id) { return MISSIONS.find((m) => m.id === id); }

  // A mission pays out: faction standing +1, and a 25% bonus once that
  // faction's standing reaches 3. One helper for every completion path.
  function completeMission(m) {
    const s = world.state;
    if (s.missions[m.id] === 'done') return false;
    s.missions[m.id] = 'done';
    let reward = m.reward;
    if (m.faction) {
      s.rep[m.faction] = (s.rep[m.faction] || 0) + 1;
      if (s.rep[m.faction] >= 3) {
        reward += Math.round(m.reward * 0.25);
        log(`${factionById(m.faction).name} standing ${s.rep[m.faction]} — trusted client bonus +25%.`);
      }
      log(`${factionById(m.faction).name} standing is now ${s.rep[m.faction]}.`);
    }
    s.credits += reward;
    s.score += SCORE.mission;
    log(`Mission complete: ${m.title} (+${reward} credits).`);
    say(`Mission complete: ${m.title}! +${reward} credits.`);
    return true;
  }

  function checkMissions() {
    const s = world.state;
    for (const m of MISSIONS) {
      if (s.missions[m.id] !== 'active') continue;
      let done = false;
      if (m.kind === 'surveyN') done = s.discoveries >= m.n;
      else if (m.kind === 'mine') done = s.mined[m.res] >= m.n;
      else if (m.kind === 'scan' || m.kind === 'rescue' || m.kind === 'relic') {
        done = s.systems[bodyById(m.body).system.id].bodies[m.body].scanned;
      } else if (m.kind === 'chartSystem') done = isSystemCharted(m.system);
      else if (m.kind === 'grand') done = SYSTEMS.every((sys) => isSystemCharted(sys.id));
      if (done) {
        completeMission(m);
        if (m.kind === 'grand') winGame();
      }
    }
  }

  function winGame() {
    const s = world.state;
    s.screen = 'win';
    s.score += s.credits;
    log('The Grand Survey is complete. All 24 systems charted.');
    say('The Grand Survey is complete!');
  }

  function loseGame(reason) {
    const s = world.state;
    if (s.screen === 'over' || s.screen === 'win') return;
    s.screen = 'over';
    s.gameOverReason = reason;
    s.score += s.credits;
    log(`Ship lost: ${reason}`);
  }

  function applyDamage(amount, cause) {
    const s = world.state;
    const shields = s.upgrades.shields;
    const absorbed = shields === 3 ? 0.6 : shields === 2 ? 0.35 : 0.1;
    const taken = Math.max(1, Math.round(amount * (1 - absorbed)));
    s.hull -= taken;
    say(`${cause}: hull -${taken}.`);
    if (s.hull <= 0) {
      s.hull = 0;
      loseGame(`${cause} — the Kestrel broke apart.`);
    }
    return taken;
  }

  // ---- lifecycle ----

  function reset() {
    world.state = freshState();
    world.state.rankShown = 0;
    world.pirates = [];
    world.bolts = [];
    world.rocks = [];
    world.pirateTimer = 8;
    world.fireCooldown = 0;
    world.strandedTimer = 0;
    log('Day 1 — The Kestrel leaves Hearthgate Station. The galaxy is waiting.');
  }

  function startGame() {
    reset();
    world.state.screen = 'map';
    say('Pick a system on the star map. Click it, then Jump.');
  }

  // ---- star map / travel ----

  function selectSystem(id) {
    world.state.selectedSystem = id;
    const cost = fuelCost(world.state.systemId, id);
    say(`${systemById(id).name}: jump costs ${cost} fuel, ${travelDays(world.state.systemId, id).toFixed(1)} days.`);
  }

  function travel(toId) {
    const s = world.state;
    if (s.screen !== 'map' || s.event) return false;
    if (toId === s.systemId) { say('You are already here.'); return false; }
    const cost = fuelCost(s.systemId, toId);
    if (s.fuel < cost) {
      say(`Not enough fuel: the jump needs ${cost}, you have ${Math.floor(s.fuel)}. Refuel at a station.`);
      return false;
    }
    s.fuel -= cost;
    s.day += travelDays(s.systemId, toId);
    s.pendingTravel = toId;
    if (rng.chance(EVENT_CHANCE)) {
      const pool = [];
      for (const e of TRAVEL_EVENTS) for (let i = 0; i < e.weight; i += 1) pool.push(e);
      s.event = rng.pick(pool);
      say(`${s.event.title} — choose what to do.`);
      return true;
    }
    arrive(toId);
    return true;
  }

  function resolveEvent(choiceIndex) {
    const s = world.state;
    const ev = s.event;
    if (!ev) return;
    const choice = ev.choices[choiceIndex];
    if (!choice) return;
    let toId = s.pendingTravel;
    const apply = {
      fight() {
        // Shields decide it; a weak ship takes a beating but usually wins.
        if (rng.chance(0.35 + 0.2 * s.upgrades.shields)) {
          s.credits += 40;
          log('Pirates driven off — salvaged 40 credits from their wreck.');
          say('Pirates driven off! Salvaged 40 credits.');
        } else {
          applyDamage(14, 'Pirate guns');
          s.credits = Math.max(0, s.credits - 40);
          log('The pirates raked the Kestrel and took 40 credits before fleeing.');
          say('The pirates hit hard and took 40 credits.');
        }
      },
      flee() { s.fuel = Math.max(0, s.fuel - 12); log('Burned 12 fuel outrunning the raider.'); say('Escaped — 12 fuel burned.'); },
      pay() {
        if (s.credits >= 80) { s.credits -= 80; log('Paid the pirates 80 credits to be left alone.'); say('Paid off the pirates: -80 credits.'); }
        else { applyDamage(10, 'Pirate guns'); log('Could not pay — the pirates fired and left.'); say('Could not pay. The pirates fired anyway.'); }
      },
      ride() {
        if (s.upgrades.shields >= 2) { log('Shields held through the flare. Barely a scratch.'); say('Shields held. No damage.'); }
        else applyDamage(12, 'Solar flare');
      },
      hide() { s.day += 1; log('Sheltered behind a rock for a day while the flare passed.'); say('Waited out the flare. +1 day.'); },
      salvage() {
        s.day += 1;
        const gain = 60 + rng.int(0, 90);
        s.credits += gain;
        log(`Salvaged the derelict: +${gain} credits of parts and cargo.`);
        say(`Salvage paid off: +${gain} credits.`);
      },
      leave() { log('Left it behind.'); say('Left it behind.'); },
      buyFuel() {
        if (s.credits >= 45) { s.credits -= 45; s.fuel = Math.min(FUEL_MAX, s.fuel + 30); log('Bought 30 fuel from the trader for 45 credits.'); say('Bought 30 fuel.'); }
        else { log('The trader shrugged and moved on — not enough credits.'); say('Not enough credits for the trader.'); }
      },
      follow() {
        s.discoveries += 1;
        s.score += SCORE.discovery;
        log('Followed the ping to a dead probe, still whispering its last coordinates. Discovery logged.');
        say('Discovery! A dead probe, still whispering.');
        checkRank();
      },
      log() { s.score += 50; log('Logged the anomaly ping for the survey archive.'); say('Ping logged for the archive. +50 score.'); },
      push() { applyDamage(9, 'Micrometeorite shower'); },
      weave() { s.day += 1; log('Wove through the shower slowly. No damage, a day lost.'); say('Wove through safely. +1 day.'); },
      harbour() {
        s.rep.miners += 1;
        s.day += 1;
        s.credits += 60;
        log(`Gave the stowaway a berth. They worked a shift and paid 60 credits. Free Miners standing ${s.rep.miners}.`);
        say('The stowaway works a shift. +60 credits, Free Miners +1.');
      },
      report() {
        s.rep.survey += 1;
        s.credits += 80;
        log(`Reported the stowaway at the next port: +80 credits. Survey Office standing ${s.rep.survey}.`);
        say('Stowaway reported. +80 credits, Survey Office +1.');
      },
      wake() {
        s.discoveries += 1;
        s.score += SCORE.discovery;
        log('Woke the derelict intelligence. It told you where three lost ships went down. Discovery logged.');
        say('Discovery! The old AI remembers everything.');
        checkRank();
      },
      core() {
        const gain = 120;
        s.credits += gain;
        log(`Stripped the derelict's memory core: +${gain} credits of black-market parts.`);
        say(`Memory core sold: +${gain} credits.`);
      },
      buyDark() {
        if (s.credits >= 150 && cargoUsed() + 3 <= s.cargoMax) {
          s.credits -= 150; s.cargo.dark += 3; s.mined.dark += 3;
          log('Black-market deal: 3 Dark Matter for 150 credits. No questions asked.');
          say('Bought 3 Dark Matter. No questions asked.');
        } else { log('The black-market trader laughed and moved on.'); say('Could not make the deal.'); }
      },
      buyAlloy() {
        if (s.credits >= 120 && cargoUsed() + 3 <= s.cargoMax) {
          s.credits -= 120; s.cargo.alloy += 3; s.mined.alloy += 3;
          log('Black-market deal: 3 Alien Alloy for 120 credits. No questions asked.');
          say('Bought 3 Alien Alloy. No questions asked.');
        } else { log('The black-market trader laughed and moved on.'); say('Could not make the deal.'); }
      },
      rideHole() {
        // A wormhole throws the ship to a far system, free of fuel.
        const far = SYSTEMS.filter((sys) => sys.id !== s.systemId && sys.id !== toId);
        const dest = rng.pick(far);
        s.day += 1;
        log(`Rode the wormhole to ${dest.name} — a free jump, a day lost, and a story to tell.`);
        say(`The wormhole spat you out at ${dest.name}!`);
        return dest.id;
      },
      answer() {
        s.fuel = Math.max(0, s.fuel - 10);
        s.credits += 150;
        s.rep.survey += 1;
        log(`Answered the distress beacon: rescued a survivor, +150 credits. Survey Office standing ${s.rep.survey}.`);
        say('Survivor rescued! +150 credits, Survey Office +1.');
      },
      harvest() {
        const room = s.cargoMax - cargoUsed();
        const n = Math.min(3, room);
        if (n > 0) {
          s.cargo.ice += n; s.mined.ice += n;
          log(`Harvested the comet's coma: +${n} Water Ice.`);
          say(`Comet ice harvested: +${n} Water Ice.`);
        } else { log('The comet passed — the hold was full.'); say('Hold full; the comet passed by.'); }
      },
      rideTail() { s.score += 40; log('Rode the comet’s tail through the dark. Beautiful, and worth 40 score.'); say('Rode the comet’s tail. +40 score.'); },
    };
    const redirected = apply[choice.effect]?.();
    if (typeof redirected === 'string') toId = redirected;
    s.event = null;
    checkMissions();
    if (s.screen !== 'over') arrive(toId);
  }

  function arrive(toId) {
    const s = world.state;
    s.pendingTravel = null;
    s.systemId = toId;
    const sys = systemById(toId);
    s.systems[toId].visited = true;
    // Spawn the ship at the edge of the system, drifting inward.
    s.ship = { x: 560, y: 120, vx: -12, vy: -6, angle: Math.atan2(-6, -12) };
    s.scan = null;
    s.mine = null;
    world.pirates = [];
    world.bolts = [];
    world.rocks = [];
    spawnRocks();
    s.screen = 'system';
    log(`Arrived at ${sys.name} (${sys.star}). ${sys.flavor}`);
    say(`Arrived at ${sys.name}. Scan its bodies — press E near one.`);
  }

  function spawnRocks() {
    const s = world.state;
    world.rocks = [];
    for (const b of systemById(s.systemId).bodies) {
      if (b.kind !== 'asteroid') continue;
      const p = bodyPos(b.id);
      for (let i = 0; i < 7; i += 1) {
        const a = rng.range(0, Math.PI * 2);
        const r = rng.range(b.size + 30, b.size + 150);
        world.rocks.push({
          x: p.x + Math.cos(a) * r, y: p.y + Math.sin(a) * r,
          vx: rng.range(-14, 14), vy: rng.range(-14, 14), r: rng.range(5, 11),
        });
      }
    }
  }

  // ---- station ----

  // A rescue tug: 120 credits for 25 fuel, wherever the ship is. The same
  // rule that saves a ship out of fuel in deep space also saves a captain
  // who cannot afford any jump from the star map.
  function rescue() {
    const s = world.state;
    if (s.credits < 120) return false;
    s.credits -= 120;
    s.fuel = Math.min(FUEL_MAX, s.fuel + 25);
    s.hull = Math.max(10, s.hull - 10);
    log('Rescue tug: -120 credits, +25 fuel. Watch the gauge.');
    say('Rescue tug: -120 credits, +25 fuel.');
    return true;
  }

  function nearestStation() {
    const near = nearestBody(120);
    return near && near.body.kind === 'station' ? near : null;
  }

  function dock() {
    const s = world.state;
    const st = nearestStation();
    if (!st) { say('No station in range. Fly close to a station ring to dock.'); return false; }
    s.dockedStation = st.body.id;
    s.screen = 'station';
    log(`Docked at ${st.body.name}.`);
    say(`Docked at ${st.body.name}. Refuel, sell, upgrade, take missions.`);
    return true;
  }

  function undock() {
    const s = world.state;
    s.screen = 'system';
    s.dockedStation = null;
    say('Undocked. The system is yours again.');
  }

  function buyFuel(amount) {
    const s = world.state;
    const room = Math.floor(FUEL_MAX - s.fuel);
    const n = Math.min(amount, room);
    const cost = n * fuelPrice();
    if (n <= 0) { say('Fuel tanks are full.'); return false; }
    if (s.credits < cost) { say(`Fuel costs ${cost} credits — you have ${s.credits}.`); return false; }
    s.credits -= cost;
    s.fuel += n;
    log(`Bought ${n} fuel for ${cost} credits.`);
    return true;
  }

  function repair(amount) {
    const s = world.state;
    const room = Math.floor(s.hullMax - s.hull);
    const n = Math.min(amount, room);
    const cost = Math.ceil(n / 2);
    if (n <= 0) { say('Hull is already at full strength.'); return false; }
    if (s.credits < cost) { say(`Repairs cost ${cost} credits — you have ${s.credits}.`); return false; }
    s.credits -= cost;
    s.hull += n;
    log(`Repaired ${n} hull for ${cost} credits.`);
    return true;
  }

  // `keep` names resources to hold back — the autopilot keeps mission cargo
  // in the hold instead of selling it before a delivery is ready.
  function sellCargo(keep = []) {
    const s = world.state;
    let gain = 0;
    for (const [key, n] of Object.entries(s.cargo)) {
      if (n > 0 && !keep.includes(key)) { gain += n * PRICES[key]; s.cargo[key] = 0; }
    }
    if (gain <= 0) { say('Cargo hold is empty — nothing to sell.'); return false; }
    s.credits += gain;
    log(`Sold the hold for ${gain} credits${keep.length ? ` (kept ${keep.map((k) => RESOURCE_NAMES[k]).join(', ')} for a delivery)` : ''}.`);
    say(`Sold cargo: +${gain} credits.`);
    return true;
  }

  function buyUpgrade(key) {
    const s = world.state;
    const level = s.upgrades[key];
    if (level >= 3) { say(`${UPGRADES[key].name} is already at Mk III.`); return false; }
    const cost = UPGRADES[key].costs[level];
    if (s.credits < cost) { say(`${UPGRADES[key].name} Mk ${level + 1} costs ${cost} credits — you have ${s.credits}.`); return false; }
    s.credits -= cost;
    s.upgrades[key] = level + 1;
    if (key === 'cargo') s.cargoMax = CARGO_MAX + CARGO_PER_LEVEL * (level);
    if (key === 'hull') {
      s.hullMax = HULL_MAX + HULL_PER_LEVEL * (level);
      s.hull = Math.min(s.hullMax, s.hull + HULL_PER_LEVEL);
    }
    log(`Installed ${UPGRADES[key].name} Mk ${level + 1} for ${cost} credits.`);
    say(`${UPGRADES[key].name} Mk ${level + 1} installed!`);
    return true;
  }

  // A mission can be taken only when its chain step is done and the captain
  // holds the standing its faction asks for.
  function acceptMission(id) {
    const s = world.state;
    const m = missionById(id);
    if (!m || s.missions[id] !== 'available') return false;
    if (m.requires && s.missions[m.requires] !== 'done') {
      say(`${m.title} needs ${missionById(m.requires).title} finished first.`);
      return false;
    }
    if (m.needsStanding) {
      for (const [f, need] of Object.entries(m.needsStanding)) {
        if ((s.rep[f] || 0) < need) {
          say(`${m.title} needs ${factionById(f).name} standing ${need} — you hold ${s.rep[f] || 0}.`);
          return false;
        }
      }
    }
    s.missions[id] = 'active';
    log(`Mission accepted: ${m.title}.`);
    say(`Mission accepted: ${m.title}.`);
    checkMissions();
    return true;
  }

  function turnInDeliver(id) {
    const s = world.state;
    const m = missionById(id);
    if (!m || m.kind !== 'deliver' || s.missions[id] !== 'active') return false;
    if (s.cargo[m.res] < m.n) { say(`You need ${m.n} ${RESOURCE_NAMES[m.res]} — you carry ${s.cargo[m.res]}.`); return false; }
    s.cargo[m.res] -= m.n;
    completeMission(m);
    return true;
  }

  // ---- flight step (system view) ----

  function fireBolt() {
    const s = world.state;
    if (world.fireCooldown > 0 || s.fuel <= 0) return;
    world.fireCooldown = BOLT_COOLDOWN;
    const a = s.ship.angle;
    world.bolts.push({
      x: s.ship.x + Math.cos(a) * 22, y: s.ship.y + Math.sin(a) * 22,
      vx: Math.cos(a) * BOLT_SPEED + s.ship.vx, vy: Math.sin(a) * BOLT_SPEED + s.ship.vy,
      from: 'ship', life: 1.6,
    });
  }

  function spawnPirate() {
    const s = world.state;
    const a = rng.range(0, Math.PI * 2);
    const d = rng.range(420, 520);
    world.pirates.push({
      x: s.ship.x + Math.cos(a) * d, y: s.ship.y + Math.sin(a) * d,
      vx: 0, vy: 0, hull: 3, shoot: rng.range(1, 2), angle: 0,
    });
    log('Pirate signature on the scope — a raider is closing in.');
    say('Pirate raider closing in! Space or click to fire.');
  }

  function step(dt, input) {
    const s = world.state;
    if (!s || s.screen !== 'system' || s.event) return;
    const ship = s.ship;

    // Thrust: WASD/arrows accelerate with visible drift; thrust burns fuel.
    const engineBoost = 1 + 0.25 * (s.upgrades.engine - 1);
    let tx = 0, ty = 0;
    if (input.up) ty -= 1;
    if (input.down) ty += 1;
    if (input.left) tx -= 1;
    if (input.right) tx += 1;
    if ((tx || ty) && s.fuel > 0) {
      const len = Math.hypot(tx, ty);
      ship.vx += (tx / len) * SHIP.thrust * engineBoost * dt;
      ship.vy += (ty / len) * SHIP.thrust * engineBoost * dt;
      ship.angle = Math.atan2(ty, tx);
      s.fuel = Math.max(0, s.fuel - 0.22 * dt);
      s.thrusting = true;
    } else {
      s.thrusting = false;
    }
    const damp = Math.exp(-SHIP.drag * dt);
    ship.vx *= damp;
    ship.vy *= damp;
    const speed = Math.hypot(ship.vx, ship.vy);
    if (speed > SHIP.maxSpeed * engineBoost) {
      ship.vx *= (SHIP.maxSpeed * engineBoost) / speed;
      ship.vy *= (SHIP.maxSpeed * engineBoost) / speed;
    }
    ship.x = clamp(ship.x + ship.vx * dt, -760, 760);
    ship.y = clamp(ship.y + ship.vy * dt, -760, 760);

    // Aim: mouse position in world space, or the nearest pirate.
    if (input.aimX !== undefined && input.aimY !== undefined) {
      const dx = input.aimX - ship.x, dy = input.aimY - ship.y;
      if (Math.hypot(dx, dy) > 20) ship.angle = Math.atan2(dy, dx);
    }
    if (input.fire) fireBolt();
    world.fireCooldown = Math.max(0, world.fireCooldown - dt);

    // Scan / mine progress against the nearest body in range.
    const near = nearestBody(Math.max(scanRange(), MINE_RANGE) + 60);
    if (input.scan && near && near.d <= scanRange()) {
      const st = s.systems[s.systemId].bodies[near.body.id];
      if (!st.scanned) {
        if (!s.scan || s.scan.bodyId !== near.body.id) s.scan = { bodyId: near.body.id, progress: 0 };
        s.scan.progress += (dt * scanRate()) / SCAN_TIME;
        if (s.scan.progress >= 1) completeScan(near.body);
      } else {
        s.scan = null;
        say(`${near.body.name} is already charted.`);
      }
    } else if (!input.scan) {
      s.scan = null;
    }
    if (input.mine && near && near.d <= MINE_RANGE && near.body.res
        && Object.keys(near.body.res).length > 0) {
      const st = s.systems[s.systemId].bodies[near.body.id];
      if (st.remaining > 0 && cargoUsed() < s.cargoMax) {
        if (!s.mine || s.mine.bodyId !== near.body.id) s.mine = { bodyId: near.body.id, progress: 0 };
        s.mine.progress += (dt * mineRate()) / MINE_TIME;
        if (s.mine.progress >= 1) extractUnit(near.body);
      } else {
        s.mine = null;
        if (st.remaining <= 0) say(`${near.body.name} is mined out.`);
        else say('Cargo hold is full — sell at a station.');
      }
    } else if (!input.mine) {
      s.mine = null;
    }

    // Pirates: spawn over time (more often far from home), chase, shoot.
    world.pirateTimer -= dt;
    if (world.pirateTimer <= 0) {
      world.pirateTimer = rng.range(14, 26);
      const far = dist(systemById(s.systemId).x, systemById(s.systemId).y,
        systemById('hearthgate').x, systemById('hearthgate').y);
      if (world.pirates.length < 2 && rng.chance(0.35 + far / 1400)) spawnPirate();
    }
    for (const p of world.pirates) {
      const dx = ship.x - p.x, dy = ship.y - p.y;
      const d = Math.hypot(dx, dy) || 1;
      p.angle = Math.atan2(dy, dx);
      p.vx += (dx / d) * 130 * dt;
      p.vy += (dy / d) * 130 * dt;
      const ps = Math.hypot(p.vx, p.vy);
      if (ps > 150) { p.vx *= 150 / ps; p.vy *= 150 / ps; }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.shoot -= dt;
      if (d < 380 && p.shoot <= 0) {
        p.shoot = rng.range(1.4, 2.2);
        world.bolts.push({
          x: p.x + Math.cos(p.angle) * 18, y: p.y + Math.sin(p.angle) * 18,
          vx: Math.cos(p.angle) * 380, vy: Math.sin(p.angle) * 380,
          from: 'pirate', life: 1.6,
        });
      }
    }

    // Bolts fly and hit.
    for (const b of world.bolts) {
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.life -= dt;
      if (b.from === 'ship') {
        for (const p of world.pirates) {
          if (p.hull > 0 && dist(b.x, b.y, p.x, p.y) < 20) {
            b.life = 0;
            p.hull -= 1;
            if (p.hull <= 0) {
              s.kills += 1;
              s.credits += PIRATE_BOUNTY;
              log(`Raider destroyed — bounty ${PIRATE_BOUNTY} credits.`);
              say(`Raider destroyed! +${PIRATE_BOUNTY} credits.`);
            }
          }
        }
      } else if (dist(b.x, b.y, ship.x, ship.y) < SHIP.radius + 4) {
        b.life = 0;
        applyDamage(PIRATE_HULL_HIT, 'Pirate guns');
      }
    }
    world.bolts = world.bolts.filter((b) => b.life > 0);
    world.pirates = world.pirates.filter((p) => p.hull > 0);

    // Asteroid rocks drift; a fast hit hurts.
    for (const r of world.rocks) {
      r.x += r.vx * dt;
      r.y += r.vy * dt;
      if (dist(r.x, r.y, ship.x, ship.y) < r.r + SHIP.radius) {
        const impact = Math.hypot(ship.vx - r.vx, ship.vy - r.vy);
        if (impact > 90) {
          applyDamage(5, 'Asteroid impact');
          ship.vx = -ship.vx * 0.4;
          ship.vy = -ship.vy * 0.4;
          r.vx = -r.vx;
          r.vy = -r.vy;
        }
        // Push the ship clear so one rock does not hit every frame.
        const push = Math.hypot(r.x - ship.x, r.y - ship.y) || 1;
        ship.x = r.x - ((r.x - ship.x) / push) * (r.r + SHIP.radius + 2);
        ship.y = r.y - ((r.y - ship.y) / push) * (r.r + SHIP.radius + 2);
      }
    }

    // Out of fuel in deep space: a rescue tug, once, for credits — else adrift.
    if (s.fuel <= 0) {
      world.strandedTimer += dt;
      if (world.strandedTimer > 4) {
        world.strandedTimer = 0;
        if (!rescue()) {
          loseGame('Out of fuel, adrift between the stars, with no credits for a rescue.');
        }
      }
    } else {
      world.strandedTimer = 0;
    }
    if (s.screen === 'over') return;
    checkMissions();
  }

  function completeScan(body) {
    const s = world.state;
    const st = s.systems[s.systemId].bodies[body.id];
    st.scanned = true;
    s.scan = null;
    s.discoveries += 1;
    s.score += SCORE.discovery;
    s.day += 0.1;
    log(`Surveyed ${body.name} (${body.kind}) — ${body.flavor}`);
    say(`${body.name} charted! ${body.flavor}`);
    if (body.kind === 'relic' || body.kind === 'derelict') {
      s.score += 150;
      log(`A relic-class find. The survey office will want this one.`);
    }
    // Choir Keepers standing 3+: relic and anomaly scans pay +250 score.
    if ((body.kind === 'relic' || body.kind === 'anomaly') && s.rep.choir >= 3) {
      s.score += 250;
      log('The Choir Keepers pay a bonus for relic and anomaly finds. +250 score.');
    }
    if (isSystemCharted(s.systemId)) {
      s.systemsCharted += 1;
      s.score += SCORE.system;
      log(`${systemById(s.systemId).name} fully charted (+${SCORE.system} score).`);
      say(`${systemById(s.systemId).name} fully charted!`);
    }
    checkRank();
    checkMissions();
  }

  function extractUnit(body) {
    const s = world.state;
    const st = s.systems[s.systemId].bodies[body.id];
    const keys = Object.keys(body.res);
    // Weighted pick by the body's listed mix.
    let total = 0;
    for (const k of keys) total += body.res[k];
    let roll = rng.next() * total;
    let picked = keys[0];
    for (const k of keys) { roll -= body.res[k]; if (roll <= 0) { picked = k; break; } }
    // Mining Rig Mk III pulls a second unit from the same body per cycle.
    let units = 1;
    if (s.upgrades.mining >= 3 && st.remaining > 1 && cargoUsed() + 1 < s.cargoMax) units = 2;
    st.remaining -= units;
    s.mine = null;
    s.cargo[picked] += units;
    s.mined[picked] += units;
    s.day += 0.1;
    log(`Mined ${units} ${RESOURCE_NAMES[picked]} on ${body.name} (${st.remaining} units left).`);
    say(`Mined ${units} ${RESOURCE_NAMES[picked]}. Hold ${cargoUsed()}/${s.cargoMax}.`);
    checkMissions();
  }

  return {
    get state() { return world.state; },
    get pirates() { return world.pirates; },
    get bolts() { return world.bolts; },
    get rocks() { return world.rocks; },
    reset, startGame, selectSystem, travel, resolveEvent, arrive,
    dock, undock, rescue, buyFuel, repair, sellCargo, buyUpgrade, acceptMission, turnInDeliver,
    step, bodyPos, nearestBody, fuelCost, travelDays, scanRange, cargoUsed,
    fuelPrice, scanRate, mineRate, completeMission,
    checkMissions, rankIndex, isSystemCharted,
    totalBodies: totalBodies(),
    log, say,
  };
}
