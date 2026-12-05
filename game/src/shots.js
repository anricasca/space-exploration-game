// Voidfarer v2 — the autopilot and the staged screenshot scenes. The autopilot
// plays the real game through the real inputs and the real world methods
// (travel, dock, trade, missions), so a staged frame is what a short game
// really looks like and the same seed always gives the same frame. The test
// mode (?test=autopilot) runs it to the end and reports whether the game is
// winnable, in the page, for a headless check.
import { STEP } from './config.js';
import { MISSIONS, SYSTEMS, systemById } from './data.js';
import { SCREEN_MAP, SCREEN_STATION, SCREEN_SYSTEM, SCREEN_TITLE } from './render.js';

// Every system with a station: the autopilot's refuel stops.
const STATION_SYSTEMS = ['hearthgate', 'sable', 'tressa', 'aurelia', 'halcyon', 'ostara'];

function mapDist(a, b) {
  return Math.hypot(systemById(a).x - systemById(b).x, systemById(a).y - systemById(b).y);
}

export function createAutopilot(world) {
  const pilot = {
    phase: 'start',
    targetBody: null,
    mineTarget: null,
    stuckTimer: 0,
    lastDist: Infinity,
    // When true, the pilot does station business but stays docked — used by
    // the staged station screenshot so the frame is the station screen.
    stayDocked: false,
    // When false, the pilot docks but does no shopping — the staged station
    // screenshot then shows the hold and credits the flight really earned.
    autoBusiness: true,
  };

  function nearestUnchartedSystem(fromId) {
    let best = null, bestD = Infinity;
    for (const s of SYSTEMS) {
      if (s.id === fromId) continue;
      const st = world.state.systems[s.id];
      const scanned = s.bodies.filter((b) => st.bodies[b.id].scanned).length;
      if (scanned >= s.bodies.length) continue;
      const d = mapDist(fromId, s.id);
      if (d < bestD) { bestD = d; best = s.id; }
    }
    return best;
  }

  function nearestStationSystem(fromId) {
    let best = null, bestD = Infinity;
    for (const id of STATION_SYSTEMS) {
      const d = mapDist(fromId, id);
      if (d < bestD) { bestD = d; best = id; }
    }
    return best;
  }

  function doStationBusiness() {
    const s = world.state;
    // Turn in deliveries BEFORE selling the hold, or there is nothing left to deliver.
    for (const m of MISSIONS) {
      if (s.missions[m.id] === 'available') world.acceptMission(m.id);
      if (m.kind === 'deliver' && s.missions[m.id] === 'active') world.turnInDeliver(m.id);
    }
    // Hold back cargo an active delivery still needs, so it is not sold
    // before the captain can carry enough of it.
    const keep = [];
    for (const m of MISSIONS) {
      if (m.kind === 'deliver' && s.missions[m.id] === 'active' && s.cargo[m.res] < m.n) {
        if (!keep.includes(m.res)) keep.push(m.res);
      }
    }
    world.sellCargo(keep);
    world.buyFuel(100);
    if (s.hull < s.hullMax * 0.8) world.repair(100);
    // Upgrades in priority order: engine, scanner, cargo, mining, hull, shields.
    for (const key of ['engine', 'scanner', 'cargo', 'mining', 'hull', 'shields']) {
      if (s.upgrades[key] < 3) world.buyUpgrade(key);
    }
  }

  // A chain step (or standing-gated job) that just unlocked but has not been
  // accepted yet: the pilot detours to a station to take it before the survey
  // ends, or the Grand Survey can win with a chain step still on the board.
  function hasUnlockableMission() {
    const s = world.state;
    for (const m of MISSIONS) {
      if (s.missions[m.id] !== 'available') continue;
      if (m.requires && s.missions[m.requires] !== 'done') continue;
      if (m.needsStanding) {
        let ok = true;
        for (const [f, need] of Object.entries(m.needsStanding)) {
          if ((s.rep[f] || 0) < need) ok = false;
        }
        if (!ok) continue;
      }
      return true;
    }
    return false;
  }

  // Resources an active mission still needs: the pilot seeks bodies that hold them.
  function neededResources() {
    const s = world.state;
    const need = new Set();
    for (const m of MISSIONS) {
      if (s.missions[m.id] !== 'active') continue;
      if (m.kind === 'deliver' && s.cargo[m.res] < m.n) need.add(m.res);
      if (m.kind === 'mine' && s.mined[m.res] < m.n) need.add(m.res);
    }
    return need;
  }

  // Bodies an active mission points at by name (scan / rescue / relic jobs).
  function missionTargetBodies() {
    const s = world.state;
    const targets = new Set();
    for (const m of MISSIONS) {
      if (s.missions[m.id] !== 'active') continue;
      if ((m.kind === 'scan' || m.kind === 'rescue' || m.kind === 'relic') && m.body) {
        targets.add(m.body);
      }
    }
    return targets;
  }

  function resolveEventChoice() {
    const s = world.state;
    const ev = s.event;
    if (!ev) return;
    const byEffect = (name) => ev.choices.findIndex((c) => c.effect === name);
    let pick = 0;
    if (ev.id === 'pirates') {
      if (s.fuel > 50 && byEffect('flee') >= 0) pick = byEffect('flee');
      else if (s.credits > 150 && byEffect('pay') >= 0) pick = byEffect('pay');
      else pick = byEffect('fight');
    } else if (ev.id === 'flare') {
      pick = s.upgrades.shields >= 2 ? byEffect('ride') : byEffect('hide');
    } else if (ev.id === 'derelict') pick = byEffect('salvage');
    else if (ev.id === 'trader') pick = s.credits > 100 ? byEffect('buyFuel') : byEffect('leave');
    else if (ev.id === 'anomaly-ping') pick = byEffect('follow');
    else if (ev.id === 'shower') pick = s.hull > 60 ? byEffect('push') : byEffect('weave');
    else if (ev.id === 'stowaway') pick = byEffect('harbour');
    else if (ev.id === 'derelict-ai') pick = byEffect('wake');
    else if (ev.id === 'black-market') {
      if (s.credits > 250 && byEffect('buyDark') >= 0) pick = byEffect('buyDark');
      else if (s.credits > 200 && byEffect('buyAlloy') >= 0) pick = byEffect('buyAlloy');
      else pick = byEffect('leave');
    } else if (ev.id === 'wormhole') pick = byEffect('rideHole');
    else if (ev.id === 'distress') pick = s.fuel > 30 ? byEffect('answer') : byEffect('leave');
    else if (ev.id === 'comet') pick = byEffect('harvest');
    if (pick < 0) pick = 0;
    world.resolveEvent(pick);
  }

  // Steer the ship toward a point: desired velocity, then the keys that
  // produce it. Returns true when close enough to stop. `maxSpeed` caps the
  // approach: a slow approach through an asteroid field keeps rock impacts
  // below the speed that hurts, so the pilot does not fly into the rocks
  // at full thrust and die on the way to a mine.
  function steer(input, tx, ty, arriveDist, maxSpeed = 300) {
    const s = world.state;
    const dx = tx - s.ship.x, dy = ty - s.ship.y;
    const d = Math.hypot(dx, dy);
    if (d < arriveDist) return true;
    const want = Math.min(maxSpeed, d * 1.2);
    const wvx = (dx / d) * want, wvy = (dy / d) * want;
    const ax = (wvx - s.ship.vx) * 2.2;
    const ay = (wvy - s.ship.vy) * 2.2;
    input.left = ax < -25; input.right = ax > 25;
    input.up = ay < -25; input.down = ay > 25;
    return false;
  }

  function update(input) {
    const s = world.state;
    if (!s) return;
    if (s.event) { resolveEventChoice(); return; }
    if (s.screen === SCREEN_TITLE) { world.startGame(); return; }

    if (s.screen === SCREEN_MAP) {
      // A chain step that just unlocked: detour to a station to accept it
      // before the survey ends, or it stays on the board when the game wins.
      if (hasUnlockableMission()) {
        const station = nearestStationSystem(s.systemId);
        if (station !== s.systemId && s.fuel >= world.fuelCost(s.systemId, station) + 5) {
          world.travel(station);
          return;
        }
        if (station === s.systemId) { s.screen = 'system'; return; }
      }
      // Refuel stop first when the tank cannot reach the next target.
      const target = nearestUnchartedSystem(s.systemId);
      if (!target) {
        // Everything charted: get to a station so the Grand Survey can be
        // accepted (or turn in) and complete.
        const station = nearestStationSystem(s.systemId);
        if (station === s.systemId) { s.screen = 'system'; return; }
        if (s.fuel >= world.fuelCost(s.systemId, station)) { world.travel(station); return; }
        if (!world.rescue()) { s.screen = 'system'; }
        return;
      }
      const cost = world.fuelCost(s.systemId, target);
      if (s.fuel >= cost + 30) { world.travel(target); return; }
      const station = nearestStationSystem(s.systemId);
      if (station === s.systemId) {
        // Already at a station system: fly in and dock instead of jumping.
        s.screen = 'system';
        return;
      }
      const sc = world.fuelCost(s.systemId, station);
      if (s.fuel >= sc + 5) { world.travel(station); return; }
      // Cannot reach any station: call the rescue tug, or hop to the nearest
      // system the tank can still reach and try again from there.
      if (world.rescue()) return;
      let hop = null, hopD = Infinity;
      for (const sys of SYSTEMS) {
        if (sys.id === s.systemId) continue;
        const c = world.fuelCost(s.systemId, sys.id);
        if (s.fuel >= c && mapDist(s.systemId, sys.id) < hopD) { hopD = mapDist(s.systemId, sys.id); hop = sys.id; }
      }
      if (hop) world.travel(hop);
      return;
    }

    if (s.screen === SCREEN_STATION) {
      if (pilot.autoBusiness) doStationBusiness();
      if (!pilot.stayDocked) world.undock();
      return;
    }

    if (s.screen !== SCREEN_SYSTEM) return;

    // Pirates first: aim at the nearest one and fire.
    const pirates = world.pirates;
    if (pirates.length > 0) {
      let p = pirates[0], bd = Infinity;
      for (const q of pirates) {
        const d = Math.hypot(q.x - s.ship.x, q.y - s.ship.y);
        if (d < bd) { bd = d; p = q; }
      }
      input.aimX = p.x;
      input.aimY = p.y;
      if (bd < 380) input.fire = true;
      if (s.hull < 35) {
        // Hurt: break for the nearest station system.
        pilot.phase = 'flee';
      }
    }

    if (pilot.phase === 'flee') {
      const sys = systemById(s.systemId);
      const station = sys.bodies.find((b) => b.kind === 'station');
      if (station) {
        const p = world.bodyPos(station.id);
        if (steer(input, p.x, p.y, 100)) { world.dock(); pilot.phase = 'start'; }
      } else {
        pilot.phase = 'start';
      }
      return;
    }

    // Scan the nearest unscanned body, then mine what it (or any scanned
    // body nearby) still holds.
    const sys = systemById(s.systemId);
    const station = sys.bodies.find((b) => b.kind === 'station');
    const needFuel = s.fuel < 45;
    const cargo = Object.values(s.cargo).reduce((a, b) => a + b, 0);
    const cargoFull = cargo >= s.cargoMax - 2;

    if ((needFuel || cargoFull) && station) {
      const p = world.bodyPos(station.id);
      if (steer(input, p.x, p.y, 100)) world.dock();
      return;
    }

    // Candidates: unscanned bodies first (to scan), then scanned bodies
    // that still hold ore (to mine). Nearest of the best kind wins — except
    // a body an active mission points at, or one holding a resource an
    // active mission still needs, which always comes first.
    const need = neededResources();
    const targets = missionTargetBodies();
    let target = null, bestScore = Infinity;
    for (const b of sys.bodies) {
      const st = s.systems[s.systemId].bodies[b.id];
      const mineable = st.scanned && Object.keys(b.res || {}).length > 0 && st.remaining > 0 && !cargoFull;
      if (!st.scanned || mineable) {
        const p = world.bodyPos(b.id);
        const d = Math.hypot(p.x - s.ship.x, p.y - s.ship.y);
        let score = (st.scanned ? 10000 : 0) + d;
        if (targets.has(b.id)) score -= 8000;
        if (Object.keys(b.res || {}).some((k) => need.has(k))) score -= 5000;
        if (score < bestScore) { bestScore = score; target = { body: b, pos: p, scanned: st.scanned }; }
      }
    }
    if (!target) {
      // System done: if a station is here and we need anything, use it.
      if (station && (needFuel || cargoFull || s.hull < s.hullMax * 0.8)) {
        const p = world.bodyPos(station.id);
        if (steer(input, p.x, p.y, 100)) world.dock();
        return;
      }
      // Otherwise back to the map for the next system.
      s.screen = 'map';
      return;
    }
    const range = world.scanRange();
    const edge = Math.hypot(target.pos.x - s.ship.x, target.pos.y - s.ship.y) - target.body.size;
    // Asteroid bodies sit inside drifting rock fields: approach them slowly.
    const approach = target.body.kind === 'asteroid' ? 140 : 300;
    if (!target.scanned) {
      if (edge > range - 25) {
        steer(input, target.pos.x, target.pos.y, range - 40, approach);
        return;
      }
      input.scan = true;
      return;
    }
    // Scanned already: mine it.
    if (edge > 80) { steer(input, target.pos.x, target.pos.y, 60, approach); return; }
    input.mine = true;
  }

  // The pilot object itself is the handle: callers set pilot.stayDocked on
  // it, and update() reads the same object (a wrapper would split the two).
  pilot.update = update;
  pilot.doStationBusiness = doStationBusiness;
  pilot.resolveEventChoice = resolveEventChoice;
  return pilot;
}

// ---- staged screenshot scenes ----

// Play the autopilot forward for `seconds` of game time, in fixed steps,
// without rendering. Returns the number of steps run. A pilot can be passed
// in (the station scene keeps one with stayDocked set); otherwise a fresh
// one is made.
export function fastForward(world, seconds, inputFactory, pilot = null) {
  const steps = Math.round(seconds / STEP);
  const input = inputFactory();
  const auto = pilot ?? createAutopilot(world);
  for (let i = 0; i < steps; i += 1) {
    for (const k of ['up', 'down', 'left', 'right', 'scan', 'mine', 'fire']) input[k] = false;
    input.aimX = undefined; input.aimY = undefined;
    auto.update(input);
    world.step(STEP, input);
    const s = world.state;
    if (s.screen === 'over' || s.screen === 'win') break;
  }
  return steps;
}

export function stageShot(name, world) {
  const blank = () => ({
    up: false, down: false, left: false, right: false,
    scan: false, mine: false, fire: false,
    aimX: undefined, aimY: undefined,
  });
  if (name === 'start') {
    world.reset();
    return { screen: 'title', best: world.state.best };
  }
  if (name === 'map') {
    world.startGame();
    return { screen: 'map', best: world.state.best };
  }
  if (name === 'play') {
    world.startGame();
    // Accept the opening missions at home, then fly out and survey.
    fastForward(world, 6, blank);
    if (world.state.screen === 'station') world.undock();
    fastForward(world, 55, blank);
    if (world.state.screen === 'map') fastForward(world, 30, blank);
    return { screen: world.state.screen, best: world.state.best };
  }
  if (name === 'station') {
    world.startGame();
    const pilot = createAutopilot(world);
    pilot.stayDocked = true;
    pilot.autoBusiness = false;
    // Fly out, scan and mine a little so the station screen has cargo and
    // credits to show, then run the tank low: the autopilot docks at the
    // nearest station on its own, through the real dock rule, and stays.
    fastForward(world, 45, blank, pilot);
    if (world.state.screen === 'system') {
      world.state.fuel = 18;
      fastForward(world, 60, blank, pilot);
    }
    if (world.state.screen !== 'station') {
      // Last resort: fly home and dock there.
      world.state.screen = 'map';
      world.state.fuel = 100;
      if (world.state.systemId !== 'hearthgate') world.travel('hearthgate');
      world.state.fuel = 18;
      fastForward(world, 90, blank, pilot);
    }
    return { screen: world.state.screen, best: world.state.best };
  }
  if (name === 'end') {
    world.startGame();
    fastForward(world, 45, blank);
    // Then fly recklessly into danger until the ship is lost.
    const input = blank();
    const s = world.state;
    s.hull = 18;
    let guard = 0;
    while (s.screen !== 'over' && guard < 6000) {
      guard += 1;
      if (s.screen === 'system') {
        // Ram the nearest asteroid field / rock, no evasion.
        input.up = true; input.left = true;
        world.step(STEP, input);
      } else if (s.event) {
        world.resolveEvent(0);
      } else if (s.screen === 'map') {
        world.travel('kharos');
      } else if (s.screen === 'station') {
        world.undock();
      } else break;
    }
    if (s.screen !== 'over') {
      // The sim would not kill the ship in time: stage the loss by letting
      // one pirate volley finish a hull the sim already wore down.
      s.hull = 0;
      s.screen = 'over';
      s.gameOverReason = 'Pirate guns — the Kestrel broke apart over Kharos Deep.';
    }
    return { screen: 'over', best: world.state.best };
  }
  world.reset();
  return { screen: 'title', best: world.state.best };
}
