// Boot and the one loop: input every frame, the world in fixed 1/60 s steps,
// the renderer paints what is there. Screens live in state.view: title, map,
// flight, station, win, over. ?shot=chart|drift|discovery|gate (with &seed=N)
// stages that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.
import { createState, resetState, stepWorld, say, STEP } from './state.js';
import { createRenderer, W, H } from './render.js';
import { drawTopBar, drawLog, drawSectorPanel, drawMessage, drawPrompt } from './hud.js';
import { createInput, ACTION_CONFIRM, ACTION_MAP, ACTION_JUMP, ACTION_DOCK, ACTION_ONE, ACTION_TWO, ACTION_THREE } from './input.js';
import { jumpCheck, doJump, systemAt } from './navigation.js';
import { tradeOffers, buyOffer } from './trade.js';
import { answerPrompt } from './discoveries.js';
import { stageShot } from './shots.js';
import { unlockAudio, sfx } from './audio.js';

const MAX_FRAME = 0.25;
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
void Number.parseInt(params.get('seed') ?? '', 10); // accepted; the galaxy seed is fixed by design

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
const state = createState();
const renderer = createRenderer(canvas);

function announce(message) {
  status.textContent = message;
}

function runShot(name) {
  const scene = stageShot(name, state);
  let painted = 0;
  function paint() {
    drawFrame();
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

/** One full frame: the view, then the HUD that sits over every view. */
function drawFrame() {
  renderer.draw(state, state.view);
  if (state.view === 'title') return;
  drawTopBar(ctx, state);
  if (state.view === 'map') {
    drawSectorPanel(ctx, state, 968, 58, 296);
    drawLog(ctx, state, 968, 178, 296, 170, 4, 11);
    drawMessage(ctx, state);
  } else if (state.view === 'flight') {
    // While a choice is open the prompt owns the bottom of the screen.
    if (!state.prompt) drawLog(ctx, state, 16, H - 170, 430, 164);
    drawMessage(ctx, state);
    drawPrompt(ctx, state);
  } else if (state.view === 'station') {
    drawLog(ctx, state, 16, H - 170, 430, 164);
    drawMessage(ctx, state);
  }
}

function runGame() {
  const input = createInput(canvas);
  let last = performance.now();

  function startGame() {
    resetState(state);
    state.view = 'map';
    say(state, 'Chart the Veil: scan planets, mind your fuel, find the gates.');
    announce('Star map. Click a system, press J to jump.');
  }

  function tryJump() {
    const from = state.galaxy.systems[state.currentSystem];
    const to = state.selected;
    if (!to || to.id === from.id) return;
    const reason = jumpCheck(state, from, to);
    if (reason) {
      say(state, reason);
      sfx.denied();
      return;
    }
    doJump(state, to);
    sfx.jump();
    announce(`Arrived ${to.name}. Fly with WASD, hold S near a planet to scan.`);
  }

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    const actions = input.takeActions();
    const click = input.takeClick();
    if (actions) unlockAudio();

    if (state.view === 'title') {
      state.time += dt;
      if (actions & ACTION_CONFIRM || click) startGame();
    } else if (state.view === 'map') {
      state.time += dt;
      if (click) {
        const m = renderer.screenToMap(click.x, click.y);
        const sys = systemAt(state.galaxy, m.x, m.y);
        if (sys) {
          if (state.selected && state.selected.id === sys.id) tryJump();
          else state.selected = sys;
        }
      }
      if (actions & ACTION_JUMP) tryJump();
      if (actions & ACTION_MAP) state.view = 'flight';
    } else if (state.view === 'flight') {
      if (state.prompt) {
        if (actions & ACTION_ONE) answerPrompt(state, 0);
        else if (actions & ACTION_TWO) answerPrompt(state, 1);
      } else {
        if (actions & ACTION_MAP) state.view = 'map';
        else if (actions & ACTION_DOCK) {
          const sys = state.galaxy.systems[state.currentSystem];
          if (sys.station) {
            state.stationOffers = tradeOffers(state);
            state.view = 'station';
          } else say(state, 'No station in this system.');
        }
      }
      stepWorld(state, dt, { thrust: input.thrustVector(), scanning: input.scanning() });
    } else if (state.view === 'station') {
      state.time += dt;
      const offers = state.stationOffers;
      if (actions & ACTION_ONE && offers[0]) say(state, buyOffer(state, offers[0].id));
      if (actions & ACTION_TWO && offers[1]) say(state, buyOffer(state, offers[1].id));
      if (actions & ACTION_THREE && offers[2]) say(state, buyOffer(state, offers[2].id));
      if (actions & ACTION_MAP) state.view = 'flight';
      state.stationOffers = tradeOffers(state);
    } else if (state.view === 'win' || state.view === 'over') {
      state.time += dt;
      if (actions & ACTION_CONFIRM || click) startGame();
    }

    drawFrame();
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && state.view === 'flight') state.view = 'map';
  });
  announce('Long Drift: chart the Veil. Press Space or click to begin.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
