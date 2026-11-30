// Rooftop Rumble — sound: tiny WebAudio effects, no audio files. The context is created
// only after the first user gesture (browsers block sound before one) and every call is
// guarded, so a browser without audio, or a headless run, just plays silent.
let ctx = null;
let unlocked = false;

/** Call on the first confirm (Enter or click) so later effects may sound. */
export function unlockAudio() {
  unlocked = true;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    if (!ctx) ctx = new AC();
    if (ctx.state === 'suspended') void ctx.resume();
  } catch {
    // No audio here: every effect below stays silent.
  }
}

function blip(freq, dur, type, vol, slideTo, delay) {
  if (!unlocked || !ctx) return;
  try {
    const start = ctx.currentTime + (delay ?? 0);
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, start + dur);
    gain.gain.setValueAtTime(vol, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + dur);
  } catch {
    // A failed blip is silence, never a crash.
  }
}

/** A punch landing: a short thud, lower and longer when it is heavy. */
export function playPunch(heavy) {
  if (heavy) blip(140, 0.14, 'square', 0.22, 55);
  else blip(220, 0.08, 'square', 0.14, 90);
}

/** A punch caught on a block: a light tick. */
export function playBlock() {
  blip(520, 0.05, 'triangle', 0.10, 380);
}

/** The super punch firing: a rising saw sweep. */
export function playSuper() {
  blip(90, 0.35, 'sawtooth', 0.25, 720);
}

/** A round ending in a KO: a falling tone. */
export function playKo() {
  blip(420, 0.5, 'sine', 0.20, 70);
}

/** A round starting: a two-note bell. */
export function playRound() {
  blip(660, 0.12, 'sine', 0.16, undefined, 0);
  blip(880, 0.20, 'sine', 0.16, undefined, 0.13);
}

/** A match won: three rising notes. */
export function playWin() {
  blip(523, 0.14, 'triangle', 0.18, undefined, 0);
  blip(659, 0.14, 'triangle', 0.18, undefined, 0.15);
  blip(784, 0.30, 'triangle', 0.20, undefined, 0.30);
}

/** Muting flips the unlocked flag off and on again; returns whether sound is now muted. */
export function toggleMute() {
  unlocked = !unlocked;
  if (unlocked) {
    try {
      if (ctx && ctx.state === 'suspended') void ctx.resume();
    } catch {
      // Silence stays silence.
    }
  }
  return !unlocked;
}
