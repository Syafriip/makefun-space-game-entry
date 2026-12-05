// Rendering: one canvas, 1280×720, every frame painted from state. The nebula
// and starfield are pre-rendered once from the seed; planets, the ship, her
// engine trail and the scan ring are drawn live, so a screenshot is always a
// real frame of the game being played.
import { createRandom } from './random.js';
import { PLANET_TYPES, SECTORS, sectorCharted } from './world.js';
import { planetPositionOf } from './scan.js';
import { discoveryPosition } from './discoveries.js';

export const W = 1280;
export const H = 720;

const MAP = { x0: 16, y0: 56, w: 920, h: 640 };
const mx = (x) => MAP.x0 + (x / 1150) * MAP.w;
const my = (y) => MAP.y0 + (y / 700) * MAP.h;

export function createRenderer(canvas) {
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  const nebula = buildNebula();

  function buildNebula() {
    const off = document.createElement('canvas');
    off.width = W;
    off.height = H;
    const c = off.getContext('2d');
    c.fillStyle = '#04060e';
    c.fillRect(0, 0, W, H);
    const rng = createRandom(777);
    const blobs = [
      ['#1d2a55', 0.55], ['#3a1f5c', 0.5], ['#0f3a44', 0.5],
      ['#4a2140', 0.42], ['#14224e', 0.5], ['#233d2e', 0.35],
    ];
    for (const [color, alpha] of blobs) {
      const x = rng() * W;
      const y = rng() * H;
      const r = 180 + rng() * 260;
      const g = c.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, hexA(color, alpha));
      g.addColorStop(1, hexA(color, 0));
      c.fillStyle = g;
      c.fillRect(0, 0, W, H);
    }
    for (let i = 0; i < 420; i += 1) {
      const x = rng() * W;
      const y = rng() * H;
      const s = rng();
      c.fillStyle = s > 0.97 ? '#ffe9b0' : s > 0.9 ? '#bcd6ff' : '#ffffff';
      c.globalAlpha = 0.25 + rng() * 0.65;
      c.fillRect(x, y, s > 0.97 ? 2 : 1, s > 0.97 ? 2 : 1);
    }
    c.globalAlpha = 1;
    return off;
  }

  function hexA(hex, a) {
    const r = Number.parseInt(hex.slice(1, 3), 16);
    const g = Number.parseInt(hex.slice(3, 5), 16);
    const b = Number.parseInt(hex.slice(5, 7), 16);
    return `rgba(${r},${g},${b},${a})`;
  }

  function drawStar(cx, cy, radius, color) {
    const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius * 3);
    g.addColorStop(0, color);
    g.addColorStop(0.35, hexA(color, 0.55));
    g.addColorStop(1, hexA(color, 0));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy, radius * 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff8e0';
    ctx.beginPath();
    ctx.arc(cx, cy, radius * 0.55, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawPlanet(px, py, planet, selected) {
    const type = PLANET_TYPES[planet.type];
    if (planet.ring) {
      ctx.strokeStyle = 'rgba(220,200,160,0.75)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(px, py, planet.radius * 1.9, planet.radius * 0.55, -0.35, 0, Math.PI * 2);
      ctx.stroke();
    }
    const g = ctx.createRadialGradient(px - planet.radius * 0.3, py - planet.radius * 0.3, 1, px, py, planet.radius);
    g.addColorStop(0, lighten(type.color));
    g.addColorStop(1, type.color);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(px, py, planet.radius, 0, Math.PI * 2);
    ctx.fill();
    if (!planet.scanned) {
      ctx.strokeStyle = 'rgba(232,179,74,0.9)';
      ctx.setLineDash([4, 4]);
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(px, py, planet.radius + 7, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.fillStyle = planet.scanned ? '#dfe6f2' : '#e8b34a';
    ctx.font = '600 12px system-ui, sans-serif';
    ctx.textAlign = 'center';
    // While the scan ring is on a planet the ring's own label names it.
    if (!selected) ctx.fillText(planet.name, px, py - planet.radius - 12);
    if (selected) {
      ctx.strokeStyle = '#e8b34a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(px, py, planet.radius + 14, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  function drawShip(x, y, angle, thrusting, time) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    if (thrusting) {
      const flick = 14 + Math.sin(time * 40) * 5;
      ctx.fillStyle = '#ffb347';
      ctx.beginPath();
      ctx.moveTo(-12, 5);
      ctx.lineTo(-12 - flick, 0);
      ctx.lineTo(-12, -5);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = '#dfe6f2';
    ctx.beginPath();
    ctx.moveTo(18, 0);
    ctx.lineTo(-12, 9);
    ctx.lineTo(-7, 0);
    ctx.lineTo(-12, -9);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#e8b34a';
    ctx.beginPath();
    ctx.arc(6, 0, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawTrail(ship, camX, camY) {
    if (ship.trail.length < 2) return;
    ctx.strokeStyle = 'rgba(255,179,71,0.5)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i < ship.trail.length; i += 1) {
      const p = ship.trail[i];
      const x = p.x + camX;
      const y = p.y + camY;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  function drawMap(state) {
    ctx.drawImage(nebula, 0, 0);
    // Sector bands. Each sector carries its own colour language, so the
    // three zones read as different places even shrunk to a thumbnail:
    // The Shallows in survey blue, The Veil Deep in violet, The Far Reach
    // in ember. The wash is the map's identity, not decoration.
    const SECTOR_TINTS = ['rgba(42,90,158,0.10)', 'rgba(106,42,158,0.13)', 'rgba(158,74,42,0.10)'];
    const SECTOR_TEXT = ['#7fa8e8', '#c09aee', '#f0a080'];
    ctx.font = '700 13px system-ui, sans-serif';
    ctx.textAlign = 'left';
    for (let s = 0; s < 3; s += 1) {
      const x0 = mx(90 + s * 360);
      const x1 = mx(90 + (s + 1) * 360);
      ctx.fillStyle = SECTOR_TINTS[s];
      ctx.fillRect(x0, MAP.y0, x1 - x0, MAP.h);
      ctx.fillStyle = SECTOR_TEXT[s];
      ctx.fillText(`${SECTORS[s].toUpperCase()}  —  ${sectorCharted(state.galaxy, s)}/8 charted`, x0 + 8, MAP.y0 + 20);
    }
    // Gates. An open gate is the game's visual anchor: bigger diamond plus
    // a breathing glow ring, so it reads at any scale. Closed gates stay
    // small and grey — a destination, not yet a door.
    for (const gate of state.galaxy.gates) {
      const gx = mx(gate.x);
      const gy = my(gate.y);
      if (gate.open) {
        ctx.strokeStyle = 'rgba(127,224,168,0.55)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(gx, gy, 24 + Math.sin(state.time * 2) * 3, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.save();
      ctx.translate(gx, gy);
      ctx.rotate(Math.PI / 4);
      ctx.fillStyle = gate.open ? '#7fe0a8' : '#5a6274';
      const half = gate.open ? 13 : 9;
      ctx.fillRect(-half, -half, half * 2, half * 2);
      ctx.restore();
      ctx.fillStyle = gate.open ? '#7fe0a8' : '#8a93a8';
      ctx.font = gate.open ? '700 12px system-ui, sans-serif' : '600 11px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(gate.open ? `${gate.name} — OPEN` : gate.name, gx, gy - 30);
    }
    // Route line from the current system to the selected one.
    const current = state.galaxy.systems[state.currentSystem];
    if (state.selected && state.selected.id !== current.id) {
      ctx.strokeStyle = 'rgba(232,179,74,0.85)';
      ctx.setLineDash([7, 6]);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(mx(current.x), my(current.y));
      ctx.lineTo(mx(state.selected.x), my(state.selected.y));
      ctx.stroke();
      ctx.setLineDash([]);
    }
    // Systems.
    for (const s of state.galaxy.systems) {
      const x = mx(s.x);
      const y = my(s.y);
      const isCurrent = s.id === state.currentSystem;
      const isSelected = state.selected && state.selected.id === s.id;
      ctx.fillStyle = s.starColor;
      ctx.beginPath();
      ctx.arc(x, y, s.charted ? 7 : 5, 0, Math.PI * 2);
      ctx.fill();
      if (s.charted) {
        ctx.strokeStyle = '#7fe0a8';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(x, y, 11, 0, Math.PI * 2);
        ctx.stroke();
      }
      if (s.station) {
        ctx.fillStyle = '#e8b34a';
        ctx.font = '700 11px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('◈', x, y - 14);
      }
      if (isSelected) {
        ctx.strokeStyle = '#e8b34a';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(x, y, 16, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.fillStyle = isCurrent ? '#ffffff' : '#c9d2e4';
      ctx.font = `${isCurrent ? '700' : '500'} 12px system-ui, sans-serif`;
      if (x > 840) {
        // Near the right edge the name runs under the side panel: end it at the dot.
        ctx.textAlign = 'right';
        ctx.fillText(s.name, x - 12, y + 4);
      } else {
        ctx.textAlign = 'left';
        ctx.fillText(s.name, x + 12, y + 4);
      }
      if (isCurrent) {
        drawShip(x - 26, y - 22, -Math.PI / 2, false, state.time);
        ctx.fillStyle = '#e8b34a';
        ctx.font = '700 11px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('ISV SERAI', x - 26, y - 34);
      }
    }
    // Selected-system readout: in the side panel, below the log, clear of the map.
    if (state.selected) {
      const s = state.selected;
      const boxX = 968;
      const boxY = 360;
      panel(boxX, boxY, 296, 96);
      ctx.fillStyle = '#ffffff';
      ctx.font = '700 15px system-ui, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(s.name, boxX + 12, boxY + 22);
      ctx.fillStyle = '#c9d2e4';
      ctx.font = '500 12px system-ui, sans-serif';
      ctx.fillText(`${s.starKind}  •  ${SECTORS[s.sector]}  •  ${s.planets.length} planets`, boxX + 12, boxY + 42);
      ctx.fillText(
        s.charted ? 'Charted ✓' : s.planets.filter((p) => p.scanned).length > 0
          ? `${s.planets.filter((p) => p.scanned).length}/${s.planets.length} bodies scanned`
          : 'Uncharted — scan its planets',
        boxX + 12, boxY + 62,
      );
      ctx.fillStyle = '#e8b34a';
      ctx.font = '700 12px system-ui, sans-serif';
      ctx.fillText('CLICK a system, then press J or click JUMP', boxX + 12, boxY + 82);
    }
  }

  function drawFlight(state) {
    ctx.drawImage(nebula, 0, 0);
    const sys = state.galaxy.systems[state.currentSystem];
    const camX = W / 2 - state.ship.x;
    const camY = H / 2 - state.ship.y;
    // Shot framing: screenshot scenes zoom the camera onto the ship so the
    // ship, her trail and the scan ring stay readable when the frame is
    // shrunk to a contact-sheet thumbnail. Live play always uses 1.
    const z = state.shotZoom || 1;
    ctx.save();
    ctx.translate(W / 2, H / 2);
    ctx.scale(z, z);
    ctx.translate(-W / 2, -H / 2);
    // Storm haze.
    if (sys.storm && !state.ship.shield) {
      ctx.fillStyle = 'rgba(224,90,46,0.10)';
      ctx.fillRect(0, 0, W, H);
    }
    drawStar(camX, camY, 46, sys.starColor);
    ctx.fillStyle = '#dfe6f2';
    ctx.font = '600 12px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(sys.name.toUpperCase(), camX, camY + 62);
    // Orbits.
    ctx.strokeStyle = 'rgba(255,255,255,0.08)';
    ctx.lineWidth = 1;
    for (const p of sys.planets) {
      ctx.beginPath();
      ctx.ellipse(camX, camY, p.orbitR, p.orbitR * 0.62, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    // Discovery marker.
    const d = sys.discovery;
    if (d && !d.found) {
      const pos = discoveryPosition(d);
      const dx = pos.x + camX;
      const dy = pos.y + camY;
      ctx.fillStyle = d.kind === 'derelict' ? '#ff9d5c' : '#7fe0a8';
      ctx.font = '700 13px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(d.kind === 'derelict' ? '✦ DERELICT' : d.kind === 'wormhole' ? '◉ WORMHOLE' : '▣ FUEL CACHE', dx, dy - 18);
      ctx.strokeStyle = ctx.fillStyle;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.arc(dx, dy, 16 + Math.sin(state.time * 3) * 3, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    // Station marker.
    if (sys.station) {
      ctx.fillStyle = '#e8b34a';
      ctx.font = '700 12px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`◈ ${sys.station.name} — press E to dock`, camX + 150, camY - 120);
    }
    // Planets.
    for (const p of sys.planets) {
      const pos = planetPositionOf(state, p);
      const selected = state.scan && state.scan.planet === p;
      drawPlanet(pos.x + camX, pos.y + camY, p, selected);
    }
    drawTrail(state.ship, camX, camY);
    drawShip(W / 2, H / 2, state.ship.angle, state.thrusting, state.time);
    // Scan ring.
    if (state.scan) {
      const pos = planetPositionOf(state, state.scan.planet);
      const px = pos.x + camX;
      const py = pos.y + camY;
      ctx.strokeStyle = 'rgba(127,224,168,0.9)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(px, py, state.scan.planet.radius + 24, -Math.PI / 2, -Math.PI / 2 + state.scan.progress * Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#7fe0a8';
      ctx.font = '700 13px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`SCANNING ${state.scan.planet.name.toUpperCase()} — ${Math.floor(state.scan.progress * 100)}%`, px, py - state.scan.planet.radius - 30);
    }
    // Drift vector: the direction the ship is actually moving.
    const speed = Math.hypot(state.ship.vx, state.ship.vy);
    if (speed > 30) {
      const nx = state.ship.vx / speed;
      const ny = state.ship.vy / speed;
      ctx.strokeStyle = 'rgba(223,230,242,0.6)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(W / 2 + nx * 26, H / 2 + ny * 26);
      ctx.lineTo(W / 2 + nx * 58, H / 2 + ny * 58);
      ctx.stroke();
    }
    ctx.restore();
    // Screen-space notes stay unscaled so they sit where the HUD expects.
    // Skim hint.
    if (state.skimming) {
      ctx.fillStyle = '#7fe0a8';
      ctx.font = '700 13px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('SKIMMING — fuel +', W / 2, H - 108);
    }
    // Storm warning.
    if (sys.storm && !state.ship.shield) {
      ctx.fillStyle = '#ff9d5c';
      ctx.font = '700 14px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('⚠ STORM SYSTEM — HULL BLEEDING. FIT A SHIELD AT A STATION.', W / 2, 92);
    }
    // Scanned-planet data panel.
    const scanned = [...sys.planets].reverse().find((p) => p.scanned);
    if (scanned) drawPlanetPanel(state, scanned);
  }

  function drawPlanetPanel(state, planet) {
    const type = PLANET_TYPES[planet.type];
    const x = W - 268;
    const y = 92;
    panel(x, y, 248, 132);
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 15px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(planet.name, x + 12, y + 24);
    ctx.fillStyle = '#c9d2e4';
    ctx.font = '500 12px system-ui, sans-serif';
    ctx.fillText(type.label, x + 12, y + 44);
    ctx.fillText(`Resource: ${planet.resource}`, x + 12, y + 64);
    ctx.fillText(`Survey value: +${type.data} Data`, x + 12, y + 84);
    ctx.fillStyle = '#7fe0a8';
    ctx.fillText('✓ SCANNED — in the Log', x + 12, y + 106);
  }

  function panel(x, y, w, h) {
    ctx.fillStyle = 'rgba(6,10,22,0.82)';
    ctx.strokeStyle = 'rgba(223,230,242,0.25)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 8);
    ctx.fill();
    ctx.stroke();
  }

  function drawTitle(state) {
    ctx.drawImage(nebula, 0, 0);
    drawStar(W / 2, 240, 60, '#e8b34a');
    drawShip(W / 2 - 180, 240, 0, true, state.time);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 64px system-ui, sans-serif';
    ctx.fillText('LONG DRIFT', W / 2, 150);
    ctx.fillStyle = '#e8b34a';
    ctx.font = '700 22px system-ui, sans-serif';
    ctx.fillText('CHART THE VEIL', W / 2, 190);
    ctx.fillStyle = '#c9d2e4';
    ctx.font = '500 16px system-ui, sans-serif';
    ctx.fillText('Survey ship ISV Serai  •  24 systems  •  3 sectors  •  One nebula that has never been mapped', W / 2, 330);
    ctx.fillText('Fly with WASD / arrows. Hold S near a planet to scan it. Jump from the star map (M).', W / 2, 360);
    ctx.fillText('Fuel is life: skim gas giants, dock at stations, spend Data wisely. Chart all 24 systems.', W / 2, 386);
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 20px system-ui, sans-serif';
    ctx.fillText('PRESS SPACE OR CLICK TO BEGIN', W / 2, 460);
    ctx.fillStyle = '#8a93a8';
    ctx.font = '500 13px system-ui, sans-serif';
    ctx.fillText('A complete survey game for the Cartographers’ Guild — no two flights alike, one seed, one Veil.', W / 2, 500);
  }

  function drawStation(state) {
    drawFlight(state);
    const sys = state.galaxy.systems[state.currentSystem];
    const x = W / 2 - 260;
    const y = 130;
    panel(x, y, 520, 330);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 20px system-ui, sans-serif';
    ctx.fillText(sys.station.name, x + 20, y + 36);
    ctx.fillStyle = '#c9d2e4';
    ctx.font = '500 13px system-ui, sans-serif';
    ctx.fillText('Guild dock — Data is the currency. Scans earn it; the dock spends it.', x + 20, y + 60);
    state.stationOffers.forEach((offer, i) => {
      const oy = y + 84 + i * 78;
      ctx.fillStyle = 'rgba(255,255,255,0.05)';
      ctx.fillRect(x + 20, oy, 480, 64);
      ctx.fillStyle = '#ffffff';
      ctx.font = '700 15px system-ui, sans-serif';
      ctx.fillText(`${i + 1}. ${offer.label}`, x + 32, oy + 24);
      ctx.fillStyle = '#c9d2e4';
      ctx.font = '500 12px system-ui, sans-serif';
      ctx.fillText(offer.blurb, x + 32, oy + 44);
      ctx.fillStyle = offer.owned ? '#7fe0a8' : offer.afford ? '#e8b34a' : '#8a93a8';
      ctx.font = '700 13px system-ui, sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(offer.owned ? 'OWNED' : `${offer.cost} DATA`, x + 488, oy + 24);
      ctx.textAlign = 'left';
    });
    ctx.fillStyle = '#8a93a8';
    ctx.font = '500 12px system-ui, sans-serif';
    ctx.fillText('Press 1 / 2 / 3 to buy, M or Esc to undock.', x + 20, y + 312);
  }

  function drawEnd(state, won) {
    ctx.drawImage(nebula, 0, 0);
    ctx.textAlign = 'center';
    ctx.fillStyle = won ? '#7fe0a8' : '#ff9d5c';
    ctx.font = '800 44px system-ui, sans-serif';
    ctx.fillText(won ? 'THE VEIL IS CHARTED' : 'ISV SERAI IS LOST', W / 2, 220);
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 20px system-ui, sans-serif';
    ctx.fillText(
      won
        ? 'Every system mapped. The Guild’s finest survey — and it bears your name.'
        : 'Her hull gave out in the dark. The Guild sends another ship; the Veil keeps its secrets.',
      W / 2, 268,
    );
    const charted = state.galaxy.systems.filter((s) => s.charted).length;
    ctx.fillStyle = '#c9d2e4';
    ctx.font = '500 17px system-ui, sans-serif';
    ctx.fillText(`Systems charted: ${charted}/24    •    Data: ${state.ship.data}    •    Sols: ${state.sols}    •    Hull: ${Math.floor(state.ship.hull)}`, W / 2, 330);
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 18px system-ui, sans-serif';
    ctx.fillText('PRESS SPACE TO FLY AGAIN', W / 2, 400);
  }

  function lighten(hex) {
    const r = Math.min(255, Number.parseInt(hex.slice(1, 3), 16) + 60);
    const g = Math.min(255, Number.parseInt(hex.slice(3, 5), 16) + 60);
    const b = Math.min(255, Number.parseInt(hex.slice(5, 7), 16) + 60);
    return `rgb(${r},${g},${b})`;
  }

  return {
    draw(state, screen) {
      ctx.clearRect(0, 0, W, H);
      if (screen === 'title') drawTitle(state);
      else if (screen === 'map') drawMap(state);
      else if (screen === 'flight') drawFlight(state);
      else if (screen === 'station') drawStation(state);
      else if (screen === 'win') drawEnd(state, true);
      else if (screen === 'over') drawEnd(state, false);
    },
    panel,
    mapToScreen(x, y) {
      return { x: mx(x), y: my(y) };
    },
    screenToMap(px, py) {
      return { x: ((px - MAP.x0) / MAP.w) * 1150, y: ((py - MAP.y0) / MAP.h) * 700 };
    },
  };
}
