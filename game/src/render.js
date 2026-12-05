// Voidfarer v2 — every pixel: title, star map, system flight view, station,
// log, faction panel, travel events, game over and victory. Canvas 2D, all
// art procedural (gradients, polygons, glow) — no image files. The loop hands
// the renderer the world state plus the frame's mouse/click; the renderer
// returns the clickable buttons it drew, so the loop can answer clicks.
import { FUEL_PRICE, MAP_H, MAP_W, PRICES, VIEW_H, VIEW_W } from './config.js';
import { FACTIONS, MISSIONS, RESOURCE_NAMES, RESOURCE_COLORS, SYSTEMS, factionById, systemById } from './data.js';
import { RANKS } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_MAP = 'map';
export const SCREEN_SYSTEM = 'system';
export const SCREEN_STATION = 'station';
export const SCREEN_OVER = 'over';
export const SCREEN_WIN = 'win';

const BG = '#050914';
const PANEL = 'rgba(10, 18, 38, 0.93)';
const PANEL_EDGE = '#2a3d66';
const TEXT = '#dfe8ff';
const MUTED = '#8fa3c8';
const ACCENT = '#7fe7ff';
const GOLD = '#ffd76a';
const GOOD = '#7dffa8';
const BAD = '#ff7d7d';

// Star-map drawing area inside the 1280x720 frame.
const MAP_SCALE = 0.9;
const MAP_OX = 190;
const MAP_OY = 70;

export function mapToScreen(x, y) {
  return { x: MAP_OX + x * MAP_SCALE, y: MAP_OY + y * MAP_SCALE };
}
export function screenToMap(x, y) {
  return { x: (x - MAP_OX) / MAP_SCALE, y: (y - MAP_OY) / MAP_SCALE };
}

function hash(n) {
  let h = (n * 2654435761) >>> 0;
  h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); h ^= h >>> 15;
  return (h >>> 0) / 4294967296;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, s, x, y, size, color, align = 'left', bold = false) {
  ctx.fillStyle = color;
  ctx.font = `${bold ? 'bold ' : ''}${size}px "Segoe UI", system-ui, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'top';
  ctx.fillText(s, x, y);
}

function wrapText(ctx, s, x, y, maxW, size, color, lineH) {
  ctx.fillStyle = color;
  ctx.font = `${size}px "Segoe UI", system-ui, sans-serif`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  const words = String(s).split(' ');
  let line = '';
  let cy = y;
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxW && line) {
      ctx.fillText(line, x, cy);
      line = w;
      cy += lineH;
    } else {
      line = test;
    }
  }
  if (line) ctx.fillText(line, x, cy);
  return cy + lineH;
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const renderer = { buttons: [], time: 0 };

  function drawBackground(t) {
    ctx.fillStyle = BG;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    // Deterministic starfield: 220 stars, a few twinkling.
    for (let i = 0; i < 220; i += 1) {
      const x = hash(i * 3 + 1) * VIEW_W;
      const y = hash(i * 3 + 2) * VIEW_H;
      const tw = 0.35 + 0.65 * Math.abs(Math.sin(t * 0.7 + i));
      const s = hash(i * 3 + 3);
      ctx.fillStyle = s > 0.9 ? `rgba(255, 215, 106, ${tw})` : `rgba(223, 232, 255, ${tw * 0.8})`;
      const r = s > 0.96 ? 2 : 1;
      ctx.fillRect(x, y, r, r);
    }
    // A faint nebula wash.
    const g = ctx.createRadialGradient(980, 150, 20, 980, 150, 420);
    g.addColorStop(0, 'rgba(90, 60, 160, 0.14)');
    g.addColorStop(1, 'rgba(90, 60, 160, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }

  function button(id, x, y, w, h, label, opts = {}) {
    const hover = opts.hover && opts.hover.x >= x && opts.hover.x <= x + w
      && opts.hover.y >= y && opts.hover.y <= y + h;
    const disabled = !!opts.disabled;
    ctx.fillStyle = disabled ? 'rgba(60, 70, 95, 0.7)' : hover ? '#1d3a5f' : '#14263f';
    ctx.strokeStyle = disabled ? '#3a4763' : hover ? ACCENT : PANEL_EDGE;
    ctx.lineWidth = 1.5;
    roundRect(ctx, x, y, w, h, 6);
    ctx.fill();
    ctx.stroke();
    text(ctx, label, x + w / 2, y + h / 2 - 8, opts.size || 15, disabled ? MUTED : opts.color || TEXT, 'center', !!opts.bold);
    renderer.buttons.push({ id, x, y, w, h, disabled: !!disabled });
    return hover && !disabled;
  }

  function bar(x, y, w, h, frac, color, label) {
    ctx.fillStyle = 'rgba(255,255,255,0.10)';
    roundRect(ctx, x, y, w, h, 3);
    ctx.fill();
    ctx.fillStyle = color;
    const fw = Math.max(0, Math.min(1, frac)) * w;
    if (fw > 0) { roundRect(ctx, x, y, fw, h, 3); ctx.fill(); }
    ctx.strokeStyle = 'rgba(255,255,255,0.25)';
    ctx.lineWidth = 1;
    roundRect(ctx, x, y, w, h, 3);
    ctx.stroke();
    if (label) text(ctx, label, x + w / 2, y - 1, 11, TEXT, 'center', true);
  }

  // ---- HUD: fuel, credits, hull, cargo, day, rank, score — always on top ----
  function drawHUD(state) {
    ctx.fillStyle = 'rgba(5, 9, 20, 0.88)';
    ctx.fillRect(0, 0, VIEW_W, 46);
    ctx.fillStyle = PANEL_EDGE;
    ctx.fillRect(0, 46, VIEW_W, 1);
    const rank = RANKS[state.rankShown ?? 0];
    text(ctx, `VOIDFARER`, 16, 14, 16, GOLD, 'left', true);
    text(ctx, rank, 150, 15, 13, ACCENT, 'left', true);
    text(ctx, `SCORE ${state.score}`, 250, 15, 13, TEXT, 'left', true);
    // Fuel bar
    text(ctx, 'FUEL', 380, 8, 11, MUTED);
    bar(380, 22, 130, 12, state.fuel / 100, state.fuel < 25 ? BAD : '#ffb347', `${Math.floor(state.fuel)}`);
    text(ctx, 'HULL', 530, 8, 11, MUTED);
    bar(530, 22, 110, 12, state.hull / (state.hullMax || 100), state.hull < 30 ? BAD : GOOD, `${Math.floor(state.hull)}`);
    text(ctx, `CREDITS ${state.credits}`, 660, 15, 13, GOLD, 'left', true);
    const used = Object.values(state.cargo).reduce((a, b) => a + b, 0);
    text(ctx, `CARGO ${used}/${state.cargoMax}`, 800, 15, 13, TEXT, 'left', true);
    text(ctx, `DAY ${Math.floor(state.day)}`, 950, 15, 13, TEXT, 'left', true);
    text(ctx, systemById(state.systemId).name, 1050, 15, 13, ACCENT, 'left', true);
    text(ctx, 'L log · R factions · N mute', 1270, 15, 11, MUTED, 'right');
  }

  function drawTicker(state) {
    ctx.fillStyle = 'rgba(5, 9, 20, 0.88)';
    ctx.fillRect(0, VIEW_H - 30, VIEW_W, 30);
    ctx.fillStyle = PANEL_EDGE;
    ctx.fillRect(0, VIEW_H - 30, VIEW_W, 1);
    text(ctx, state.message, 16, VIEW_H - 22, 13, TEXT);
    text(ctx, 'WASD thrust · E scan · M mine · Space fire · F dock · Q star map · Esc pause', 1270, VIEW_H - 22, 11, MUTED, 'right');
  }

  // ---- planet / body art ----
  function drawBody(p, body, t, highlight) {
    const { x, y } = p;
    const r = body.size;
    ctx.save();
    ctx.translate(x, y);
    if (body.kind === 'gas') {
      const g = ctx.createLinearGradient(0, -r, 0, r);
      g.addColorStop(0, '#e8c890'); g.addColorStop(0.35, '#c98f5f');
      g.addColorStop(0.6, '#e8d8a8'); g.addColorStop(0.85, '#a8704a'); g.addColorStop(1, '#d8b078');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(120, 70, 30, 0.5)';
      for (let i = -2; i <= 2; i += 1) {
        ctx.beginPath();
        ctx.ellipse(0, i * r * 0.28, r * 0.96, r * 0.1, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    } else if (body.kind === 'ocean') {
      const g = ctx.createRadialGradient(-r * 0.3, -r * 0.3, r * 0.1, 0, 0, r);
      g.addColorStop(0, '#5fb8ff'); g.addColorStop(1, '#1455c8');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(90, 200, 120, 0.8)';
      ctx.beginPath(); ctx.ellipse(-r * 0.3, r * 0.1, r * 0.35, r * 0.2, 0.4, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(r * 0.35, -r * 0.35, r * 0.28, r * 0.16, -0.3, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.65)';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(0, 0, r * 0.75, 0.4, 1.4); ctx.stroke();
    } else if (body.kind === 'desert') {
      const g = ctx.createRadialGradient(-r * 0.3, -r * 0.3, r * 0.1, 0, 0, r);
      g.addColorStop(0, '#e8c07a'); g.addColorStop(1, '#a86a30');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(120, 70, 20, 0.55)';
      for (let i = -1; i <= 1; i += 1) {
        ctx.beginPath(); ctx.arc(0, i * r * 0.4, r * 0.8, 0.3, Math.PI - 0.3); ctx.stroke();
      }
    } else if (body.kind === 'ice') {
      const g = ctx.createRadialGradient(-r * 0.3, -r * 0.3, r * 0.1, 0, 0, r);
      g.addColorStop(0, '#eef8ff'); g.addColorStop(1, '#7fb8e8');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(60, 110, 180, 0.7)';
      ctx.beginPath(); ctx.moveTo(-r * 0.7, -r * 0.2); ctx.lineTo(r * 0.2, r * 0.5); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-r * 0.1, -r * 0.7); ctx.lineTo(r * 0.6, r * 0.1); ctx.stroke();
    } else if (body.kind === 'rocky') {
      const g = ctx.createRadialGradient(-r * 0.3, -r * 0.3, r * 0.1, 0, 0, r);
      g.addColorStop(0, '#9a8f80'); g.addColorStop(1, '#4a4238');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(0,0,0,0.25)';
      for (let i = 0; i < 5; i += 1) {
        ctx.beginPath();
        ctx.arc((hash(i + r) - 0.5) * r, (hash(i + r * 2) - 0.5) * r, r * 0.18, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (body.kind === 'volcanic') {
      const g = ctx.createRadialGradient(-r * 0.3, -r * 0.3, r * 0.1, 0, 0, r);
      g.addColorStop(0, '#5a2a20'); g.addColorStop(1, '#1e0f0c');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#ff7a2a';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(-r * 0.6, 0); ctx.lineTo(-r * 0.1, r * 0.3); ctx.lineTo(r * 0.4, -r * 0.2); ctx.stroke();
      ctx.fillStyle = '#ffb347';
      ctx.beginPath(); ctx.arc(r * 0.2, r * 0.4, r * 0.12, 0, Math.PI * 2); ctx.fill();
    } else if (body.kind === 'verdant') {
      const g = ctx.createRadialGradient(-r * 0.3, -r * 0.3, r * 0.1, 0, 0, r);
      g.addColorStop(0, '#7dd88a'); g.addColorStop(1, '#1e6b34');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(60, 140, 220, 0.75)';
      ctx.beginPath(); ctx.ellipse(r * 0.3, r * 0.2, r * 0.35, r * 0.2, 0.5, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.5)';
      ctx.beginPath(); ctx.arc(0, 0, r * 0.7, 2.2, 3.4); ctx.stroke();
    } else if (body.kind === 'asteroid') {
      ctx.fillStyle = '#8a8078';
      ctx.beginPath();
      for (let i = 0; i < 9; i += 1) {
        const a = (i / 9) * Math.PI * 2;
        const rr = r * (0.75 + hash(i + r * 7) * 0.45);
        const px = Math.cos(a) * rr, py = Math.sin(a) * rr;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(0,0,0,0.3)';
      ctx.beginPath(); ctx.arc(-r * 0.2, -r * 0.1, r * 0.2, 0, Math.PI * 2); ctx.fill();
    } else if (body.kind === 'anomaly') {
      const pulse = 0.6 + 0.4 * Math.sin(t * 2.4);
      ctx.strokeStyle = `rgba(192, 123, 255, ${pulse})`;
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(0, 0, r + 6 + pulse * 4, 0, Math.PI * 2); ctx.stroke();
      const g = ctx.createRadialGradient(0, 0, 1, 0, 0, r);
      g.addColorStop(0, '#e8d8ff'); g.addColorStop(1, '#6a3fb8');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(0, 0, r * 0.7, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.7)';
      ctx.beginPath(); ctx.arc(0, 0, r * 0.4, t, t + 4); ctx.stroke();
    } else if (body.kind === 'derelict') {
      ctx.fillStyle = '#7a7468';
      roundRect(ctx, -r, -r * 0.35, r * 2, r * 0.7, 4);
      ctx.fill();
      ctx.fillStyle = '#4a463c';
      ctx.fillRect(-r * 0.4, -r * 0.6, r * 0.5, r * 0.25);
      ctx.strokeStyle = '#c8a860';
      ctx.beginPath(); ctx.moveTo(-r * 0.9, r * 0.35); ctx.lineTo(-r * 1.2, r * 0.7); ctx.stroke();
      ctx.fillStyle = '#ff5a4a';
      ctx.beginPath(); ctx.arc(r * 0.5, 0, 2.5 + Math.sin(t * 5) * 1.2, 0, Math.PI * 2); ctx.fill();
    } else if (body.kind === 'station') {
      ctx.strokeStyle = '#c8ccd4';
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke();
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(0, 0, r * 0.55, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-r, 0); ctx.lineTo(r, 0);
      ctx.moveTo(0, -r); ctx.lineTo(0, r);
      ctx.stroke();
      ctx.fillStyle = '#ffd76a';
      ctx.beginPath(); ctx.arc(0, -r, 3, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(r, 0, 2.5 + Math.sin(t * 4) * 1, 0, Math.PI * 2); ctx.fill();
    } else if (body.kind === 'relic') {
      const g = ctx.createLinearGradient(-r, -r, r, r);
      g.addColorStop(0, '#2a2a33'); g.addColorStop(1, '#050508');
      ctx.fillStyle = g;
      ctx.fillRect(-r * 0.35, -r, r * 0.7, r * 2);
      ctx.strokeStyle = `rgba(255, 215, 106, ${0.5 + 0.4 * Math.sin(t * 1.8)})`;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(-r * 0.35, -r, r * 0.7, r * 2);
    }
    // Orbit ring + label + scan state.
    if (highlight) {
      ctx.strokeStyle = highlight === 'scan' ? ACCENT : GOLD;
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 4]);
      ctx.beginPath(); ctx.arc(0, 0, r + 10, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.restore();
    text(ctx, body.name, x, y + r + 6, 12, TEXT, 'center', true);
  }

  function drawShip(x, y, angle, thrusting, t) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    if (thrusting) {
      const fl = 12 + Math.sin(t * 30) * 4;
      ctx.fillStyle = '#ff9a3c';
      ctx.beginPath();
      ctx.moveTo(-12, -5); ctx.lineTo(-12 - fl, 0); ctx.lineTo(-12, 5);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ffe9a8';
      ctx.beginPath();
      ctx.moveTo(-12, -3); ctx.lineTo(-12 - fl * 0.6, 0); ctx.lineTo(-12, 3);
      ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = '#e8eefc';
    ctx.beginPath();
    ctx.moveTo(18, 0); ctx.lineTo(-12, -11); ctx.lineTo(-6, 0); ctx.lineTo(-12, 11);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = ACCENT;
    ctx.beginPath(); ctx.arc(2, 0, 3.5, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  function drawPirate(x, y, angle) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.fillStyle = '#ff5a4a';
    ctx.beginPath();
    ctx.moveTo(16, 0); ctx.lineTo(-11, -10); ctx.lineTo(-5, 0); ctx.lineTo(-11, 10);
    ctx.closePath(); ctx.fill();
    ctx.restore();
  }

  // ---- screens ----

  function drawTitle(state, ui) {
    drawBackground(renderer.time);
    text(ctx, 'V O I D F A R E R', VIEW_W / 2, 150, 64, GOLD, 'center', true);
    text(ctx, 'A survey of twenty-four stars, seventy-three worlds, and everything they hide.', VIEW_W / 2, 230, 18, TEXT, 'center');
    text(ctx, 'Pilot the survey ship Kestrel. Scan worlds, mine their riches, take missions,', VIEW_W / 2, 262, 15, MUTED, 'center');
    text(ctx, 'earn the trust of three factions, and chart every system to complete the Grand Survey.', VIEW_W / 2, 284, 15, MUTED, 'center');
    const pulse = 0.6 + 0.4 * Math.sin(renderer.time * 3);
    ctx.fillStyle = `rgba(127, 231, 255, ${pulse})`;
    text(ctx, 'CLICK OR PRESS ENTER TO BEGIN', VIEW_W / 2, 350, 20, `rgba(127, 231, 255, ${pulse})`, 'center', true);
    if (state.best > 0) text(ctx, `Best score: ${state.best}`, VIEW_W / 2, 400, 15, GOLD, 'center', true);
    text(ctx, 'WASD / arrows — thrust    E — scan    M — mine    Space / click — fire    F — dock    Q — star map    L — log    R — factions', VIEW_W / 2, 480, 14, MUTED, 'center');
    text(ctx, 'Fuel is life: every jump and every burn spends it. Stations sell fuel, buy cargo, and post missions.', VIEW_W / 2, 510, 14, MUTED, 'center');
    text(ctx, '24 star systems · 73 bodies · 24 missions · 8 ranks · 3 factions · 6 ship systems · 12 travel events', VIEW_W / 2, 560, 13, ACCENT, 'center');
    button('start', VIEW_W / 2 - 130, 600, 260, 44, 'BEGIN THE SURVEY', { hover: ui.mouse, bold: true });
  }

  function drawMap(state, ui) {
    text(ctx, 'STAR MAP', 40, 58, 22, GOLD, 'left', true);
    text(ctx, 'Click a system, then Jump. Fuel and days are the price of every route.', 200, 64, 13, MUTED, 'left');
    const here = systemById(state.systemId);
    const hp = mapToScreen(here.x, here.y);
    // Route lines from the current system to the others.
    ctx.strokeStyle = 'rgba(127, 231, 255, 0.18)';
    ctx.lineWidth = 1;
    for (const s of SYSTEMS) {
      if (s.id === state.systemId) continue;
      const p = mapToScreen(s.x, s.y);
      ctx.beginPath(); ctx.moveTo(hp.x, hp.y); ctx.lineTo(p.x, p.y); ctx.stroke();
    }
    SYSTEMS.forEach((s, i) => {
      const p = mapToScreen(s.x, s.y);
      const st = state.systems[s.id];
      const isHere = s.id === state.systemId;
      const isSel = s.id === state.selectedSystem;
      const charted = s.bodies.every((b) => st.bodies[b.id].scanned);
      // Star glow.
      const g = ctx.createRadialGradient(p.x, p.y, 1, p.x, p.y, 26);
      g.addColorStop(0, s.starColor);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(p.x, p.y, 26, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = s.starColor;
      ctx.beginPath(); ctx.arc(p.x, p.y, isHere ? 9 : 7, 0, Math.PI * 2); ctx.fill();
      if (isHere) {
        ctx.strokeStyle = GOLD; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(p.x, p.y, 15, 0, Math.PI * 2); ctx.stroke();
      }
      if (isSel) {
        ctx.strokeStyle = ACCENT; ctx.lineWidth = 2;
        ctx.setLineDash([5, 3]);
        ctx.beginPath(); ctx.arc(p.x, p.y, 21, 0, Math.PI * 2); ctx.stroke();
        ctx.setLineDash([]);
      }
      // With 24 systems the map is crowded: alternate the label above and
      // below the star so neighbouring names do not collide.
      const labelAbove = i % 2 === 1;
      const mark = charted ? '✓' : st.visited ? '◐' : '';
      if (mark) {
        text(ctx, mark, p.x + 13, labelAbove ? p.y + 2 : p.y - 20, 12, charted ? GOOD : MUTED, 'left', true);
      }
      text(ctx, s.name, p.x, labelAbove ? p.y - 28 : p.y + 14, 12, isSel ? ACCENT : TEXT, 'center', isSel || isHere);
      renderer.buttons.push({ id: `system:${s.id}`, x: p.x - 46, y: p.y - 28, w: 92, h: 56 });
    });
    // Info panel for the selected system.
    const sel = systemById(state.selectedSystem);
    const selState = state.systems[sel.id];
    const scanned = sel.bodies.filter((b) => selState.bodies[b.id].scanned).length;
    ctx.fillStyle = PANEL;
    ctx.strokeStyle = PANEL_EDGE;
    roundRect(ctx, 40, 640, 760, 44, 8); ctx.fill(); ctx.stroke();
    text(ctx, `${sel.name} — ${sel.star}`, 56, 650, 14, TEXT, 'left', true);
    text(ctx, `${scanned}/${sel.bodies.length} bodies charted · ${sel.flavor}`, 56, 668, 12, MUTED, 'left');
    const cost = ui.fuelCost(sel.id);
    const canJump = state.fuel >= cost && sel.id !== state.systemId;
    button('jump', 820, 640, 180, 44, sel.id === state.systemId ? 'YOU ARE HERE' : `JUMP — ${cost} FUEL`, {
      hover: ui.mouse, disabled: !canJump, bold: true,
    });
    button('fly', 1010, 640, 180, 44, 'FLY CURRENT SYSTEM', { hover: ui.mouse, bold: true });
    // Jump cost line sits ABOVE the button row: at y=618 it collided with the
    // FACTIONS button (1010..1190, 596..632), which painted over all but the
    // tail ("…ays"). Right-aligned at the buttons' right edge, clear of them.
    text(ctx, `Jump: ${cost} fuel · ${(ui.travelDays(state.systemId, sel.id)).toFixed(1)} days`, 1190, 580, 12, MUTED, 'right');
    button('factions', 1010, 596, 180, 36, 'FACTIONS [R]', { hover: ui.mouse });
    // Stranded on the map with no affordable jump: the rescue tug is the way out.
    let cheapest = Infinity;
    for (const s of SYSTEMS) {
      if (s.id !== state.systemId) cheapest = Math.min(cheapest, ui.fuelCost(s.id));
    }
    if (state.fuel < cheapest && state.credits >= 120) {
      button('rescue', 820, 596, 200, 36, 'RESCUE TUG — 120 CR', { hover: ui.mouse, bold: true });
      text(ctx, 'No jump in reach — the tug brings 25 fuel.', 1030, 606, 12, BAD, 'left');
    }
  }

  function drawSystem(state, world, ui) {
    const ship = state.ship;
    const cx = VIEW_W / 2 - ship.x;
    const cy = 383 - ship.y;
    const sys = systemById(state.systemId);
    // The star, at the centre of the system.
    ctx.save();
    ctx.translate(cx, cy);
    const g = ctx.createRadialGradient(0, 0, 4, 0, 0, 130);
    g.addColorStop(0, sys.starColor);
    g.addColorStop(0.25, sys.starColor + '66');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(0, 0, 130, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = sys.starColor;
    ctx.beginPath(); ctx.arc(0, 0, 26, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.beginPath(); ctx.arc(-6, -6, 10, 0, Math.PI * 2); ctx.fill();
    text(ctx, sys.star, 0, 34, 12, MUTED, 'center', true);
    // Orbit rings.
    ctx.strokeStyle = 'rgba(143, 163, 200, 0.16)';
    ctx.lineWidth = 1;
    for (const b of sys.bodies) {
      ctx.beginPath(); ctx.arc(0, 0, b.orbit, 0, Math.PI * 2); ctx.stroke();
    }
    // Bodies.
    for (const b of sys.bodies) {
      const p = world.bodyPos(b.id);
      const st = state.systems[sys.id].bodies[b.id];
      const near = Math.hypot(ship.x - p.x, ship.y - p.y) - b.size;
      const hl = state.scan && state.scan.bodyId === b.id ? 'scan'
        : state.mine && state.mine.bodyId === b.id ? 'mine'
        : near < 130 ? 'near' : null;
      drawBody(p, b, renderer.time, hl);
      if (st.scanned) {
        ctx.fillStyle = GOOD;
        ctx.beginPath(); ctx.arc(p.x + b.size * 0.7, p.y - b.size * 0.7, 4, 0, Math.PI * 2); ctx.fill();
        text(ctx, '✓', p.x + b.size * 0.7 - 4, p.y - b.size * 0.7 - 4, 9, '#06210f', 'left', true);
      }
      if (b.kind === 'station') {
        text(ctx, 'DOCK [F]', p.x, p.y + b.size + 22, 11, GOLD, 'center', true);
      }
    }
    // Asteroid rocks.
    ctx.fillStyle = '#8a8078';
    for (const r of world.rocks) {
      ctx.beginPath(); ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2); ctx.fill();
    }
    // Pirates and bolts.
    for (const p of world.pirates) drawPirate(p.x, p.y, p.angle);
    for (const b of world.bolts) {
      ctx.fillStyle = b.from === 'ship' ? ACCENT : '#ff5a4a';
      ctx.beginPath(); ctx.arc(b.x, b.y, 3.5, 0, Math.PI * 2); ctx.fill();
    }
    // Scan / mine progress rings around the ship.
    if (state.scan) {
      ctx.strokeStyle = ACCENT; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(ship.x, ship.y, 30, -Math.PI / 2, -Math.PI / 2 + state.scan.progress * Math.PI * 2); ctx.stroke();
      text(ctx, 'SCANNING…', ship.x, ship.y - 44, 12, ACCENT, 'center', true);
    }
    if (state.mine) {
      ctx.strokeStyle = GOLD; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(ship.x, ship.y, 30, -Math.PI / 2, -Math.PI / 2 + state.mine.progress * Math.PI * 2); ctx.stroke();
      text(ctx, 'MINING…', ship.x, ship.y - 44, 12, GOLD, 'center', true);
    }
    drawShip(ship.x, ship.y, ship.angle, !!state.thrusting, renderer.time);
    ctx.restore();

    // Nearest-body readout + actions.
    const near = world.nearestBody(400);
    ctx.fillStyle = PANEL;
    ctx.strokeStyle = PANEL_EDGE;
    roundRect(ctx, 16, 640, 700, 44, 8); ctx.fill(); ctx.stroke();
    if (near) {
      const st = state.systems[sys.id].bodies[near.body.id];
      const res = Object.keys(near.body.res || {}).map((k) => RESOURCE_NAMES[k]).join(', ') || '—';
      text(ctx, `${near.body.name} — ${near.body.kind}${st.scanned ? ' · charted' : ' · uncharted'}`, 30, 650, 14, TEXT, 'left', true);
      text(ctx, `${near.body.flavor}  ·  Resources: ${res}${st.remaining !== undefined && near.body.yield ? ` · ${st.remaining} left` : ''}`, 30, 668, 12, MUTED, 'left');
      if (!st.scanned) button('scan', 730, 646, 110, 32, 'SCAN [E]', { hover: ui.mouse, disabled: near.d > ui.scanRange(), bold: true });
      if (Object.keys(near.body.res || {}).length > 0) {
        button('mine', 850, 646, 110, 32, 'MINE [M]', { hover: ui.mouse, disabled: near.d > 90 || st.remaining <= 0, bold: true });
      }
      if (near.body.kind === 'station') button('dock', 970, 646, 110, 32, 'DOCK [F]', { hover: ui.mouse, bold: true });
    } else {
      text(ctx, 'Open space. Fly toward a world to scan it — or press Q to return to the star map.', 30, 656, 13, MUTED, 'left');
    }
    button('map', 1090, 646, 170, 32, 'STAR MAP [Q]', { hover: ui.mouse });
  }

  // Why a mission cannot be taken yet, or '' when it can.
  function missionLock(state, m) {
    if (m.requires && state.missions[m.requires] !== 'done') {
      const prev = MISSIONS.find((x) => x.id === m.requires);
      return `NEEDS: ${prev ? prev.title : m.requires}`;
    }
    if (m.needsStanding) {
      for (const [f, need] of Object.entries(m.needsStanding)) {
        if ((state.rep[f] || 0) < need) return `NEEDS ${factionById(f).name} ${need}`;
      }
    }
    return '';
  }

  function drawStation(state, ui) {
    const st = systemById(state.systemId).bodies.find((b) => b.id === state.dockedStation);
    text(ctx, st ? st.name.toUpperCase() : 'STATION', 40, 58, 22, GOLD, 'left', true);
    text(ctx, 'Refuel, repair, sell the hold, fit upgrades, and take work from the board.', 40, 86, 13, MUTED, 'left');
    const price = ui.fuelPrice ? ui.fuelPrice() : FUEL_PRICE;
    // Left: services.
    ctx.fillStyle = PANEL; ctx.strokeStyle = PANEL_EDGE;
    roundRect(ctx, 40, 110, 560, 250, 10); ctx.fill(); ctx.stroke();
    text(ctx, 'SERVICES', 60, 126, 15, ACCENT, 'left', true);
    text(ctx, `Fuel ${Math.floor(state.fuel)}/100 — ${price} credit${price === 1 ? '' : 's'} a unit${state.rep.miners >= 3 ? ' (Free Miners discount)' : ''}`, 60, 156, 14, TEXT, 'left');
    button('fuel10', 60, 178, 120, 32, '+10 FUEL', { hover: ui.mouse, disabled: state.credits < price * 10 || state.fuel >= 100 });
    button('fuelFull', 190, 178, 120, 32, 'FILL TANK', { hover: ui.mouse, disabled: state.credits < price || state.fuel >= 100 });
    text(ctx, `Hull ${Math.floor(state.hull)}/${state.hullMax} — 1 credit per 2 hull`, 60, 226, 14, TEXT, 'left');
    button('repair', 60, 248, 120, 32, 'REPAIR ALL', { hover: ui.mouse, disabled: state.credits < 1 || state.hull >= state.hullMax });
    const used = Object.values(state.cargo).reduce((a, b) => a + b, 0);
    const value = Object.entries(state.cargo).reduce((a, [k, n]) => a + n * PRICES[k], 0);
    text(ctx, `Cargo hold: ${used}/${state.cargoMax} units — worth ${value} credits`, 60, 296, 14, TEXT, 'left');
    button('sell', 60, 318, 160, 32, `SELL ALL (+${value})`, { hover: ui.mouse, disabled: value <= 0, bold: true });
    // Upgrades: six systems now, so the panel runs taller.
    ctx.fillStyle = PANEL; ctx.strokeStyle = PANEL_EDGE;
    roundRect(ctx, 620, 110, 620, 290, 10); ctx.fill(); ctx.stroke();
    text(ctx, 'SHIP UPGRADES', 640, 126, 15, ACCENT, 'left', true);
    let uy = 152;
    for (const [key, up] of Object.entries(ui.upgrades)) {
      const level = state.upgrades[key];
      const maxed = level >= 3;
      const cost = maxed ? 0 : up.costs[level];
      text(ctx, `${up.name} Mk ${level}`, 640, uy, 14, TEXT, 'left', true);
      text(ctx, up.blurb, 800, uy, 12, MUTED, 'left');
      button(`up:${key}`, 1080, uy - 4, 140, 28, maxed ? 'MAXED' : `BUY Mk ${level + 1} — ${cost}`, {
        hover: ui.mouse, disabled: maxed || state.credits < cost,
      });
      uy += 40;
    }
    // Mission board.
    ctx.fillStyle = PANEL; ctx.strokeStyle = PANEL_EDGE;
    roundRect(ctx, 40, 412, 1200, 224, 10); ctx.fill(); ctx.stroke();
    text(ctx, 'MISSION BOARD', 60, 428, 15, ACCENT, 'left', true);
    const active = MISSIONS.filter((m) => state.missions[m.id] === 'active');
    const avail = MISSIONS.filter((m) => state.missions[m.id] === 'available');
    const done = MISSIONS.filter((m) => state.missions[m.id] === 'done');
    text(ctx, `Active ${active.length} · Available ${avail.length} · Done ${done.length} · Factions pay +25% at standing 3`, 220, 430, 12, MUTED, 'left');
    let my = 456;
    const shown = [...active, ...avail].slice(0, 5);
    for (const m of shown) {
      const status = state.missions[m.id];
      const lock = status === 'available' ? missionLock(state, m) : '';
      text(ctx, m.title, 60, my, 14, status === 'active' ? GOLD : TEXT, 'left', true);
      text(ctx, m.faction ? `[${factionById(m.faction).name}] ` : '', 250, my, 11, ACCENT, 'left');
      text(ctx, m.blurb, 420, my, 12, MUTED, 'left');
      text(ctx, `${m.reward} cr`, 1060, my, 13, GOLD, 'left', true);
      if (status === 'available' && lock) {
        text(ctx, lock, 1140, my, 11, BAD, 'left', true);
      } else if (status === 'available') {
        button(`mission:${m.id}`, 1140, my - 4, 90, 26, 'ACCEPT', { hover: ui.mouse });
      } else if (m.kind === 'deliver') {
        const ready = state.cargo[m.res] >= m.n;
        button(`turnin:${m.id}`, 1140, my - 4, 90, 26, ready ? 'TURN IN' : `${state.cargo[m.res]}/${m.n}`, {
          hover: ui.mouse, disabled: !ready,
        });
      } else {
        text(ctx, 'IN PROGRESS', 1140, my, 12, ACCENT, 'left', true);
      }
      my += 34;
    }
    if (shown.length === 0) text(ctx, 'No missions left. The board is clear — the Grand Survey is done.', 60, my, 13, GOOD, 'left');
    button('undock', 40, 646, 220, 40, 'UNDOCK — BACK TO SPACE', { hover: ui.mouse, bold: true });
    button('factions', 1020, 646, 220, 40, 'FACTIONS [R]', { hover: ui.mouse });
    text(ctx, 'Tip: scan everything, sell often, and keep fuel above a quarter tank.', 280, 658, 12, MUTED, 'left');
  }

  function drawLog(state) {
    ctx.fillStyle = 'rgba(3, 6, 14, 0.72)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.fillStyle = PANEL; ctx.strokeStyle = PANEL_EDGE;
    roundRect(ctx, 700, 60, 540, 600, 10); ctx.fill(); ctx.stroke();
    text(ctx, 'DISCOVERY LOG', 724, 76, 18, GOLD, 'left', true);
    text(ctx, `${state.discoveries} discoveries · ${state.systemsCharted}/24 systems charted · ${state.kills} pirates down`, 724, 104, 12, MUTED, 'left');
    const active = MISSIONS.filter((m) => state.missions[m.id] === 'active');
    text(ctx, `Missions active: ${active.map((m) => m.title).join(', ') || 'none'}`, 724, 124, 12, ACCENT, 'left');
    text(ctx, `Standing: Survey ${state.rep.survey} · Miners ${state.rep.miners} · Choir ${state.rep.choir}`, 724, 142, 12, GOLD, 'left');
    let y = 168;
    ctx.save();
    ctx.beginPath(); ctx.rect(716, 164, 508, 480); ctx.clip();
    for (const entry of state.log) {
      if (y > 630) break;
      const line = `Day ${Math.floor(entry.day)} — ${entry.text}`;
      y = wrapText(ctx, line, 724, y, 492, 12.5, TEXT, 17) + 2;
    }
    ctx.restore();
    text(ctx, 'L or click outside to close', 724, 636, 12, MUTED, 'left');
  }

  // ---- faction / reputation panel ----
  function drawFactions(state) {
    ctx.fillStyle = 'rgba(3, 6, 14, 0.72)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.fillStyle = PANEL; ctx.strokeStyle = GOLD;
    roundRect(ctx, 340, 110, 600, 440, 12); ctx.fill(); ctx.stroke();
    text(ctx, 'FACTIONS OF THE SURVEY', 640, 134, 20, GOLD, 'center', true);
    text(ctx, 'Finish a faction’s missions to earn its standing. Standing pays.', 640, 164, 13, MUTED, 'center');
    let y = 200;
    for (const f of FACTIONS) {
      const standing = state.rep[f.id] || 0;
      const done = MISSIONS.filter((m) => m.faction === f.id && state.missions[m.id] === 'done').length;
      const total = MISSIONS.filter((m) => m.faction === f.id).length;
      text(ctx, f.name, 380, y, 16, ACCENT, 'left', true);
      text(ctx, `Standing ${standing}`, 820, y, 16, standing >= 3 ? GOOD : GOLD, 'right', true);
      text(ctx, f.blurb, 380, y + 24, 13, TEXT, 'left');
      text(ctx, f.perk, 380, y + 46, 12, standing >= 3 ? GOOD : MUTED, 'left');
      text(ctx, `Missions done: ${done}/${total}${standing >= 3 ? ' · bonus active' : ''}`, 380, y + 68, 12, MUTED, 'left');
      y += 104;
    }
    text(ctx, 'At standing 3 a faction’s missions pay +25% on top of their perk.', 640, y + 8, 12, GOLD, 'center');
    text(ctx, 'R or click outside to close', 640, 516, 12, MUTED, 'center');
  }

  function drawEvent(state, ui) {
    const ev = state.event;
    ctx.fillStyle = 'rgba(3, 6, 14, 0.72)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.fillStyle = PANEL; ctx.strokeStyle = GOLD;
    roundRect(ctx, 340, 200, 600, 300, 12); ctx.fill(); ctx.stroke();
    text(ctx, ev.title.toUpperCase(), 640, 224, 22, GOLD, 'center', true);
    wrapText(ctx, ev.text, 380, 262, 520, 15, TEXT, 22);
    let y = 350;
    ev.choices.forEach((c, i) => {
      button(`event:${i}`, 380, y, 520, 44, `${i + 1}. ${c.label}  (${c.hint})`, { hover: ui.mouse, bold: true });
      y += 56;
    });
  }

  function drawOver(state, ui) {
    drawBackground(renderer.time);
    text(ctx, 'SHIP LOST', VIEW_W / 2, 180, 56, BAD, 'center', true);
    wrapText(ctx, state.gameOverReason, VIEW_W / 2 - 300, 260, 600, 16, TEXT, 22);
    text(ctx, `Score ${state.score} · ${state.discoveries} discoveries · ${state.systemsCharted}/24 systems charted · Day ${Math.floor(state.day)}`, VIEW_W / 2, 360, 15, MUTED, 'center');
    text(ctx, `Best score: ${state.best}`, VIEW_W / 2, 392, 15, GOLD, 'center');
    button('restart', VIEW_W / 2 - 110, 440, 220, 44, 'FLY AGAIN [ENTER]', { hover: ui.mouse, bold: true });
  }

  function drawWin(state, ui) {
    drawBackground(renderer.time);
    text(ctx, 'VOIDFARER', VIEW_W / 2, 150, 56, GOLD, 'center', true);
    text(ctx, 'THE GRAND SURVEY IS COMPLETE', VIEW_W / 2, 220, 24, ACCENT, 'center', true);
    text(ctx, 'All twenty-four systems charted. Every world, every anomaly, every whisper — logged.', VIEW_W / 2, 262, 15, TEXT, 'center');
    text(ctx, 'The Kestrel comes home with the finest charts the survey has ever seen.', VIEW_W / 2, 288, 15, TEXT, 'center');
    text(ctx, `Final score ${state.score} · ${state.discoveries} discoveries · ${MISSIONS.filter((m) => state.missions[m.id] === 'done').length} missions done · Day ${Math.floor(state.day)}`, VIEW_W / 2, 350, 15, MUTED, 'center');
    text(ctx, `Best score: ${state.best}`, VIEW_W / 2, 382, 15, GOLD, 'center');
    button('restart', VIEW_W / 2 - 110, 430, 220, 44, 'SURVEY AGAIN [ENTER]', { hover: ui.mouse, bold: true });
  }

  function draw(state, world, ui, t) {
    renderer.time = t;
    renderer.buttons = [];
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    if (state.screen === SCREEN_TITLE) drawTitle(state, ui);
    else if (state.screen === SCREEN_MAP) { drawBackground(t); drawHUD(state); drawMap(state, ui); drawTicker(state); }
    else if (state.screen === SCREEN_SYSTEM) { drawBackground(t); drawHUD(state); drawSystem(state, world, ui); drawTicker(state); }
    else if (state.screen === SCREEN_STATION) { drawBackground(t); drawHUD(state); drawStation(state, ui); drawTicker(state); }
    else if (state.screen === SCREEN_OVER) drawOver(state, ui);
    else if (state.screen === SCREEN_WIN) drawWin(state, ui);
    if (ui.showLog && state.screen !== SCREEN_TITLE) drawLog(state);
    if (ui.showFactions && state.screen !== SCREEN_TITLE) drawFactions(state);
    if (ui.paused && state.screen !== SCREEN_TITLE) {
      ctx.fillStyle = 'rgba(3, 6, 14, 0.6)';
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);
      text(ctx, 'PAUSED', VIEW_W / 2, 320, 40, TEXT, 'center', true);
      text(ctx, 'Esc to resume', VIEW_W / 2, 380, 15, MUTED, 'center');
    }
    if (state.event) drawEvent(state, ui);
    return renderer.buttons;
  }

  return {
    draw, mapToScreen, screenToMap,
    // The buttons the last draw painted (read by the loop's click handler).
    get buttons() { return renderer.buttons; },
  };
}
