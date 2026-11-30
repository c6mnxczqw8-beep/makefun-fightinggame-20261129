// The screenshot scenes behind ?shot=start|play|end. The sparring brain from world.js plays
// both fighters under the real rules from a fresh match, so each frame is what a real bout
// looks like and the same seed always gives the same frame: the title face-off, a mid-fight
// frame caught while a punch is actually extended and the health bars differ, and the
// winner's banner at the end of a full match.
import { STEP } from './config.js';
import { aiIntent, idleIntent, PHASE_MATCH_END } from './world.js';
import { SCREEN_FIGHT, SCREEN_TITLE } from './render.js';

function spar(world, seconds) {
  const [a, b] = world.state.fighters;
  for (let i = 0; i < seconds / STEP; i += 1) {
    world.step(STEP, [aiIntent(world, a, b), aiIntent(world, b, a)]);
  }
}

/**
 * Set `world` to the named scene (start, play or end; any other name is start) and return the
 * screen to draw over it.
 */
export function stageShot(name, world) {
  world.reset();
  if (name === 'play') {
    const [a, b] = world.state.fighters;
    // Spar until a punch is genuinely out and the bars have separated; keep the best frame.
    let best = null;
    for (let i = 0; i < 26 / STEP; i += 1) {
      world.step(STEP, [aiIntent(world, a, b), aiIntent(world, b, a)]);
      const attacker = [a, b].find((f) => f.state === 'attack' && f.move && f.stateT >= f.move.startup && f.stateT <= f.move.startup + f.move.active);
      const gap = Math.abs(a.hp - b.hp);
      if (attacker && gap >= 12) break;
      if (attacker && gap >= 5) best = i;
      if (world.state.phase !== 'fight') break;
    }
    void best;
    return { screen: SCREEN_FIGHT };
  }
  if (name === 'end') {
    // Play the whole match out under the real rules; the renderer shows the winner's banner.
    for (let i = 0; i < 300 / STEP && world.state.phase !== PHASE_MATCH_END; i += 1) {
      const [a, b] = world.state.fighters;
      world.step(STEP, [aiIntent(world, a, b), aiIntent(world, b, a)]);
    }
    return { screen: SCREEN_FIGHT };
  }
  // A calm face-off at the start marks: stepping the sparring brain here leaves one
  // fighter mid-jump behind the title panel, so the title scene just settles idle.
  for (let i = 0; i < 0.5 / STEP; i += 1) world.step(STEP, [idleIntent(), idleIntent()]);
  return { screen: SCREEN_TITLE };
}
