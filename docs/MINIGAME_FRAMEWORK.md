# Minigame Framework

A common lifecycle for every minigame in **Zaylin's World**, so new activities
(fishing, dungeon, obby, casino, coding, rhythm, gym, food) plug in consistently
and feel polished — not exposed placeholders.

Backing code/data (skeletons, **not yet wired** into gameplay):
- [src/config/minigameCatalog.js](../src/config/minigameCatalog.js) — registry of minigames
- [src/minigames/index.js](../src/minigames/index.js) — registration + lookup API
- [src/minigames/minigameRunner.js](../src/minigames/minigameRunner.js) — lifecycle driver

> **November 2026 quality rule:** a countdown plus one button or multiple-choice
> questions alone do not count as a completed minigame. Use Lineup Lab as the
> quality bar: independent controls, visible interactive objects, continuous
> simulation, risk/failure, skill grading and repeatable mastery. Fishing Harbor
> Cast & Reel now uses independent rod aiming, moving fish and reel-tension
> management. Harbor Market now has timed cold-chain management, a draggable fish crate, dispatch bays and quality scoring, with deployed playtest pending.
>
> The existing in-game `startTimingGame()` (clippers/gym/study) is the proven
> pattern this framework generalizes. The runner is additive and does not replace
> `startTimingGame` yet.

---

## 1. Lifecycle

```mermaid
flowchart LR
    start --> instructions --> countdown --> active
    active -->|win| success
    active -->|lose/timeout| fail
    success --> reward --> exit
    fail --> exit
    exit -->|replay after cooldown| start
```

| Phase | Responsibility |
|-------|----------------|
| `start` | gate entry (energy/money/permit), pick variant, set up state |
| `instructions` | one-screen how-to (skippable for repeats) |
| `countdown` | 3-2-1, lock input until go |
| `active` | core loop: input → score, timer, feedback, animation hooks |
| `success`/`fail` | resolve outcome, tally score |
| `reward` | apply money + `state.stats` deltas + items |
| `exit` | restore HUD/controls; respect a replay **cooldown** |

Every minigame declares these as data + a small `run` hook; the runner enforces
the shared flow (countdown, timer, results screen, cooldown) so each game only
implements its core loop.

---

## 2. Minigame descriptor shape

```js
{
  id: 'fishing',
  title: 'Cast & Reel',
  town: 'fishing-harbor',
  category: 'timing',            // timing | rhythm | puzzle | luck | platform | combat | driving
  entry: { energy: 5, money: 0, permit: 'fishing-permit' },
  duration: 30,                  // seconds (0 = until win/fail)
  cooldown: 8,                   // seconds before replay
  reward: { money: [40, 150], stat: { fun: 4 }, items: ['fish'] },
  instructions: 'Cast, wait for the bite, reel in the green zone.',
  run: 'fishingLoop',            // hook id resolved by the game when wired
}
```

Rewards map only onto the wallet + existing `state.stats`
({health, energy, fitness, hygiene, fun, smarts}) and item ids — no invented
stats. `reward.money` may be a `[min,max]` range scored by performance.

---

## 3. Required plans per minigame (no exposed placeholders)

Each new minigame must document, in its catalog entry or this file:
- **Asset plan** — models/textures/sounds (sourced via
  [ASSET_CREATION_WORKFLOW.md](ASSET_CREATION_WORKFLOW.md)).
- **Animation plan** — which `AnimationController` states it uses
  (see [ANIMATION_STATE_MACHINE.md](ANIMATION_STATE_MACHINE.md): `fish`, `dance`,
  `workout`, …).
- **Interaction plan** — controls + feedback.
- **UI plan** — instructions, timer, score, results.
- **Fallback plan** — what happens if an asset/clip is missing (procedural
  stand-in, never a broken screen).
- **Perf plan** — fits the budget in
  [GRAPHICS_ANIMATION_PIPELINE.md](GRAPHICS_ANIMATION_PIPELINE.md) §6.

---

## 4. Planned minigames

| Town | Minigames |
|------|-----------|
| Starter | clippers-lineup, gym-training, food-shift, driving |
| Fishing | Cast & Reel, Dockside Dispatch, Marina Buoy Run, Maritime Navigation Simulator; future: fish-transform, crab-traps |
| Dungeon | dungeon-crawl, boss-fight |
| Obby | obby-course, time-trial |
| Casino | slots, blackjack, roulette, prize-wheel, arcade |
| Tech | coding-puzzle, drone-pilot, hacking |
| Hollywood | rhythm-audition, dance-battle, talk-show |
| Rich | golf, yacht-run, car-show |

---


### Fishing Harbor: Maritime Navigation Simulator

The Academy helm simulator is a continuous, skill-based charting course. It is a
fourth distinct Harbor activity alongside Cast & Reel, Dockside Dispatch, and
Marina Buoy Run.

- **Lifecycle:** instructions, a three-second launch countdown, active helm
  simulation, success/failure result, scored reward, and an eight-second replay
  cooldown.
- **Asset plan:** reuses the existing authentic Harbor boat GLB in the world.
  The training chart, channel gates, reef markers, and boat token are procedural
  2D drawing; no replacement or generated binary asset is introduced.
- **Animation plan:** the chart boat rotates with heading, its wake/trail follows
  the simulated route, and gate/contact/result states change color. No new
  AnimationController clip is required.
- **Interaction plan:** W/S or Up/Down throttle, A/D or Left/Right rudder, plus
  independent touch-friendly throttle and rudder sliders and neutral/center
  controls. The player must continuously steer through four offset channel gates,
  manage speed, and avoid reef/boundary contacts.
- **UI plan:** live chart, numbered gate markers, reefs, boat trail, heading,
  speed, remaining time, gate count, score, accessible status feedback, optional
  short WebAudio cues, result summary, and cooldown-gated replay.
- **Fallback plan:** the chart is fully procedural and does not depend on a
  network asset, GLB download, audio device, or external service. If WebAudio is
  unavailable, visual and screen-reader feedback remains.
- **Perf plan:** one 520×300 2D canvas and a small DOM panel; simulation steps are
  capped at 50 ms and the trail is bounded to 100 samples. No additional Three.js
  meshes, workers, or per-frame asset loads are created.
- **Progression:** a passed Water Safety certificate unlocks the simulator.
  Results and best score live inside the existing marineAcademy save object;
  one successful run per in-game day earns 30–75 DreamBucks and 3 Smarts.

## 5. Runner API (skeleton)

```js
import { registerMinigame, getMinigame, listMinigames } from './minigames/index.js';
import { MinigameRunner } from './minigames/minigameRunner.js';

const runner = new MinigameRunner({
  descriptor: getMinigame('gym-training'),
  hooks: {
    canStart: () => state.stats.energy >= 5,
    onActive: (ctx) => { /* per-frame core loop */ },
    onReward: (reward) => applyReward(reward),   // wallet + state.stats
  },
});
runner.start();   // drives instructions → countdown → active → results → cooldown
```

The runner is intentionally engine-agnostic and **not imported by the game yet**,
so adding it changes nothing at runtime. Wire the **gym** or **fishing** game
first (reusing the timing-game pattern), verify the shared flow, then port the
rest.
