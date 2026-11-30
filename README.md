[![make.fun · best-two-player-fighting-game-20261129-1200](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/c6mnxczqw8-beep/makefun-fightinggame-20261129/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/c6mnxczqw8-beep/makefun-fightinggame-20261129/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)

# Rooftop Rumble — a two-player fighting game

Two doodle robots — **Rusty** and **Bolt** — brawl on a rooftop
at dusk. Both players share one keyboard:

- **Rusty:** A/D move, W jump, S block, F light punch, G heavy punch
- **Bolt:** arrow keys move/jump/block, K light punch, L heavy punch

Light punches are quick and short; heavy punches are slow, long
and hard, and they stun longer (0.42s against 0.26s), and their ranges are drawn on the robots' arms, so a
screenshot shows exactly how far a punch reaches. A punch only
connects in front of the attacker — a foe who slipped behind it
is safe. Blocking turns a hit into a single chip point. Each round
opens with a short ROUND n — FIGHT! banner before the fighters can
move. Landing and taking hits fill a gold super meter under each
health bar, and a full meter fires one super punch — H for Rusty,
semicolon for Bolt — the longest, hardest hit in the game, which
also carries across rounds. Every landed hit freezes both fighters
for a beat and pops its damage over the fighter it caught; clean
hits chain into a combo that shouts its count above the fighter
landing it. The round clock flashes red in the last ten seconds, P
pauses the fight, M mutes the sound, and tiny WebAudio effects
sound once the first Enter or click unlocks audio. A match-end
banner shows each fighter's hits, damage and supers, and the
winner hops for joy. ?train=1 turns Bolt into a standing dummy
for practising. Health bars, round pips and a
60-second clock run across the top; a KO or the clock ends the
round, and the first robot to take two rounds wins the match,
announced on the winner's banner. On the title screen the robots
spar by themselves until someone presses Enter.

The game is plain static files under `game/` (no build step, no
network). `main.ts` hands it in: it copies `game/` and
`screenshots/` to the output directory and writes the dossier.
Serve it locally with `node serve.ts`, then open
http://localhost:8080.

The screenshots are real renders of this code, staged with the
game's own `?shot=` scenes and its sparring brain: the title
face-off, a punch caught mid-flight with the health bars already
separated, and the end of a full match.
