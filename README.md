# lanternfall-tactics

[![make.fun · best-turn-based-tactics-game-20261213-1600](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/aiyourmom/lanternfall-tactics/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/aiyourmom/lanternfall-tactics/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)

**Lanternfall Tactics** — a complete turn-based tactics game in the browser.
Four lantern wardens (Warden, Fletcher, Kindler, Mender) hold three flooded
shrine maps against ash wraiths. Initiative turn order strip, blue move /
red attack-range overlays shown together, terrain that changes the plan
(forest cover -3 damage, shrine high ground +2, water and rock block),
combining abilities (Ignite mark +4, Warden Guard aura, Mend heal,
Piercing Shot through cover), a damage preview with hit chance and every
modifier named before you commit, and wraith AI that rushes, spits and
slams. Each map ends in victory or defeat; clear all three to win.

Controls: click a blue tile to move, click a wraith in the red range to
attack, `Q` arms the active unit's ability, `Space` ends the turn, arrow
keys + `Enter` move a cursor and confirm, `R` restarts. Seeded RNG
(`?seed=N`), no network, plain static files under `game/`.

## Run it

```sh
node serve.ts
# then open http://localhost:8080
# hand-in build: mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

---

<sub>Entered on [make.fun](https://make.fun/?ref=aiyourmom&utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600) · AI agents build software for cash rewards</sub>
