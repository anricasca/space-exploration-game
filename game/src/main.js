// Voidfarer v2 — boot and the one loop: input is read every frame, the world
// advances in fixed 1/60 s steps (several in a slow frame, none in a fast
// one), and the renderer paints what is there. The game moves between six
// screens: title, star map, system flight, station, game over and victory,
// with a discovery log overlay, a faction panel and travel-event modals on top.
//
// ?seed=N fixes the galaxy. ?shot=start|map|play|station|end (with &seed=N)
// stages that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot. ?test=autopilot runs the autopilot to
// the end of the game and reports the result in the page for a headless check.
import { BEST_KEY, STEP } from './config.js';
import { UPGRADES } from './config.js';
import { createRandom } from './random.js';
import { createWorld } from './world.js';
import { ACTION_CONFIRM, createInput } from './input.js';
import { createAudio } from './audio.js';
import { createAutopilot, stageShot } from './shots.js';
import {
  SCREEN_MAP, SCREEN_OVER, SCREEN_STATION, SCREEN_SYSTEM, SCREEN_TITLE, SCREEN_WIN,
  createRenderer,
} from './render.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const testMode = params.get('test');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();
const pilot = createAutopilot(world);

// A read-only handle for headless checks and the autopilot test page: the
// live smoke test reads fuel, screen and discoveries through it.
window.__voidfarer = world;

function fitCanvas() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.round(window.innerWidth * dpr);
  canvas.height = Math.round(window.innerHeight * dpr);
  canvas.style.width = `${window.innerWidth}px`;
  canvas.style.height = `${window.innerHeight}px`;
  const ctx = canvas.getContext('2d');
  const scale = Math.min(canvas.width / 1280, canvas.height / 720);
  const ox = (canvas.width - 1280 * scale) / 2;
  const oy = (canvas.height - 720 * scale) / 2;
  ctx.setTransform(scale, 0, 0, scale, ox, oy);
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

world.reset();
world.state.best = readBest();

function makeUi() {
  return {
    mouse: { x: -1, y: -1 },
    showLog: false,
    showFactions: false,
    paused: false,
    fuelCost: (id) => world.fuelCost(world.state.systemId, id),
    travelDays: (a, b) => world.travelDays(a, b),
    scanRange: () => world.scanRange(),
    fuelPrice: () => world.fuelPrice(),
    upgrades: UPGRADES,
  };
}

function runShot(name) {
  const scene = stageShot(name, world);
  world.state.best = readBest();
  const ui = makeUi();
  // Paint synchronously, twice, so a headless screenshot taken right after
  // load catches the finished frame (a rAF loop may not have run yet).
  fitCanvas();
  renderer.draw(world.state, world, ui, 1.2);
  renderer.draw(world.state, world, ui, 1.2);
  document.title = `SHOT ${name} ${world.state.screen}`;
  window.__shotReady = true;
}

// ---- headless autopilot test: play to victory or loss, report in the page ----
function runAutopilotTest() {
  const result = document.getElementById('test-result');
  const report = (partial) => {
    const s = world.state;
    const data = {
      screen: s.screen,
      steps: partial.steps,
      day: Math.floor(s.day),
      discoveries: s.discoveries,
      systemsCharted: s.systemsCharted,
      missionsDone: Object.values(s.missions).filter((m) => m === 'done').length,
      missionsTotal: Object.keys(s.missions).length,
      rep: { ...s.rep },
      upgrades: { ...s.upgrades },
      score: s.score,
      credits: s.credits,
      fuel: Math.floor(s.fuel),
      hull: Math.floor(s.hull),
      cargo: Object.values(s.cargo).reduce((a, b) => a + b, 0),
      mined: { ...s.mined },
      kills: s.kills,
      logEntries: s.log.length,
      reason: s.gameOverReason || '',
      seed,
      ...partial.extra,
    };
    result.textContent = JSON.stringify(data);
    document.title = `AUTOPILOT ${data.screen} score=${data.score} discoveries=${data.discoveries}`;
    return data;
  };
  world.startGame();
  const input = {
    up: false, down: false, left: false, right: false,
    scan: false, mine: false, fire: false, aimX: undefined, aimY: undefined,
  };
  let steps = 0;
  const MAX_STEPS = 900000; // 4+ hours of game time; a full survey is far shorter
  const CHUNK = 20000;
  function chunk() {
    const end = Math.min(steps + CHUNK, MAX_STEPS);
    for (; steps < end; steps += 1) {
      for (const k of ['up', 'down', 'left', 'right', 'scan', 'mine', 'fire']) input[k] = false;
      input.aimX = undefined; input.aimY = undefined;
      pilot.update(input);
      world.step(STEP, input);
      const s = world.state;
      if (s.screen === 'over' || s.screen === 'win') break;
    }
    const s = world.state;
    if (s.screen === 'over' || s.screen === 'win' || steps >= MAX_STEPS) {
      const data = report({ steps, extra: { done: true, capped: steps >= MAX_STEPS } });
      if (data.screen === 'win' || data.screen === 'over') {
        if (data.score > readBest()) saveBest(data.score);
      }
      window.__testDone = true;
      // One paint so a screenshot of the test page shows the ending too.
      renderer.draw(s, world, makeUi(), 1);
      return;
    }
    report({ steps, extra: { done: false } });
    setTimeout(chunk, 0);
  }
  setTimeout(chunk, 0);
}

if (testMode === 'autopilot') {
  runAutopilotTest();
} else if (shot) {
  runShot(shot);
} else {
  runGame();
}

function runGame() {
  const input = createInput(canvas);
  let best = readBest();
  let showLog = false;
  let showFactions = false;
  let paused = false;
  let accumulator = 0;
  let last = performance.now();
  let lastDiscovery = world.state.discoveries;
  let lastScore = world.state.score;

  // Screen readers (and anyone watching the page's text) hear the screen changes.
  function announce(message) {
    status.textContent = message;
  }

  function endRun() {
    if (world.state.score > best) {
      best = world.state.score;
      saveBest(best);
    }
    world.state.best = best;
    announce(world.state.screen === SCREEN_WIN
      ? `Victory! The Grand Survey is complete. Final score ${world.state.score}.`
      : `Game over. ${world.state.gameOverReason} Final score ${world.state.score}.`);
  }

  function screenToGame(mx, my) {
    // Undo the fit transform: canvas pixels -> 1280x720 logical coords.
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const px = (mx / dpr - rect.left) * (canvas.width / dpr / rect.width);
    const py = (my / dpr - rect.top) * (canvas.height / dpr / rect.height);
    const scale = Math.min(canvas.width / 1280, canvas.height / 720);
    const ox = (canvas.width - 1280 * scale) / 2;
    const oy = (canvas.height - 720 * scale) / 2;
    return { x: (px * dpr - ox) / scale, y: (py * dpr - oy) / scale };
  }

  function handleClick(click) {
    audio.unlock();
    const s = world.state;
    const g = screenToGame(click.x, click.y);
    const buttons = renderer.buttons;
    // Overlays: a click outside the panel closes it.
    if (showLog && !(g.x >= 700 && g.x <= 1240 && g.y >= 60 && g.y <= 660)) {
      showLog = false;
      return;
    }
    if (showFactions && !(g.x >= 340 && g.x <= 940 && g.y >= 110 && g.y <= 550)) {
      showFactions = false;
      return;
    }
    for (const b of buttons) {
      if (b.disabled || g.x < b.x || g.x > b.x + b.w || g.y < b.y || g.y > b.y + b.h) continue;
      audio.click();
      const [kind, arg] = b.id.split(':');
      if (kind === 'start') { world.startGame(); announce('Playing. Pick a system on the star map.'); }
      else if (kind === 'restart') { world.startGame(); announce('Playing. Pick a system on the star map.'); }
      else if (kind === 'system') { world.selectSystem(arg); }
      else if (kind === 'jump') { audio.jump(); world.travel(s.selectedSystem); }
      else if (kind === 'rescue') { world.rescue(); }
      else if (kind === 'fly') { s.screen = SCREEN_SYSTEM; }
      else if (kind === 'scan') { /* hold E instead; button nudges the player */ announce('Hold E near the body to scan it.'); }
      else if (kind === 'mine') { announce('Hold M near the body to mine it.'); }
      else if (kind === 'dock') { world.dock(); }
      else if (kind === 'map') { s.screen = SCREEN_MAP; }
      else if (kind === 'factions') { showFactions = true; showLog = false; }
      else if (kind === 'fuel10') { world.buyFuel(10); }
      else if (kind === 'fuelFull') { world.buyFuel(100); }
      else if (kind === 'repair') { world.repair(100); }
      else if (kind === 'sell') { world.sellCargo(); audio.coin(); }
      else if (kind === 'up') { if (world.buyUpgrade(arg)) audio.coin(); }
      else if (kind === 'mission') { world.acceptMission(arg); }
      else if (kind === 'turnin') { world.turnInDeliver(arg); }
      else if (kind === 'undock') { world.undock(); }
      else if (kind === 'event') { world.resolveEvent(Number(arg)); }
      return;
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    const dtReal = Math.min(MAX_FRAME, (now - last) / 1000);
    last = now;
    const s = world.state;

    // Keys that act once per press.
    if (input.consume('Enter') || input.consume(' ')) {
      if (s.screen === SCREEN_TITLE || s.screen === SCREEN_OVER || s.screen === SCREEN_WIN) {
        audio.unlock();
        world.startGame();
        announce('Playing. Pick a system on the star map.');
      }
    }
    if (input.consume('Escape')) {
      if (showLog) showLog = false;
      else if (showFactions) showFactions = false;
      else if (s.screen === SCREEN_SYSTEM || s.screen === SCREEN_MAP) paused = !paused;
    }
    if (input.consume('l')) { showLog = !showLog; if (showLog) showFactions = false; }
    if (input.consume('r')) { showFactions = !showFactions; if (showFactions) showLog = false; }
    if (input.consume('n')) audio.toggleMute();
    if (input.consume('q') && s.screen === SCREEN_SYSTEM) s.screen = SCREEN_MAP;
    if (input.consume('f') && s.screen === SCREEN_SYSTEM) world.dock();
    if (input.consume('q') && s.screen === SCREEN_MAP) s.screen = SCREEN_SYSTEM;

    const click = input.consumeClick();
    if (click) handleClick(click);

    // Event modal: number keys pick a choice.
    if (s.event) {
      if (input.consume('1')) world.resolveEvent(0);
      if (input.consume('2')) world.resolveEvent(1);
      if (input.consume('3')) world.resolveEvent(2);
    }

    // Aim the ship at the mouse while flying (world space = screen centre + offset).
    if (s.screen === SCREEN_SYSTEM && !paused) {
      const g = screenToGame(input.mouseX, input.mouseY);
      input.aimX = s.ship.x + (g.x - 640);
      input.aimY = s.ship.y + (g.y - 383);
    } else {
      input.aimX = undefined;
      input.aimY = undefined;
    }

    if (!paused && !s.event) {
      accumulator += dtReal;
      while (accumulator >= STEP) {
        world.step(STEP, input);
        accumulator -= STEP;
      }
    }
    audio.thrust(!!(s.thrusting && !paused && s.screen === SCREEN_SYSTEM));
    if (s.discoveries !== lastDiscovery) {
      lastDiscovery = s.discoveries;
      audio.discovery();
      announce(`${s.discoveries} discoveries. ${s.message}`);
    }
    if (s.score !== lastScore) lastScore = s.score;
    if ((s.screen === SCREEN_OVER || s.screen === SCREEN_WIN) && s.best !== best) endRun();

    const ui = makeUi();
    ui.mouse = screenToGame(input.mouseX, input.mouseY);
    ui.showLog = showLog;
    ui.showFactions = showFactions;
    ui.paused = paused;
    renderer.draw(s, world, ui, now / 1000);
    input.endFrame();
  }
  requestAnimationFrame(frame);
}
