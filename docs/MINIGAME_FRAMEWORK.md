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


### Fishing Harbor: Bait Shop Restock Rush

The Castaway/Bluefin bait counter now has a distinct employment activity. The
player drives a stock cart through the back room, catches moving bait crates,
and places each crate on its matching shelf before the conveyor carries it away.

- **Lifecycle:** daily shift, active timed simulation, four stock orders, explicit
  success/failure results screen, success at three or more correct shelves, wages,
  employee bait allowance, and next-day replay. A recorded shift day also blocks
  clock rollback from reopening the same completed shift.
- **Asset plan:** reuses the authored bait-shop location and existing stockroom
  visual language. The playfield is a lightweight procedural canvas; no GLB,
  texture pack, or paid asset is added.
- **Animation plan:** the conveyor and incoming crate move continuously; the cart
  responds to acceleration and steering; the carried crate follows the forks;
  the wet-floor zone slows the cart and records a handling penalty.
- **Interaction plan:** A/D and W/S steer on independent axes; Space or the
  touch PICK / PLACE control lifts and stocks crates; the on-screen directional
  pad supports touch. The player must intercept a moving crate, steer around a
  wet-floor hazard, and align with the correct shelf before placing it.
- **UI plan:** four labeled shelves, highlighted order, moving conveyor, cart,
  carried crate, wet-floor warning, timer, score, missed/mistake counters,
  pickup/place control, directional pad, and shift cancellation.
- **Fallback plan:** all gameplay visuals are drawn on a local 2D canvas and do
  not depend on GLB loading, audio, network access, or an external service.
- **Perf plan:** one 640×360 canvas, one bounded stock list, four orders, capped
  100 ms simulation steps, and no new Three.js meshes or per-frame allocations
  beyond the small returned HUD snapshot.
- **Progression:** the shift record lives inside the existing
  `harborJobs.baitShop` object. Success pays 20+ DreamBucks based on score and
  quality, adds one employee bait per correct shelf, and grants a small Smarts
  increase. A completed shift is limited to once per in-game day; cancelling
  before completion pays nothing. No top-level save schema is introduced.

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


### Fishing Harbor: Boatworks Precision Repair (employment activity)

Bay Boat Rentals now offers a hands-on Boatworks employment shift through the
existing service counter. This is a career activity separate from the four core
Harbor minigames listed above.

- **Lifecycle:** daily shift, continuous three-station repair simulation,
  success/failure result, quality-based wages, and next-day replay. A completed
  attempt blocks same-day replay and clock rollback; cancelling before a result
  does not consume the daily attempt.
- **Asset plan:** launches from the existing authored Bay Boat Rentals service
  interaction. The repair diagram is procedural canvas UI. Existing boatworks
  GLB props (tool cart, engine stand, and parts shelf) are left untouched and are
  not loaded by this activity yet; no GLB is replaced or generated and no paid
  asset is added.
- **Animation plan:** three work targets drift slightly while the repair head
  moves with acceleration; station progress and tool heat animate continuously.
  No new AnimationController clip is required.
- **Interaction plan:** WASD/arrow keys or a touch directional pad steer the
  repair head; 1/2/3 select deck sander, torque wrench, or marine sealant; Q/R
  adjust pressure; holding Space or the touch repair button applies the tool.
  Each station requires the correct tool, target alignment, and a station-specific
  pressure band. Excess pressure overheats the tool; releasing it cools the head.
- **UI plan:** hull repair diagram, moving work rings, per-station progress,
  selected tool, pressure and heat gauges, timer, score, mistakes, success/failure
  results, accessible controls, and cancellation.
- **Fallback plan:** the complete repair surface is drawn locally on one canvas;
  it does not depend on GLB hydration, WebAudio, network access, or an external
  service.
- **Perf plan:** one 640×360 canvas, three fixed work stations, capped 100 ms
  simulation steps, and no new Three.js meshes or per-frame asset loads.
- **Progression:** shift records live inside the existing harborJobs.boatMaintenance
  object. Successful completion of all three repairs pays 30–72 DreamBucks based
  on quality and grants existing energy/hygiene/smarts stat changes. Failed
  shifts pay nothing. No top-level save schema is introduced.


### Fishing Harbor: Harbor Courier Delivery Run (career skill activity)

Bay Boat Rentals offers a waterborne courier shift after the player boards a
serviced owned or same-day rental boat. The route uses three existing numbered
Harbor Buoy Course markers as offshore delivery relays; it does not create
replacement buoys or new binary assets.

- **Lifecycle:** start only while aboard and safely moored at the marina;
  continuous boat travel, three ordered package deliveries, success/failure,
  quality-based wages, cancellation without consuming the daily attempt, and a
  once-per-in-game-day completed shift. Completed attempts block clock rollback.
- **Asset plan:** reuse the existing authentic buoy GLBs and their authored
  HarborBuoyCourse placements for East Channel, Outer Water, and West Crossing.
  The courier panel is DOM UI; no GLB or paid asset is added.
- **Animation plan:** the existing player boat model follows the normal throttle,
  rudder, wake, collision, and water-boundary simulation. The current delivery
  buoy is highlighted by the existing course marker controller.
- **Interaction plan:** W/S throttle, A/D rudder, C starts at the marina, E
  unloads only inside a 42 m delivery radius while speed is at or below 1.8 m/s,
  X cancels, F docks only at the marina, and R invokes Harbor Rescue. Existing
  touch boat movement remains active; the courier panel provides a large
  Deliver Cargo button and a cancellation control.
- **Skill/risk plan:** players must pilot a real boat between three ordered
  offshore stops, approach each relay, reduce speed before unloading, protect
  cargo from high-speed handling, avoid collisions and boundaries, and finish
  before the 210-second route timer expires. Cargo condition, delivery count,
  collisions, route time, and quality determine the wage.
- **UI plan:** highlighted next buoy, ordered delivery count, remaining time,
  live speed, cargo-condition bar, docking guidance, explicit success/failure
  result, wages, and cancellation. The prompt also exposes the C/E/X/R controls.
- **Fallback plan:** the route uses the existing procedural buoy rings whenever
  authentic buoy GLBs have not finished loading. The panel and simulation do
  not depend on audio, network calls, or external services.
- **Perf plan:** three immutable route stops, one small DOM panel, existing boat
  physics and buoy marker nodes, and a simulation step capped at 50 ms. No new
  Three.js meshes or per-frame asset loads are introduced.
- **Progression:** the career record lives inside the existing harborJobs.courier
  object, alongside market, bait-shop, and boat-maintenance records. Three
  successful deliveries pay 38–106 DreamBucks based on cargo quality and grant
  existing energy, hygiene, and smarts stat changes. Failed completed attempts
  consume the day's shift but pay no wages; cancellation before a result
  consumes nothing. No top-level save schema is introduced.

### Fishing Harbor: Cannery Gantry Crane (employment activity)

Three cargo lifts, independent gantry/trolley/hoist controls, acceleration and damped load swing, an obstruction requiring 45% clearance, precision release and quality scoring. Instructions, three-second countdown, 125-second active shift, success/failure result, 50–115 DreamBucks on success, daily replay, cancellation without reward. WASD/arrows plus Q/E and Space, equivalent pointer-held controls. A local 640x350 canvas animates trolley, hook, cargo and clearance; existing cannery GLB and workplace room are the environment. No new GLB or clips required; static in-world host, animated 2D simulation, no external asset/service dependency, bounded three-object inventory and 50ms simulation step. Record persists in fishing.dockCrane.
