// Rooftop Rumble — shared constants: the stage, the fixed step, and the two fighters' moves.
// A move's numbers are its whole feel: light is quick and short, heavy is slow, long and hard.
export const FIELD = { width: 1280, height: 720 };
/** The rooftop floor the fighters stand on (their feet). */
export const FLOOR_Y = 624;
/** Fixed step, seconds: the world only ever advances by this much at a time. */
export const STEP = 1 / 60;
/** Downward pull for jumps, pixels per second squared. */
export const GRAVITY = 2400;
/** Seconds on the round clock. */
export const ROUND_SECONDS = 60;
/** Seconds a round holds on its ROUND n — FIGHT! banner before the fighters can move. */
export const INTRO_SECONDS = 0.9;
/** Rounds a fighter must win to take the match. */
export const ROUNDS_TO_WIN = 2;

/** The fighters, in player order: name, colours and start side. */
export const FIGHTERS = [
  { name: 'RUSTY', body: '#e2574c', dark: '#9c352c', trim: '#ffd166' },
  { name: 'BOLT', body: '#4c8de2', dark: '#2f5f9c', trim: '#b8f1cc' },
];

/** Moves by id: startup, active and recovery seconds, reach past the fist, damage, pushback, hitstun. */
export const MOVES = {
  light: { startup: 0.08, active: 0.10, recovery: 0.14, reach: 86, damage: 5, push: 170, stun: 0.26 },
  heavy: { startup: 0.22, active: 0.12, recovery: 0.30, reach: 104, damage: 11, push: 340, stun: 0.42 },
  // The super punch: only fires on a full meter, and spends it all.
  super: { startup: 0.30, active: 0.14, recovery: 0.42, reach: 132, damage: 22, push: 520, stun: 0.70 },
};

/** The super meter: it fills as you land punches and as you take them, and a full meter
 *  fires one super punch. The meter carries across rounds, so a lost round can still
 *  leave you charged for the next one. */
export const SUPER = {
  max: 100,
  gainOnHit: 14,
  gainOnHurt: 7,
  chipGain: 2,
};

/** Fighter body size and speed. */
export const BODY = { width: 56, height: 118, speed: 350, jump: 980 };
