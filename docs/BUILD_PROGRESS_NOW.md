# Zaylins live build progress and unfinished-work queue

Audit date: 2026-11-21  
Repository: `ataymia/zaylinsworld`  
Production branch: `main` (direct, narrow reviewed commits per Mia's workflow)  
Baseline: 2026-10-19 merged Harbor visual rebuild, commit `89e0a58475bdbee12ae0fa15d920d1035b4ed370`

## How to read status

- **Implemented:** source and automated guards exist. This is NOT a visual acceptance claim.
- **QA needed:** needs proof in the running WebGL browser build and a real device.
- **Partial:** working subset exists, but required features still absent.
- **Not playable:** planning data or assets exist; do not label the town finished.

The 53 KB master checklist was created before the large-world cutover.
Its many unchecked Phase 2–7 entries are historical and must not be rebuilt
without checking `main`. The August active-phase ledger is also older than
the October Harbor work. This file is the current source-of-truth handoff;
update it after each narrowly scoped code/QA slice.

## Playable world status

| Town | Runtime | Next playable-release blocker |
| --- | --- | --- |
| Starter Town | **Implemented; QA needed** | Real 2,000 × 2,000 drive, saves, interactions, visual parity, performance and police soak acceptance |
| Fishing Harbor | **Partial playable** | Real boat steering/travel, proper business interiors, deeper jobs/school/services and deployed visual QA |
| Rich Hills | Not playable | Create curated town package after Harbor passes acceptance |
| TechTown | Not playable | Distinct technology gameplay and world/city package |
| Casino Strip | Not playable | Age-appropriate arcade/probability systems, safety and complete town |
| Obby Canyon | Not playable | Traversable canyon/parkour systems, school, jobs and recovery |
| Dungeon Outskirts | Not playable | Complete distinct fantasy-town adventure systems |
| Starline City | Not playable | Production/entertainment district and full playable systems |
| Aqualume | Not playable | Underwater locomotion, life support, water route, marine services and save-safe transitions |

*The nine town blueprints and ten image references are design targets, not evidence
of working 3D implementation. A scene that uses crude identical boxes does not
satisfy the approved visual direction.*


## December 1 Harbor cannery and land service expansion
- Add a distinct continuous crane employment activity with three cargo lifts, independent controls, load swing, clearance obstacle, success/failure, daily replay and save-safe graded wages. Add four authored land building entrances (cannery, marina condos and two seaside cottages), named hosts, and services; total 17 rooms. CI and live acceptance pending. Offshore lighthouse/houseboats and warehouse art still need explicit access decisions and playtest.

## Confirmed existing technical foundations (do not replace)

- [x] Modular avatar and Character Studio; saved appearance; accessory fitting foundation
- [x] Large Starter Town footprint, streaming cells, connected road graph, district coverage
- [x] Starter Town navigation, traffic controls, pedestrians and named scheduled NPCs
- [x] Vehicle driving, repairs, fuel, ownership, Starter Town functional locations
- [x] School subjects/certificate, four career foundations, housing and property desk
- [x] Police wanted system, pursuits and recoveries; crime alternatives need further depth
- [x] Quest/mission, dialogue and save/migration foundations
- [x] Fishing Harbor arrival road, themed exterior assets, piers, traffic, signals and shore
- [x] Fishing skill challenge with moving fish, rod aiming, held/released reel and snap-risk tension, cast/bite timing, market sale/bait and school rod upgrade loop. Automated tests; visual acceptance pending.

These items are source/automated-test implementation statements; device acceptance
is separately required.

## Production patches on November 21, 2026

- [x] `35b9cdf1`: relocate boat-rental *shuttle* arrival to the safe central pier; stop repeated map-marker resets; test the landing, saved-town marker setup and wiring. **Does not implement a drivable rental boat.**
- [x] `f2ff6bb8`: introduce separate west/central/east catch pools, protect rare deep-water fish with a free East Pier permit, check current wanted status before issuing, preserve/sanitize permit data across saves and test the mechanics.
- [ ] Verify both commits in the final target deployment and perform human playtest. CI alone is insufficient.

## November 22 cold-chain integrity patch (source implementation, device QA pending)

- [x] Prevent frozen seafood crates from earning dispatch points or quality bonuses after warming back into the 1–4°C range. The overchill flag is crate-local and clears for the next crate; inspection routing and existing wage/save schema remain intact.
- [x] Add freeze-then-rewarm regression coverage to `check:harbor-market` including score, quality, and per-crate reset.
- [ ] Confirm deployed mouse/touch/keyboard feedback and full GitHub Actions quality gates before marking device acceptance.

## November 22 Harbor cold-chain feedback follow-up (PR validation pending)

- [x] Use the same crate-local `overChilled` state for the canvas crate stamp, thermometer color, and player guidance. A frozen-then-rewarmed crate now stays marked HOLD / INSPECT instead of falsely showing green safe status.
- [x] Add regression assertions for frozen/rewarmed, reset warm crates, ready non-inspection crates, and required visual warning wiring.
- [ ] Run full executable quality gate on the proposed commit; inspect GitHub Actions before merging.
- [ ] Deployed mouse, touch, keyboard, inspection routing, and save/reload acceptance still required. No visual acceptance claimed.

## November 25 expired rental service protection (CI and device QA pending)

- Prevent paid marina service on expired rentals; renewal already restores fuel and hull. Regression covers no charge and normal renewal.
- Deployed interaction acceptance remains outstanding.

## Unfinished product queue in dependency order

### P0. Current two-town runtime reliability

- [ ] Run `npm run check`, `npm run audit:characters`, `npm run audit:assets` on the target head and retain GitHub check evidence.
- [ ] Verify live Harbor travel and the relocated shuttle with an existing save and a fresh save.
- [ ] Test boat rentals, purchases, GLB loading, water travel, dock returns, collision, fuel/repair, and mid-water save/reload.
- [ ] Playtest Dockside Dispatch crate drag/drop, touch cooling and pointer capture, overchill/overheat, timeouts, keyboard controls (C + 1/2/3), wages, daily shift lockout and save/reload.
- [ ] Test Maritime Academy questions, buttons/keyboard, daily lessons, first-pass award, certificates and save/reload.
- [ ] Test Marina Buoy Run authentic buoy loading, B-start at dock, race timer, checkpoint sequence, certificate bonus, replays without duplicate pay and boat-rescue cancellation.
- [ ] Verify West/Central fishing accessible, East permit-required, permit denied under active heat, and permit persists through reload.
- [ ] Playtest fishing aim/reel/tension on mouse, keyboard and touch; confirm fish motion clarity, difficulty, no rapid-space exploit and failure feedback.
- [ ] Validate all functional Starter Town doors, return positions, city roads and police/service routes.
- [ ] Complete deployed 5-minute stationary, 15-minute travel and 60-minute mixed-play stability matrix, including Low/Auto presets.
- [ ] Visual parity: readable signs, correct authentic GLBs, no props in driving lanes or floating/blocked interiors.
- [ ] Validate clean-browser and existing-player save continuity; record and fix reproducible defects.

### P1. Fishing Harbor, a complete second-town gameplay package

- [x] First playable boat slice: rental/purchase, controls, bounds, pier collision, docking, service, emergency water rescue and saved water position using existing Harbor boat GLB. **Device acceptance still required.**
- [x] Marina Buoy Run: six sequential water-safe checkpoints, existing authored buoy GLBs, golden active marker, on-boat timer/prompts, cancellation, best times, daily payouts and Maritime Academy certificate bonus. **Live browser acceptance pending.**
- [ ] Multiple boat types, NPC water traffic, rescue missions and full marine services.
- [ ] Add real player and NPC water routes, buoy safety signals and water-boundary/recovery rules.
- [ ] Provide Harbor civic/retail/residential enterable interiors with functional exit registration; no decorative unreachable playable-block buildings.
- [x] Harbor Catch Market **Dockside Dispatch minigame**: four timed physical crate-handling rounds, independently controlled cold-chain ice chute, 1–4°C safe temperature band, conveyor clock, drag-and-drop handling bays, keyboard alternative, time/quality scoring and wages, daily shift rule and saved career records. **Live acceptance pending.**
- [x] Add the Bluefin Bait & Tackle Restock Rush employment activity: steer a stock cart on two axes, intercept moving bait crates, avoid the wet-floor hazard, match four labeled shelves, earn scored wages and employee bait, and save a once-per-day record. **CI/device QA pending.**
- [x] Add the Boatworks Precision Repair employment shift with three tool-specific moving work targets, pressure/heat management, scoring, failure, touch/keyboard controls, quality wages and save-safe daily progression. Dock work and courier delivery remain outstanding.
- [x] Maritime Academy Water Safety & Navigation: 8 question bank, 4-question graded lessons, daily attempt policy, first-pass certification/one-time award, stat gains and save migration. **Device QA pending.**
- [ ] Complete Maritime Academy advanced navigation suite, clinic, local housing, and patrol/restitution/service behavior. The first playable helm-simulator slice is merged; deployed/device QA remains outstanding.
- [ ] Add weather/ambient coastal behavior and curated population using existing Harbor assets.
- [ ] Add local story, missions, town-specific unlocks, water safety and legal/risky alternatives.
- [ ] Pass the full town release standard from `PLAYABLE_TOWN_RELEASE_STANDARD.md`.

### P2. Starter Town polish and mission depth

- [ ] Author/retarget named locomotion and action clips; test clothing/body extremes.
- [ ] Complete optional legal/risky/observer orientation without mandatory assault or mugging.
- [ ] Expand distinct jobs and school subject activities; tighten consequence/repair/civic loops.
- [ ] Resolve visual asset and readable-road acceptance without shrinking/replacing the existing city.
- [ ] Validate every no-fake-prompt interaction and final UI accessibility/controller policy.

### P3. Remaining cities, one independently accepted town at a time

- [ ] Rich Hills
- [ ] TechTown
- [ ] Casino Strip
- [ ] Obby Canyon
- [ ] Dungeon Outskirts
- [ ] Starline City
- [ ] Aqualume

Each must have true local architecture, enterable interiors, roads/travel,
population, school, work, housing, law, quests, save migration, collision and
performance verification. Do not promote an art preview to "playable".

### P4. Whole-world release

- [ ] Cross-town main plot and progression; optional legal and risky pathways
- [ ] Economy, balancing, minigames, visuals, NPC animations and world systems
- [ ] Long-session soak, multi-town memory/saves, rollback and browser compatibility
- [ ] Kid-facing safety, accessibility, asset/license review and launch readiness

## Non-negotiable construction rules

1. Preserve the existing **2,000 × 2,000 playable Starter Town** and working user saves.
2. Use existing authentic model packs and the approved district/map reference art.
3. Every new gameplay prompt must deliver an actual working result.
3a. **Minigames are skill-based playable activities, never spacebar spam or a token quiz**. Require multiple relevant controls and meaningful player decisions, audiovisual feedback, mastery, failure and scoring. Follow the Lineup Lab standard (tool choice, continuous manipulation, skill score); Harbor Market Dockside Dispatch now adds physical crate drag-and-drop, live cold-chain management, timed dispatch and quality scoring. Awaiting device acceptance.
4. Ship one testable system slice per commit and watch the quality/deployment gates.
5. Do not count an untested build, asset inventory record or blueprint as completed gameplay.
6. Use the active `main` history. No PR unless explicitly requested.

## Acceptance references

- `DEPLOYED_ACCEPTANCE_RUNBOOK.md`
- `PLAYABLE_TOWN_RELEASE_STANDARD.md`
- `FISHING_HARBOR_BLUEPRINT.md`
- `WORLD_VISUAL_REFERENCE_BIBLE.md`
- `buildPhaseStatus.js` (historical August ledger, not last production commit)

## November 22 Harbor canceled-shift panel reset (CI and device QA pending)

- [x] Reset Dockside Dispatch round marker and crate coordinates when hiding the panel, preventing stale dragged-crate positions after cancel/restart at the same order index.
- [x] Add lifecycle regression guards to `check:harbor-market` for order marker, crate location, cooling and dragging reset.
- [ ] Confirm executable GitHub Actions gates and deployed cancel/restart on mouse and touch, including pointer capture and fresh/existing saves. No visual acceptance claimed.

## November 22 Harbor interrupted-drag recovery (proposed, device QA pending)

- [x] Abort an active crate drag on canvas `lostpointercapture` without submitting a destination; preserve successful `pointerup` drops and pointer-cancel cleanup.
- [x] Add source-level regression guards for both abort paths, crate position/bay reset, and non-dispatch on lost capture.
- [ ] Confirm CI quality gates, then validate interrupted mouse/touch drags and successful drops in deployed gameplay; existing-save acceptance remains open.

## November 22 Harbor multi-touch crate ownership (branch validation pending)

- [x] Bind crate drag start, movement, release and cancellation to the initiating pointer ID so another finger cannot steal, move, dispatch or abort its crate.
- [x] Clear pointer ownership on successful release, canceled capture, hidden shift and new round; retain the existing keyboard station controls and cold-chain simulation.
- [x] Add pointer-ownership source regression guards to `check:harbor-market`.
- [ ] Run executable quality gates and inspect GitHub Actions before promoting to main; no test success is claimed yet.
- [ ] Real multi-touch device testing: second-finger move/up/cancel, owner drop, lost capture, keyboard alternatives and fresh/existing save continuity.

## November 22 Harbor ice chute multitouch integrity (device QA pending)

- [x] Give the held ice chute its own pointer owner, independent of crate dragging. Unrelated touches cannot release cooling; leaving the button while captured does not stop it.
- [x] Stop cooling on owner release/cancel/capture loss and reset ownership on shift close/new round. Add source regression assertions.
- [ ] Validate simultaneous ice-and-crate touches, browser interruption, keyboard C, and fresh/existing save continuity on real devices. Automated checks do not establish visual acceptance.

## November 23 Harbor ice chute shift lifecycle cleanup (PR validation pending)

- [x] Explicitly release the held ice chute's DOM pointer capture when a shift closes or the order changes, clear cooling ownership, and restore the unpressed button color.
- [x] Update Harbor Market regression guards to check the actual capture release, UI reference, and reset wiring, without changing saved data.
- [ ] Validate GitHub Actions executable gates and real-device cancel/restart, simultaneous touches, keyboard C, and fresh/existing saves before claiming acceptance.


## November 23 Lineup Lab multi-input stability (source QA, deployed QA pending)

- [x] Lineup Lab now uses a single Pointer Events path for mouse, pen and touch, eliminating duplicate touch/pointer cuts. The initiating pointer exclusively controls each stroke, with capture, cancel, capture-loss and window-blur cleanup.
- [x] Add `tools/check-lineup-lab.mjs` and wire `check:lineup-lab` into `npm run check`; guard active pointer ownership, secondary-button rejection, interruption handling, continuous cutting, and script parsing.
- [x] Connector-side source syntax and regression assertions passed. **This does not mean the Node test command or full CI ran.**
- [ ] Inspect GitHub Actions on the new head; run `npm run check` and `npm run check:lineup-lab` in an executable checkout.
- [ ] Device QA: mouse press/move/release, touch draw with a second finger, pen input, pointercancel, tab blur, restart, and result scoring. No visual or save acceptance claimed; no save schema changed.

## November 23 shared gameplay controls focus safety (source implementation; device QA pending)

- [x] Stop gameplay movement, jump, sprint and shortcuts from being triggered by typing in input, textarea, select and contenteditable UI, or modified browser shortcuts.
- [x] Release held keyboard and mouse controls, pending clicks and key edges on browser window blur so returning to the tab cannot resume unintended driving, firing or movement.
- [x] Preserve short key taps until frame consumption; add `tools/check-controls-focus.mjs` behavior tests and include `check:controls-focus` in `npm run check`. No save schema or world geometry changed.
- [ ] Confirm the GitHub Actions Quality Gate on this head, then deployed mouse/keyboard focus, text entry, tab switching while moving/aiming, and clean/existing-save behavior. No device or visual acceptance claimed.

## November 23 Maritime Academy dialog keyboard accessibility (source implementation; QA pending)

- [x] Move focus into the first lesson answer when opening or advancing questions, constrain Tab/Shift+Tab to the answer/exit buttons, and allow Escape to cancel the lesson.
- [x] Restore the previously focused control when the lesson closes if that control remains attached; leave saved academy state, lesson grading, and town geometry unchanged.
- [x] Add source regression guards to the existing `check:marine-academy` test, already included in `npm run check`.
- [ ] Execute `npm run check:marine-academy` and full Quality Gate on the new main head. Source guards have not been executed in this run.
- [ ] Browser/device QA: keyboard Tab wrap, Shift+Tab wrap, Escape, touch/button answer progression, focus restoration after cancellation and completion, fresh/existing saves. No deployed acceptance claimed.

## November 23 world-input handoff safety (source implementation; device QA pending)

- [x] When a keyboard event belongs to an editable control or a modified browser shortcut, immediately release previously held movement, sprint, jump, mouse-fire and pending click/key edges instead of only ignoring the new key. Prevents a player from continuing to walk or fire while typing in an overlay.
- [x] Expand the existing `check:controls-focus` regression with held walking, sprint, firing, queued click, and stale quick-tap cancellation, while retaining ordinary quick-tap and blur behavior. Isolated JavaScript behavioral checks passed for the runtime change; full Node/CI checks are not yet confirmed.
- [ ] Run `npm run check:controls-focus` and full `npm run check` on the current head, then inspect GitHub Actions. Verify typing transitions, Ctrl shortcuts, mouse hold, tab blur, and resumed world controls in deployed keyboard/mouse gameplay with clean and existing saves. No save schema, GLB, or Starter Town geometry changed; no deployed acceptance claimed.

## November 23 Maritime Academy Quality Gate assertion repair

- [x] Retrieved the failed GitHub Actions check job log for run `45233158743`; `npm run check` stopped at `tools/check-marine-academy.mjs:59` because the source assertion expected `event.key==='Tab'` while the working dialog guard correctly uses `event.key!=='Tab'` to return for non-Tab keys.
- [x] Commit `90f2f44359cc707ea806be1ed7cdbd9dde8472f4` corrects the test expectation and adds source guards for forward/reverse focus wrap. No gameplay code, saves, world geometry, or assets changed.
- [ ] Verify fresh GitHub Actions Quality Gate on the updated main head, including character and asset audits; this patch has not yet been confirmed green by CI.
- [ ] Perform deployed keyboard focus and save-continuity QA before marking the Academy dialog accepted.

## November 23 blocked-save boat recovery (CI/device QA pending)

- [x] When an existing save places a moving Harbor boat inside a pier/moored obstruction, normalize its position back to the safe marina dock **and zero its stale speed**. Preserve ownership, occupancy and valid mid-water speed/saves.
- [x] Add regression assertions to the existing `check:harbor-boats` quality gate for obstructed recovery and valid saved motion.
- [ ] Confirm GitHub Actions passes on the new main head; playtest corrupted/legacy save recovery and ordinary mid-water save/reload on a deployed device. No visual acceptance claimed.

## November 23 Lineup Lab replay lifecycle repair (CI/device QA pending)

- [x] Starting Clippers after finishing a haircut now calls the existing reset routine before beginning a new timed attempt, instead of reopening a completed session with the old timer, hair state, and result.
- [x] Added a restart lifecycle source regression assertion to `check:lineup-lab`, already wired into `npm run check`.
- [ ] Run complete GitHub Actions Quality Gate on the latest head; verify Start after Done, time expiry, replay, score/result reset, pointer handling, and game integration on deployed mouse/touch devices. No browser acceptance claimed.

## November 23 Lineup Lab active-stroke lifecycle cleanup (CI/device QA pending)

- [x] Stop and release any active clipper pointer capture on Reset and Done, including completion while the mouse or finger remains held. Prevent stale held strokes from cutting into a newly reset haircut.
- [x] Reject new canvas pointerdown cutting while a completed result is displayed; replay still requires Start Clippers or Try Again.
- [x] Extend `check:lineup-lab` with lifecycle source guards. Connector-side JavaScript parsing and new assertion matches passed; full Node quality gate and deployed browser QA remain unverified.
- [ ] Confirm current-head GitHub Actions and executable `npm run check`, then test held-stroke Reset/Done, secondary touches, replay, scoring and fresh/existing saves on mouse/touch devices.

## November 24 Harbor canonical mooring (PR validation pending)

- Docking now snaps the boat to its canonical marina slip and resets heading and speed before disembarking, so saved mooring matches the next boarding location.
- Added off-center docking and JSON save round-trip regression assertions to check:harbor-boats.
- CI and deployed/device QA pending; no asset or save schema changes.

## November 25 boat boundary save recovery

- Cancel stale velocity when numeric saved boat coordinates are clamped to water bounds; preserve occupancy and valid mid-water momentum. Regression added to harbor boat checks. CI and deployed/device QA pending.
- Docking consistency PR #45 merged after Quality Gate and Runtime Foundation passed; deployed QA remains outstanding.

## November 25 Harbor malformed coordinate recovery

- PR #46 merged after successful Quality Gate and Runtime Foundation checks.
- Missing, nonnumeric or nonfinite saved boat coordinates now cancel stale speed while retaining existing position normalization and occupancy. Added regression cases to check:harbor-boats.
- New CI and deployed/device QA pending.

## November 25 Harbor repeat rescue protection

- Avoid charging another tow fee when the occupied boat is already safely dockable and serviceable; retain assistance for disabled boats and preserve existing saves.
- Add repeat-rescue and disabled-at-marina regression coverage. CI and deployed/device QA pending.

## November 25 marina balance integrity
- Merged rental service protection in PR #49 after both CI workflows passed.
- Proposed zero-cost service balance preservation and legacy-balance regression; CI and deployed QA pending.

## November 25 boat braking transition (CI pending)

- Opposing throttle stops at zero before reversing on the next frame, with regression coverage in both directions.
- Deployed controls and device QA remain outstanding.

## November 25 Maritime Academy daily lockout integrity

- PR #51 boat braking merged after both CI workflows passed.
- Reject stale lesson completions after a newer recorded lesson; regression checks progress, money, smarts and daily lockout. CI and deployed/device QA pending.

## November 25 Academy clock rollback guard (CI pending)

- Reject lesson launch when the recorded study day is ahead of the current game day, matching the completion guard. Regression covers rollback and resumption on a later day.
- Device QA and advanced navigation simulation remain outstanding.

- 2026-11-26: Maritime Academy restores an earned certificate missing from the education inventory on migrated saves, without duplicate cash or certificate entries. Regression added; CI and device QA pending.

## November 27 academy counter integrity (validation pending)

- Normalize migrated pass counts to no more than recorded attempts, preserving earned certification. Added regression assertions; CI and deployed/device QA pending.

## November 28 Academy lesson sequence integrity

- Freeze the selected four-question sequence to prevent accidental removal or reordering during grading; regression covers both mutations. CI and deployed/device QA pending.

## November 28 buoy race coordinate integrity (CI and device QA pending)

- Reject non-finite or non-numeric boat positions before checkpoint advancement; regression covers missing, NaN, infinite and string coordinates. Existing course and rewards unchanged.


## November 28 buoy race deadline fix

- Reject finish-line arrival at the exact time limit; regression covers timeout and unchanged money. CI and deployed/device QA pending.

## November 28 powered pier contact

- Apply elapsed-time hull wear during powered obstruction contact even after speed resets; retain existing impact damage. Regression covers two frame rates, idle and reverse escape. CI and deployed/device QA pending.

## November 28 buoy race reward rollback guard

- Preserve the latest paid day and deny payouts for older race days while allowing practice and later-day rewards. Regression covers rollback and resumption. CI and deployed/device QA pending.

## November 28 buoy race record integrity

- Clamp migrated completions to recorded attempts and preserve positive sub-tenth-second best times across normalization and replay. Regression added; CI and deployed/device QA pending.

## November 28 race readiness integrity (PR #63)

- Reject missing, nonnumeric and nonfinite fuel or hull values before starting a race; regression covers both fields and restored valid readiness. CI and deployed/device QA pending.

## November 29 paused race checkpoint protection (validation pending)
- Prevent zero, negative and nonfinite simulation steps from advancing race checkpoints; regression covers unchanged timer and checkpoint index. Device QA remains outstanding.

## November 29 academy score migration
- Preserve the highest known lesson score when older saves omit or understate the personal best. Regression coverage added; CI and deployed/device QA pending.

## November 29 academy stale-session feedback

- Expired or superseded lessons terminate on the next valid answer without grading it; regression coverage updated. CI and deployed/device QA pending.

## November 29 academy short-screen accessibility

- Bound lesson dialog height and enable internal scrolling so answers and exit remain reachable on short screens. Source regression added; CI and physical-device QA pending.

## November 29 academy dialog event isolation

- Invalidate detached answer and exit callbacks on question redraw or close; guard keyboard callbacks as well. Source regression assertions added. CI and deployed/device QA pending.

## November 29 race session integrity

- Terminate malformed transient buoy race sessions before timer or checkpoint progression; regression covers invalid indices and elapsed times without rewards or record mutation. CI and deployed/device QA pending.

## November 29 paused boat physics

- Zero, negative and nonfinite time steps no longer resolve collisions or apply hull damage. Regression covers transient pier contact with momentum. CI and deployed/device QA pending.

## November 29 boat heading continuity (CI pending)

- Wrap boat heading during steering and save normalization instead of clipping accumulated turns; preserve equivalent orientation on reload.
- Regression checks positive/negative legacy headings and crossing the angular seam. Deployed/device QA remains outstanding.

- 2026-11-29: Harbor boat physics rejects nonnumeric frame durations instead of coercing them into active simulation; regression cases cover string, boolean and null durations. CI and device QA pending.

## November 29 powered boat contact fuel
- Consume engine fuel during blocked powered contact; regression checks both frame rates and idle contact. CI and deployed/device QA pending.

## November 29 water boundary contact

- Detect even sub-centimeter outward movement at the water boundary; stop velocity consistently across frame rates. Regression covers reverse recovery. CI and deployed/device QA pending.

## November 29 disconnected Harbor controls

- Treat absent movement controls as neutral input, preserving normal coasting instead of throwing. Regression compares null/undefined input with neutral controls. CI and device QA pending.

## November 29 disabled boat steering

- Disabled boats coast without powered steering until serviced or rescued; regression covers empty fuel and destroyed hull. CI and device QA pending.

## November 30 Harbor emergency tow balance integrity

- PR #76 merged after Quality Gate and Runtime Foundation passed.
- Free emergency towing preserves existing debt, small balances and missing legacy balances; paid towing still deducts its fee. Regression covers free recovery and existing paid tow behavior. CI and deployed/device QA pending.

## November 30 zero-cost marina service

- PR #78 merged after Quality Gate and Runtime Foundation passed. Free service for indebted players preserves their balance; paid service still requires funds. Regression covers both cases. Deployed/device QA remains outstanding.

## November 30 Maritime Academy helm simulator (implementation branch; CI/device QA pending)

- [x] Add an advanced charting/helm activity unlocked by the existing Water Safety certificate: instructions, 3-second countdown, continuous throttle/rudder simulation, four offset channel gates, reef/boundary hazards, speed/heading grading, score, success/failure and result screen.
- [x] Add W/S + A/D and arrow-key controls, independent touch throttle/rudder sliders, neutral/center controls, live chart/heading/speed/time/gate HUD, visual feedback and optional WebAudio cues.
- [x] Add an 8-second replay cooldown, one successful cash/stat reward per in-game day, best-score/attempt migration inside the existing marineAcademy save object, and regression coverage for course completion, misses, collisions, timeout, rewards and clock rollback.
- [x] Add the simulator to the full npm quality gate and document its asset, animation, interaction, UI, fallback and performance plans. No GLB or Starter Town geometry was replaced.
- [x] First CI pass executed the new regression and exposed a floating-point residue at the end of the 8-second replay cooldown; runtime now snaps sub-microsecond remainder to zero. Re-run validation is pending.
- [x] PR #79 merged after the corrected head passed Quality Gate run #1023 and Runtime Foundation run #223; the dedicated simulator regression passed within the full npm check.
- [ ] Deployed/device QA: Academy unlock and hub, mouse/keyboard steering, touch sliders, gate scoring, reef contacts, failure, replay cooldown, daily reward, and fresh/existing save continuity. No visual or device acceptance claimed.

## November 30 Harbor NPC water traffic (PR checks passed; post-merge/device QA pending)

- [x] Add two autonomous watercraft with distinct roles and existing authentic GLB models: Harbor Patrol vessel on the eastern channel and Maritime Academy training launch on the western channel.
- [x] Add closed multi-waypoint routes entirely inside the authored Harbor water bounds, with route validation against existing pier/mooring obstruction geometry.
- [x] Add continuous heading/speed control, waypoint progression, player-boat separation and NPC-to-NPC braking; invalid/paused frame steps remain inert.
- [x] Keep a procedural fallback hull visible while authentic GLBs load or if a model request fails. NPC traffic is transient and does not alter player saves, boat ownership, Starter Town geometry or approved blueprints.
- [x] Add check:harbor-water-traffic and include it in the full npm run check quality gate.
- [x] PR #80 merged to main at 4f3e7a53839efeddc115f958ef389cd16a10aee4. Quality Gate run [46469391880](https://github.com/ataymia/zaylinsworld/actions/runs/46469391880), Runtime Foundation run [46469391800](https://github.com/ataymia/zaylinsworld/actions/runs/46469391800), and the Cloudflare Pages PR preview [142027404812](https://github.com/ataymia/zaylinsworld/runs/142027404812) passed; the full Quality Gate included check:harbor-water-traffic.
- [x] Post-merge Quality Gate run [46469975796](https://github.com/ataymia/zaylinsworld/actions/runs/46469975796) passed; Cloudflare Pages main deployment check [142029579380](https://github.com/ataymia/zaylinsworld/runs/142029579380) passed; GitHub Pages build/deployment run [46469974012](https://github.com/ataymia/zaylinsworld/actions/runs/46469974012) and production build/deploy run [46469975698](https://github.com/ataymia/zaylinsworld/actions/runs/46469975698) passed.
- [ ] Deployed/device QA: verify both authored vessel types load, route loops remain clear, NPCs brake for the player and one another, Harbor travel remains stable, and Starter Town is unaffected. No visual/device acceptance claimed.

## November 30 Harbor NPC predictive separation guard (CI pending; deployed/device QA pending)

- [x] Treat the 18 m player/NPC and NPC/NPC safety radius as a hard movement invariant. Acceleration-limited braking alone could let a fast vessel cross the radius in one frame when it approached from just outside the envelope.
- [x] Reject an NPC movement step when its proposed position would enter the player boat or another NPC vessel's safety envelope; stop that vessel at its current safe position. Existing route, speed, asset, save, and world geometry contracts remain unchanged.
- [x] Extend `check:harbor-water-traffic` with high-speed approaches at 18.1 m for both player/NPC and NPC/NPC pairs. The existing test is already included in the full `npm run check` quality gate.
- [x] PR #81 merged to main at `e42355f9dac6bb5abda1859ab00dd45bd97fe3d0` after Quality Gate run [#1030](https://github.com/ataymia/zaylinsworld/actions/runs/46479661854) and Runtime Foundation run [#227](https://github.com/ataymia/zaylinsworld/actions/runs/46479661900) both completed successfully. The full `npm run check` quality gate, `audit:characters`, `audit:assets`, and Vite production build passed; the dedicated `check:harbor-water-traffic` regression printed its success line.
- [ ] Deployed/device QA: verify fast approach braking, two-vessel separation, route resumption after the obstruction clears, authentic GLB loading, and normal player boat travel. No visual or device acceptance claimed.


## November 30 Bluefin Bait & Tackle Restock Rush (merged; deployed/device QA pending)

- [x] Add a distinct bait-shop employment activity with a continuously moving stock conveyor, steerable cart, four bait types and matching shelves, independent horizontal/vertical movement, pickup/place controls, wet-floor handling risk, missed-crate penalties, scoring, an explicit success/failure results screen and replay on the next in-game day. Completed shift days block clock rollback.
- [x] Persist shift count, earnings, score, quality, last day and restocked units inside the existing `harborJobs.baitShop` record. Preserve the existing market job record and all legacy save fields; successful shifts award wages and a small employee bait allowance. No new top-level save format.
- [x] Wire Shift+E at Bluefin Bait & Tackle, keyboard WASD, touch directional controls and the Space pickup/place action into the main world loop. Add `check:harbor-bait-shop` to the full `npm run check` gate.
- [x] Use procedural canvas UI and existing authored Harbor locations; no GLB, approved blueprint, Starter Town geometry, or paid dependency changed.
- [x] PR #82 merged to main at `34f486aa667c4134adc4db2900328ffaa41b3faf` after Quality Gate run [#1036](https://github.com/ataymia/zaylinsworld/actions/runs/46493479197) and Runtime Foundation run [#232](https://github.com/ataymia/zaylinsworld/actions/runs/46493479185) passed. The full `npm run check` included `check:harbor-bait-shop`; the dedicated regression printed its success line; character and asset audits and the Vite production build passed.
- [x] Expanded Asset Library validation run [#204](https://github.com/ataymia/zaylinsworld/actions/runs/46493479234) completed successfully, validating all 2,298 production briefs. No generated assets were needed for this code-only feature.
- [ ] Deployed/device QA: test cart steering, pointer/touch controls, crate interception, shelf alignment, spill handling, cancel/replay, daily lockout, employee bait reward and fresh/existing save continuity. No visual/device acceptance claimed.

## November 30 Starter Town traffic-signal clock input guard (merged; browser/device QA pending)

- [x] Ignore zero, negative, non-finite and non-number frame durations in the Starter Town traffic controller without mutating or rewinding its shared signal clock; continue refreshing visible lamps at the current phase so frame-zero initialization remains correct.
- [x] Add `check:traffic-control` regression coverage for initial phase, valid positive progression, invalid-step invariance, and recovery on the next valid frame. Include it in the full `npm run check` gate.
- [x] PR #83 merged to main at `d017c34c3ebddffc447bbb391794ffcf4334cb51` after PR Quality Gate run [#1039](https://github.com/ataymia/zaylinsworld/actions/runs/46501431728) and Runtime Foundation run [#234](https://github.com/ataymia/zaylinsworld/actions/runs/46501431613) passed. The full `npm run check` included `check:traffic-control`; its dedicated regression printed the success line. Post-merge Quality Gate [#1040](https://github.com/ataymia/zaylinsworld/actions/runs/46501762021), Runtime Foundation [#235](https://github.com/ataymia/zaylinsworld/actions/runs/46501762016), and GitHub Pages build/deploy [#46501761964](https://github.com/ataymia/zaylinsworld/actions/runs/46501761964) also passed.
- [ ] Browser/device QA remains required for red/yellow/green timing, background-tab resume, NPC stop-line behavior and player traffic-law observation. CI/deployment workflow success is not visual or device acceptance.


## November 30 Harbor safe-zone rescue canonical mooring

- [x] Fix the no-fee rescue path for a serviceable boat already inside the marina docking envelope. It previously returned success without snapping to the canonical slip or clearing sub-2 m/s residual drift, so the interaction could claim the player was home while the saved boat remained offset and moving.
- [x] Canonicalize position and heading and zero speed on that free path while preserving rider occupancy, fuel, hull, and the player's balance; the player can still disembark through the existing F action.
- [x] Add a regression for an offset, drifting but dockable boat, including exact slip, heading, zero-speed, occupancy, and no-charge assertions. The existing `check:harbor-boats` command is already part of `npm run check`.
- [x] PR #84 merged to main at `ead7ae7b7151cca14a1883d34059b600d080072e`; Quality Gate run [#1042](https://github.com/ataymia/zaylinsworld/actions/runs/46512979139) and Runtime Foundation run [#236](https://github.com/ataymia/zaylinsworld/actions/runs/46512979142) passed. Cloudflare Pages preview deployment succeeded for the merged rescue fix.
- [ ] Deployed rescue/disembark/save-reload playthrough and physical-device QA remain outstanding; deployment success is not gameplay acceptance.


## November 30 Harbor Boatworks Precision Repair (PR #85 merged; PR and main CI passed; deployed/device QA pending)

- [x] Add a distinct employment shift at the existing Bay Boat Rentals service point: steer a repair head to three moving hull targets, select the correct sander/wrench/sealant tool, manage each station's pressure band, and cool the tool between passes.
- [x] Add continuous two-axis repair-head movement, per-station progress, heat/overheat failure, wrong-tool penalties, a 72-second shift, quality scoring, success/failure results and a 30–72 DreamBuck success payout.
- [x] Persist attempts, best score/quality, earnings, last payout, last completed day and total repairs inside the existing harborJobs.boatMaintenance record. Preserve market and bait-shop records; same-day replay and clock rollback are blocked. Cancellation before completion does not consume the daily attempt.
- [x] Add keyboard (WASD/arrows, 1–3 tools, Q/R pressure, hold Space) and touch launch, directional, tool, pressure and repair controls. Prompt action rendering is cached so touch buttons remain mounted between frames. No GLB, approved blueprint, Starter Town geometry, paid dependency or top-level save schema changed.
- [x] Add check:harbor-boat-maintenance to the full npm run check quality gate.
- [x] PR #85 merged after Quality Gate run 46525140866, Runtime Foundation run 46525140905 and Cloudflare Pages preview check passed. The dedicated boat-maintenance regression and full npm run check passed on the final PR head.
- [x] Post-merge main Quality Gate run 46525515530, Runtime Foundation run 46525467567 and GitHub Pages deployment run 46525515605 passed. Cloudflare Pages PR preview check also passed. Expanded Asset Library validation run 46525467551 passed; the PR changed no asset files.
- [ ] Deployed/device QA: verify Shift+R launch at Bay Boat Rentals, touch/keyboard controls, moving target alignment, tool/pressure feedback, overheat failure, wages, daily lockout and existing/fresh save continuity. No visual or device acceptance claimed.

## November 30 Starter Town traffic-law timer integrity (PR #86 merged; CI passed; browser/device QA pending)

- [x] Ignore non-finite, negative, and non-number elapsed steps when advancing a vehicle's stop-sign dwell timer; a malformed frame can no longer turn the remaining dwell into NaN and release an NPC early.
- [x] Reject invalid player observation steps before touching the six-second traffic-violation cooldown or stop-line dwell records; a hidden-tab/malformed tick can no longer poison the cooldown and permit duplicate immediate offenses.
- [x] Extend `check:traffic-control` with invalid-step matrices for stop-sign dwell and player violation cooldown, including recovery under valid elapsed time. The test remains in the full `npm run check` gate.
- [x] PR #86 merged to main at `2e4162fe50b7e93b5c558cf522c497430cfcdbc9`. Quality Gate run [#1057](https://github.com/ataymia/zaylinsworld/actions/runs/46533413836) and Runtime Foundation run [#247](https://github.com/ataymia/zaylinsworld/actions/runs/46533413915) passed. The dedicated `check:traffic-control` regression ran inside the full quality gate and printed its success line.
- [ ] Deployed stop-sign/NPC/player traffic-law browser and device QA remains outstanding. No visual/device acceptance claimed.


## November 30 Harbor Courier Delivery Run (PR #87 merged; CI passed; deployed/device QA pending)

- [x] Add a playable waterborne courier employment route from Bay Boat Rentals. The player must be aboard a serviced owned or same-day rental boat and safely moored at the marina before starting.
- [x] Route three ordered packages through the existing East Channel, Outer Water, and West Crossing buoy markers. Reuse the authored Harbor Buoy Course GLBs and marker controller; do not create replacement binary assets.
- [x] Require continuous W/S throttle and A/D rudder control, an approach within 42 m, and speed at or below 1.8 m/s before E/touch delivery. The 210-second timer, cargo-condition wear, collision/boundary penalties, quality score, success/failure results, cancellation, Harbor Rescue and next-day replay provide risk and mastery.
- [x] Persist courier shifts, earnings, best/last score and quality, completed deliveries, collisions, and last completed day inside the existing harborJobs.courier record. Preserve market, bait-shop and boat-maintenance records; no new top-level save schema.
- [x] Add the live courier route/cargo panel, continuously highlighted next buoy, keyboard prompt controls and touch Deliver Cargo action. Keep the active courier session out of the global busy gate so boat physics and interaction continue; only the result panel pauses play.
- [x] Add check:harbor-courier to the full npm run check quality gate. Regression covers save migration, marina/service gates, invalid-step invariance, high-speed cargo wear, collision failure, safe ordered buoy stops, docking-speed gate, timeout, cancellation, wages, daily/rollback lockout and main-loop/touch wiring.
- [x] PR #87 merged to main at [494f6c536edcc66d65ec6437b3d6f1d0d0aa801c](https://github.com/ataymia/zaylinsworld/commit/494f6c536edcc66d65ec6437b3d6f1d0d0aa801c). Quality Gate run [#1061](https://github.com/ataymia/zaylinsworld/actions/runs/46543177621) and Runtime Foundation run [#250](https://github.com/ataymia/zaylinsworld/actions/runs/46543177537) passed. The dedicated courier regression printed its success line inside both full quality gates.
- [ ] Deployed browser and physical-device QA remains required: verify launch at the marina, continuous steering/throttle, touch delivery, marker highlighting, safe-speed unload, cargo damage, rescue/cancel, payout, daily lockout and existing/fresh save continuity. No visual or device acceptance claimed.

## November 30 Harbor Dockside Dispatch frame-step integrity (PR #88 merged; CI passed; deployed/device QA pending)

- [x] Require a finite numeric positive frame duration in `tickHarborMarketShift`; zero, negative, non-finite, numeric-string, boolean, null, undefined, object, and array inputs are inert paused steps.
- [x] Return before changing conveyor time, seafood temperature, cooling history, expiry count, or rewards when a frame is paused or malformed. A bad frame can no longer advance a nearly-expired crate into a timeout.
- [x] Extend `check:harbor-market` with a full invalid-step matrix and state/wallet invariance assertions, followed by a valid-step recovery check. The existing regression is included in the full `npm run check` gate.
- [x] PR #88 merged to main at [1bb44c6c](https://github.com/ataymia/zaylinsworld/commit/1bb44c6c34248625f0552cf83074203900500cea). Quality Gate run [#1065](https://github.com/ataymia/zaylinsworld/actions/runs/46549620467) and Runtime Foundation run [#253](https://github.com/ataymia/zaylinsworld/actions/runs/46549620479) both passed.
- [x] The full quality gate executed `check:harbor-market`, 253 JavaScript syntax checks, 62 Starter Town structure checks, character/asset audits, all Harbor and Starter Town regression suites, and the Vite production build. The Harbor Market regression completed successfully.
- [ ] Deployed mouse/touch/keyboard, paused-tab recovery, cold-chain feedback, shift completion, and save continuity QA remain outstanding. No visual/device acceptance claimed.

## November 30 courier rental eligibility (CI/device QA pending)

- Require a current-day rental or owned boat before starting paid courier work; an occupied expired rental cannot bypass renewal. Existing daily lockout and save format remain unchanged.
- Regression covers expired rental rejection without consuming a shift, current rental and owned boat eligibility. Deployed/device QA remains outstanding.


## November 30 courier terminal-state guard (CI pending)

- Reject delivery and suppress ready-to-unload status when cargo is ruined or the deadline has expired; regression covers both paths and zero payout.
- Deployed browser and device acceptance remain outstanding.

## December 1, 2026: Boatworks input correction

- PR #90 courier terminal guards: Quality Gate and Runtime Foundation passed; merged at `7459a280d02f951e06c26a3cd6bf766d326e2e3b`.
- Boatworks: repeated selection of the currently held wrong tool no longer resets the mistake latch. Regression added; CI and deployed/device QA pending.

## December 1 buoy race frame integrity

- PR #91 merged at `5290ca9b56c1b09df0d9a70417d6ccf1b5e6a99d` after Quality Gate and Validate Runtime Foundation succeeded.
- Reject nonnumeric race frame durations before elapsed time or checkpoint advancement; regression covers coercible values and Symbol input. CI and deployed/device QA pending.

## December 1 boat control integrity (CI/device QA pending)
- Reject nonnumeric throttle and steering axes as neutral; preserve valid analog controls and coasting. Regression covers malformed values including Symbols. PR validation and deployed QA outstanding.


## December 1 legacy boat field recovery (CI/device QA pending)

- Recover missing/null/blank or malformed boat numeric fields using existing defaults, retaining numeric strings and valid zero fuel. Regression covers dock position, hull, fuel, heading and momentum. No save schema change.

## December 1 exact boat braking (CI/device QA pending)

- Snap floating-point residual velocity to zero when opposing throttle reaches a stop; regression covers both directions. No asset or save schema changes.

## December 1 courier rental expiry during shift (CI/device QA pending)

- End courier work without wages if a rental expires during a shift, including direct delivery attempts. Owned boats remain eligible. Ignore malformed speed values in cargo wear calculation.
- Regression covers midnight crossing via tick and direct delivery. Deployed QA remains outstanding.

## December 1 Marina Buoy Run rental eligibility

- Require current-day rental or ownership at race start and throughout the race; abort expired rentals without payout or record changes. Regression coverage includes renewal, midnight before final checkpoint and owned-boat replay. CI and deployed/device QA pending.

## December 1 courier abandonment consistency (CI pending)

- Direct delivery after leaving the boat now ends the shift with no payout, matching the simulation tick. Regression covers daily record and repeated delivery. Device QA remains outstanding.


## December 1 Harbor town release expansion (branch implementation; CI and deployed QA pending)
- Thirteen dedicated Harbor rooms are linked to existing authored exterior GLB coordinates, with named hosts, differentiated room layouts, stations, exits, and actual service dialogue. Includes clinic, village market, apartments, Boatworks and dock room.
- Harbor home ownership and recovery use a backward-compatible fishing save extension; Starter residence is untouched. Village market and apartments expose the in-game wardrobe, and the wardrobe no longer exposes destructive reset or continue-save actions.
- Harbor minimap includes the new doors; all-room transition runner includes the Harbor catalog. Quality gate regression added for asset/door alignment, service wiring, home purchase/reload/recovery and wardrobe.
- PR #98 courier abandonment merged after Quality Gate and Runtime Foundation passed. This new feature branch is not yet accepted: interior art/asset hydration, story/rescue expansion, deployed visuals, physical-device QA and remaining buildings remain open.


## December 1 Harbor rescue and local narrative (CI pending)
- Harbor service-town PR #99 merged after Quality Gate and Runtime Foundation passed; merge 2193e345. Device and visual acceptance remain open.
- Add a certificate-gated daily Patrol distress mission with an authored stranded skiff, actual rate-limited tow following, line tension, condition scoring, docking/attachment controls, safety failures, reward, cancellation and persistent progression.
- Add Harbor Welcome four-stage story with a named Harbor Master, fishing, permit, training and rescue objectives; one-time completion reward. Existing saves and GLBs preserved.
- Regression covers tow, deadline, reward/lockout, story save continuity, controls. Need executable CI on this branch and deployed/device QA.
