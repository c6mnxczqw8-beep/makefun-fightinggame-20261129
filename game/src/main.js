// Boot and the one loop: the world advances in fixed 1/60 s steps (several in a slow frame,
// none in a fast one) and the renderer paints what is there. On the title screen the two
// robots spar by themselves (the attract bout); Enter or a click starts the real match, and
// Enter on the winner's banner starts another. P pauses the fight. Sound effects fire on
// hits, blocks, super punches, KOs and round starts, once the first gesture unlocks audio.
//
// ?seed=N fixes the sparring brain's randomness. ?shot=start|play|end (with &seed=N) stages
// that scene instead of running the loop, paints it twice and sets window.__shotReady.
import { STEP } from './config.js';
import { createRandom } from './random.js';
import { aiIntent, createWorld, idleIntent, PHASE_FIGHT, PHASE_INTRO, PHASE_MATCH_END, PHASE_ROUND_END } from './world.js';
import { ACTION_CONFIRM, ACTION_MUTE, ACTION_PAUSE, createInput } from './input.js';
import { playBlock, playKo, playPunch, playRound, playSuper, playWin, toggleMute, unlockAudio } from './audio.js';
import { createRenderer, SCREEN_FIGHT, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
// ?train=1 turns Bolt into a standing dummy, for practising punches and the super.
const training = params.get('train') === '1';
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, 1.2);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let accumulator = 0;
  let last = performance.now();
  let paused = false;
  let prevFloaters = 0;
  let prevPhase = PHASE_INTRO;
  world.reset();

  function announce(message) {
    status.textContent = message;
  }

  // Sound follows what the world just did: a new damage number means a hit landed,
  // a phase change to a round end means a KO, and leaving the intro means a round starts.
  function playWorldSounds() {
    const st = world.state;
    if (st.floaters.length > prevFloaters) {
      const fl = st.floaters[st.floaters.length - 1];
      if (fl.text === 'CHIP -1') playBlock();
      else if (fl.text === '-22') playSuper();
      else playPunch(fl.heavy);
    }
    prevFloaters = st.floaters.length;
    if (st.phase !== prevPhase) {
      if (st.phase === PHASE_ROUND_END || st.phase === PHASE_MATCH_END) playKo();
      if (st.phase === PHASE_MATCH_END) playWin();
      if (prevPhase === PHASE_INTRO && st.phase === PHASE_FIGHT) playRound();
    }
    prevPhase = st.phase;
  }

  function frame(now) {
    requestAnimationFrame(frame);
    const actions = input.takeActions();
    if (actions & ACTION_CONFIRM) {
      unlockAudio();
      if (screen === SCREEN_TITLE) {
        world.reset();
        screen = SCREEN_FIGHT;
        announce(training ? 'Training mode — Bolt stands still. Practise punches and the super (H).' : 'Fight! Rusty on A D W S and F G, H super; Bolt on the arrow keys and K L, ; super. P pauses.');
      } else if (world.state.phase === PHASE_MATCH_END) {
        world.reset();
        announce('New match. Fight!');
      }
    }
    if (actions & ACTION_PAUSE && screen === SCREEN_FIGHT) {
      paused = !paused;
      announce(paused ? 'Paused — press P to resume.' : 'Fight!');
    }
    if (actions & ACTION_MUTE) {
      const muted = toggleMute();
      announce(muted ? 'Sound off — press M to turn it back on.' : 'Sound on.');
    }
    if (paused) {
      last = now;
      accumulator = 0;
      renderer.draw(world.state, screen, now / 1000, true);
      return;
    }
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    while (accumulator >= STEP) {
      if (screen === SCREEN_TITLE) {
        const [a, b] = world.state.fighters;
        world.step(STEP, [aiIntent(world, a, b), aiIntent(world, b, a)]);
        if (world.state.phase === PHASE_MATCH_END) world.reset();
      } else {
        const intents = input.intents();
        if (training) intents[1] = idleIntent();
        world.step(STEP, intents);
      }
      accumulator -= STEP;
    }
    playWorldSounds();
    renderer.draw(world.state, screen, now / 1000);
  }

  announce('Rooftop Rumble. Press Enter or click to fight.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
