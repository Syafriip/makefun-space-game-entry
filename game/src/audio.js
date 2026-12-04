// Sound, synthesised, no files: a few WebAudio blips for thrust, scans,
// discoveries and the gate. Created lazily on the first gesture, so a silent
// page (or a headless screenshot run) never breaks on audio.
let ctx = null;
let master = null;

function audio() {
  if (ctx) return ctx;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.08;
    master.connect(ctx.destination);
  } catch {
    return null;
  }
  return ctx;
}

function blip(freq, dur, type = 'sine', slideTo = null) {
  const ac = audio();
  if (!ac) return;
  try {
    if (ac.state === 'suspended') void ac.resume();
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ac.currentTime);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ac.currentTime + dur);
    gain.gain.setValueAtTime(0.6, ac.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
    osc.connect(gain);
    gain.connect(master);
    osc.start();
    osc.stop(ac.currentTime + dur);
  } catch {
    // Sound is garnish; a failure here never stops the game.
  }
}

/** Unlock audio on a real gesture (browsers require it). */
export function unlockAudio() {
  audio();
}

export const sfx = {
  thrust() { blip(90, 0.12, 'sawtooth', 60); },
  scanTick() { blip(660, 0.07, 'sine'); },
  scanned() { blip(520, 0.18, 'sine', 880); },
  discovery() { blip(392, 0.3, 'triangle', 784); },
  gate() { blip(262, 0.5, 'triangle', 1046); },
  denied() { blip(160, 0.2, 'square', 110); },
  jump() { blip(220, 0.35, 'sine', 55); },
};
