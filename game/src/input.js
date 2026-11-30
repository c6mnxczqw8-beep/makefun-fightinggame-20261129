// Rooftop Rumble — input: both players share one keyboard. Player 1 (Rusty) fights on
// A/D/W/S with F and G, and H fires the super punch on a full meter; player 2 (Bolt) on the
// arrow keys with K and L, and semicolon for the super. Enter or Space confirms on the title
// and winner screens, and P pauses the fight. Intents are rebuilt every step from the keys
// currently held, so a held key keeps walking and a tapped key punches once.
import { idleIntent } from './world.js';

/** One-shot actions takeActions() can report (bit flags). */
export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_MUTE = 4;

const P1 = { left: 'KeyA', right: 'KeyD', jump: 'KeyW', block: 'KeyS', light: 'KeyF', heavy: 'KeyG', super: 'KeyH' };
const P2 = { left: 'ArrowLeft', right: 'ArrowRight', jump: 'ArrowUp', block: 'ArrowDown', light: 'KeyK', heavy: 'KeyL', super: 'Semicolon' };

export function createInput(canvas) {
  const held = new Set();
  const tapped = new Set();
  let actions = 0;

  window.addEventListener('keydown', (event) => {
    if (!held.has(event.code)) tapped.add(event.code);
    held.add(event.code);
    if (event.code === 'Enter' || event.code === 'Space') actions |= ACTION_CONFIRM;
    if (event.code === 'KeyP') actions |= ACTION_PAUSE;
    if (event.code === 'KeyM') actions |= ACTION_MUTE;
    if (event.code.startsWith('Arrow') || event.code === 'Space') event.preventDefault();
  });
  window.addEventListener('keyup', (event) => held.delete(event.code));
  canvas.addEventListener('pointerdown', () => {
    actions |= ACTION_CONFIRM;
  });

  function intentFor(map) {
    const intent = idleIntent();
    if (held.has(map.left)) intent.move = -1;
    if (held.has(map.right)) intent.move = 1;
    intent.block = held.has(map.block);
    intent.jump = tapped.has(map.jump);
    intent.light = tapped.has(map.light);
    intent.heavy = tapped.has(map.heavy);
    intent.super = tapped.has(map.super);
    return intent;
  }

  return {
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    /** Both players' intents for this step; clears the tapped set. Call once per step. */
    intents() {
      const pair = [intentFor(P1), intentFor(P2)];
      tapped.clear();
      return pair;
    },
  };
}
