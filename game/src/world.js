// Rooftop Rumble — the fight world: two fighters on a rooftop, each a small state machine
// (idle, attacking through startup/active/recovery, hitstun, blocking, jumping, down). A punch
// lands only in front of the attacker, inside its reach while its active frames run, and the
// hitstun it deals comes from the move — heavy stuns longer than light; blocking turns damage
// into a single chip point. Landing and taking hits fill a super meter that carries across
// rounds, and a full meter fires one super punch: the longest, hardest hit in the game. A
// landed hit also freezes both fighters for a beat (hitstop) and pops a damage number over
// the fighter it caught. Each round opens with a short ROUND n — FIGHT! intro. Rounds run
// on a 60-second clock; a KO or the clock ends the round, and two rounds take the match.
import { BODY, FIELD, FLOOR_Y, GRAVITY, INTRO_SECONDS, MOVES, ROUND_SECONDS, ROUNDS_TO_WIN, SUPER } from './config.js';

/** Phases the match can be in. */
export const PHASE_INTRO = 'intro';
export const PHASE_FIGHT = 'fight';
export const PHASE_ROUND_END = 'roundEnd';
export const PHASE_MATCH_END = 'matchEnd';

/** A fresh fighter at its start mark, facing `facing` (+1 right, -1 left). */
function makeFighter(x, facing) {
  return {
    x, y: FLOOR_Y, vx: 0, vy: 0, facing,
    hp: 100, state: 'idle', stateT: 0, move: null, hasHit: false, stun: 0.3, meter: 0,
    combo: 0, comboT: 0, hits: 0, damage: 0, supers: 0,
    blocking: false, wins: 0, flash: 0,
  };
}

/** The empty intent one step reads: what a player (or the shot autopilot) wants this step. */
export function idleIntent() {
  return { move: 0, jump: false, block: false, light: false, heavy: false, super: false };
}

export function createWorld(random) {
  const state = {
    fighters: [makeFighter(340, 1), makeFighter(940, -1)],
    round: 1,
    clock: ROUND_SECONDS,
    phase: PHASE_INTRO,
    phaseT: 0,
    lastWinner: -1,
    matchWinner: -1,
    hitstop: 0,
    hits: [], // {x, y, age, heavy} impact sparks, purely visual
    floaters: [], // {x, y, age, text, heavy} damage numbers, purely visual
  };

  function resetPositions() {
    const [a, b] = state.fighters;
    // Wins and the super meter carry across rounds; everything else starts fresh.
    Object.assign(a, makeFighter(340, 1), { wins: a.wins, meter: a.meter, hits: a.hits, damage: a.damage, supers: a.supers });
    Object.assign(b, makeFighter(940, -1), { wins: b.wins, meter: b.meter, hits: b.hits, damage: b.damage, supers: b.supers });
    state.clock = ROUND_SECONDS;
    state.hits = [];
    state.floaters = [];
    state.hitstop = 0;
  }

  function startAttack(f, moveId) {
    f.state = 'attack';
    f.stateT = 0;
    f.move = MOVES[moveId];
    f.hasHit = false;
  }

  function applyIntent(f, foe, intent) {
    f.blocking = false;
    if (f.state === 'hitstun' || f.state === 'down') return;
    if (f.state === 'attack') return;
    const grounded = f.y >= FLOOR_Y;
    if (intent.block && grounded) {
      f.blocking = true;
      f.vx = 0;
      return;
    }
    f.vx = intent.move * BODY.speed;
    f.facing = foe.x >= f.x ? 1 : -1;
    if (intent.jump && grounded) {
      f.vy = -BODY.jump;
      f.y = FLOOR_Y - 1;
    }
    if (intent.super && f.meter >= SUPER.max) {
      f.meter = 0;
      f.supers += 1;
      startAttack(f, 'super');
    } else if (intent.light) startAttack(f, 'light');
    else if (intent.heavy) startAttack(f, 'heavy');
  }

  function physics(f, dt) {
    f.x += f.vx * dt;
    if (f.y < FLOOR_Y || f.vy < 0) {
      f.vy += GRAVITY * dt;
      f.y += f.vy * dt;
      if (f.y >= FLOOR_Y) {
        f.y = FLOOR_Y;
        f.vy = 0;
      }
    }
    f.x = Math.max(BODY.width / 2 + 8, Math.min(FIELD.width - BODY.width / 2 - 8, f.x));
    if (f.state !== 'attack' && f.state !== 'hitstun') f.vx *= 0.6;
  }

  function tryHit(att, def, dt) {
    if (att.state !== 'attack' || att.hasHit) return;
    const m = att.move;
    const t = att.stateT;
    if (t < m.startup || t > m.startup + m.active) return;
    const fistX = att.x + att.facing * (BODY.width / 2 + m.reach * ((t - m.startup) / m.active) * 0.5 + m.reach * 0.5);
    const reachOk = Math.abs(def.x - fistX) < BODY.width / 2 + 26 || Math.abs(def.x - att.x) < BODY.width / 2 + m.reach;
    const heightOk = Math.abs(def.y - att.y) < BODY.height;
    // A punch only connects in front of the attacker: a foe who slipped behind it is safe.
    const inFront = (def.x - att.x) * att.facing > -BODY.width / 2;
    if (!reachOk || !heightOk || !inFront) return;
    att.hasHit = true;
    state.hits.push({ x: (att.x + def.x) / 2, y: def.y - BODY.height * 0.62, age: 0, heavy: m.damage > 8 });
    const blocked = def.blocking && def.y >= FLOOR_Y;
    // A landed hit freezes both fighters for a beat, and pops its damage over the fighter it caught.
    state.hitstop = m.damage > 8 ? 0.09 : 0.05;
    state.floaters.push({ x: def.x, y: def.y - BODY.height - 12, age: 0, heavy: m.damage > 8, text: blocked ? 'CHIP -1' : `-${m.damage}` });
    // Both meters move on a hit: the attacker charges faster than the one who took it.
    att.meter = Math.min(SUPER.max, att.meter + (blocked ? SUPER.chipGain : SUPER.gainOnHit));
    def.meter = Math.min(SUPER.max, def.meter + SUPER.gainOnHurt);
    // The attacker's tally grows on every landed punch; a clean hit extends its combo.
    att.hits += 1;
    att.damage += blocked ? 1 : m.damage;
    if (!blocked) {
      att.combo += 1;
      att.comboT = 1.2;
      def.combo = 0;
      def.comboT = 0;
    }
    if (blocked) {
      def.hp = Math.max(0, def.hp - 1);
      def.vx = att.facing * m.push * 0.4;
      def.flash = 0.12;
    } else {
      def.hp = Math.max(0, def.hp - m.damage);
      def.state = def.hp <= 0 ? 'down' : 'hitstun';
      def.stateT = 0;
      def.stun = m.stun;
      def.move = null;
      def.vx = att.facing * m.push;
      def.flash = 0.18;
      if (def.hp <= 0) def.vy = -260;
    }
  }

  function endRound(winnerIndex) {
    state.lastWinner = winnerIndex;
    if (winnerIndex >= 0) state.fighters[winnerIndex].wins += 1;
    state.phase = state.fighters.some((f) => f.wins >= ROUNDS_TO_WIN) ? PHASE_MATCH_END : PHASE_ROUND_END;
    if (state.phase === PHASE_MATCH_END) {
      state.matchWinner = state.fighters.findIndex((f) => f.wins >= ROUNDS_TO_WIN);
      // The match winner hops for joy while the banner is up.
      const w = state.fighters[state.matchWinner];
      w.vy = -420;
      w.y = FLOOR_Y - 1;
    }
    state.phaseT = 0;
  }

  function step(dt, intents) {
    // Hitstop: a landed hit freezes the whole world for a beat, clock included.
    if (state.hitstop > 0) {
      state.hitstop -= dt;
      return;
    }
    for (const spark of state.hits) spark.age += dt;
    state.hits = state.hits.filter((s) => s.age < 0.3);
    for (const floater of state.floaters) floater.age += dt;
    state.floaters = state.floaters.filter((fl) => fl.age < 0.8);
    for (const f of state.fighters) f.flash = Math.max(0, f.flash - dt);
    // A combo lives only while its owner keeps landing hits: 1.2 s without one ends it.
    for (const f of state.fighters) {
      if (f.comboT > 0) {
        f.comboT -= dt;
        if (f.comboT <= 0) f.combo = 0;
      }
    }

    if (state.phase !== PHASE_FIGHT) {
      state.phaseT += dt;
      for (const f of state.fighters) physics(f, dt);
      if (state.phase === PHASE_INTRO && state.phaseT > INTRO_SECONDS) {
        state.phase = PHASE_FIGHT;
        state.phaseT = 0;
      }
      if (state.phase === PHASE_ROUND_END && state.phaseT > 2.2) {
        state.round += 1;
        resetPositions();
        state.phase = PHASE_INTRO;
        state.phaseT = 0;
      }
      return;
    }

    state.clock -= dt;
    const [a, b] = state.fighters;
    applyIntent(a, b, intents[0]);
    applyIntent(b, a, intents[1]);
    for (const f of state.fighters) {
      if (f.state === 'attack' || f.state === 'hitstun') {
        f.stateT += dt;
        // Attack length comes from the move; hitstun from the move that landed it.
        const limit = f.state === 'attack' ? f.move.startup + f.move.active + f.move.recovery : f.stun ?? 0.3;
        if (f.stateT >= limit && f.state !== 'down') {
          f.state = 'idle';
          f.move = null;
        }
      }
      physics(f, dt);
    }
    // Bodies cannot overlap: keep a shoulder's width between them.
    const gap = BODY.width + 6;
    if (Math.abs(a.x - b.x) < gap && Math.abs(a.y - b.y) < BODY.height) {
      const push = (gap - Math.abs(a.x - b.x)) / 2;
      const dir = a.x <= b.x ? 1 : -1;
      a.x -= push * dir;
      b.x += push * dir;
    }
    tryHit(a, b, dt);
    tryHit(b, a, dt);

    if (a.hp <= 0 || b.hp <= 0) {
      endRound(a.hp <= 0 && b.hp <= 0 ? -1 : a.hp <= 0 ? 1 : 0);
    } else if (state.clock <= 0) {
      state.clock = 0;
      endRound(a.hp === b.hp ? -1 : a.hp > b.hp ? 0 : 1);
    }
  }

  return {
    state,
    random,
    reset() {
      state.round = 1;
      state.fighters[0].wins = 0;
      state.fighters[1].wins = 0;
      // A new match zeroes the tallies; resetPositions then preserves those zeroes.
      for (const f of state.fighters) {
        f.hits = 0;
        f.damage = 0;
        f.supers = 0;
      }
      state.phase = PHASE_INTRO;
      state.phaseT = 0;
      state.lastWinner = -1;
      state.matchWinner = -1;
      resetPositions();
    },
    step,
  };
}

/**
 * A simple sparring brain, used by the screenshot scenes and the title-screen attract mode:
 * close in, punch inside reach (heavy now and then), block sometimes when the foe attacks,
 * hop when cornered. Choices come from the world's seeded random, so a staged scene is the
 * same every time.
 */
export function aiIntent(world, me, foe) {
  const intent = idleIntent();
  const dist = foe.x - me.x;
  const adist = Math.abs(dist);
  const r = world.random();
  if (me.state === 'hitstun' || me.state === 'down') return intent;
  if (foe.state === 'attack' && adist < 190 && r < 0.45) {
    intent.block = true;
    return intent;
  }
  if (adist > 120) {
    intent.move = Math.sign(dist);
    if (adist > 420 && r < 0.02) intent.jump = true;
  } else if (me.meter >= SUPER.max && r < 0.5) {
    intent.super = true;
  } else if (r < 0.30) {
    intent.heavy = true;
  } else if (r < 0.75) {
    intent.light = true;
  } else if (r < 0.82) {
    intent.move = -Math.sign(dist);
  }
  return intent;
}
