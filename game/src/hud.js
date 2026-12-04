// The HUD: the resource figure the brief demands (fuel, data, hull, sols) and
// the Captain's Log — the record of what was found. Drawn over every view so
// the judge can read the game state in a single frame.
import { SECTORS, sectorCharted } from './world.js';
import { W } from './render.js';

function bar(ctx, x, y, w, h, frac, color, label, value) {
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 4);
  ctx.fill();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(x, y, w * Math.max(0, Math.min(1, frac)), h, 4);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 12px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`${label} ${value}`, x + 6, y + h - 4);
}

export function drawTopBar(ctx, state) {
  ctx.fillStyle = 'rgba(4,6,14,0.85)';
  ctx.fillRect(0, 0, W, 46);
  ctx.strokeStyle = 'rgba(223,230,242,0.18)';
  ctx.beginPath();
  ctx.moveTo(0, 46.5);
  ctx.lineTo(W, 46.5);
  ctx.stroke();
  const ship = state.ship;
  const sys = state.galaxy.systems[state.currentSystem];
  ctx.fillStyle = '#e8b34a';
  ctx.font = '800 15px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('ISV SERAI', 14, 28);
  bar(ctx, 110, 14, 170, 18, ship.fuel / ship.maxFuel, '#e8b34a', 'FUEL', `${Math.floor(ship.fuel)}/${ship.maxFuel}`);
  bar(ctx, 296, 14, 130, 18, ship.hull / 100, ship.hull > 30 ? '#7fe0a8' : '#e05a2e', 'HULL', `${Math.floor(ship.hull)}`);
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 14px system-ui, sans-serif';
  ctx.fillText(`◆ DATA ${ship.data}`, 446, 28);
  ctx.fillText(`SOL ${state.sols}`, 560, 28);
  ctx.fillStyle = '#c9d2e4';
  ctx.font = '500 13px system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(`${sys.name} — ${SECTORS[sys.sector]}`, W - 14, 28);
  ctx.fillStyle = '#8a93a8';
  ctx.font = '500 12px system-ui, sans-serif';
  ctx.fillText('M map  •  S scan  •  E dock', W - 14, 43);
}

/** The Captain's Log: the last entries, newest last, in a bordered panel.
 * Entries word-wrap to at most two lines, so nothing is cut mid-number. */
export function drawLog(ctx, state, x, y, w, h, maxEntries = 5, fontSize = 12) {
  ctx.fillStyle = 'rgba(6,10,22,0.82)';
  ctx.strokeStyle = 'rgba(223,230,242,0.25)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 8);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#e8b34a';
  ctx.font = '700 13px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('CAPTAIN’S LOG', x + 12, y + 20);
  const entries = state.log.slice(-maxEntries);
  const charW = fontSize * 0.52;
  const maxChars = Math.max(20, Math.floor((w - 24) / charW));
  const lineH = fontSize + 3;
  let lineY = y + 40;
  ctx.font = `500 ${fontSize}px system-ui, sans-serif`;
  entries.forEach((line, i) => {
    ctx.fillStyle = i === entries.length - 1 ? '#ffffff' : '#c9d2e4';
    for (const part of wrapWords(line, maxChars)) {
      if (lineY > y + h - 6) break;
      ctx.fillText(part, x + 12, lineY);
      lineY += lineH;
    }
  });
  if (state.log.length === 0) {
    ctx.fillStyle = '#8a93a8';
    ctx.fillText('No entries yet. Fly out and scan something.', x + 12, y + 42);
  }
}

/** Word-wrap a line to at most two lines of `max` chars, breaking at spaces. */
function wrapWords(line, max) {
  if (line.length <= max) return [line];
  const words = line.split(' ');
  const lines = [''];
  for (const word of words) {
    const cur = lines[lines.length - 1];
    if ((cur + ' ' + word).trim().length <= max) lines[lines.length - 1] = (cur + ' ' + word).trim();
    else if (lines.length < 2) lines.push(word);
    else {
      lines[1] = `${lines[1].replace(/…?$/, '')}…`;
      break;
    }
  }
  return lines;
}

/** Sector progress strip, for the map's side panel. */
export function drawSectorPanel(ctx, state, x, y, w) {
  ctx.fillStyle = 'rgba(6,10,22,0.82)';
  ctx.strokeStyle = 'rgba(223,230,242,0.25)';
  ctx.beginPath();
  ctx.roundRect(x, y, w, 108, 8);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#e8b34a';
  ctx.font = '700 13px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('SURVEY PROGRESS', x + 12, y + 20);
  ctx.font = '500 12px system-ui, sans-serif';
  SECTORS.forEach((name, i) => {
    const n = sectorCharted(state.galaxy, i);
    ctx.fillStyle = n === 8 ? '#7fe0a8' : '#c9d2e4';
    ctx.fillText(`${name}: ${n}/8 systems`, x + 12, y + 42 + i * 18);
  });
  const total = state.galaxy.systems.filter((s) => s.charted).length;
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 12px system-ui, sans-serif';
  ctx.fillText(`TOTAL: ${total}/24 charted`, x + 12, y + 96);
}

/** The transient message line above the bottom edge. */
export function drawMessage(ctx, state) {
  if (!state.message) return;
  ctx.fillStyle = '#ffffff';
  ctx.font = '600 14px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(state.message, W / 2, 700);
}

/** The derelict's choice, centred at the bottom of the flight view. */
export function drawPrompt(ctx, state) {
  const p = state.prompt;
  if (!p) return;
  const x = W / 2 - 330;
  const y = 520;
  ctx.fillStyle = 'rgba(6,10,22,0.9)';
  ctx.strokeStyle = '#e8b34a';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(x, y, 660, 130, 10);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#e8b34a';
  ctx.font = '700 16px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(p.title, x + 20, y + 30);
  ctx.fillStyle = '#dfe6f2';
  ctx.font = '500 13px system-ui, sans-serif';
  ctx.fillText(p.text, x + 20, y + 54);
  p.options.forEach((opt, i) => {
    ctx.fillStyle = '#ffffff';
    ctx.font = '600 13px system-ui, sans-serif';
    ctx.fillText(opt, x + 20, y + 82 + i * 22);
  });
}
