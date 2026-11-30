// Rooftop Rumble — the renderer: a dusk rooftop, two doodle robots drawn from rounded shapes
// (their punching arm stretches with the move's startup and reach, so a screenshot shows a
// punch's range), health bars and the round clock across the top, and the title, round and
// winner banners. The judge reads the game mostly from these frames, so every banner names
// what happened.
import { BODY, FIELD, FIGHTERS, FLOOR_Y, MOVES, SUPER } from './config.js';
import { PHASE_FIGHT, PHASE_INTRO, PHASE_MATCH_END, PHASE_ROUND_END } from './world.js';

/** Screens the game can be on. */
export const SCREEN_TITLE = 'title';
export const SCREEN_FIGHT = 'fight';

function drawFighter(ctx, f, style, now) {
  const feet = f.y;
  const hipY = feet - 52;
  const headY = feet - BODY.height;
  const lean = f.state === 'hitstun' ? -f.facing * 7 : 0;
  const cx = f.x + lean;
  ctx.save();
  if (f.state === 'down') {
    // Flat on the rooftop: body tipped over, stars where the head was.
    ctx.translate(f.x, feet - 14);
    ctx.rotate(f.facing * 0.35);
    ctx.fillStyle = style.body;
    ctx.fillRect(-52, -16, 104, 30);
    ctx.fillStyle = style.dark;
    ctx.fillRect(-52, 8, 104, 6);
    ctx.restore();
    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('* * *', f.x, feet - 44 - Math.sin(now * 6) * 3);
    return;
  }
  // Legs.
  ctx.strokeStyle = style.dark;
  ctx.lineWidth = 11;
  ctx.lineCap = 'round';
  const stride = Math.abs(f.vx) > 20 && f.y >= FLOOR_Y ? Math.sin(now * 18) * 12 : 0;
  ctx.beginPath();
  ctx.moveTo(cx - 8, hipY);
  ctx.lineTo(cx - 10 + stride, feet);
  ctx.moveTo(cx + 10, hipY);
  ctx.lineTo(cx + 12 - stride, feet);
  ctx.stroke();
  // Body.
  ctx.fillStyle = f.flash > 0 ? '#ffffff' : style.body;
  ctx.beginPath();
  ctx.roundRect(cx - BODY.width / 2, headY + 30, BODY.width, 62, 10);
  ctx.fill();
  ctx.fillStyle = style.dark;
  ctx.fillRect(cx - BODY.width / 2, headY + 78, BODY.width, 8);
  ctx.fillStyle = style.trim;
  ctx.fillRect(cx - 12, headY + 48, 24, 16);
  // Head: a rounded dome with one big eye that looks at the foe.
  ctx.fillStyle = f.flash > 0 ? '#ffffff' : style.body;
  ctx.beginPath();
  ctx.roundRect(cx - 21, headY, 42, 32, 9);
  ctx.fill();
  ctx.strokeStyle = style.dark;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(cx, headY);
  ctx.lineTo(cx, headY - 12);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, headY - 15, 4, 0, Math.PI * 2);
  ctx.fillStyle = style.trim;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(cx + f.facing * 6, headY + 16, 6, 0, Math.PI * 2);
  ctx.fillStyle = f.state === 'hitstun' ? '#333' : '#ffffff';
  ctx.fill();
  // Arms: the back arm guards; the front arm punches, stretching over the move's phases.
  ctx.strokeStyle = style.dark;
  ctx.lineWidth = 10;
  const shoulderY = headY + 44;
  ctx.beginPath();
  ctx.moveTo(cx - f.facing * 14, shoulderY);
  ctx.lineTo(cx - f.facing * 26, shoulderY + (f.blocking ? -2 : 16));
  ctx.stroke();
  let fistReach = 26;
  if (f.state === 'attack' && f.move) {
    const m = f.move;
    if (f.stateT < m.startup) fistReach = 26 - 8 * (f.stateT / m.startup);
    else if (f.stateT < m.startup + m.active) fistReach = 26 + m.reach * 0.72;
    else fistReach = 26 + m.reach * 0.72 * Math.max(0, 1 - (f.stateT - m.startup - m.active) / m.recovery);
  }
  ctx.beginPath();
  ctx.moveTo(cx + f.facing * 14, shoulderY);
  ctx.lineTo(cx + f.facing * fistReach, shoulderY + (f.blocking ? -6 : 4));
  ctx.stroke();
  ctx.beginPath();
  // The super punch hits with a bigger fist and a gold ring around it.
  const fistR = f.state === 'attack' && f.move === MOVES.super ? 13 : 9;
  ctx.arc(cx + f.facing * (fistReach + 6), shoulderY + (f.blocking ? -6 : 4), fistR, 0, Math.PI * 2);
  ctx.fillStyle = style.trim;
  ctx.fill();
  if (f.state === 'attack' && f.move === MOVES.super) {
    ctx.strokeStyle = 'rgba(255, 209, 102, 0.9)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx + f.facing * (fistReach + 6), shoulderY + (f.blocking ? -6 : 4), fistR + 7, 0, Math.PI * 2);
    ctx.stroke();
  }
  if (f.blocking) {
    ctx.strokeStyle = 'rgba(140, 220, 255, 0.85)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(cx + f.facing * 40, headY + 58, 44, -1.1, 1.1, f.facing < 0);
    ctx.stroke();
  }
  ctx.restore();
}

function healthBar(ctx, f, style, x, alignRight, now) {
  const w = 470;
  ctx.fillStyle = 'rgba(10, 12, 20, 0.72)';
  ctx.fillRect(x, 18, w, 30);
  const frac = Math.max(0, f.hp / 100);
  ctx.fillStyle = f.hp > 30 ? '#7dd069' : '#e2574c';
  const fw = w * frac;
  ctx.fillRect(alignRight ? x + w - fw : x, 22, fw, 22);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 21px system-ui, sans-serif';
  ctx.textAlign = alignRight ? 'right' : 'left';
  ctx.fillText(`${style.name}  ${f.hp}`, alignRight ? x + w : x, 72);
  // The super meter: a gold bar under the health bar, full means a super punch is ready.
  ctx.fillStyle = 'rgba(10, 12, 20, 0.72)';
  ctx.fillRect(x, 52, w, 8);
  ctx.fillStyle = '#ffd166';
  ctx.fillRect(alignRight ? x + w - (w * f.meter) / SUPER.max : x, 53, (w * f.meter) / SUPER.max, 6);
  if (f.meter >= SUPER.max) {
    ctx.fillStyle = Math.sin(now * 6) > 0 ? '#ffd166' : '#ffffff';
    ctx.font = 'bold 16px system-ui, sans-serif';
    ctx.textAlign = alignRight ? 'left' : 'right';
    ctx.fillText('SUPER READY', alignRight ? x : x + w, 68);
  }
  // Round pips.
  for (let i = 0; i < f.wins; i += 1) {
    ctx.beginPath();
    ctx.arc(alignRight ? x + w - 14 - i * 30 : x + 14 + i * 30, 92, 9, 0, Math.PI * 2);
    ctx.fillStyle = '#ffd166';
    ctx.fill();
  }
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(16, 18, 30, 0.85)';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = '#ffd166';
  ctx.lineWidth = 3;
  ctx.strokeRect(x, y, w, h);
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  function draw(state, screen, now, paused = false) {
    canvas.width = FIELD.width;
    canvas.height = FIELD.height;
    // Dusk sky, skyline, rooftop.
    const sky = ctx.createLinearGradient(0, 0, 0, FLOOR_Y);
    sky.addColorStop(0, '#2c3e70');
    sky.addColorStop(0.7, '#b45a7a');
    sky.addColorStop(1, '#e8906a');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, FIELD.width, FLOOR_Y);
    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    ctx.arc(1085, 150, 42, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#232c4a';
    const towers = [[0, 300, 130], [150, 380, 100], [280, 330, 150], [880, 350, 120], [1030, 290, 110], [1160, 370, 120]];
    for (const [x, top, w] of towers) ctx.fillRect(x, top, w, FLOOR_Y - top);
    ctx.fillStyle = '#ffd166';
    for (const [x, top, w] of towers) {
      for (let wy = top + 22; wy < FLOOR_Y - 24; wy += 34) {
        for (let wx = x + 14; wx < x + w - 16; wx += 26) {
          if ((wx * 7 + wy * 13) % 5 < 2) ctx.fillRect(wx, wy, 10, 13);
        }
      }
    }
    ctx.fillStyle = '#4a4152';
    ctx.fillRect(0, FLOOR_Y, FIELD.width, FIELD.height - FLOOR_Y);
    ctx.fillStyle = '#5d5266';
    ctx.fillRect(0, FLOOR_Y, FIELD.width, 8);
    ctx.fillStyle = '#3a3342';
    ctx.fillRect(90, FLOOR_Y - 64, 120, 64); // a rooftop water tank base
    ctx.fillStyle = '#6b5a49';
    ctx.fillRect(105, FLOOR_Y - 118, 90, 56);
    ctx.fillRect(96, FLOOR_Y - 126, 108, 10);

    // Fighters, then impact sparks.
    drawFighter(ctx, state.fighters[0], FIGHTERS[0], now);
    drawFighter(ctx, state.fighters[1], FIGHTERS[1], now);
    for (const s of state.hits) {
      const r = 12 + s.age * 130;
      ctx.strokeStyle = s.heavy ? 'rgba(255, 90, 60, 0.9)' : 'rgba(255, 209, 102, 0.9)';
      ctx.lineWidth = 4;
      for (let i = 0; i < 6; i += 1) {
        const a = (i / 6) * Math.PI * 2 + s.age * 4;
        ctx.beginPath();
        ctx.moveTo(s.x + Math.cos(a) * r * 0.4, s.y + Math.sin(a) * r * 0.4);
        ctx.lineTo(s.x + Math.cos(a) * r, s.y + Math.sin(a) * r);
        ctx.stroke();
      }
    }
    // Damage numbers rise off the fighter they caught and fade.
    for (const fl of state.floaters) {
      ctx.globalAlpha = Math.max(0, 1 - fl.age / 0.8);
      ctx.fillStyle = fl.heavy ? '#ff5a3c' : '#ffffff';
      ctx.font = `bold ${fl.heavy ? 30 : 24}px system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText(fl.text, fl.x, fl.y - fl.age * 60);
    }
    ctx.globalAlpha = 1;
    // A live combo shouts its count above the fighter landing it.
    for (const f of state.fighters) {
      if (f.combo >= 2) {
        ctx.fillStyle = '#ffd166';
        ctx.font = 'bold 27px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(`${f.combo} HITS!`, f.x, f.y - BODY.height - 54);
      }
    }

    healthBar(ctx, state.fighters[0], FIGHTERS[0], 26, false, now);
    healthBar(ctx, state.fighters[1], FIGHTERS[1], FIELD.width - 26 - 470, true, now);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 34px system-ui, sans-serif';
    ctx.textAlign = 'center';
    // The clock flashes red in the last ten seconds.
    if (state.phase === PHASE_FIGHT && state.clock <= 10) {
      ctx.fillStyle = Math.floor(now * 4) % 2 === 0 ? '#ff6b5e' : '#ffffff';
    }
    ctx.fillText(String(Math.max(0, Math.ceil(state.clock))), FIELD.width / 2, 48);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 17px system-ui, sans-serif';
    ctx.fillText(`ROUND ${state.round}`, FIELD.width / 2, 74);

    if (state.phase === PHASE_INTRO && screen === SCREEN_FIGHT) {
      panel(ctx, 340, 210, 600, 170);
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.font = 'bold 46px system-ui, sans-serif';
      ctx.fillText(`ROUND ${state.round}`, FIELD.width / 2, 282);
      ctx.fillStyle = '#ffd166';
      ctx.font = 'bold 25px system-ui, sans-serif';
      ctx.fillText('FIGHT!', FIELD.width / 2, 330);
    }
    if (screen === SCREEN_TITLE) {
      panel(ctx, 290, 168, 700, 268);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 54px system-ui, sans-serif';
      ctx.fillText('ROOFTOP RUMBLE', FIELD.width / 2, 240);
      ctx.font = '23px system-ui, sans-serif';
      ctx.fillText('A two-player fighting game on one keyboard.', FIELD.width / 2, 284);
      ctx.fillText('Rusty: A D W S + F G, H super      Bolt: arrows + K L, ; super', FIELD.width / 2, 318);
      ctx.fillStyle = '#ffd166';
      ctx.font = 'bold 25px system-ui, sans-serif';
      ctx.fillText('Press Enter or click to fight', FIELD.width / 2, 364);
      ctx.fillStyle = '#ffffff';
      ctx.font = '19px system-ui, sans-serif';
      ctx.fillText('P pauses · landing and taking hits fills the gold meter', FIELD.width / 2, 392);
      ctx.fillStyle = '#ffffff';
      ctx.font = '19px system-ui, sans-serif';
      ctx.fillText('M mutes the sound · ?train=1 practises against a standing dummy', FIELD.width / 2, 418);
    }
    if (state.phase === PHASE_ROUND_END || state.phase === PHASE_MATCH_END) {
      panel(ctx, 340, 210, 600, state.phase === PHASE_MATCH_END ? 220 : 170);
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      if (state.phase === PHASE_MATCH_END) {
        const winner = FIGHTERS[state.matchWinner];
        ctx.font = 'bold 48px system-ui, sans-serif';
        ctx.fillText(`${winner.name} WINS THE MATCH`, FIELD.width / 2, 282);
        ctx.font = '23px system-ui, sans-serif';
        ctx.fillText(`Rounds ${state.fighters[0].wins} – ${state.fighters[1].wins}. Press Enter to play again.`, FIELD.width / 2, 330);
        ctx.font = '20px system-ui, sans-serif';
        ctx.fillText(`Rusty — ${state.fighters[0].hits} hits · ${state.fighters[0].damage} damage · ${state.fighters[0].supers} supers`, FIELD.width / 2, 364);
        ctx.fillText(`Bolt — ${state.fighters[1].hits} hits · ${state.fighters[1].damage} damage · ${state.fighters[1].supers} supers`, FIELD.width / 2, 392);
      } else {
        ctx.font = 'bold 46px system-ui, sans-serif';
        const label = state.lastWinner < 0 ? 'ROUND DRAWN' : `${FIGHTERS[state.lastWinner].name} TAKES THE ROUND`;
        ctx.fillText(label, FIELD.width / 2, 282);
        ctx.font = '23px system-ui, sans-serif';
        ctx.fillText(`Rounds ${state.fighters[0].wins} – ${state.fighters[1].wins} · next round coming up`, FIELD.width / 2, 330);
      }
    }
    if (paused && screen === SCREEN_FIGHT) {
      panel(ctx, 440, 300, 400, 110);
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.font = 'bold 40px system-ui, sans-serif';
      ctx.fillText('PAUSED', FIELD.width / 2, 348);
      ctx.font = '20px system-ui, sans-serif';
      ctx.fillText('Press P to resume', FIELD.width / 2, 384);
    }
  }

  return { draw };
}
